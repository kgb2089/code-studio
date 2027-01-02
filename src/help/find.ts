import { showJavaScript } from '../engines/shown';
import { ALL_LEARNING_TOPICS } from '../learning';
import { grammarTopics } from '../learning/grammar/topics';
import { hubNames, hubOf, type Hub } from '../learning/hub';
import type { BottomTab, RightPanelMode, SidebarTab } from '../types/ide';
import { helpZones, type HelpItem, type ZoneId } from './topics';
import { tours, type Tour } from './tours';
import { helpWindows, type WindowId } from './windows';

/** 찾아서 갈 수 있는 설명 하나. key는 본 화면이면 항목의 id, 창이면 '창/항목'이다. */
export interface Entry {
  key: string;
  item: HelpItem;
  /** 바깥에서 안으로 들어가는 순서. 마지막은 항목 자신이 아니라 항목이 있는 곳이다. */
  place: readonly string[];
  /** 늘 보이지 않는 단추는 어떻게 하면 나오는지 적는다. */
  need?: string;
  at: { zone: ZoneId; side?: SidebarTab; result?: BottomTab; right?: RightPanelMode; hub?: Hub } | { window: WindowId };
}
/** 하고 싶은 일. 차례대로 할 일을 적고 to에 적은 단추로 데려간다. */
export interface Task { id: string; title: string; steps: readonly string[]; to: string; words?: string }

type Rule = readonly [ids: string, need: string];
const needs = (rules: readonly Rule[]) => new Map(rules.flatMap(([ids, need]) => ids.split(' ').map(id => [id, need] as const)));

const traced = '실행 추적을 한 번 누르면 나옵니다.', topicOpen = '문법 주제를 하나 고르면 나옵니다.', questionOpen = '문법 주제에서 문제를 하나 열면 나옵니다.', fileOpen = '파일을 하나 열면 나옵니다.';
const wrong = '한 번 틀린 뒤에 나옵니다.', wide = '화면이 넓을 때만 나옵니다.';
export const mainNeeds = needs([
  ['engine', wide + ' 설정의 실행 엔진에서도 같은 것을 볼 수 있습니다.'],
  ['file-recent', '파일을 두 개 넘게 열어 보면 나옵니다.'], ['file-row', '파일이 있는 폴더를 누르면 펼쳐지면서 나옵니다.'],
  ['edit-tabs edit-stop edit-find edit-format edit-wide edit-code', fileOpen], ['edit-size', fileOpen + ' 휴대폰처럼 좁은 화면에서는 설정의 글꼴 크기를 쓰세요.'],
  ['result-status', '코드를 한 번 실행하면 나옵니다. 휴대폰처럼 좁은 화면에는 나오지 않습니다.'], ['result-keep', '코드를 실행하면 결과 아래에 나옵니다.'], ['result-body', '입력을 기다리는 동안에는 입력 칸이 함께 나옵니다.'],
  ['input-live', 'input이나 scanf가 있는 코드를 실행하면 나옵니다.'], ['input-way', '표준 입력 탭에 값을 적어 두면 나옵니다.'],
  ['case-problem', '문제은행이나 내 문제에서 연 풀이 파일을 보고 있으면 나옵니다.'], ['case-box', '케이스 추가를 누르면 나옵니다.'],
  ['trace-start', '아직 추적하지 않은 파일에서 나옵니다. 이미 추적했으면 다시 실행을 쓰세요.'],
  ['trace-lines trace-play trace-bar trace-now trace-watch trace-find', traced], ['trace-stop', '실행 추적을 누르거나 중단점을 찍으면 나옵니다.'],
  ['trace-versus', '코드를 실행한 뒤 고치면 나옵니다.'], ['trace-shape', '리스트나 배열이 있는 코드를 추적하면 나옵니다.'],
  ['space', '설정에서 CS 이론 보이기를 켜면 나옵니다.'], ['project-change file-add', '폴더를 펼치고 폴더 관리를 누르면 나옵니다.'], ['project-manage file-new', '폴더를 누르면 펼쳐지면서 나옵니다.'], ['topic-home', '왼쪽 목록에서 문법을 고르면 나옵니다.'], ['learn-sql', '이론을 숨겼을 때만 여기에 나옵니다. 보일 때는 위쪽의 이론을 눌러 여세요.'], ['learn-next', '문법, 자료구조나 알고리즘의 주제를 열고 맨 아래로 내리면 나옵니다.'], ['learn-list', '왼쪽 학습 목록이 보이지 않을 때 나옵니다.'],
  ['learn-lab', '심화 실습이 있는 주제에서 나옵니다. 주제 고르기에서 해시 테이블을 골라 보세요.'], ['learn-cost', '알고리즘 주제에서 나옵니다. 주제 고르기에서 버블 정렬을 골라 보세요.'],
  ['grammar-progress grammar-list', '문법의 주제 목록에서 나옵니다. 위쪽의 주제 목록을 누르세요.'],
  ['grammar-view', topicOpen], ['grammar-copy', topicOpen + ' 설명의 예제마다 있습니다.'], ['grammar-run', topicOpen + ' 설명의 예제마다 있습니다.'], ['grammar-pick grammar-row', topicOpen + ' 위쪽에서 문제로 바꾸세요.'],
  ['grammar-ask grammar-check grammar-move', questionOpen], ['grammar-give', questionOpen + ' ' + wrong],
  ['state-run state-engine state-cursor state-online', wide],
]);

