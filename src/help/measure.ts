import { cut, union, type Rect } from './place';
import type { HelpItem, HelpZone } from './topics';

/** 본 화면은 구역의 이름, 따로 열리는 창은 창의 이름을 id로 쓴다. */
export type AnyZone = HelpZone<string>;
const mark = (zone: AnyZone) => zone.guide ? 'data-guide' : 'data-help';

const rect = (element: Element): Rect => { const { left, top, width, height } = element.getBoundingClientRect(); return { x: left, y: top, w: width, h: height }; };
/** 스크롤 영역에 가려진 부분을 뺀 자리 */
function seen(element: Element, zone: Element, view: Rect): Rect {
  let box = cut(rect(element), view);
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflow !== 'visible') box = cut(box, rect(parent));
    if (parent === zone) break;
  }
  return box;
}
export interface Spot { item: HelpItem; /** 지금 보이는 자리. 스크롤해야 보이면 없다. */ rect?: Rect }
export interface Layout { zone?: Rect; spots: Spot[] }

export const zoneElement = (zone: AnyZone, root: ParentNode = document) => root.querySelector(`[${mark(zone)}-zone="${zone.id}"]`);
/** 펼치지 않은 details 안은 자리가 있어도 보이지 않는다. */
export const itemElements = (item: HelpItem, zone: AnyZone, box: Element) => [...box.querySelectorAll(`[${mark(zone)}="${item.id}"]`)].filter(element => { const { width, height } = element.getBoundingClientRect(); return width > 0 && height > 0 && element.checkVisibility?.() !== false; });
/** 지금 화면에 있는 단추만 설명한다. 좁은 화면에서 숨긴 단추와 열지 않은 화면은 빠진다. */
export function measure(zone: AnyZone, view: Rect, root: ParentNode = document): Layout {
  const element = zoneElement(zone, root), box = element && cut(rect(element), view);
  if (!element || !box || box.w < 1 || box.h < 1) return { spots: [] };
  return { zone: box, spots: zone.items.flatMap(item => {
    const found = itemElements(item, zone, element); if (!found.length) return [];
    const shown = found.map(each => seen(each, element, view)).filter(each => each.w >= 5 && each.h >= 5);
    // 창에는 같은 단추가 카드마다 있으므로 처음 보이는 하나만 가리킨다.
    const place = zone.guide || item.first ? shown[0] : union(shown);
    return [{ item, ...(place ? { rect: place } : {}) }];
  }) };
}

/** 홈 화면 앱에서 흐려지는 위쪽의 높이. 설명 카드를 그 아래에 놓는다. 브라우저에서는 0이다. */
export function safeTop() { const bar = document.querySelector('.safe-top'), pad = bar ? parseFloat(getComputedStyle(bar).paddingTop) || 0 : 0; return pad > 20 ? pad : 0; }
