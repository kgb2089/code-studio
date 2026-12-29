export type Level = '입문' | '기초' | '중급';
/** 표. 빈칸은 [[1]], [[2]]로 적는다. */
export interface Grid { head: string[]; rows: string[][]; caption?: string }

interface Base {
  /** OS-0104처럼 과목, 주제 두 자리, 문제 두 자리로 적는다. 한 번 정한 번호는 바꾸지 않는다. */
  id: string;
  level: Level;
  title: string;
  ask: string;
  code?: string;
  table?: Grid;
  /** 처음 틀렸을 때 보여 준다. 답을 직접 말하지 않는다. */
  hint: string;
  explain: string;
}
/** 하나를 고르거나, right가 여럿이면 맞는 것을 모두 고른다. */
export interface ChoiceQuestion extends Base { form: 'choice'; options: string[]; right: number[] }
export interface NumberQuestion extends Base { form: 'number'; answer: number; unit: string }
/** 용어 쓰기. 첫 번째를 대표로 보여 준다. */
export interface WordQuestion extends Base { form: 'word'; answers: string[] }
/** items를 맞는 차례로 적는다. 화면에서는 섞어 보여 준다. */
export interface OrderQuestion extends Base { form: 'order'; items: string[] }
export interface FillQuestion extends Base { form: 'fill'; grid: Grid; blanks: string[][] }
/** 서술형. 모범 답안과 채점 기준을 보고 스스로 채점한다. */
export interface EssayQuestion extends Base { form: 'essay'; /** 모범 답안을 줄마다 적는다. */ lines: string[]; marks: [text: string, points: number][] }
export type CsQuestion = ChoiceQuestion | NumberQuestion | WordQuestion | OrderQuestion | FillQuestion | EssayQuestion;
export type Form = CsQuestion['form'];
export const formNames: Record<Form, string> = { choice: '고르기', number: '계산', word: '용어 쓰기', order: '차례 맞추기', fill: '표 채우기', essay: '서술형' };

export interface CsPart { title: string; text: string[]; list?: string[]; code?: string; table?: Grid }
export interface CsContent {
  parts: CsPart[];
  /** 시험에 나오는 말 */
  terms: [term: string, meaning: string][];
  mistakes: { wrong: string; why: string }[];
  questions: CsQuestion[];
}
export interface CsTopic {
  /** OS-01 */
  id: string;
  title: string;
  summary: string;
  /** 준비된 문제 수. 내용을 불러오지 않고 진도를 보여 준다. */
  count: number;
}
export interface CsSubject {
  /** 번호의 앞 글자. 다른 문제 번호(CS, DS, AL, MY, PY, C, SQL)와 겹치지 않게 정한다. */
  id: string;
  title: string;
  summary: string;
  topics: CsTopic[];
}
