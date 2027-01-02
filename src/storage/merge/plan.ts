import { mergeReading } from '../../learning/reading/records';
import { isFixed, mergeFixes, type FixBook } from '../../learning/fix/records';
import { mergeHands, tracedAt } from '../../learning/hand/records';
import type { ExamBook } from '../../learning/exam/records';
import { emptyWeek, mergeWeek, seedWeek } from '../../learning/week/log';
import { mergeToday, type TodayBook } from '../../learning/today';
import { bookSize, cleanTitle, createBook, limits as bookLimits, type Block, type Textbook } from '../../textbook/records';
import { baseSize, createBase, isSample, setupOf } from '../../sql/bases';
import { cleanName, sqlLimits, type SqlBase } from '../../sql/records';
import type { FileNode, Project, WorkspaceSession } from '../../types/ide';
import { mergeFiles, newest, same, stamp, type Added, type Choice, type Difference, type MergedFiles, type Pick } from './files';
import { mergeAnswers, mergeCases, mergeDaily, mergeExams, mergeNotebook, mergeOwn, mergeProgress } from './records';

export interface MergeSide {
  projects: Project[];
  files: FileNode[];
  /** v1 백업에는 없다. */
  session?: Partial<WorkspaceSession>;
  textbooks: Textbook[];
  databases: SqlBase[];
}
export interface Merged {
  projects: Project[];
  files: FileNode[];
  session: WorkspaceSession;
  /** 바뀐 것이 있을 때만 있다. */
  textbooks?: Textbook[];
  databases?: SqlBase[];
  differences: Difference[];
  added: Added[];
  /** 묻지 않고 합치는 학습 기록 */
  records: { name: string; text: string }[];
  /** 넣지 못한 것과 그 까닭 */
  notes: string[];
  touched: MergedFiles['touched'];
  dropped: MergedFiles['dropped'];
  /** 백업에서 들어올 것이 하나도 없다. */
  nothing: boolean;
}
const tag = () => Math.random().toString(36).slice(2, 9);

const blockText = (block: Block) => (block.type === 'text' ? block.text : block.type === 'code' ? [block.name, block.code, block.output].filter(Boolean).join('\n') : block.type === 'scene' ? `[실행 장면] ${block.scene.file} ${block.scene.step}단계 ${block.caption}` : block.type === 'figure' ? `[그림] ${block.caption}` : '[빈 필기장]') + (block.ink?.length ? `\n[필기 ${block.ink.length}획]` : '');
const bookText = (book: Textbook) => [book.title, ...book.blocks.map(blockText)].join('\n\n');
const copyTitle = (title: string, limit: number) => title.slice(0, limit - 5) + ' (백업)';

