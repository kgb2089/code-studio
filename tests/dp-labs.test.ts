import { describe, expect, it } from 'vitest';
import { labsOf } from '../src/learning/labs';
import { lcsLab, runLcs } from '../src/learning/labs/lcs';
import { lisLab, runLis } from '../src/learning/labs/lis';
import { matrixLab, runMatrix } from '../src/learning/labs/matrix';
import { checkCode, checkSteps, random, read, useLabEngines } from './fixtures/labRunner';

useLabEngines();
const matrixModes = ['table', 'memo', 'plain'] as const;
const lisModes = ['pairs', 'tails'] as const;
const lcsModes = ['full', 'two', 'one'] as const;
const makeSizes = (seed: number) => { const next = random(seed), top = 3 + next(97); return Array.from({ length: 3 + next(5) }, () => 1 + next(top)).join(', '); };
const makeValues = (seed: number, limit = 14) => { const next = random(seed), range = 2 + next(40); return Array.from({ length: 1 + next(limit) }, () => next(range) - 8).join(', '); };
const makeTexts = (seed: number) => { const next = random(seed), letters = 1 + next(5); return [0, 1].map(() => Array.from({ length: 1 + next(8) }, () => 'ABab7'[next(letters)]).join('')).join(', '); };

it('세 실습의 입력을 읽고 잘못된 입력을 알려 준다', () => {
  expect(matrixLab.parse('10, 30 ,5')).toEqual([10, 30, 5]);
  for (const [raw, message] of [['', '빈 항목'], ['1, 0, 3', '0을'], ['1, 2, 100', '100'], ['1, 2', '3~7개'], ['1,2,3,4,5,6,7,8', '3~7개']]) expect(matrixLab.parse(raw)).toContain(message);
  expect(lisLab.parse('-3, 0, -0')).toEqual([-3, 0, 0]);
  for (const [raw, message] of [['1,,2', '빈 항목'], ['1.5', '1.5'], ['1000', '1000'], [Array(15).fill(1).join(','), '14개']]) expect(lisLab.parse(raw)).toContain(message);
  expect(lcsLab.parse(' AbC , 9')).toEqual(['AbC', '9']);
  for (const [raw, message] of [['ABC', '쉼표'], ['A,B,C', '쉼표'], ['A,', '빈 문자열'], ['A B, C', 'A B'], ['가, A', '가을'], ['ABCDEFGHI, A', 'ABCDEFGHI']]) expect(lcsLab.parse(raw)).toContain(message);
});

describe('행렬 곱셈 순서', () => {
  /** 이웃한 두 행렬을 곱하는 모든 순서를 직접 시도한다. */
  const every = (sizes: readonly number[]): number => sizes.length === 2 ? 0
    : Math.min(...sizes.slice(1, -1).map((size, i) => sizes[i] * size * sizes[i + 2] + every(sizes.filter((_, at) => at !== i + 1))));
  /** 화면에 적힌 묶음대로 곱했을 때의 횟수 */
  const priced = (order: string, sizes: readonly number[]) => {
    let sum = 0;
    const tokens = order.match(/\(|\)|A\d/g)!; let at = 0;
    const take = (): [number, number] => {
      const token = tokens[at++];
      if (token !== '(') { const i = Number(token.slice(1)); return [sizes[i - 1], sizes[i]]; }
      const [rows, middle] = take(), [same, columns] = take();
      expect(tokens[at++]).toBe(')'); expect(same).toBe(middle);
      sum += rows * middle * columns; return [rows, columns];
    };
    expect(take()).toEqual([sizes[0], sizes.at(-1)]);
    return sum;
  };
  it('임의의 크기 200개에서 모든 순서를 시도한 답과 같고 적힌 묶음이 그 횟수를 낸다', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const sizes = read(matrixLab, makeSizes(seed)), n = sizes.length - 1, best = every(sizes);
      const [table, memo, plain] = matrixModes.map(mode => runMatrix(sizes, mode));
      for (const run of [table, memo, plain]) expect(run.best).toBe(best);
      for (const run of [table, memo]) expect(priced(/order (.*\)) /.exec(run.output.at(-1)!)![1], sizes)).toBe(best);
      expect([table.stored, memo.stored, plain.stored]).toEqual([n * (n - 1) / 2, n * (n - 1) / 2, 0]);
      expect([table.tried, memo.tried]).toEqual([(n ** 3 - n) / 6, (n ** 3 - n) / 6]);
      expect(plain.calls).toBe(3 ** (n - 1));
    }
  });
  it('짧은 구간의 답과 나눈 곳을 차례로 남긴다', () => {
    expect(runMatrix([10, 90, 5, 50], 'table').output).toEqual(['1-2 cost 4500 split 1', '2-3 cost 22500 split 2', '1-3 cost 7000 split 2', 'best 7000 order ((A1 A2) A3) tried 4']);
    expect(runMatrix([10, 90, 5, 50], 'table').steps.at(-1)!.text).toContain('왼쪽부터 차례로 곱하면 7000번');
  });
});

