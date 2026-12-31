import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import type { Case, Sorting } from '../../sorting';
import { listed, numbered, type WalkStep } from '../../walk';

const each = (...groups: readonly (readonly [text: string, why: string])[][]): readonly Case[] => groups.flatMap((group, kind) => group.map(([text, why]) => ({ text, kind, why })));
export const ways: Sorting = { names: ['컴파일러', '인터프리터', '혼합 방식'], ask: '어떤 번역 방법일까요?', notes: ['전체를 미리 기계어로 옮깁니다.', '한 문장씩 읽어 바로 실행합니다.', '중간 코드로 옮긴 뒤 가상 기계가 실행합니다.'],
  cases: each([['한 번 옮겨 둔 실행 파일을 원시 프로그램 없이 날마다 돌린다', '기계어로 미리 옮겨 두었습니다.'], ['끝줄의 괄호가 빠졌다는 것을 한 줄도 실행하기 전에 알려 준다', '전체를 먼저 읽고 옮깁니다.']],
    [['명령을 한 줄 넣을 때마다 바로 결과가 나온다', '한 문장씩 읽어 실행합니다.'], ['열째 줄이 틀렸는데 아홉째 줄까지는 결과가 나왔다', '틀린 줄에 이르러서야 알게 됩니다.']],
    [['한 번 만든 바이트 코드 파일을 리눅스와 윈도에서 모두 돌린다', '기계마다 가상 기계만 있으면 됩니다.'], ['가상 기계가 자주 도는 반복만 골라 기계어로 바꾸어 둔다', '중간 코드를 실행하다가 바꾸는 JIT 컴파일입니다.']]) };
export const merits: Sorting = { names: ['단순성', '직교성', '신뢰성', '이식성'], ask: '어떤 성질에 관한 이야기일까요?', notes: ['알아야 할 것이 적습니다.', '요소를 예외 없이 섞을 수 있습니다.', '잘못을 일찍 찾아 줍니다.', '다른 기계에서도 그대로 돕니다.'],
  cases: each([['반복문이 한 가지뿐이라 금방 외운다', '배울 것이 적습니다.'], ['같은 일을 하는 문장이 열 가지라 남의 코드를 읽기 어렵다', '방법이 너무 많아 단순하지 않습니다.']],
    [['어떤 자료형이든 배열로 만들 수 있고 예외가 없다', '요소를 자유롭게 섞을 수 있습니다.'], ['매개변수로 다른 것은 모두 되는데 함수만 넘길 수 없다', '섞을 때 예외가 있습니다.']],
    [['배열의 끝을 넘어 읽으면 바로 멈추고 알려 준다', '잘못을 숨기지 않습니다.'], ['선언하지 않은 이름을 쓰면 실행하기 전에 알려 준다', '잘못을 일찍 찾습니다.']],
    [['태블릿에서 짠 프로그램을 고치지 않고 서버에서 돌렸다', '다른 기계로 옮겨도 같습니다.'], ['정수의 크기를 언어가 정해 두어 어느 컴퓨터에서나 답이 같다', '기계에 따라 달라지지 않습니다.']]) };
export const casts: Sorting = { names: ['묵시적 확대', '묵시적 축소', '명시적 변환'], ask: 'C에서 어떤 변환일까요?', notes: ['저절로 더 넓은 형으로 바뀝니다.', '저절로 더 좁은 형으로 바뀌어 값을 잃을 수 있습니다.', '괄호로 형을 적어 바꿉니다.'],
  cases: each([['double avg = 90;', '적지 않아도 정수가 실수로 바뀝니다. 값은 90.0입니다.'], ['int code = \'A\';', '문자가 더 큰 정수형으로 바뀝니다. 값은 65입니다.']],
    [['int price = 12.9;', '적지 않아도 소수점 아래를 버려 12가 됩니다.'], ['char small = 1000;', '1바이트에 들어가지 않아 다른 값이 됩니다.']],
    [['double r = (double)sum / count;', '형을 괄호에 적어 바꾸었습니다.'], ['int cut = (int)7.8;', '줄어든다는 것을 알고 일부러 적었습니다.']]) };
