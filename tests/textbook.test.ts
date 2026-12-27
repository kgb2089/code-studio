import 'fake-indexeddb/auto';
import path from 'node:path';
import { IDBFactory } from 'fake-indexeddb';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLinkedListTracker } from '../src/components/linkedListSteps';
import { createTreeTracker } from '../src/components/treeSteps';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { bookFile, bookFormat, readBookFile } from '../src/textbook/exchange';
import { blockNode, headingsOf, textNodes, toHtml } from '../src/textbook/page';
import { addBlocks, bookKey, bookSize, changeBlock, createBook, dropBlock, isImage, limits, moveBlock, readBook, readBooks, type NewBlock, type Scene, type Textbook } from '../src/textbook/records';
import { captureScene } from '../src/textbook/scene';
import type { Language } from '../src/types/ide';
import type { TraceResult, TraceVariable } from '../src/types/trace';

const now = 1_800_000_000_000, png = 'data:image/png;base64,aGVsbG8=';
const scene: Scene = { language: 'python', file: 'main.py', step: 3, total: 9, line: 2, text: '값 변경', from: 1, code: ['a = [1, 2]', 'a[0] = 5'], calls: ['전역'], output: '1',
  items: [{ kind: 'value', name: 'x', text: '3', changed: true }, { kind: 'cells', name: 'a', items: ['5', '2'], marks: [0], more: 4 }, { kind: 'grid', name: 'g', rows: [['1', '2'], ['3', '4']], marks: [[1, 0]], more: true },
    { kind: 'pairs', name: 'd', rows: [['키', '값']], marks: [0], more: 0 }, { kind: 'chain', name: 'head', items: ['1', '2'], marks: [1], end: 'None' }, { kind: 'tree', name: '트리', root: 1, nodes: [{ id: 1, text: '5', left: 2, mark: true }, { id: 2, text: '3' }] }] };
const all: NewBlock[] = [{ type: 'text', text: '# 정렬\n처음' }, { type: 'code', language: 'python', name: 'main.py', code: 'print(1)\n', input: '3', output: '1' }, { type: 'scene', scene, caption: '바뀐 때' }, { type: 'figure', image: png, caption: '' }];
const make = (blocks = all, title = '내 정리') => addBlocks(createBook(title, now), blocks, undefined, now + 1) as Textbook;
const html = (text: string) => textNodes(text).map(toHtml).join('');
const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

