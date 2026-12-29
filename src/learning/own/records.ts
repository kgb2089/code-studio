import { allLanguages, languageName } from '../../engines/languages';
import type { Language } from '../../types/ide';
import { getLearningTopicById } from '../index';
import { levels, type CodingProblem, type Level } from '../problemBank';

export interface OwnTest { label: string; input: string; output: string }
/** 사용자가 적는 내용. 번호와 날짜는 저장할 때 붙인다. */
export interface OwnFields {
  title: string;
  level: Level;
  /** 고르지 않아도 된다. */
  topicId?: string;
  statement: string;
  input: string;
  output: string;
  samples: { input: string; output: string }[];
  hidden: OwnTest[];
  hint: string;
  answers: Partial<Record<Language, string>>;
  /** AI에게 받은 문제. 지문과 풀이가 어긋날 수 있어 화면에 알린다. */
  from?: 'ai';
}
export interface OwnProblem extends OwnFields { id: string; createdAt: number; updatedAt: number }
export interface OwnBook {
  version: 1;
  /** 지금까지 붙인 가장 큰 번호. 지운 번호를 다시 쓰면 옛 풀이 파일이 다른 문제에 이어진다. */
  count: number;
  problems: OwnProblem[];
  /** 저장하지 않고 닫은 문제. id가 있으면 고치던 문제다. */
  draft?: { id?: string; fields: OwnFields };
}

export const limits = { problems: 100, samples: 5, hidden: 20, title: 60, label: 60, statement: 5000, rule: 2000, hint: 2000, test: 20000, answer: 20000, total: 600000, number: 9999 } as const;
export const emptyOwn: OwnBook = { version: 1, count: 0, problems: [] };
export const blankFields = (): OwnFields => ({ title: '', level: '입문', statement: '', input: '', output: '', samples: [{ input: '', output: '' }], hidden: [], hint: '', answers: {} });

/** 저장할 모양으로 다듬는다. 보이지 않는 제어 문자는 받은 파일에 숨어 들어올 수 있어 뺀다. */
const tidy = (text: string) => text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '');
const block = (text: string) => tidy(text).replace(/[ \t]+$/gm, '').replace(/\n+$/, '');
export function cleanFields(fields: OwnFields): OwnFields {
  const { topicId, answers } = fields, kept = allLanguages.filter(lang => answers[lang]?.trim());
  return {
    title: tidy(fields.title).replace(/\s+/g, ' ').trim(), level: fields.level, ...(topicId && getLearningTopicById(topicId) ? { topicId } : {}),
    statement: block(fields.statement).trim(), input: block(fields.input).trim(), output: block(fields.output).trim(),
    samples: fields.samples.map(({ input, output }) => ({ input: block(input), output: block(output) })),
    hidden: fields.hidden.map(({ label, input, output }) => ({ label: tidy(label).replace(/\s+/g, ' ').trim(), input: block(input), output: block(output) })),
    hint: block(fields.hint).trim(), answers: Object.fromEntries(kept.map(lang => [lang, tidy(answers[lang]!).trimEnd() + '\n'])),
    ...(fields.from === 'ai' ? { from: fields.from } : {}),
  };
}
export const testName = (index: number, samples: number) => index < samples ? `예시 ${index + 1}` : `숨겨진 테스트 ${index - samples + 1}`;

