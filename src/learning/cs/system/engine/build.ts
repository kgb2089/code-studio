import { between, shuffled, type Random } from '../../random';
import type { Case, Sorting } from '../../sorting';
import { listed, numbered, type WalkStep } from '../../walk';

const each = (...groups: readonly (readonly [text: string, why: string])[][]): readonly Case[] => groups.flatMap((group, kind) => group.map(([text, why]) => ({ text, kind, why })));
export const lines: Sorting = { names: ['레지스터 참조', '메모리 참조', '지시어'], ask: '어떤 줄일까요?', notes: ['레지스터와 명령어 안의 값만 봅니다.', '메모리를 읽거나 씁니다.', '어셈블러에게 하는 말이고 CPU가 실행하지 않습니다.'],
  cases: each([['SUB R3, R2', '두 레지스터만 봅니다.'], ['MOV R0, #7', '7은 명령어 안에 적혀 있습니다.'], ['CMP R2, #10', '레지스터와 즉시값을 견줍니다.']],
    [['LOAD R1, score', '메모리에서 score의 값을 가져옵니다.'], ['STORE R2, [R3]', 'R3에 든 주소의 메모리에 씁니다.'], ['LOAD R0, [FP+8]', '스택에 있는 인수를 읽습니다. 스택도 메모리입니다.']],
    [['START 400', '놓을 주소를 알려 줄 뿐입니다.'], ['rate: WORD 12', '자리를 잡고 처음 값을 넣어 두라는 말입니다.'], ['END', '글이 끝났음을 알립니다.']]) };
export const places: Sorting = { names: ['data', 'bss', '스택', '힙'], ask: '어디에 놓일까요?', notes: ['처음 값이 있는 전역 변수와 static 변수가 있습니다.', '처음 값이 없는 전역 변수가 있고 0으로 채웁니다.', '함수를 부를 때 생기는 것이 있습니다.', 'malloc으로 받은 자리가 있습니다.'],
  cases: each([['함수 밖의 double rate = 0.5;', '처음 값이 있는 전역 변수입니다.'], ['함수 안의 static int seen = 1;', '함수 안에 적었어도 처음 값이 있는 정적 변수입니다.']],
    [['함수 밖의 int board[9][9];', '처음 값이 없는 전역 변수입니다. 모두 0에서 시작합니다.'], ['함수 밖의 long hits;', '처음 값을 적지 않은 전역 변수입니다.']],
    [['함수 안의 int temp = 3;', '처음 값이 있어도 보통 지역 변수는 스택에 생깁니다.'], ['함수가 받은 매개변수 width', '부를 때 스택에 놓입니다.'], ['함수 안의 포인터 변수 Node *head;', '포인터 변수 자신은 지역 변수입니다.']],
    [['malloc(sizeof(Node))로 만든 노드', '명령으로 받은 자리입니다.'], ['calloc으로 받은 학생 30명의 점수 배열', 'calloc도 힙에서 받고 0으로 채워 줍니다.']]) };
export const roles: Sorting = { names: ['부르는 쪽', '불린 쪽', 'CALL과 RET'], ask: '누가 하는 일일까요?', notes: ['인수를 넣고, 돌아온 뒤 치우고, 결과를 씁니다.', '자기 프레임을 만들고 되돌려 놓습니다.', '돌아올 주소를 넣고 꺼냅니다.'],
  cases: each([['인수를 오른쪽부터 스택에 넣는다', '값을 아는 것은 부르는 쪽입니다.'], ['돌아온 뒤 SP를 올려 인수를 버린다', '이 과목의 약속에서는 넣은 쪽이 치웁니다.'], ['R0에 담긴 결과를 변수에 옮긴다', '결과를 쓸 사람이 가져갑니다.']],
    [['FP를 스택에 적어 두고 새 기준으로 삼는다', '함수의 첫 두 명령이 하는 일입니다.'], ['지역 변수의 자리만큼 SP를 내린다', '몇 개가 필요한지는 불린 함수가 압니다.'], ['결과를 R0에 담는다', '계산을 마친 함수가 약속한 곳에 둡니다.']],
    [['다음 명령의 주소를 스택에 넣고 PC를 바꾼다', 'CALL이 한꺼번에 합니다.'], ['스택에서 주소를 꺼내 PC에 담는다', 'RET이 하는 일입니다.']]) };
