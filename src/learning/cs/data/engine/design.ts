import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 대응수. 왼쪽 하나에 오른쪽이 몇인지, 오른쪽 하나에 왼쪽이 몇인지로 정한다. */
export type Ratio = '1:1' | '1:N' | 'N:1' | 'N:M';
export interface Bond { left: string; right: string; name: string; lines: [string, string]; ratio: Ratio }
export const bonds: readonly Bond[] = [
  { left: '부서', right: '직원', name: '소속', lines: ['한 부서에는 여러 직원이 있다.', '한 직원은 한 부서에만 속한다.'], ratio: '1:N' },
  { left: '직원', right: '프로젝트', name: '참여', lines: ['한 직원은 여러 프로젝트에 참여한다.', '한 프로젝트에는 여러 직원이 참여한다.'], ratio: 'N:M' },
  { left: '나라', right: '수도', name: '지정', lines: ['한 나라의 수도는 하나이다.', '한 수도는 한 나라의 것이다.'], ratio: '1:1' },
  { left: '댓글', right: '회원', name: '작성', lines: ['한 댓글은 한 회원이 쓴다.', '한 회원은 여러 댓글을 쓴다.'], ratio: 'N:1' },
  { left: '배우', right: '영화', name: '출연', lines: ['한 배우는 여러 영화에 나온다.', '한 영화에는 여러 배우가 나온다.'], ratio: 'N:M' },
  { left: '분류', right: '상품', name: '포함', lines: ['한 분류에는 여러 상품이 있다.', '한 상품은 한 분류에만 든다.'], ratio: '1:N' },
  { left: '주문', right: '고객', name: '신청', lines: ['한 주문은 한 고객이 한다.', '한 고객은 여러 번 주문한다.'], ratio: 'N:1' },
  { left: '회원', right: '사물함', name: '배정', lines: ['한 회원은 사물함을 하나만 받는다.', '한 사물함은 한 회원만 쓴다.'], ratio: '1:1' },
  { left: '재료', right: '요리', name: '사용', lines: ['한 재료는 여러 요리에 들어간다.', '한 요리에는 여러 재료가 들어간다.'], ratio: 'N:M' },
  { left: '팀', right: '선수', name: '등록', lines: ['한 팀에는 여러 선수가 있다.', '한 선수는 한 팀에만 있다.'], ratio: '1:N' },
];
export const firstBonds: readonly Bond[] = bonds.slice(0, 4);
export const randomBonds = (random: Random): Bond[] => { const pick = (ratios: Ratio[]) => shuffled(bonds.filter(bond => ratios.includes(bond.ratio)), random)[0]; return shuffled([pick(['1:N']), pick(['N:1']), pick(['N:M']), pick(['1:1'])], random); };
/** 외래키나 새 표가 들어갈 곳 */
export const home = ({ left, right, ratio }: Bond) => ratio === '1:N' ? `${right} 표` : ratio === 'N:1' ? `${left} 표` : ratio === 'N:M' ? '새 표' : '어느 쪽이든';
export function bondSteps(list: readonly Bond[]): WalkStep[] {
  return list.flatMap((bond): WalkStep[] => { const { left, right, ratio, name } = bond, [a, b] = ratio.split(':'), many = ratio === '1:N' ? right : left; return [
    { now: `${josa(left, '과', '와')} ${right}`, ask: `${left} : ${josa(right, '은', '는')} 몇 대 몇인가요?`, ...listed(ratio, ['1:1', '1:N', 'N:1', 'N:M']), told: `적은 차례대로 ${left} 쪽이 ${a}, ${right} 쪽이 ${b}입니다.`, why: pick => pick === 1 && ratio === 'N:1' || pick === 2 && ratio === '1:N' ? '방향이 바뀌었습니다. 여럿인 쪽에 N을 적습니다.' : `문장을 하나씩 보세요. ${bond.lines[0]} 그러면 ${right} 쪽은 ${b === '1' ? '1' : '여럿'}입니다.` },
    { now: `관계 ${name}`, ask: '표로 바꿀 때 이 관계는 어디에 적나요?', ...listed(home(bond), [`${left} 표`, `${right} 표`, '새 표', '어느 쪽이든']), told: ratio === 'N:M' ? '한쪽에 적으면 한 칸에 값이 여럿 들어갑니다. 양쪽의 키를 모은 새 표를 만듭니다.' : ratio === '1:1' ? '둘 가운데 한쪽에 상대의 키를 적으면 됩니다. 꼭 짝이 있는 쪽에 적으면 빈칸이 없습니다.' : `${josa(many, '이', '가')} 여럿인 쪽입니다. 저마다 상대가 하나뿐이라 외래키 한 칸이면 됩니다.`, why: () => ratio === 'N:M' ? '어느 표에 적어도 한 칸에 값이 여럿 들어가게 됩니다.' : ratio === '1:1' ? '양쪽 모두 상대가 하나뿐입니다. 한쪽으로만 정해질까요?' : `한 칸에 값이 하나만 들어가는 쪽을 고르세요. ${many} 하나에 상대는 몇인가요?` }]; });
}

