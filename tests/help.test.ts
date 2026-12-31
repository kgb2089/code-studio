import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hubIds } from '../src/learning/hub';
import { area, cut, markSize, placeCard, placeMarks, spread, union, type Mark, type Rect } from '../src/help/place';
import { helpZones } from '../src/help/topics';

const files = [...readdirSync('src/components').filter(name => name.endsWith('.tsx') && name !== 'HelpGuide.tsx').map(name => 'src/components/' + name), 'src/App.tsx'], source = files.map(name => readFileSync(name, 'utf8')).join('\n');
const tags = (name: string) => [...source.matchAll(new RegExp(`${name}="([\\w-]+)"`, 'g'))].map(found => found[1]);
const items = helpZones.flatMap(zone => zone.items), view: Rect = { x: 0, y: 0, w: 1024, h: 700 }, rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const apart = (marks: readonly (Mark | undefined)[]) => marks.every((a, i) => marks.every((b, k) => k <= i || !a || !b || Math.hypot(a.x - b.x, a.y - b.y) >= markSize - 1));
const within = (marks: readonly (Mark | undefined)[], box = view) => marks.every(mark => !mark || mark.x >= box.x + 15 && mark.x <= box.x + box.w - 15 && mark.y >= box.y + 15 && mark.y <= box.y + box.h - 15);

describe('설명', () => {
  it('화면의 표시와 설명이 빠짐없이 짝을 이룬다', () => {
    expect(new Set(items.map(item => item.id)).size).toBe(items.length); expect([...new Set([...tags('data-help'), ...[...hubIds, 'sql'].map(id => `learn-${id}`)])].sort()).toEqual(items.map(item => item.id).sort()); expect([...new Set(tags('data-help-zone'))].sort()).toEqual(helpZones.map(zone => zone.id).sort());
  });
  it('짧고 읽기 쉽다', () => {
    for (const { id, name, what, when } of items) { expect(name.length, id).toBeLessThanOrEqual(12); expect(what.length, id).toBeLessThanOrEqual(90); expect(what, id).toMatch(/[.]$/); expect(when.length, id).toBeLessThanOrEqual(32); expect(when, id).toMatch(/(때|전에)$/); }
    for (const zone of helpZones) expect(new Set(zone.items.map(item => item.name)).size).toBe(zone.items.length);
  });
});

