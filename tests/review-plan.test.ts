import { expect, it } from 'vitest';
import { describe, emptyNotebook, gradeNote, maxNotes, problemId, readNotebook,
  type Mistake, type Notebook, type Problem } from '../src/learning/review';
import { reviewPlan } from '../src/learning/reviewPlan';

const factorial = (n: number): Problem => ({ kind:'factorial', lang:'python', n });
const memory: Problem = { kind:'memory', lang:'python', example:'share', variant:false, index:0 };
const fib: Problem = { kind:'fib', lang:'c', n:7, target:-1 };
const update: Problem = { kind:'update', lang:'python', n:4, index:1 };
const bag: Problem = { kind:'bag', lang:'c', input:'cap 3 | 1:3, 2:4', index:0 };

function mistake(problem: Problem, indices: number[], patch: Partial<Mistake> = {}): Mistake {
  const missed = describe(problem).labels.map((_, i) => indices.includes(i));
  return { problem, count:1, wrongAt:10, missed, answers:missed.map(() => '1'), ...patch };
}
const plan = (...entries: Mistake[]) => reviewPlan({version:1, entries});
const a = mistake(factorial(3), [1,3]);
const b = mistake(factorial(4), [5], {wrongAt:20});
const c = mistake(memory, [0,1], {wrongAt:30, count:10});

const fields: [Problem, number[], string[]][] = [
  [memory, [0,1], ['value']],
  [memory, [2], ['reference']],
  [{...memory, example:'return', lang:'c'}, [1], ['reference']],
  [{...memory, example:'return'}, [0,1], ['value','reference']],
  [{...memory, lang:'c', variant:true, index:2}, [0,2], ['value','reference']],
  [factorial(0), [0], ['argument']],
  [factorial(7), [1,3,13], ['result']],
  [factorial(3), [0,1,4], ['argument','result']],
  [fib, [0,2,80], ['parent']],
  [fib, [1,81], ['order']],
  [{...fib, target:2, n:4}, [0,3], ['parent','order']],
  [update, [0], ['total']],
  [update, [1], ['prev']],
  [update, [2], ['curr']],
  [update, [0,1,2], ['total','prev','curr']],
  [bag, [0], ['choice']],
];
it.each(fields)('최근 오답 칸만 개념으로 바꾼다 · %j · %j', (problem, indices, expected) => {
  const {picks, repeated} = plan(mistake(problem, indices));
  expect(picks[0].missed).toEqual(expected);
  expect(repeated).toEqual([]);
});
it('빈 노트와 해결만 있는 노트는 추천이 없다', () => {
  expect(plan()).toEqual({ open:0, repeated:[], picks:[] });
  expect(plan({...a, solvedAt:20})).toEqual(plan());
});
it('한 문제에서 41개 호출을 여러 번 틀려도 한 문제로 센다', () => {
  const result = plan(mistake(fib, Array.from({length:82}, (_,i)=>i), {count:Number.MAX_SAFE_INTEGER}));
  expect(result.repeated).toEqual([]);
  expect(result.picks[0].problems).toBe(1);
});
it('두 문제의 반환값 세 칸은 두 문제로 집계한다', () => {
  expect(plan(a,b).repeated).toEqual([['result',2]]);
});
it('언어가 다르면 문제를 구분하고 공통 개념은 합친다', () => {
  const other = {...a, problem:{...a.problem, lang:'c' as const}};
  expect(plan(a,other).repeated).toEqual([['result',2]]);
  expect(plan(a,other).picks.map(p=>p.id)).toEqual(['c/factorial/3','python/factorial/3']);
});
it('같은 유형이라도 서로 다른 개념만 놓치면 반복으로 표시하지 않는다', () => {
  expect(plan(a,mistake(factorial(4),[0])).repeated).toEqual([]);
});
it('여러 개념을 놓쳐도 추천 문제를 중복하지 않는다', () => {
  const result = plan(mistake(factorial(3),[0,1]), mistake(factorial(4),[2,3]),mistake(factorial(5),[1]));
  expect(result.repeated).toEqual([['result',3],['argument',2]]);
  expect(result.picks.map(p=>p.focus)).toEqual(['result','argument','result']);
  expect(new Set(result.picks.map(p=>p.id)).size).toBe(3);
});
it('해결한 문제는 횟수가 많아도 제외한다', () => {
  expect(plan(a,{...b,count:500,solvedAt:25})).toEqual(plan(a));
});
it('여러 문제에 걸친 개념을 우선하고 다른 개념도 먼저 하나씩 추천한다', () => {
  expect(plan(a,b,c).picks.map(p=>p.note)).toEqual([b,c,a]);
});
it('개념의 문제 수가 같으면 누적 횟수, 최근 오답 시각, ID 순이다', () => {
  const entries = [a,b,mistake(factorial(2),[1],{count:2}),mistake(factorial(5),[1])];
  const ids = ['python/factorial/2','python/factorial/4','python/factorial/3'];
  expect(plan(...entries).picks.map(p=>p.id)).toEqual(ids);
  expect(plan(...entries.reverse()).picks.map(p=>p.id)).toEqual(ids);
});
it('200문제에서도 3개만 추천하고 입력을 바꾸지 않는다', () => {
  const entries = Array.from({length:maxNotes}, (_,i) =>
    mistake({...bag,input:'cap 1 | 0:'+i},[0],{answers:['A · 담지 않기'],wrongAt:i+1}));
  const book = readNotebook({version:1,entries},true);
  const before = JSON.stringify(book);
  const result = reviewPlan(book);
  expect(result.repeated).toEqual([['choice',maxNotes]]);
  expect(result.picks.map(p=>p.note.wrongAt)).toEqual([200,199,198]);
  expect(JSON.stringify(book)).toBe(before);
});
it('해결 뒤 재오답은 최신 칸만 반영하고 문제의 누적 횟수는 남긴다', () => {
  let book: Notebook = {version:1,entries:[a,b]};
  book = gradeNote(book, a.problem, a.answers, a.missed.map(()=>true),30);
  expect(reviewPlan(book)).toEqual(plan(b));
  book = gradeNote(book, a.problem, a.answers, [false,true,true,true,true,true],40);
  expect(reviewPlan(book).repeated).toEqual([]);
  expect(reviewPlan(book).picks[0]).toMatchObject({id:problemId(a.problem), focus:'argument', note:{count:2}});
});
it('정답만 제출한 문제는 분석 근거를 만들지 않는다', () => {
  expect(reviewPlan(gradeNote(emptyNotebook,a.problem,a.answers,a.missed.map(()=>true),10))).toEqual(plan());
});
it('삭제한 문제의 반복 근거를 남기지 않는다', () => {
  const book: Notebook = {version:1,entries:[a,b,c]};
  expect(reviewPlan(book).repeated).toHaveLength(1);
  expect(reviewPlan({...book,entries:book.entries.slice(1)}).repeated).toEqual([]);
});