export const tools: Sorting = { names: ['전처리기', '컴파일러', '어셈블러', '링커', '로더'], ask: '누가 하는 일일까요?', notes: ['#으로 시작하는 줄을 풉니다.', 'C를 어셈블리어로 옮기며 문법과 자료형을 살핍니다.', '어셈블리어를 목적 파일로 바꿉니다.', '목적 파일을 묶고 이름을 자리와 잇습니다.', '실행 파일을 메모리에 올립니다.'],
  cases: each([['#define MAX 50을 보고 MAX를 모두 50으로 바꾼다', '글을 그대로 바꾸는 일입니다.'], ['헤더 파일의 내용을 그 자리에 붙여 넣는다', '#include를 푸는 일입니다.']],
    [['int 변수에 구조체를 넣었다고 알려 준다', '자료형을 살피다가 찾습니다.'], ['a * 2를 자리 옮기기로 바꾸어 빠르게 한다', '최적화도 컴파일러의 일입니다.']],
    [['기호표를 만들고 레이블을 주소로 바꾼다', '두 번 읽으며 하는 일입니다.'], ['ADD R1, R2를 비트로 바꾼다', '명령의 이름을 기계어로 옮깁니다.']],
    [['정의한 곳이 없는 함수 이름을 찾아 알려 준다', '파일을 모두 모아 보아야 압니다.'], ['여러 목적 파일의 코드를 한 줄로 이어 붙인다', '묶으면서 주소를 고칩니다.']],
    [['실행 파일의 코드를 빈 메모리에 옮기고 시작한다', '저장 장치에서 메모리로 옮깁니다.'], ['실행하기 직전에 필요한 동적 라이브러리를 찾아 함께 올린다', '동적 연결에서는 올리는 때에 이름을 잇습니다.']]) };
export const calls: Sorting = { names: ['fork', 'exec', 'wait', 'exit'], ask: '어떤 시스템 호출일까요?', notes: ['나와 똑같은 프로세스를 하나 더 만듭니다.', '속의 프로그램을 다른 것으로 바꿉니다.', '자식이 끝나기를 기다려 거둡니다.', '종료 상태를 남기고 끝냅니다.'],
  cases: each([['한 번 불렀는데 두 곳에서 돌아온다', '부모와 자식에서 한 번씩 돌아옵니다.'], ['부모에게는 자식의 번호를, 자식에게는 0을 준다', '돌려받은 값으로 누구인지 가립니다.']],
    [['성공하면 다음 줄이 실행되지 않는다', '예전 코드가 사라졌기 때문입니다.'], ['번호는 그대로인데 코드와 변수가 모두 새것이 된다', '같은 프로세스가 다른 프로그램이 됩니다.']],
    [['끝난 자식의 번호와 종료 상태를 얻는다', '이렇게 거두어야 좀비가 남지 않습니다.'], ['자식이 아직 일하고 있으면 멈추어 있는다', '끝날 때까지 기다립니다.']],
    [['0을 넘기면 잘 끝났다는 뜻이다', '종료 상태를 남기는 약속입니다.'], ['버퍼에 남은 출력을 내보내고 프로세스를 없앤다', 'C 라이브러리가 정리한 뒤 끝냅니다.']]) };
export const flags: Sorting = { names: ['O_TRUNC', 'O_APPEND', 'O_CREAT', 'O_EXCL'], ask: '어떤 값이 필요할까요?', notes: ['있던 내용을 지우고 시작합니다.', '쓸 때마다 끝에 붙입니다.', '없으면 만듭니다.', '이미 있으면 실패하게 합니다.'],
  cases: each([['어제 만든 결과를 버리고 처음부터 다시 쓴다', '길이를 0으로 만들고 시작합니다.'], ['셸의 >처럼 있던 파일을 비운다', '>는 비우고, >>는 붙입니다.']],
    [['여러 프로세스가 한 기록 파일에 쓰되 서로 덮지 않게 한다', '쓸 때마다 끝으로 가서 붙입니다.'], ['셸의 >>처럼 뒤에 이어 쓴다', '있던 내용은 그대로 둡니다.']],
    [['파일이 없어도 실패하지 않고 새로 시작한다', '세 번째 인수로 권한도 적어야 합니다.'], ['설정 파일이 처음 실행할 때 저절로 생기게 한다', '없을 때만 만들고 있으면 그대로 엽니다.']],
    [['남이 먼저 만든 파일이 있으면 물러난다', '하나만 성공하므로 자물쇠로 쓸 수 있습니다.'], ['같은 이름의 파일을 실수로 덮지 않게 한다', '이미 있으면 실패하므로 안전합니다.']]) };
