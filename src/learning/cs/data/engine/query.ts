import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 묶고 고르는 질의. 지점마다 수량을 더한다. */
export interface Sale { no: number; shop: string; count: number }
export interface Ask { rows: Sale[]; least: number; over: number }
export const firstAsk: Ask = { rows: [['종로', 5], ['강남', 2], ['종로', 7], ['부산', 9], ['강남', 6], ['부산', 1], ['대전', 3], ['강남', 8]].map(([shop, count], i) => ({ no: i + 1, shop: String(shop), count: Number(count) })), least: 3, over: 10 };
export const sqlOf = ({ least, over }: Ask) => `SELECT 지점, SUM(수량) AS 합\nFROM 판매\nWHERE 수량 >= ${least}\nGROUP BY 지점\nHAVING SUM(수량) >= ${over}\nORDER BY 합 DESC`;
export const kept = ({ rows, least }: Ask) => rows.filter(row => row.count >= least);
export function groups(ask: Ask): { shop: string; sum: number; count: number }[] { const all = new Map<string, { sum: number; count: number }>(); for (const { shop, count } of kept(ask)) { const old = all.get(shop) ?? { sum: 0, count: 0 }; all.set(shop, { sum: old.sum + count, count: old.count + 1 }); } return [...all].map(([shop, value]) => ({ shop, ...value })); }
export const answer = (ask: Ask) => groups(ask).filter(group => group.sum >= ask.over).sort((a, b) => b.sum - a.sum);
export function randomAsk(random: Random): Ask { for (;;) { const shops = ['종로', '강남', '부산', '대전'], ask: Ask = { rows: Array.from({ length: 8 }, (_, i) => ({ no: i + 1, shop: shops[i < 4 ? i : between(random, 0, 3)], count: between(random, 1, 9) })), least: between(random, 2, 4), over: between(random, 8, 12) }; ask.rows = shuffled(ask.rows, random).map((row, i) => ({ ...row, no: i + 1 })); const made = groups(ask), left = answer(ask); if (kept(ask).length < 7 && made.length > 2 && left.length > 1 && left.length < made.length && new Set(made.map(group => group.sum)).size === made.length && left[0].count > 1) return ask; } }
export function askSteps(ask: Ask): WalkStep[] {
  const rows = kept(ask), made = groups(ask), left = answer(ask), top = left[0], raw = ask.rows.filter(row => row.shop === top.shop).reduce((sum, row) => sum + row.count, 0);
  return [{ now: '실행하는 차례', ask: '가장 먼저 하는 것은?', ...listed('FROM', ['SELECT', 'FROM', 'WHERE', 'ORDER BY']), told: '어느 표인지 알아야 줄을 고를 수 있습니다. 적는 차례와 다릅니다.', why: () => '아직 표를 가져오지 않았습니다. 무엇에서 고를지부터 정해야 합니다.' },
    { now: `WHERE 수량 >= ${ask.least}`, ask: '몇 줄이 남나요?', ...numbered(rows.length, [ask.rows.length, rows.length - 1, rows.length + 1, ask.rows.length - rows.length], '줄'), told: `${ask.rows.length}줄 가운데 ${rows.length}줄이 남습니다. 묶기 전에 줄마다 살핍니다.`, why: () => `수량이 ${ask.least}보다 작은 줄을 지우세요.` },
    { now: 'GROUP BY 지점', ask: '몇 묶음이 되나요?', ...numbered(made.length, [rows.length, made.length - 1, made.length + 1], '묶음'), told: `${made.map(group => group.shop).join(', ')}의 ${made.length}묶음입니다.`, why: () => '남은 줄에 나온 지점의 종류를 세세요.' },
    { now: `${top.shop} 묶음`, ask: '수량의 합은?', ...numbered(top.sum, [raw === top.sum ? raw + ask.least : raw, top.count, top.sum - 1, top.sum + 2]), told: `남은 ${top.count}줄의 수량을 더해 ${top.sum}입니다.`, why: () => 'WHERE에서 지운 줄은 더하지 않습니다.' },
    { now: `HAVING SUM(수량) >= ${ask.over}`, ask: '몇 묶음이 남나요?', ...numbered(left.length, [made.length, left.length - 1, left.length + 1, rows.length], '묶음'), told: `합이 ${ask.over}보다 작은 묶음을 버립니다. 묶은 뒤의 조건이라 HAVING에 적습니다.`, why: () => `묶음마다 합을 구해 ${josa(String(ask.over), '과', '와')} 견주세요.` },
    { now: 'ORDER BY 합 DESC', ask: '맨 위에 나오는 지점은?', ...listed(top.shop, made.map(group => group.shop)), told: '합이 큰 것부터 놓습니다. 차례를 정하는 것은 가장 나중에 합니다.', why: () => 'DESC는 큰 것부터입니다. HAVING에서 버린 묶음은 나오지 않습니다.' }];
}

