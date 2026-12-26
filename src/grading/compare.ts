import { normalizeOutput } from './normalize';

export interface Difference {
  line: number;
  /** 줄 안에서 몇 번째 값인지. 0이면 값은 같고 띄어쓰기만 다르다. */
  token: number;
  mine: string;
  model: string;
}

const split = (line: string) => line.split(/\s+/).filter(Boolean);
// 긴 값 하나에서는 처음 달라지는 글자 근처만 남긴다.
function clip(value: string, other: string) {
  if (value.length <= 80) return value;
  let at = 0;
  while (at < value.length && value[at] === other[at]) at++;
  const from = Math.max(0, Math.min(at, value.length) - 40);
  return (from ? '…' : '') + value.slice(from, from + 80) + (from + 80 < value.length ? '…' : '');
}
function excerpt(tokens: string[], at: number, other = '') {
  const from = Math.max(0, at - 4);
  const shown = tokens.slice(from, at + 5).map((value, i) => from + i === at ? `[${clip(value, other)}]` : value.length > 20 ? value.slice(0, 20) + '…' : value);
  if (at >= tokens.length) shown.push('(없음)');
  return [...(from ? ['…'] : []), ...shown, ...(at + 5 < tokens.length ? ['…'] : [])].join(' ');
}

/** 채점과 같은 기준으로 두 출력을 견줘 처음 달라지는 곳을 찾는다. 같으면 undefined다. */
export function firstDifference(mine: string, model: string): Difference | undefined {
  const a = normalizeOutput(mine).split('\n');
  const b = normalizeOutput(model).split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === b[i]) continue;
    const x = split(a[i] ?? '');
    const y = split(b[i] ?? '');
    let at = 0;
    while (at < Math.max(x.length, y.length) && x[at] === y[at]) at++;
    if (at === x.length && at === y.length) {
      const show = (line = '') => clip(line.replace(/ /g, '␣').replace(/\t/g, '⇥'), '') || '(빈 줄)';
      return { line: i + 1, token: 0, mine: show(a[i]), model: show(b[i]) };
    }
    return { line: i + 1, token: at + 1, mine: excerpt(x, at, y[at]), model: excerpt(y, at, x[at]) };
  }
  return undefined;
}