describe('교재 고치기', () => {
  it('조각을 넣고, 고치고, 옮기고, 뺀다', () => {
    const book = make(); expect(book).toMatchObject({ title: '내 정리', createdAt: now, updatedAt: now + 1 }); expect(book.blocks.map(block => block.type)).toEqual(['text', 'code', 'scene', 'figure']); expect(new Set(book.blocks.map(block => block.id)).size).toBe(4);
    const [first, second] = book.blocks; expect(moveBlock(book, first.id, 1).blocks.map(block => block.type)).toEqual(['code', 'text', 'scene', 'figure']); expect(moveBlock(book, first.id, -1)).toBe(book); expect(dropBlock(book, second.id).blocks).toHaveLength(3);
    expect((changeBlock(book, first.id, { type: 'text', text: '새 글' }) as Textbook).blocks[0]).toEqual({ id: first.id, type: 'text', text: '새 글' }); expect((addBlocks(book, [{ type: 'text', text: '앞' }], 1) as Textbook).blocks[1]).toMatchObject({ text: '앞' }); expect(createBook(' \n ').title).toBe('이름 없는 교재'); expect(createBook('가\u202e나\n다').title).toBe('가 나 다');
  });
  it('너무 크면 까닭을 알리거나 뒷부분을 줄인다', () => {
    const book = make(); expect(addBlocks(book, [{ type: 'code', language: 'c', name: '', code: 'x'.repeat(limits.code + 1) }])).toContain('코드가 너무'); expect(addBlocks(book, [{ type: 'figure', image: png + 'A'.repeat(limits.figure), caption: '' }])).toContain('그림이 너무');
    expect(addBlocks(book, [{ type: 'scene', scene: { ...scene, text: 'x'.repeat(limits.scene) }, caption: '' }])).toContain('값이 너무 많아'); expect(addBlocks(book, Array(limits.blocks).fill({ type: 'text', text: '' }))).toContain('200개'); expect(addBlocks(book, Array(5).fill({ type: 'figure', image: png + 'A'.repeat(1_400_000), caption: '' }))).toContain('너무 커졌습니다');
    const long = (addBlocks(book, [{ type: 'code', language: 'c', name: 'a.c', code: '', output: 'x'.repeat(limits.output * 2) }]) as Textbook).blocks[4]; expect(long).toMatchObject({ output: expect.stringMatching(/생략\)$/) }); expect((long as { output: string }).output.length).toBeLessThanOrEqual(limits.output); expect(readBook(copy({ ...book, blocks: [long] }), true)).toBeDefined();
  });
  it('저장한 교재는 읽을 수 있는 조각만 살리고, 백업은 하나라도 틀리면 멈춘다', () => {
    const book = make(); expect(readBook(copy(book), true)).toEqual(book); expect(readBooks(copy([book]))).toEqual([book]);
    const damages: ((data: any) => void)[] = [data => { data.blocks[0].text = 3; }, data => { data.blocks[1].language = 'js'; }, data => { data.blocks[3].image = 'https://example.test/a.png'; }, data => { data.blocks[3].image = 'data:image/png;base64,"onerror='; }, data => { data.blocks[2].scene.items[0].kind = 'html'; }, data => { data.blocks[2].scene.items[5].nodes[1].id = 1; }, data => { data.blocks[2].scene.items[2].rows = 'x'; }, data => { data.blocks[2].caption = undefined; }, data => { data.blocks[1].id = data.blocks[0].id; }];
    for (const damage of damages) { const data = copy(book); damage(data); expect(readBook(data, true)).toBeUndefined(); expect(readBook(data)!.blocks).toHaveLength(3); expect(() => readBooks([data])).toThrow('교재'); }
    for (const bad of [null, { ...book, id: '../x' }, { ...book, title: '' }, { ...book, createdAt: 'x' }, { ...book, blocks: {} }]) expect(readBook(bad)).toBeUndefined(); expect(() => readBooks([book, book])).toThrow(); expect(() => readBooks({})).toThrow(); expect(isImage(png)).toBe(true);
  });
});

