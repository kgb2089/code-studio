import type { DailyLog } from '../../learning/daily';
import { maxResults, type ExamBook } from '../../learning/exam/records';
import type { GrammarBook, GrammarRecord } from '../../learning/grammar/records';
import { fieldsOf, fullReason, type OwnBook, type OwnProblem } from '../../learning/own/records';
import type { LearningProgress } from '../../learning/progress';
import { maxNotes, problemId, type Mistake, type Notebook } from '../../learning/review';
import type { TestCase } from '../../types/ide';
import { newest, same, stamp, type Added, type Difference, type Pick } from './files';

/*
 * 학습 기록은 묻지 않고 합친다. 규칙은 하나다. 같은 백업을 두 번 합쳐도 결과가 달라지지 않는다.
 * 그래서 횟수는 더하지 않고 큰 쪽을 쓴다. 두 기기의 기록에 겹치는 부분이 얼마인지 알 수 없기 때문이다.
 */
export function mergeProgress(mine: LearningProgress | undefined, theirs: LearningProgress | undefined): LearningProgress | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const topics = { ...mine.topics };
  for (const [id, item] of Object.entries(theirs.topics)) {
    const old = topics[id];
    if (!old) { topics[id] = item; continue; }
    const completed = { ...old.completed };
    for (const [name, at] of Object.entries(item.completed) as [keyof typeof completed, number][]) completed[name] = Math.min(completed[name] ?? at, at);
    topics[id] = { ...(item.updatedAt > old.updatedAt ? item : old), completed };
  }
  const last = mine.lastTopicId ?? theirs.lastTopicId;
  return { version: 1, ...(last ? { lastTopicId: last } : {}), topics };
}
export function mergeDaily(mine: DailyLog | undefined, theirs: DailyLog | undefined): DailyLog | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const days = { ...mine.days };
  for (const [day, item] of Object.entries(theirs.days)) {
    const old = days[day];
    if (!old) { days[day] = item; continue; }
    const predictions = { ...old.predictions };
    for (const [kind, count] of Object.entries(item.predictions) as [keyof typeof predictions, number][]) predictions[kind] = Math.max(predictions[kind] ?? 0, count);
    days[day] = { completed: [...old.completed, ...item.completed.filter(key => !old.completed.includes(key))], predictions };
  }
  // 목표는 바꾼 날부터 이어지므로 섞으면 지금 목표가 달라진다. 이 기기의 것을 그대로 둔다.
  return { version: 1, goals: Object.keys(mine.goals).length ? mine.goals : theirs.goals, days };
}
const touchedAt = (entry: Mistake) => Math.max(entry.wrongAt, entry.solvedAt ?? 0);
export function mergeNotebook(mine: Notebook | undefined, theirs: Notebook | undefined): Notebook | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const entries = new Map(mine.entries.map(entry => [problemId(entry.problem), entry]));
  let changed = false;
  for (const entry of theirs.entries) {
    const id = problemId(entry.problem), old = entries.get(id), next = old ? { ...(touchedAt(entry) > touchedAt(old) ? entry : old), count: Math.max(old.count, entry.count) } : entry;
    if (old && same(old, next)) continue;
    entries.set(id, next); changed = true;
  }
  return changed ? { version: 1, entries: [...entries.values()].sort((a, b) => touchedAt(b) - touchedAt(a)).slice(0, maxNotes) } : mine;
}
function mergeAnswer(a: GrammarRecord, b: GrammarRecord): GrammarRecord {
  const { last, at } = b.at > a.at ? b : a, solvedAt = a.solvedAt && b.solvedAt ? Math.min(a.solvedAt, b.solvedAt) : a.solvedAt ?? b.solvedAt;
  const wrong = Math.max(a.wrong, b.wrong), tries = Math.max(a.tries, b.tries, wrong + Number(solvedAt !== undefined));
  return { tries, wrong, last, at, ...(solvedAt === undefined ? {} : { solvedAt }) };
}
/** 문법과 SQL의 문제 기록 */
export function mergeAnswers(mine: GrammarBook | undefined, theirs: GrammarBook | undefined): GrammarBook | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const read = { ...theirs.read, ...mine.read }, answers = { ...theirs.answers, ...mine.answers };
  for (const id of Object.keys(read)) if (mine.read[id] && theirs.read[id]) read[id] = Math.min(mine.read[id], theirs.read[id]);
  for (const id of Object.keys(answers)) if (mine.answers[id] && theirs.answers[id]) answers[id] = mergeAnswer(mine.answers[id], theirs.answers[id]);
  const last = mine.last ?? theirs.last;
  return { version: 1, ...(last ? { last } : {}), read, answers };
}
/** 시험은 시작한 시각으로 구분한다. 번호가 겹치면 백업의 시험에 새 번호를 붙인다. */
export function mergeExams(mine: ExamBook | undefined, theirs: ExamBook | undefined): ExamBook | undefined {
  if (!mine || !theirs) return mine ?? (theirs && { version: 1, count: theirs.count, results: theirs.results });
  const known = new Set(mine.results.map(result => result.startedAt)), recent = (a: { startedAt: number }, b: { startedAt: number }) => b.startedAt - a.startedAt;
  // 한도를 넘겨 빠질 결과에는 번호를 쓰지 않는다.
  const kept = [...mine.results, ...theirs.results.filter(result => !known.has(result.startedAt))].sort(recent).slice(0, maxResults), fresh = kept.filter(result => !known.has(result.startedAt)).reverse();
  if (!fresh.length) return { ...mine, count: Math.max(mine.count, theirs.count) };
  const numbers = new Set([...mine.results.map(result => result.no), ...(mine.current ? [mine.current.no] : [])]);
  let count = Math.max(mine.count, theirs.count);
  const placed = new Map(fresh.map(result => { const no = numbers.has(result.no) ? ++count : result.no; numbers.add(no); return [result, { ...result, no }]; }));
  return { ...mine, count, results: kept.map(result => placed.get(result) ?? result) };
}
export function mergeCases(mine: readonly TestCase[], theirs: readonly TestCase[], newId: () => string): TestCase[] {
  const body = ({ id: _, ...rest }: TestCase) => JSON.stringify(Object.entries(rest).filter(([, value]) => value !== undefined).sort()), known = new Set(mine.map(body)), ids = new Set(mine.map(item => item.id));
  return [...mine, ...theirs.filter(item => !known.has(body(item))).map(item => { let id = item.id; while (ids.has(id)) id = newId(); ids.add(id); return { ...item, id }; })];
}