export const times: Sorting = { names: ['언어를 설계할 때', '컴파일할 때', '실행할 때'], ask: 'C에서 언제 정해질까요?', notes: ['언어를 만든 사람이 정합니다.', '컴파일러가 선언을 읽고 정합니다.', '프로그램이 도는 동안 정해집니다.'],
  cases: each([['while이 반복을 뜻한다는 것', '모든 C 프로그램에서 같습니다.'], ['%가 나머지를 구한다는 것', '연산자의 뜻은 언어가 정해 둡니다.']],
    [['배열 score의 칸이 10개라는 것', '선언에 적힌 것을 읽고 정합니다.'], ['함수 area가 double을 돌려준다는 것', '함수의 선언을 읽고 정합니다.']],
    [['scanf로 받은 n의 값', '사용자가 넣어야 알 수 있습니다.'], ['malloc이 돌려준 주소', '부르는 순간의 힙에 따라 다릅니다.'], ['재귀로 세 번째 부른 함수의 지역 변수 주소', '스택에 쌓일 때 정해집니다.']]) };
export const stores: Sorting = { names: ['정적', '스택 동적', '명시적 힙 동적', '묵시적 힙 동적'], ask: '어떤 변수일까요?', notes: ['실행하기 전부터 끝까지 자리가 있습니다.', '들어올 때 받고 나갈 때 돌려줍니다.', '명령으로 받고 돌려줍니다.', '값을 담으면 저절로 생깁니다.'],
  cases: each([['C 함수 안의 static int visits;', '함수 안에 적었어도 자리는 끝까지 남습니다.'], ['C 파일의 맨 위에 적은 double rate = 0.1;', '전역 변수입니다.']],
    [['C 함수 안의 int sum = 0;', '함수를 부를 때 스택에 생깁니다.'], ['C의 for (int i = 0; …)에서 i', '블록에 들어올 때 생기고 끝나면 사라집니다.']],
    [['C에서 연결 리스트의 노드를 malloc으로 만든 것', 'free할 때까지 남습니다.'], ['C++에서 new로 만든 객체', 'delete로 없애야 합니다.']],
    [['JavaScript에서 list = [3, 5, 7]로 생긴 배열', '담기만 해도 힙에 만들어집니다.'], ['Python에서 s = s + "!"로 새로 생긴 글', '만들라고 시키지 않아도 새 자리가 생깁니다.']]) };
export const marks: Sorting = { names: ['부작용', '이명', '중복 정의'], ask: '무엇에 관한 이야기일까요?', notes: ['돌려주는 값 말고 바깥을 바꿉니다.', '한 자리를 여러 이름으로 부릅니다.', '한 이름이 여러 일을 뜻합니다.'],
  cases: each([['평균을 구하는 함수가 넘겨받은 배열을 정렬해 놓았다', '바깥의 배열이 바뀌었습니다.'], ['로그인을 확인하는 함수가 파일에 기록도 남긴다', '돌려주는 값 말고 흔적이 남습니다.']],
    [['q = p로 두 포인터가 한 노드를 가리킨다', '한 노드에 이름이 둘입니다.'], ['공용체의 두 멤버가 같은 바이트를 쓴다', '이름은 둘이지만 자리는 하나입니다.']],
    [['print가 정수도 글도 알맞게 출력한다', '넘긴 것의 자료형에 따라 하는 일이 다릅니다.'], ['*가 곱하기도 되고 포인터를 따라가기도 한다', '한 기호가 두 가지 일을 뜻합니다.']]) };
export const sortings = { ways, merits, casts, times, stores, marks };