describe('화면과 파일', () => {
  it('제목, 목록, 굵은 글과 코드만 바꾸고 나머지는 쓴 그대로 둔다', () => {
    expect(html('# 큰 제목\n## 작은\n본문 **굵게** `a<b`\n다음 줄\n\n새 문단')).toBe('<h2>큰 제목</h2><h3>작은</h3><p>본문 <strong>굵게</strong> <code>a&#60;b</code><br/>다음 줄</p><p>새 문단</p>');
    expect(html('- 하나\n- 둘\n3. 셋\n4. 넷')).toBe('<ul><li>하나</li><li>둘</li></ul><ol start="3"><li>셋</li><li>넷</li></ol>'); expect(html('```\n# 코드\n<b>\n```\n끝')).toBe('<pre># 코드\n&#60;b&#62;</pre><p>끝</p>'); expect(html('#제목 아님\n**\n2 * 3 * 4')).toBe('<p>#제목 아님<br/>**<br/>2 * 3 * 4</p>'); expect(html('<script>alert(1)</script>')).toBe('<p>&#60;script&#62;alert(1)&#60;/script&#62;</p>');
    expect(headingsOf(make([{ type: 'text', text: '# 하나\n### 셋\n```\n# 코드\n```\n## **둘**' }]))).toEqual(['하나', '둘']);
  });
  it('장면의 값, 바뀐 칸, 표, 노드와 트리를 모두 그린다', () => {
    const shown = toHtml(blockNode(make().blocks[2])), page = new DOMParserLike(shown);
    expect(page.count('bk-line bk-now')).toBe(1); expect(page.count('bk-cell bk-mark')).toBe(2); expect(page.count('<td class="bk-mark">3</td>')).toBe(1); expect(page.count('<rect')).toBe(2); expect(page.count('<line')).toBe(1); for (const text of ['3/9단계 · 2줄', '외 4개', '일부만', 'None', '바뀐 때', '여기까지의 출력']) expect(shown).toContain(text); expect(shown).not.toContain('열린 함수');
    const loop = toHtml(blockNode({ id: 'x', type: 'scene', caption: '', scene: { ...scene, items: [{ kind: 'tree', name: 't', root: 1, nodes: [{ id: 1, text: 'a', left: 2 }, { id: 2, text: 'b', left: 1 }] }, { kind: 'tree', name: '빈', nodes: [] }] } })); expect(loop.match(/<rect/g)).toHaveLength(2); expect(loop).not.toContain('NaN'); expect(loop).not.toContain('Infinity');
  });
  it('내보낸 HTML 하나를 다시 받으면 같은 교재가 된다', () => {
    const tricky = make([...all, { type: 'text', text: '</script><script>alert(1)</script>\u2028<!--' }, { type: 'code', language: 'c', name: 'a"b.c', code: '#include <stdio.h>\nchar *s = "<b>&amp;";\n', output: '' }], '정렬 / <b>정리</b>'), { name, text } = bookFile(tricky);
    expect(name).toBe('교재_정렬_b_정리_b.html'); expect(text.match(/<script/g)).toHaveLength(1); expect(text).toContain("default-src 'none'"); expect(text).not.toContain('<b>정리'); expect(text).not.toMatch(/https?:\/\/(?!www\.w3)/); expect(text).toContain('.bk-page'); expect(text).toContain('(출력 없음)');
    const got = readBookFile(text, now + 9); expect(got.id).not.toBe(tricky.id); expect(got).toMatchObject({ title: tricky.title, createdAt: now + 9 }); expect(got.blocks).toEqual(tricky.blocks); expect(bookFile(make([{ type: 'text', text: '# 가\n# 나\n# 다' }])).text).toContain('차례');
  });
  it('교재 파일이 아니거나 손상되면 까닭을 알려 준다', () => {
    const { text } = bookFile(make()), swap = (from: string, to: string) => { expect(text).toContain(from); return text.replace(from, to); };
    expect(() => readBookFile('<html></html>')).toThrow('내보낸 교재 파일이 아닙니다'); expect(() => readBookFile(text.slice(0, -40))).toThrow('아닙니다'); expect(() => readBookFile(swap('"format":', '"format"'))).toThrow('읽을 수 없습니다'); expect(() => readBookFile(swap(bookFormat, 'code-studio-textbook-v2'))).toThrow('업데이트'); expect(() => readBookFile(swap('"type":"figure"', '"type":"html"'))).toThrow('손상');
  });
});
class DOMParserLike { constructor(private text: string) {} count(part: string) { return this.text.split(part).length - 1; } }

