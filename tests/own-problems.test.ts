import { describe, expect, it } from 'vitest';
import type { RunSnippets } from '../src/learning/exam/grade';
import { gradeExamProblem } from '../src/learning/exam/grade';
import { hiddenTests } from '../src/learning/hiddenCases';
import { modelAnswer } from '../src/learning/modelAnswers';
import { tryAnswer } from '../src/learning/own/check';
import { fileFormat, problemFile, readProblemFile } from '../src/learning/own/exchange';
import { addOwn, blankFields, cleanFields, emptyOwn, fieldsOf, issuesOf, keepDraft, limits, portableOwn, readOwn, removeOwn, restoreOwn, saveOwn, toProblem, type OwnBook, type OwnFields } from '../src/learning/own/records';
import { problemOfFile, sampleCases, starterCode } from '../src/learning/problemSolve';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult } from '../src/types/ide';
import { runInput, useInputEngines } from './fixtures/inputRunner';

useInputEngines();
const now = 1_800_000_000_000;
const double = (more: Partial<OwnFields> = {}): OwnFields => ({
  ...blankFields(), title: '두 배', statement: '수 하나의 두 배를 구하세요.', samples: [{ input: '3', output: '6' }], hidden: [{ label: '0인 경우', input: '0', output: '0' }, { label: '', input: '-4', output: '-8' }],
  hint: '더하기로도 됩니다.', answers: { python: 'print(int(input()) * 2)\n', c: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    printf("%d\\n", n * 2);\n    return 0;\n}\n' }, ...more,
});
const book = (...list: OwnFields[]) => addOwn(undefined, list.length ? list : [double()], now).book!;
const at = (fields: OwnFields) => issuesOf(fields).map(issue => issue.at);

describe('저장', () => {
  it('번호를 차례로 붙이고 지운 번호를 다시 쓰지 않는다', () => {
    const first = addOwn(undefined, [double(), double({ title: '둘째' })], now); expect(first.ids).toEqual(['MY-0001', 'MY-0002']);
    const removed = removeOwn(first.book, 'MY-0002')!; expect(removed.problems).toHaveLength(1);
    const next = saveOwn(removed, undefined, double({ title: '셋째' }), now + 5); expect(next.ids).toEqual(['MY-0003']);
    const edited = saveOwn(next.book, 'MY-0001', double({ title: ' 고친  제목 ' }), now + 9).book!; expect(edited.problems[0]).toMatchObject({ id: 'MY-0001', title: '고친 제목', createdAt: now, updatedAt: now + 9 }); expect(edited.count).toBe(3);
    expect(saveOwn(removed, 'MY-0002', double()).ids).toEqual(['MY-0003']); expect(removeOwn(undefined, 'MY-0001')).toBeUndefined();
  });
  it('자리가 모자라면 까닭을 알리고 바꾸지 않는다', () => {
    const many = addOwn(undefined, Array.from({ length: limits.problems }, (_, i) => double({ title: `${i}` })), now).book!;
    expect(addOwn(many, [double()])).toMatchObject({ ids: [], reason: expect.stringContaining('100개') }); expect(addOwn(many, [double()]).book).toBeUndefined();
    const huge = double({ hidden: Array.from({ length: 20 }, (_, i) => ({ label: '', input: `${i} `.padEnd(19000, 'x'), output: '1'.repeat(19000) })) });
    expect(issuesOf(huge)).toEqual([]); expect(addOwn(undefined, [huge]).reason).toContain('공간'); expect(addOwn({ ...emptyOwn, count: limits.number }, [double()]).reason).toContain('번호');
  });
  it('쓰다 만 문제를 기억했다가 저장하면 지운다', () => {
    const kept = keepDraft(book(), { id: 'MY-0001', fields: double({ title: '쓰는 중' }) }); expect(kept.draft!.fields.title).toBe('쓰는 중');
    expect(saveOwn(kept, 'MY-0001', kept.draft!.fields).book!.draft).toBeUndefined(); expect(saveOwn(kept, undefined, double()).book!.draft).toBeUndefined(); expect(keepDraft(kept).draft).toBeUndefined(); expect(removeOwn(kept, 'MY-0001')!.draft).toBeUndefined();
    expect(keepDraft(undefined, { fields: blankFields() })).toMatchObject({ count: 0, problems: [] });
  });
  it('줄 끝과 제어 문자를 다듬고, 다시 다듬어도 같다', () => {
    const clean = cleanFields(double({ title: '줄\n바꿈\u202e', topicId: 'x', samples: [{ input: '1 2  \r\n3\r\n\r\n', output: '6 \n' }], answers: { python: 'print(1)\r\n\r\n', c: '  \n' } }));
    expect(clean).toMatchObject({ title: '줄 바꿈', samples: [{ input: '1 2\n3', output: '6' }], answers: { python: 'print(1)\n' } }); expect(clean.topicId).toBeUndefined(); expect(clean.answers.c).toBeUndefined(); expect(cleanFields(clean)).toEqual(clean);
    expect(cleanFields(double({ samples: [{ input: '\n  a', output: '  b' }] })).samples).toEqual([{ input: '\n  a', output: '  b' }]);
  });
});