describe('최장 증가 부분 수열', () => {
  it('임의의 수열 300개에서 모든 부분 수열을 확인한 길이와 같고 찾은 수열이 실제로 들어 있다', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const values = read(lisLab, makeValues(seed, 11));
      let best = 0;
      for (let mask = 1; mask < 1 << values.length; mask++) {
        const part = values.filter((_, i) => mask >> i & 1);
        if (part.length > best && part.every((value, i) => !i || part[i - 1] < value)) best = part.length;
      }
      for (const mode of lisModes) {
        const { found } = runLis(values, mode);
        expect(found, `${mode} ${values}`).toHaveLength(best);
        expect(found.every((value, i) => !i || found[i - 1] < value)).toBe(true);
        let at = -1;
        for (const value of found) { at = values.indexOf(value, at + 1); expect(at).toBeGreaterThanOrEqual(0); }
      }
    }
  });
  it('비교 횟수와 저장 칸을 풀이별로 센다', () => {
    expect(lisLab.compare!(read(lisLab, lisLab.examples[1].value)).rows.map(row => [row.values[0], row.values[2], row.values[3]])).toEqual([['10', '45', '20'], ['10', '19', '20']]);
    const last = lisLab.build(read(lisLab, lisLab.examples[2].value), 'tails');
    expect(last.output.slice(-2)).toEqual(['value 8 put 3 tails 1 7 8', 'length 3 values 3 7 8']);
    expect(last.steps.at(-1)!.text).toContain('끝 값 목록은 답의 수열과 다릅니다');
  });
});

describe('최장 공통 부분 수열', () => {
  const within = (part: string, text: string) => { let at = 0; for (const letter of text) if (letter === part[at]) at++; return at === part.length; };
  it('임의의 두 문자열 300개에서 모든 부분 수열을 확인한 길이와 같고 되찾은 글자가 양쪽에 있다', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const pair = read(lcsLab, makeTexts(seed)), [a, b] = pair;
      let best = 0;
      for (let mask = 1; mask < 1 << a.length; mask++) {
        const part = [...a].filter((_, i) => mask >> i & 1).join('');
        if (part.length > best && within(part, b)) best = part.length;
      }
      const [full, two, one] = lcsModes.map(mode => runLcs(pair, mode));
      expect([full.length, two.length, one.length]).toEqual([best, best, best]);
      expect(full.text).toHaveLength(best); expect(within(full.text!, a) && within(full.text!, b)).toBe(true);
      expect(two.output.slice(0, -1)).toEqual(full.output.slice(0, -1)); expect(one.output.slice(0, -1)).toEqual(full.output.slice(0, -1));
      expect([full.stored, two.stored, one.stored]).toEqual([(a.length + 1) * (b.length + 1), 2 * (b.length + 1), b.length + 2]);
    }
  });
  it('화면의 표도 저장하는 줄만 보여 준다', () => {
    const rows = (mode: string) => lcsLab.build(['ABCBDAB', 'BDCABA'], mode).steps.map(step => step.view.table!.rows.length);
    expect(new Set(rows('full'))).toEqual(new Set([8])); expect(Math.max(...rows('two'))).toBe(2); expect(new Set(rows('one'))).toEqual(new Set([1]));
    expect(lcsLab.compare!(['ABCBDAB', 'BDCABA']).rows.map(row => row.values)).toEqual([['4', '56', 'BCBA'], ['4', '14', '되찾을 수 없음'], ['4', '8', '되찾을 수 없음']]);
  });
});

