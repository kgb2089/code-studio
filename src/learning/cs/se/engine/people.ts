import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import type { Sorting } from '../../sorting';
import { listed, numbered, type WalkStep } from '../../walk';

export { firstCases, pickCases, sortSteps, type Case, type Sorting } from '../../sorting';

export const models: Sorting = { names: ['폭포수', '프로토타입', '나선형', '애자일'], ask: '어떤 모형이 알맞을까요?',
  notes: ['요구가 분명할 때 단계를 차례로 마칩니다.', '원하는 것을 알아내려고 시험판을 먼저 만듭니다.', '크고 위험한 일을 위험 분석과 함께 돌며 넓힙니다.', '짧은 주기로 내놓고 자주 바뀌는 요구에 맞춥니다.'],
  cases: [
    { text: '법으로 정해진 계산을 그대로 옮긴다. 바뀔 일이 없다', kind: 0, why: '요구가 분명하고 바뀌지 않으므로 폭포수가 관리하기 쉽습니다.' }, { text: '전에 만든 것과 똑같은 시스템을 다른 지점에 하나 더 만든다', kind: 0, why: '무엇을 만들지 이미 알고 있으므로 단계를 차례로 밟으면 됩니다.' },
    { text: '고객이 원하는 화면을 말로 설명하지 못한다', kind: 1, why: '시험판을 보여 주면 원하는 것을 알아낼 수 있습니다.' }, { text: '새로운 조작 방법이 쓰기 편한지 미리 알고 싶다', kind: 1, why: '써 볼 수 있는 시험판을 만들어 의견을 듣습니다.' },
    { text: '수백 명이 만드는 우주선 제어 프로그램으로, 실패하면 손해가 크다', kind: 2, why: '크고 위험이 많으므로 돌 때마다 위험을 살펴야 합니다.' }, { text: '써 본 적 없는 기술이 많아 돌 때마다 계속할지 정해야 한다', kind: 2, why: '위험을 분석하고 평가한 뒤에 다음 바퀴로 가는 나선형이 알맞습니다.' },
    { text: '두 주마다 손님의 의견을 받아 순서를 바꾸며 기능을 더한다', kind: 3, why: '짧은 주기로 내놓고 바로 고치는 애자일의 모습입니다.' }, { text: '작은 팀이 날마다 모여 막힌 것을 나누고 자주 내놓는다', kind: 3, why: '스크럼처럼 자주 만나고 자주 내놓는 애자일입니다.' }] };
export const repairs: Sorting = { names: ['수정', '적응', '완전', '예방'], ask: '어떤 유지보수일까요?', notes: ['잘못을 바로잡는 일입니다.', '바뀐 환경에 맞추는 일입니다.', '기능이나 성능을 더 좋게 하는 일입니다.', '나중에 고치기 쉽게 미리 손보는 일입니다.'],
  cases: [
    { text: '윤년의 날수를 잘못 세던 것을 고쳤다', kind: 0, why: '나온 결과가 틀렸으므로 수정 유지보수입니다.' }, { text: '빈칸을 넣으면 꺼지던 것을 막았다', kind: 0, why: '숨어 있던 잘못을 바로잡았습니다.' },
    { text: '새 운영체제에서도 열리게 했다', kind: 1, why: '프로그램은 그대로인데 환경이 바뀌었습니다.' }, { text: '바뀐 세금 제도에 맞추어 계산을 고쳤다', kind: 1, why: '바깥의 규칙이 바뀐 것에 맞추었습니다.' },
    { text: '검색 결과를 더 빨리 보이게 했다', kind: 2, why: '잘못은 아니지만 성능을 좋게 했습니다.' }, { text: '어두운 화면을 고를 수 있게 했다', kind: 2, why: '쓰는 사람이 바라던 기능을 더했습니다.' },
    { text: '겹쳐 있던 코드를 한 함수로 모았다', kind: 3, why: '지금 하는 일은 그대로이고 나중에 고치기 쉬워졌습니다.' }, { text: '설명이 없던 모듈에 문서를 채웠다', kind: 3, why: '앞으로의 유지보수를 쉽게 하려는 일입니다.' }] };