const problemOpen = '목록에서 문제를 하나 열면 나옵니다.', examOn = '시험을 시작하면 나옵니다.', examDone = '시험을 제출하면 결과와 함께 나옵니다.', restoreFile = '설정에서 백업 불러오기를 누르고 파일을 고르면 나옵니다.';
const mergeOpen = restoreFile + ' 그다음 합치기를 누르세요.', bookOpen = '교재를 하나 열면 나옵니다.', inkOpen = '교재를 열고 필기하기를 누르면 나옵니다.', versionOpen = '버전을 하나 열면 나옵니다.', writing = '새 문제 만들기나 고치기를 누르면 나옵니다.', sqlStudy = '화면 바꾸기에서 문제 풀이를 고르면 나옵니다.', sqlTopic = sqlStudy + ' 그다음 주제를 하나 여세요.', sqlAsk = sqlTopic + ' 문제에서 하나를 고르면 됩니다.';
const work = 'work-text work-sample work-language work-rules work-start work-hint';
export const windowNeeds: Partial<Record<WindowId, ReadonlyMap<string, string>>> = {
  settings: needs([['set-previous', '한 번이라도 전체를 복원하거나 합친 뒤에 쓸 수 있습니다.']]),
  package: needs([['pack-get', '아직 받지 않은 패키지에 나옵니다.'], ['pack-sample pack-drop pack-all', '패키지를 받은 뒤에 나옵니다.']]),
  save: needs([['save-point', '파일을 연 뒤에 나옵니다.'], ['save-preview save-recover', '복구 지점이 있는 파일을 보고 있으면 나옵니다.']]),
  restore: needs([['rest-count rest-search rest-files rest-merge rest-do', restoreFile]]),
  merge: needs([['merge-all merge-pick merge-lines merge-new merge-records merge-go', mergeOpen]]),
  dashboard: needs([['dash-recent', '학습 모드에서 주제를 하나 공부하면 나옵니다.'], ['dash-done', '세 가지 실습을 모두 마친 주제가 있으면 나옵니다.'], ['day-today day-goal day-week day-date', '대시보드의 목표와 기록을 누르면 나옵니다.'], ['day-clear', '대시보드의 목표와 기록에서, 저장한 목표나 기록이 있으면 나옵니다.'], ['dash-search dash-left', '남은 실습이 있으면 나옵니다.']]),
  week: needs([['week-days', '그 주에 공부한 기록이 있으면 나옵니다.'], ['week-group', '그 주에 푼 문제가 있으면 나옵니다.'], ['week-weak', '그 주에 틀린 문제가 있으면 나옵니다.'], ['week-next', '이번 주의 보고서에서, 복습할 문제나 아직 풀지 않은 중요한 주제가 있으면 나옵니다.'], ['week-other', '그 주에 설명을 다 읽거나 단계 실습을 마치면 나옵니다.']]),
  today: needs([['today-start today-list today-count', '오늘 다시 풀 문제가 있으면 나옵니다.'], ['today-more', '오늘 몫을 마치고도 때가 된 문제가 남아 있으면 나옵니다.'], ['today-later', '틀린 문제가 모이면 나옵니다.'], ['today-size today-rule', '틀린 문제가 모이면 나옵니다.'], ['today-ask today-drop', '복습할 문제를 하나 열면 나옵니다.'], ['today-write', '코드를 쓰는 문제를 복습할 때 나옵니다.'], ['today-next', '복습할 문제의 답을 확인하면 나옵니다.']]),
  bank: needs([[work + ' work-move', problemOpen], ['bank-row', '조건에 맞는 문제가 있으면 나옵니다.'], ['bank-topic', '문제 묶음에서 주제별 문제를 고르면 나옵니다.'], ['bank-level bank-find bank-reset', '문제 목록에서 나옵니다.']]),
  notes: needs([['note-old note-retry note-drop note-clear', '예측 연습에서 틀린 문제가 있으면 나옵니다.'], ['note-weak note-pick', '복습 추천에서, 같은 개념을 두 번 넘게 놓쳤을 때 나옵니다.'], ['note-again', '노트에서 다시 풀기를 누르면 나옵니다.']]),
  exam: needs([['ex-length ex-count ex-range ex-language ex-rules ex-start', '치르는 시험이 없을 때 나옵니다.'], ['ex-own', '시험 범위에서 내 문제를 고르면 나옵니다. 내 문제가 있어야 합니다.'], ['ex-past', '시험을 한 번 보면 나옵니다.'], ['ex-time ex-pause ex-hand ex-number work-text work-sample ex-open ex-quit', examOn], ['ex-grade', '시험을 제출하면 채점하는 동안 나옵니다.'], ['ex-score ex-review ex-weak', examDone]]),
  reading: needs([['rd-kind rd-length rd-count rd-language rd-form rd-range rd-rules rd-start', '치르는 시험이 없을 때 나옵니다.'], ['rd-past', '시험을 한 번 보면 나옵니다.'], ['rd-time rd-pause rd-hand rd-number rd-answer rd-move rd-quit', examOn], ['rd-grade', '시험을 제출하면 채점하는 동안 나옵니다.'], ['rd-score rd-forms rd-review rd-weak', examDone], ['rd-look', '시험 결과에서 해설 보기를 누르면 나옵니다.']]),
  fix: needs([['fix-language fix-code fix-start', '목록에서 풀이를 하나 열면 나옵니다.'], ['fix-row', '조건에 맞는 풀이가 있으면 나옵니다.'], ['fix-score fix-view fix-find', '풀이 목록에서 나옵니다.']]),
  hand: needs([['hand-score hand-own hand-view hand-find', '문제 목록에서 나옵니다.'], ['hand-row', '조건에 맞는 문제가 있으면 나옵니다.'], ['hand-language', '목록에서 문제를 하나 열면 나옵니다.'], ['hand-mode hand-code hand-table hand-check', '문제를 하나 열거나 내 코드로 표를 만들면 나옵니다.'], ['hand-peek', '채점해서 틀린 줄이 있으면 나옵니다.']]),
  cs: needs([['cs-resume cs-search cs-subject cs-sql cs-week', '이론의 첫 화면에서 나옵니다. 모든 과목을 누르세요.'], ['cs-score cs-topic cs-home', '과목을 하나 누르면 나옵니다.'], ['cs-ethics', '정보교과교육론을 누르면 나옵니다.'], ['cs-again', '이론의 첫 화면에서, 마지막에 틀린 문제가 있으면 나옵니다.'], ['cs-view cs-next', '주제를 하나 열면 나옵니다.'], ['cs-scope', '주제를 열고 쉬운 설명을 고르면 나옵니다.'], ['cs-mode', '주제에서 직접 해 보기를 누르면 나옵니다. 규칙이 여럿인 주제에만 있습니다.'], ['cs-draw cs-guess cs-fresh', '주제에서 직접 해 보기를 누르면 나옵니다.'], ['cs-list', '주제에서 문제를 누르면 나옵니다.'], ['cs-ask cs-answer cs-check', '문제를 하나 열면 나옵니다.'], ['cs-give', '문제를 한 번 틀리면 나옵니다.']]),
  ask: needs([['ask-answer ask-check', '검사를 마친 뒤에는 다른 답 넣기를 누르면 다시 나옵니다.'], ['ask-pick ask-take', 'AI의 답을 붙여넣고 문제 검사하기를 누르면 나옵니다.'], ['ask-repair', '검사에서 떨어진 문제가 있으면 나옵니다.']]),
  own: needs([['own-row', '문제를 하나 만들거나 받으면 나옵니다.'], [work + ' own-manage own-send', problemOpen], ['own-pick own-take', '파일에서 받기로 문제 파일을 고르면 나옵니다.'], ['own-basic own-sample own-hidden own-answer own-save', writing], ['own-check own-fill', writing + ' 정답 코드를 적어야 쓸 수 있습니다.']]),
  history: needs([['his-row', '버전이 하나라도 있으면 나옵니다.'], ['his-keep his-open his-drop his-other his-change', versionOpen], ['his-back his-pin', versionOpen + ' 바뀐 파일을 펼치세요.']]),
  book: needs([['book-write book-put', '교재에 담기를 눌러 담을 곳을 고를 때 나옵니다.'], ['book-new book-get', '교재 목록에서 나옵니다.'], ['book-row', '교재를 하나 만들면 나옵니다.'], ['book-name book-edit book-ink book-html book-drop', bookOpen], ['book-tools book-add', bookOpen + ' 고치기를 눌러야 합니다.'], ['book-open', '코드가 든 교재를 열면 나옵니다.'], ['ink-color ink-erase ink-size ink-undo ink-finger ink-done ink-paper ink-sheet', inkOpen]]),
  sql: needs([['sql-turn', '표를 바꾼 뒤에 쓸 수 있습니다.'], ['sql-path', '과정 보기를 누르면 나옵니다.'], ['sql-kept', '질의를 하나 보관하면 나옵니다.'], ['sql-score sql-topic', sqlStudy], ['sql-again', sqlStudy + ' 틀린 문제가 있어야 합니다.'], ['sql-view sql-try sql-list', sqlTopic], ['sql-ask sql-check sql-dry', sqlAsk], ['sql-give', sqlAsk + ' ' + wrong]]),
};