function mergeBooks(mine: readonly Textbook[], theirs: readonly Textbook[], pick: Pick, now: number) {
  const differences: Difference[] = [], added: Added[] = [], notes: string[] = [];
  let books = [...mine], changed = false;
  const body = ({ title, blocks }: Textbook) => ({ title, blocks });
  const insert = (book: Textbook) => {
    const reason = books.length >= bookLimits.books ? `교재는 ${bookLimits.books}권까지 둘 수 있습니다.` : books.reduce((sum, item) => sum + bookSize(item), bookSize(book)) > bookLimits.total ? '교재에 쓰는 공간이 모자랍니다.' : undefined;
    if (reason) notes.push(`${book.title} · ${reason}`); else { books = [...books, book]; changed = true; }
  };
  for (const book of theirs) {
    const old = mine.find(item => item.id === book.id), key = 'book:' + book.id;
    if (!old) { added.push({ key, kind: 'book', group: '내 교재', title: book.title }); if (pick(key, 'theirs') !== 'skip') insert(book); continue; }
    if (same(body(old), body(book))) continue;
    const choice = newest(old.updatedAt, book.updatedAt);
    differences.push({ key, kind: 'book', title: old.title, where: '내 교재', mineAt: old.updatedAt, theirsAt: book.updatedAt, ...choice, mine: bookText(old), theirs: bookText(book), both: true });
    const answer = pick(key, choice.suggest);
    const next = answer === 'theirs' ? { ...book, updatedAt: stamp(book.updatedAt, old.updatedAt, now) } : { ...old, updatedAt: stamp(old.updatedAt, book.updatedAt, now) }, list = books.map(item => item === old ? next : item);
    if (list.reduce((sum, item) => sum + bookSize(item), 0) > bookLimits.total) notes.push(`${book.title} · 교재에 쓰는 공간이 모자랍니다.`); else { books = list; changed = true; }
    if (answer === 'both') { const title = cleanTitle(copyTitle(book.title, bookLimits.title)); if (!books.some(item => item.title === title && same(item.blocks, book.blocks))) insert({ ...createBook(title, now), createdAt: book.createdAt, updatedAt: book.updatedAt, blocks: book.blocks }); }
  }
  return { books, changed, differences, added, notes };
}
function mergeBases(mine: readonly SqlBase[], theirs: readonly SqlBase[], pick: Pick, now: number) {
  const differences: Difference[] = [], added: Added[] = [], notes: string[] = [];
  let bases = [...mine], changed = false;
  const insert = (base: SqlBase) => {
    const reason = !isSample(base.id) && bases.filter(item => !isSample(item.id)).length >= sqlLimits.bases ? `데이터베이스는 ${sqlLimits.bases}개까지 둘 수 있습니다.` : bases.reduce((sum, item) => sum + baseSize(item), baseSize(base)) > sqlLimits.total ? 'SQL 실습에 쓰는 공간이 모자랍니다.' : undefined;
    if (reason) notes.push(`${base.title} · ${reason}`); else { bases = [...bases, base]; changed = true; }
  };
  for (const base of theirs) {
    const old = mine.find(item => item.id === base.id), key = 'base:' + base.id;
    if (!old) { added.push({ key, kind: 'base', group: 'SQL 실습', title: base.title }); if (pick(key, 'theirs') !== 'skip') insert(base); continue; }
    // 보관한 질의는 묻지 않고 모은다. 쓰던 질의는 이 기기의 것을 둔다.
    const saved = [...old.saved, ...base.saved.filter(item => !old.saved.some(mineItem => mineItem.sql === item.sql)).map(item => old.saved.some(mineItem => mineItem.id === item.id) ? { ...item, id: tag() } : item)].slice(0, sqlLimits.saved);
    let next: SqlBase = saved.length === old.saved.length ? old : { ...old, saved };
    if (old.title !== base.title || setupOf(old) !== setupOf(base)) {
      const choice = newest(old.updatedAt, base.updatedAt);
      differences.push({ key, kind: 'base', title: old.title, where: 'SQL 데이터베이스', mineAt: old.updatedAt, theirsAt: base.updatedAt, ...choice, mine: `-- ${old.title}\n${setupOf(old)}`, theirs: `-- ${base.title}\n${setupOf(base)}`, both: true });
      const answer = pick(key, choice.suggest);
      if (answer === 'theirs') { const { now: _, ...rest } = next; next = { ...rest, title: base.title, script: base.script, ...(base.now === undefined ? {} : { now: base.now }), updatedAt: stamp(base.updatedAt, old.updatedAt, now) }; }
      else next = { ...next, updatedAt: stamp(old.updatedAt, base.updatedAt, now) };
      if (answer === 'both') { const title = cleanName(copyTitle(base.title, sqlLimits.title)); if (!bases.some(item => item.title === title && setupOf(item) === setupOf(base))) insert({ ...createBase(title, setupOf(base), now), updatedAt: base.updatedAt }); }
    }
    if (next !== old) { bases = bases.map(item => item === old ? next : item); changed = true; }
  }
  return { bases, changed, differences, added, notes };
}

/** 합치면서 번호가 바뀐 내 문제는 시험 결과와 복습 기록에서도 새 번호로 고친다. */
const renameExams = (book: ExamBook | undefined, renamed: ReadonlyMap<string, string>): ExamBook | undefined => !book || !renamed.size ? book
  : { ...book, results: book.results.map(result => { const items = result.items.map(item => ({ ...item, id: renamed.get(item.id) ?? item.id })); return new Set(items.map(item => item.id)).size === items.length ? { ...result, items } : result; }) };