export const needs: Sorting = { names: ['기능적', '비기능적'], ask: '어떤 요구일까요?', notes: ['시스템이 해야 하는 일입니다.', '일을 얼마나 잘, 어떤 조건에서 해야 하는지입니다.'],
  cases: [
    { text: '회원은 예약을 취소할 수 있다', kind: 0, why: '취소는 시스템이 해 주는 일입니다.' }, { text: '반납이 늦으면 연체료를 계산한다', kind: 0, why: '계산은 시스템이 하는 일입니다.' }, { text: '관리자는 새 책을 등록한다', kind: 0, why: '등록하는 기능입니다.' },
    { text: '1초에 요청 200개를 처리한다', kind: 1, why: '견디는 양은 성능에 관한 요구입니다.' }, { text: '한 달에 멈추는 시간이 10분을 넘지 않는다', kind: 1, why: '멈추지 않고 도는 정도는 신뢰성에 관한 요구입니다.' }, { text: '개인정보는 암호로 바꾸어 저장한다', kind: 1, why: '안전에 관한 요구입니다.' }, { text: '처음 쓰는 사람도 1분 안에 예약을 마친다', kind: 1, why: '쓰기 쉬움에 관한 요구입니다.' }] };
export const links: Sorting = { names: ['포함', '확장', '일반화'], ask: '어떤 관계일까요?', notes: ['언제나 함께 하는 일입니다.', '조건이 맞을 때만 더하는 일입니다.', '한쪽이 다른 쪽의 한 종류입니다.'],
  cases: [
    { text: '주문할 때마다 재고를 확인한다', kind: 0, why: '빠짐없이 하는 일이므로 포함입니다. 주문하기 → 재고 확인으로 화살표를 그립니다.' }, { text: '출금과 이체는 모두 비밀번호를 확인한다', kind: 0, why: '여러 일이 언제나 함께 쓰는 부분을 떼어 낸 포함입니다.' },
    { text: '주문하다가 쿠폰이 있으면 할인을 받는다', kind: 1, why: '쿠폰이 있을 때만 더해지므로 확장입니다. 할인받기 → 주문하기로 그립니다.' }, { text: '영수증은 달라고 한 사람에게만 준다', kind: 1, why: '고를 수 있는 일이므로 확장입니다.' },
    { text: '카드 결제는 결제의 한 종류이다', kind: 2, why: '한 종류라고 말할 수 있으면 일반화입니다.' }, { text: '단골손님은 손님이 하는 일을 모두 할 수 있다', kind: 2, why: '액터 사이에도 일반화가 있습니다.' }] };
export const bonds: Sorting = { names: ['자료', '스탬프', '제어', '공통'], ask: '어떤 결합도일까요?', notes: ['필요한 값만 주고받습니다.', '구조체나 배열을 통째로 주고받습니다.', '무엇을 할지 고르는 깃발을 넘깁니다.', '전역 변수를 함께 씁니다.'],
  cases: [
    { text: 'area(3, 5)로 가로와 세로를 넘겨 넓이를 받는다', kind: 0, why: '계산에 꼭 필요한 값만 넘겼습니다.' }, { text: 'tax(price)로 값을 넘기고 세금을 돌려받는다', kind: 0, why: '매개변수와 반환값만으로 이어졌습니다.' },
    { text: 'print_name(student)에 구조체를 넘기지만 이름만 쓴다', kind: 1, why: '쓰지 않는 값까지 통째로 넘겼습니다.' }, { text: 'send(order)에 주문 전체를 넘기고 주소만 읽는다', kind: 1, why: '구조체의 모양이 바뀌면 함께 살펴야 합니다.' },
    { text: 'draw(shape, 2)에서 2는 색칠하라는 뜻이다', kind: 2, why: '두 번째 값이 안에서 무엇을 할지 고릅니다.' }, { text: 'save(data, true)에서 true이면 덮어쓴다', kind: 2, why: '참과 거짓으로 상대의 일을 조종합니다.' },
    { text: '두 함수가 전역 변수 count를 함께 늘린다', kind: 3, why: '누가 바꾸었는지 찾기 어려운 공통 결합입니다.' }, { text: '여러 모듈이 전역 배열 table을 읽고 쓴다', kind: 3, why: '전역 자료를 함께 쓰면 공통 결합입니다.' }] };