/** NULL이 섞인 표 */
export type Score = number | null;
export const people = ['가은', '나율', '다온', '라희', '마루', '바다'];
export const firstScores: readonly Score[] = [80, null, 90, 70, null, 80];
export function randomScores(random: Random): Score[] { for (;;) { const scores = Array.from({ length: 6 }, () => between(random, 6, 10) * 10 as Score); for (const at of shuffled([0, 1, 2, 3, 4, 5], random).slice(0, between(random, 1, 2))) scores[at] = null; const known = scores.filter(score => score !== null), sum = known.reduce((a, b) => a + b, 0), same = known.filter(score => score === known[0]).length; if (sum % known.length === 0 && same > 1 && same < known.length) return scores; } }
/** 견줄 값은 처음 나온 점수이다. */
export const aimed = (scores: readonly Score[]) => scores.find(score => score !== null)!;
export const nullAsks = ['SELECT COUNT(*) FROM 시험', 'SELECT COUNT(점수) FROM 시험', 'SELECT AVG(점수) FROM 시험', 'WHERE 점수 <> 값', 'WHERE 점수 = NULL', 'WHERE 점수 IS NULL'] as const;
export function nullAnswers(scores: readonly Score[]): number[] { const known = scores.filter(score => score !== null), aim = aimed(scores); return [scores.length, known.length, known.reduce((a, b) => a + b, 0) / known.length, known.filter(score => score !== aim).length, 0, scores.length - known.length]; }
export function nullSteps(scores: readonly Score[]): WalkStep[] {
  const [all, some, mean, other, , empty] = nullAnswers(scores), aim = aimed(scores), sum = mean * some;
  return [{ now: nullAsks[0], ask: '결과는?', ...numbered(all, [some, all - 1, all + 1]), told: '줄의 수를 셉니다. NULL이 있어도 줄은 줄입니다.', why: () => '별표는 열을 보지 않고 줄을 모두 셉니다.' }, { now: nullAsks[1], ask: '결과는?', ...numbered(some, [all, empty, some - 1]), told: `점수가 NULL인 ${empty}줄은 세지 않습니다.`, why: () => '열을 적으면 그 열이 NULL인 줄은 빼고 셉니다.' },
    { now: nullAsks[2], ask: '결과는?', ...numbered(mean, [Math.floor(sum / all), mean + 5, mean - 10]), told: `합 ${josa(String(sum), '을', '를')} ${josa(String(some), '으로', '로')} 나눕니다. NULL은 0으로 치지 않고 아예 뺍니다.`, why: () => '점수가 있는 사람만 더하고, 그 사람의 수로 나눕니다.' },
    { now: `WHERE 점수 <> ${aim}`, ask: '몇 줄이 나오나요?', ...numbered(other, [other + empty, all, other + 1], '줄'), told: `NULL과 견주면 참도 거짓도 아닌 '알 수 없음'이 되어 나오지 않습니다.`, why: () => `NULL이 ${josa(String(aim), '이', '가')} 아니라고 할 수 있나요? 모르는 값은 참이 되지 않습니다.` },
    { now: nullAsks[4], ask: '몇 줄이 나오나요?', ...numbered(0, [empty, all, some], '줄'), told: '모르는 값끼리는 같은지도 알 수 없습니다. 한 줄도 나오지 않습니다.', why: () => '등호로 NULL과 견주면 늘 알 수 없음이 됩니다.' }, { now: nullAsks[5], ask: '몇 줄이 나오나요?', ...numbered(empty, [0, all, some], '줄'), told: 'NULL인지 볼 때는 IS NULL을 씁니다.', why: () => '점수가 비어 있는 줄을 세세요.' }];
}

