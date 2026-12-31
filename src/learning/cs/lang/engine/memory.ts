import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 힙을 다루는 한 줄. free는 돌려준 뒤 그 포인터를 비우는 것까지이다. */
export type HeapLine = readonly ['new', string] | readonly ['copy', string, string] | readonly ['empty', string] | readonly ['free', string];
export interface Heap { points: Record<string, number | undefined>; blocks: ('live' | 'gone' | 'lost')[] }
export type Trouble = 0 | 1 | 2;
export const troubles = ['문제없다', '허상 포인터가 생긴다', '누수가 생긴다'];
export const heapText = (line: HeapLine) => line[0] === 'new' ? `${line[1]} = malloc(4);` : line[0] === 'copy' ? `${line[1]} = ${line[2]};` : line[0] === 'empty' ? `${line[1]} = NULL;` : `free(${line[1]});  ${line[1]} = NULL;`;
export function runHeap(lines: readonly HeapLine[]) {
  let heap: Heap = { points: { p: undefined, q: undefined, r: undefined }, blocks: [] }; const states = [heap], found: Trouble[] = [];
  for (const line of lines) {
    const points = { ...heap.points }, blocks = [...heap.blocks]; let trouble: Trouble = 0;
    if (line[0] === 'new') { blocks.push('live'); points[line[1]] = blocks.length - 1; }
    else if (line[0] === 'copy') points[line[1]] = points[line[2]];
    else { if (line[0] === 'free') { const at = points[line[1]]!; blocks[at] = 'gone'; points[line[1]] = undefined; if (Object.values(points).includes(at)) trouble = 1; } else points[line[1]] = undefined; }
    blocks.forEach((state, at) => { if (state === 'live' && !Object.values(points).includes(at)) { blocks[at] = 'lost'; trouble = 2; } });
    heap = { points, blocks }; states.push(heap); found.push(trouble);
  }
  return { states, found };
}
export const firstHeap: readonly HeapLine[] = [['new', 'p'], ['copy', 'q', 'p'], ['free', 'p'], ['new', 'q'], ['new', 'q'], ['free', 'q']];
export function randomHeap(random: Random): readonly HeapLine[] {
  for (;;) {
    const lines: HeapLine[] = [['new', 'p']];
    for (let tries = 0; lines.length < 6 && tries < 60; tries++) {
      const { states } = runHeap(lines), { points, blocks } = states.at(-1)!, names = ['p', 'q', 'r'], live = names.filter(name => points[name] !== undefined && blocks[points[name]!] === 'live'), to = names[between(random, 0, 2)], from = live[between(random, 0, Math.max(0, live.length - 1))], kind = between(random, 0, 9);
      if (kind < 3 && blocks.length < 4) lines.push(['new', to]); else if (kind < 6 && from && from !== to && points[from] !== points[to]) lines.push(['copy', to, from]); else if (kind < 7 && points[to] !== undefined) lines.push(['empty', to]); else if (kind > 6 && from) lines.push(['free', from]);
    }
    const { found } = runHeap(lines); if (lines.length === 6 && found.includes(1) && found.includes(2) && found.filter(one => one).length < 5) return lines;
  }
}
export function heapSteps(lines: readonly HeapLine[]): WalkStep[] {
  const { states, found } = runHeap(lines), lost = states.at(-1)!.blocks.filter(state => state === 'lost').length;
  return [...lines.slice(1).map((line, i): WalkStep => { const trouble = found[i + 1]; return { now: `${i + 2}번 줄 · ${heapText(line)}`, ask: '이 줄을 실행하면?', ...listed(troubles[trouble], troubles), told: ['가리키던 자리를 잃지 않았고, 돌려준 자리를 새로 가리키게 된 것도 없습니다.', '같은 자리를 가리키던 다른 포인터가 남아 있습니다.', '그 자리를 가리키던 마지막 포인터가 그곳을 떠났습니다.'][trouble], why: () => line[0] === 'free' ? '방금 돌려준 자리를 가리키는 다른 포인터가 남았는지 그림에서 찾으세요.' : `${line[1]}${line[1] === 'r' ? '이' : '가'} 지금까지 가리키던 자리를 다른 포인터도 가리키는지 보세요. 아무도 없으면 그 자리를 잃습니다.` }; }),
    { now: '끝난 뒤', ask: '잃어버려 돌려줄 수 없게 된 자리는 몇 개일까요?', ...numbered(lost, [lost + 1, lost - 1, lost + 2], '개'), told: `모두 ${lost}개를 잃었습니다. 가리키는 것이 없어 free할 수도 없습니다.`, why: () => '누수가 생긴다고 한 줄의 수를 세세요.' }];
}