export const glues: Sorting = { names: ['기능적', '순차적', '시간적', '논리적', '우연적'], ask: '어떤 응집도일까요?', notes: ['하나의 일만 합니다.', '앞의 출력이 뒤의 입력이 됩니다.', '같은 때에 하는 일을 모았습니다.', '비슷한 종류를 모아 골라 씁니다.', '아무 관계가 없습니다.'],
  cases: [
    { text: '세 변의 길이로 삼각형의 넓이만 구한다', kind: 0, why: '하나의 일을 하므로 가장 높은 기능적 응집도입니다.' }, { text: '배열에서 가장 큰 값만 찾는다', kind: 0, why: '한 가지 일만 합니다.' },
    { text: '파일을 읽어 줄로 나누고, 나눈 줄을 정렬한다', kind: 1, why: '앞에서 만든 줄을 뒤에서 받아 씁니다.' }, { text: '사진을 줄이고, 줄인 사진을 압축한다', kind: 1, why: '앞의 결과가 뒤의 입력입니다.' },
    { text: '프로그램을 끌 때 할 일을 모두 모았다', kind: 2, why: '같은 때에 한다는 까닭으로 모였습니다.' }, { text: '자정마다 하는 일을 한데 모았다', kind: 2, why: '때가 같을 뿐 하는 일은 다릅니다.' },
    { text: '키보드, 파일, 네트워크 입력을 번호로 골라 읽는다', kind: 3, why: '입력이라는 비슷한 종류를 모아 골라 씁니다.' }, { text: '종류를 받아 여러 가지 오류 알림 가운데 하나를 띄운다', kind: 3, why: '비슷한 일을 모아 두고 하나를 고릅니다.' },
    { text: '비밀번호를 바꾸고 그림을 돌리고 시계를 맞춘다', kind: 4, why: '서로 관계없는 일이 모였습니다.' }, { text: '코드가 길어서 아무 데서나 열 줄을 떼어 냈다', kind: 4, why: '뜻 없이 떼어 낸 우연적 응집도입니다.' }] };
export const ties: Sorting = { names: ['일반화', '집합', '합성', '의존'], ask: '어떤 관계일까요?', notes: ['한쪽이 다른 쪽의 한 종류입니다.', '모여 있지만 전체가 없어져도 남습니다.', '전체가 없어지면 함께 없어집니다.', '잠깐 쓰고 맙니다.'],
  cases: [
    { text: '고양이는 동물이다', kind: 0, why: '한 종류이므로 일반화입니다. 빈 세모를 동물 쪽에 그립니다.' }, { text: '저축 계좌는 계좌이다', kind: 0, why: '한 종류라고 말할 수 있습니다.' },
    { text: '팀이 해체되어도 선수는 남는다', kind: 1, why: '부분이 따로 있을 수 있으므로 집합입니다. 빈 마름모를 팀 쪽에 그립니다.' }, { text: '재생 목록을 지워도 노래는 남는다', kind: 1, why: '노래는 목록과 따로 있습니다.' },
    { text: '주문을 지우면 주문의 줄도 모두 지워진다', kind: 2, why: '함께 없어지므로 합성입니다. 채운 마름모를 주문 쪽에 그립니다.' }, { text: '문서를 없애면 그 안의 문단도 없어진다', kind: 2, why: '문단은 문서를 떠나 따로 있지 않습니다.' },
    { text: '달력은 찍을 때만 프린터를 받아 쓴다', kind: 3, why: '매개변수로 받아 잠깐 쓰는 의존입니다. 점선 화살표로 그립니다.' }, { text: '계산기는 식을 셈할 때만 해석기를 빌려 쓴다', kind: 3, why: '오래 가지고 있지 않습니다.' }] };
