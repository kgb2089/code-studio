import { ALL_LEARNING_TOPICS, getLearningTopicById } from './index';
import { activities, activityIds, type Activity } from './progress';
import type { Problem } from './review';

export const predictionNames: Record<Problem['kind'], string> = {
  memory: '메모리', factorial: '팩토리얼', fib: '피보나치 호출', update: '피보나치 갱신', bag: '배낭 선택',
};
export const maxGoal = 99;
const maxCompleted = ALL_LEARNING_TOPICS.length * activityIds.length;
const maxComparisons = Math.floor((Number.MAX_SAFE_INTEGER - maxCompleted) / Object.keys(predictionNames).length);

interface StudyDay {
  completed: string[];
  predictions: Partial<Record<Problem['kind'], number>>;
}
export interface DailyLog {
  version: 1;
  goals: Record<string, number>;
  days: Record<string, StudyDay>;
}
export const emptyDaily: DailyLog = { version: 1, goals: {}, days: {} };

const pad = (n: number) => String(n).padStart(2, '0');
export function localDay(date = new Date()) {
  return String(date.getFullYear()).padStart(4, '0') + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}
export function validDay(day: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || day.startsWith('0000')) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

// 현지 달력에서 얻은 날짜만 이동한다. 일광 절약 시간으로 인한 시차를 피한다.
export function shiftDay(day: string, offset: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

// 변경일 당일부터 다음 변경 전까지 적용한다. 0은 목표 해제다.
export function goalOn(log: DailyLog, day: string) {
  let latest = '';
  for (const key of Object.keys(log.goals)) if (key <= day && key > latest) latest = key;
  return log.goals[latest] ?? 0;
}

export function changeGoal(log: DailyLog, day: string, goal: number): DailyLog {
  if (!validDay(day) || !Number.isInteger(goal) || goal < 0 || goal > maxGoal || goalOn(log, day) === goal) return log;
  const goals = { ...log.goals };
  delete goals[day];
  if (goalOn({ ...log, goals }, day) !== goal) goals[day] = goal;
  return { ...log, goals };
}

export function completionLabel(key: string) {
  const [id, activity, ...rest] = key.split('/');
  const topic = getLearningTopicById(id);
  if (!topic || rest.length || !activityIds.includes(activity as Activity)) return;
  return topic.title + ' · ' + activities[activity as Activity];
}

export function logCompletion(log: DailyLog, day: string, id: string, activity: Activity, done: boolean): DailyLog {
  const key = id + '/' + activity;
  if (!validDay(day) || !completionLabel(key)) return log;
  const previous = log.days[day] ?? { completed: [], predictions: {} };
  if (previous.completed.includes(key) === done) return log;
  const completed = done ? [...previous.completed, key] : previous.completed.filter(k => k !== key);
  const days = { ...log.days };
  if (!completed.length && !Object.keys(previous.predictions).length) delete days[day];
  else days[day] = { ...previous, completed };
  return { ...log, days };
}

export function logPrediction(log: DailyLog, day: string, kind: Problem['kind']): DailyLog {
  if (!validDay(day)) return log;
  const previous = log.days[day] ?? { completed: [], predictions: {} };
  const count = previous.predictions[kind] ?? 0;
  if (count >= maxComparisons) return log;
  const predictions = { ...previous.predictions, [kind]: count + 1 };
  return { ...log, days: { ...log.days, [day]: { ...previous, predictions } } };
}

/** grammar는 그날 처음 맞힌 문법 문제 수다. 문법 기록에서 세므로 일별 기록에는 저장하지 않는다. */
export function daySummary(log: DailyLog, day: string, grammar = 0) {
  const record = log.days[day];
  const goal = goalOn(log, day);
  const completed = record?.completed.length ?? 0;
  const predictions = Object.values(record?.predictions ?? {}).reduce((sum, n) => sum + n, 0);
  const total = completed + predictions + grammar;
  return { day, goal, completed, predictions, grammar, total, reached: goal > 0 && total >= goal };
}

function object(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}
function readDay(raw: unknown): StudyDay | undefined {
  if (!object(raw) || !Array.isArray(raw.completed) || !object(raw.predictions)) return;
  const { completed, predictions } = raw;
  if (completed.length > maxCompleted || !completed.every(k => typeof k === 'string' && completionLabel(k))
    || new Set(completed).size !== completed.length) return;
  const counts: StudyDay['predictions'] = {};
  for (const [key, n] of Object.entries(predictions)) {
    if (!Object.prototype.hasOwnProperty.call(predictionNames, key) || typeof n !== 'number'
      || !Number.isSafeInteger(n) || n < 1 || n > maxComparisons) return;
    counts[key as Problem['kind']] = n;
  }
  if (!completed.length && !Object.keys(counts).length) return;
  return { completed: [...completed], predictions: counts };
}

export function readDaily(raw: unknown, strict = false): DailyLog {
  const invalid = () => {
    if (strict) throw new Error('백업의 학습 목표와 일별 기록을 확인하세요.');
  };
  if (raw === undefined) return emptyDaily;
  if (!object(raw) || raw.version !== 1 || !object(raw.goals) || !object(raw.days)) {
    invalid();
    return emptyDaily;
  }
  const log: DailyLog = { version: 1, goals: {}, days: {} };
  for (const [day, goal] of Object.entries(raw.goals)) {
    if (validDay(day) && typeof goal === 'number' && Number.isInteger(goal) && goal >= 0 && goal <= maxGoal) {
      log.goals[day] = goal;
    } else invalid();
  }
  for (const [day, data] of Object.entries(raw.days)) {
    const item = validDay(day) && readDay(data);
    if (item) log.days[day] = item;
    else invalid();
  }
  return log;
}