describe('예측의 답', () => {
  it('행렬 · 나누는 곳과 저장한 값을 쓰는지가 다음 단계와 같다', () => {
    for (const mode of matrixModes) for (const raw of [...matrixLab.examples.map(e => e.value), ...Array.from({ length: 30 }, (_, i) => makeSizes(i + 400))]) {
      const steps = checkSteps(matrixLab, raw, mode);
      steps.forEach((step, i) => {
        if (!step.ask) return;
        const answer = step.ask.options[step.ask.answer], next = steps[i + 1].text;
        if (step.ask.question.includes('어디에서')) expect(next).toContain(`${answer}에서 나눕니다`);
        else expect(next).toMatch(answer === '저장한 값을 쓴다' ? /그대로 씁니다/ : /처음입니다/);
      });
    }
  });
  it('수열 · 길이와 들어갈 자리가 다음 단계와 같다', () => {
    for (const mode of lisModes) for (const raw of [...lisLab.examples.map(e => e.value), ...Array.from({ length: 60 }, (_, i) => makeValues(i + 400))]) {
      const steps = checkSteps(lisLab, raw, mode);
      steps.forEach((step, i) => {
        if (!step.ask) return;
        const answer = step.ask.options[step.ask.answer], next = steps[i + 1].text;
        expect(next).toContain(mode === 'pairs' ? `길이는 ${answer}입니다` : answer);
      });
    }
  });
  it('문자열 · 칸의 값이 다음 단계와 같다', () => {
    for (const mode of lcsModes) for (const raw of [...lcsLab.examples.map(e => e.value), ...Array.from({ length: 40 }, (_, i) => makeTexts(i + 400))]) {
      const steps = checkSteps(lcsLab, raw, mode);
      steps.forEach((step, i) => { if (step.ask) expect(steps[i + 1].text).toContain(`답은 ${step.ask.options[step.ask.answer]}입니다`); });
    }
  });
});

describe('Python과 C17 프로그램의 출력이 실습과 같다', () => {
  it.each(matrixModes)('행렬 곱셈 순서 · %s', async mode => {
    for (const raw of [...matrixLab.examples.map(e => e.value), '1, 1, 1, 1', '99, 99, 99, 99, 99, 99, 99', ...Array.from({ length: 5 }, (_, i) => makeSizes(i + 20))]) await checkCode(matrixLab, raw, mode);
  }, 60000);
  it.each(lisModes)('최장 증가 부분 수열 · %s', async mode => {
    for (const raw of [...lisLab.examples.map(e => e.value), '7', '5, 5, 5', '9, 4, -1', ...Array.from({ length: 5 }, (_, i) => makeValues(i + 20))]) await checkCode(lisLab, raw, mode);
  }, 60000);
  it.each(lcsModes)('최장 공통 부분 수열 · %s', async mode => {
    for (const raw of [...lcsLab.examples.map(e => e.value), 'A, A', 'AAAAAAAA, AAAAAAAA', ...Array.from({ length: 6 }, (_, i) => makeTexts(i + 20))]) await checkCode(lcsLab, raw, mode);
  }, 60000);
});

it('동적 계획법 주제에 세 실습을 붙인다', () => expect(labsOf('algo-dp')).toEqual([matrixLab, lisLab, lcsLab]));