export const sortings = { models, repairs, needs, links, bonds, glues, ties };

/** 비용 어림. 줄 수는 6으로, 기간은 사람 수로 나누어떨어지게 고른다. */
export interface Guess { low: number; mid: number; high: number; speed: number; people: number; pay: number }
export function costOf({ low, mid, high, speed, people, pay }: Guess) { const lines = (low + 4 * mid + high) / 6, effort = lines / speed; return { lines, effort, months: effort / people, money: effort * pay }; }
export const firstGuess: Guess = { low: 6000, mid: 9000, high: 12000, speed: 600, people: 5, pay: 400 };
export function randomGuess(random: Random): Guess {
  for (;;) { const speed = between(random, 4, 8) * 100, people = between(random, 2, 6), months = between(random, 2, 6), lines = speed * people * months, off = between(random, 1, 5) * 300, more = between(random, 0, 2) * 600; const it = { low: lines - off, mid: lines - more / 4, high: lines + off + more, speed, people, pay: between(random, 3, 6) * 100 }; if (it.low > 0 && it.mid > it.low && it.high > it.mid && Number.isInteger(it.mid) && costOf(it).lines === lines) return it; }
}
const comma = (value: number) => value.toLocaleString('en');
function money(right: number, others: number[], unit: string): Pick<WalkStep, 'options' | 'right'> { const { options, right: at } = numbered(right, others); return { options: options.map(({ label }) => ({ label: comma(Number(label)) + unit })), right: at }; }
export function costSteps(it: Guess): WalkStep[] {
  const { low, mid, high, speed, people, pay } = it, { lines, effort, months, money: cost } = costOf(it), plain = Math.round((low + mid + high) / 3);
  return [
    { now: '줄 수', ask: '예상 줄 수는?', ...money(lines, [plain === lines ? lines + 100 : plain, mid === lines ? lines - 200 : mid, high], '줄'), told: `(${comma(low)} + 4 × ${comma(mid)} + ${comma(high)}) ÷ 6 = ${comma(lines)}줄입니다.`, why: () => '보통일 때를 네 번 넣어 모두 여섯으로 나누세요.' },
    { now: '노력', ask: `한 사람이 한 달에 ${speed}줄을 짭니다. 노력은 몇 인월일까요?`, ...numbered(effort, [months, effort + people, effort - 1, effort * 2], '인월'), told: `${comma(lines)} ÷ ${speed} = ${effort}인월입니다.`, why: () => '아직 사람 수로 나누지 않습니다. 줄 수를 한 달에 짜는 줄 수로 나누세요.' },
    { now: '기간', ask: `${people}명이 하면 몇 달이 걸릴까요?`, ...numbered(months, [effort, months + 1, months + 2, months - 1], '달'), told: `${effort} ÷ ${people} = ${months}달입니다.`, why: () => '노력을 사람 수로 나누면 기간입니다.' },
    { now: '비용', ask: `한 사람의 한 달 비용은 ${pay}만 원입니다. 모두 얼마일까요?`, ...money(cost, [months * pay, people * pay, cost + pay], '만 원'), told: `${effort} × ${pay} = ${comma(cost)}만 원입니다.`, why: () => '사람이 몇이든 노력 전체에 한 달 비용을 곱해야 합니다.' },
    { now: '사람이 늘면', ask: `${people}명이 모두 서로 의논할 때 의사소통 경로는?`, ...numbered(people * (people - 1) / 2, [people, people * (people - 1), people * people, people * (people - 1) / 2 + 1], '개'), told: `${people} × ${people - 1} ÷ 2 = ${people * (people - 1) / 2}개입니다.`, why: () => '한 사람마다 나머지와 이어지는데, 두 사람 사이의 길은 하나로 셉니다.' },
  ];
}
/** 위험. 확률은 백분율, 손실은 만 원이다. */
export interface Risk { name: string; odds: number; loss: number }
export const exposure = ({ odds, loss }: Risk) => odds * loss / 100;
export interface Risks { list: readonly Risk[]; /** 가장 큰 위험의 확률을 이만큼으로 줄이는 데 드는 돈 */ to: number; cost: number }
export const firstRisks: Risks = { list: [{ name: '일정 지연', odds: 50, loss: 400 }, { name: '자료 유출', odds: 10, loss: 3000 }, { name: '담당자 퇴사', odds: 30, loss: 500 }], to: 5, cost: 80 };
export const worst = ({ list }: Risks) => [...list].sort((a, b) => exposure(b) - exposure(a))[0];
export function randomRisks(random: Random): Risks {
  for (;;) { const names = shuffled(['일정 지연', '자료 유출', '담당자 퇴사', '새 기술 실패', '요구 변경'], random).slice(0, 3), list = names.map(name => ({ name, odds: between(random, 1, 7) * 10, loss: between(random, 2, 30) * 100 })), sizes = list.map(exposure), top = [...list].sort((a, b) => exposure(b) - exposure(a))[0], cost = between(random, 4, 20) * 10, saved = exposure(top) / 2;
    if (new Set(sizes).size === 3 && new Set(list.map(each => each.odds)).size === 3 && new Set(list.map(each => each.loss)).size === 3 && Math.abs(saved - cost) > 20) return { list, to: top.odds / 2, cost }; }
}
export function riskSteps(it: Risks): WalkStep[] {
  const top = worst(it), after = exposure({ ...top, odds: it.to }), saved = exposure(top) - after, good = saved > it.cost;
  return [...it.list.map((risk): WalkStep => ({ now: risk.name, ask: `확률 ${risk.odds}%, 손실 ${comma(risk.loss)}만 원입니다. 위험 노출도는?`, ...money(exposure(risk), [risk.loss, exposure(risk) * 10, risk.loss - exposure(risk), exposure(risk) / 10], '만 원'), told: `${risk.odds / 100} × ${comma(risk.loss)} = ${comma(exposure(risk))}만 원입니다.`, why: () => '확률을 소수로 바꾸어 손실에 곱하세요.' })),
    { now: '세 위험을 견주어', ask: '가장 먼저 막아야 할 것은?', ...listed(top.name, it.list.map(risk => risk.name)), told: `위험 노출도가 ${comma(exposure(top))}만 원으로 가장 큽니다.`, why: () => '확률이나 손실 하나가 아니라 곱한 값으로 견주세요.' },
    { now: `${josa(top.name, '을', '를')} 막는다면`, ask: `${it.cost}만 원을 들이면 확률이 ${it.to}%로 줄어듭니다. 할 만할까요?`, ...listed(good ? '할 만하다' : '할 만하지 않다', ['할 만하다', '할 만하지 않다']), told: `노출도가 ${comma(saved)}만 원 줄어드는데 ${it.cost}만 원이 듭니다.`, why: () => `노출도가 ${comma(exposure(top))}만 원에서 ${comma(after)}만 원으로 줄어듭니다. 줄어든 만큼과 드는 돈을 견주세요.` }];
}