/** 참조 영역. nested이면 P와 R이 Q 안에 있고, 아니면 셋이 모두 main 안에 있다. 부르는 차례는 언제나 main, Q, R, P이다. */
export interface Scope { nested: boolean; vars: Record<'main' | 'Q' | 'R', Partial<Record<'x' | 'y', number>>> }
type Place = 'main' | 'Q' | 'R';
export const outward = ({ nested }: Scope, way: '정적' | '동적'): readonly Place[] => way === '동적' ? ['R', 'Q', 'main'] : nested ? ['Q', 'main'] : ['main'];
export function lookup(it: Scope, way: '정적' | '동적', name: 'x' | 'y') { const from = outward(it, way).find(place => it.vars[place][name] !== undefined)!; return { from, value: it.vars[from][name]! }; }
export const firstScope: Scope = { nested: false, vars: { main: { x: 1, y: 2 }, Q: { x: 30 }, R: { y: 40 } } };
export function randomScope(random: Random): Scope {
  for (;;) {
    const values = shuffled([3, 4, 5, 6, 7, 8, 9], random), it: Scope = { nested: random() < .5, vars: { main: { x: values[0], y: values[1] }, Q: {}, R: {} } };
    if (random() < .6) it.vars.Q.x = values[2]; if (random() < .6) it.vars.Q.y = values[3]; if (random() < .5) it.vars.R.x = values[4]; if (random() < .5) it.vars.R.y = values[5];
    const differ = (['x', 'y'] as const).filter(name => lookup(it, '정적', name).value !== lookup(it, '동적', name).value).length; if (differ && Object.keys(it.vars.R).length + Object.keys(it.vars.Q).length < 4 && Object.keys(it.vars.R).length + Object.keys(it.vars.Q).length > 1) return it;
  }
}
const declared = (vars: Partial<Record<'x' | 'y', number>>) => Object.entries(vars).map(([name, value]) => `${name} = ${value}`).join(', ');
/** 화면에 적는 프로그램. place는 그 줄이 어느 함수의 것인지 */
export function scopeCode(it: Scope): { text: string; place: Place | 'P' }[] {
  const own = (place: Place) => declared(it.vars[place]) ? `변수 ${declared(it.vars[place])};  ` : '', P = { text: '함수 P() { 출력 x, y }', place: 'P' as const }, R = { text: `함수 R() { ${own('R')}P() }`, place: 'R' as const }, deep = (line: { text: string; place: Place | 'P' }, by: number) => ({ ...line, text: '  '.repeat(by) + line.text });
  return [{ text: `프로그램 main`, place: 'main' }, deep({ text: `변수 ${declared(it.vars.main)}`, place: 'main' }, 1), ...(it.nested ? [deep({ text: '함수 Q() {', place: 'Q' }, 1), ...(own('Q') ? [deep({ text: `변수 ${declared(it.vars.Q)}`, place: 'Q' }, 2)] : []), deep(P, 2), deep(R, 2), deep({ text: 'R()', place: 'Q' }, 2), deep({ text: '}', place: 'Q' }, 1)] : [deep(P, 1), deep(R, 1), deep({ text: `함수 Q() { ${own('Q')}R() }`, place: 'Q' }, 1)]), deep({ text: 'Q() 실행', place: 'main' }, 1)];
}
export function scopeSteps(it: Scope): WalkStep[] {
  const places = ['main', 'Q', 'R'], every = (name: 'x' | 'y') => (['main', 'Q', 'R'] as const).flatMap(place => it.vars[place][name] ?? []), next = (way: '정적' | '동적'): WalkStep => ({ now: `${way} 영역`, ask: 'P에 없는 이름은 다음으로 어디에서 찾을까요?', ...listed(outward(it, way)[0], places), told: way === '정적' ? `P를 감싼 것은 ${outward(it, way)[0]}입니다.` : 'P를 부른 것은 R입니다.', why: () => way === '정적' ? '부른 것이 아니라, 들여쓰기를 보고 P를 감싼 것을 찾으세요.' : '감싼 것이 아니라, P()를 실행한 줄이 어느 함수에 있는지 찾으세요.' }), value = (way: '정적' | '동적', name: 'x' | 'y'): WalkStep => { const { from, value: right } = lookup(it, way, name); return { now: `${way} 영역`, ask: `P가 출력하는 ${name}의 값은?`, ...numbered(right, [...every(name), right + 1]), told: `${from}에서 선언한 ${name} = ${right}입니다.`, why: () => `${way === '정적' ? '감싼' : '부른'} 차례인 ${outward(it, way).join(' → ')}로 가며 ${name}를 처음 만나는 곳을 찾으세요.` }; };
  return [next('정적'), value('정적', 'x'), value('정적', 'y'), next('동적'), value('동적', 'x'), value('동적', 'y')];
}