describe('번호의 자리', () => {
  it('겹치지 않게 벌리되 순서와 범위를 지킨다', () => {
    expect(spread([100, 101, 102], 0, 500, 34)).toEqual([100, 134, 168]); expect(spread([480, 490, 500], 0, 500, 34)).toEqual([432, 466, 500]); expect(spread([300, 10], 0, 500, 34)).toEqual([300, 10]); expect(spread([5, 5, 5], 0, 20, 34)).toEqual([0, 10, 20]); expect(spread([], 0, 10)).toEqual([]); expect(spread([-9], 0, 10)).toEqual([0]);
  });
  it('막대는 아래에, 옆 목록은 오른쪽에, 편집기 단추는 위에 놓고 선으로 잇는다', () => {
    const bar = rect(0, 0, 1024, 44), buttons = [rect(10, 6, 32, 32), rect(388, 8, 70, 28), rect(464, 7, 93, 30)], below = placeMarks(bar, buttons, view);
    expect(below.map(mark => mark!.y)).toEqual([66, 66, 66]); expect(below[1]).toMatchObject({ x: 423, to: { x: 423 } }); expect(below[1]!.to!.y).toBeLessThan(36);
    const side = placeMarks(rect(0, 45, 245, 655), [rect(124, 91, 110, 26), rect(8, 534, 228, 31)], view); expect(side.map(mark => mark!.x)).toEqual([267, 267]);
    const tools = placeMarks(rect(251, 45, 350, 485), [rect(413, 51, 26, 26), rect(441, 51, 26, 26), rect(469, 51, 26, 26)], view); expect(tools.every(mark => mark!.y === 23)).toBe(true); expect(apart(tools)).toBe(true);
    for (const marks of [below, side, tools]) expect(within(marks)).toBe(true);
  });
  it('밖에 자리가 없거나 선이 길면 단추에 바로 붙인다', () => {
    const phone = rect(0, 0, 390, 780), marks = placeMarks(phone, [rect(10, 20, 36, 36), rect(10, 100, 370, 200), rect(12, 102, 360, 90)], phone); expect(marks.every(mark => mark && !mark.to)).toBe(true); expect(marks[0]).toEqual({ x: 28, y: 62 }); expect(marks[1]!.y).toBe(100); expect(apart(marks)).toBe(true); expect(within(marks, phone)).toBe(true);
    // 오른쪽 끝의 단추를 왼쪽에서 가리키면 제목 위로 선이 지나간다.
    expect(placeMarks(rect(608, 45, 416, 650), [rect(865, 500, 134, 19)], view)[0]!.to).toBeUndefined();
  });
  it('다른 단추를 지나가는 선을 긋지 않고, 가려진 단추에는 번호를 붙이지 않는다', () => {
    const marks = placeMarks(rect(0, 0, 390, 90), [rect(10, 5, 36, 36), rect(8, 48, 120, 40)], rect(0, 0, 390, 700)); expect(marks[0]!.to).toBeUndefined(); expect(marks[1]!.to).toBeDefined(); expect(placeMarks(view, [undefined, rect(0, 0, 9, 9)], view)[0]).toBeUndefined();
  });
  it('무작위 배치에서도 화면을 벗어나지 않는다', () => {
    let seed = 7; const next = (max: number) => (seed = seed * 48271 % 2147483647) % max;
    for (let turn = 0; turn < 400; turn++) {
      const box = rect(0, 0, 320 + next(1100), 480 + next(700)), zone = cut(rect(next(box.w - 80), next(box.h - 80), 80 + next(900), 40 + next(900)), box), targets = Array.from({ length: 1 + next(9) }, () => cut(rect(zone.x + next(zone.w), zone.y + next(zone.h), 10 + next(200), 8 + next(100)), zone)), marks = placeMarks(zone, targets, box); expect(marks).toHaveLength(targets.length); expect(within(marks, box), JSON.stringify([box, zone, targets])).toBe(true);
    }
  });
});

describe('설명 카드의 자리', () => {
  const size = { w: 340, h: 260 }, hits = (at: { x: number; y: number }, box: Rect) => area({ ...at, ...size }, box);
  it('설명하는 단추와 구역을 가리지 않는다', () => {
    const zone = rect(608, 45, 416, 650), target = rect(626, 316, 386, 62), at = placeCard(size, view, target, [], zone); expect(hits(at, target)).toBe(0); expect(hits(at, zone)).toBe(0); expect(at.x).toBeGreaterThan(150);
    const bar = rect(0, 0, 1024, 44), marks = placeMarks(bar, [rect(388, 8, 70, 28)], view), under = placeCard(size, view, rect(388, 8, 70, 28), marks, bar, marks[0]); expect(hits(under, rect(marks[0]!.x - 15, marks[0]!.y - 15, 30, 30))).toBe(0); expect(hits(under, bar)).toBe(0);
  });
  it('좁은 화면에서는 단추 반대쪽에 둔다', () => {
    const phone = rect(0, 0, 360, 700), low = rect(10, 560, 340, 60), high = rect(10, 60, 340, 60); expect(hits(placeCard(size, phone, low, [], phone), low)).toBe(0); expect(hits(placeCard(size, phone, high, [], phone), high)).toBe(0);
    const tiny = placeCard(size, rect(0, 0, 320, 200), low, [], undefined); expect(tiny).toEqual({ x: 10, y: 10 });
  });
  it('겹치는 넓이와 묶은 자리를 셈한다', () => { expect(area(rect(0, 0, 10, 10), rect(5, 5, 10, 10))).toBe(25); expect(area(rect(0, 0, 5, 5), rect(9, 9, 5, 5))).toBe(0); expect(union([rect(5, 5, 5, 5), rect(0, 0, 0, 9), rect(20, 1, 2, 2)])).toEqual(rect(5, 1, 17, 9)); expect(union([])).toBeUndefined(); });
});
