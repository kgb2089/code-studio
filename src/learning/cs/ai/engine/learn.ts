import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 학습의 네 가지. 앞의 둘은 지도 학습이다. */
export const kinds = [['분류', '어느 무리인지'], ['회귀', '얼마인지'], ['군집', '비슷한 것끼리'], ['강화 학습', '해 보고 보상으로']] as const;
export interface Task { what: string; data: string; kind: number; why: string }
const task = (kind: number, what: string, data: string, why: string): Task => ({ kind, what, data, why });
export const tasks: readonly Task[] = [
  task(0, '받은 메일이 광고인지 아닌지 가린다', '메일과 광고인지 적은 표시', '답이 광고와 아님의 두 무리 가운데 하나입니다.'),
  task(0, '잎 사진을 보고 어떤 병인지 알아낸다', '잎 사진과 병의 이름', '답이 병의 이름 가운데 하나입니다.'),
  task(0, '손으로 쓴 숫자가 0부터 9 가운데 무엇인지 읽는다', '글씨 사진과 그 숫자', '숫자이지만 크기를 재는 것이 아니라 열 무리 가운데 하나를 고릅니다.'),
  task(1, '내일의 가장 높은 기온을 맞힌다', '어제까지의 날씨와 다음 날의 기온', '답이 이어지는 수입니다.'),
  task(1, '중고 자전거의 값을 매긴다', '쓴 햇수, 무게와 팔린 값', '답이 얼마인지를 나타내는 수입니다.'),
  task(1, '빵집에서 내일 팔릴 식빵의 수를 어림한다', '요일, 날씨와 팔린 수', '답이 많고 적음이 있는 수입니다.'),
  task(2, '손님을 산 물건이 비슷한 다섯 무리로 나눈다', '저마다 산 물건의 목록뿐', '정답이 없고 비슷한 것끼리 묶기만 합니다.'),
  task(2, '이름표 없는 노래를 소리가 비슷한 것끼리 묶는다', '노래의 빠르기와 높낮이뿐', '무리의 이름이 미리 정해져 있지 않습니다.'),
  task(3, '로봇이 넘어지지 않고 걷는 법을 익힌다', '움직일 때마다 받는 점수', '해 보고 받은 보상으로 행동을 고칩니다.'),
  task(3, '게임에서 이기는 수를 스스로 찾는다', '이기면 1점, 지면 -1점', '한 수마다 정답이 있는 것이 아니라 끝에 보상을 받습니다.'),
];
export const firstTasks: readonly Task[] = [0, 3, 6, 8, 2, 5].map(i => tasks[i]);
export const randomTasks = (random: Random): Task[] => { const must = kinds.map((_, kind) => shuffled(tasks.filter(each => each.kind === kind), random)); return shuffled([...must.map(list => list[0]), must[0][1], must[1][1]], random); };
export const taskSteps = (list: readonly Task[]): WalkStep[] => list.map(({ what, kind, why }, i) => ({ now: `${i + 1}번째 일`, ask: `‘${what}’는 어떤 학습일까요?`, ...listed(kinds[kind][0], kinds), told: `${kinds[kind][0]}입니다. ${why}`,
  why: pick => ['분류는 정해진 무리 가운데 하나를 고르는 일입니다. 무리의 이름이 붙은 자료가 필요합니다.', '회귀는 많고 적음이 있는 수를 맞히는 일입니다. 답이 적힌 자료가 필요합니다.', '군집은 정답 없이 비슷한 것끼리 묶는 일입니다.', '강화 학습은 행동을 해 보고 받은 보상으로 고쳐 가는 방법입니다.'][pick] }));

