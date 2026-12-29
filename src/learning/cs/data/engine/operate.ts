import { between, shuffled, type Random } from '../../random';
import { numbered, type WalkStep } from '../../walk';

export interface Table { name: string; head: string[]; rows: string[][] }
export interface Pair { left: Table; right: Table; major: string }
const unique = (rows: string[][]) => [...new Map(rows.map(row => [row.join('|'), row])).values()];
export const select = (table: Table, column: string, value: string): Table => ({ ...table, name: `σ ${column}=${value}(${table.name})`, rows: table.rows.filter(row => row[table.head.indexOf(column)] === value) });
export const project = (table: Table, columns: string[]): Table => ({ name: `π ${columns.join(', ')}(${table.name})`, head: columns, rows: unique(table.rows.map(row => columns.map(column => row[table.head.indexOf(column)]))) });
export const product = (a: Table, b: Table): Table => ({ name: `${a.name} × ${b.name}`, head: [...a.head.map(name => `${a.name}.${name}`), ...b.head.map(name => `${b.name}.${name}`)], rows: a.rows.flatMap(x => b.rows.map(y => [...x, ...y])) });
/** 이름이 같은 열로 잇는다. outer면 짝이 없는 왼쪽 줄도 남긴다. */
export function join(a: Table, b: Table, outer = false): Table {
  const shared = a.head.filter(name => b.head.includes(name)), rest = b.head.filter(name => !shared.includes(name)), at = (table: Table, row: string[], name: string) => row[table.head.indexOf(name)];
  return { name: `${a.name} ${outer ? '⟕' : '⋈'} ${b.name}`, head: [...a.head, ...rest], rows: a.rows.flatMap(row => { const mates = b.rows.filter(other => shared.every(name => at(a, row, name) === at(b, other, name))); return mates.length ? mates.map(other => [...row, ...rest.map(name => at(b, other, name))]) : outer ? [[...row, ...rest.map(() => 'NULL')]] : []; }) };
}
const people = ['하늘', '도윤', '서연', '지호'], majors = ['컴퓨터', '수학'], subjects = ['자료구조', '운영체제', '확률'];
export const firstPair: Pair = { major: '컴퓨터', left: { name: '학생', head: ['학번', '이름', '학과'], rows: [['S1', '하늘', '컴퓨터'], ['S2', '도윤', '수학'], ['S3', '서연', '컴퓨터'], ['S4', '지호', '수학']] }, right: { name: '수강', head: ['학번', '과목'], rows: [['S1', '자료구조'], ['S1', '운영체제'], ['S2', '자료구조'], ['S3', '확률'], ['S3', '자료구조']] } };
export function randomPair(random: Random): Pair {
  const left = people.map((name, i) => [`S${i + 1}`, name, majors[between(random, 0, 1)]]), empty = between(random, 0, 3); left[0][2] = '컴퓨터'; left[1][2] = '수학';
  const pool = left.flatMap(([id], i) => i === empty ? [] : subjects.map(subject => [id, subject])), rows = shuffled(pool, random).slice(0, between(random, 4, 6)).sort((a, b) => a.join().localeCompare(b.join()));
  return { major: majors[between(random, 0, 1)], left: { ...firstPair.left, rows: left }, right: { ...firstPair.right, rows } };
}
export interface Operation { result: Table; step: WalkStep }
export function operations({ left, right, major }: Pair): Operation[] {
  const own = left.rows.length, taken = right.rows.length, picked = select(left, '학과', major), list = project(right, ['과목']), all = product(left, right), natural = join(left, right), outer = join(left, right, true), last = project(join(picked, right), ['과목']), alone = outer.rows.length - natural.rows.length;
  const step = (result: Table, now: string, others: number[], told: string, why: string): Operation => ({ result, step: { now, ask: '결과는 몇 줄일까요?', ...numbered(result.rows.length, others, '줄'), told, why: () => why } });
  return [
    step(picked, `σ 학과=${major} (학생)`, [own, own - picked.rows.length, picked.rows.length + 1, 1], `학과가 ${major}인 줄만 남아 ${picked.rows.length}줄입니다.`, '조건에 맞는 학생의 줄을 세어 보세요.'),
    step(list, 'π 과목 (수강)', [taken, list.rows.length + 1, list.rows.length - 1, own], `똑같은 줄을 하나로 합쳐 ${list.rows.length}줄입니다.`, '열 하나만 남긴 뒤 겹치는 것은 한 번만 세세요.'),
    step(all, '학생 × 수강', [own + taken, natural.rows.length, own * taken - own], `${own} × ${taken} = ${own * taken}줄입니다. 학번이 다른 짝도 들어 있습니다.`, '학생의 줄마다 수강의 모든 줄과 짝을 짓습니다.'),
    step(natural, '학생 ⋈ 수강', [own, own * taken, natural.rows.length + alone, natural.rows.length - 1], `학번이 같은 짝만 남아 ${natural.rows.length}줄입니다. 학번은 한 번만 나옵니다.`, '수강의 줄마다 학번이 같은 학생이 한 명씩 있습니다.'),
    step(outer, '학생 ⟕ 수강 (왼쪽 외부 조인)', [natural.rows.length, natural.rows.length + own, outer.rows.length + 1, own], `짝이 없는 학생 ${alone}명도 남아 ${natural.rows.length} + ${alone} = ${outer.rows.length}줄입니다.`, '방금 한 자연 조인에, 듣는 과목이 없는 학생의 줄을 더하세요.'),
    step(last, `π 과목 (σ 학과=${major} (학생) ⋈ 수강)`, [picked.rows.length, join(picked, right).rows.length, last.rows.length + 1, list.rows.length], `${major}과 학생이 듣는 과목은 ${last.rows.length}가지입니다.`, `${major}과 학생만 남기고, 수강과 이은 뒤, 과목만 남겨 겹치는 것을 합치세요.`),
  ];
}
