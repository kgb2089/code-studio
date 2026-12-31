import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import type { Case, Sorting } from '../../sorting';
import { listed, numbered, type WalkStep } from '../../walk';

const each = (...groups: readonly (readonly [text: string, why: string])[][]): readonly Case[] => groups.flatMap((group, kind) => group.map(([text, why]) => ({ text, kind, why })));
export const views: Sorting = { names: ['의무론', '공리주의', '덕 윤리', '책임 윤리'], ask: '어느 이론에 기댄 말일까요?', notes: ['언제나 지킬 원칙을 봅니다.', '이로움과 해로움의 크기를 견줍니다.', '행위자의 됨됨이를 봅니다.', '앞으로 생길 결과까지 집니다.'],
  cases: each([['약속은 손해를 보더라도 지켜야 한다', '결과와 상관없이 지킬 원칙을 말했습니다.'], ['동의 없이 남의 사진을 쓰는 것은 아무리 좋은 일이라도 옳지 않다', '좋은 결과라도 넘지 말아야 할 선을 말했습니다.']],
    [['한 사람이 불편해도 천 명이 안전해지면 하는 것이 옳다', '이로움과 해로움의 크기를 견주었습니다.'], ['무료로 풀면 만든 사람의 손해보다 모두의 이익이 크다', '전체의 이익을 재었습니다.']],
    [['배려심 있는 사람은 단체 대화방에서 누가 상처받을지 살핀다', '어떤 사람이어야 하는지를 말했습니다.'], ['규칙이 없어도 성실한 사람은 출처를 적는다', '규칙이 아니라 됨됨이를 보았습니다.']],
    [['우리가 만든 기술이 뒷날 무기로 쓰일지도 미리 살펴야 한다', '예상할 수 있는 앞날의 결과까지 졌습니다.'], ['서비스를 닫은 뒤에도 남은 자료가 해를 끼치지 않게 해야 한다', '일이 끝난 뒤의 영향까지 책임집니다.']]) };
export const principles: Sorting = { names: ['존중', '책임', '정의', '해악 금지'], ask: '어떤 원칙에 관한 일일까요?', notes: ['남의 권리와 노력을 귀하게 여깁니다.', '내 행동의 결과를 집니다.', '이익과 부담을 고르게 나눕니다.', '남에게 해를 끼치지 않습니다.'],
  cases: each([['친구가 찍은 사진을 쓰기 전에 물어보았다', '남의 권리를 귀하게 여겼습니다.'], ['함께 만든 발표 자료에 모두의 이름을 적었다', '남의 노력을 인정했습니다.']],
    [['내가 옮긴 소문이 거짓임을 알고 바로잡는 글을 올렸다', '내 행동의 결과를 졌습니다.'], ['만든 앱의 잘못으로 생긴 피해를 물어 주었다', '결과를 떠넘기지 않았습니다.']],
    [['글을 읽기 어려운 사람도 쓰도록 음성 안내를 넣었다', '누구나 고르게 쓸 수 있게 했습니다.'], ['통신망이 없는 마을에 공용 기기를 두었다', '기회를 고르게 나누었습니다.']],
    [['장난으로라도 친구의 계정에 들어가지 않았다', '해가 될 일을 하지 않았습니다.'], ['공격에 쓰일 수 있는 프로그램을 퍼뜨리지 않았다', '남에게 끼칠 해를 막았습니다.']]) };
export const rights: Sorting = { names: ['공표권', '성명표시권', '동일성유지권', '저작재산권'], ask: '어떤 권리를 침해했을까요?', notes: ['세상에 내놓을지 정하는 권리입니다.', '이름을 어떻게 밝힐지 정하는 권리입니다.', '내용을 함부로 바꾸지 못하게 하는 권리입니다.', '베끼고 보내고 파는 것을 허락하는 권리입니다.'],
  cases: each([['작곡가가 서랍에 넣어 둔 미완성 곡을 몰래 발표했다', '내놓을지 말지는 만든 사람이 정합니다.'], ['비공개로 맡긴 원고를 신문에 실었다', '아직 내놓지 않은 것을 공개했습니다.']],
    [['벽화 사진을 실으며 그린 사람을 다른 이름으로 적었다', '이름을 잘못 밝혔습니다.'], ['필명으로 낸 시에 본명을 마음대로 적었다', '필명으로 밝힐지도 만든 사람이 정합니다.']],
    [['흑백 사진에 마음대로 색을 입혀 전시했다', '내용을 함부로 바꾸었습니다.'], ['소설의 제목을 허락 없이 자극적으로 바꾸었다', '제목도 함부로 바꿀 수 없습니다.']],
    [['교재 한 권을 모두 복사해 학원생에게 팔았다', '복제하고 배포하는 것은 돈의 권리입니다.'], ['웹툰을 내려받아 다른 누리집에 올렸다', '여럿에게 보내는 공중송신입니다.']]) };
