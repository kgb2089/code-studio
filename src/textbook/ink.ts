import type { Block, Textbook } from './records';

/**
 * 획 하나를 글자로 적는다. 첫 글자는 색, 둘째 글자는 굵기이고 나머지는 점의 자리다.
 * 점은 앞 점에서 움직인 만큼을 0.5픽셀 단위로 적어, 보통 한 점이 두 글자다. 필압은 담지 않는다.
 */
export type Stroke = string;
export interface Point { x: number; y: number }

/** 필기하는 종이의 폭. 어느 화면에서도 이 폭으로 줄을 나누어 필기의 자리가 어긋나지 않는다. A4 인쇄 폭보다 좁다. */
export const paperWidth = 680;
export const inkLimits = { strokes: 3000, points: 4000, block: 300_000, book: 2_000_000, reach: 40_000 };
/** 앞의 넷은 펜, 뒤의 둘은 형광펜 */
export const inkColors = ['검정', '빨강', '파랑', '초록', '노랑 형광펜', '분홍 형광펜'] as const;
export const isMarker = (color: number) => color > 3;
const penWidths = [1.4, 2.4, 4], markerWidths = [10, 16, 24];
export const inkWidth = (color: number, size: number) => (isMarker(color) ? markerWidths : penWidths)[size];

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', at = new Map([...letters].map((letter, i) => [letter, i]));
/** 0에 가까운 수일수록 짧게 적는다. 한 글자에 -16부터 15까지 들어간다. */
function writeNumber(value: number): string {
  let left = value < 0 ? -value * 2 - 1 : value * 2, text = '';
  do { const more = left > 31; text += letters[(left & 31) | (more ? 32 : 0)]; left = Math.floor(left / 32); } while (left);
  return text;
}
export function encodeStroke(color: number, size: number, points: readonly Point[]): Stroke {
  let x = 0, y = 0, text = `${color}${size}`;
  for (const point of points.slice(0, inkLimits.points)) {
    const nextX = Math.round(point.x * 2), nextY = Math.round(point.y * 2);
    text += writeNumber(nextX - x) + writeNumber(nextY - y); x = nextX; y = nextY;
  }
  return text;
}
export function decodeStroke(stroke: Stroke): { color: number; size: number; points: Point[] } | undefined {
  if (!/^[0-5][0-2][\w-]+$/.test(stroke)) return;
  const numbers: number[] = [];
  let value = 0, scale = 1, open = false;
  for (let i = 2; i < stroke.length; i++) {
    const code = at.get(stroke[i])!;
    value += (code & 31) * scale; open = code > 31;
    if (open) { scale *= 32; if (scale > 32 ** 4) return; } else { numbers.push(value % 2 ? -(value + 1) / 2 : value / 2); value = 0; scale = 1; }
  }
  if (open || numbers.length % 2 || numbers.length > inkLimits.points * 2) return;
  const points: Point[] = [];
  let x = 0, y = 0;
  for (let i = 0; i < numbers.length; i += 2) {
    x += numbers[i]; y += numbers[i + 1];
    if (x < -200 || x > paperWidth * 2 + 200 || y < -200 || y > inkLimits.reach * 2) return;
    points.push({ x: x / 2, y: y / 2 });
  }
  return { color: Number(stroke[0]), size: Number(stroke[1]), points };
}

/** 선분에서 점까지의 거리 */
export function gap(point: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y, length = dx * dx + dy * dy, t = length ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length)) : 0;
  return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
}
/** 모양이 달라지지 않는 점을 뺀다. 한 점에 머문 획은 점 하나로 남긴다. */
export function thin(points: readonly Point[], slack = 0.4): Point[] {
  if (points.length < 3) return points.length === 2 && Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) < 0.5 ? [points[0]] : [...points];
  const keep = new Set([0, points.length - 1]), work: [number, number][] = [[0, points.length - 1]];
  while (work.length) {
    const [from, to] = work.pop()!;
    let far = slack, middle = -1;
    for (let i = from + 1; i < to; i++) { const away = gap(points[i], points[from], points[to]); if (away > far) { far = away; middle = i; } }
    if (middle > 0) { keep.add(middle); work.push([from, middle], [middle, to]); }
  }
  const left = points.filter((_, i) => keep.has(i));
  return left.length === 2 ? thin(left) : left;
}
const round = (value: number) => Math.round(value * 100) / 100;
/** 점 사이를 부드럽게 잇는 SVG 경로 */
export function pathOf(points: readonly Point[]): string {
  if (!points.length) return '';
  const [first] = points, last = points[points.length - 1];
  if (points.length === 1) return `M${round(first.x)} ${round(first.y)}h.01`;
  let path = `M${round(first.x)} ${round(first.y)}`;
  for (let i = 1; i < points.length - 1; i++) path += `Q${round(points[i].x)} ${round(points[i].y)} ${round((points[i].x + points[i + 1].x) / 2)} ${round((points[i].y + points[i + 1].y) / 2)}`;
  return `${path}L${round(last.x)} ${round(last.y)}`;
}
/** 지우개가 지나간 자리에 닿은 획인지 본다. */
export function touches(stroke: Stroke, from: Point, to: Point, reach = 7): boolean {
  const found = decodeStroke(stroke);
  if (!found) return false;
  const { points, color, size } = found, near = reach + inkWidth(color, size) / 2;
  const cross = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  return points.some((point, i) => {
    const next = points[i + 1] ?? point;
    return gap(point, from, to) <= near || gap(from, point, next) <= near || gap(to, point, next) <= near || (cross(point, next, from) * cross(point, next, to) < 0 && cross(from, to, point) * cross(from, to, next) < 0);
  });
}
/** 저장한 필기. 읽을 수 없는 획은 뺀다. 원래 필기가 아니면 undefined다. */
export function readInk(raw: unknown): Stroke[] | undefined {
  if (!Array.isArray(raw)) return;
  let room = inkLimits.block;
  return raw.slice(0, inkLimits.strokes).filter((stroke): stroke is Stroke => typeof stroke === 'string' && (room -= stroke.length) >= 0 && !!decodeStroke(stroke));
}
/** 조각의 필기를 바꾼다. 비우면 항목을 없앤다. 너무 많으면 까닭을 돌려준다. */
export function setInk(book: Textbook, id: string, ink: readonly Stroke[], now = Date.now()): Textbook | string {
  if (ink.length > inkLimits.strokes || ink.reduce((sum, stroke) => sum + stroke.length, 0) > inkLimits.block) return '이 조각에는 필기를 더 넣을 수 없습니다. 빈 필기장을 더해 이어서 쓰세요.';
  if (book.blocks.reduce((sum, block) => sum + (block.id === id ? 0 : block.ink?.reduce((all, stroke) => all + stroke.length, 0) ?? 0), 0) + ink.reduce((sum, stroke) => sum + stroke.length, 0) > inkLimits.book) return '이 교재에는 필기를 더 넣을 수 없습니다. 새 교재를 만들어 이어서 쓰세요.';
  return { ...book, updatedAt: now, blocks: book.blocks.map(block => { if (block.id !== id) return block; const { ink: _, ...rest } = block; return { ...rest, ...(ink.length ? { ink: [...ink] } : {}) } as Block; }) };
}
