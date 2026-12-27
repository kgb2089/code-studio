import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { getLearningTopicById, ALL_LEARNING_TOPICS } from '../src/learning';
import { generateLearningSteps } from '../src/learning/generators';
import { guideLoaders } from '../src/learning/guides';
import { decodeStroke, encodeStroke, gap, inkColors, inkLimits, inkWidth, isMarker, paperWidth, pathOf, readInk, setInk, thin, touches, type Point } from '../src/textbook/ink';
import { bookFile, readBookFile } from '../src/textbook/exchange';
import { lessonBlocks, stepBlocks } from '../src/textbook/lesson';
import { blockNode, sheetNode, toHtml } from '../src/textbook/page';
import { addBlocks, changeBlock, createBook, moveBlock, readBlock, readBook, readBooks, sheetHeights, type Textbook } from '../src/textbook/records';
import * as backup from '../src/storage/backup';
import * as api from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';

/** 손으로 쓴 글씨처럼 조금씩 휘는 획 */
const wave = (count: number, x = 40, y = 60): Point[] => Array.from({ length: count }, (_, i) => ({ x: x + i * 1.7, y: y + Math.sin(i / 4) * 12 }));
const book = (): Textbook => addBlocks(createBook('필기', 1), [{ type: 'code', language: 'python', name: 'a.py', code: 'print(1)\n', output: '1' }, { type: 'text', text: '설명' }], undefined, 1) as Textbook;

describe('획의 형식', () => {
  it('0.5픽셀까지 지키고, 한 점을 두 글자쯤으로 적는다', () => {
    const points = wave(300), stroke = encodeStroke(2, 1, points), back = decodeStroke(stroke)!;
    expect(back.color).toBe(2); expect(back.size).toBe(1); expect(back.points).toHaveLength(300); back.points.forEach((point, i) => { expect(Math.abs(point.x - points[i].x)).toBeLessThanOrEqual(0.251); expect(Math.abs(point.y - points[i].y)).toBeLessThanOrEqual(0.251); });
    expect(stroke.length / 300).toBeLessThan(2.1); expect(encodeStroke(0, 0, [{ x: -4, y: 12000.5 }, { x: 684, y: 0 }]).slice(2)).toMatch(/^[\w-]+$/); expect(decodeStroke(encodeStroke(0, 0, [{ x: -4, y: 12000.5 }, { x: 684, y: 0 }]))!.points).toEqual([{ x: -4, y: 12000.5 }, { x: 684, y: 0 }]);
    // 한 쪽을 가득 채운 글씨(300획)도 수십 KB를 넘지 않는다.
    const page = Array.from({ length: 300 }, (_, i) => encodeStroke(0, 1, thin(wave(30, (i % 20) * 32, Math.floor(i / 20) * 30)))); expect(page.join('').length).toBeLessThan(15_000);
  });
  it('손상된 획은 읽지 않고, 읽을 수 있는 획만 남긴다', () => {
    const good = encodeStroke(1, 2, wave(5));
    for (const bad of ['', '0', '01', '61AA', '03AA', '00A', '00AAA', '00!!', '00g', '00gggggggA', '00' + 'AA'.repeat(inkLimits.points + 1), encodeStroke(0, 0, [{ x: 5000, y: 0 }]), encodeStroke(0, 0, [{ x: 0, y: 90_000 }])]) expect(decodeStroke(bad), bad.slice(0, 12)).toBeUndefined();
    expect(readInk([good, 3, '00!!', good])).toEqual([good, good]); expect(readInk('x')).toBeUndefined(); expect(readInk(Array(inkLimits.strokes + 5).fill('00AA'))).toHaveLength(inkLimits.strokes);
  });
  it('모양을 지키며 점을 줄이고, 부드러운 경로로 그린다', () => {
    const straight = Array.from({ length: 50 }, (_, i) => ({ x: i, y: i * 2 })); expect(thin(straight)).toEqual([straight[0], straight[49]]); const curve = wave(200), less = thin(curve); expect(less.length).toBeLessThan(90);
    for (const point of curve) expect(Math.min(...less.slice(1).map((next, i) => gap(point, less[i], next)))).toBeLessThanOrEqual(0.41);
    expect(thin([{ x: 5, y: 5 }, { x: 5.1, y: 5 }, { x: 5, y: 5.1 }])).toHaveLength(1); expect(pathOf([])).toBe(''); expect(pathOf([{ x: 5, y: 5 }])).toBe('M5 5h.01'); expect(pathOf([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 8, y: 6 }])).toBe('M0 0Q4 0 6 3L8 6');
    expect(inkColors.map((_, i) => isMarker(i))).toEqual([false, false, false, false, true, true]); expect(inkWidth(4, 1)).toBeGreaterThan(inkWidth(0, 2));
  });
  it('지우개가 닿은 획만 고른다', () => {
    const line = encodeStroke(0, 1, [{ x: 100, y: 100 }, { x: 300, y: 100 }]), dot = encodeStroke(0, 1, [{ x: 50, y: 50 }]);
    expect(touches(line, { x: 200, y: 60 }, { x: 200, y: 140 })).toBe(true); expect(touches(line, { x: 200, y: 106 }, { x: 200, y: 106 })).toBe(true); expect(touches(line, { x: 200, y: 120 }, { x: 260, y: 125 })).toBe(false); expect(touches(line, { x: 320, y: 100 }, { x: 330, y: 100 })).toBe(false);
    expect(touches(dot, { x: 53, y: 52 }, { x: 53, y: 52 })).toBe(true); expect(touches(dot, { x: 80, y: 50 }, { x: 80, y: 50 })).toBe(false); expect(touches('00!!', { x: 0, y: 0 }, { x: 0, y: 0 })).toBe(false);
  });
});

