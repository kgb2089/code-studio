import { describe, expect, it } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { labsOf } from '../src/learning/labs';
import { hashLab, probe, runHash, type HashInput } from '../src/learning/labs/hash';
import { sameOutput } from '../src/learning/labs/types';
import { checkCode, checkSteps, random, read, useLabEngines } from './fixtures/labRunner';

useLabEngines();
const modes = hashLab.modes.map(mode => mode.id);
const make = (seed: number) => {
  const next = random(seed), size = 3 + next(11), range = 8 + next(60);
  const ops = Array.from({ length: 1 + next(16) }, () => ['', '', '', '?', '-'][next(5)] + next(range));
  return `size ${size} | ${ops.join(', ')}`;
};

describe('입력', () => {
  it('넣기, 찾기, 지우기를 구분하고 범위를 확인한다', () => {
    expect(hashLab.parse(' size 7 | 15, ?22 ,- 8 ')).toEqual({ size: 7, ops: [{ kind: 'insert', key: 15 }, { kind: 'find', key: 22 }, { kind: 'remove', key: 8 }] });
    for (const [raw, message] of [['15, 22', 'size 7'], ['size 2 | 1', '3~13'], ['size 14 | 1', '3~13'], ['size 7 | ', '빈 항목'], ['size 7 | 1,,2', '빈 항목'], ['size 7 | a', 'a을'], ['size 7 | 10000', '10000'],
      ['size 7 | ' + Array(17).fill(1).join(','), '16개']]) expect(hashLab.parse(raw)).toContain(message);
    for (const example of hashLab.examples) expect(typeof hashLab.parse(example.value)).toBe('object');
  });
});

describe('충돌 처리', () => {
  const lines = (raw: string, mode: string) => hashLab.build(read(hashLab, raw), mode).output;
  it('방법마다 다른 길로 같은 키를 저장한다', () => {
    const raw = 'size 7 | 15, 22, 8, ?8, ?36';
    expect(lines(raw, 'chain')).toEqual(['+15 bucket 1 compare 0 added', '+22 bucket 1 compare 1 added', '+8 bucket 1 compare 2 added', '?8 bucket 1 compare 3 found', '?36 bucket 1 compare 3 missing', 'table 0:. 1:15,22,8 2:. 3:. 4:. 5:. 6:.']);
    expect(lines(raw, 'linear')).toEqual(['+15 path 1 at 1', '+22 path 1 2 at 2', '+8 path 1 2 3 at 3', '?8 path 1 2 3 found', '?36 path 1 2 3 4 missing', 'table 0:. 1:15 2:22 3:8 4:. 5:. 6:.']);
    expect(lines(raw, 'quadratic').slice(2, 5)).toEqual(['+8 path 1 2 5 at 5', '?8 path 1 2 5 found', '?36 path 1 2 5 3 missing']);
    expect(lines(raw, 'double').slice(1, 3)).toEqual(['+22 path 1 6 at 6', '+8 path 1 4 at 4']);
  });
  it('지운 칸에 표시를 남겨 뒤에 밀려난 키를 계속 찾고, 그 칸을 다시 쓴다', () => {
    expect(lines('size 7 | 15, 22, 8, -22, ?8, 36, 36', 'linear')).toEqual(['+15 path 1 at 1', '+22 path 1 2 at 2', '+8 path 1 2 3 at 3', '-22 path 1 2 removed', '?8 path 1 2 3 found', '+36 path 1 2 3 4 at 2', '+36 path 1 2 exists', 'table 0:. 1:15 2:36 3:8 4:. 5:. 6:.']);
  });
  it('가득 찬 표와, 빈칸이 있어도 찾지 못하는 이차 조사를 구분한다', () => {
    expect(lines('size 3 | 1, 2, 3, 4', 'linear').slice(-2)).toEqual(['+4 path 1 2 0 full', 'table 0:3 1:1 2:2']);
    const stuck = lines('size 7 | 0, 1, 2, 4, 7', 'quadratic');
    expect(stuck.slice(-2)).toEqual(['+7 path 0 1 4 2 2 4 1 full', 'table 0:0 1:1 2:2 3:. 4:4 5:. 6:.']);
  });
  it('칸 수가 소수면 선형 조사와 이중 해싱은 모든 칸을 한 번씩 본다', () => {
    for (const size of [3, 5, 7, 11, 13]) for (let key = 0; key < 200; key++) for (const mode of ['linear', 'double'] as const) {
      expect(new Set(Array.from({ length: size }, (_, i) => probe(mode, key, i, size))).size).toBe(size);
    }
  });
  it.each(modes)('%s · 임의의 할 일에서 집합과 같은 답을 내고 횟수를 바르게 센다', mode => {
    for (let seed = 1; seed <= 300; seed++) {
      const raw = make(seed), input = read(hashLab, raw) as HashInput;
      const model = new Set<number>();
      const { output, looks, steps } = runHash(input, mode as never);
      input.ops.forEach(({ kind, key }, i) => {
        const line = output[i], had = model.has(key);
        if (kind === 'find') expect(line.endsWith(had ? 'found' : 'missing'), raw + line).toBe(true);
        else if (kind === 'remove') { expect(line.endsWith(had ? 'removed' : 'missing'), raw + line).toBe(true); model.delete(key); }
        else if (had) expect(line.endsWith('exists'), raw + line).toBe(true);
        else if (!line.endsWith('full')) model.add(key);
        expect(looks[i].count).toBe(mode === 'chain' ? Number(/compare (\d+)/.exec(line)![1]) : line.match(/path ([\d ]+?) (?=[a-z])/)![1].split(' ').length);
      });
      const kept = output.at(-1)!.split(' ').slice(1).flatMap(cell => cell.split(':')[1].split(',')).filter(text => /^\d+$/.test(text)).map(Number);
      expect(kept.sort((a, b) => a - b), raw).toEqual([...model].sort((a, b) => a - b));
      expect(steps.at(-1)!.view.facts![0][1]).toBe(`${model.size}개`);
    }
  });
});

