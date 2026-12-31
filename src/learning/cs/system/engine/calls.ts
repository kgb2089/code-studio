import { josa } from '../../josa';
import { between, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 부모와 자식이 저마다 바꾸는 변수. pipe이면 자식이 값을 보낸다. */
export interface Pair { start: number; child: number; exit: number; pipe: boolean }
export const firstPair: Pair = { start: 10, child: 5, exit: 3, pipe: false };
export const randomPair = (random: Random): Pair => ({ start: between(random, 2, 12), child: between(random, 2, 9), exit: between(random, 1, 9), pipe: random() < .6 });
export const pairCode = ({ start, child, exit, pipe }: Pair): string[] => pipe
  ? [`int fd[2], st, n = ${start}, got = 0;`, 'pipe(fd);', 'if (fork() == 0) {', `  n = n + ${child};`, '  write(fd[1], &n, sizeof n);', `  exit(${exit});`, '}', 'read(fd[0], &got, sizeof got);', 'wait(&st);', 'n = n + got + WEXITSTATUS(st);']
  : [`int st, n = ${start};`, 'if (fork() == 0) {', `  n = n + ${child};`, `  exit(${exit});`, '}', 'wait(&st);', 'n = n + WEXITSTATUS(st);'];
export function pairSteps(it: Pair): WalkStep[] {
  const { start, child, exit, pipe } = it, mine = start + child, last = start + exit + (pipe ? mine : 0);
  return [
    { now: 'fork() == 0', ask: '중괄호 안을 실행하는 것은?', ...listed('자식만', ['부모만', '자식만', '둘 다']), told: 'fork는 자식에게만 0을 돌려줍니다.', why: () => '부모는 자식의 번호를, 자식은 0을 받습니다.' },
    { now: `n = n + ${child};`, ask: '이 줄 뒤에 자식의 n은?', ...numbered(mine, [start, child, mine + child]), told: `베껴 온 ${start}에 ${josa(String(child), '을', '를')} 더해 ${mine}입니다.`, why: () => 'fork할 때 부모의 값을 그대로 베껴 왔습니다.' },
    { now: '같은 때', ask: '부모의 n은?', ...numbered(start, [mine, 0, child]), told: `부모의 n은 다른 자리라 ${start} 그대로입니다.`, why: () => '자식이 바꾼 것은 자식의 n입니다. 두 프로세스는 메모리를 따로 씁니다.' },
    ...pipe ? [{ now: 'read(fd[0], &got, …)', ask: '부모의 got은?', ...numbered(mine, [start, 0, exit]), told: `파이프로 건너온 자식의 n, ${mine}입니다. 아직 쓰지 않았으면 기다립니다.`, why: () => '자식이 파이프에 쓴 것은 바뀐 뒤의 n입니다.' }] : [],
    { now: 'wait(&st);', ask: 'WEXITSTATUS(st)의 값은?', ...numbered(exit, [0, mine, child]), told: `자식이 exit에 넘긴 ${exit}입니다.`, why: () => '종료 상태는 exit에 적은 수입니다. n의 값이 아닙니다.' },
    { now: '마지막 줄 뒤', ask: '부모의 n은?', ...numbered(last, [mine + exit, last + child, start, exit]), told: `${start} + ${pipe ? `${mine} + ` : ''}${exit} = ${last}입니다.`, why: () => '부모의 처음 n에서 시작해, 건너온 값만 더하세요.' },
  ];
}

/** 번호표를 받고 돌려주는 줄 */
export type FdLine = readonly ['open', name: string, file: string] | readonly ['dup', name: string, from: string] | readonly ['close', name: string];
export const fdText = (line: FdLine) => line[0] === 'open' ? `${line[1]} = open("${line[2]}", O_RDONLY);` : line[0] === 'dup' ? `${line[1]} = dup(${line[2]});` : `close(${line[1]});`;
/** 줄마다 실행한 뒤의 표. 번호가 어느 열린 파일을 가리키는지 적는다. */
export function runFds(lines: readonly FdLine[]) {
  let table: Record<number, string> = { 0: '표준 입력', 1: '표준 출력', 2: '표준 오류' }, turn = 0; const names: Record<string, number> = {}, tables: Record<number, string>[] = [], given: (number | undefined)[] = [];
  for (const line of lines) { table = { ...table }; if (line[0] === 'close') { delete table[names[line[1]]]; given.push(undefined); } else { let free = 0; while (table[free]) free++; names[line[1]] = free; table[free] = line[0] === 'open' ? `${line[2]} (${++turn}번째로 연 것)` : table[names[line[2]]]; given.push(free); } tables.push(table); }
  return { tables, given, names };
}
export const firstFds: readonly FdLine[] = [['open', 'a', 'x'], ['open', 'b', 'y'], ['close', 'a'], ['open', 'c', 'x'], ['dup', 'd', 'b']];
export function randomFds(random: Random): readonly FdLine[] {
  const lines: FdLine[] = [['open', 'a', 'x'], ['open', 'b', random() < .5 ? 'x' : 'y']], live = ['a', 'b'], fresh = ['c', 'd', 'e']; let closed = false;
  while (lines.length < 6) { const kind = random(), some = live[between(random, 0, live.length - 1)]; if (kind < .35 && live.length > 1 && !(closed && lines.at(-1)![0] === 'close')) { lines.push(['close', some]); live.splice(live.indexOf(some), 1); closed = true; } else if (fresh.length && closed) { const name = fresh.shift()!; lines.push(kind < .7 ? ['open', name, 'xyz'[between(random, 0, 2)]] : ['dup', name, some]); live.push(name); } else if (!fresh.length) break; }
  return lines;
}
export function fdSteps(lines: readonly FdLine[]): WalkStep[] {
  const { tables, given } = runFds(lines), steps = lines.flatMap((line, i): WalkStep[] => given[i] === undefined ? [] : [{ now: `${i + 1}번 줄 · ${fdText(line)}`, ask: '돌려받는 번호는?', ...numbered(given[i]!, [Math.max(...Object.keys(tables[i]).map(Number)) + 1, given[i]! + 1, 3, 0]), told: `비어 있는 가장 작은 번호 ${given[i]}입니다.`, why: () => '지금 쓰고 있는 번호를 표에서 보고, 비어 있는 것 가운데 가장 작은 것을 찾으세요.' }]);
  const last = tables.at(-1)!, held = Object.keys(last).map(Number).filter(at => at > 2), shared = held.some(one => held.some(two => one !== two && last[one] === last[two]));
  return [...steps, { now: '끝난 뒤', ask: '읽는 위치를 함께 쓰는 번호가 있을까요?', ...listed(shared ? '있다' : '없다', ['있다', '없다']), told: shared ? 'dup한 번호는 같은 열린 파일을 가리켜 위치를 함께 씁니다.' : '남은 번호가 모두 따로 연 것이라 위치도 따로입니다.', why: () => '표의 오른쪽이 꼭 같은 줄이 있는지 보세요. 같은 파일이라도 따로 열었으면 다른 것입니다.' }];
}

/** 파일의 위치를 옮기는 줄 */
export type SeekLine = readonly ['read', number] | readonly ['write', string] | readonly ['seek', number, 'SET' | 'CUR' | 'END'];
export interface Seek { text: string; lines: readonly SeekLine[] }
export const seekText = (line: SeekLine) => line[0] === 'read' ? `read(fd, buf, ${line[1]});` : line[0] === 'write' ? `write(fd, "${line[1]}", ${line[1].length});` : `lseek(fd, ${line[1]}, SEEK_${line[2]});`;
export function runSeek({ text, lines }: Seek) {
  let at = 0, now = text; const list = [{ at, text: now, got: '' }];
  for (const line of lines) { let got = ''; if (line[0] === 'read') { got = now.slice(at, at + line[1]); at += got.length; } else if (line[0] === 'write') { now = now.slice(0, at) + line[1] + now.slice(at + line[1].length); at += line[1].length; } else at = line[1] + (line[2] === 'SET' ? 0 : line[2] === 'CUR' ? at : now.length); list.push({ at, text: now, got }); }
  return list;
}
export const firstSeek: Seek = { text: 'ABCDEFGH', lines: [['read', 3], ['seek', 2, 'CUR'], ['write', 'xy'], ['seek', -4, 'CUR'], ['read', 9]] };
export function randomSeek(random: Random): Seek {
  const text = ['ABCDEFGH', 'KLMNOPQR', 'QRSTUVWX', 'JKLMNOPQ'][between(random, 0, 3)];
  for (;;) { const lines: SeekLine[] = [['read', between(random, 2, 4)]]; let turn = 0;
    while (lines.length < 4) { const kind = between(random, 0, 3), last = lines.at(-1)![0]; if (kind === 0 && last !== 'read') lines.push(['read', between(random, 1, 3)]); else if (kind === 1 && turn < 1) { lines.push(['write', ['xy', 'z', 'pqr'][between(random, 0, 2)]]); turn++; } else if (kind > 1 && last !== 'seek') lines.push(([['seek', between(random, 0, 5), 'SET'], ['seek', between(random, -3, 2) || 1, 'CUR'], ['seek', -between(random, 1, 5), 'END']] as const)[between(random, 0, 2)]); }
    if (lines.at(-1)![0] === 'read') continue; lines.push(['read', 9]); const states = runSeek({ text, lines }); if (turn && lines.some(line => line[0] === 'seek') && lines.every((line, i) => line[0] !== 'read' || i === lines.length - 1 || states[i + 1].got.length === line[1]) && states.every(({ at, text: now }) => at >= 0 && at <= 8 && now.length === 8)) return { text, lines }; }
}
export function seekSteps(it: Seek): WalkStep[] {
  const states = runSeek(it);
  return it.lines.map((line, i): WalkStep => {
    const old = states[i], now = states[i + 1], label = `${i + 1}번 줄 · ${seekText(line)}`;
    if (line[0] === 'read') { const size = now.got.length; return i === it.lines.length - 1 ? { now: label, ask: 'read가 돌려주는 값은?', ...numbered(size, [line[1], size + 1, size ? 0 : 8, now.at]), told: size ? `끝까지 ${size}글자뿐이라 ${size}입니다. 다시 부르면 0입니다.` : '이미 끝이라 0입니다.', why: () => '달라는 만큼이 아니라 실제로 읽은 만큼입니다. 끝까지 몇 글자 남았나요?' } : { now: label, ask: 'buf에 담기는 글은?', ...listed(now.got, [...new Set([now.got, old.text.slice(0, line[1]), old.text.slice(old.at + 1, old.at + 1 + line[1]), old.text.slice(Math.max(0, old.at - 1), Math.max(0, old.at - 1) + line[1])])].sort()), told: `위치 ${old.at}부터 읽고 위치가 ${josa(String(now.at), '으로', '로')} 갑니다.`, why: () => `지금 위치는 ${old.at}입니다. 첫 글자의 위치가 0입니다.` }; }
    if (line[0] === 'write') return { now: label, ask: '파일의 내용은?', ...listed(now.text, [...new Set([now.text, (old.text.slice(0, old.at) + line[1] + old.text.slice(old.at)).slice(0, 12), old.text + line[1], line[1] + old.text.slice(line[1].length)])].sort()), told: `위치 ${old.at}부터 덮어써 ${now.text}입니다.`, why: () => 'write는 지금 위치에서 덮어씁니다. 끼워 넣거나 뒤에 붙이지 않습니다.' };
    return { now: label, ask: '위치는 어디가 될까요?', ...numbered(now.at, [Math.abs(line[1]), old.at, now.at + 1, 8]), told: `${line[2] === 'SET' ? '처음' : line[2] === 'CUR' ? `지금 위치 ${old.at}` : '끝인 8'}에서 세어 ${now.at}입니다.`, why: () => ({ SET: '파일의 처음에서 셉니다.', CUR: '지금 위치에서 셉니다. 음수이면 앞으로 돌아갑니다.', END: '파일의 끝에서 셉니다. 파일은 8바이트입니다.' })[line[2]] };
  });
}