/** 문법: E → E + T | T, T → T * F | F, F → 이름 | (E) */
export interface Node { mark: string; rule?: string; kids: readonly Node[] }
export const isBig = (mark: string) => /^[ETF]$/.test(mark);
export function parse(text: string): Node {
  const tokens = [...text.replace(/\s/g, '')]; let at = 0; const leaf = (mark: string): Node => ({ mark, kids: [] });
  const F = (): Node => { const token = tokens[at++]; if (token !== '(') return { mark: 'F', rule: `F → ${token}`, kids: [leaf(token)] }; const inside = E(); at++; return { mark: 'F', rule: 'F → (E)', kids: [leaf('('), inside, leaf(')')] }; };
  const T = (): Node => { let node: Node = { mark: 'T', rule: 'T → F', kids: [F()] }; while (tokens[at] === '*') { at++; node = { mark: 'T', rule: 'T → T * F', kids: [node, leaf('*'), F()] }; } return node; };
  const E = (): Node => { let node: Node = { mark: 'E', rule: 'E → T', kids: [T()] }; while (tokens[at] === '+') { at++; node = { mark: 'E', rule: 'E → E + T', kids: [node, leaf('+'), T()] }; } return node; };
  return E();
}
/** 가장 왼쪽부터 바꾸어 가며 거쳐 간 모습을 모두 돌려준다. */
export function derive(tree: Node): { line: readonly Node[]; rule?: string }[] {
  const list: { line: readonly Node[]; rule?: string }[] = [{ line: [tree] }];
  for (;;) { const line = list.at(-1)!.line, at = line.findIndex(node => node.rule); if (at < 0) return list; list.push({ line: [...line.slice(0, at), ...line[at].kids, ...line.slice(at + 1)], rule: line[at].rule }); }
}
export const lineText = (line: readonly Node[]) => line.map(node => node.mark).join(' ');
export const phrases = ['a + b', 'a * b', 'a + b * c', 'a * b + c', 'a + b + c', '(a + b) * c', 'a * (b + c)'];
export const firstPhrase = 2, randomPhrase = (random: Random) => between(random, 0, phrases.length - 1);
export function deriveSteps(which: number): WalkStep[] {
  const goal = phrases[which], list = derive(parse(goal));
  return list.slice(1).map(({ rule }, i): WalkStep => {
    const line = list[i].line, at = line.findIndex(node => node.rule), head = line[at].mark, names = [...new Set(goal.replace(/[^a-z]/g, ''))].map(name => `F → ${name}`), all = head === 'E' ? ['E → E + T', 'E → T'] : head === 'T' ? ['T → T * F', 'T → F'] : [...names, 'F → (E)'];
    return { now: `${i + 1}번째 규칙`, ask: `가장 왼쪽의 ${head}를 무엇으로 바꿀까요?`, ...listed(rule!, all), told: `‘${lineText(list[i + 1].line)}’로 바뀝니다. 쓴 규칙은 ${rule}입니다.`, why: () => `${at ? `앞의 ${at}개는 이미 맞춘 것입니다. ` : ''}문장 ‘${goal}’을 만들려면 ${head === 'F' ? '지금 자리에 무엇이 와야 하는지 보세요.' : `아직 만들지 않은 ${head === 'E' ? '+가 괄호 밖에 남았는지' : '*가 이 항에 남았는지'} 보세요. 남았으면 그 기호가 있는 규칙을 씁니다.`}` };
  });
}

