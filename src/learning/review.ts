import type { StudyLanguage as Language } from '../types/ide';
import { parseBag, type Bag } from './knapsack';
import { memoryExamples } from './memory';
import { predictionLesson } from './prediction';
import { fibEntries } from './recursionPrediction';
import { variables, validAnswer } from './fibUpdatePrediction';

export type Problem = { lang: Language } & (
  | { kind: 'memory'; example: string; variant: boolean; index: number }
  | { kind: 'factorial'; n: number }
  | { kind: 'fib'; n: number; target: number }
  | { kind: 'update'; n: number; index: number }
  | { kind: 'bag'; input: string; index: number }
);

export interface Mistake {
  problem: Problem;
  answers: string[];
  missed: boolean[];
  count: number;
  wrongAt: number;
  solvedAt?: number;
}
export interface Notebook { version: 1; entries: Mistake[] }
export const emptyNotebook: Notebook = { version: 1, entries: [] };
export const maxNotes = 200;
export const relations = ['같은 대상', '다른 대상'];
export const bagChoices = ['A · 담지 않기', 'B · 담기'];

export function bagInput({ cap, items }: Bag) {
  return 'cap ' + cap + ' | ' + items.map(item => item.w + ':' + item.v).join(', ');
}

// 필드 순서와 화면 문구에 독립적인 문제 식별자. 배낭은 검증한 숫자로만 다시 만든다.
export function problemId(p: Problem) {
  const prefix = p.lang + '/' + p.kind + '/';
  switch (p.kind) {
    case 'memory': return prefix + [p.example, Number(p.variant), p.index].join('/');
    case 'factorial': return prefix + p.n;
    case 'fib': return prefix + p.n + '/' + p.target;
    case 'update': return prefix + p.n + '/' + p.index;
    case 'bag': return prefix + p.input + '/' + p.index;
  }
}

export function describe(p: Problem) {
  switch (p.kind) {
    case 'memory': {
      const example = memoryExamples.find(e => e.id === p.example)!;
      const q = predictionLesson(p.lang, example, p.variant).questions[p.index];
      return { title: example.title + (p.variant ? ' 응용' : '') + ' · ' + q.line + '행', labels: [...q.labels, q.relation] };
    }
    case 'factorial':
      return { title: '팩토리얼(' + p.n + ')', labels: Array.from({length: Math.max(p.n, 1)}, (_, i) =>
        ['#' + (i+1) + ' 진입 인자', '#' + (i+1) + ' 반환값']).flat() };
    case 'fib':
      return { title: 'fib(' + p.n + ') 호출 · ' + (p.target < 0 ? '전체' : 'fib(' + p.target + ')만'),
        labels: fibEntries(p.n).filter(e => p.target < 0 || e.argument === p.target)
          .flatMap(e => ['#' + e.number + ' 부모 번호', '#' + e.number + ' 복귀 순번']) };
    case 'update':
      return { title: 'fib(' + p.n + ') 갱신 · i = ' + (p.index + 2), labels: [...variables] };
    case 'bag': {
      const {cap} = parseBag(p.input)!;
      const item = Math.floor(p.index / (cap+1)) + 1;
      return { title: '배낭 · 물건 #' + item + ' · 용량 ' + (cap - p.index % (cap+1)), labels: ['선택'] };
    }
  }
}

// 정답만 제출한 새 문제는 만들지 않는다. 해결해도 이전 오답은 복습할 수 있다.
export function gradeNote(book: Notebook, problem: Problem, answers: string[], matches: boolean[], now: number): Notebook {
  const id = problemId(problem);
  const previous = book.entries.find(e => problemId(e.problem) === id);
  const correct = matches.every(Boolean);
  if (correct && (!previous || previous.solvedAt)) return book;
  if (!previous && book.entries.length >= maxNotes) return book;
  const entry: Mistake = correct ? { ...previous!, solvedAt: now } : {
    problem, answers, missed: matches.map(match => !match), wrongAt: now, count: Math.min(Number.MAX_SAFE_INTEGER, (previous?.count ?? 0) + 1),
  };
  return { version: 1, entries: [entry, ...book.entries.filter(e => e !== previous)] };
}

