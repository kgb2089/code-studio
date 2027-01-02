import { localDay, validDay, type DailyLog } from '../daily';
import { solved as passed, topicOf as bankTopicOf, type ExamBook } from '../exam/records';
import type { FixBook } from '../fix/records';
import type { GrammarBook } from '../grammar/records';
import type { HandBook } from '../hand/records';
import type { ReadingBook } from '../reading/records';
import type { Notebook } from '../review';

/*
 * 주간 보고서. 다른 기록은 문제마다 마지막 결과만 남기므로, 언제 몇 번 풀었는지는 여기에 날마다 적는다.
 * 문제가 아니라 주제마다 세어 오래 써도 크기가 작다.
 */
/** 푼 횟수와 그 가운데 맞힌 횟수 */
export type Tally = readonly [tries: number, right: number];
export interface WeekLog {
  version: 1;
  /** 이날부터는 푼 것을 모두 적었다. 그 전은 남은 기록에서 어림했다. */
  since: string;
  days: Record<string, Record<string, Tally>>;
}
export const emptyWeek: WeekLog = { version: 1, since: '9999-12-31', days: {} };
export const noteTopic = 'note', ownTopic = 'own';
const maxDays = 800;

/** 답한 문제가 든 주제. key는 오늘의 복습에서 쓰는 `갈래:번호`다. */
export function topicKey(key: string): string {
  const kind = key.slice(0, key.indexOf(':')), id = key.slice(key.indexOf(':') + 1);
  if (kind === 'note') return noteTopic;
  if (kind === 'bank') return id.startsWith('MY-') ? ownTopic : bankTopicOf(id) ?? ownTopic;
  return id.slice(0, -2);
}
const add = (days: WeekLog['days'], day: string, topic: string, tries: number, right: number) => {
  const [a, b] = days[day]?.[topic] ?? [0, 0];
  days[day] = { ...days[day], [topic]: [a + tries, b + right] };
};
export const dayOf = (at: number) => localDay(new Date(at));

export interface Records {
  grammar?: GrammarBook; sql?: GrammarBook; theory?: GrammarBook; notebook?: Notebook; dailyLog?: DailyLog;
  exams?: ExamBook; readings?: ReadingBook; hands?: HandBook; fixes?: FixBook;
}
/** 적기 전의 날은 남은 기록에서 되살린다. 여러 번 푼 문제는 처음 맞힌 때와 마지막에 푼 때만 안다. */
export function seedWeek({ grammar, sql, theory, notebook, dailyLog, exams }: Records, since = localDay()): WeekLog {
  const days: WeekLog['days'] = {};
  for (const book of [grammar, sql, theory]) for (const [id, { last, at, solvedAt }] of Object.entries(book?.answers ?? {})) {
    if (solvedAt) add(days, dayOf(solvedAt), id.slice(0, -2), 1, 1);
    if (at !== solvedAt) add(days, dayOf(at), id.slice(0, -2), 1, Number(last === 'right'));
  }
  for (const { startedAt, usedMs, items } of exams?.results ?? []) for (const item of items) add(days, dayOf(startedAt + usedMs), item.own ? ownTopic : bankTopicOf(item.id) ?? ownTopic, 1, Number(passed(item)));
  const wrong: Record<string, number> = {}, right: Record<string, number> = {};
  for (const { wrongAt, solvedAt } of notebook?.entries ?? []) {
    wrong[dayOf(wrongAt)] = (wrong[dayOf(wrongAt)] ?? 0) + 1;
    if (solvedAt) right[dayOf(solvedAt)] = (right[dayOf(solvedAt)] ?? 0) + 1;
  }
  const guessed = Object.fromEntries(Object.entries(dailyLog?.days ?? {}).map(([day, { predictions }]) => [day, Object.values(predictions).reduce((sum, n) => sum + n, 0)]));
  for (const day of new Set([...Object.keys(wrong), ...Object.keys(right), ...Object.keys(guessed)])) {
    const miss = wrong[day] ?? 0, tries = Math.max(guessed[day] ?? 0, miss + (right[day] ?? 0));
    if (tries) add(days, day, noteTopic, tries, tries - miss);
  }
  return trim({ version: 1, since, days });
}
const trim = (log: WeekLog): WeekLog => {
  const all = Object.keys(log.days);
  return all.length <= maxDays ? log : { ...log, days: Object.fromEntries(all.sort().slice(-maxDays).map(day => [day, log.days[day]])) };
};
/** 답 하나를 적는다. 처음이면 그때까지의 기록에서 지난날을 되살려 둔다. records는 이 답을 적기 전의 기록이어야 한다. */
export function logAnswer(log: WeekLog | undefined, records: Records, key: string, right: boolean, now = Date.now()): WeekLog {
  const day = dayOf(now), base = log && Object.keys(log.days).length ? log : seedWeek(records, day), days = { ...base.days };
  add(days, day, topicKey(key), 1, Number(right));
  return trim({ ...base, days });
}

/** 적어 둔 것이 있으면 그것을, 없으면 남은 기록에서 되살린 것을 쓴다. */
export const weekOf = (log: WeekLog | undefined, records: Records): WeekLog => log && Object.keys(log.days).length ? log : seedWeek(records, emptyWeek.since);

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const count = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= 1_000_000;
// 주제는 나중에 늘어나므로 모양만 확인한다.
const topicPattern = /^(?:note|own|[A-Z]{1,4}-\d{2}|(?:ds|algo)-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
/** 기기 사본에서는 읽을 수 있는 날을 살리고, 전체 복원에서는 손상된 자료로 바꾸기 전에 멈춘다. */
export function readWeek(raw: unknown, strict = false): WeekLog | undefined {
  if (raw === undefined) return;
  const invalid = () => { if (strict) throw new Error('백업의 주간 학습 기록을 확인하세요.'); };
  if (!object(raw) || raw.version !== 1 || !object(raw.days) || typeof raw.since !== 'string' || !validDay(raw.since)) { invalid(); return; }
  const days: WeekLog['days'] = {};
  for (const [day, value] of Object.entries(raw.days)) {
    if (!validDay(day) || !object(value)) { invalid(); continue; }
    const topics: Record<string, Tally> = {};
    for (const [topic, tally] of Object.entries(value)) {
      if (topic.length <= 60 && topicPattern.test(topic) && Array.isArray(tally) && tally.length === 2 && count(tally[0]) && count(tally[1]) && tally[0] > 0 && tally[1] <= tally[0]) topics[topic] = [tally[0], tally[1]];
      else invalid();
    }
    if (Object.keys(topics).length) days[day] = topics; else invalid();
  }
  return trim({ version: 1, since: raw.since, days });
}
/** 두 기기의 기록을 모은다. 같은 날 같은 주제는 더하지 않고 많이 푼 쪽을 쓴다. 같은 백업을 두 번 합쳐도 늘지 않는다. */
export function mergeWeek(mine: WeekLog | undefined, theirs: WeekLog | undefined): WeekLog | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const days = { ...mine.days };
  for (const [day, topics] of Object.entries(theirs.days)) {
    const merged = { ...days[day] };
    for (const [topic, tally] of Object.entries(topics)) { const old = merged[topic]; if (!old || tally[0] > old[0] || tally[0] === old[0] && tally[1] > old[1]) merged[topic] = tally; }
    days[day] = merged;
  }
  const dates = [mine.since, theirs.since].filter(day => day !== emptyWeek.since).sort();
  // 한쪽이라도 어림한 날은 어림으로 둔다.
  return trim({ version: 1, since: dates.at(-1) ?? emptyWeek.since, days });
}