/** 묶는 방법이 둘인 식 */
export interface Pair { a: number; b: number; c: number; left: '-' | '*' | '+'; right: '-' | '*' | '+' }
const act = (mark: string, a: number, b: number) => mark === '-' ? a - b : mark === '*' ? a * b : a + b;
export const leftFirst = ({ a, b, c, left, right }: Pair) => act(right, act(left, a, b), c), rightFirst = ({ a, b, c, left, right }: Pair) => act(left, a, act(right, b, c));
/** 보통의 약속에서 먼저 하는 쪽 */
export const usual = ({ left, right }: Pair): 'left' | 'right' => right === '*' && left !== '*' ? 'right' : 'left';
export const firstPair: Pair = { a: 9, b: 2, c: 3, left: '-', right: '*' };
export function randomPair(random: Random): Pair { for (;;) { const marks = ['-', '*', '+'] as const, it: Pair = { a: between(random, 6, 12), b: between(random, 2, 5), c: between(random, 2, 4), left: marks[between(random, 0, 2)], right: marks[between(random, 0, 2)] }; if (leftFirst(it) !== rightFirst(it) && leftFirst(it) >= 0 && rightFirst(it) >= 0) return it; } }
const show = (mark: string) => mark === '-' ? '−' : mark === '*' ? '×' : '+';
export const pairText = ({ a, b, c, left, right }: Pair) => `${a} ${show(left)} ${b} ${show(right)} ${c}`;
export function pairSteps(it: Pair): WalkStep[] {
  const { a, b, c, left, right } = it, one = leftFirst(it), two = rightFirst(it), pick = usual(it), names = ['나무 1', '나무 2'], which = pick === 'left' ? 0 : 1;
  return [
    { now: '나무 1', ask: `앞의 ${show(left)}가 더 아래에 있습니다. 값은?`, ...numbered(one, [two, act(left, a, b), one + c, one + 1]), told: `(${a} ${show(left)} ${b}) ${show(right)} ${c} = ${one}입니다.`, why: () => '아래에 있는 연산을 먼저 계산하고 그 값을 위로 올리세요.' },
    { now: '나무 2', ask: `뒤의 ${show(right)}가 더 아래에 있습니다. 값은?`, ...numbered(two, [one, act(right, b, c), two + b, two + 1]), told: `${a} ${show(left)} (${b} ${show(right)} ${c}) = ${two}입니다.`, why: () => '아래에 있는 연산을 먼저 계산하고 그 값을 위로 올리세요.' },
    { now: '판단', ask: '한 문장에 나무가 둘입니다. 이런 문법을 무엇이라고 할까요?', ...listed('모호한 문법', ['정규 문법', '모호한 문법', '재귀 규칙']), told: `어느 나무로 읽는지에 따라 ${one}도 ${two}도 되므로 모호합니다.`, why: () => '뜻이 하나로 정해지지 않는다는 말을 찾으세요.' },
    { now: '보통의 약속', ask: '우리가 아는 계산 약속에 맞는 나무는?', ...listed(names[which], names), told: left === right ? `순위가 같으면 왼쪽부터 묶으므로 ${pick === 'left' ? one : two}입니다.` : (left === '*') !== (right === '*') ? `곱하기가 먼저이므로 ${pick === 'left' ? one : two}입니다.` : `더하기와 빼기는 순위가 같아 왼쪽부터 묶으므로 ${one}입니다.`, why: () => '곱하기가 더하기와 빼기보다 먼저이고, 순위가 같으면 왼쪽부터입니다.' },
  ];
}