function object(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}
function integer(x: unknown, low: number, high: number): x is number {
  return typeof x === 'number' && Number.isSafeInteger(x) && x >= low && x <= high;
}
function readProblem(raw: unknown, answers: string[]): Problem | undefined {
  if (!object(raw)) return;
  const { kind, lang, n, example, variant, index, target, input } = raw;
  if (lang !== 'python' && lang !== 'c') return;
  switch (kind) {
    case 'memory': {
      const item = memoryExamples.find(e => e.id === example);
      if (!item || typeof variant !== 'boolean' || (item.id !== 'share' && variant)) return;
      const lesson = predictionLesson(lang, item, variant);
      if (!integer(index, 0, lesson.questions.length - 1) || !relations.includes(answers.at(-1)!)
        || !answers.slice(0,-1).every(a => lesson.choices.map(String).includes(a))) return;
      return { kind, lang, example: item.id, variant, index };
    }
    case 'factorial':
      if (integer(n,0,7) && answers.every(a => /^\d{1,4}$/.test(a))) return { kind, lang, n };
      return;
    case 'fib': {
      if (!integer(n,0,7) || !integer(target,-1,n)) return;
      const calls = fibEntries(n);
      if (target !== -1 && !calls.some(c => c.argument === target)) return;
      if (answers.every((a,i) => validAnswer(a) && integer(Number(a),i%2,calls.length))) return { kind, lang, n, target };
      return;
    }
    case 'update':
      if (integer(n,2,7) && integer(index,0,n-2) && answers.every(validAnswer)) return { kind, lang, n, index };
      return;
    case 'bag': {
      if (typeof input !== 'string' || input.length > 160 || !bagChoices.includes(answers[0])) return;
      const bag = parseBag(input);
      if (bag && bagInput(bag) === input && integer(index,0,bag.items.length * (bag.cap+1)-1)) return { kind, lang, input, index };
    }
  }
}
function readEntry(raw: unknown): Mistake | undefined {
  if (!object(raw)) return;
  const { answers, missed, count, wrongAt, solvedAt } = raw;
  if (!Array.isArray(answers) || !answers.length || answers.length > 82
    || !answers.every(a => typeof a === 'string' && a.length <= 16)
    || !Array.isArray(missed) || missed.length !== answers.length
    || !missed.every(v => typeof v === 'boolean') || !missed.some(Boolean)
    || !integer(count,1,Number.MAX_SAFE_INTEGER)
    || !integer(wrongAt,1,8640000000000000)
    || (solvedAt !== undefined && !integer(solvedAt,1,8640000000000000))) return;
  const problem = readProblem(raw.problem, answers);
  if (!problem || answers.length !== describe(problem).labels.length) return;
  return { problem, answers, missed, count, wrongAt, ...(solvedAt === undefined ? {} : {solvedAt}) };
}

// ZIP은 부분 복원하지 않는다. 로컬 사본에서는 읽을 수 있는 항목을 살린다.
export function readNotebook(raw: unknown, strict = false): Notebook {
  const invalid = () => {
    if (strict) throw new Error('백업의 오답 노트 형식, 문제 또는 답을 확인하세요.');
  };
  if (!object(raw) || raw.version !== 1 || !Array.isArray(raw.entries)) {
    invalid();
    return emptyNotebook;
  }
  if (raw.entries.length > maxNotes) invalid();
  const entries: Mistake[] = [];
  const seen = new Set<string>();
  for (const item of raw.entries.slice(0,maxNotes)) {
    const entry = readEntry(item);
    if (!entry || seen.has(problemId(entry.problem))) { invalid(); continue; }
    entries.push(entry);
    seen.add(problemId(entry.problem));
  }
  return { version: 1, entries };
}