describe('교재의 필기', () => {
  const stroke = encodeStroke(1, 1, wave(20)), marker = encodeStroke(4, 1, wave(20));
  it('조각에 붙어 옮겨지고, 내용을 고쳐도 남고, 비우면 없어진다', () => {
    const first = book(), id = first.blocks[0].id; let next = setInk(first, id, [stroke], 5) as Textbook; expect(next.updatedAt).toBe(5); expect(next.blocks[0].ink).toEqual([stroke]); expect(next.blocks[1]).toBe(first.blocks[1]);
    next = changeBlock(moveBlock(next, id, 1), id, { type: 'code', language: 'python', name: 'b.py', code: 'x' }) as Textbook; expect(next.blocks[1]).toMatchObject({ id, name: 'b.py', ink: [stroke] }); expect('ink' in (setInk(next, id, []) as Textbook).blocks[1]).toBe(false);
    expect(setInk(first, id, Array(inkLimits.strokes + 1).fill('00AA'))).toContain('더 넣을 수 없습니다'); expect(setInk(first, id, ['00' + 'A'.repeat(inkLimits.block)])).toContain('더 넣을 수 없습니다');
    const full = { ...first, blocks: [...first.blocks, ...Array.from({ length: 7 }, (_, i) => ({ id: 'z' + i, type: 'text' as const, text: '', ink: ['00' + 'A'.repeat(inkLimits.block - 2)] }))] }; expect(setInk(full, id, [stroke])).toContain('새 교재');
  });
  it('저장된 필기를 확인한다', () => {
    const raw = { id: 'a', type: 'text', text: '글', ink: [stroke, '00!!'] }; expect(readBlock(raw)).toEqual({ id: 'a', type: 'text', text: '글', ink: [stroke] }); expect(readBlock(raw, true)).toBeUndefined(); expect(readBlock({ ...raw, ink: [stroke] }, true)).toEqual({ id: 'a', type: 'text', text: '글', ink: [stroke] });
    expect(readBlock({ ...raw, ink: 'x' })).toEqual({ id: 'a', type: 'text', text: '글' }); expect(readBlock({ ...raw, ink: {} }, true)).toBeUndefined(); expect(readBlock({ ...raw, ink: [] }, true)).toEqual({ id: 'a', type: 'text', text: '글' });
    for (const height of sheetHeights) expect(readBlock({ id: 's', type: 'sheet', paper: 'grid', height })).toEqual({ id: 's', type: 'sheet', paper: 'grid', height }); expect(readBlock({ id: 's', type: 'sheet', paper: 'grid', height: 99999 })).toBeUndefined(); expect(readBlock({ id: 's', type: 'sheet', paper: '?', height: 240 })).toBeUndefined();
    const damaged = setInk(book(), 'none', []) as Textbook; (damaged.blocks[0] as { ink?: unknown }).ink = ['??']; expect(() => readBooks([damaged])).toThrow('교재'); expect(readBook(damaged)!.blocks[0].ink).toBeUndefined();
  });
  it('필기한 조각만 정한 폭의 종이에 놓고, 형광펜을 펜 아래에 그린다', () => {
    const base = book(), id = base.blocks[0].id, inked = (setInk(base, id, [stroke, marker]) as Textbook).blocks[0]; expect(toHtml(blockNode(base.blocks[0]))).not.toContain('bk-sheet'); const html = toHtml(blockNode(inked));
    expect(html).toMatch(/^<div class="bk-inked"><div class="bk-sheet"><section/); expect(html).toContain('aria-label="필기 2획"'); expect(html.indexOf('bk-marker')).toBeLessThan(html.indexOf('class="bk-pen1"')); expect(html).toContain('stroke-width="2.4"'); expect(toHtml(sheetNode(base.blocks[1]))).not.toContain('bk-ink');
    const count = (paper: 'lined' | 'grid' | 'plain') => toHtml(blockNode({ id: 's', type: 'sheet', paper, height: 240 })).split('<line').length - 1; expect([count('plain'), count('lined')]).toEqual([0, 7]); expect(count('grid')).toBeGreaterThan(30); expect(paperWidth).toBeLessThanOrEqual((210 - 28) / 25.4 * 96);
  });
  it('HTML로 내보내고 다시 받아도 같은 필기가 남는다', () => {
    const base = book(), inked = addBlocks(setInk(base, base.blocks[0].id, [stroke, marker]) as Textbook, [{ type: 'sheet', paper: 'lined', height: 480 }]) as Textbook, { text } = bookFile(inked); expect(text).toContain('<path'); expect(text).toContain('.bk-sheet {'); expect(text).not.toMatch(/<script(?! type="application\/json")/);
    expect(readBookFile(text).blocks).toEqual(inked.blocks); expect(() => readBookFile(text.replace(stroke, stroke.slice(0, -1)))).toThrow('손상');
  });
  it('전체 백업과 복원, 복원 전 사본에 필기가 들어간다', async () => {
    const data = createInitialData(), layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false }, inked = setInk(book(), 'x', []) as Textbook; inked.blocks[0].ink = [stroke];
    const raw = backup.serializeBackup(data.projects, data.files, { settings: DEFAULT_SETTINGS, session: { ...data.session, testCases: [] }, layout, textbooks: [inked] }); expect(backup.parseWorkspace(raw).extras!.textbooks).toEqual([inked]);
    await api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, layout, undefined, [inked]); expect((await api.loadBooks())[0].blocks[0].ink).toEqual([stroke]); await api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, layout, raw, []); expect(backup.parseWorkspace((await api.readBeforeRestore())!).extras!.textbooks![0].blocks[0].ink).toEqual([stroke]);
  });
});