describe.each(modes)('%s · 화면 단계와 실제 코드', mode => {
  it('단계마다 설명과 예측 문제를 갖추고 예측의 답이 다음 단계와 같다', () => {
    for (const raw of [...hashLab.examples.map(e => e.value), ...Array.from({ length: 40 }, (_, i) => make(i + 900))]) {
      const steps = checkSteps(hashLab, raw, mode);
      steps.forEach((step, i) => {
        if (!step.ask) return;
        const cells = steps[i + 1].view;
        const active = mode === 'chain' ? cells.lists!.rows.findIndex(row => row.tone) : Number(/(\d+)번 칸/.exec(steps[i + 1].text.split('=').pop()!)?.[1]);
        expect(step.ask.options[step.ask.answer], `${raw} ${steps[i + 1].text}`).toBe(active + '번');
      });
    }
  });
  it('Python과 C17 프로그램의 출력이 실습과 같다', async () => {
    for (const raw of [...hashLab.examples.map(e => e.value), 'size 3 | 1, 2, 3, 4, -2, 5, ?5', ...Array.from({ length: 6 }, (_, i) => make(i + 50))]) await checkCode(hashLab, raw, mode);
  }, 60000);
});

it('방법별로 살펴본 횟수를 할 일마다 더해 비교한다', () => {
  const table = hashLab.compare!(read(hashLab, 'size 7 | 15, 22, 8, ?8, -22'));
  expect(table.columns).toEqual(['넣기', '찾기', '지우기', '가장 긴 길']);
  expect(table.rows).toEqual([{ mode: 'chain', values: ['3', '3', '2', '3'] }, { mode: 'linear', values: ['6', '3', '2', '3'] }, { mode: 'quadratic', values: ['6', '3', '2', '3'] }, { mode: 'double', values: ['5', '2', '2', '2'] }]);
});

it('주제 28개와 진도 기록은 그대로 두고 관련 주제에만 붙인다', () => {
  expect(ALL_LEARNING_TOPICS).toHaveLength(28);
  expect(labsOf('ds-hash-table').map(lab => lab.id)).toEqual(['hash']);
  expect(labsOf('ds-array')).toEqual([]);
});

it('출력은 줄 끝 공백만 무시하고 비교한다', () => {
  expect(sameOutput('a \r\nb\n', ['a', 'b'])).toBe(true);
  expect([sameOutput('a\nb', ['a']), sameOutput('b\na', ['a', 'b'])]).toEqual([false, false]);
});