export const sources: Sorting = { names: ['전체', '라이브러리', '파일', '없음'], ask: '배포할 때 공개해야 하는 소스는 어디까지일까요?', notes: ['GPL처럼 함께 만든 프로그램 전부', 'LGPL처럼 고친 라이브러리만', 'MPL처럼 고친 파일만', 'MIT, BSD, Apache처럼 알림만 남김'].map(note => note + '입니다.'),
  cases: each([['GPL 압축 프로그램의 코드를 내 편집기에 넣어 팔았다', 'GPL은 돈을 받더라도 함께 만든 프로그램 전체의 소스를 공개하게 합니다.'], ['GPL 게임을 고쳐 새 게임으로 나누어 주었다', '고친 게임 전체를 GPL로 공개합니다.']],
    [['LGPL 글꼴 라이브러리의 버그를 고쳐 내 앱에 링크했다', '고친 라이브러리만 공개하면 되고 앱은 그대로 두어도 됩니다.'], ['LGPL 소리 라이브러리에 기능을 더해 상용 앱과 함께 배포했다', '라이브러리에 더한 것만 공개합니다.']],
    [['MPL 파일 두 개를 고치고 나머지는 새 파일로 따로 만들었다', '고친 두 파일만 공개합니다.'], ['MPL 코드의 파일 하나에 내 함수를 끼워 넣었다', '그 파일이 공개할 범위입니다.']],
    [['BSD 코드를 고쳐 상용 제품에 넣고 저작권 글을 남겼다', '알리는 글만 남기면 소스를 공개하지 않아도 됩니다.'], ['Apache 라이선스의 도구를 써서 앱을 팔고 고지 글을 넣었다', '라이선스와 고지 글을 남기면 됩니다.']]) };
export const kinds: Sorting = { names: ['민감정보', '고유식별정보', '일반 개인정보', '개인정보 아님'], ask: '무엇에 들까요?', notes: ['사생활을 크게 침해할 수 있는 정보입니다.', '나라에서 사람마다 붙인 번호입니다.', '그 밖에 누구인지 알아볼 수 있는 정보입니다.', '한 사람을 알아볼 수 없습니다.'],
  cases: each([['상담실에서 말한 우울증 치료 기록', '건강에 관한 정보입니다.'], ['노동조합에 가입했는지', '노동조합의 가입과 탈퇴는 민감정보입니다.']],
    [['면허증에 적힌 운전자마다 다른 번호', '사람마다 하나씩 붙은 번호입니다.'], ['여행할 때 쓰는 여권의 번호', '나라에서 붙인 고유식별정보입니다.']],
    [['학교, 학년, 반, 번호를 함께 적은 것', '합치면 누구인지 알 수 있습니다.'], ['이름이 적힌 졸업 사진', '이름과 얼굴로 알아볼 수 있습니다.']],
    [['우리 반의 수학 평균 점수', '한 사람의 점수를 알 수 없는 통계입니다.'], ['서울의 지난달 평균 기온', '사람에 관한 정보가 아닙니다.']]) };
