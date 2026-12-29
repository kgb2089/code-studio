import { decodeStroke, inkWidth, isMarker, paperWidth, pathOf, type Stroke } from './ink';
import type { Block, Scene, SceneItem, Textbook } from './records';

/** 화면과 내보낸 파일이 함께 쓰는 문서 조각. 글은 언제나 글로만 다룬다. */
export type Node = string | { tag: string; cls?: string; attrs?: Record<string, string | number>; children: Node[] };
const el = (tag: string, cls = '', children: (Node | false | undefined)[] = [], attrs?: Record<string, string | number>): Node =>
  ({ tag, ...(cls ? { cls } : {}), ...(attrs ? { attrs } : {}), children: children.filter((child): child is Node => child !== false && child !== undefined) });

const escape = (text: string) => text.replace(/[&<>"']/g, letter => `&#${letter.charCodeAt(0)};`);
const empty = new Set(['br', 'img', 'line', 'rect', 'hr', 'path']);
export function toHtml(node: Node): string {
  if (typeof node === 'string') return escape(node);
  const attrs = Object.entries({ ...(node.cls ? { class: node.cls } : {}), ...node.attrs }).map(([name, value]) => ` ${name}="${escape(String(value))}"`).join('');
  return empty.has(node.tag) ? `<${node.tag}${attrs}/>` : `<${node.tag}${attrs}>${node.children.map(toHtml).join('')}</${node.tag}>`;
}

/** 한 줄 안의 **굵게**와 `코드` */
function inline(text: string): Node[] {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/).filter(Boolean).map(part =>
    /^\*\*.+\*\*$/.test(part) ? el('strong', '', [part.slice(2, -2)]) : /^`.+`$/.test(part) ? el('code', '', [part.slice(1, -1)]) : part);
}
/** 제목(#), 목록(-, 1.)과 ``` 코드만 알아본다. 나머지는 쓴 그대로 보인다. */
export function textNodes(source: string): Node[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n'), nodes: Node[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) nodes.push(el('p', '', paragraph.flatMap((line, i) => [...(i ? [el('br')] : []), ...inline(line)])));
    paragraph = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], heading = /^(#{1,3})\s+(.+)$/.exec(line), item = /^\s*(?:[-*]|(\d+)[.)])\s+(.+)$/.exec(line);
    if (/^```/.test(line)) {
      flush();
      const code: string[] = [];
      while (++i < lines.length && !/^```/.test(lines[i])) code.push(lines[i]);
      nodes.push(el('pre', '', [code.join('\n')]));
    } else if (heading) { flush(); nodes.push(el(['h2', 'h3', 'h4'][heading[1].length - 1], '', inline(heading[2].trim()))); }
    else if (item) {
      flush();
      const ordered = item[1] !== undefined, items: Node[] = [];
      for (; i < lines.length; i++) {
        const next = /^\s*(?:[-*]|(\d+)[.)])\s+(.+)$/.exec(lines[i]);
        if (!next || (next[1] !== undefined) !== ordered) break;
        items.push(el('li', '', inline(next[2])));
      }
      i--;
      nodes.push(ordered ? el('ol', '', items, { start: Number(item[1]) }) : el('ul', '', items));
    } else if (!line.trim()) flush();
    else paragraph.push(line);
  }
  flush();
  return nodes;
}

const languageName = { python: 'Python', c: 'C17', javascript: 'JavaScript' };
function codeNode(code: string, from = 1, active?: number): Node {
  const lines = code.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
  return el('div', 'bk-code', lines.map((line, i) => el('div', i + from === active ? 'bk-line bk-now' : 'bk-line', [el('span', 'bk-no', [String(i + from)]), el('code', '', [line || ' '])])));
}
const cell = (text: string, marked: boolean, label?: string) => el('span', marked ? 'bk-cell bk-mark' : 'bk-cell', [label !== undefined && el('small', '', [label]), el('b', '', [text || ' '])]);