/** ER 모델 하나. one 1:N many, many N:M other이고 약한 개체는 owner에 딸려 있다. */
export interface Thing { name: string; key: string; rest: string[] }
export interface Model { one: Thing; many: Thing; other: Thing; belongs: string; joins: { name: string; extra: string }; weak: { name: string; part: string; rest: string[]; rel: string }; owner: 'many' | 'other'; multi?: string }
export const models: readonly Model[] = [
  { one: { name: '부서', key: '부서번호', rest: ['부서이름', '위치'] }, many: { name: '직원', key: '사번', rest: ['이름', '입사일'] }, other: { name: '프로젝트', key: '과제번호', rest: ['과제이름'] }, belongs: '소속', joins: { name: '참여', extra: '참여시간' }, weak: { name: '부양가족', part: '가족이름', rest: ['생일'], rel: '부양' }, owner: 'many', multi: '자격증' },
  { one: { name: '진료과', key: '과번호', rest: ['과이름'] }, many: { name: '의사', key: '면허번호', rest: ['이름', '직급', '경력'] }, other: { name: '환자', key: '환자번호', rest: ['이름', '생일'] }, belongs: '근무', joins: { name: '진료', extra: '진료일' }, weak: { name: '검사', part: '검사순번', rest: ['검사이름', '결과'], rel: '검사받음' }, owner: 'other' },
  { one: { name: '기획사', key: '회사번호', rest: ['회사이름', '주소'] }, many: { name: '가수', key: '가수번호', rest: ['예명'] }, other: { name: '공연', key: '공연번호', rest: ['장소', '날짜'] }, belongs: '계약', joins: { name: '출연', extra: '순서' }, weak: { name: '좌석', part: '좌석번호', rest: ['등급'], rel: '배치' }, owner: 'other', multi: '장르' },
  { one: { name: '지역', key: '지역번호', rest: ['지역이름'] }, many: { name: '호텔', key: '호텔번호', rest: ['호텔이름', '주소', '별점'] }, other: { name: '시설', key: '시설번호', rest: ['시설이름'] }, belongs: '위치', joins: { name: '제공', extra: '요금' }, weak: { name: '객실', part: '객실호수', rest: ['침대수'], rel: '보유' }, owner: 'many' },
  { one: { name: '교사', key: '교사번호', rest: ['이름', '교무실'] }, many: { name: '수업', key: '수업번호', rest: ['수업이름', '교실'] }, other: { name: '학생', key: '학번', rest: ['이름'] }, belongs: '담당', joins: { name: '수강', extra: '성적' }, weak: { name: '과제', part: '과제순번', rest: ['제목', '마감일'], rel: '출제' }, owner: 'many', multi: '참고도서' },
];
export interface Sheet { name: string; key: string[]; outer: string[]; columns: string[]; from: '개체' | '약한 개체' | 'N:M 관계' | '다중값' }
/** 표로 바꾼다. 열의 이름은 원래 이름을 그대로 쓴다. */
export function convert(model: Model): Sheet[] {
  const { one, many, other, joins, weak, multi } = model, owner = model[model.owner], plain = (thing: Thing, outer: string[] = []): Sheet => ({ name: thing.name, key: [thing.key], outer, columns: [thing.key, ...thing.rest, ...outer], from: '개체' });
  return [plain(one), plain(many, [one.key]), plain(other), { name: joins.name, key: [many.key, other.key], outer: [many.key, other.key], columns: [many.key, other.key, joins.extra], from: 'N:M 관계' }, { name: weak.name, key: [owner.key, weak.part], outer: [owner.key], columns: [owner.key, weak.part, ...weak.rest], from: '약한 개체' }, ...(multi ? [{ name: `${many.name}_${multi}`, key: [many.key, multi], outer: [many.key], columns: [many.key, multi], from: '다중값' as const }] : [])];
}
export const firstModel = models[0], randomModel = (random: Random): Model => models[between(random, 0, models.length - 1)];
export function modelSteps(model: Model): WalkStep[] {
  const { one, many, other, belongs, joins, weak, multi } = model, owner = model[model.owner], sheets = convert(model), degree = sheets[1].columns.length, pair = (a: string, b: string) => `(${a}, ${b})`;
  return [{ now: `1:N 관계 · ${belongs}`, ask: '외래키는 어느 표에 넣나요?', ...listed(many.name, [one.name, many.name, belongs]), told: `여럿인 ${many.name} 표에 ${josa(one.key, '을', '를')} 넣습니다.`, why: pick => pick === 0 ? `${one.name} 하나에 ${josa(many.name, '이', '가')} 여럿이라 한 칸에 다 적을 수 없습니다.` : '1:N은 새 표를 만들지 않아도 됩니다. 표의 수를 줄이세요.' },
    { now: `N:M 관계 · ${joins.name}`, ask: `새로 만든 ${joins.name} 표의 기본키는?`, ...listed(pair(many.key, other.key), [many.key, other.key, joins.extra, pair(many.key, other.key)]), told: '양쪽의 기본키를 가져와 묶습니다. 저마다 외래키이기도 합니다.', why: () => '하나만으로는 같은 값이 여러 줄에 나옵니다. 짝을 알아야 한 줄이 정해집니다.' },
    { now: `관계의 속성 · ${joins.extra}`, ask: '어느 표의 열이 되나요?', ...listed(joins.name, [many.name, other.name, joins.name]), told: `${josa(many.name, '과', '와')} ${other.name}의 짝마다 하나씩 있는 값이므로 ${joins.name} 표에 둡니다.`, why: () => '짝마다 값이 다릅니다. 한쪽 표에 두면 어느 짝의 것인지 알 수 없습니다.' },
    { now: `약한 개체 · ${weak.name}`, ask: '기본키는?', ...listed(pair(owner.key, weak.part), [weak.part, owner.key, pair(owner.key, weak.part), pair(owner.key, weak.rest[0])]), told: `주인인 ${owner.name}의 기본키와 부분키를 묶습니다.`, why: pick => pick === 0 ? `부분키는 ${owner.name}마다 겹칠 수 있어 혼자서는 가려내지 못합니다.` : pick === 1 ? `${owner.name} 하나에 여러 줄이 있을 수 있습니다.` : '부분키는 그림에서 점선으로 밑줄을 그은 속성입니다.' },
    ...(multi ? [{ now: `다중값 속성 · ${multi}`, ask: `${many.name} 하나에 여럿입니다. 어떻게 하나요?`, ...listed('새 표로 뗀다', [['한 칸에 모두 적는다', '쉼표로'], ['열을 여러 개 만든다', '1, 2, 3'], ['새 표로 뗀다', `${many.name}의 키와 함께`]]), told: `${pair(many.key, multi)}를 기본키로 하는 표를 만듭니다.`, why: pick => pick ? '몇 개까지 있을지 모르고 빈칸이 많아집니다.' : '한 칸에는 값이 하나만 들어가야 합니다. 제1정규형에 어긋납니다.' } satisfies WalkStep] : []),
    { now: '세어 보기', ask: '표는 모두 몇 개가 되나요?', ...numbered(sheets.length, [sheets.length - 1, sheets.length + 1, sheets.length - 2], '개'), told: `개체 셋, N:M 관계 하나, 약한 개체 하나${multi ? ', 다중값 속성 하나' : ''}입니다.`, why: () => '1:N 관계는 표가 되지 않습니다. 약한 개체의 관계도 따로 만들지 않습니다.' },
    { now: `${many.name} 표`, ask: '차수는 얼마인가요?', ...numbered(degree, [degree - 1, degree + 1, degree + 2]), told: `${sheets[1].columns.join(', ')}의 ${degree}개입니다.`, why: () => `자기 속성에 외래키 ${josa(one.key, '을', '를')} 더해 세세요.${multi ? ` ${josa(multi, '은', '는')} 다른 표로 떼었습니다.` : ''}` }];
}