export const codes: Sorting = { names: ['바이러스', '웜', '트로이 목마', '랜섬웨어', '스파이웨어'], ask: '어떤 악성 코드일까요?', notes: ['다른 파일에 붙어 퍼집니다.', '스스로 네트워크로 퍼집니다.', '쓸모 있는 척 속여 들어옵니다.', '파일을 잠그고 돈을 요구합니다.', '몰래 지켜보고 정보를 보냅니다.'],
  cases: each([['감염된 실행 파일을 열자 다른 실행 파일의 크기도 늘어났다', '파일에 붙어 다른 파일로 옮겨 갔습니다.'], ['문서의 매크로에 숨어 있다가 문서를 열 때마다 번졌다', '붙을 파일이 있고 열어야 퍼집니다.']],
    [['아무것도 열지 않았는데 같은 통신망의 컴퓨터가 차례로 감염되었다', '붙을 파일 없이 스스로 퍼졌습니다.'], ['주소록의 모두에게 자기 자신을 저절로 보내 통신망이 느려졌다', '스스로 복사해 네트워크로 퍼집니다.']],
    [['사진 꾸미기 앱인 척 설치된 뒤 원격으로 조종당했다', '쓸모 있는 앱인 척 속였습니다.'], ['게임 도우미를 깔았더니 몰래 뒷문이 열렸다', '스스로 퍼지지 않고 사람이 설치하게 속였습니다.']],
    [['과제 파일이 모두 열리지 않고 72시간 안에 가상 화폐를 보내라고 한다', '파일을 잠그고 몸값을 불렀습니다.'], ['병원의 기록을 암호로 바꾸고 풀어 줄 열쇠를 판다고 한다', '암호로 잠그고 돈을 요구했습니다.']],
    [['찾아본 누리집의 목록이 모르는 곳으로 계속 보내졌다', '몰래 지켜보고 보냈습니다.'], ['화상 카메라가 저절로 켜져 화면을 밖으로 내보냈다', '사용자 모르게 정보를 모았습니다.']]) };
export const tricks: Sorting = { names: ['피싱', '스미싱', '파밍', 'DDoS'], ask: '어떤 공격일까요?', notes: ['믿을 만한 곳인 척 가짜 누리집으로 이끕니다.', '문자 메시지로 속입니다.', '바른 주소를 넣어도 가짜로 보냅니다.', '여러 컴퓨터로 한꺼번에 요청합니다.'],
  cases: each([['쇼핑몰인 척 전자우편을 보내 카드 번호를 넣게 했다', '전자우편으로 가짜 누리집에 이끌었습니다.'], ['본인 확인이 필요하다는 쪽지로 똑같이 꾸민 로그인 화면을 열게 했다', '믿을 만한 곳인 척 속였습니다.']],
    [['건강 검진 결과라는 문자의 주소를 누르자 앱이 깔렸다', '문자 메시지를 썼습니다.'], ['모바일 청첩장 문자로 소액 결제가 되게 했다', '문자의 주소를 누르게 했습니다.']],
    [['컴퓨터의 호스트 파일이 바뀌어 즐겨찾기로 열어도 가짜 은행이 나왔다', '주소를 바꿔치기했습니다.'], ['DNS의 답이 바뀌어 바른 주소를 쳐도 다른 곳으로 갔다', '바른 주소를 넣어도 속았습니다.']],
    [['감염된 수천 대가 동시에 예매 누리집에 접속해 멈추게 했다', '여러 대가 한꺼번에 요청했습니다.'], ['좀비 PC들이 정한 시간에 게임 서버로 요청을 퍼부었다', '흩어진 컴퓨터를 조종했습니다.']]) };
export const goals: Sorting = { names: ['기밀성', '무결성', '가용성'], ask: '무엇이 깨졌을까요?', notes: ['허락받은 사람만 볼 수 있어야 합니다.', '함부로 바뀌지 않아야 합니다.', '필요할 때 쓸 수 있어야 합니다.'],
  cases: each([['시험 문제가 시험 전날 밖으로 새어 나갔다', '보면 안 되는 사람이 보았습니다.'], ['퇴사한 사람이 고객 명단을 계속 열어 보았다', '허락이 끝난 사람이 보았습니다.']],
    [['송금할 금액의 0이 하나 몰래 늘어났다', '내용이 바뀌었습니다.'], ['홈페이지의 첫 화면이 다른 그림으로 바뀌었다', '내용이 함부로 바뀌었습니다.']],
    [['원서를 내는 날 서버가 멈추어 아무도 내지 못했다', '필요할 때 쓸 수 없었습니다.'], ['정전으로 출석 시스템이 하루 종일 꺼졌다', '공격이 아니어도 쓸 수 없으면 가용성의 문제입니다.']]) };
export const signs: Sorting = { names: ['현저성', '조절 실패', '문제적 결과'], ask: '과의존의 어느 요인일까요?', notes: ['생활에서 가장 중요한 일이 됩니다.', '스스로 정한 것을 지키지 못합니다.', '몸과 생활에 나쁜 일이 생깁니다.'],
  cases: each([['공부하다가도 온통 스마트폰 생각뿐이다', '다른 일보다 두드러집니다.'], ['좋아하던 운동보다 스마트폰을 먼저 찾는다', '가장 중요한 일이 되었습니다.']],
    [['자기 전에 끄겠다고 정했지만 새벽까지 쓴다', '정한 것을 지키지 못했습니다.'], ['앱을 지웠다가 하루 만에 다시 깔기를 되풀이한다', '줄이려는 시도가 번번이 실패했습니다.']],
    [['스마트폰 때문에 가족과 자주 다투는데도 계속한다', '사람 사이에 탈이 났습니다.'], ['잠이 모자라 수업 시간에 늘 존다', '생활에 나쁜 일이 생겼습니다.']]) };
