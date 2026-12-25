import { expect, it } from 'vitest';
import { bagChoices, bagInput, describe, emptyNotebook, gradeNote, maxNotes, problemId, readNotebook,
  type Problem } from '../src/learning/review';
import { parseBag } from '../src/learning/knapsack';
import { compactPlan } from '../src/learning/knapsackSpace';

const factorial: Problem = {kind:'factorial', lang:'python', n:1};
const first = gradeNote(emptyNotebook, factorial, ['1','0'], [true,false], 10);
const entry = first.entries[0];
const problems: [Problem,string[]][] = [
  [{kind:'memory', lang:'python', example:'share', variant:true, index:1}, ['7','0','다른 대상']],
  [{kind:'memory', lang:'c', example:'share', variant:false, index:2}, ['0','12','같은 대상']],
  [{kind:'memory', lang:'c', example:'return', variant:false, index:0}, ['1','다른 대상']],
  [{kind:'factorial', lang:'c', n:0}, ['0','0002']],
  [{kind:'factorial', lang:'python', n:7}, Array(14).fill('1')],
  [{kind:'fib', lang:'python', n:7, target:-1}, Array(82).fill('41')],
  [{kind:'fib', lang:'c', n:4, target:2}, ['0','1','2','9']],
  [{kind:'update', lang:'python', n:7, index:5}, ['00','12','99']],
  [{kind:'bag', lang:'c', input:'cap 0 | 0:8, 1:5', index:1}, [bagChoices[1]]],
];
it.each(problems)('지원 범위의 문제와 이전 답을 정확하게 복구한다 · %j', (p, answers) => {
  const wrong = gradeNote(emptyNotebook, p, answers, answers.map(() => false), 10);
  const book = gradeNote(wrong, p, answers, answers.map(() => true), 20);
  expect(readNotebook(JSON.parse(JSON.stringify(book)), true)).toEqual(book);
  expect(describe(p).labels).toHaveLength(answers.length);
  expect(book.entries[0].solvedAt).toBe(20);
});
it('첫 제출 정답은 기록하지 않는다', () => {
  expect(gradeNote(emptyNotebook,factorial,['1','1'],[true,true],10)).toBe(emptyNotebook);
});
it('재오답은 최근 답·틀린 칸으로 바꾸고 기존 자료를 변경하지 않는다', () => {
  const next = gradeNote(first,factorial,['2','1'],[false,true],20);
  expect(next.entries).toEqual([{problem:factorial, answers:['2','1'],missed:[true,false],count:2,wrongAt:20}]);
  expect(entry.answers).toEqual(['1','0']);
});
it('맞힌 뒤 이전 오답을 보존하고 재정답은 해결 날짜를 유지하며 다시 틀리면 복습 목록으로 돌린다', () => {
  const fixed = gradeNote(first,factorial,['1','1'],[true,true],20);
  expect(fixed.entries[0]).toEqual({...entry,solvedAt:20});
  expect(gradeNote(fixed,factorial,['1','1'],[true,true],30)).toBe(fixed);
  expect(gradeNote(fixed,factorial,['1','0'],[true,false],40).entries[0]).toEqual({...entry,count:2,wrongAt:40});
});
it('문제 종류·언어·입력·반복·호출 범위·응용을 구별하고 재제출한 문제를 맨 앞에 둔다', () => {
  const variants: Problem[] = [
    {...factorial,lang:'c'}, {...factorial,n:2},
    {kind:'fib',lang:'python',n:4,target:2}, {kind:'fib',lang:'python',n:4,target:-1},
    {kind:'memory',lang:'python',example:'share',index:0,variant:false},
    {kind:'memory',lang:'python',example:'share',index:0,variant:true},
    {kind:'update',lang:'python',n:4,index:1}, {kind:'update',lang:'python',n:4,index:2},
    {kind:'bag',lang:'c',input:'cap 1 | 0:1',index:0}, {kind:'bag',lang:'c',input:'cap 1 | 0:2',index:0},
  ];
  expect(new Set(variants.map(problemId)).size).toBe(variants.length);
  const other = gradeNote(first,variants[0],['0','1'],[false,true],20);
  expect(gradeNote(other,factorial,['1','0'],[true,false],30).entries.map(e=>e.count)).toEqual([2,1]);
});
it('배낭 입력 공백과 선행 0을 제거하고 물건 순서와 각 용량을 실제 내림차순 출제와 맞춘다', () => {
  const bag = parseBag('03| 0:01,2:3')!;
  const input = bagInput(bag);
  expect(input).toBe('cap 3 | 0:1, 2:3');
  compactPlan(bag).updates.forEach(({i,c},index) =>
    expect(describe({kind:'bag',lang:'c',input,index}).title).toBe('배낭 · 물건 #' + i + ' · 용량 ' + c));
});
it('한도에서 이전 문제를 밀어내지 않고 기존 오답은 계속 수정한다', () => {
  let full = emptyNotebook;
  for (let i=0; i<maxNotes; i++) {
    full = gradeNote(full,{kind:'bag',lang:'c',input:'cap 1 | 0:' + i,index:0},[bagChoices[0]],[false],i+1);
  }
  expect(readNotebook(full,true)).toEqual(full);
  expect(gradeNote(full,factorial,['1','0'],[true,false],300)).toBe(full);
  expect(gradeNote(full,full.entries[0].problem,[bagChoices[1]],[true],301).entries[0].solvedAt).toBe(301);
  expect(() => readNotebook({...full,entries:[...full.entries,entry]},true)).toThrow('오답 노트');
});
it('문제와 답 외의 임의 코드와 미제출 초안은 가져오지 않는다', () => {
  const raw = {...entry, source:'private', problem:{...factorial, code:'private'}, draft:'private'};
  expect(readNotebook({version:1, entries:[raw]},true)).toEqual(first);
});
it.each([null, [], 1, 'bad', {version:2,entries:[]}, {version:1,entries:{}}, {version:1,entries:[entry,entry]}])
  ('형식 오류와 중복 문제는 전체 복원 전에 거부한다 · %j', raw => {
    expect(() => readNotebook(raw,true)).toThrow('오답 노트');
    expect(readNotebook(raw).entries.length).toBeLessThanOrEqual(1);
  });