const places: Record<WindowId, readonly string[]> = {
  settings: ['위쪽 막대', '설정'], package: ['설정', '패키지 관리'], save: ['아래쪽 줄', '저장 상태'], restore: ['설정', '백업 불러오기'], merge: ['설정', '백업 불러오기', '합치기'],
  week: ['학습 모드', '기록', '주간 학습 보고서'], dashboard: ['학습 모드', '기록', '대시보드'], today: ['학습 모드', '기록', '오늘의 복습'], bank: ['학습 모드', '문제 풀기', '문제은행'], notes: ['학습 모드', '기록', '오답 노트'], exam: ['학습 모드', '문제 풀기', '모의시험'], reading: ['학습 모드', '문제 풀기', '모의시험', '코드 읽기'], fix: ['학습 모드', '문제 풀기', '틀린 풀이 고치기'], own: ['학습 모드', '문제 풀기', '내 문제'], hand: ['학습 모드', '문제 풀기', '손으로 추적하기'], ask: ['학습 모드', '문제 풀기', 'AI에게 문제 받기'], cs: ['위쪽 막대', '이론'],
  history: ['왼쪽 목록', '변경 이력'], book: ['학습 모드', '기록', '내 교재'], sql: ['위쪽 막대', '이론', 'SQL 실습'],
};
const tabs: Record<string, [SidebarTab, string]> = { file: ['explorer', '내 파일'], project: ['explorer', '내 파일'], topic: ['learning', '배우기'] };
const outputs: Record<string, [BottomTab, string]> = { 'result-body': ['output', '실행 결과'], 'result-status': ['output', '실행 결과'], 'result-keep': ['output', '실행 결과'], 'input-live': ['output', '실행 결과'], 'input-way': ['stdin', '표준 입력'], 'input-text': ['stdin', '표준 입력'], 'case-problem': ['tests', '테스트 케이스'], 'case-add': ['tests', '테스트 케이스'], 'case-run': ['tests', '테스트 케이스'], 'case-box': ['tests', '테스트 케이스'], 'result-error': ['problems', '오류/경고'], 'result-debug': ['debug', '디버그 정보'] };
function place(zone: ZoneId, name: string, id: string): Pick<Entry, 'place' | 'at'> {
  const kind = id.split('-')[0], hub = hubOf(id.replace('learn-', ''));
  if (zone === 'side') { const tab = id !== 'side-tabs' ? tabs[kind] : undefined; return { place: tab ? [name, tab[1]] : [name], at: { zone, ...(tab ? { side: tab[0] } : {}) } }; }
  if (zone === 'result') { const tab = outputs[id]; return { place: tab ? ['아래쪽 결과 칸', tab[1]] : ['아래쪽 결과 칸'], at: { zone, ...(tab ? { result: tab[0] } : {}) } }; }
  if (zone === 'right') return kind === 'trace' ? { place: ['오른쪽 패널', '실행 추적'], at: { zone, right: 'trace' } } : kind === 'grammar' ? { place: ['학습 모드', '문법'], at: { zone, right: 'grammar' } } : hub !== 'learn' ? { place: ['학습 모드', hubNames[hub]], at: { zone, right: 'learning', hub } } : { place: ['학습 모드'], at: { zone, right: 'learning' } };
  return { place: [name], at: { zone } };
}
const withNeed = (need: string | undefined) => need ? { need } : {};
export const entries: readonly Entry[] = [
  ...helpZones.flatMap(zone => zone.items.map(item => ({ key: item.id, item, ...place(zone.id, zone.name, item.id), ...withNeed(mainNeeds.get(item.id)) }))),
  ...helpWindows.flatMap(window => window.items.map(item => ({ key: `${window.id}/${item.id}`, item, place: places[window.id], at: { window: window.id }, ...withNeed(windowNeeds[window.id]?.get(item.id)) }))),
];
const byKey = new Map(entries.map(entry => [entry.key, entry]));
export const entryOf = (key: string) => byKey.get(key);