export const values: Sorting = { names: ['공정성', '투명성', '책임성', '안전성'], ask: '어떤 가치를 묻는 말일까요?', notes: ['집단에 따라 부당하게 다르지 않아야 합니다.', '썼다는 것과 까닭을 알 수 있어야 합니다.', '잘못을 고치고 지는 사람이 있어야 합니다.', '예상하지 못한 때에도 해치지 않아야 합니다.'],
  cases: each([['말투가 다른 지역 사람의 말도 똑같이 잘 알아듣는가', '집단에 따라 다르지 않은지 물었습니다.'], ['나이가 많은 지원자에게만 낮은 점수를 주지 않는가', '부당하게 다르게 대하는지 물었습니다.']],
    [['추천한 까닭을 이용자에게 보여 주는가', '까닭을 알 수 있는지 물었습니다.'], ['이 그림을 인공지능이 그렸다고 밝혔는가', '썼다는 것을 알렸는지 물었습니다.']],
    [['잘못 진단했을 때 바로잡을 담당자가 있는가', '누가 지고 고치는지 물었습니다.'], ['피해를 신고하고 보상받는 길이 있는가', '구제할 책임을 물었습니다.']],
    [['표지판이 가려져도 차가 멈출 수 있는가', '뜻밖의 상황에서도 해치지 않는지 물었습니다.'], ['로봇 팔이 사람과 부딪히면 바로 서는가', '사람을 다치게 하지 않는지 물었습니다.']]) };
export const sortings = { views, principles, rights, sources, kinds, codes, tricks, goals, signs, values };