/** 함수가 들어 있는 모양. inside는 감싼 함수이다. */
export const nests: readonly Record<string, string>[] = [{ A: 'main', B: 'A', C: 'B', D: 'main' }, { A: 'main', B: 'A', C: 'A', D: 'C' }, { A: 'main', B: 'main', C: 'B', D: 'B' }];
export const depthOf = (nest: Record<string, string>, name: string): number => name === 'main' ? 0 : depthOf(nest, nest[name]) + 1;
const above = (nest: Record<string, string>, name: string): string[] => name === 'main' ? ['main'] : [name, ...above(nest, nest[name])];
/** 부를 수 있는 것은 자기나 자기를 감싼 것의 바로 안에 있는 함수이다. */
export const canCall = (nest: Record<string, string>, from: string, to: string) => above(nest, from).includes(nest[to]);
export interface Calls { nest: number; chain: readonly string[] }
export const firstCalls: Calls = { nest: 0, chain: ['main', 'A', 'B', 'C', 'D'] };
export function randomCalls(random: Random): Calls {
  for (;;) { const nest = between(random, 0, nests.length - 1), chain = ['main']; for (;;) { const ways = Object.keys(nests[nest]).filter(to => !chain.includes(to) && canCall(nests[nest], chain.at(-1)!, to)); if (!ways.length) break; chain.push(ways[between(random, 0, ways.length - 1)]); }
    if (chain.length === 5 && chain.some((name, i) => i > 0 && nests[nest][name] !== chain[i - 1])) return { nest, chain }; }
}
export function callSteps({ nest: which, chain }: Calls): WalkStep[] {
  const nest = nests[which], last = chain.at(-1)!, deep = [...chain].slice(1).sort((a, b) => depthOf(nest, b) - depthOf(nest, a))[0], far = depthOf(nest, deep);
  return [{ now: `${last}를 부른 뒤`, ask: `${last}의 동적 링크는 어디를 가리킬까요?`, ...listed(chain.at(-2)!, chain.slice(0, -1)), told: `${last}를 부른 것은 ${chain.at(-2)}입니다. 끝나면 이리로 돌아갑니다.`, why: () => '동적 링크는 부른 차례의 바로 앞을 가리킵니다.' },
    ...chain.slice(2).map((name): WalkStep => ({ now: `${name}의 활성 레코드`, ask: `${name}의 정적 링크는 어디를 가리킬까요?`, ...listed(nest[name], chain.filter(one => one !== name)), told: `${name}는 ${nest[name]} 안에 적혀 있습니다.`, why: () => `누가 불렀는지가 아니라, 왼쪽의 모양에서 ${name}를 바로 감싼 것을 찾으세요.` })),
    { now: '비지역 변수', ask: `${deep}에서 main의 변수를 쓰려면 정적 링크를 몇 번 따라갈까요?`, ...numbered(far, [far - 1, far + 1, chain.indexOf(deep) + 1, 0], '번'), told: `${above(nest, deep).join(' → ')}로 ${far}번입니다. 깊이의 차이와 같습니다.`, why: () => `${deep}에서 시작해 정적 링크의 화살표만 따라가며 세세요.` }];
}