/** 표의 열을 특성, 레이블, 쓰지 않는 것으로 나눈다. */
export const roles = [['특성', '맞히는 데 쓸 입력'], ['레이블', '맞혀야 할 정답'], ['쓰지 않는다', '도움이 안 된다']] as const;
export interface Sheet { goal: string; kind: 0 | 1; columns: readonly { name: string; role: number; why: string }[]; rows: readonly (readonly string[])[] }
const column = (name: string, role: number, why: string) => ({ name, role, why });
export const sheets: readonly Sheet[] = [
  { goal: '사과의 등급', kind: 0, columns: [column('상자 번호', 2, '붙인 차례일 뿐 등급과 관계가 없습니다.'), column('무게(g)', 0, '등급을 가르는 데 쓸 수 있습니다.'), column('당도', 0, '등급을 가르는 데 쓸 수 있습니다.'), column('등급', 1, '맞히려고 하는 답입니다.')], rows: [['17', '310', '14', '특'], ['18', '245', '11', '보통'], ['19', '298', '13', '특']] },
  { goal: '하루 전기 사용량', kind: 1, columns: [column('기온(도)', 0, '더우면 전기를 더 씁니다. 맞히는 데 쓸 수 있습니다.'), column('요일', 0, '쉬는 날에는 적게 씁니다. 맞히는 데 쓸 수 있습니다.'), column('사용량(kWh)', 1, '맞히려고 하는 답입니다.'), column('적은 사람', 2, '누가 적었는지는 사용량과 관계가 없습니다.')], rows: [['31', '월', '420', '가은'], ['24', '일', '180', '나래'], ['28', '수', '350', '가은']] },
  { goal: '책을 늦게 돌려줄지 아닐지', kind: 0, columns: [column('빌린 권수', 0, '많이 빌리면 늦기 쉽습니다. 맞히는 데 쓸 수 있습니다.'), column('늦었나', 1, '맞히려고 하는 답입니다.'), column('회원 번호', 2, '가입할 때 붙인 번호일 뿐입니다.'), column('전에 늦은 횟수', 0, '맞히는 데 쓸 수 있습니다.')], rows: [['5', '예', '2041', '3'], ['1', '아니요', '2042', '0'], ['2', '아니요', '2043', '1']] },
  { goal: '버스가 닿는 데 걸리는 시간', kind: 1, columns: [column('남은 정류장', 0, '멀수록 오래 걸립니다. 맞히는 데 쓸 수 있습니다.'), column('차량 색', 2, '색은 걸리는 시간과 관계가 없습니다.'), column('시각', 0, '붐비는 때에는 오래 걸립니다. 맞히는 데 쓸 수 있습니다.'), column('걸린 시간(분)', 1, '맞히려고 하는 답입니다.')], rows: [['3', '파랑', '8시', '9'], ['5', '초록', '14시', '10'], ['2', '파랑', '18시', '7']] },
];
export const sheetSteps = ({ goal, kind, columns }: Sheet): WalkStep[] => [...columns.map(({ name, role, why }): WalkStep => ({ now: name, ask: `${josa(goal, '을', '를')} 맞히려고 합니다. 이 열은 무엇일까요?`, ...listed(roles[role][0], roles), told: `${role === 2 ? '쓰지 않습니다' : `${roles[role][0]}입니다`}. ${why}`, why: () => role === 2 ? '이 값이 바뀌면 답도 바뀔지 생각해 보세요.' : role === 1 ? '모델을 다 만든 뒤에 알고 싶은 것이 무엇인지 보세요.' : '맞히기 전에 미리 알 수 있고 답과 관계가 있는 값입니다.' })),
  { now: '레이블을 보고', ask: '이 일은 분류일까요, 회귀일까요?', ...listed(kind ? '회귀' : '분류', ['분류', '회귀']), told: kind ? '회귀입니다. 레이블이 많고 적음이 있는 수입니다.' : '분류입니다. 레이블이 정해진 무리 가운데 하나입니다.', why: () => kind ? '레이블이 이어지는 수인지 보세요.' : '레이블이 몇 가지 무리의 이름인지 보세요.' }];