/** 허락이 필요한지 따지는 상황. reason은 reasons의 자리이다. */
export const reasons = ['보호하지 않는 것이다', '보호 기간이 끝났다', '정당한 인용이다', '수업 목적의 이용이다', '사적 이용이다', '해당하는 것이 없다'] as const;
export const ends = ['허락 없이 쓸 수 있다', '출처를 밝히고 허락 없이 쓸 수 있다', '허락을 받아야 한다'] as const;
/** 인용과 수업 목적의 이용은 출처를 밝혀야 한다. */
export const endOf = (reason: number) => reason === 5 ? 2 : reason === 2 || reason === 3 ? 1 : 0;
export interface Use { text: string; reason: number; why: string }
export const uses: readonly Use[] = [
  { text: '새로 바뀐 법률의 조문을 누리집에 옮겨 싣는다', reason: 0, why: '법률은 모두가 알아야 하므로 보호하지 않습니다.' },
  { text: '언제 어디서 불이 났다는 사실만 적은 짧은 기사를 옮긴다', reason: 0, why: '사실의 전달에 불과한 시사보도는 보호하지 않습니다.' },
  { text: '100년 전에 세상을 떠난 화가의 그림으로 책 표지를 만든다', reason: 1, why: '저작자가 죽은 뒤 70년이 지났습니다.' },
  { text: '85년 전에 세상을 떠난 작곡가의 악보를 연주해 올린다', reason: 1, why: '악보의 보호 기간이 끝났습니다. 다른 사람이 연주한 녹음은 따로 보호합니다.' },
  { text: '서평에서 소설의 두 문장을 따옴표로 묶어 비평한다', reason: 2, why: '비평을 위해 정당한 범위에서 끌어다 썼습니다.' },
  { text: '연구 논문에 다른 논문의 표 하나를 싣고 자기 결과와 견준다', reason: 2, why: '연구를 위한 인용이고 내 글이 중심입니다.' },
  { text: '교사가 수업 시간에 신문 사진 한 장을 화면에 띄운다', reason: 3, why: '학교 수업에서 공표된 저작물의 일부분을 썼습니다.' },
  { text: '학급만 들어오는 온라인 교실에 동화의 한 부분을 올려 함께 읽는다', reason: 3, why: '수업을 듣는 사람만 볼 수 있게 했습니다.' },
  { text: '산 요리책의 한 쪽을 부엌에 붙여 두려고 베껴 적는다', reason: 4, why: '돈을 벌지 않고 집에서만 씁니다.' },
  { text: '방송된 노래를 혼자 듣고 연습하려고 녹음한다', reason: 4, why: '혼자 쓰려고 복제한 것입니다.' },
  { text: '인기 만화를 통째로 찍어 개인 방송에 올린다', reason: 5, why: '돈을 벌지 않아도 누구나 보게 보내는 공중송신입니다.' },
  { text: '인터넷에서 찾은 사진을 티셔츠에 찍어 판다', reason: 5, why: '돈을 벌려고 복제해 배포합니다.' },
  { text: '지난해 나온 소설을 웹드라마로 만들어 올린다', reason: 5, why: '2차적 저작물을 만들려면 원저작자의 허락이 필요합니다.' },
  { text: '출처를 적고 남의 블로그 글 전체를 내 블로그에 옮긴다', reason: 5, why: '출처를 적어도 전부를 옮기면 인용이 아닙니다.' },
];
export const firstUses: readonly Use[] = [uses[4], uses[13], uses[2]];
/** 셋의 까닭이 서로 다르고 허락이 필요한 것을 하나 넣는다. */
export function randomUses(random: Random): readonly Use[] { const need = shuffled(uses.filter(use => use.reason === 5), random)[0], others = shuffled([0, 1, 2, 3, 4], random).slice(0, 2).map(reason => shuffled(uses.filter(use => use.reason === reason), random)[0]); return shuffled([need, ...others], random); }
export const useSteps = (list: readonly Use[]): WalkStep[] => list.flatMap(({ text, reason, why }, i): WalkStep[] => {
  const shown = [reason, 5, (reason + 1) % 5, (reason + 3) % 5].filter((at, place, all) => all.indexOf(at) === place).sort((a, b) => a - b);
  return [{ now: `${i + 1}번째 상황`, ask: `“${text}” 허락이 없어도 되는 까닭이 있을까요?`, ...listed(reasons[reason], shown.map(at => reasons[at])), told: why, why: () => '보호하는 것인지, 기간이 남았는지, 누구에게 얼마나 쓰는지 차례로 보세요.' },
    { now: `${i + 1}번째 결론`, ask: '그러면 어떻게 해야 할까요?', ...listed(ends[endOf(reason)], ends), told: ['보호받지 않거나 혼자 쓰는 것이라 허락이 필요 없습니다. 만든 사람을 알면 밝히는 것이 예의입니다.', '허락은 없어도 되지만 출처는 꼭 밝혀야 합니다.', '저작권자에게 허락을 받거나 CCL처럼 미리 허락한 것을 찾아야 합니다.'][endOf(reason)], why: () => '허락이 없어도 되는 까닭을 찾았는지, 인용이나 수업처럼 출처를 밝혀야 하는 경우인지 보세요.' }];
});

