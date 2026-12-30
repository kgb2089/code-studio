/** 처음 배우는 사람을 위한 개념 설명. 주제를 열 때 불러온다. */
export interface ConceptGuide {
  /** 일상의 예로 시작하는 설명 */
  easy: { title: string; text: string[] };
  /** 작은 입력을 끝까지 따라간다. input은 단계 그림에 그대로 넣을 수 있다. */
  walk: {
    input: string;
    intro: string;
    /** 그림의 단계(0부터), 하는 일과 그 까닭, 그때의 상태. 상태는 테스트에서 단계 그림과 견준다. */
    rows: [step: number, what: string, state: string][];
    result: string;
  };
  /** 쉬운 예의 아래에 덧붙이는 이야기 */
  more?: Story[];
  terms: { word: string; means: string }[];
  /** topic이 있으면 그 주제로 갈 수 있다. */
  compare: { other: string; topic?: string; text: string }[];
  mistakes: { wrong: string; why: string }[];
  checks: Check[];
}
/** 첫 글, 표와 코드, 나머지 글의 차례로 보인다. 표는 첫 줄이 이름이다. */
export interface Story { title: string; text: string[]; table?: string[][]; code?: string }
export interface Check {
  ask: string;
  choices: string[];
  /** 맞는 보기의 순서(0부터) */
  answer: number;
  why: string;
  /** 단계 그림으로 확인할 입력과 단계. -1은 마지막 단계다. */
  show?: { input: string; step: number; state: string };
}
