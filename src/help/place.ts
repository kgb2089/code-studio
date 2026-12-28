export interface Rect { x: number; y: number; w: number; h: number }
export interface Mark { x: number; y: number; /** 가리키는 끝점. 단추에 바로 붙으면 없다. */ to?: { x: number; y: number } }

export const markSize = 30;
/** 구역 밖에서 번호가 차지하는 폭과, 번호끼리의 가장 좁은 간격 */
const strip = 44, gap = 34, half = markSize / 2 + 2, far = 100;
export const right = (r: Rect) => r.x + r.w, bottom = (r: Rect) => r.y + r.h;
export const cut = (a: Rect, b: Rect): Rect => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.max(0, Math.min(right(a), right(b)) - x), h: Math.max(0, Math.min(bottom(a), bottom(b)) - y) }; };
export const area = (a: Rect, b: Rect) => { const c = cut(a, b); return c.w * c.h; };
export function union(list: readonly Rect[]): Rect | undefined {
  const seen = list.filter(r => r.w > 0 && r.h > 0); if (!seen.length) return;
  const x = Math.min(...seen.map(r => r.x)), y = Math.min(...seen.map(r => r.y));
  return { x, y, w: Math.max(...seen.map(right)) - x, h: Math.max(...seen.map(bottom)) - y };
}
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), value));

/** 순서를 지키면서 gap만큼 떨어뜨린다. 자리가 모자라면 고르게 나눈다. */
export function spread(at: readonly number[], low: number, high: number, space = gap): number[] {
  const order = at.map((value, i) => ({ value, i })).sort((a, b) => a.value - b.value || a.i - b.i), room = order.length > 1 ? Math.min(space, (high - low) / (order.length - 1)) : 0, out: number[] = [];
  let before = -Infinity;
  for (const each of order) { each.value = Math.max(clamp(each.value, low, high), before + room); before = each.value; }
  let after = Infinity;
  for (const each of [...order].reverse()) { each.value = Math.min(each.value, high, after - room); after = each.value; }
  for (const each of order) out[each.i] = each.value;
  return out;
}

type Side = 'left' | 'right' | 'top' | 'bottom';
/**
 * 번호는 구역 밖에 두고 선으로 잇는다. 단추와 글자를 가리지 않기 위해서다.
 * 밖에 자리가 없거나 선이 길고 다른 단추를 지나가면 단추에 바로 붙인다.
 */