export interface OwnIssue { at: string; message: string }
/** 저장하지 못하는 까닭. at은 고칠 칸의 이름이다. */
export function issuesOf(raw: OwnFields): OwnIssue[] {
  const fields = cleanFields(raw), issues: OwnIssue[] = [];
  const add = (at: string, message: string) => issues.push({ at, message });
  const long = (at: string, name: string, text: string, max: number) => { if (text.length > max) add(at, `${name}은 ${max.toLocaleString('en-US')}자까지 쓸 수 있습니다. 지금은 ${text.length.toLocaleString('en-US')}자입니다.`); };
  if (!fields.title) add('title', '제목을 적으세요.');
  if (!fields.statement) add('statement', '무엇을 구하는 문제인지 지문을 적으세요.');
  long('title', '제목', fields.title, limits.title); long('statement', '지문', fields.statement, limits.statement);
  long('input', '입력 설명', fields.input, limits.rule); long('output', '출력 설명', fields.output, limits.rule); long('hint', '힌트 글', fields.hint, limits.hint);
  if (!fields.samples.length) add('samples', '예시를 하나 이상 적으세요.');
  if (fields.samples.length > limits.samples) add('samples', `예시는 ${limits.samples}개까지 넣을 수 있습니다.`);
  if (fields.hidden.length > limits.hidden) add('hidden', `숨겨진 테스트는 ${limits.hidden}개까지 넣을 수 있습니다.`);
  const answers = new Map<string, { output: string; name: string }>();
  [...fields.samples, ...fields.hidden].forEach(({ input, output }, i) => {
    const name = testName(i, fields.samples.length), at = `test-${i}`;
    // 빈 출력을 정답으로 두면 아무것도 출력하지 않는 코드가 통과한다.
    if (!output.trim()) add(at, `${name}의 기대 출력을 적으세요.`);
    long(at, `${name}의 입력`, input, limits.test); long(at, `${name}의 출력`, output, limits.test);
    const before = answers.get(input);
    if (before && output.trim() && before.output.trim() && before.output !== output) add(at, `${before.name}와 입력이 같은데 ${name}의 출력이 다릅니다.`);
    if (!before) answers.set(input, { output, name });
  });
  fields.hidden.forEach(({ label }, i) => long(`test-${fields.samples.length + i}`, `${testName(i, 0)}의 이름`, label, limits.label));
  for (const lang of allLanguages) long(`answer-${lang}`, `${languageName(lang)} 풀이 글`, fields.answers[lang] ?? '', limits.answer);
  return issues;
}

const sizeOf = (problems: readonly OwnProblem[]) => JSON.stringify(problems).length;
/** 새 문제를 넣을 자리가 없으면 그 까닭을 돌려준다. */
export function fullReason(problems: readonly OwnProblem[], count: number): string | undefined {
  if (problems.length > limits.problems) return `내 문제는 ${limits.problems}개까지 저장할 수 있습니다. 쓰지 않는 문제를 내보낸 뒤 지우세요.`;
  if (count > limits.number) return '문제 번호를 모두 썼습니다.';
  if (sizeOf(problems) > limits.total) return '내 문제를 저장할 공간이 모자랍니다. 긴 테스트를 줄이거나 쓰지 않는 문제를 내보낸 뒤 지우세요.';
}
const without = (book: OwnBook): OwnBook => { const { draft: _, ...rest } = book; return rest; };
const numbered = (n: number) => `MY-${String(n).padStart(4, '0')}`;

/** 새 문제들을 뒤에 넣거나 있던 문제를 바꾼다. 넣을 수 없으면 reason만 돌려준다. */
export function addOwn(book: OwnBook = emptyOwn, list: readonly OwnFields[], now = Date.now()): { book?: OwnBook; ids: string[]; reason?: string } {
  const added = list.map((fields, i): OwnProblem => ({ ...cleanFields(fields), id: numbered(book.count + 1 + i), createdAt: now, updatedAt: now }));
  const problems = [...book.problems, ...added], count = book.count + added.length, reason = fullReason(problems, count);
  return reason ? { ids: [], reason } : { book: { ...book, count, problems }, ids: added.map(problem => problem.id) };
}
export function saveOwn(book: OwnBook = emptyOwn, id: string | undefined, fields: OwnFields, now = Date.now()): { book?: OwnBook; ids: string[]; reason?: string } {
  // 고치는 동안 지워진 문제는 새 문제로 저장한다.
  if (!id || !book.problems.some(problem => problem.id === id)) return addOwn(without(book), [fields], now);
  const problems = book.problems.map(problem => problem.id === id ? { ...cleanFields(fields), id, createdAt: problem.createdAt, updatedAt: now } : problem);
  const reason = fullReason(problems, book.count);
  return reason ? { ids: [], reason } : { book: { ...without(book), problems }, ids: [id] };
}
export const removeOwn = (book: OwnBook | undefined, id: string): OwnBook | undefined => book && {
  ...(book.draft?.id === id ? without(book) : book), problems: book.problems.filter(problem => problem.id !== id),
};
export const keepDraft = (book: OwnBook = emptyOwn, draft?: OwnBook['draft']): OwnBook => draft ? { ...book, draft } : without(book);
export const fieldsOf = ({ id: _, createdAt: _c, updatedAt: _u, ...fields }: OwnProblem): OwnFields => fields;

