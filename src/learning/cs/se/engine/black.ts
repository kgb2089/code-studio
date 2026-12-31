import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 정수 하나를 받는 기능. low부터 high까지만 받고 pass부터는 다르게 처리한다. */
export interface Limits { low: number; pass: number; high: number }
/** 값이 드는 동치류. 0과 3은 받지 않는 쪽이다. */
export const zoneOf = ({ low, pass, high }: Limits, value: number) => value < low ? 0 : value < pass ? 1 : value <= high ? 2 : 3;
export const zoneNames = ['너무 작음', '보통', '우대', '너무 큼'] as const;
/** 경계의 양쪽 값 */
export const edgesAt = ({ low, pass, high }: Limits) => [low - 1, low, pass - 1, pass, high, high + 1];
/** 부등호 하나를 잘못 적은 코드. pass에서 >를 쓰면 pass가 보통으로 간다. */
export const wrongZone = (limits: Limits, value: number) => value === limits.pass ? 1 : zoneOf(limits, value);
export const firstLimits: Limits = { low: 1, pass: 20, high: 50 };
export function randomLimits(random: Random): Limits { const low = between(random, 1, 9), pass = low + between(random, 8, 25); return { low, pass, high: pass + between(random, 10, 40) }; }
export function edgeSteps(limits: Limits): WalkStep[] {
  const { low, pass, high } = limits, middle = Math.floor((low + pass) / 2), top = Math.floor((pass + high) / 2);
  return [
    { now: '명세를 읽고', ask: '받지 않는 값까지 넣으면 동치류는 모두 몇 개일까요?', ...numbered(4, [2, 3, 5], '개'), told: `너무 작은 값, 보통, 우대, 너무 큰 값의 4개입니다.`, why: () => '받는 값은 두 종류로 나뉩니다. 받지 않는 값도 작은 쪽과 큰 쪽을 따로 셉니다.' },
    { now: '동치 분할', ask: '같은 동치류에 드는 두 값은?', ...listed(`${middle}, ${middle + 1}`, [`${low - 1}, ${low}`, `${middle}, ${middle + 1}`, `${pass - 1}, ${pass}`, `${high}, ${high + 1}`]), told: `둘 다 보통이므로 하나만 시험해도 같다고 봅니다.`, why: () => '두 값 사이에 경계가 있어 서로 다르게 처리됩니다.' },
    { now: '아래쪽 끝', ask: '받지 않아야 하는 값 가운데 경계에 가장 가까운 것은?', ...numbered(low - 1, [low, low + 1, 0], ''), told: `${josa(String(low), '이', '가')} 받는 값의 시작이므로 ${low - 1}입니다.`, why: () => `${josa(String(low), '은', '는')} 받는 값에 들어갑니다. 바로 밖을 고르세요.` },
    { now: '가운데 경계', ask: '보통과 우대를 가르는 경계의 양쪽 값은?', ...listed(`${pass - 1}, ${pass}`, [`${pass - 1}, ${pass}`, `${pass}, ${pass + 1}`, `${middle}, ${top}`]), told: `${pass - 1}까지 보통, ${pass}부터 우대입니다.`, why: () => '한쪽 끝과 다른 쪽 시작을 하나씩 골라야 합니다.' },
    { now: '위쪽 끝', ask: '받지 않아야 하는 값 가운데 경계에 가장 가까운 것은?', ...numbered(high + 1, [high - 1, high, high + 10], ''), told: `${high}까지 받으므로 ${high + 1}입니다.`, why: () => `${josa(String(high), '은', '는')} 아직 받는 값입니다.` },
    { now: `코드에 x > ${josa(String(pass), '이라고', '라고')} 적었다면`, ask: '이 잘못을 찾아내는 입력은?', ...numbered(pass, [middle, pass + 1, top], ''), told: `${josa(String(pass), '은', '는')} 우대여야 하는데 보통이 됩니다. 다른 값에서는 결과가 같습니다.`, why: pick => `${numbered(pass, [middle, pass + 1, top], '').options[pick].label}에서는 >와 >=의 결과가 같습니다.` },
  ];
}

/** 모듈의 부름 관계. kids[i]는 i가 부르는 모듈이다. */
export interface Modules { kids: readonly (readonly number[])[] }
export const moduleName = (i: number) => 'MABCDEFG'[i];
export type Way = 'top' | 'bottom';
/** 이어 붙이는 차례. 하향식은 층마다 왼쪽부터, 상향식은 아래에 있는 것부터 붙인다. */
export function joinOrder({ kids }: Modules, way: Way): number[] {
  if (way === 'top') { const order = [0]; for (const at of order) order.push(...kids[at]); return order; }
  const walk = (at: number): number[] => [...kids[at].flatMap(walk), at]; return walk(0);
}
/** 지금 필요한 가짜 모듈. 하향식은 아직 없는 아래 모듈의 수만큼 스텁이, 상향식은 아직 부르는 쪽이 없는 덩어리마다 드라이버가 든다. */
export const fakes = ({ kids }: Modules, joined: readonly number[], way: Way) => way === 'top'
  ? joined.flatMap(at => kids[at]).filter(kid => !joined.includes(kid)).length
  : joined.filter(at => at && !joined.some(each => kids[each].includes(at))).length;
export const firstModules: Modules = { kids: [[1, 2], [3, 4], [5], [], [], []] };
const shapes: readonly Modules[] = [firstModules, { kids: [[1, 2, 3], [4], [], [5], [], []] }, { kids: [[1, 2], [3], [4, 5], [], [], []] }, { kids: [[1, 2, 3], [], [4, 5], [], [], []] }, { kids: [[1, 2], [], [3, 4], [], [5], []] }];
export const randomModules = (random: Random) => shuffled(shapes, random)[0];
export const wayNames: Record<Way, string> = { top: '하향식', bottom: '상향식' };
export function joinSteps(modules: Modules, way: Way): WalkStep[] {
  const order = joinOrder(modules, way), fake = way === 'top' ? '스텁' : '드라이버';
  return order.map((at, i): WalkStep => { const joined = order.slice(0, i + 1), count = fakes(modules, joined, way), name = moduleName(at), kids = modules.kids[at];
    return { now: `${josa(name, '을', '를')} 붙인 뒤`, ask: `지금 필요한 ${josa(fake, '은', '는')} 몇 개일까요?`, ...numbered(count, [kids.length, count + 1, count - 1, count + 2], '개'),
      told: count ? way === 'top' ? `${joined.flatMap(each => modules.kids[each]).filter(kid => !joined.includes(kid)).map(moduleName).join(', ')}의 자리에 스텁을 둡니다.` : `${joined.filter(each => each && !joined.some(up => modules.kids[up].includes(each))).map(moduleName).join(', ')}를 불러 줄 드라이버가 듭니다.` : '진짜 모듈이 모두 이어져 가짜가 필요 없습니다.',
      why: () => way === 'top' ? '붙인 모듈이 부르는데 아직 붙이지 않은 모듈을 세세요.' : '붙인 모듈 가운데, 그것을 부르는 모듈이 아직 없는 것을 세세요.' }; });
}
