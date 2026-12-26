import { describe, expect, it } from 'vitest';
import { blankRuns, sameOutput, writeRuns, type Snippet } from '../src/learning/grammar/check';
import { grammarLoaders, grammarTopics, languageOf, topicOf } from '../src/learning/grammar/topics';
import type { Form, Question } from '../src/learning/grammar/types';
import { runSnippet, useSnippetEngines } from './fixtures/snippetRunner';

// 학습자가 쓸 만한 다른 답은 인정하고, 흔한 오답은 걸러 내는지 실제 엔진으로 확인한다.
useSnippetEngines();
const questions = async (id: string) => (await grammarLoaders[id]()).default.questions;
const find = async (id: string) => (await questions(topicOf(id)!.id)).find(question => question.id === id)!;
async function passes(question: Question, answer: string | string[]) {
  const runs: Snippet[] = question.form === 'blank' ? blankRuns(question, answer as string[]) : question.form === 'write' ? writeRuns(question, answer as string) : [];
  expect(runs.length).toBeGreaterThan(1);
  for (const run of runs) {
    const result = await runSnippet(languageOf(question.id), run.code, run.stdin);
    if (!result.ok || !sameOutput(result.stdout, run.output)) return false;
  }
  return true;
}
const full = grammarTopics.filter(topic => topic.count === 10);
const order: Form[] = ['output', 'output', 'output', 'blank', 'blank', 'bug', 'bug', 'write', 'write', 'write'];

describe('열 문제를 갖춘 주제', () => {
  it('출력 3, 빈칸 2, 틀린 곳 2, 코드 작성 3으로 이루어지고 쉬운 문제부터 어려운 문제까지 있다', async () => {
    expect(full.length).toBeGreaterThan(2);
    for (const { id } of full) {
      const list = await questions(id);
      expect(list.map(question => question.form), id).toEqual(order);
      expect(list.map(question => question.id), id).toEqual(order.map((_, i) => `${id}${String(i + 1).padStart(2, '0')}`));
      const levels = list.map(question => question.level);
      expect(levels.filter(level => level === '입문').length, id).toBeGreaterThanOrEqual(2); expect(levels.filter(level => level === '기초').length, id).toBeGreaterThanOrEqual(3); expect(levels, id).toContain('중급');
    }
  });
  it('제목과 코드가 서로 겹치지 않고, 힌트에 정답 출력을 적지 않는다', async () => {
    const list = (await Promise.all(grammarTopics.filter(topic => topic.count).map(topic => questions(topic.id)))).flat();
    for (const language of ['python', 'c']) { const titles = list.filter(question => languageOf(question.id) === language).map(question => question.title); expect(new Set(titles).size).toBe(titles.length); }
    const codes = list.map(question => question.form === 'write' ? question.solution : question.code); expect(new Set(codes).size).toBe(codes.length);
    for (const question of list) if (question.form === 'output' && question.output.length > 3) expect(question.hint, question.id).not.toContain(question.output);
  });
});

type Case = [id: string, answer: string | string[], right: boolean];
const two = 'a = int(input())\nb = int(input())\n';
const cases: Record<string, Case[]> = {
  '변수와 자료형': [
    ['PY-0104', ['float'], false], ['PY-0104', ['eval'], true], ['PY-0104', ['str'], false],
    ['PY-0105', ['"나"', '"다"'], false], ['PY-0105', ['third', 'second'], false], ['PY-0105', ['(second)', 'third'], true],
    ['PY-0108', 'a = input()\nb = input()\na = b\nb = a\nprint(a, b)', false], ['PY-0108', 'a = input()\nb = input()\nkeep = a\na = b\nb = keep\nprint(a, b)', true],
    ['PY-0109', two + 'print(a + b, a + b)', false], ['PY-0109', two + 'print(a + b, str(a) + str(b))', true], ['PY-0109', 'a = input()\nb = input()\nprint(a + b, int(a) + int(b))', false],
    ['PY-0110', 'd = input()\nr = input()\nprint(str(int(float(d)) * int(r)) + "원")', false], ['PY-0110', 'd = float(input())\nr = int(input())\nprint(int(d * r), "원")', false],
    ['PY-0110', 'd = float(input())\nr = int(input())\nprint(f"{int(d * r)}원")', true], ['PY-0110', 'd = float(input())\nr = int(input())\nprint(str(round(d * r)) + "원")', false],
  ],
  '입력과 출력': [
    ['PY-0204', ['float', 'split()'], false], ['PY-0204', ['int', 'split'], false], ['PY-0204', ['lambda s: int(s)', 'split()'], true],
    ['PY-0205', ['sep', 'end'], false], ['PY-0205', ['end', 'end'], false],
    ['PY-0208', 'name = input()\nage = int(input())\nprint(name, "님은 내년에", age + 1, "살입니다.")', false], ['PY-0208', 'name = input()\nage = int(input()) + 1\nprint(name + "님은 내년에 " + str(age) + "살입니다.")', true],
    ['PY-0209', 'y, m, d = input().split()\nprint(y, m, d, sep="-")', false], ['PY-0209', 'y, m, d = input().split()\nprint(f"{y}-0{m}-0{d}")', false], ['PY-0209', 'y, m, d = input().split()\nprint(y, m.zfill(2), d.zfill(2), sep="-")', true],
    ['PY-0210', 'item = input()\np, c = map(int, input().split())\nprint(item, "x", c)\nprint(f"합계 {p * c}원")', false], ['PY-0210', 'item = input()\np, c = map(int, input().split())\nprint(item, "x", c)\nprint("합계 " + format(p * c, ",") + "원")', true],
  ],
  연산자: [
    ['PY-0304', ['/', '%'], false], ['PY-0304', ['%', '//'], false], ['PY-0304', ['//', '- minutes *'], true],
    ['PY-0305', ['<', '<='], false], ['PY-0305', ['<=', '<'], false], ['PY-0305', ['<= age or', '<='], false], ['PY-0305', ['<= age and', '<='], true],
    ['PY-0308', 'n = int(input())\nprint(n % 2 == 0 or n % 3 != 0)', false], ['PY-0308', 'n = int(input())\nprint(n % 2 == 0 and not n % 3 == 0)', true], ['PY-0308', 'n = int(input())\nprint(n % 2 == 0 and n % 6 != 0)', true],
    ['PY-0309', 'n = int(input())\nprint(n // 100 + n % 100 + n % 10)', false], ['PY-0309', 's = input()\nprint(int(s[0]) + int(s[1]) + int(s[2]))', true],
    ['PY-0310', 'p, s = map(int, input().split())\nprint(p // s + 1, (p // s + 1) * s - p)', false], ['PY-0310', 'p, s = map(int, input().split())\nprint(-(-p // s), -p % s)', true], ['PY-0310', 'p, s = map(int, input().split())\nb = p // s + (p % s > 0)\nprint(b, b * s - p)', true],
  ],
};
describe('다른 풀이와 흔한 오답', () => {
  it.each(Object.entries(cases))('%s', async (_, list) => {
    for (const [id, answer, right] of list) expect(await passes(await find(id), answer), `${id} ${answer}`).toBe(right);
  }, 120000);
  it('빈칸은 입력을 바꾼 실행에서도 맞아야 한다', async () => {
    const question = await find('PY-0204'); if (question.form !== 'blank') throw new Error();
    expect(blankRuns(question, ['int', 'split()']).map(({ stdin, output }) => [stdin, output])).toEqual([['3 5\n', '8'], ['10 -4\n', '6']]);
    expect(await passes({ ...question, code: 'line = input()\nprint([[1]][[2]])' }, ['8', ''])).toBe(false);
  });
});