describe('빠진 곳 찾기', () => {
  it('제목, 지문과 기대 출력이 있어야 한다', () => {
    expect(issuesOf(double())).toEqual([]); expect(at(blankFields())).toEqual(['title', 'statement', 'test-0']);
    expect(at(double({ samples: [] }))).toEqual(['samples']); expect(at(double({ hidden: [{ label: '', input: '1', output: ' \n' }] }))).toEqual(['test-1']); expect(at(double({ samples: [{ input: '', output: '1' }] }))).toEqual([]);
  });
  it('길이와 개수, 서로 어긋난 테스트를 알려 준다', () => {
    expect(at(double({ title: '가'.repeat(61), statement: '가'.repeat(5001), hint: '가'.repeat(2001), answers: { c: 'x'.repeat(20001) } }))).toEqual(['title', 'statement', 'hint', 'answer-c']);
    expect(at(double({ samples: Array(6).fill({ input: '1', output: '2' }) }))).toEqual(['samples']); expect(at(double({ hidden: Array(21).fill({ label: '', input: '1', output: '2' }) }))).toEqual(['hidden']);
    expect(issuesOf(double({ hidden: [{ label: '', input: '3 ', output: '7' }] }))).toEqual([{ at: 'test-1', message: '예시 1와 입력이 같은데 숨겨진 테스트 1의 출력이 다릅니다.' }]);
  });
});

