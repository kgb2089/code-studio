import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';

/** 앱과 같은 워커·WASM을 쓴다. 동기 요청은 Node에 없으므로 물어볼 때마다 정해 둔 답을 바로 돌려준다. */
type Message = { type: string; id: string; key?: string; stdout?: string; stderr?: string; result?: ExecutionResult & Partial<TraceResult>; error?: string };
const handlers = {} as Record<Language, (event: { data: unknown }) => Promise<void>>;
let messages: Message[] = [];
let answers: (string | null)[] = [];
let connected = true;
let failures = 0;
let empties = 0;
let requests: string[] = [];
let answered = 0;
let id = 0;

class TestRequest {
  status = 0; responseText = ''; private url = ''; private mark = true;
  open(method: string, url: string, asynchronous: boolean) { expect([method, asynchronous]).toEqual(['GET', false]); this.url = url; }
  getResponseHeader(name: string) { expect(name).toBe('X-Code-Studio-Input'); return this.mark ? '1' : null; }
  send() {
    requests.push(this.url);
    if (!connected) { this.status = 404; this.mark = false; return; }
    this.status = 200;
    if (this.url.endsWith('/ready')) return;
    if (failures) { failures--; throw new Error('서비스 워커가 다시 시작함'); }
    if (empties) { empties--; this.status = 204; return; }
    this.responseText = JSON.stringify({ text: answers[answered++] ?? null });
  }
}

beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' } } });
  vi.stubGlobal('XMLHttpRequest', TestRequest);
  vi.stubGlobal('self', { postMessage: (msg: Message) => { if (msg.type !== 'status') messages.push(structuredClone(msg)); } });
  await import('../src/workers/python.worker'); handlers.python = self.onmessage as never;
  await import('../src/workers/c.worker'); handlers.c = self.onmessage as never;
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(() => { messages = []; requests = []; answers = []; answered = failures = empties = 0; connected = true; });

async function run(language: Language, code: string, replies: (string | null)[], extra: Record<string, unknown> = {}) {
  answers = replies;
  answered = 0;
  const filename = language === 'c' ? 'main.c' : 'main.py';
  await handlers[language]({ data: { type: 'run', id: String(++id), baseUrl: path.resolve('node_modules') + '/', filename, code, stdin: '', files: { [filename]: code }, interactive: true, ...extra } });
  const last = messages.at(-1)!;
  expect(last.type, last.error).toMatch(/^(run|trace)-result$/);
  return last.result!;
}
const asked = () => messages.filter(msg => msg.type === 'input').map(msg => msg.stdout);
const c = (body: string) => `#include <stdio.h>\n#include <string.h>\nint main(void) {\n${body}\n    return 0;\n}\n`;

describe('Python', () => {
  it('input()마다 그때까지의 출력을 보여 주고 받은 줄로 이어 간다', async () => {
    const result = await run('python', 'name = input("이름: ")\nprint("반가워요,", name)\nage = int(input("나이: "))\nprint(age + 1)', ['민지\n', '19\n']);
    expect(asked()).toEqual(['이름: ', '이름: 반가워요, 민지\n나이: ']);
    expect(result).toMatchObject({ ok: true, stdout: '이름: 반가워요, 민지\n나이: 20\n', stderr: '' });
  });
  it('여러 줄을 한 번에 보내면 남은 줄을 먼저 쓴 뒤에 다시 묻는다', async () => {
    const result = await run('python', 'print([input() for _ in range(4)])', ['a\nb\n\n', 'd\n']);
    expect(result.stdout).toBe("['a', 'b', '', 'd']\n"); expect(asked()).toHaveLength(2);
  });
  it('sys.stdin을 끝까지 읽는 코드는 입력 끝을 보내면 마친다', async () => {
    expect((await run('python', 'import sys\nprint(sum(int(x) for line in sys.stdin for x in line.split()))', ['1 2\n', '3\n', null])).stdout).toBe('6\n');
    expect((await run('python', 'import sys\nprint(repr(sys.stdin.read()), repr(sys.stdin.read()), repr(sys.stdin.readline()))', ['가\n', '나', null])).stdout).toBe("'가\\n나' '' ''\n");
    expect((await run('python', 'import sys\nprint(repr(sys.stdin.read(3)), repr(sys.stdin.readline(2)), repr(sys.stdin.readline()))', ['ab\ncde\n'])).stdout).toBe("'ab\\n' 'cd' 'e\\n'\n");
  });
  it('input()에서 입력 끝을 보내면 EOFError가 되고 한 번 끝난 뒤에는 다시 묻지 않는다', async () => {
    const result = await run('python', 'try:\n    input()\nexcept EOFError:\n    print("끝")\ninput()', [null, '늦은 입력\n']);
    expect(result.stdout).toBe('끝\n'); expect(result.stderr).toContain('EOFError'); expect(asked()).toHaveLength(1);
  });
  it('표준 오류도 기다리기 전에 함께 보낸다', async () => {
    await run('python', 'import sys\nprint("주의", file=sys.stderr)\ninput()', ['\n']);
    expect(messages.find(msg => msg.type === 'input')!.stderr).toBe('주의\n');
  });
  it('모듈 안에서 읽는 입력도 묻는다', async () => {
    const files = { 'reader.py': 'def ask():\n    return input("? ")', 'main.py': 'from reader import ask\nprint(ask())' };
    expect((await run('python', files['main.py'], ['값\n'], { files })).stdout).toBe('? 값\n');
  });
});