/** 매개변수를 넘기는 방법을 견주는 프로그램 */
export type Way = '값' | '참조' | '값-결과' | '이름';
export type Line = readonly [to: 'x' | 'y' | 'a', act: '+' | '*', by: number];
export interface Pass { /** alias는 work(a, a), array는 work(i, v[i]) */ kind: 'alias' | 'array'; start: number; list: readonly number[]; body: readonly Line[] }
export const lineOf = ([to, act, by]: Line) => `${to} = ${to} ${act === '*' ? '×' : '+'} ${by}`;
export function runPass({ kind, start, list, body }: Pass, way: Way) {
  let head = start; const v = [...list], alias = kind === 'alias', tied = start, log: string[] = [], state = () => alias ? `a = ${head}` : `i = ${head}, v = [${v.join(', ')}]`;
  const cell = () => way === '이름' ? head : tied, copy = { x: start, y: alias ? start : list[start] }, local = way === '값' || way === '값-결과';
  const calc = (old: number, [, act, by]: Line) => act === '*' ? old * by : old + by;
  for (const line of body) {
    const to = line[0];
    if (to === 'a') head = calc(head, line); else if (local) copy[to] = calc(copy[to], line); else if (to === 'x' || alias) head = calc(head, line); else v[cell()] = calc(v[cell()], line);
    log.push(local ? `x = ${copy.x}, y = ${copy.y}${body.some(each => each[0] === 'a') ? `, a = ${head}` : ''}` : state());
  }
  if (way === '값-결과') { head = copy.x; if (alias) head = copy.y; else v[tied] = copy.y; }
  return { head, v, log, text: state() };
}
export const firstAlias: Pass = { kind: 'alias', start: 4, list: [], body: [['x', '+', 3], ['y', '*', 2]] }, firstArray: Pass = { kind: 'array', start: 0, list: [5, 7, 9], body: [['x', '+', 1], ['y', '+', 10]] };
export function randomAlias(random: Random): Pass {
  for (;;) { const acts = ['+', '*'] as const, line = (to: 'x' | 'y' | 'a'): Line => { const act = acts[between(random, 0, 1)]; return [to, act, act === '*' ? between(random, 2, 3) : between(random, 1, 6)]; }, body = [line('x'), line('y')]; if (random() < .5) body.splice(between(random, 0, 2), 0, line('a')); const it: Pass = { kind: 'alias', start: between(random, 2, 7), list: [], body }; if (new Set((['값', '참조', '값-결과'] as const).map(way => runPass(it, way).head)).size === 3) return it; }
}
export function randomArray(random: Random): Pass {
  const start = between(random, 0, 1), list = shuffled([2, 3, 4, 5, 6, 7, 8, 9], random).slice(0, 3), act = random() < .5 ? '+' : '*', y: Line = ['y', act, act === '*' ? between(random, 2, 4) : between(random, 1, 3) * 10], extra: Line = ['y', '+', between(random, 1, 5)], x: Line = ['x', '+', 1];
  return { kind: 'array', start, list, body: random() < .4 ? [extra, x, y] : [x, y] };
}
export function passSteps(it: Pass): WalkStep[] {
  const { kind, start, list, body } = it, end = (way: Way) => runPass(it, way), arr = (values: readonly number[]) => `[${values.join(', ')}]`;
  if (kind === 'alias') {
    const say = { 값: '베낀 x와 y만 바뀌고 사라집니다.', 참조: 'x도 y도 a의 자리입니다.', '값-결과': 'x를 돌려준 뒤 y를 돌려주므로 나중 것이 남습니다.' }, all = [end('값').head, end('참조').head, end('값-결과').head];
    return [...(['값', '참조', '값-결과'] as const).map((way): WalkStep => ({ now: `${way} 전달`, ask: '부른 뒤 a의 값은?', ...numbered(end(way).head, [...all, start]), told: `${say[way]} a는 ${end(way).head}입니다.`, why: () => ({ 값: 'x와 y는 a와 다른 자리입니다. a라고 적힌 줄이 있을 때만 a가 바뀝니다.', 참조: '모든 줄에서 x와 y를 a로 바꾸어 읽고 차례대로 계산하세요.', '값-결과': 'x와 y를 처음 a의 값으로 따로 계산하고, 끝날 때 마지막으로 돌려주는 것이 무엇인지 보세요.' })[way] })),
      { now: '까닭', ask: '참조 전달에서 x와 y가 모두 a의 자리를 부르는 것은?', ...listed('이명', ['중복 정의', '이명', '정보 은닉', '형 변환']), told: '한 자리를 여러 이름으로 부르므로 이명입니다.', why: () => '한 자리에 다른 이름이 붙었다는 말을 찾으세요.' }];
  }
  const cells = list.map((_, i) => `v[${i}]`), later = start + 1, name = end('이름').v, bound = end('참조').v, lateY = body.map((line, i) => ({ line, i })).filter(({ line }) => line[0] === 'y').at(-1)!, results = [...new Set([arr(list), arr(bound), arr(name), arr(list.map((value, i) => i === 2 - later ? value + 1 : value))])];
  return [
    { now: '값 전달', ask: '부른 뒤 v는?', ...listed(arr(list), results), told: '베낀 것만 바뀌므로 그대로입니다.', why: () => 'x와 y는 따로 있는 자리입니다. 끝나면 사라집니다.' },
    { now: '참조 전달', ask: 'y는 어느 칸의 다른 이름일까요?', ...listed(cells[start], cells), told: `부르는 순간 i가 ${start}이므로 v[${start}]에 묶입니다. 그 뒤에 i가 바뀌어도 그대로입니다.`, why: () => '부르는 순간의 i를 보세요. 한 번 묶이면 바뀌지 않습니다.' },
    { now: '참조 전달', ask: '부른 뒤 v는?', ...listed(arr(bound), results), told: `v = ${arr(bound)}입니다. i는 ${later}입니다.`, why: () => `y라고 적힌 줄마다 v[${start}]를 바꾸세요.` },
    { now: '이름 전달', ask: `${lateY.i + 1}번 줄의 y는 어느 칸일까요?`, ...listed(cells[later], cells), told: `y 자리에 v[i]가 들어가고 지금 i는 ${later}입니다.`, why: () => 'y를 v[i]로 바꾸어 적고, 그 줄을 실행할 때의 i를 보세요. x = x + 1이 i를 바꾸었습니다.' },
    { now: '이름 전달', ask: '부른 뒤 v는?', ...listed(arr(name), results), told: `v = ${arr(name)}입니다. 쓸 때마다 칸을 다시 찾습니다.`, why: () => 'y가 나오는 줄마다 그때의 i로 칸을 다시 찾아 바꾸세요.' },
  ];
}
