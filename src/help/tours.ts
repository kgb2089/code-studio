import type { Hub } from '../learning/hub';
import type { BottomTab, RightPanelMode } from '../types/ide';
import type { ZoneId } from './topics';

/** 따라 하는 동안 앱에서 읽는 것. 저장하지 않는다. */
export interface TourState {
  code: string;
  /** 마지막 실행의 결과. 같은 코드를 다시 실행해도 새 결과인지 구분하도록 결과 자체를 넘긴다. */
  result?: { ok: boolean } | null;
  trace?: object | null;
  steps: number;
  step: number;
  running: boolean;
  waiting: boolean;
  tab: BottomTab;
  /** 오른쪽 패널이 닫혀 있으면 없다. */
  mode?: RightPanelMode;
  /** 학습 화면의 묶음 */
  hub?: Hub;
  stops: number;
  /** 커서가 있는 줄 */
  line: number;
  /** 문법에서 연 주제 */
  topic?: string;
  /** 가리키는 자리를 누른 횟수 */
  taps: number;
}
export interface TourStep {
  /** 가리킬 단추의 data-help */
  at: string;
  zone: ZoneId;
  title: string;
  text: string;
  /** 있으면 해 보는 단계다. from은 이 단계를 시작할 때의 모습이다. */
  done?(now: TourState, from: TourState): boolean;
  /** 글을 쓰는 단계는 다 썼는지 알 수 없어 사용자가 다음을 누른다. */
  write?: true;
}
export type TourId = 'run' | 'input' | 'trace' | 'learn';
export interface Tour { id: TourId; title: string; about: string; words: string; /** 연습 파일에 넣을 코드. 없으면 파일을 만들지 않는다. */ code?: string; steps: readonly TourStep[] }