/** 3단계 스키마. 바뀐 것이 어느 단계인지와 지켜 준 독립성을 맞힌다. */
export type Layer = '외부' | '개념' | '내부';
export interface Change { does: string; layer: Layer; why: string }
export const changes: readonly Change[] = [
  { does: '학번에 인덱스를 만들었다', layer: '내부', why: '인덱스는 빨리 찾으려고 저장하는 방법입니다.' }, { does: '학생 표에 이메일 열을 더했다', layer: '개념', why: '모두가 함께 쓰는 표의 짜임이 바뀌었습니다.' }, { does: '보건실에만 보이는 뷰를 만들었다', layer: '외부', why: '한 무리의 사용자가 보는 모습이 하나 늘었습니다.' }, { does: '파일을 더 빠른 디스크로 옮겼다', layer: '내부', why: '저장하는 곳만 달라졌습니다.' },
  { does: '학생 표를 둘로 나누었다', layer: '개념', why: '전체 데이터베이스의 표가 달라졌습니다.' }, { does: '줄을 저장하는 차례를 바꾸었다', layer: '내부', why: '디스크에 놓는 방법만 달라졌습니다.' }, { does: '급식실 화면에서 주소 열을 감추었다', layer: '외부', why: '그 사용자가 보는 모습만 달라졌습니다.' }, { does: '동아리 표를 새로 만들었다', layer: '개념', why: '전체 데이터베이스에 표가 하나 늘었습니다.' },
];
export const layerNotes: readonly [Layer, string][] = [['외부', '사용자마다의 모습'], ['개념', '전체의 짜임'], ['내부', '저장하는 방법']];
export const firstChanges: readonly Change[] = changes.slice(0, 4);
export const randomChanges = (random: Random): Change[] => { const pick = (layer: Layer, count: number) => shuffled(changes.filter(change => change.layer === layer), random).slice(0, count), more = random() < 0.5; return shuffled([...pick('외부', 1), ...pick('개념', more ? 2 : 1), ...pick('내부', more ? 1 : 2)], random); };
export function layerSteps(list: readonly Change[]): WalkStep[] {
  return list.flatMap(({ does, layer, why }): WalkStep[] => [{ now: does, ask: '어느 스키마가 바뀌었나요?', ...listed(`${layer} 스키마`, layerNotes.map(([name, note]) => [`${name} 스키마`, note] as const)), told: why, why: () => '한 사용자만 보는 모습인지, 모두가 쓰는 표의 짜임인지, 저장하는 방법인지 가려 보세요.' },
    ...(layer === '외부' ? [] : [{ now: does, ask: '그래도 응용 프로그램은 고치지 않았습니다. 무엇 덕분인가요?', ...listed(layer === '개념' ? '논리적 독립성' : '물리적 독립성', ['논리적 독립성', '물리적 독립성']), told: layer === '개념' ? '외부와 개념을 잇는 사상만 고치면 됩니다.' : '개념과 내부를 잇는 사상만 고치면 됩니다.', why: () => `${layer} 스키마가 바뀌었습니다. 그 바로 위와 잇는 곳을 고르세요.` } satisfies WalkStep])]);
}