const bad = [
  {problem:null}, {problem:{...factorial,kind:'arbitrary'}}, {problem:{...factorial,lang:'js'}},
  {problem:{...factorial,n:8}}, {problem:{...factorial,n:1.5}}, {problem:{...factorial,n:2}},
  {answers:['1','12345']}, {answers:['1',0]}, {answers:['1','-1']}, {answers:[]},
  {count:0}, {count:0.1}, {wrongAt:-1}, {solvedAt:null}, {solvedAt:8640000000000001},
  {missed:[false,false]}, {missed:[false]}, {missed:[1,0]},
  {problem:{kind:'fib',lang:'python',n:1,target:0}}, {problem:{kind:'fib',lang:'python',n:1,target:-1}},
  {problem:{kind:'update',lang:'python',n:2,index:1},answers:['1','2','3'],missed:[true,true,true]},
  {problem:{kind:'memory',lang:'python',example:'return',variant:true,index:0}, answers:['0','같은 대상']},
  {problem:{kind:'memory',lang:'python',example:'return',variant:false,index:0}, answers:['20','같은 대상']},
  {problem:{kind:'memory',lang:'python',example:'return',variant:false,index:0}, answers:['0','거짓']},
  ...['cap 0 | 1:1', '1:1', 'cap 11 | 1:1', 'cap 2 | 1:1;code'].map(input =>
    ({problem:{kind:'bag',lang:'c',index:1,input},answers:[bagChoices[0]],missed:[true]})),
];
it.each(bad)('손상된 기록은 ZIP에서 거부하고 로컬에서는 다른 기록을 살린다 · %j', patch => {
  const raw = {version:1,entries:[{...entry,...patch},entry]};
  expect(() => readNotebook(raw,true)).toThrow('오답 노트');
  expect(readNotebook(raw)).toEqual(first);
});