describe('학습 화면에서 담기', () => {
  it('모든 주제의 설명과 예제 코드를 교재에 담을 수 있다', async () => {
    for (const topic of ALL_LEARNING_TOPICS) {
      const guide = (await guideLoaders[topic.id]()).default, blocks = lessonBlocks(topic, guide, topic.cCode, 'c'), made = addBlocks(createBook('담기'), blocks); expect(typeof made, topic.id).toBe('object'); const html = toHtml(blockNode((made as Textbook).blocks[0]));
      expect(html).toContain(`<h2>${topic.title.replace(/[&<>"']/g, letter => `&#${letter.charCodeAt(0)};`)}</h2>`); expect(html).toContain('용어'); expect(html, topic.id).not.toMatch(/\*\*|undefined/); expect((made as Textbook).blocks[1]).toMatchObject({ type: 'code', language: 'c', code: topic.cCode });
    }
    expect(lessonBlocks(ALL_LEARNING_TOPICS[0], undefined, 'x', 'python')[0]).toMatchObject({ type: 'text' });
  });
  it('표로 그린 단계는 글자 표로 담고, 그림이 없으면 알린다', async () => {
    const bag = ALL_LEARNING_TOPICS.find(topic => topic.visualKind === 'dp-table')!, steps = generateLearningSteps(bag.id, bag.defaultInput), [made] = await stepBlocks(bag, steps.at(-1)!, steps.length - 1, steps.length, null); if (made.type !== 'text') throw new Error('글이 아닙니다.');
    const table = made.text.split('```')[1].trim().split('\n'); expect(new Set(made.text.split('```')[1].replace(/^\n|\n$/g, '').split('\n').map(row => row.length)).size).toBe(1); expect(table.length).toBe((steps.at(-1)!.state.dp as number[][]).length + 1); expect(made.text).toContain(`${steps.length}/${steps.length}단계`);
    const recursion = ALL_LEARNING_TOPICS.find(topic => topic.visualKind === 'recursion')!; for (const input of ['4', 'fib 4']) for (const [i, step] of generateLearningSteps(recursion.id, input).entries()) { const [block] = await stepBlocks(recursion, step, i, 9, null); expect(block.type === 'text' && block.text).toMatch(/```\n(?:모든 호출이 끝났습니다\.|#\d+ (?:factorial|fib)\(4\))/); }
    await expect(stepBlocks(getLearningTopicById('algo-bubble-sort')!, generateLearningSteps('algo-bubble-sort', '3, 1')[0], 0, 5, null)).rejects.toThrow('그림이 없습니다');
  });
});