export const sortings = { lines, places, roles, tools, calls, flags };

/** 변수 여럿이 있는 자료의 주소 */
export interface Struct { start: number; fields: readonly (readonly [name: string, size: number])[]; index: number; field: number }
export const firstStruct: Struct = { start: 2000, fields: [['id', 4], ['score', 8], ['grade', 4]], index: 2, field: 1 };
export function randomStruct(random: Random): Struct { const names = shuffled(['id', 'age', 'score', 'price', 'count', 'grade'], random).slice(0, 3); return { start: between(random, 10, 60) * 100, fields: names.map(name => [name, random() < .5 ? 4 : 8] as const), index: between(random, 1, 5), field: between(random, 1, 2) }; }
export const sizeOf = ({ fields }: Struct) => fields.reduce((sum, [, size]) => sum + size, 0), offsetOf = ({ fields }: Struct, at: number) => fields.slice(0, at).reduce((sum, [, size]) => sum + size, 0);
export function structSteps(it: Struct): WalkStep[] {
  const size = sizeOf(it), offset = offsetOf(it, it.field), head = it.start + it.index * size, name = it.fields[it.field][0];
  return [
    { now: '구조체 하나', ask: '하나의 크기는 몇 바이트일까요?', ...numbered(size, [size - 4, size + 4, offset]), told: `${it.fields.map(field => field[1]).join(' + ')} = ${size}바이트입니다.`, why: () => '멤버의 크기를 모두 더하세요. 여기서는 빈칸 없이 놓습니다.' },
    { now: `list[${it.index}]`, ask: '이 칸이 시작하는 주소는?', ...numbered(head, [head - size, head + size, it.start + it.index * 4]), told: `${it.start} + ${it.index} × ${size} = ${head}입니다.`, why: () => `앞에 놓인 칸이 ${it.index}개입니다. 0번 칸부터 있습니다.` },
    { now: name, ask: `구조체의 처음에서 ${name}까지의 거리는?`, ...numbered(offset, [0, size - 4, offset + 4, offset + it.fields[it.field][1]]), told: `앞에 있는 멤버의 크기를 더해 ${offset}입니다.`, why: () => `${name}보다 앞에 적힌 멤버만 더하세요.` },
    { now: `list[${it.index}].${name}`, ask: '마지막 주소는?', ...numbered(head + offset, [head, it.start + offset, head + size]), told: `${head} + ${offset} = ${head + offset}입니다. 거리는 컴파일할 때 이미 정해져 있습니다.`, why: () => '칸이 시작하는 주소에 멤버까지의 거리를 더하세요.' },
  ];
}