/** 내 문제를 견주어 볼 글 */
export function ownText(problem: OwnProblem): string {
  const { title, level, statement, input, output, samples, hidden, hint, answers } = problem;
  return [title, level, statement, input && '입력\n' + input, output && '출력\n' + output, ...[...samples, ...hidden].map((test, i) => `테스트 ${i + 1}\n${test.input}\n→\n${test.output}`), hint && '힌트\n' + hint, answers.python && 'Python 풀이\n' + answers.python, answers.c && 'C17 풀이\n' + answers.c, answers.javascript && 'JavaScript 풀이\n' + answers.javascript].filter(Boolean).join('\n\n');
}
export interface MergedOwn { book?: OwnBook; differences: Difference[]; added: Added[]; /** 번호를 바꾼 문제. 풀이 파일의 이름도 함께 바꾼다. */ renamed: Map<string, string>; notes: string[] }
/** 번호가 같아도 만든 시각이 다르면 다른 문제다. 두 기기에서 따로 만든 문제에는 새 번호를 붙인다. */
export function mergeOwn(mine: OwnBook | undefined, theirs: OwnBook | undefined, pick: Pick, now: number): MergedOwn {
  const differences: Difference[] = [], added: Added[] = [], renamed = new Map<string, string>(), notes: string[] = [];
  if (!theirs?.problems.length) return { book: mine, differences, added, renamed, notes };
  let problems = [...mine?.problems ?? []], count = Math.max(mine?.count ?? 0, theirs.count);
  const paired = new Set<string>(), left: OwnProblem[] = [];
  // 앞서 합치면서 번호가 바뀐 문제는 만든 시각과 제목으로 찾는다.
  const mate = (problem: OwnProblem) => problems.find(item => !paired.has(item.id) && item.id === problem.id && item.createdAt === problem.createdAt) ?? problems.find(item => !paired.has(item.id) && item.createdAt === problem.createdAt && item.title === problem.title);
  const insert = (problem: OwnProblem) => {
    const taken = problems.some(item => item.id === problem.id), id = taken ? `MY-${String(count + 1).padStart(4, '0')}` : problem.id, next = [...problems, { ...problem, id }], reason = fullReason(next, taken ? count + 1 : count);
    if (reason) { notes.push(`${problem.title} · ${reason}`); return; }
    problems = next; if (taken) { count++; renamed.set(problem.id, id); }
  };
  for (const problem of theirs.problems) {
    const old = mate(problem);
    if (!old) { left.push(problem); continue; }
    paired.add(old.id); if (old.id !== problem.id) renamed.set(problem.id, old.id);
    if (same(fieldsOf(old), fieldsOf(problem))) continue;
    const key = 'own:' + problem.id, choice = newest(old.updatedAt, problem.updatedAt);
    differences.push({ key, kind: 'own', title: old.title, where: `내 문제 ${old.id}`, mineAt: old.updatedAt, theirsAt: problem.updatedAt, ...choice, mine: ownText(old), theirs: ownText(problem), both: false });
    const next = pick(key, choice.suggest) === 'theirs' ? { ...problem, id: old.id, updatedAt: stamp(problem.updatedAt, old.updatedAt, now) } : { ...old, updatedAt: stamp(old.updatedAt, problem.updatedAt, now) };
    const list = problems.map(item => item === old ? next : item), reason = fullReason(list, count);
    if (reason) notes.push(`${problem.title} · ${reason}`); else problems = list;
  }
  for (const problem of left) {
    const key = 'own:' + problem.id;
    added.push({ key, kind: 'own', group: '내 문제', title: problem.title });
    if (pick(key, 'theirs') !== 'skip') insert(problem);
  }
  return { book: { ...mine, version: 1, count, problems }, differences, added, renamed, notes };
}