/** 자료형 선언. like는 별명의 원래 이름이다. */
export interface Kind { name: string; body: string; like?: number }
export interface Kinds { list: readonly Kind[]; vars: readonly (readonly [name: string, kind: number])[] }
export const nameSame = (a: number, b: number) => a === b, bodySame = ({ list }: Kinds, a: number, b: number) => list[a].body === list[b].body;
const rootOf = ({ list }: Kinds, at: number): number => list[at].like === undefined ? at : rootOf({ list, vars: [] }, list[at].like!);
export const declareSame = (it: Kinds, a: number, b: number) => rootOf(it, a) === rootOf(it, b);
export const firstKinds: Kinds = { list: [{ name: '원', body: '{ 정수 값 }' }, { name: '달러', body: '{ 정수 값 }' }, { name: '용돈', body: '{ 정수 값 }', like: 0 }, { name: '무게', body: '{ 실수 값 }' }], vars: [['a', 0], ['b', 1], ['c', 2], ['d', 3]] };
export function randomKinds(random: Random): Kinds {
  const [one, two, three, four] = shuffled(['섭씨', '화씨', '점수', '나이', '길이', '넓이', '번호', '시간'], random), body = ['{ 정수 값 }', '{ 실수 값 }', '{ 정수 앞; 정수 뒤 }'], main = between(random, 0, 2), other = (main + between(random, 1, 2)) % 3, like = between(random, 0, 1), flip = random() < .4, first = body[main], second = body[flip ? other : main];
  return { list: [{ name: one, body: first }, { name: two, body: second }, { name: three, body: like ? second : first, like }, { name: four, body: body[flip ? main : other] }], vars: [['a', 0], ['b', 1], ['c', 2], ['d', 3]] };
}
export const kindText = ({ list }: Kinds, at: number) => `type ${list[at].name} = ${list[at].like === undefined ? list[at].body : `${list[list[at].like!].name}  (별명)`}`;
export function kindSteps(it: Kinds): WalkStep[] {
  const like = it.list[2].like!, far = 1 - like, name = (at: number) => 'abcd'[at], same = ['같다', '다르다'], step = (a: number, b: number, rule: '이름' | '선언' | '구조'): WalkStep => { const yes = rule === '이름' ? nameSame(a, b) : rule === '선언' ? declareSame(it, a, b) : bodySame(it, a, b); return { now: `${name(a)}와 ${name(b)}`, ask: `${rule} 동치로 보면 두 변수의 자료형은?`, ...listed(same[yes ? 0 : 1], same), told: rule === '이름' ? `${josa(it.list[a].name, '과', '와')} ${it.list[b].name}, 이름이 다릅니다.` : rule === '선언' ? yes ? '별명을 거슬러 올라가면 처음 선언이 같습니다.' : '별명을 풀어도 처음 선언이 서로 다릅니다.' : yes ? '속의 모양이 같습니다.' : '속의 모양이 다릅니다.', why: () => ({ 이름: '선언할 때 쓴 자료형의 이름만 견주세요.', 선언: '별명이면 원래 이름으로 바꾸어 견주세요.', 구조: '이름은 보지 말고 중괄호 안의 모양만 견주세요.' })[rule] }; };
  return [step(0, 1, '이름'), step(0, 1, '구조'), step(like, 2, '이름'), step(like, 2, '선언'), step(far, 2, '선언'), step(0, 3, '구조')];
}