/** 부름 관계. calls[i]는 i가 부르는 모듈이다. */
export interface Chart { calls: readonly (readonly number[])[] }
export const letters = 'ABCDEFG';
export const fanOut = ({ calls }: Chart, at: number) => calls[at].length;
export const fanIn = ({ calls }: Chart, at: number) => calls.filter(list => list.includes(at)).length;
export const firstChart: Chart = { calls: [[1, 2, 3], [4], [4, 5], [5, 6], [], [], []] };
export function randomChart(random: Random): Chart {
  for (;;) { const calls = [[1, 2, 3], ...[1, 2, 3].map(() => shuffled([4, 5, 6], random).slice(0, between(random, 1, 3)).sort()), [], [], []]; if ([4, 5, 6].every(at => fanIn({ calls }, at)) && [4, 5, 6].some(at => fanIn({ calls }, at) > 1)) return { calls }; }
}
export function fanSteps(chart: Chart): WalkStep[] {
  const low = [4, 5, 6].sort((a, b) => fanIn(chart, b) - fanIn(chart, a)), middle = [1, 2, 3].sort((a, b) => fanOut(chart, b) - fanOut(chart, a)), step = (at: number, kind: 'in' | 'out'): WalkStep => { const count = kind === 'in' ? fanIn(chart, at) : fanOut(chart, at), other = kind === 'in' ? fanOut(chart, at) : fanIn(chart, at);
    return { now: `모듈 ${letters[at]}`, ask: `${letters[at]}의 ${kind === 'in' ? '팬인' : '팬아웃'}은?`, ...numbered(count, [other, count + 1, count - 1, count + 2], ''), told: kind === 'in' ? `${josa(letters[at], '을', '를')} 부르는 모듈이 ${count}개입니다.` : count ? `${josa(letters[at], '이', '가')} 부르는 모듈이 ${count}개입니다.` : '아무것도 부르지 않습니다.', why: () => kind === 'in' ? '팬인은 위에서 이 모듈로 들어오는 선의 수입니다.' : '팬아웃은 이 모듈에서 아래로 나가는 선의 수입니다.' }; };
  return [step(0, 'out'), step(middle[0], 'out'), step(middle[0], 'in'), step(low[0], 'in'), step(low[0], 'out'), step(low[2], 'in')];
}