describe('실제 추적에서 장면 담기', () => {
  let reply: { type: string; result: TraceResult; error?: string }; const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
  async function trace(language: Language, code: string) {
    vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' } } }); vi.stubGlobal('self', { postMessage(msg: typeof reply) { if (!['status', 'prepared'].includes(msg.type)) reply = msg; } });
    if (!handlers.has(language)) { if (language === 'python') await import('../src/workers/python.worker'); else await import('../src/workers/c.worker'); handlers.set(language, self.onmessage as never); }
    const filename = language === 'c' ? 'main.c' : 'main.py'; await handlers.get(language)!({ data: { type: 'trace', id: '1', baseUrl: path.resolve('node_modules'), filename, code, stdin: '', maxSteps: 300, files: { [filename]: code } } });
    if (reply.type !== 'trace-result') throw new Error(reply.error); expect(reply.result.stderr).toBe(''); const { steps } = reply.result, linked = createLinkedListTracker(steps, language), tree = createTreeTracker(language, code.split('\n'));
    const visible = (step: typeof steps[number]): TraceVariable[] => [...new Map([...step.globals, ...step.frames.at(-1)!.locals].map(item => [item.name, item])).values()];
    const extra = steps.map(step => ({ tree: tree(step), linked: linked(step, visible(step)) }));
    return { steps, at: (i: number) => captureScene({ step: steps.at(i)!, previous: steps[steps.indexOf(steps.at(i)!) - 1], total: steps.length, text: '📌 변수 갱신', language, ...extra.at(i)! }, code, filename) };
  }
  const find = (value: Scene, name: string) => value.items.find(item => item.name === name);
  afterAll(() => vi.unstubAllGlobals());
  it('Python의 리스트, 표, 딕셔너리와 호출을 담고 바뀐 칸을 표시한다', async () => {
    const got = await trace('python', 'a = [3, 1, 2]\ng = [[0, 0], [0, 0]]\nd = {"x": 1}\na[1] = 9\ng[1][0] = 7\nd["x"] = 5\nb = list(range(60))\ndef f(n):\n    return n if n < 1 else f(n - 1)\nprint(f(2))\n');
    const scenes = got.steps.map((_, i) => got.at(i)), marked = (name: string) => scenes.map(value => find(value, name)).filter(item => item && 'marks' in item && item.marks.length); expect(marked('a')).toEqual([{ kind: 'cells', name: 'a', items: ['3', '9', '2'], marks: [1], more: 0 }]); expect(marked('g')).toEqual([{ kind: 'grid', name: 'g', rows: [['0', '0'], ['7', '0']], marks: [[1, 0]], more: false }]); expect(marked('d')).toEqual([{ kind: 'pairs', name: 'd', rows: [["'x'", '5']], marks: [0], more: 0 }]);
    expect(find(scenes.at(-1)!, 'b')).toMatchObject({ more: 30 }); expect(scenes.at(-1)).toMatchObject({ output: '0', text: '변수 갱신', step: scenes.length, total: scenes.length }); const deep = scenes.find(value => value.calls.length === 4)!; expect(deep.calls).toEqual(['전역', 'f()', 'f()', 'f()']); expect(deep.code[deep.line - deep.from]).toMatch(/def f|return n/);
    for (const value of scenes) { const block = addBlocks(createBook('x'), [{ type: 'scene', scene: value, caption: '' }]) as Textbook; expect(readBook(copy(block), true)).toEqual(block); expect(JSON.stringify(value)).not.toMatch(/py_0x|0x[0-9a-f]{4}/); }
  }, 60000);
  it('두 언어의 연결 리스트와 트리를 주소 없이 담는다', async () => {
    const list = await trace('python', 'class Node:\n    def __init__(self, value):\n        self.value = value\n        self.next = None\nhead = Node(1)\nhead.next = Node(2)\nx = 1\n'); expect(list.at(-1).items[0]).toMatchObject({ kind: 'chain', name: 'head', items: ['1', '2'], end: 'None' }); expect(find(list.at(-1), 'x')).toMatchObject({ text: '1' });
    const tree = await trace('python', 'class Node:\n    def __init__(self, value):\n        self.value = value\n        self.left = None\n        self.right = None\nroot = Node(5)\nroot.left = Node(3)\nx = 1\n'); const [shape] = tree.at(-1).items; expect(shape).toMatchObject({ kind: 'tree' }); expect((shape as { nodes: { text: string }[] }).nodes.map(node => node.text).sort()).toEqual(['3', '5']);
    const c = await trace('c', '#include <stdio.h>\n#include <stdlib.h>\nstruct Node { int value; struct Node *next; };\nint main(void) {\n    int a[3] = {4, 5, 6};\n    struct Node *head = malloc(sizeof *head);\n    head->value = 7;\n    head->next = NULL;\n    a[2] = 1;\n    int *p = &a[0];\n    printf("%d\\n", *p + head->value);\n    free(head);\n    return 0;\n}\n');
    const scenes = c.steps.map((_, i) => c.at(i)); expect(scenes.some(value => value.items.some(item => item.kind === 'chain' && item.items.join() === '7' && item.end === 'NULL'))).toBe(true); expect(scenes.some(value => { const item = find(value, 'a'); return item?.kind === 'cells' && item.items.join() === '4,5,1' && item.marks.join() === '2'; })).toBe(true); expect([...JSON.stringify(scenes).matchAll(/.{60}0x[0-9a-f]{3}.{30}/g)].map(m => m[0]).slice(0,4)).toEqual([]);
  }, 90000);
});