describe('C17', () => {
  it('줄바꿈 없는 안내 문장도 기다리기 전에 보인다', async () => {
    const result = await run('c', c('    int a, b;\n    printf("첫째: ");\n    scanf("%d", &a);\n    printf("둘째: ");\n    scanf("%d", &b);\n    printf("합 %d\\n", a + b);'), ['3\n', '4\n']);
    expect(asked()).toEqual(['첫째: ', '첫째: 둘째: ']);
    expect(result).toMatchObject({ ok: true, stdout: '첫째: 둘째: 합 7\n', compileOutput: '' });
  });
  it('한 줄에 적은 여러 값은 다시 묻지 않고 모자랄 때만 묻는다', async () => {
    expect((await run('c', c('    int sum = 0, x;\n    for (int i = 0; i < 4; i++) {\n        scanf("%d", &x);\n        sum += x;\n    }\n    printf("%d\\n", sum);'), ['1 2 3\n', '4\n'])).stdout).toBe('10\n');
    expect(asked()).toHaveLength(2);
  });
  it('fgets와 getchar도 묻고 한글을 그대로 받는다', async () => {
    const result = await run('c', c('    char line[64];\n    fgets(line, sizeof line, stdin);\n    line[strcspn(line, "\\n")] = 0;\n    int next = getchar();\n    printf("[%s] %c\\n", line, next);'), ['안녕 하세요\n', 'x\n']);
    expect(result.stdout).toBe('[안녕 하세요] x\n'); expect(asked()).toHaveLength(2);
  });
  it('입력 끝을 보내면 EOF가 되고 다시 묻지 않는다', async () => {
    const result = await run('c', c('    int x, count = 0;\n    while (scanf("%d", &x) == 1) count++;\n    printf("%d %d %d\\n", count, getchar() == EOF, feof(stdin) != 0);'), ['5 6\n', '7\n', null, '8\n']);
    expect(result.stdout).toBe('3 1 1\n'); expect(asked()).toHaveLength(3);
  });
  it('긴 줄과 버퍼보다 큰 입력도 빠뜨리지 않는다', async () => {
    const result = await run('c', c('    int ch, count = 0;\n    while ((ch = getchar()) != EOF) count++;\n    printf("%d\\n", count);'), ['가'.repeat(5000) + '\n', null]);
    expect(result.stdout).toBe('15001\n');
  });
  it('컴파일 오류면 묻지 않고, 물어볼 수 있게 컴파일해도 경고와 오류의 위치가 같다', async () => {
    const code = '#include <stdio.h>\nint main(void) {\n    int unused;\n    printf("%d\\n", missing);\n}\n';
    const result = await run('c', code, []);
    const plain = await run('c', code, [], { interactive: undefined });
    expect(asked()).toEqual([]); expect(result.diagnostics).toEqual(plain.diagnostics); expect(result.compileOutput).toBe(plain.compileOutput);
  });
});

describe.each([['python', 'for i in range(2):\n    n = int(input("수: "))\n    print(n * 2)'],
  ['c', '#include <stdio.h>\nint main(void) {\n    for (int i = 0; i < 2; i++) {\n        int n;\n        printf("수: ");\n        scanf("%d", &n);\n        printf("%d\\n", n * 2);\n    }\n    return 0;\n}']] as const)('%s 공통', (language, code) => {
  it('추적과 중단점 실행에서도 묻고 미리 적은 입력과 같은 단계를 기록한다', async () => {
    for (const extra of [{ type: 'trace', maxSteps: 400 }, { type: 'trace', maxSteps: 400, breakpoints: [language === 'c' ? 7 : 3] }]) {
      messages = [];
      const live = await run(language, code, ['3\n', '5\n'], extra);
      expect(asked()).toEqual(['수: ', '수: 6\n수: ']);
      const typed = await run(language, code, [], { ...extra, interactive: undefined, stdin: '3\n5\n' });
      const shape = (result: typeof live) => result.steps!.map(step => [step.line, step.event, step.stdout, step.frames.map(f => f.locals.map(v => v.name + v.value.display))]);
      expect(live.stdout).toBe('수: 6\n수: 10\n'); expect(shape(live)).toEqual(shape(typed)); expect(live.steps!.length).toBeGreaterThan(1);
    }
  });
  it('요청하지 않으면 통로를 확인하지도 않고 지금까지처럼 적어 둔 입력만 쓴다', async () => {
    const result = await run(language, code, ['9\n'], { interactive: undefined, stdin: '1\n2\n' });
    expect(result.stdout).toBe('수: 2\n수: 4\n'); expect(requests).toEqual([]); expect(asked()).toEqual([]);
  });
  it('서비스 워커가 받지 못하면 묻지 않고 빈 입력으로 실행한다', async () => {
    connected = false;
    const result = await run(language, code, ['9\n']);
    expect(asked()).toEqual([]); expect(requests).toHaveLength(1);
    if (language === 'python') expect(result.stderr).toContain('EOFError');
  });
  it('아직 답이 없거나 서비스 워커가 다시 시작해도 같은 입력을 다시 묻는다', async () => {
    failures = 5; empties = 300;
    expect((await run(language, code, ['3\n', '5\n'])).stdout).toBe('수: 6\n수: 10\n');
    expect(asked()).toHaveLength(2); expect(new Set(requests).size).toBe(3);
    expect(messages.filter(msg => msg.type === 'input-done')).toHaveLength(2);
  });
  it('통로가 완전히 끊기면 입력이 끝난 것으로 보고 멈추지 않는다', async () => {
    failures = 1000;
    await run(language, code, ['3\n']);
    expect(asked()).toHaveLength(1); expect(requests.length).toBeLessThan(30);
  });
  it('기다린 시간은 실행 시간에 넣지 않는다', async () => {
    const real = performance.now.bind(performance); let extra = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => real() + extra);
    const send = TestRequest.prototype.send;
    TestRequest.prototype.send = function () { if (!this['url'].endsWith('/ready')) extra += 60_000; return send.call(this); };
    try { expect((await run(language, code, ['3\n', '5\n'])).executionTimeMs).toBeLessThan(30_000); expect(extra).toBe(120_000); }
    finally { clock.mockRestore(); TestRequest.prototype.send = send; }
  });
});

