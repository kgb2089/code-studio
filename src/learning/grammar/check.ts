import { firstDifference } from '../../grading/compare';
import { normalizeOutput } from '../../grading/normalize';
import type { BlankQuestion, Question, WriteQuestion } from './types';

export interface Snippet { code: string; stdin: string; output: string }

/** iPad 키보드는 곧은따옴표를 둥근따옴표로, 빼기 두 개를 긴 줄표로 바꾸기도 한다. */
export const plainText = (value: string) => value.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2014/g, '--').replace(/\u00a0/g, ' ');

export const sameOutput = (mine: string, expected: string) => normalizeOutput(plainText(mine)) === normalizeOutput(expected);

/** 답을 말하지 않고 처음 달라진 줄만 알려 준다. */
export function wrongLine(mine: string, expected: string): string {
  const at = firstDifference(plainText(mine), expected);
  const lines = normalizeOutput(expected).split('\n').length, own = normalizeOutput(mine) ? normalizeOutput(plainText(mine)).split('\n').length : 0;
  if (own !== lines) return `출력은 모두 ${lines}줄입니다. 지금은 ${own}줄을 적었습니다.`;
  return at?.token === 0 ? `${at.line}번째 줄의 띄어쓰기가 다릅니다.` : `${at?.line ?? 1}번째 줄이 다릅니다.`;
}

export const blankCount = (code: string) => new Set([...code.matchAll(/\[\[(\d+)\]\]/g)].map(match => match[1])).size;
export const fillBlanks = (code: string, answers: readonly string[]) => code.replace(/\[\[(\d+)\]\]/g, (_, n) => answers[Number(n) - 1] ?? '');

// 띄어쓰기만 다른 답은 같은 답으로 본다. 따옴표 안의 띄어쓰기는 그대로 견준다.
const tidy = (value: string) => plainText(value).trim().split(/("[^"]*"|'[^']*')/).map((part, i) => i % 2 ? part
  : part.replace(/\s+/g, ' ').replace(/ ?([^\w\s가-힣]) ?/g, '$1')).join('');

/** 적어 둔 답과 같은지 본다. 하나라도 다르면 실행해서 정한다. */
export const knownBlanks = (question: BlankQuestion, answers: readonly string[]) =>
  question.answers.map((accepted, i) => accepted.some(answer => tidy(answer) === tidy(answers[i] ?? '')));

/** 빈칸을 채운 코드와, 값이나 입력만 바꾼 실행들. 모두 바라는 출력이 나와야 맞는 답이다. */
export function blankRuns(question: BlankQuestion, answers: readonly string[]): Snippet[] {
  const filled = answers.map(plainText);
  const run = (code: string, output: string, stdin = question.input ?? '') => ({ code: fillBlanks(code, filled), stdin, output });
  return [run(question.code, question.output),
    ...question.variants.map(other => 'input' in other ? run(question.code, other.output, other.input) : run(question.code.replace(other.from, other.to), other.output))];
}
export const writeRuns = (question: WriteQuestion, code: string): Snippet[] =>
  question.tests.map(({ input, output }) => ({ code, stdin: input, output }));

/** 답을 본 뒤 실제 엔진으로 확인할 코드 */
export function proofRuns(question: Question): (Snippet & { title: string })[] {
  const stdin = question.form === 'write' ? '' : question.input ?? '';
  switch (question.form) {
    case 'output': return [{ title: '실행한 결과', code: question.code, stdin, output: question.output }];
    case 'blank': return [{ title: '빈칸을 채워 실행한 결과', code: fillBlanks(question.code, question.answers.map(list => list[0])), stdin, output: question.output }];
    case 'bug': return [
      { title: '고치기 전', code: question.code, stdin, output: 'output' in question.actual ? question.actual.output : question.actual.error },
      { title: '고친 뒤', code: question.fixed, stdin, output: question.output }];
    case 'write': return [];
  }
}
