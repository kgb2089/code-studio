import { expect, it } from 'vitest';
import { changeGoal, completionLabel, daySummary, emptyDaily, goalOn, localDay,
  logCompletion, logPrediction, readDaily, shiftDay, validDay } from '../src/learning/daily';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { activityIds } from '../src/learning/progress';

const day = '2026-12-25';
const next = '2026-12-26';
const goal = changeGoal(emptyDaily,day,2);
const steps = logCompletion(goal,day,'ds-array','steps',true);
const done = logPrediction(steps,day,'memory');

it.each(['2024-02-29','2000-02-29','2026-12-31','2027-01-01'])('달력에 있는 날짜 %s', key => {
  expect(validDay(key)).toBe(true);
  expect(shiftDay(shiftDay(key,1),-1)).toBe(key);
});
it.each(['2026-02-29','1900-02-29','2024-04-31','2026-13-01','2026-00-12','0000-01-01',
 '2026-1-02','2026-02-00','2026-01-01T00:00:00Z','__proto__'])('잘못된 날짜 거부 %s', key => {
  expect(validDay(key)).toBe(false);
  expect(() => readDaily({...goal,goals:{[key]:3}},true)).toThrow('일별 기록');
});
it('현지 자정 전후와 연말을 구분한다', () => {
  expect(localDay(new Date(2026,11,31,23,59,59,999))).toBe('2026-12-31');
  expect(localDay(new Date(2027,0,1,0))).toBe('2027-01-01');
  expect(shiftDay('2027-01-01',-1)).toBe('2026-12-31');
});
it('윤년과 시계 변경일의 일주일 범위를 달력으로 계산한다', () => {
  expect(shiftDay('2024-03-01',-1)).toBe('2024-02-29');
  expect(shiftDay('2026-03-10',-6)).toBe('2026-03-04');
  expect(shiftDay('2026-11-03',-6)).toBe('2026-10-28');
});
it('설정 전 활동과 빈 날짜에는 달성을 표시하지 않는다', () => {
  expect(daySummary(logPrediction(emptyDaily,day,'fib'),day)).toMatchObject({goal:0,total:1,reached:false});
  expect(daySummary(done,next)).toMatchObject({goal:2,total:0,reached:false});
});
it('목표는 오늘 활동에 적용하고 다음 날의 변경과 해제는 소급하지 않는다', () => {
  const raised = changeGoal(done,next,4);
  const off = changeGoal(raised,'2026-12-28',0);
  expect(goalOn(off,'2026-12-24')).toBe(0);
  expect(daySummary(off,day)).toMatchObject({goal:2,total:2,reached:true});
  expect(goalOn(off,'2026-12-27')).toBe(4);
  expect(goalOn(off,'2027-01-01')).toBe(0);
  expect(off.days).toBe(done.days);
});
it('같은 날 목표를 다시 변경하면 최종값만 남긴다', () => {
  expect(changeGoal(changeGoal(goal,next,7),next,2)).toEqual(goal);
  expect(changeGoal(goal,day,0)).toEqual(emptyDaily);
  expect(changeGoal(goal,day,2)).toBe(goal);
});
it.each([-1,1.5,100,Infinity,NaN])('잘못된 목표 무시 %s', n => {
  expect(changeGoal(done,day,n)).toBe(done);
  expect(() => readDaily({...done,goals:{[day]:n}},true)).toThrow();
});
it('목표의 하한과 상한을 허용한다', () => {
  expect(goalOn(changeGoal(goal,next,1),next)).toBe(1);
  expect(goalOn(changeGoal(goal,next,99),next)).toBe(99);
});
it('진도 한 항목은 날짜별로 한 번만 세며 당일 취소만 반영한다', () => {
  expect(logCompletion(steps,day,'ds-array','steps',true)).toBe(steps);
  expect(logCompletion(steps,next,'ds-array','steps',false)).toBe(steps);
  expect(logCompletion(steps,day,'ds-array','steps',false)).toEqual(goal);
  expect(daySummary(logCompletion(done,day,'ds-array','steps',false),day).predictions).toBe(1);
  expect(daySummary(logCompletion(done,next,'ds-array','steps',true),next).total).toBe(1);
});
it('모든 주제의 세 항목은 각각 구분하고 복원할 수 있다', () => {
  let all = emptyDaily;
  for (const topic of ALL_LEARNING_TOPICS) for (const id of activityIds) {
    all = logCompletion(all, day, topic.id, id, true);
    expect(completionLabel(topic.id+'/'+id)).toContain(topic.title);
  }
  expect(daySummary(all,day).total).toBe(102);
  expect(readDaily(all,true)).toEqual(all);
});
it('다섯 예측 유형과 재도전을 독립 집계하고 초과 달성도 보존한다', () => {
  let log = done;
  for (const kind of ['factorial','memory','fib','update','bag'] as const) log = logPrediction(log,day,kind);
  expect(log.days[day].predictions).toEqual({memory:2,factorial:1,fib:1,update:1,bag:1});
  expect(daySummary(log,day)).toMatchObject({completed:1,predictions:6,total:7,reached:true});
  expect(readDaily(JSON.parse(JSON.stringify(log)),true)).toEqual(log);
  expect(daySummary(done,day).total).toBe(2);
});
const invalid = [
  null, [], {}, {version:2,goals:{},days:{}}, {...done,days:[]}, {...goal,goals:null},
  {...goal,goals:{[day]:'5'}}, {...goal,days:{'2025-02-29':done.days[day]}},
];
it.each(invalid.map(x=>[x]))('잘못된 백업을 거부한다 · %j', bad => {
  expect(() => readDaily(bad,true)).toThrow('학습 목표');
});
const badRows = [null,{}, {completed:[],predictions:{}},
  ...[['ds-array/steps','ds-array/steps'],['ds-array/code/'],['missing/code'],['ds-array/bad'],[42]]
    .map(completed=>({completed,predictions:{}})),
  ...[{memory:0},{memory:-1},{bag:0.1},{memory:'1'},{evil:1},{constructor:2},{fib:Number.MAX_SAFE_INTEGER},[]]
    .map(predictions=>({completed:[],predictions}))];
it.each(badRows.map(row=>[row]))('로컬에서는 정상 날짜를 살리고 ZIP은 전체 거부 · %j', bad => {
  const raw = {...done,days:{...done.days,[next]:bad}};
  expect(readDaily(raw)).toEqual(done);
  expect(() => readDaily(raw,true)).toThrow('일별 기록');
});
it('이전 버전과 명시한 빈 기록을 읽고 임의 필드는 제거한다', () => {
  expect(readDaily(undefined)).toEqual(emptyDaily);
  expect(readDaily(emptyDaily,true)).toEqual(emptyDaily);
  expect(readDaily({...done,secret:'x',days:{[day]:{...done.days[day],answers:['1']}}},true)).toEqual(done);
});