describe('서비스 워커의 입력 통로', () => {
  const scope = 'https://example.test/code-studio/';
  function boot() {
    const listeners: Record<string, (event: unknown) => void> = {};
    const network = vi.fn(async () => new Response('원본', { status: 404 })), open = vi.fn();
    const source = 'const BUILD={revision:"r",files:[],engines:{}};' + readFileSync(path.resolve('public/sw.js'), 'utf8');
    vm.runInNewContext(source, { self: { registration: { scope }, addEventListener: (name: string, fn: never) => { listeners[name] = fn; } },
      URL, Response, Headers, Map, Set, Promise, fetch: network,
      // 가짜 타이머로 바꾼 뒤에도 그때의 타이머를 쓴다.
      setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms), clearTimeout: (timer: never) => clearTimeout(timer), caches: { open } });
    const get = (url: string) => { let reply: Promise<Response> | Response | undefined; listeners.fetch({ request: new Request(url), respondWith: (r: never) => { reply = r; } }); return reply; };
    return { network, open, get, ask: (key: string) => Promise.resolve(get(scope + '__cs_input/' + key)!),
      answer: (key: string, text: string | null) => listeners.message({ data: { type: 'INPUT', key, text } }) };
  }
  it('연결을 확인해 주고 답이 올 때까지 요청을 잡아 둔다', async () => {
    const sw = boot(), ready = await sw.ask('ready');
    expect([ready.status, ready.headers.get('X-Code-Studio-Input')]).toEqual([200, '1']);
    let done = false;
    const waiting = sw.ask('a_0').then(async r => { done = true; return r.json(); });
    await new Promise(r => setTimeout(r, 20)); expect(done).toBe(false);
    sw.answer('b_0', '다른 실행'); await new Promise(r => setTimeout(r, 5)); expect(done).toBe(false);
    sw.answer('a_0', '가\n'); expect(await waiting).toEqual({ text: '가\n' });
    expect(sw.network).not.toHaveBeenCalled(); expect(sw.open).not.toHaveBeenCalled();
  });
  it('요청보다 먼저 온 답을 맡아 두었다가 한 번만 준다', async () => {
    const sw = boot();
    sw.answer('a_0', null); expect(await (await sw.ask('a_0')).json()).toEqual({ text: null });
    vi.useFakeTimers();
    try { const again = sw.ask('a_0'); vi.advanceTimersByTime(20000); expect((await again).status).toBe(204); } finally { vi.useRealTimers(); }
  });
  it('20초마다 요청을 끊고, 끊은 사이에 온 답은 다음 요청에 준다', async () => {
    vi.useFakeTimers();
    try {
      const sw = boot(), first = sw.ask('a_0');
      vi.advanceTimersByTime(19999); vi.advanceTimersByTime(1);
      expect((await first).status).toBe(204); expect((await first).headers.get('X-Code-Studio-Input')).toBe('1');
      sw.answer('a_0', '늦음\n'); expect(await (await sw.ask('a_0')).json()).toEqual({ text: '늦음\n' });
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it('찾아가지 않은 답은 20개까지만 두고 앱 범위 밖의 요청은 건드리지 않는다', async () => {
    const sw = boot();
    for (let i = 0; i < 40; i++) sw.answer(`x_${i}`, String(i));
    expect(await (await sw.ask('x_39')).json()).toEqual({ text: '39' });
    vi.useFakeTimers();
    try { const old = sw.ask('x_5'); vi.advanceTimersByTime(20000); expect((await old).status).toBe(204); } finally { vi.useRealTimers(); }
    expect(sw.get('https://example.test/other/__cs_input/ready')).toBeUndefined();
  });
});