/** 뷰로 원래 표를 고칠 수 있는지 */
export type Reason = '열을 골랐을 뿐' | '묶어서 계산' | '중복을 없앰' | '두 표를 이음' | '열끼리 계산';
export interface View { name: string; sql: string; reason: Reason; told: string }
export const views: readonly View[] = [
  { name: '연락망', sql: 'SELECT 학번, 이름, 전화\nFROM 학생', reason: '열을 골랐을 뿐', told: '뷰의 한 줄이 학생 표의 한 줄입니다. 기본키도 있어 어느 줄인지 압니다.' }, { name: '반평균', sql: 'SELECT 반, AVG(점수) AS 평균\nFROM 학생\nGROUP BY 반', reason: '묶어서 계산', told: '평균을 고치면 누구의 점수를 얼마로 바꿀지 알 수 없습니다.' },
  { name: '반목록', sql: 'SELECT DISTINCT 반\nFROM 학생', reason: '중복을 없앰', told: '뷰의 한 줄이 원래의 여러 줄입니다. 하나로 정할 수 없습니다.' }, { name: '일반명단', sql: "SELECT 학번, 이름\nFROM 학생\nWHERE 반 = 1", reason: '열을 골랐을 뿐', told: '줄을 고른 것도 괜찮습니다. 뷰의 한 줄이 원래의 한 줄입니다.' },
  { name: '학과명단', sql: 'SELECT 이름, 학과이름\nFROM 학생 JOIN 학과\n  ON 학생.학과번호 = 학과.학과번호', reason: '두 표를 이음', told: '학과이름을 고치면 학과를 고칠지, 학생의 학과를 옮길지 알 수 없습니다.' }, { name: '총점', sql: 'SELECT 학번, 국어 + 수학 AS 총점\nFROM 성적', reason: '열끼리 계산', told: '총점을 고치면 국어와 수학을 저마다 얼마로 할지 알 수 없습니다.' },
  { name: '학과인원', sql: 'SELECT 학과번호,\n  COUNT(*) AS 인원\nFROM 학생\nGROUP BY 학과번호', reason: '묶어서 계산', told: '인원을 고친다고 학생이 생기거나 사라지지 않습니다.' }, { name: '졸업반', sql: 'SELECT 학번, 이름, 학년\nFROM 학생\nWHERE 학년 = 3', reason: '열을 골랐을 뿐', told: '표 하나에서 줄과 열만 골랐으므로 고칠 줄이 정해집니다.' },
];
export const canEdit = (view: View) => view.reason === '열을 골랐을 뿐';
export const firstViews: readonly View[] = [views[0], views[1], views[5], views[3]];
export const randomViews = (random: Random): View[] => { const good = shuffled(views.filter(canEdit), random).slice(0, 2), bad = shuffled(views.filter(view => !canEdit(view)), random), first = bad[0]; return shuffled([...good, first, bad.find(view => view.reason !== first.reason)!], random); };
export function viewSteps(list: readonly View[]): WalkStep[] {
  return list.flatMap((view): WalkStep[] => { const good = canEdit(view), reasons: Reason[] = ['묶어서 계산', '중복을 없앰', '두 표를 이음', '열끼리 계산']; return [{ now: `뷰 ${view.name}`, ask: '이 뷰로 원래 표의 값을 고칠 수 있나요?', ...listed(good ? '고칠 수 있다' : '고칠 수 없다', ['고칠 수 있다', '고칠 수 없다']), told: good ? view.told : '뷰의 한 칸이 원래 표의 어느 칸인지 하나로 정해지지 않습니다.', why: () => '뷰의 한 줄을 고치면 원래 표의 어느 줄, 어느 칸을 고칠지 정해지는지 보세요.' },
    ...(good ? [] : [{ now: `뷰 ${view.name}`, ask: '고칠 수 없는 까닭은?', ...listed(view.reason, reasons), told: view.told, why: () => 'SELECT 뒤에 적힌 것과 표의 수를 다시 보세요.' } satisfies WalkStep])]; });
}