/** 복잡도를 1부터 올릴 때의 학습 오차와 검증 오차 */
export interface Curve { train: readonly number[]; check: readonly number[] }
export const firstCurve: Curve = { train: [34, 21, 12, 8, 4, 1], check: [36, 24, 15, 18, 26, 37] };
export const bestOf = ({ check }: Curve) => check.indexOf(Math.min(...check));
export const goodCurve = ({ train, check }: Curve) => { const best = bestOf({ train, check }); return best > 0 && best < 4 && train.every((error, i) => error < check[i] && (!i || error < train[i - 1])) && check.every((error, i) => !i || (i <= best ? error < check[i - 1] : error > check[i - 1])) && train[0] > 25 && check[5] - train[5] > 20 && check.filter(error => error === check[best]).length === 1; };
export function randomCurve(random: Random): Curve {
  for (;;) { const best = between(random, 1, 3), train = [between(random, 30, 40)], check: number[] = []; for (let i = 1; i < 6; i++) train.push(Math.max(0, train[i - 1] - (i <= best ? between(random, 7, 14) : between(random, 1, 5)))); for (let i = 0; i < 6; i++) check.push(i <= best ? train[i] + between(random, 2, 4) : check[i - 1] + between(random, 4, 11)); if (goodCurve({ train, check })) return { train, check }; }
}
const fits = [['과소적합', '덜 배웠다'], ['알맞다', '새 자료도 맞힌다'], ['과적합', '학습 자료를 외웠다']] as const;
export function curveSteps(curve: Curve): WalkStep[] {
  const { train, check } = curve, best = bestOf(curve), level = (i: number) => `복잡도 ${i + 1}`;
  const state = (i: number, right: 0 | 2): WalkStep => ({ now: level(i), ask: `학습 오차 ${train[i]}, 검증 오차 ${check[i]}입니다. 이 모델은?`, ...listed(fits[right][0], fits), told: right ? '과적합입니다. 학습 자료는 잘 맞히지만 처음 보는 자료에서 크게 틀립니다.' : '과소적합입니다. 학습 자료조차 잘 맞히지 못합니다.', why: () => right ? '두 오차의 차이가 얼마나 벌어졌는지 보세요.' : '학습 오차부터 큽니다. 배운 것도 못 맞히고 있습니다.' });
  const picks = [best, 0, 5, best < 4 ? best + 1 : best - 1].filter((each, i, list) => list.indexOf(each) === i).sort((a, b) => a - b);
  return [state(0, 0), state(5, 2),
    { now: '모델 고르기', ask: '여섯 모델 가운데 어느 것을 쓸까요?', ...listed(level(best), picks.map(level)), told: `검증 오차가 ${josa(String(check[best]), '으로', '로')} 가장 작은 ${level(best)}입니다.`, why: pick => picks[pick] === 5 ? '학습 오차는 가장 작지만 새 자료에서 많이 틀립니다.' : `검증 오차가 ${josa(String(check[picks[pick]]), '으로', '로')} 더 큽니다.` },
    { now: '마지막 성적', ask: '고른 모델의 성적은 어느 자료로 재야 할까요?', ...listed('시험 자료', [['학습 자료', '배울 때 쓴 것'], ['검증 자료', '고를 때 쓴 것'], ['시험 자료', '아껴 둔 것']]), told: '시험 자료로 잽니다. 배우거나 고르는 데 쓴 자료로 재면 실제보다 좋게 나옵니다.', why: pick => pick ? '모델을 고를 때 이미 이 자료에 맞추었습니다.' : '배운 문제를 그대로 시험에 내는 셈입니다.' },
    { now: '과적합을 줄이려면', ask: '복잡도 6의 모델을 꼭 써야 한다면 무엇이 도움이 될까요?', ...listed('학습 자료를 늘린다', ['학습 자료를 늘린다', '학습 자료를 줄인다', '검증 자료를 학습에 넣고 다시 검증한다', '학습 오차가 0이 될 때까지 더 배운다']), told: '자료가 많아지면 우연한 무늬까지 외우기 어려워집니다. 가중치가 커지지 않게 막는 규제도 도움이 됩니다.', why: pick => pick === 1 ? '자료가 적을수록 외우기 쉬워집니다.' : pick === 2 ? '배운 것으로 다시 재면 좋아 보일 뿐입니다.' : '더 외우게 되어 과적합이 심해집니다.' }];
}
