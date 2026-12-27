import { gradeOutput } from '../../grading/grading';
import type { ExecutionResult, Language } from '../../types/ide';
import type { RunSnippets } from '../exam/grade';
import { limits, testName, type OwnFields } from './records';

export interface Checked { name: string; state: 'pass' | 'different' | 'filled' | 'error'; actual: string; message?: string }
const reasonOf = (result: ExecutionResult) => result.terminatedReason === 'compile_error' ? '컴파일하지 못했습니다.' : result.terminatedReason === 'timeout' ? '시간 제한을 넘었습니다.' : '실행하다가 오류가 났습니다.';

/** 적어 둔 풀이로 모든 테스트를 실행한다. fill이면 비어 있는 기대 출력을 실행한 결과로 채운다. */
export async function tryAnswer(fields: OwnFields, lang: Language, run: RunSnippets, fill = false): Promise<{ checked: Checked[]; fields: OwnFields; stderr: string } | undefined> {
  const code = fields.answers[lang] ?? '', tests = [...fields.samples, ...fields.hidden];
  const results = await run(lang, tests.map(({ input }) => ({ code, stdin: input })), result => result.terminatedReason === 'compile_error' || result.terminatedReason === 'timeout');
  if (!results?.length) return;
  const checked: Checked[] = [], outputs = tests.map(test => test.output);
  let stderr = '';
  results.forEach((result, i) => {
    const name = testName(i, fields.samples.length), actual = result.stdout.trimEnd(), bad = !result.ok || result.stdoutTruncated || actual.length > limits.test;
    if (bad) { stderr ||= result.stderr || result.compileOutput || ''; checked.push({ name, state: 'error', actual, message: result.ok ? '출력이 너무 깁니다.' : reasonOf(result) }); }
    else if (fill && !tests[i].output.trim()) { outputs[i] = actual; checked.push(actual ? { name, state: 'filled', actual } : { name, state: 'error', actual, message: '아무것도 출력하지 않았습니다.' }); }
    else checked.push({ name, state: gradeOutput({ id: name, name, input: tests[i].input, expectedOutput: tests[i].output }, result).status === 'pass' ? 'pass' : 'different', actual });
  });
  const with_ = <T extends { output: string }>(list: T[], from: number) => list.map((test, i) => ({ ...test, output: outputs[from + i] }));
  return { checked, stderr, fields: { ...fields, samples: with_(fields.samples, 0), hidden: with_(fields.hidden, fields.samples.length) } };
}