export function placeMarks(zone: Rect, targets: readonly (Rect | undefined)[], view: Rect): (Mark | undefined)[] {
  const open: Side[] = [];
  if (zone.x - view.x >= strip) open.push('left');
  if (right(view) - right(zone) >= strip) open.push('right');
  if (zone.y - view.y >= strip - 1) open.push('top');
  if (bottom(view) - bottom(zone) >= strip) open.push('bottom');
  const middle = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const cost = (side: Side, i: number) => {
    const t = targets[i]!, c = middle(t), upright = side === 'top' || side === 'bottom';
    const reach = side === 'left' ? t.x - zone.x : side === 'right' ? right(zone) - right(t) : side === 'top' ? t.y - zone.y : bottom(zone) - bottom(t);
    // 선이 다른 단추를 지나가면 알아보기 어렵다.
    const path: Rect = upright ? { x: c.x - 4, w: 8, y: side === 'top' ? zone.y : bottom(t), h: Math.max(0, reach) } : { y: c.y - 4, h: 8, x: side === 'left' ? zone.x : right(t), w: Math.max(0, reach) };
    return Math.max(0, reach) + 200 * targets.filter((other, k) => other && k !== i && area(path, other) > 0).length;
  };
  const sides = targets.map((target, i) => {
    if (!target || !open.length) return;
    const best = open.map(side => ({ side, cost: cost(side, i) })).reduce((a, b) => b.cost < a.cost ? b : a);
    return best.cost <= far ? best.side : undefined;
  });
  const marks: (Mark | undefined)[] = targets.map(() => undefined);
  for (const side of open) {
    const mine = targets.flatMap((_, i) => sides[i] === side ? [i] : []); if (!mine.length) continue;
    const upright = side === 'top' || side === 'bottom', low = (upright ? view.x : view.y) + half, high = (upright ? right(view) : bottom(view)) - half;
    // 넓은 것을 가리킬 때는 가운데 대신 위쪽을 가리켜야 무엇인지 알기 쉽다.
    const spots = mine.map(i => { const t = targets[i]!; return upright ? middle(t).x : t.y + Math.min(t.h / 2, 40); }), fixed = side === 'left' ? zone.x - strip / 2 : side === 'right' ? right(zone) + strip / 2 : side === 'top' ? zone.y - strip / 2 : bottom(zone) + strip / 2;
    spread(spots, low, high).forEach((at, k) => {
      const t = targets[mine[k]]!, inset = (size: number) => size < 24 ? 0 : Math.min(6, size / 3);
      marks[mine[k]] = upright ? { x: at, y: fixed, to: { x: clamp(at, t.x + inset(t.w), right(t) - inset(t.w)), y: side === 'top' ? t.y + inset(t.h) : bottom(t) - inset(t.h) } }
        : { x: fixed, y: at, to: { x: side === 'left' ? t.x + inset(t.w) : right(t) - inset(t.w), y: clamp(at, t.y + inset(t.h), bottom(t) - inset(t.h)) } };
    });
  }
  // 작은 단추는 그림을 가리지 않게 아래에, 넓은 것은 모서리에 붙인다. 서로 겹치면 옆으로 민다.
  targets.forEach((target, i) => {
    if (!target || marks[i]) return;
    const small = target.w < 160 && target.h < 60;
    const mark = { x: clamp(small ? target.x + target.w / 2 : target.x + 4, view.x + half, right(view) - half), y: clamp(small ? bottom(target) + 6 : target.y, view.y + half, bottom(view) - half) };
    for (let turn = 0; turn < 12 && marks.some(other => other && Math.hypot(other.x - mark.x, other.y - mark.y) < markSize); turn++) mark.x = mark.x + gap > right(view) - half ? view.x + half : mark.x + gap;
    marks[i] = mark;
  });
  return marks;
}

/** 설명하는 단추, 번호, 구역을 차례로 피해 카드 자리를 고른다. */
export function placeCard(size: { w: number; h: number }, view: Rect, active: Rect | undefined, marks: readonly (Mark | undefined)[], zone: Rect | undefined, now?: Mark): { x: number; y: number } {
  const pad = 10, lastX = right(view) - size.w - pad, lastY = bottom(view) - size.h - pad;
  const steps = (from: number, to: number) => { const out = [from]; for (let at = from + 24; at < to; at += 24) out.push(at); if (to > from) out.push(to); return out; };
  const near = now ?? (active && { x: active.x + active.w / 2, y: active.y + active.h / 2 }) ?? { x: view.x + view.w / 2, y: view.y + view.h / 2 };
  let best = { x: Math.max(view.x + pad, lastX), y: Math.max(view.y + pad, lastY) }, least = Infinity;
  const beside = (from: number, to: number, ends: number[]) => [...steps(from, to), ...ends.filter(at => at > from && at < to)];
  const across = beside(view.x + pad, lastX, zone ? [zone.x - size.w - strip, zone.x - size.w - 4, right(zone) + 4, right(zone) + strip] : []), down = beside(view.y + pad, lastY, zone ? [zone.y - size.h - strip, zone.y - size.h - 4, bottom(zone) + 4, bottom(zone) + strip] : []);
  for (const x of across) for (const y of down) {
    const box = { x, y, ...size }, apart = Math.hypot(clamp(near.x, x, x + size.w) - near.x, clamp(near.y, y, y + size.h) - near.y);
    let cost = apart + (zone ? area(box, zone) / 150 : 0) + (active ? 4000 * area(box, active) / Math.max(1, active.w * active.h) : 0);
    for (const mark of marks) if (mark) cost += area(box, { x: mark.x - 19, y: mark.y - 19, w: 38, h: 38 }) * (mark === now ? 4 : 1);
    if (cost < least) { least = cost; best = { x, y }; }
  }
  return best;
}