/** CCL의 표시와 쓰려는 계획 */
export interface Plan { marks: readonly string[]; sell: boolean; change: boolean }
export const licenses: readonly (readonly string[])[] = [['BY'], ['BY', 'SA'], ['BY', 'ND'], ['BY', 'NC'], ['BY', 'NC', 'SA'], ['BY', 'NC', 'ND']];
export const markNames: Record<string, string> = { BY: '저작자 표시', NC: '비영리', ND: '변경 금지', SA: '동일 조건 변경 허락' };
export const licenseName = (marks: readonly string[]) => `CC ${marks.join('-')}`;
export const canUse = ({ marks, sell, change }: Plan) => !(sell && marks.includes('NC')) && !(change && marks.includes('ND'));
export const planText = ({ sell, change }: Plan) => `${change ? '그림의 색을 바꾸어' : '그림을 그대로'} ${sell ? '파는 달력에' : '무료 안내지에'} 싣고 만든 사람을 밝힌다`;
export const firstPlan: Plan = { marks: ['BY', 'NC', 'SA'], sell: false, change: true };
export const randomPlan = (random: Random): Plan => ({ marks: licenses[between(random, 0, 5)], sell: random() < .5, change: random() < .5 });
export function planSteps(plan: Plan): WalkStep[] {
  const { marks } = plan, has = (mark: string) => marks.includes(mark), out = Object.keys(markNames).filter(mark => !has(mark)), missing = out[0], okay = ['된다', '안 된다'], share = ['같은 라이선스를 붙인다', '조건을 지키며 내가 정한다', '고친 것을 공개할 수 없다'], how = has('ND') ? 2 : has('SA') ? 0 : 1;
  return [
    { now: '표시 읽기', ask: `${licenseName(marks)}에 들어 있지 않은 조건은?`, ...listed(markNames[missing], [...marks.slice(0, 3), missing].map(mark => markNames[mark]).sort()), told: `들어 있는 것은 ${marks.map(mark => markNames[mark]).join(', ')}입니다.`, why: pick => { const label = [...marks.slice(0, 3), missing].map(mark => markNames[mark]).sort()[pick], mark = Object.keys(markNames).find(key => markNames[key] === label)!; return `${mark}가 ‘${label}’의 기호이고 여기에 들어 있습니다.`; } },
    { now: '돈을 버는 데', ask: '파는 물건에 써도 될까요?', ...listed(okay[has('NC') ? 1 : 0], okay), told: has('NC') ? 'NC가 있으므로 팔려면 따로 허락을 받아야 합니다.' : 'NC가 없으므로 다른 조건을 지키면 팔아도 됩니다.', why: () => 'NC가 있는지 찾아보세요. 적혀 있지 않은 것은 막지 않습니다.' },
    { now: '고치는 일', ask: '고쳐서 나누어도 될까요?', ...listed(okay[has('ND') ? 1 : 0], okay), told: has('ND') ? 'ND가 있으므로 그대로만 나눌 수 있습니다.' : 'ND가 없으므로 고쳐도 됩니다.', why: () => 'ND가 있는지 찾아보세요.' },
    { now: '고친 것의 라이선스', ask: '고친 것을 공개한다면?', ...listed(share[how], share), told: ['SA가 있으므로 새로 만든 것에도 같은 라이선스를 붙입니다.', 'SA가 없으므로 원래 조건을 어기지 않게 내가 정합니다.', 'ND가 있어 고친 것은 나눌 수 없습니다.'][how], why: () => 'ND는 고친 것을 나누지 못하게 하고, SA는 같은 라이선스를 붙이게 합니다.' },
    { now: '내 계획', ask: `“${planText(plan)}” 이 계획은 괜찮을까요?`, ...listed(canUse(plan) ? '괜찮다' : '조건을 어긴다', ['괜찮다', '조건을 어긴다']), told: canUse(plan) ? '어긴 조건이 없습니다.' : `${[plan.sell && has('NC') && '비영리', plan.change && has('ND') && '변경 금지'].filter(Boolean).join('와 ')} 조건을 어깁니다.`, why: () => '파는지와 NC, 고치는지와 ND를 짝지어 보세요.' },
  ];
}