/** 권한 주고 거두기. 표의 주인은 A이다. */
export interface Grant { from: string; to: string; pass: boolean }
export const users = ['B', 'C', 'D'] as const;
/** 주인에게서 넘겨받은 길이 있는 사람 */
export function holders(grants: readonly Grant[]): Set<string> { const passers = new Set(['A']), have = new Set<string>(); for (let more = true; more;) { more = false; for (const { from, to, pass } of grants) if (passers.has(from)) { if (!have.has(to)) { have.add(to); more = true; } if (pass && !passers.has(to)) { passers.add(to); more = true; } } } return have; }
export const mayPass = (grants: readonly Grant[], who: string) => { const valid = settle(grants); return who === 'A' || valid.some(each => each.to === who && each.pass); };
/** 준 사람이 넘겨줄 권한을 잃으면 그가 준 것도 사라진다. */
export function settle(grants: readonly Grant[]): Grant[] { const reach = new Set(['A']); for (let more = true; more;) { more = false; for (const { from, to, pass } of grants) if (pass && reach.has(from) && !reach.has(to)) { reach.add(to); more = true; } } return grants.filter(each => reach.has(each.from)); }
/** tries는 차례로 해 보는 GRANT, cut은 A가 거두는 사람 */
export interface Right { tries: Grant[]; cut: string }
export const firstRight: Right = { tries: [{ from: 'A', to: 'B', pass: true }, { from: 'B', to: 'C', pass: false }, { from: 'C', to: 'D', pass: false }, { from: 'A', to: 'D', pass: false }], cut: 'B' };
export const given = ({ tries }: Right) => tries.reduce<Grant[]>((all, next) => mayPass(all, next.from) ? [...all, next] : all, []);
export const after = (right: Right) => settle(given(right).filter(each => !(each.from === 'A' && each.to === right.cut)));
export function randomRight(random: Random): Right { for (;;) { const [x, y, z] = shuffled([...users], random), tries = shuffled([{ from: 'A', to: x, pass: random() < 0.8 }, { from: x, to: y, pass: random() < 0.5 }, { from: y, to: z, pass: random() < 0.5 }, { from: 'A', to: random() < 0.5 ? z : y, pass: random() < 0.3 }], random), right = { tries: tries[0].from === 'A' ? tries : [...tries].sort((a, b) => a.from.localeCompare(b.from)), cut: x }, ok = given(right); if (ok.length > 1 && ok.length < 4 && holders(ok).has(x) && holders(ok).size > holders(after(right)).size) return right; } }
export const grantText = ({ from, to, pass }: Grant) => `${from}: GRANT SELECT ON 성적 TO ${to}${pass ? ' WITH GRANT OPTION' : ''}`;
export function rightSteps(right: Right): WalkStep[] {
  const { tries, cut } = right, left = holders(after(right)); let have: Grant[] = [];
  return [...tries.map((next): WalkStep => { const ok = mayPass(have, next.from), reads = holders(have).has(next.from); if (ok) have = [...have, next]; return { now: grantText(next), ask: '이 명령은 되나요?', ...listed(ok ? '된다' : '안 된다', ['된다', '안 된다']), told: ok ? next.from === 'A' ? `표의 주인이므로 줄 수 있습니다.${next.pass ? ` ${next.to}는 다른 사람에게도 줄 수 있습니다.` : ''}` : `${next.from}는 넘겨줄 권한까지 받았습니다.` : reads ? `${next.from}는 볼 수만 있고 남에게 줄 수는 없습니다.` : `${next.from}에게는 권한이 없습니다.`, why: () => ok ? `${next.from}가 넘겨줄 권한을 받았는지 그림의 굵은 화살표를 보세요.` : `${next.from}는 WITH GRANT OPTION으로 받았나요?` }; }),
    ...users.map((who): WalkStep => ({ now: `A: REVOKE SELECT ON 성적 FROM ${cut} CASCADE`, ask: `이제 ${who}는 성적을 볼 수 있나요?`, ...listed(left.has(who) ? '볼 수 있다' : '볼 수 없다', ['볼 수 있다', '볼 수 없다']), told: left.has(who) ? `A에게서 이어지는 길이 남아 있습니다.` : who === cut ? 'A가 준 권한을 거두었습니다.' : holders(given(right)).has(who) ? `${cut}를 거쳐 받은 것이라 함께 사라집니다.` : '처음부터 받은 적이 없습니다.', why: () => `CASCADE는 ${cut}가 넘겨준 권한까지 거둡니다. A에게서 ${who}까지 이어지는 다른 길이 있는지 보세요.` }))];
}