/** 단락 평가. &&가 ||보다 먼저 묶인다. */
export interface Guard { values: readonly [boolean, boolean, boolean]; marks: readonly ['&&' | '||', '&&' | '||'] }
export function runGuard({ values, marks: [one, two] }: Guard) {
  const called: number[] = [], get = (at: number) => { called.push(at); return values[at]; };
  const result = one === '||' && two === '&&' ? get(0) || (get(1) && get(2)) : two === '&&' ? (one === '&&' ? get(0) && get(1) : get(0) || get(1)) && get(2) : (one === '&&' ? get(0) && get(1) : get(0) || get(1)) || get(2);
  return { called, result };
}
export const guardText = ({ marks }: Guard) => `f() ${marks[0]} g() ${marks[1]} h()`;
export const firstGuard: Guard = { values: [false, true, true], marks: ['&&', '||'] };
export function randomGuard(random: Random): Guard { for (;;) { const it: Guard = { values: [random() < .5, random() < .5, random() < .5], marks: [random() < .5 ? '&&' : '||', random() < .5 ? '&&' : '||'] }; if (runGuard(it).called.length < 3) return it; } }
export function guardSteps(it: Guard): WalkStep[] {
  const { called, result } = runGuard(it), names = ['f', 'g', 'h'], yes = ['불린다', '불리지 않는다'], group = it.marks[0] === '||' && it.marks[1] === '&&' ? 'f() || (g() && h())' : `(f() ${it.marks[0]} g()) ${it.marks[1]} h()`;
  return [{ now: '묶기', ask: '어떻게 묶일까요?', ...listed(group, [`(f() ${it.marks[0]} g()) ${it.marks[1]} h()`, `f() ${it.marks[0]} (g() ${it.marks[1]} h())`]), told: it.marks[0] === '||' && it.marks[1] === '&&' ? '&&가 ||보다 먼저 묶입니다.' : it.marks[0] === it.marks[1] ? '순위가 같으면 왼쪽부터 묶입니다.' : '&&가 ||보다 먼저이므로 앞의 둘이 묶입니다.', why: () => '&&가 ||보다 순위가 높습니다. 같은 것이 둘이면 왼쪽부터 묶습니다.' },
    ...[1, 2].map((at): WalkStep => ({ now: `${names[at]}()의 차례`, ask: `${names[at]}()는 불릴까요?`, ...listed(yes[called.includes(at) ? 0 : 1], yes), told: called.includes(at) ? '앞의 것만으로는 결과가 정해지지 않아 부릅니다.' : '앞에서 이미 정해졌으므로 부르지 않습니다.', why: () => `&&의 왼쪽이 거짓이거나 ||의 왼쪽이 참이면 오른쪽을 보지 않습니다. ${group}에서 왼쪽의 값부터 구하세요.` })),
    { now: '출력', ask: '불린 함수가 자기 이름을 출력한다면?', ...listed(called.map(at => names[at]).join(' '), [...new Set([called.map(at => names[at]).join(' '), 'f', 'f g', 'f h', 'f g h'])].slice(0, 5)), told: `${called.map(at => names[at]).join(', ')}만 불렸습니다.`, why: () => '앞에서 불린다고 한 것만 차례대로 적으세요.' },
    { now: '결과', ask: '식 전체의 값은?', ...listed(result ? '참' : '거짓', ['참', '거짓']), told: `${group}의 값은 ${result ? '참' : '거짓'}입니다.`, why: () => '불리지 않은 함수의 값은 필요 없습니다. 앞에서 정해진 값을 그대로 쓰세요.' }];
}
/** 결합 방향에 따라 달라지는 값 */
export interface Group { less: readonly [number, number, number]; power: readonly [number, number, number] }
export const firstGroup: Group = { less: [15, 6, 4], power: [2, 3, 2] };
export const randomGroup = (random: Random): Group => { const c = between(random, 1, 4), b = c + between(random, 1, 5); return { less: [b + c + between(random, 0, 6), b, c], power: ([[2, 2, 3], [2, 3, 2], [3, 2, 3], [3, 3, 2]] as const)[between(random, 0, 3)] }; };
export function groupSteps({ less: [a, b, c], power: [p, q, r] }: Group): WalkStep[] {
  const left = a - b - c, right = a - (b - c), low = (p ** q) ** r, high = p ** (q ** r), sides = ['왼쪽부터', '오른쪽부터'];
  return [
    { now: '빼기를 왼쪽부터', ask: `(${a} − ${b}) − ${c}의 값은?`, ...numbered(left, [right, a - b, left + 2 * c + 1]), told: `${a - b} − ${c} = ${left}입니다.`, why: () => '앞의 둘을 먼저 계산하세요.' },
    { now: '빼기를 오른쪽부터', ask: `${a} − (${b} − ${c})의 값은?`, ...numbered(right, [left, b - c, right + 1]), told: `${a} − ${b - c} = ${right}입니다.`, why: () => '괄호 안을 먼저 계산한 뒤 빼세요.' },
    { now: '약속', ask: `C와 Python에서 ${a} - ${b} - ${c}는 어떻게 묶일까요?`, ...listed(sides[0], sides), told: `빼기는 왼쪽부터 묶으므로 ${left}입니다.`, why: () => '종이에 쓰인 뺄셈을 계산하던 방법과 같습니다.' },
    { now: '거듭제곱', ask: `Python에서 ${p} ** ${q} ** ${r}는 어떻게 묶일까요?`, ...listed(sides[1], sides), told: '거듭제곱은 오른쪽부터 묶습니다. 대입도 그렇습니다.', why: () => '지수 위에 다시 지수를 얹은 모양을 떠올리세요. 위의 지수를 먼저 계산합니다.' },
    { now: '값', ask: `그러면 ${p} ** ${q} ** ${r}의 값은?`, ...numbered(high, [low, p * q * r, p ** q]), told: `${p} ** ${q ** r} = ${high}입니다.`, why: () => `먼저 ${q} ** ${r}을 구하고 그것을 지수로 쓰세요.` },
  ];
}