describe('저장과 백업', () => {
  let api: typeof import('../src/storage/db'), backup: typeof import('../src/storage/backup'), data: ReturnType<typeof createInitialData>; const local = new Map<string, string>();
  const layout = { sidebarWidth: 240, rightPanelWidth: 380, bottomHeight: 220, portraitVizHeight: 280, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
  const extras = (textbooks?: Textbook[]) => ({ settings: DEFAULT_SETTINGS, session: { ...data.session, testCases: [] }, layout, textbooks });
  const replace = (books?: Textbook[], prior?: string) => api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, layout, prior, books);
  beforeEach(async () => {
    vi.resetModules(); local.clear(); vi.stubGlobal('indexedDB', new IDBFactory()); vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', { localStorage: { getItem: (key: string) => local.get(key) ?? null, setItem: (key: string, value: string) => { local.set(key, value); }, removeItem: (key: string) => { local.delete(key); } } });
    api = await import('../src/storage/db'); backup = await import('../src/storage/backup'); data = createInitialData(); await replace(); await api.loadWorkspaceState();
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it('교재마다 저장하고, 저장에 실패하면 앞의 내용을 지킨다', async () => {
    const one = make(), two = { ...make([], '둘째'), updatedAt: now + 9 }, saved = await (await api.getDB()).get('meta', 'savedAt'); expect(await api.loadBooks()).toEqual([]); expect(await api.changeBook(one.id, () => one)).toBe(true); expect(await api.changeBook(two.id, () => two)).toBe(true); expect((await api.loadBooks()).map(book => book.title)).toEqual(['둘째', '내 정리']); expect(await (await api.getDB()).get('meta', 'savedAt')).toBe(saved);
    await Promise.all(['가', '나'].map(text => api.changeBook(one.id, old => addBlocks(old!, [{ type: 'text', text }]) as Textbook))); expect((await api.loadBooks()).find(book => book.id === one.id)!.blocks).toHaveLength(6);
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new DOMException('한도 초과', 'QuotaExceededError'); }); expect(await api.changeBook(two.id, () => ({ ...two, title: '못 씀' }))).toBe(false); expect((await api.loadBooks()).some(book => book.title === '못 씀')).toBe(false); expect(await api.changeBook(two.id, () => null)).toBe(true); expect(await api.loadBooks()).toHaveLength(1);
    await api.saveWorkspaceSnapshotSync({ ...data, settings: DEFAULT_SETTINGS }); await api.loadWorkspaceState(); expect(await api.loadBooks()).toHaveLength(1);
  });
  it('백업에 넣고 읽으며, 교재가 없으면 항목을 만들지 않는다', () => {
    const books = [make()]; expect(backup.parseWorkspace(backup.serializeBackup(data.projects, data.files, extras(books))).extras!.textbooks).toEqual(books); const without = backup.serializeBackup(data.projects, data.files, extras([])); expect(without).not.toContain('textbooks'); expect(backup.parseWorkspace(without).extras!.textbooks).toBeUndefined();
    const broken = JSON.parse(backup.serializeBackup(data.projects, data.files, extras(books))); broken.textbooks[0].blocks[0].type = '?'; expect(() => backup.parseWorkspace(JSON.stringify(broken))).toThrow('교재');
  });
  it('복원하면 교재를 바꾸고, 교재가 없는 백업이면 지금 교재를 지킨다', async () => {
    const mine = make([], '지금'), theirs = make([], '백업'); await api.changeBook(mine.id, () => mine); await replace(); expect((await api.loadBooks()).map(book => book.title)).toEqual(['지금']);
    const prior = backup.serializeBackup(data.projects, data.files, extras()); await replace([theirs], prior); expect((await api.loadBooks()).map(book => book.title)).toEqual(['백업']); expect(backup.parseWorkspace((await api.readBeforeRestore())!).extras!.textbooks!.map(book => book.title)).toEqual(['지금']);
    vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementationOnce(() => { throw new Error('거부'); }); expect((await replace([mine], prior)).indexedDB).toBe(false); vi.resetModules(); api = await import('../src/storage/db'); await api.loadWorkspaceState(); expect((await api.loadBooks()).map(book => book.title)).toEqual(['백업']); expect(await (await api.getDB()).get('meta', bookKey(mine.id))).toBeUndefined(); expect(bookSize(mine)).toBeLessThan(300);
  });
});