/** 개인정보를 모으는 신청서 */
export interface Form { title: string; need: readonly string[]; /** need 가운데 민감정보 */ tender: string; extra: string; missing: number; age: number }
export const notices = ['모으는 목적', '모으는 항목', '가지고 있는 기간', '거부할 권리'] as const;
const forms = [{ title: '여름 캠프 신청', need: ['이름', '보호자 연락처', '음식 알레르기'], tender: '음식 알레르기' }, { title: '달리기 모임 신청', need: ['이름', '전화번호', '심장 질환'], tender: '심장 질환' }, { title: '학교 급식 신청', need: ['이름', '학년과 반', '먹으면 안 되는 약'], tender: '먹으면 안 되는 약' }, { title: '수영 교실 신청', need: ['이름', '생년월일', '앓고 있는 병'], tender: '앓고 있는 병' }] as const;
const extras = ['부모의 직업', '집의 크기', '좋아하는 가수', '친구의 전화번호', '형제의 학교'];
export const firstForm: Form = { ...forms[0], extra: extras[0], missing: 2, age: 13 };
export const randomForm = (random: Random): Form => ({ ...forms[between(random, 0, forms.length - 1)], extra: extras[between(random, 0, extras.length - 1)], missing: between(random, 0, 3), age: between(random, 10, 17) });
export function formSteps({ title, need, tender, extra, missing, age }: Form): WalkStep[] {
  const items = [...need, extra].sort(), young = age < 14, who = ['학생 본인', '법정대리인', '담임 교사'];
  return [
    { now: '알릴 것', ask: '신청서에서 알리지 않은 것은?', ...listed(notices[missing], notices), told: `${josa(notices[missing], '을', '를')} 적어 넣어야 합니다.`, why: () => '목적, 항목, 기간, 거부할 권리가 표에 적혀 있는지 하나씩 보세요.' },
    { now: '꼭 필요한 만큼', ask: `${title}에 필요 없는 항목은?`, ...listed(extra, items), told: `${josa(extra, '은', '는')} 하려는 일에 쓰이지 않으므로 지웁니다.`, why: pick => `${josa(items[pick], '은', '는')} 하려는 일이나 안전에 쓰입니다. 쓸 데가 없는 것을 찾으세요.` },
    { now: '따로 동의받기', ask: '민감정보라서 다른 것과 따로 동의받아야 하는 항목은?', ...listed(tender, [...need].sort()), told: `${josa(tender, '은', '는')} 건강에 관한 민감정보입니다.`, why: () => '건강, 사상, 정치적 견해에 관한 것을 찾으세요.' },
    { now: '누구의 동의', ask: `신청한 학생이 만 ${age}세입니다. 누구의 동의가 필요할까요?`, ...listed(who[young ? 1 : 0], who), told: young ? '만 14세 미만이므로 법정대리인의 동의를 받고 확인합니다.' : '만 14세 이상이므로 스스로 동의할 수 있습니다.', why: () => '만 14세 미만인지 보세요. 14세는 미만에 들지 않습니다.' },
    { now: '선택 동의', ask: '광고 문자를 받는 데에는 동의하지 않았습니다. 신청을 거절할 수 있을까요?', ...listed('거절할 수 없다', ['거절할 수 있다', '거절할 수 없다']), told: '꼭 필요하지 않은 것에 동의하지 않았다고 서비스를 거절할 수 없습니다.', why: () => `광고 문자가 ${title}에 꼭 필요한지 생각해 보세요.` },
  ];
}

/** 글을 지워 달라는 요청. clear이면 침해가 분명하다. */
export interface Plea { clear: boolean; text: string; passed: number }
const pleas = [{ clear: true, text: '집 주소와 전화번호가 그대로 적혀 있다' }, { clear: true, text: '병원 진료 기록의 사진이 올라와 있다' }, { clear: false, text: '가게가 불친절했다는 후기인데 사장은 거짓이라고 한다' }, { clear: false, text: '회사의 잘못을 알린 글인데 회사는 사실이 아니라고 한다' }] as const;
export const firstPlea: Plea = { ...pleas[2], passed: 12 };
export const randomPlea = (random: Random): Plea => ({ ...pleas[between(random, 0, pleas.length - 1)], passed: between(random, 5, 25) });
export const blockDays = 30;
export function pleaSteps({ clear, passed }: Plea): WalkStep[] {
  const acts = ['바로 지운다', '접근을 잠시 막는다', '아무것도 하지 않는다'];
  return [
    { now: '첫걸음', ask: '글을 지워 달라고 누구에게 요청할까요?', ...listed('서비스 제공자', ['서비스 제공자', '통신 회사', '글을 읽은 사람들']), told: '게시판을 운영하는 서비스 제공자에게 침해된 사실을 밝혀 요청합니다.', why: () => '그 글이 올라온 누리집을 운영하는 곳을 찾으세요.' },
    { now: '제공자의 조치', ask: clear ? '사생활 침해가 분명합니다. 제공자는 어떻게 할까요?' : '침해인지 가리기 어렵고 다툼이 있습니다. 제공자는 어떻게 할 수 있을까요?', ...listed(acts[clear ? 0 : 1], acts), told: clear ? '침해가 분명하면 지체 없이 지우는 등 필요한 조치를 합니다.' : '가리기 어려우면 임시조치로 접근을 잠시 막을 수 있습니다.', why: () => clear ? '누가 보아도 침해인데 잠시 막기만 하거나 그냥 두면 피해가 이어집니다.' : '사실일 수도 있는 글을 바로 지우면 글쓴이의 표현의 자유를 해칩니다. 그냥 두면 피해가 커질 수 있습니다.' },
    { now: '알리기', ask: '조치한 뒤 누구에게 알려야 할까요?', ...listed('신청한 사람과 글쓴이', ['신청한 사람만', '글쓴이만', '신청한 사람과 글쓴이']), told: '두 사람 모두에게 바로 알려 글쓴이도 자기 뜻을 밝힐 수 있게 합니다.', why: () => '글쓴이도 글이 왜 보이지 않는지 알아야 뜻을 밝힐 수 있습니다.' },
    { now: '임시조치의 기간', ask: `임시조치를 한 지 ${passed}일이 지났다면, 많아야 며칠 더 막을 수 있을까요?`, ...numbered(blockDays - passed, [blockDays, blockDays - passed + 5, passed, blockDays * 2 - passed], '일'), told: `임시조치는 ${blockDays}일 이내이므로 ${blockDays} − ${passed} = ${blockDays - passed}일입니다.`, why: () => `임시조치는 모두 합해 ${blockDays}일을 넘을 수 없습니다.` },
    { now: '다툼이 남으면', ask: '그래도 풀리지 않으면 무엇을 할까요?', ...listed('분쟁 조정이나 재판', ['상대의 정보를 퍼뜨린다', '분쟁 조정이나 재판', '같은 글을 계속 올린다']), told: '제삼자에게 조정을 맡기거나 재판으로 가립니다.', why: () => '맞서 갚으면 나도 남의 권리를 침해하게 됩니다.' },
  ];
}