const renameToday = (book: TodayBook | undefined, renamed: ReadonlyMap<string, string>): TodayBook | undefined => {
  if (!book || !renamed.size) return book;
  const next = (key: string) => key.startsWith('bank:') ? 'bank:' + (renamed.get(key.slice(5)) ?? key.slice(5)) : key, { today } = book;
  if (new Set(Object.keys(book.cards).map(next)).size !== Object.keys(book.cards).length || (today && new Set(today.keys.map(next)).size !== today.keys.length)) return book;
  return { ...book, cards: Object.fromEntries(Object.entries(book.cards).map(([key, card]) => [next(key), card])), ...(today ? { today: { ...today, keys: today.keys.map(next), done: today.done.map(next) } } : {}) };
};

/** 백업을 이 기기의 작업에 합친 결과를 만든다. 고르지 않은 것은 제안을 따른다. 저장은 하지 않는다. */
export function mergeWorkspace(mine: MergeSide & { session: WorkspaceSession }, theirs: MergeSide, choices: Readonly<Record<string, Choice>> = {}, now = Date.now()): Merged {
  const pick: Pick = (key, otherwise) => choices[key] ?? otherwise, newId = () => `file_${now}_${tag()}`;
  const old = mine.session, from = theirs.session ?? {}, own = mergeOwn(old.ownProblems, from.ownProblems, pick, now);
  // 번호를 바꾼 문제의 풀이 파일은 백업 쪽 이름을 함께 바꾸어 다른 문제에 이어지지 않게 한다.
  const rename = (name: string) => { const found = /^(MY-\d{4})(?=[_.])/.exec(name), next = found && own.renamed.get(found[1]); return next ? next + name.slice(found![1].length) : name; };
  const files = mergeFiles(mine, theirs, pick, now, newId, own.renamed.size ? rename : undefined), books = mergeBooks(mine.textbooks, theirs.textbooks, pick, now), bases = mergeBases(mine.databases, theirs.databases, pick, now);
  const learningProgress = mergeProgress(old.learningProgress, from.learningProgress), dailyLog = mergeDaily(old.dailyLog, from.dailyLog), notebook = mergeNotebook(old.notebook, from.notebook);
  const grammar = mergeAnswers(old.grammar, from.grammar), sql = mergeAnswers(old.sql, from.sql), theory = mergeAnswers(old.theory, from.theory), exams = mergeExams(old.exams, renameExams(from.exams, own.renamed)), review = mergeToday(old.review, renameToday(from.review, own.renamed)), readings = mergeReading(old.readings, from.readings), fixes = mergeFixes(old.fixes, from.fixes), hands = mergeHands(old.hands, from.hands), testCases = mergeCases(old.testCases ?? [], from.testCases ?? [], newId);
  // 한쪽에만 주간 기록이 있으면 다른 쪽의 지난날은 남은 기록에서 되살려 함께 모은다.
  const week = old.week || from.week ? mergeWeek(old.week ?? seedWeek(old, emptyWeek.since), from.week ?? seedWeek(from, emptyWeek.since)) : undefined;
  const session: WorkspaceSession = { ...old, testCases, ...(learningProgress ? { learningProgress } : {}), ...(dailyLog ? { dailyLog } : {}), ...(notebook ? { notebook } : {}), ...(grammar ? { grammar } : {}), ...(sql ? { sql } : {}), ...(theory ? { theory } : {}), ...(exams ? { exams } : {}), ...(own.book ? { ownProblems: own.book } : {}), ...(review ? { review } : {}), ...(readings ? { readings } : {}), ...(fixes ? { fixes } : {}), ...(hands ? { hands } : {}), ...(week ? { week } : {}) };

  const records: Merged['records'] = [], tell = (name: string, before: unknown, after: unknown, text: string) => { if (!same(before, after)) records.push({ name, text }); };
  const done = (progress = learningProgress) => Object.values(progress?.topics ?? {}).reduce((sum, topic) => sum + Object.keys(topic.completed).length, 0), solved = (book = grammar) => Object.values(book?.answers ?? {}).filter(answer => answer.solvedAt).length;
  const grew = (before: number, after: number, what: string, to: string, rest: string) => after > before ? `${what} ${before}에서 ${after}${to} 늘어납니다.` : rest;
  const steps = (progress?: typeof learningProgress) => Object.values(progress?.topics ?? {}).reduce((sum, topic) => sum + Object.keys(topic.completed).length, 0), right = (book?: typeof grammar) => Object.values(book?.answers ?? {}).filter(answer => answer.solvedAt).length;
  tell('학습 진도', old.learningProgress, learningProgress, grew(steps(old.learningProgress), steps(learningProgress), '완료한 활동이', '개로', '주제마다 나중에 본 자리를 씁니다.'));
  tell('목표와 일별 기록', old.dailyLog, dailyLog, grew(Object.keys(old.dailyLog?.days ?? {}).length, Object.keys(dailyLog?.days ?? {}).length, '기록한 날이', '일로', '같은 날의 기록을 모읍니다.'));
  tell('오답 노트', old.notebook, notebook, grew(old.notebook?.entries.length ?? 0, notebook?.entries.length ?? 0, '문제가', '개로', '문제마다 나중 기록을 씁니다.'));
  tell('문법 문제', old.grammar, grammar, grew(right(old.grammar), right(grammar), '맞힌 문제가', '개로', '문제마다 나중 결과를 씁니다.'));
  tell('SQL 문제', old.sql, sql, grew(right(old.sql), right(sql), '맞힌 문제가', '개로', '문제마다 나중 결과를 씁니다.'));
  tell('CS 이론', old.theory, theory, grew(right(old.theory), right(theory), '맞힌 문제가', '개로', '문제마다 나중 결과를 씁니다.'));
  tell('모의시험', old.exams?.results ?? [], exams?.results ?? [], grew(old.exams?.results.length ?? 0, exams?.results.length ?? 0, '결과가', '개로', '최근 시험부터 남깁니다.'));
  tell('코드 읽기 시험', old.readings?.results ?? [], readings?.results ?? [], grew(old.readings?.results.length ?? 0, readings?.results.length ?? 0, '결과가', '개로', '최근 시험부터 남깁니다.'));
  const mended = (book?: FixBook) => Object.values(book?.items ?? {}).filter(isFixed).length;
  tell('틀린 풀이 고치기', old.fixes, fixes, grew(mended(old.fixes), mended(fixes), '고친 풀이가', '개로', '문제마다 먼저 해낸 때를 남깁니다.'));
  tell('손으로 추적하기', old.hands, hands, grew(tracedAt(old.hands).length, tracedAt(hands).length, '맞힌 문제가', '개로', '문제마다 먼저 해낸 때를 남깁니다.'));
  tell('오늘의 복습', old.review, review, grew(Object.keys(old.review?.cards ?? {}).length, Object.keys(review?.cards ?? {}).length, '기록한 문제가', '개로', '문제마다 나중에 푼 결과를 씁니다.'));
  tell('주간 학습 기록', old.week, week, grew(Object.keys(old.week?.days ?? {}).length, Object.keys(week?.days ?? {}).length, '기록한 날이', '일로', '날마다 주제별로 많이 푼 쪽을 씁니다.'));
  tell('테스트 케이스', old.testCases ?? [], testCases, grew(old.testCases?.length ?? 0, testCases.length, '테스트가', '개로', '두 기기의 것을 모읍니다.'));
  const differences = [...files.differences, ...own.differences, ...books.differences, ...bases.differences], added = [...files.added, ...own.added, ...books.added, ...bases.added];
  return { projects: files.projects, files: files.files, session, ...(books.changed ? { textbooks: books.books } : {}), ...(bases.changed ? { databases: bases.bases } : {}),
    differences, added, records, notes: [...own.notes, ...books.notes, ...bases.notes], touched: files.touched, dropped: files.dropped, nothing: !differences.length && !added.length && !records.length && !bases.changed };
}