const ran = (ok: boolean) => (now: TourState, from: TourState) => !now.running && !!now.result && now.result !== from.result && now.result.ok === ok;
const traced = (now: TourState, from: TourState) => !now.running && !!now.trace && now.trace !== from.trace && now.steps > 0;
const quoted = (code: string) => /^name = (['"])[^'"\n]*\1[ \t]*$/m.test(code);

export const practiceName = '따라 하기 연습', practiceFile = '따라하기.py';
export const tours: readonly Tour[] = [
  { id: 'run', title: '코드 쓰고 실행하기', about: '코드를 고쳐 실행하고, 오류를 읽고 바로잡습니다.', words: '처음 시작 초보 입문 실행 오류 배우기 튜토리얼 연습',
    code: "name = '민지'\ncount = 3\n\nfor i in range(count):\n    print(name, i + 1)\n", steps: [
      { at: 'edit-code', zone: 'edit', title: '코드 고치기', text: '연습 파일을 새로 열었습니다. 첫 줄의 민지를 다른 이름으로 바꿔 보세요. 따옴표는 그대로 둡니다.', write: true, done: (now, from) => now.code !== from.code && quoted(now.code) },
      { at: 'run', zone: 'top', title: '실행하기', text: '실행을 누르세요. 처음에는 실행 도구를 받느라 잠시 걸립니다.', done: ran(true) },
      { at: 'result-body', zone: 'result', title: '결과 읽기', text: 'print로 찍은 글이 여기에 나옵니다. 이름이 세 번 나왔는지 보세요.' },
      { at: 'edit-code', zone: 'edit', title: '일부러 틀려 보기', text: '첫 줄에서 이름 뒤의 따옴표를 지워 보세요. 틀려도 괜찮습니다.', write: true, done: now => !quoted(now.code) },
      { at: 'run', zone: 'top', title: '다시 실행하기', text: '틀린 코드를 실행하면 무엇이 나오는지 봅니다.', done: ran(false) },
      { at: 'result-body', zone: 'result', title: '오류 읽기', text: '오류 해설을 펼치면 왜 틀렸는지 쉬운 말로 알려 줍니다. 위의 오류/경고 탭에서는 틀린 줄로 바로 갑니다.' },
      { at: 'edit-code', zone: 'edit', title: '바로잡기', text: '지운 따옴표를 다시 넣으세요.', write: true, done: now => quoted(now.code) },
      { at: 'run', zone: 'top', title: '고친 코드 실행하기', text: '다시 실행해 오류가 사라졌는지 보세요.', done: ran(true) },
      { at: 'state-save', zone: 'state', title: '저장은 저절로', text: '쓴 코드는 저절로 저장됩니다. 마지막으로 저장한 때가 여기에 나옵니다.' },
    ] },
  { id: 'input', title: '값을 입력받아 실행하기', about: '프로그램이 묻는 값에 답하고, 미리 적어 두는 방법도 봅니다.', words: 'input 입력 stdin 키보드 배우기 튜토리얼 연습',
    code: "age = int(input('나이: '))\nprint('내년에는', age + 1, '살입니다.')\n", steps: [
      { at: 'edit-code', zone: 'edit', title: '입력받는 코드', text: 'input은 값을 물어보는 명령입니다. 이 코드는 나이를 묻고 한 살을 더해 보여 줍니다.' },
      { at: 'run', zone: 'top', title: '실행하기', text: '실행을 누르세요. 처음에는 실행 도구를 받느라 잠시 걸립니다.', done: now => now.waiting },
      { at: 'input-live', zone: 'result', title: '값 보내기', text: '프로그램이 기다리고 있습니다. 나이를 숫자로 적고 Enter를 누르세요.', done: ran(true) },
      { at: 'result-body', zone: 'result', title: '결과 읽기', text: '물어본 말과 답한 값, 결과가 차례로 나옵니다.' },
      { at: 'result-tabs', zone: 'result', title: '표준 입력 열기', text: '탭에서 표준 입력을 누르세요. 안 보이면 옆으로 밀어 보세요.', done: now => now.tab === 'stdin' },
      { at: 'input-text', zone: 'result', title: '미리 적어 두기', text: '여기에 적어 두면 묻지 않고 차례로 읽습니다. 같은 값으로 여러 번 실행할 때 씁니다. 지금은 적지 않아도 됩니다.' },
    ] },
  { id: 'trace', title: '실행 과정을 눈으로 보기', about: '변수가 바뀌는 모습을 한 단계씩 보고, 원하는 줄에서 멈춥니다.', words: '추적 디버깅 중단점 변수 시각화 배우기 튜토리얼 연습',
    code: 'numbers = [4, 1, 3]\ntotal = 0\nfor n in numbers:\n    total = total + n\nprint(total)\n', steps: [
      { at: 'trace', zone: 'top', title: '실행 추적하기', text: '세 수를 더하는 코드입니다. 실행 추적을 누르세요. 처음에는 실행 도구를 받느라 잠시 걸립니다.', done: traced },
      { at: 'trace-play', zone: 'right', title: '한 단계씩 넘기기', text: '오른쪽 화살표를 세 번 눌러 보세요.', done: (now, from) => now.taps >= 3 || now.step >= from.step + 3 },
      { at: 'trace-now', zone: 'right', title: '지금 일어난 일', text: '실행한 줄과 바뀐 값을 말로 알려 줍니다. 넘길 때마다 달라집니다.' },
      { at: 'trace-bar', zone: 'right', title: '끝으로 가기', text: '막대를 오른쪽 끝까지 끌어 보세요. 합계가 8이 되었는지 봅니다.', done: now => now.steps > 0 && now.step >= now.steps - 1 },
      { at: 'edit-code', zone: 'edit', title: '멈출 줄 고르기', text: '코드의 넷째 줄, total = total + n을 누르세요.', done: now => now.line === 4 },
      { at: 'edit-stop', zone: 'edit', title: '중단점 찍기', text: '이 단추를 누르면 고른 줄에 빨간 점이 생깁니다.', done: now => now.stops > 0 },
      { at: 'trace-stop', zone: 'right', title: '멈춘 순간만 보기', text: '중단점 실행을 누르세요. 그 줄에 온 순간만 모아 보여 줍니다.', done: traced },
      { at: 'trace-play', zone: 'right', title: '멈춘 곳 넘기기', text: '이제 화살표를 누르면 넷째 줄을 실행하기 직전으로만 갑니다. 반복이 많을 때 편합니다.' },
    ] },
  { id: 'learn', title: '학습 모드 둘러보기', about: '개념을 그림으로 보고, 문법과 복습이 어디 있는지 봅니다.', words: '개념 문법 복습 공부 자료구조 알고리즘 배우기 튜토리얼 연습', steps: [
      { at: 'learn', zone: 'top', title: '학습 모드 열기', text: '학습 모드를 누르세요.', done: (now, from) => now.mode === 'learning' && (now.taps > 0 || from.mode !== 'learning') },
      { at: 'learn-topic', zone: 'right', title: '주제 고르기', text: '자료구조와 알고리즘 28개 주제가 있습니다. 여기서 언제든 바꿀 수 있습니다.' },
      { at: 'learn-idea', zone: 'right', title: '개념 읽기', text: '이 주제가 무엇인지 짧게 설명합니다. 아래로 내리면 예와 낱말 풀이가 있습니다.' },
      { at: 'learn-play', zone: 'right', title: '그림 넘기기', text: '화살표를 두 번 눌러 보세요. 그림과 설명이 한 단계씩 바뀝니다.', done: now => now.taps >= 2 },
      { at: 'learn-hub', zone: 'right', title: '문제 풀기로 가기', text: '배운 뒤에는 위쪽의 문제 풀기를 누르세요.', done: now => now.hub === 'solve' },
      { at: 'learn-bank', zone: 'right', title: '문제 고르기', text: '문제은행에서 문제를 골라 풀고 채점합니다. 아래에는 다른 방법으로 푸는 문제와 모의시험이 있습니다.' },
      { at: 'topic-field', zone: 'side', title: '분야 고르기', text: '문법과 CS 이론은 왼쪽 목록에서 고릅니다. 문법을 눌러 보세요.', done: now => now.taps > 0 },
      { at: 'topic-list', zone: 'side', title: '문법 주제 열기', text: '맨 위의 주제부터 배우면 됩니다. 마음에 드는 문법 주제를 하나 누르세요.', done: now => now.mode === 'grammar' && now.hub === 'learn' && !!now.topic },
      { at: 'grammar-view', zone: 'right', title: '설명과 문제', text: '설명을 읽고 문제로 바꾸어 바로 풀어 봅니다. 주제마다 10문제가 있습니다.' },
      { at: 'learn-hub', zone: 'right', title: '기록 보기', text: '이제 위쪽의 기록을 누르세요.', done: now => now.hub === 'record' },
      { at: 'learn-today', zone: 'right', title: '틀린 문제 다시 풀기', text: '틀린 문제는 여기에 모입니다. 숫자가 보이면 오늘 다시 풀 문제가 있다는 뜻입니다.' },
    ] },
];
export const tourOf = (id: TourId) => tours.find(tour => tour.id === id)!;