/** 두 집단의 자격 있는 사람과 뽑힌 사람 */
export interface Fair { a: readonly [able: number, picked: number]; b: readonly [able: number, picked: number] }
export const rateOf = ([able, picked]: readonly [number, number]) => picked / able * 100;
export const firstFair: Fair = { a: [80, 72], b: [20, 10] };
export function randomFair(random: Random): Fair {
  for (;;) { const side = (low: number, high: number): [number, number] => { const able = between(random, low, high) * 10; return [able, able * between(random, 4, 9) / 10]; }, it: Fair = { a: side(5, 9), b: side(1, 4) }; const total = (it.a[1] + it.b[1]) / (it.a[0] + it.b[0]) * 100, gap = rateOf(it.a) - rateOf(it.b); if (Number.isInteger(total) && Number.isInteger(rateOf(it.a)) && Number.isInteger(rateOf(it.b)) && (Math.abs(gap) >= 20 || gap === 0)) return it; }
}
export function fairSteps(it: Fair): WalkStep[] {
  const one = Math.round(rateOf(it.a)), two = Math.round(rateOf(it.b)), all = Math.round((it.a[1] + it.b[1]) / (it.a[0] + it.b[0]) * 100), gap = Math.abs(one - two), verdict = ['공정한지 더 살펴야 한다', '두 집단의 비율이 같다'];
  const rate = (name: string, [able, picked]: readonly [number, number], value: number): WalkStep => ({ now: `${name} 집단`, ask: `자격이 있는 ${able}명 가운데 ${picked}명을 뽑았습니다. 몇 %일까요?`, ...numbered(value, [100 - value, value + 10, value - 10, picked], '%'), told: `${picked} ÷ ${able} = ${value}%입니다.`, why: () => '뽑은 사람을 자격이 있는 사람으로 나누어 100을 곱하세요.' });
  return [rate('가', it.a, one), rate('나', it.b, two),
    { now: '합쳐 보기', ask: '두 집단을 합치면 자격이 있는 사람의 몇 %를 뽑았을까요?', ...numbered(all, [(one + two) / 2, one, two, all + 5], '%'), told: `(${it.a[1]} + ${it.b[1]}) ÷ (${it.a[0]} + ${it.b[0]}) = ${all}%입니다.`, why: () => '사람 수가 다르므로 두 비율을 그냥 평균 내면 안 됩니다. 사람 수를 더해 나누세요.' },
    { now: '차이', ask: '두 집단의 비율은 얼마나 차이가 날까요?', ...numbered(gap, [all, gap + 10, gap + 5, Math.abs(it.a[1] - it.b[1])], '%포인트'), told: `${Math.max(one, two)} − ${Math.min(one, two)} = ${gap}%포인트입니다.`, why: () => '큰 비율에서 작은 비율을 빼세요. 뽑은 사람의 수를 빼는 것이 아닙니다.' },
    { now: '판단', ask: '무엇을 말할 수 있을까요?', ...listed(verdict[gap ? 0 : 1], verdict), told: gap ? `합친 ${all}%만 보면 알 수 없던 차이입니다. 자격이 같은데 ${one < two ? '가' : '나'} 집단이 덜 뽑혔으므로 자료와 기준을 다시 살핍니다.` : '이 기준으로는 차이가 없습니다. 다른 기준으로도 재어 보는 것이 좋습니다.', why: () => '방금 구한 차이가 0인지 보세요.' }];
}