function treeNode({ nodes, root }: Extract<SceneItem, { kind: 'tree' }>): Node {
  const byId = new Map(nodes.map(node => [node.id, node])), spot = new Map<number, { x: number; y: number }>();
  let column = 0;
  const place = (id: number | undefined, depth: number) => {
    const node = id === undefined ? undefined : byId.get(id);
    if (!node || spot.has(node.id)) return;
    const at = { x: 0, y: depth };
    spot.set(node.id, at); place(node.left, depth + 1); at.x = column++; place(node.right, depth + 1);
  };
  place(root ?? nodes[0]?.id, 0);
  const shown = nodes.filter(node => spot.has(node.id)), wide = Math.max(34, ...shown.map(node => node.text.length * 8 + 12));
  const x = (id: number) => wide / 2 + 8 + spot.get(id)!.x * (wide + 10), y = (id: number) => 24 + spot.get(id)!.y * 56;
  const width = column * (wide + 10) + 8, height = Math.max(0, ...[...spot.values()].map(at => at.y)) * 56 + 48;
  return el('svg', '', [
    ...shown.flatMap(node => [node.left, node.right].filter((id): id is number => id !== undefined && spot.has(id) && spot.get(id)!.y > spot.get(node.id)!.y)
      .map(id => el('line', '', [], { x1: x(node.id), y1: y(node.id), x2: x(id), y2: y(id) }))),
    ...shown.flatMap(node => [el('rect', node.mark ? 'bk-mark' : '', [], { x: x(node.id) - wide / 2, y: y(node.id) - 16, width: wide, height: 32, rx: 16 }), el('text', '', [node.text], { x: x(node.id), y: y(node.id) + 5, 'text-anchor': 'middle' })]),
  ], { width, height, viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': `트리. 노드 ${shown.length}개` });
}
function itemNode(item: SceneItem): Node {
  const name = el('span', 'bk-name', [item.name]);
  if (item.kind === 'value') return el('div', item.changed ? 'bk-item bk-mark' : 'bk-item', [name, el('code', '', [item.text])]);
  const more = 'more' in item && item.more ? el('small', 'bk-more', [item.more === true ? '일부만 담았습니다.' : `외 ${item.more}개`]) : undefined;
  const body = item.kind === 'cells' ? item.items.length ? el('div', 'bk-cells', item.items.map((text, i) => cell(text, item.marks.includes(i), String(i)))) : '비어 있음'
    : item.kind === 'chain' ? el('div', 'bk-cells', [...item.items.flatMap((text, i): Node[] => [cell(text, item.marks.includes(i)), el('span', 'bk-arrow', ['→'])]), el('span', '', [item.end])])
      : item.kind === 'pairs' ? el('table', '', item.rows.map(([key, value], i) => el('tr', item.marks.includes(i) ? 'bk-mark' : '', [el('th', '', [key]), el('td', '', [value])])))
        : item.kind === 'grid' ? el('table', 'bk-grid', [el('tr', '', [el('th'), ...(item.rows[0] ?? []).map((_, i) => el('th', '', [String(i)]))]),
          ...item.rows.map((row, r) => el('tr', '', [el('th', '', [String(r)]), ...row.map((text, c) => el('td', item.marks.some(([a, b]) => a === r && b === c) ? 'bk-mark' : '', [text]))]))])
          : treeNode(item);
  return el('div', 'bk-item bk-wide', [name, el('div', 'bk-scroll', [body]), more]);
}
function sceneNodes(scene: Scene): Node[] {
  return [
    el('p', 'bk-label', [`${scene.file || languageName[scene.language]} · ${scene.step}/${scene.total}단계 · ${scene.line}줄`]),
    el('p', 'bk-story', [scene.text]),
    scene.code.length > 0 && codeNode(scene.code.join('\n'), scene.from, scene.line),
    scene.calls.length > 1 && el('p', 'bk-calls', ['열린 함수 · ' + scene.calls.join(' → ')]),
    scene.items.length > 0 && el('div', 'bk-items', scene.items.map(itemNode)),
    !!scene.output && el('div', '', [el('p', 'bk-label', ['여기까지의 출력']), el('pre', '', [scene.output])]),
  ].filter((node): node is Node => !!node);
}
/** 줄이나 모눈을 그은 빈 종이. 배경색으로 그리면 인쇄할 때 빠지므로 선으로 긋는다. */
function paperNode({ paper, height }: Extract<Block, { type: 'sheet' }>): Node {
  const width = paperWidth - 28, step = paper === 'grid' ? 24 : 32, lines: Node[] = [];
  if (paper !== 'plain') for (let y = step; y < height; y += step) lines.push(el('line', '', [], { x1: 0, y1: y, x2: width, y2: y }));
  if (paper === 'grid') for (let x = step; x < width; x += step) lines.push(el('line', '', [], { x1: x, y1: 0, x2: x, y2: height }));
  return el('section', 'bk-paper', [el('svg', '', lines, { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' })]);
}
export const strokeAttrs = (color: number, size: number, d: string) => ({ d, class: `bk-pen${color}${isMarker(color) ? ' bk-marker' : ''}`, 'stroke-width': inkWidth(color, size) });
/** 형광펜은 글자를 가리지 않게 펜보다 아래에 둔다. */
export function inkNode(ink: readonly Stroke[]): Node {
  const strokes = ink.flatMap(stroke => { const found = decodeStroke(stroke); return found ? [found] : []; });
  return el('svg', 'bk-ink', [...strokes.filter(({ color }) => isMarker(color)), ...strokes.filter(({ color }) => !isMarker(color))]
    .map(({ color, size, points }) => { const { class: cls, ...attrs } = strokeAttrs(color, size, pathOf(points)); return el('path', cls, [], attrs); }), { role: 'img', 'aria-label': `필기 ${strokes.length}획` });
}
/** 필기한 조각. 화면의 폭과 상관없이 정한 폭의 흰 종이에 놓는다. */
export const sheetNode = (block: Block): Node => el('div', 'bk-sheet', [contentNode(block), !!block.ink?.length && inkNode(block.ink)]);
export const blockNode = (block: Block): Node => block.ink?.length || block.type === 'sheet' ? el('div', 'bk-inked', [sheetNode(block)]) : contentNode(block);
function contentNode(block: Block): Node {
  if (block.type === 'sheet') return paperNode(block);
  if (block.type === 'text') return el('section', 'bk-text', textNodes(block.text));
  if (block.type === 'code') return el('section', 'bk-card', [el('p', 'bk-label', [[block.name, languageName[block.language]].filter(Boolean).join(' · ')]), codeNode(block.code),
    !!block.input && el('div', '', [el('p', 'bk-label', ['입력']), el('pre', '', [block.input])]),
    block.output !== undefined && el('div', '', [el('p', 'bk-label', ['출력']), el('pre', '', [block.output || '(출력 없음)'])])]);
  const caption = !!block.caption && el('p', 'bk-caption', inline(block.caption));
  return block.type === 'figure' ? el('section', 'bk-card', [el('img', '', [], { src: block.image, alt: block.caption || '실행해서 그린 그림' }), caption]) : el('section', 'bk-card', [...sceneNodes(block.scene), caption]);
}
/** 앞머리의 제목 다음에 오는 차례. 글의 큰 제목을 모은다. */
export const headingsOf = (book: Textbook) => book.blocks.flatMap(block => block.type === 'text' ? [...block.text.replace(/```[\s\S]*?(?:```|$)/g, '').matchAll(/^#{1,2}\s+(.+)$/gm)].map(match => match[1].replace(/\*\*|`/g, '').trim()) : []);