/** 문제은행과 같은 화면과 채점기로 다룰 수 있게 바꾼다. */
export const toProblem = (own: OwnProblem): CodingProblem => ({
  id: own.id, title: own.title, level: own.level, concept: '내 문제', topicId: own.topicId ?? '', tags: [],
  statement: own.statement, input: own.input || '입력 형식은 예시를 보고 확인하세요.', output: own.output || '출력 형식은 예시를 보고 확인하세요.', samples: own.samples, own,
});

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === 'string';
const time = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x > 0 && x <= 8640000000000000;
/** 모양만 확인한다. 길이와 빠진 내용은 issuesOf가 알려 준다. */
export function readFields(raw: unknown): OwnFields | undefined {
  if (!object(raw)) return;
  const { title, level, topicId, statement, input = '', output = '', samples, hidden = [], hint = '', answers = {} } = raw;
  if (![title, statement, input, output, hint].every(text) || !levels.includes(level as Level) || !Array.isArray(samples) || !Array.isArray(hidden) || !object(answers)
    || (topicId !== undefined && !text(topicId)) || ![...samples, ...hidden].every(test => object(test) && text(test.input) && text(test.output) && (test.label === undefined || text(test.label)))
    || !allLanguages.map(lang => answers[lang]).every(code => code === undefined || text(code))) return;
  return {
    title, level, ...(topicId ? { topicId } : {}), statement, input, output, hint,
    samples: samples.map(test => ({ input: test.input, output: test.output })), hidden: hidden.map(test => ({ label: test.label ?? '', input: test.input, output: test.output })),
    answers: Object.fromEntries(allLanguages.flatMap(lang => answers[lang] ? [[lang, answers[lang]]] : [])), ...(raw.from === 'ai' ? { from: 'ai' } : {}),
  } as OwnFields;
}
function readProblem(raw: unknown): OwnProblem | undefined {
  const fields = readFields(raw);
  if (!fields || issuesOf(fields).length) return;
  const { id, createdAt, updatedAt } = raw as Record<string, unknown>;
  return text(id) && /^MY-\d{4}$/.test(id) && time(createdAt) && time(updatedAt) ? { ...cleanFields(fields), id, createdAt, updatedAt } : undefined;
}
/** 기기 사본에서는 읽을 수 있는 문제를 살리고, 전체 복원에서는 손상된 자료로 교체하기 전에 멈춘다. */
export function readOwn(raw: unknown, strict = false): OwnBook | undefined {
  if (raw === undefined) return;
  const invalid = () => { if (strict) throw new Error('백업의 내 문제를 확인하세요.'); };
  if (!object(raw) || raw.version !== 1 || !Array.isArray(raw.problems)) { invalid(); return; }
  const seen = new Set<string>(), problems: OwnProblem[] = [];
  for (const item of raw.problems) { const problem = readProblem(item); if (problem && !seen.has(problem.id)) { seen.add(problem.id); problems.push(problem); } }
  const highest = Math.max(0, ...problems.map(problem => Number(problem.id.slice(3)))), { count } = raw;
  const counted = typeof count === 'number' && Number.isSafeInteger(count) && count >= highest && count <= limits.number;
  if (problems.length !== raw.problems.length || !counted || fullReason(problems, highest)) invalid();
  const draft = object(raw.draft) ? readFields(raw.draft.fields) : undefined, id = object(raw.draft) && text(raw.draft.id) && seen.has(raw.draft.id) ? raw.draft.id : undefined;
  return { version: 1, count: counted ? count : highest, problems, ...(draft ? { draft: { ...(id ? { id } : {}), fields: draft } } : {}) };
}
/** 쓰다 만 문제는 백업에 넣지 않는다. */
export const portableOwn = (book: OwnBook | undefined) => book && without(book);
/** 백업의 문제로 바꾸되 번호는 거꾸로 돌리지 않고, 지금 쓰던 문제는 남긴다. */
export function restoreOwn(imported: OwnBook | undefined, now: OwnBook | undefined): OwnBook | undefined {
  if (!imported) return now;
  const draft = now?.draft;
  return { ...without(imported), count: Math.max(imported.count, now?.count ?? 0), ...(draft ? { draft: draft.id && !imported.problems.some(problem => problem.id === draft.id) ? { fields: draft.fields } : draft } : {}) };
}
