import type { StudyLanguage as Language } from '../../types/ide';

export type Level = '입문' | '기초' | '중급';
export type Form = 'output' | 'blank' | 'bug' | 'write';
export const formNames: Record<Form, string> = {
  output: '출력 맞히기', blank: '빈칸 채우기', bug: '틀린 곳 찾기', write: '코드 작성',
};

interface Base {
  /** PY-0104처럼 언어, 주제 두 자리, 문제 두 자리로 적는다. 한 번 정한 번호는 바꾸지 않는다. */
  id: string;
  level: Level;
  title: string;
  ask: string;
  /** 처음 틀렸을 때 보여 준다. 답을 직접 말하지 않는다. */
  hint: string;
  explain: string;
}
/** 코드가 읽을 입력. 화면에 함께 보여 주고 실행할 때 그대로 넣는다. */
interface Reads { input?: string }
export interface OutputQuestion extends Base, Reads { form: 'output'; code: string; output: string }
export interface BlankQuestion extends Base, Reads {
  form: 'blank';
  /** 빈칸은 [[1]], [[2]]로 적는다. */
  code: string;
  /** 빈칸마다 맞는 답. 첫 번째를 대표로 보여 준다. */
  answers: string[][];
  output: string;
  /** 적어 두지 않은 답은 코드의 한 부분이나 입력을 바꿔 가며 실행해, 결과를 외워 적은 답과 구분한다. */
  variants: ({ from: string; to: string; output: string } | { input: string; output: string })[];
}
export interface BugQuestion extends Base, Reads {
  form: 'bug';
  code: string;
  /** 고치면 되는 줄. 어느 쪽을 고쳐도 되면 모두 적는다. */
  lines: number[];
  /** 원래 바라던 출력 */
  output: string;
  /** 지금 나오는 출력. 오류가 나면 오류의 이름이나 글 일부 */
  actual: { output: string } | { error: string };
  fixed: string;
}
export interface WriteQuestion extends Base {
  form: 'write';
  starter: string;
  solution: string;
  tests: { input: string; output: string }[];
}
export type Question = OutputQuestion | BlankQuestion | BugQuestion | WriteQuestion;

export interface LessonPart extends Reads {
  title: string;
  text: string[];
  code?: string;
  /** 실제로 실행했을 때의 출력. 테스트에서 두 엔진으로 확인한다. */
  output?: string;
}
export interface GrammarContent {
  parts: LessonPart[];
  mistakes: { wrong: string; why: string }[];
  questions: Question[];
}
export interface GrammarTopic {
  /** PY-01, C-01 */
  id: string;
  language: Language;
  title: string;
  summary: string;
  /** 준비된 문제 수. 내용을 불러오지 않고 진도를 보여 준다. */
  count: number;
}
