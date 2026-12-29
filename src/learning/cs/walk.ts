/** 다음에 일어날 일을 맞히며 한 걸음씩 나아가는 실습. 과목이 달라도 같은 화면을 쓴다. */
export interface WalkStep {
  /** 지금이 언제인지. 예: 3초, 7번째 요청 */
  now: string;
  ask: string;
  options: { label: string; note?: string }[];
  right: number;
  /** 맞힌 뒤에 알려 주는 말 */
  told: string;
  /** 고른 것이 왜 아닌지 */
  why(pick: number): string;
}

/** 바른 수와 헷갈릴 만한 수를 작은 것부터 놓는다. 겹치는 것과 음수는 뺀다. */
export function numbered(right: number, others: readonly number[], unit = ''): Pick<WalkStep, 'options' | 'right'> {
  const list = [...new Set([right, ...others.filter(value => value >= 0 && Number.isInteger(value))])].slice(0, 4).sort((a, b) => a - b);
  return { options: list.map(value => ({ label: value + unit })), right: list.indexOf(right) };
}
/** 정해 둔 차례대로 보여 주고 바른 것을 가리킨다. */
export const listed = (right: string, all: readonly (string | readonly [string, string])[]): Pick<WalkStep, 'options' | 'right'> => {
  const options = all.map(item => typeof item === 'string' ? { label: item } : { label: item[0], note: item[1] });
  return { options, right: options.findIndex(option => option.label === right) };
};