describe('문제은행과 같은 채점', () => {
  const problem = toProblem(book().problems[0]);
  it('풀이 파일, 예시와 숨겨진 테스트로 이어진다', () => {
    expect(problemOfFile('MY-0001.py', [problem])).toEqual({ problem, language: 'python' }); expect(problemOfFile('MY-0001_다른풀이.c', [problem])!.language).toBe('c'); expect(problemOfFile('MY-0001.py')).toBeUndefined();
    expect(sampleCases(problem)).toHaveLength(1); expect(hiddenTests(problem).map(test => [test.label, test.make().expectedOutput])).toEqual([['0인 경우', '0'], ['테스트 2', '-8']]);
    expect(modelAnswer(problem, 'python')).toBe('print(int(input()) * 2)\n'); expect(problem.input).toContain('예시를 보고');
  });
  const run: RunSnippets = async (language, snippets, until) => {
    const results: ExecutionResult[] = [];
    for (const [i, { code, stdin }] of snippets.entries()) { const result = await runInput(language, code, stdin); results.push(result); if (until?.(result, i)) break; }
    return results;
  };
  it.each(['python', 'c'] as const)('%s · 실제 엔진으로 채점하고 풀이로 빈 출력을 채운다', async language => {
    const right = await gradeExamProblem(problem, modelAnswer(problem, language), language, run); expect(right).toMatchObject({ passed: 3, total: 3 }); expect(right!.trouble).toBeUndefined();
    const start = await runInput(language, starterCode(problem, language), ''); expect(start.ok, start.stderr).toBe(true); expect(start.compileOutput ?? '').toBe('');
    const blank = double({ hidden: [{ label: '', input: '50', output: '' }, { label: '', input: '7', output: '15' }] });
    const filled = (await tryAnswer(blank, language, run, true))!; expect(filled.checked.map(item => item.state)).toEqual(['pass', 'filled', 'different']); expect(filled.fields.hidden.map(test => test.output)).toEqual(['100', '15']); expect(filled.checked[2].actual).toBe('14');
    expect((await tryAnswer(blank, language, run))!.fields).toEqual(blank);
    const broken = (await tryAnswer(double({ answers: { [language]: language === 'python' ? 'print(1 / 0)' : 'int main(void) { return x; }' } }), language, run))!; expect(broken.checked[0]).toMatchObject({ state: 'error', message: language === 'python' ? '실행하다가 오류가 났습니다.' : '컴파일하지 못했습니다.' }); expect(broken.checked).toHaveLength(language === 'python' ? 3 : 1); expect(broken.stderr).not.toBe('');
  }, 60000);
  it('출력이 없으면 채우지 않고, 실행하지 못하면 결과를 만들지 않는다', async () => {
    const quiet: RunSnippets = async (_, snippets) => snippets.map(() => ({ language: 'python', ok: true, stdout: '\n', stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1 }));
    expect((await tryAnswer(double({ samples: [{ input: '1', output: '' }] }), 'python', quiet, true))!.checked[0]).toMatchObject({ state: 'error', message: '아무것도 출력하지 않았습니다.' }); expect(await tryAnswer(double(), 'python', async () => undefined)).toBeUndefined(); expect(await tryAnswer(double(), 'python', async () => [])).toBeUndefined();
  });
});

describe('문제 파일', () => {
  const mine = book(double(), double({ title: '셋/넷 & 다섯?', topicId: 'algo-dp' })).problems;
  it('내보낸 파일을 다른 기기에서 그대로 받는다', () => {
    const { name, text } = problemFile(mine, true); expect(name).toBe('내문제_2개.json'); expect(text).not.toContain('MY-0001');
    const got = readProblemFile('\ufeff' + text, []); expect(got.map(item => item.fields)).toEqual(mine.map(fieldsOf)); expect(got.every(item => !item.same)).toBe(true);
    expect(problemFile([mine[1]], false).name).toBe('내문제_셋_넷_다섯.json'); expect(problemFile([{ ...mine[0], title: '?!' }], false).name).toBe('내문제_MY-0001.json');
    const plain = problemFile([mine[0]], false).text; expect(plain).not.toContain('answers'); expect(readProblemFile(plain, [])[0].fields!.answers).toEqual({}); expect(readProblemFile(plain, mine)[0].same).toBe('MY-0001');
  });
  it('문제 파일이 아니면 까닭을 알려 준다', () => {
    const cases: [string, string][] = [['{"format"', '읽을 수 없습니다'], ['[]', '문제 파일이 아닙니다'], ['null', '문제 파일이 아닙니다'], ['{"problems":[]}', '문제 파일이 아닙니다'], ['{"format":"code-studio-all-v2"}', '백업 파일입니다'], ['{"format":"code-studio-problems-v2","problems":[1]}', '업데이트'], [`{"format":"${fileFormat}","problems":[]}`, '문제가 없습니다'], [`{"format":"${fileFormat}","problems":[${Array(101).fill(1)}]}`, '100개']];
    for (const [source, reason] of cases) expect(() => readProblemFile(source, []), source.slice(0, 40)).toThrow(reason);
  });
  it('문제마다 검사해 맞는 것만 받는다', () => {
    const good = JSON.parse(JSON.stringify(double())), list = [good, good, { ...good, level: '고급' }, { ...good, samples: [{ input: 1, output: '2' }] }, { ...good, title: '빈 답', samples: [{ input: '1', output: '' }] }, { ...good, title: '모르는 항목', topicId: 'ds-none', __proto__: { x: 1 }, extra: '<script>' }, 7, { ...good, answers: { python: 3 } }];
    const got = readProblemFile(JSON.stringify({ format: fileFormat, problems: list }), []);
    expect(got.map(item => !!item.fields)).toEqual([true, false, false, false, false, true, false, false]); expect(got[1].reason).toContain('같은 문제'); expect(got[4]).toMatchObject({ title: '빈 답', reason: '예시 1의 기대 출력을 적으세요.' }); expect(got[5].fields).not.toHaveProperty('extra'); expect(got[5].fields!.topicId).toBeUndefined(); expect(got[6].title).toBe('7번째 문제');
  });
});