const task = (id: string, title: string, to: string, steps: readonly string[], words?: string): Task => ({ id, title, to, steps, ...(words ? { words } : {}) });
export const tasks: readonly Task[] = [
  task('write', '새 코드를 써서 실행하기', 'file-new', ['왼쪽 목록의 내 파일에서 폴더를 펼치고 새 파일을 누릅니다.', '이름 끝에 ' + (showJavaScript ? '.py, .c나 .js를' : '.py나 .c를') + ' 붙입니다. 예: 연습.py', '가운데에 코드를 쓰고 위쪽의 실행을 누릅니다.'], '처음 시작 만들기 작성 파이썬 c언어 프로그램 새로 돌리기'),
  ...showJavaScript ? [task('js', 'JavaScript 코드 실행하기', 'language', ['위쪽 막대에서 JS를 누릅니다.', '새 파일을 만들고 이름 끝에 .js를 붙입니다.', '코드를 쓰고 실행을 누릅니다. 내려받을 것은 없습니다.'], '자바스크립트 js node 노드 웹 console')] : [],
  task('input', '값을 입력받는 코드 실행하기', 'input-text', ['input이나 scanf가 있는 코드를 실행합니다.', '아래에 입력 칸이 나오면 값을 적고 Enter를 누릅니다.', '같은 값을 여러 번 쓰려면 표준 입력 탭에 미리 적어 둡니다.'], 'input scanf 입력값 stdin 키보드로 넣기'),
  task('wrong', '답이 왜 틀렸는지 찾기', 'trace', ['위쪽의 실행 추적을 누릅니다.', '오른쪽의 화살표로 한 단계씩 넘기며 변수를 봅니다.', '예상과 달라지는 첫 단계를 찾습니다.'], '디버깅 디버그 버그 원인 이유 잘못 이상 한 줄씩 단계별 변수 값'),
  task('break', '원하는 줄에서만 멈춰 보기', 'edit-stop', ['멈출 줄을 누르고 편집기 위쪽의 중단점을 누릅니다. 줄 번호를 눌러도 됩니다.', '오른쪽 중단점 칸에서 i == 3 같은 조건을 붙일 수 있습니다.', '중단점 실행을 누릅니다.'], '브레이크포인트 breakpoint 정지 조건 반복문'),
  task('error', '빨간 오류의 뜻 알아보기', 'result-error', ['코드를 실행합니다.', '아래쪽의 오류/경고 탭을 누릅니다.', '설명을 읽고, 오류를 눌러 그 줄로 갑니다.'], '에러 error 빨간 글자 안 돼요 실행 안됨 문제 syntax'),
  task('cases', '여러 입력을 한꺼번에 확인하기', 'case-add', ['아래쪽의 테스트 케이스 탭을 누릅니다.', '케이스 추가를 눌러 입력과 기대 출력을 적습니다.', '전체 실행 및 채점을 누릅니다.'], '테스트 시험 자동 확인 반복'),
  task('undo', '고치기 전 코드로 돌아가기', 'file-keep', ['왼쪽 목록의 변경 이력을 누릅니다.', '돌아갈 날짜의 버전을 엽니다.', '바뀐 파일을 펼치고 되돌리기를 누릅니다.'], '이전 예전 옛날 과거 어제 복구 원래대로 취소 버전 되돌리기'),
  task('lost', '지운 파일 되살리기', 'file-keep', ['왼쪽 목록의 변경 이력을 누릅니다.', '지우기 전의 버전을 엽니다.', '지워진 파일을 펼치고 되돌리기를 누릅니다.'], '삭제한 실수로 없어진 사라진 복구 살리기 휴지통'),
  task('move', '다른 기기로 작업 옮기기', 'settings/set-backup', ['설정에서 전체 백업 (ZIP)을 누릅니다.', '받은 파일을 새 기기로 보냅니다.', '새 기기의 설정에서 백업 불러오기 (ZIP)로 그 파일을 고르고 복원합니다.'], '백업 복원 아이패드 맥 컴퓨터 이사 옮겨 이동 보내기 기기 변경 복사'),
  task('merge', '두 기기에서 따로 쓴 작업 합치기', 'settings/set-restore', ['한 기기에서 전체 백업 (ZIP)을 받습니다.', '다른 기기의 설정에서 백업 불러오기 (ZIP)로 엽니다.', '이 기기에 합치기를 누르고, 서로 다른 것을 고릅니다.'], '백업 동기화 싱크 아이패드 맥 합쳐 병합 같이'),
  task('offline', '인터넷 없이 쓰기', 'settings/set-engine', ['인터넷이 될 때 설정을 엽니다.', '실행 엔진에서 쓸 언어의 다운로드를 누릅니다.', '준비되었다고 나오면 비행기 모드에서도 실행됩니다.'], '오프라인 비행기 지하철 와이파이 데이터 연결 끊긴 다운로드 설치'),
  task('font', '글자를 크게 하기', 'settings/set-font', ['설정에서 글꼴 크기의 막대를 오른쪽으로 밉니다.', '코드의 글자만 바꾸려면 편집기 위쪽의 글자 단추를 써도 됩니다.'], '폰트 확대 작아서 안 보여 키우기 크기 글씨'),
  task('theme', '화면을 밝게 하거나 어둡게 하기', 'view', ['위쪽 막대의 해나 달 그림을 누릅니다.', '설정의 화면 테마에서도 바꿀 수 있습니다.'], '다크 모드 라이트 모드 흰색 검은색 배경 색 테마 눈부심'),
  task('grammar', '문법을 처음부터 배우기', 'grammar-list', ['학습 모드를 누르고 왼쪽 목록에서 문법을 고릅니다.', '맨 위의 주제를 눌러 설명을 읽습니다.', '설명 끝의 문제 풀기를 눌러 10문제를 풉니다.'], '초보 입문 기초 파이썬 c언어 공부 변수 반복문 조건문 함수 포인터'),
  task('concept', '자료구조와 알고리즘을 그림으로 배우기', 'learn-topic', ['학습 모드를 누릅니다.', '위쪽이나 왼쪽 목록에서 배울 주제를 고릅니다.', '단계 그림의 재생 단추로 한 단계씩 넘깁니다.'], '개념 정렬 스택 큐 트리 그래프 탐색 재귀 시각화 애니메이션 원리 공부'),
  task('solve', '문제를 골라 풀고 채점하기', 'learn-bank', ['학습 모드의 문제 풀기에서 문제은행을 누르고 문제를 고릅니다.', '풀 언어를 고르고 풀기를 누른 뒤 코드를 씁니다.', '테스트 케이스 탭에서 예시와 숨겨진 테스트로 채점합니다.'], '코딩테스트 연습 백준 문제풀이 정답 확인 제출 채점하는'),
  task('mend', '틀린 코드를 고치며 연습하기', 'fix/fix-row', ['학습 모드의 문제 풀기에서 틀린 풀이 고치기를 고릅니다.', '풀이를 하나 열고 고치기 시작을 누릅니다.', '틀리는 입력과 까닭을 찾고, 고친 뒤 채점합니다.'], '디버깅 연습 버그 찾기 잘못된 코드 수정 오답 훈련'),
  task('hand', '코드를 눈으로 따라가는 연습하기', 'hand/hand-row', ['학습 모드의 문제 풀기에서 손으로 추적하기를 고릅니다.', '문제를 열고 줄마다 바뀌는 값만 표에 적습니다.', '채점하기를 누르면 처음 틀린 줄을 알려 줍니다.'], '추적표 트레이스 변수 값 변화 실행 결과 예측 출력 맞히기 손코딩 필기 시험 디버깅'),
  task('hint', '문제가 막혔을 때 힌트 보기', 'learn-bank', ['문제은행에서 그 문제를 다시 엽니다.', '아래로 내려 힌트를 하나씩 엽니다.', '세 개를 모두 본 다음에는 해설과 예시 풀이가 나옵니다.'], '정답 해설 풀이 답안 모르겠어 어려워 도움'),
  task('again', '틀린 문제 다시 풀기', 'learn-today', ['학습 모드의 기록에서 오늘의 복습을 누릅니다.', '복습 시작을 누르고 차례대로 풉니다.', '맞히면 며칠 뒤에 한 번 더 나옵니다.'], '복습 오답 틀렸던 재도전 반복'),
  task('week', '한 주 동안 공부한 것 돌아보기', 'week/week-total', ['학습 모드의 기록에서 주간 학습 보고서를 누릅니다. 이론의 첫 화면 맨 아래에도 있습니다.', '많이 틀린 주제를 누르면 그 주제로 갑니다.', '위쪽의 화살표로 지난주와 견주어 봅니다.'], '주간 보고서 통계 리포트 일주일 정리 약점 취약 얼마나 공부 계획'),
  task('exam', '시간을 재고 시험 보기', 'exam/ex-start', ['학습 모드의 문제 풀기에서 모의시험을 고릅니다.', '코드 쓰기와 코드 읽기 가운데 고르고 길이와 범위를 정합니다.', '시험 시작을 누릅니다.'], '모의고사 테스트 타이머 실전 정보처리기사 기출 시험 연습'),
  task('own', '내가 만든 문제로 시험 보기', 'exam/ex-range', ['학습 모드의 문제 풀기에서 내 문제를 열어 문제를 만듭니다.', '문제 풀기로 돌아와 모의시험을 고릅니다.', '시험 범위에서 내 문제를 누르고 낼 문제를 체크합니다.'], '직접 만든 과제 학교 선생님'),
  task('cs', '운영체제 같은 CS 이론 공부하기', 'cs/cs-subject', ['위쪽 막대에서 이론을 누릅니다.', '과목을 고르고 쉬운 설명을 읽습니다.', '직접 해 보기에서 다음을 맞혀 본 뒤 문제를 풉니다.'], '전공 이론 시험 스케줄링 교착 페이징 인공지능 탐색 휴리스틱 정보처리기사 임용 면접'),
  task('asked', '임용에 자주 나온 주제부터 공부하기', 'topic-sort', ['왼쪽 목록의 배우기를 누릅니다. 이론 과목은 위쪽의 이론을 누릅니다.', '중요도순을 누릅니다.', '주제를 열고 맨 위에서 중요도, 나온 학년도와 모양을 봅니다.'], '임용고시 중등임용 기출 시험 범위 정보컴퓨터 전공 연도 중요도 별'),
  task('ask', 'AI에게 새 문제 받아 풀기', 'ask/ask-copy', ['학습 모드의 문제 풀기에서 AI에게 문제 받기를 고릅니다.', '주제를 고르고 요청문을 복사해 쓰고 있는 AI에게 붙여넣습니다.', '받은 답을 붙여넣고 문제 검사하기를 누른 뒤 받습니다.'], '클로드 챗지피티 GPT 제미나이 인공지능 문제 생성 더 풀기'),
  task('share', '만든 문제를 친구에게 보내기', 'own/own-row', ['학습 모드의 문제 풀기에서 내 문제를 엽니다.', '보낼 문제를 열고 파일로 내보내기를 누릅니다.', '받은 사람은 내 문제에서 파일에서 받기를 누릅니다.'], '공유 전달 카톡 내보내기 받은 문제'),
  task('note', '배운 것을 모아 인쇄하기', 'book/book-new', ['코드를 실행하고 결과 아래의 교재에 담기를 누릅니다.', '학습 모드의 기록에서 내 교재를 열어 설명을 덧붙입니다.', '내보내기로 받은 파일을 열어 인쇄합니다.'], '정리 노트 프린트 종이 출력물 pdf 필기 교재'),
  task('pencil', 'Apple Pencil로 필기하기', 'file-write', ['필기할 코드를 엽니다.', '왼쪽 목록의 코드에 필기를 누릅니다.', '코드 위에 씁니다. 지우개는 획을 통째로 지웁니다.'], '애플펜슬 펜 손글씨 그리기 낙서 메모 손으로'),
  task('sql', 'SQL 배우고 연습하기', 'sql/sql-tabs', ['위쪽의 이론을 누르고 SQL 실습을 누릅니다.', '처음이라면 위쪽에서 설명과 문제가 있는 화면으로 바꿉니다.', '질의를 쓰고 실행을 누릅니다.'], '데이터베이스 쿼리 select 표 조인 디비 db'),
  task('package', 'NumPy나 그래프 쓰기', 'package/pack-card', ['설정에서 패키지 관리를 누릅니다.', '쓸 패키지의 받기를 누릅니다. 인터넷이 필요합니다.', '예제 파일 열기로 쓰는 방법을 봅니다.'], '넘파이 판다스 pandas matplotlib 맷플롯립 라이브러리 모듈 설치 pip 차트 그래프 그리기'),
  task('goal', '하루 공부 목표 정하기', 'dashboard/dash-daily', ['학습 모드의 기록에서 대시보드를 누르고 목표와 기록을 엽니다.', '하루 목표에 횟수를 적고 저장합니다.', '최근 7일의 막대에서 채운 날을 봅니다.'], '계획 습관 매일 꾸준히 달력 출석 통계'),
  task('slow', '끝나지 않는 코드 멈추기', 'run', ['실행하는 동안 위쪽의 중단을 누릅니다.', '오래 걸리는 계산이면 설정에서 실행 시간 제한을 늘립니다.'], '무한 루프 멈춤 안 끝나 느려 오래 걸려 강제 종료 시간 초과'),
  task('update', '새 기능 받기', 'settings/set-update', ['인터넷에 연결하고 앱을 열면 새 버전을 저절로 받습니다.', '새 버전이 있다는 줄이 나오면 지금 적용을 누릅니다.', '나오지 않으면 설정에서 최신 버전 새로고침을 누릅니다. 파일과 기록은 그대로 있습니다.'], '업데이트 새 버전 최신 갱신 안 보여'),
  task('send', '파일이나 폴더를 밖으로 보내기', 'project-manage', ['파일 하나는 왼쪽 목록에서 파일 오른쪽의 내보내기를 누릅니다.', '폴더 전체는 폴더를 펼치고 폴더 관리에서 ZIP 받기를 누릅니다.'], '내보내기 다운로드 저장 제출 과제 첨부 메일 공유 꺼내기'),
  task('rename', '파일 이름 바꾸기와 폴더로 나누기', 'project-new', ['이름은 파일 오른쪽의 연필 단추로 바꿉니다.', '폴더는 내 파일의 맨 아래에 있는 새 폴더로 만듭니다.', '폴더 안을 다시 나누려면 폴더 관리의 안에 폴더를 누르고, 파일 오른쪽의 옮기기로 넣습니다.'], '이름변경 디렉터리 정리 이동 분류'),
];