/** 상태 기계 */
export interface Machine { title: string; states: readonly string[]; events: readonly string[]; moves: readonly (readonly [from: number, event: number, to: number])[] }
export const machines: readonly Machine[] = [
  { title: '문', states: ['열림', '닫힘', '잠김'], events: ['닫기', '열기', '잠그기', '풀기'], moves: [[0, 0, 1], [1, 1, 0], [1, 2, 2], [2, 3, 1]] },
  { title: '음악 재생기', states: ['멈춤', '재생', '일시정지'], events: ['재생', '쉬기', '정지'], moves: [[0, 0, 1], [1, 1, 2], [2, 0, 1], [1, 2, 0], [2, 2, 0]] },
  { title: '주문', states: ['접수', '배송 중', '완료', '취소됨'], events: ['보내기', '도착', '취소'], moves: [[0, 0, 1], [1, 1, 2], [0, 2, 3]] },
];
export const nextState = ({ moves }: Machine, state: number, event: number) => moves.find(([from, cause]) => from === state && cause === event)?.[2] ?? state;
export interface Story { machine: number; events: readonly number[] }
export const firstStory: Story = { machine: 0, events: [2, 0, 2, 1, 3, 1] };
export function runStory({ machine, events }: Story) { let state = 0; return events.map(event => { const from = state; state = nextState(machines[machine], state, event); return { event, from, to: state }; }); }
export function randomStory(random: Random): Story {
  for (;;) { const machine = between(random, 0, machines.length - 1), story = { machine, events: Array.from({ length: 6 }, () => between(random, 0, machines[machine].events.length - 1)) }, run = runStory(story); if (run.some(each => each.from === each.to) && run.filter(each => each.from !== each.to).length >= 2) return story; }
}
export function storySteps(story: Story): WalkStep[] {
  const { states, events } = machines[story.machine];
  return runStory(story).map(({ event, from, to }): WalkStep => ({ now: `지금 · ${states[from]}`, ask: `‘${events[event]}’ 사건이 일어나면 어떤 상태가 될까요?`, ...listed(states[to], states), told: from === to ? `${states[from]}에서는 ‘${events[event]}’의 화살표가 없어 그대로입니다.` : `${states[from]}에서 ${josa(states[to], '으로', '로')} 옮겨 갑니다.`, why: () => `${states[from]}에서 나가는 화살표 가운데 ‘${events[event]}’라고 적힌 것이 있는지 보세요. 없으면 그대로 있습니다.` }));
}