describe('백업', () => {
  const save = (ownProblems?: OwnBook) => { const data = createInitialData(); return serializeBackup(data.projects, data.files, { settings: DEFAULT_SETTINGS, session: { ...data.session, ...(ownProblems ? { ownProblems } : {}) }, layout: { sidebarWidth: 240, rightPanelWidth: 380, bottomHeight: 220, portraitVizHeight: 280, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false } } as never); };
  const draft = { id: 'MY-0001', fields: double({ title: '쓰는 중' }) }, writing = keepDraft(book(), draft);
  it('기기에서는 쓰던 문제까지, 백업에서는 저장한 문제만 읽는다', () => {
    expect(readOwn(JSON.parse(JSON.stringify(writing)), true)).toEqual(writing); expect(readOwn({ ...writing, draft: { id: 'MY-0009', fields: blankFields() } })!.draft).toEqual({ fields: blankFields() }); expect(readOwn({ ...writing, draft: 3 })!.draft).toBeUndefined();
    expect(parseWorkspace(save(writing)).extras!.session.ownProblems).toEqual(book()); expect(parseWorkspace(save()).extras!.session.ownProblems).toBeUndefined(); expect(portableOwn(undefined)).toBeUndefined();
  });
  it('손상된 문제는 기기에서 빼고 전체 복원에서는 멈춘다', () => {
    const raw = () => JSON.parse(JSON.stringify(book(double(), double({ title: '둘째' }))));
    const broken: [string, (data: any) => void, number][] = [['버전', d => { d.version = 2; }, -1], ['번호', d => { d.problems[0].id = 'CS-101'; }, 1], ['겹친 번호', d => { d.problems[1].id = 'MY-0001'; }, 1], ['빈 출력', d => { d.problems[0].samples[0].output = ''; }, 1], ['날짜', d => { d.problems[0].createdAt = 'x'; }, 1], ['횟수', d => { d.count = 1; }, 2], ['난이도', d => { d.problems[1].level = 1; }, 1]];
    for (const [name, damage, left] of broken) { const data = raw(); damage(data); expect(() => readOwn(data, true), name).toThrow('내 문제'); expect(readOwn(data)?.problems.length ?? -1, name).toBe(left); }
    const data = raw(); data.count = 1; expect(readOwn(data)!.count).toBe(2); const file = JSON.parse(save(book())); file.session.ownProblems.problems[0].title = ''; expect(() => parseWorkspace(JSON.stringify(file))).toThrow('내 문제');
  });
  it('복원하면 백업의 문제로 바꾸고 쓰던 문제와 번호는 지킨다', () => {
    expect(restoreOwn(undefined, writing)).toBe(writing); expect(restoreOwn(book(), undefined)).toEqual(book()); expect(restoreOwn(book(), { ...writing, count: 7 })).toEqual({ ...book(), count: 7, draft }); expect(restoreOwn({ version: 1, count: 0, problems: [] }, writing)!.draft).toEqual({ fields: draft.fields });
  });
});