/** 뜻이 비슷한 말. 한쪽으로 찾아도 다른 말로 적힌 설명이 나온다. */
const alike = [
  ['되돌리', '복구', '되살리', '돌아가', '예전', '이전'], ['지우', '지워', '삭제', '없애'], ['키우', '확대', '크게', '키움'], ['에러', '오류', 'error'], ['버그', '디버그', '디버깅', '추적'], ['브레이크', '중단점'],
  ['다크', '어두', '라이트', '밝', '테마'], ['글자', '글꼴', '폰트', '글씨'], ['업데이트', '최신', '새버전'], ['오프라인', '인터넷', '비행기', '와이파이'], ['펜슬', '필기', '손글씨'], ['쿼리', '질의', 'sql'], ['복습', '다시풀', '오답'],
  ['시험', '모의고사'], ['라이브러리', '패키지', '모듈'], ['내보내', '공유', '보내'], ['가져오', '불러오', '받기'], ['단축키', 'cmd'], ['시각화', '그림', '애니메이션', '시뮬레이션'], ['함수', '재귀'], ['속도', '빠르', '느리', '효율'], ['진도', '진행'],
  ['폴더', '프로젝트', '디렉터리'], ['이론', '전공'], ['멈추', '멈춤', '중단', '정지'], ['저장', '보관'], ['인쇄', '프린트', 'pdf'], ['조건', '조건문'], ['펼치', '접기', '숨기'], ['전체화면', '넓히', '전체 화면'], ['해설', '정답', '풀이'],
].map(group => group.map(word => word.replace(/\s/g, '')));
const idle = new Set('싶어 싶어요 싶은데 싶다 방법 방법은 어떻게 어떡해 하는 하는법 법 하고 해서 어디 어디서 어디에 어디에서 있어 있어요 있나요 있는지 해요 하나요 할수 할 수 알려줘 알려주세요 기능 때 것 거 좀 내가 나는 하기 하려면 하려고 사용법 어떻게해 어떻게하나요 되나요 돼요 보고 보는 쓰는 하는방법 뭐야 뭐예요 써 써요 쓰려면 이 그 저 the to how'.split(' '));
const flat = (text: string) => text.normalize('NFC').toLowerCase().replace(/[\s·,.!?'"“”‘’()/~]+/g, '');
const ending = /(하고싶어요?|고싶어요?|싶어요?|하려면|하려고|으려면|려면|하기|하는|하고|할때|에서|으로|에게|한테|까지|부터|이랑|이나|이라도|라도|처럼|만|을|를|이|가|은|는|에|로|와|과|도|의|요|고|기|줘)$/;
/** 낱말과 그 낱말의 앞부분. 조사와 어미를 뗀 것일수록 점수가 낮다. */
function forms(word: string): [string, number][] {
  const out = new Map([[word, 1]]), cut = word.replace(ending, '');
  if (cut !== word && (cut.length >= 2 || cut.length === 1 && /[을를]$/.test(word))) out.set(cut, 0.9);
  for (const base of [word, cut]) for (const group of alike) if (base.length >= 2 && group.some(each => base.startsWith(each) || each.startsWith(base))) for (const each of group) if (!out.has(each)) out.set(each, 0.6);
  if (/[가-힣]/.test(word)) for (let size = cut.length - 1; size >= 2; size--) if (!out.has(word.slice(0, size))) out.set(word.slice(0, size), 0.35);
  return [...out];
}
export function wordsOf(query: string): string[] {
  const words = query.normalize('NFC').toLowerCase().replace(/[,.!?'"“”‘’()/~·]+/g, ' ').split(/\s+/)
    // 쓰는 중이라 낱자로 남은 끝 글자는 뺀다.
    .map(word => word.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '')).filter(word => word && !idle.has(word));
  return [...new Set(words)].slice(0, 8);
}

/** 학습 주제. 이름으로 찾아 바로 연다. */
export interface Lesson { id: string; title: string; about: string; kind: 'topic' | 'grammar' }
export const lessons: readonly Lesson[] = [
  ...ALL_LEARNING_TOPICS.map(topic => ({ id: topic.id, title: topic.title, about: `${topic.category === 'algorithm' ? '알고리즘' : '자료구조'} · ${topic.englishTitle}`, kind: 'topic' as const })),
  ...grammarTopics.filter(topic => topic.count > 0).map(topic => ({ id: topic.id, title: topic.title, about: `${topic.language === 'c' ? 'C17' : 'Python'} 문법`, kind: 'grammar' as const })),
];

type Field = readonly [text: string, weight: number];
export type Found = { kind: 'tour'; tour: Tour } | { kind: 'task'; task: Task } | { kind: 'lesson'; lesson: Lesson } | { kind: 'entry'; entry: Entry };
const indexed: readonly { found: Found; fields: readonly Field[] }[] = [
  ...tasks.map(each => ({ found: { kind: 'task', task: each } as Found, fields: [[flat(each.title), 12], [flat(each.words ?? ''), 10.5], [flat(each.steps.join(' ')), 3]] as Field[] })),
  ...tours.map(tour => ({ found: { kind: 'tour', tour } as Found, fields: [[flat('따라 하기 ' + tour.title), 11], [flat(tour.words), 5], [flat(tour.about), 3]] as Field[] })),
  ...lessons.map(lesson => ({ found: { kind: 'lesson', lesson } as Found, fields: [[flat(lesson.title), 11], [flat(lesson.about), 2.5]] as Field[] })),
  ...entries.map(entry => ({ found: { kind: 'entry', entry } as Found, fields: [[flat(entry.item.name), 10], [flat(entry.item.when), 4], [flat(entry.item.what), 3], [flat(entry.place.join(' ')), 2]] as Field[] })),
];
/** 모든 낱말이 맞는 것을 먼저 보여 준다. 하나도 없으면 가장 많이 맞는 것을 보여 준다. */
export function findHelp(query: string, limit = 24): Found[] {
  const words = wordsOf(query).map(forms); if (!words.length) return [];
  const scored = indexed.map(({ found, fields }, order) => {
    let hits = 0, score = 0;
    for (const options of words) {
      let best = 0;
      for (const [text, weight] of options) for (const [field, value] of fields) { const at = field.indexOf(text); if (at >= 0) best = Math.max(best, weight * value * (field === text ? 1.5 : at === 0 ? 1.15 : 1)); }
      if (best) { hits++; score += best; }
    }
    return { found, order, hits, score };
  }).filter(each => each.hits);
  const most = Math.max(0, ...scored.map(each => each.hits)), top = scored.filter(each => each.hits === most).sort((a, b) => b.score - a.score || a.order - b.order), floor = (top[0]?.score ?? 0) * 0.2;
  return top.filter(each => each.score >= floor).slice(0, limit).map(each => each.found);
}
export const foundKey = (found: Found) => found.kind === 'task' ? 'task:' + found.task.id : found.kind === 'tour' ? 'tour:' + found.tour.id : found.kind === 'lesson' ? 'lesson:' + found.lesson.id : found.entry.key;
/** 아무것도 적지 않았을 때 보여 주는 일 */
export const firstTasks = ['write', 'wrong', 'grammar', 'solve', 'again', 'undo', 'move', 'offline'].map(id => tasks.find(each => each.id === id)!);