/** 어셈블러의 1패스 */
export interface Line { label?: string; text: string; size: number }
export interface Source { start: number; lines: readonly Line[] }
export const firstSource: Source = { start: 100, lines: [{ text: 'LOAD  R1, X', size: 4 }, { text: 'JMP   LAST', size: 4 }, { label: 'X', text: 'WORD  9', size: 4 }, { label: 'T', text: 'SPACE 16', size: 16 }, { label: 'LAST', text: 'STORE R1, T', size: 4 }] };
export function randomSource(random: Random): Source {
  const [one, two, last] = [shuffled(['A', 'N', 'KEY', 'NUM'], random)[0], shuffled(['BUF', 'T', 'LIST', 'TMP'], random)[0], shuffled(['MAIN', 'GO', 'DONE', 'NEXT'], random)[0]], space = between(random, 2, 10) * 4, count = between(random, 1, 3), body = [`LOAD  R1, ${one}`, 'ADD   R1, #1', 'MOV   R2, R1'].slice(0, count).map(text => ({ text, size: 4 })), data: Line[] = [{ label: one, text: `WORD  ${between(random, 1, 9)}`, size: 4 }, { label: two, text: `SPACE ${space}`, size: space }]; if (random() < .5) data.reverse();
  return { start: between(random, 1, 9) * 100, lines: [...body, { text: `JMP   ${last}`, size: 4 }, ...data, { label: last, text: `STORE R1, ${two}`, size: 4 }] };
}
export const addresses = ({ start, lines: list }: Source) => list.map((_, i) => start + list.slice(0, i).reduce((sum, line) => sum + line.size, 0));
export function tableOf(it: Source) { const at = addresses(it); return it.lines.flatMap((line, i) => line.label ? [[line.label, at[i]] as const] : []); }
export function sourceSteps(it: Source): WalkStep[] {
  const table = tableOf(it), jump = it.lines.findIndex(line => line.text.startsWith('JMP')), name = it.lines[jump].text.split(/\s+/)[1], known = Object.fromEntries(table), at = addresses(it), end = at.at(-1)! + 4;
  return [
    { now: `1패스 · ${it.lines[jump].text}`, ask: `이 줄을 처음 읽을 때 ${name}의 주소를 알 수 있을까요?`, ...listed('아직 모른다', ['안다', '아직 모른다']), told: '아직 읽지 않은 아래쪽에 나오는 이름입니다. 그래서 두 번 읽습니다.', why: () => '위에서부터 한 줄씩 읽고 있습니다. 그 이름이 적힌 줄을 이미 지났나요?' },
    ...table.map(([label, address], i): WalkStep => { const line = it.lines.findIndex(each => each.label === label), before = it.lines[line - 1]; return { now: `1패스 · ${label}`, ask: `기호표에 적을 ${label}의 주소는?`, ...numbered(address, [address - 4, address + 4, at[line - 1], address + it.lines[line].size]), told: `앞줄이 ${at[line - 1]}번지에서 ${before.size}바이트를 차지하므로 ${address}입니다.`, why: () => i ? `앞줄 ‘${before.text}’의 크기를 앞줄의 주소에 더하세요.` : `${it.start}번지에서 시작해 한 줄씩 크기를 더하세요. START는 자리를 차지하지 않습니다.` }; }),
    { now: `2패스 · ${it.lines[jump].text}`, ask: `${name} 자리에 넣을 주소는?`, ...numbered(known[name], [...Object.values(known), end]), told: `기호표에서 찾은 ${known[name]}입니다.`, why: () => '이제 기호표가 다 채워졌습니다. 이름을 찾아 주소를 읽으세요.' },
  ];
}

/** 링커가 이어 붙이는 목적 파일 */
export interface Unit { name: string; size: number; define: string; at: number }
export interface Link { base: number; units: readonly Unit[]; use: readonly (readonly [from: number, to: number])[] }
export const firstLink: Link = { base: 0, units: [{ name: 'main.o', size: 240, define: 'total', at: 200 }, { name: 'list.o', size: 160, define: 'insert', at: 40 }, { name: 'view.o', size: 100, define: 'show', at: 12 }], use: [[0, 1], [1, 2], [2, 0]] };
export function randomLink(random: Random): Link { const files = shuffled([['list.o', 'insert'], ['view.o', 'show'], ['sort.o', 'arrange'], ['file.o', 'save'], ['math.o', 'power']], random).slice(0, 2), units = [['main.o', 'total'], ...files].map(([name, define]) => { const size = between(random, 5, 30) * 20; return { name, define, size, at: between(random, 1, size / 4 - 1) * 4 }; }), twist = random() < .5; return { base: between(random, 0, 5) * 1000, units, use: twist ? [[0, 2], [2, 1], [1, 0]] : [[0, 1], [1, 2], [2, 0]] }; }
export const startsOf = ({ base, units }: Link) => units.map((_, i) => base + units.slice(0, i).reduce((sum, unit) => sum + unit.size, 0));
export function linkSteps(it: Link): WalkStep[] {
  const starts = startsOf(it), { units } = it;
  return [
    ...[1, 2].map((i): WalkStep => ({ now: units[i].name, ask: '이 파일이 놓이는 시작 주소는?', ...numbered(starts[i], [units[i - 1].size, starts[i - 1], starts[i] + units[i].size, starts[i] + units[i].at]), told: `${starts[i - 1]} + ${units[i - 1].size} = ${starts[i]}입니다. 앞 파일의 바로 뒤입니다.`, why: () => '앞 파일이 시작한 주소에 앞 파일의 크기를 더하세요.' })),
    ...it.use.map(([from, to]): WalkStep => { const unit = units[to], right = starts[to] + unit.at; return { now: `${units[from].name} 안의 ${unit.define}`, ask: '비어 있는 곳에 채울 주소는?', ...numbered(right, [starts[from] + unit.at, unit.at, starts[to]]), told: `정의한 ${unit.name}의 시작 ${starts[to]} + 자리 ${unit.at} = ${right}입니다.`, why: () => '쓰는 파일이 아니라 그 이름을 정의한 파일의 시작 주소에 더하세요.' }; }),
  ];
}
