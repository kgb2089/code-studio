import { csSubjects, csTopicOf, csTopics, subjectOf } from '../cs/subjects';
import { shiftDay } from '../daily';
import { scopeOf, weightOf } from '../examScope';
import { grammarTopics } from '../grammar/topics';
import { solvedIn, toReview } from '../grammar/records';
import { tracedAt } from '../hand/records';
import { getLearningTopicById } from '../index';
import { sqlTopics } from '../../sql/topics';
import { dayOf, noteTopic, ownTopic, weekOf, type Records, type Tally, type WeekLog } from './log';

// 한 주는 월요일에 시작한다.
export function weekStart(day: string) {
  return shiftDay(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));
}
export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => shiftDay(start, i));

const isCs = (topic: string) => !!csTopics.find(item => item.id === topic);
/** 주제의 이름과 과목. 지금 앱에 없는 주제는 세기만 하고 이름은 번호로 보인다. */
export function topicInfo(topic: string): { title: string; group: string } {
  if (topic === noteTopic) return { title: '예측 실습', group: '예측 실습' };
  if (topic === ownTopic) return { title: '내 문제', group: '내 문제' };
  const grammar = grammarTopics.find(item => item.id === topic);
  if (grammar) return { title: grammar.title, group: grammar.language === 'python' ? 'Python 문법' : 'C17 문법' };
  const sql = sqlTopics.find(item => item.id === topic);
  if (sql) return { title: sql.title, group: 'SQL 실습' };
  const learning = getLearningTopicById(topic);
  if (learning) return { title: learning.title, group: learning.category === 'algorithm' ? '알고리즘' : '자료구조' };
  const cs = csTopics.find(item => item.id === topic);
  return cs ? { title: cs.title, group: subjectOf(cs.id)!.title } : { title: topic, group: '그 밖' };
}

export interface Total { days: number; tries: number; right: number; /** 처음 맞힌 문제 */ fresh: number }
export interface WeekReport {
  start: string;
  days: { day: string; tries: number; right: number; /** 문제 풀이 말고 한 것이 있는지를 함께 본다. */ studied: boolean }[];
  total: Total;
  /** 지난주. 아직 끝나지 않은 주는 같은 요일까지만 센다. */
  before: Total;
  /** 어느 요일까지 견주었는지. 끝난 주에는 없다. */
  until?: string;
  groups: { name: string; tries: number; right: number }[];
  weak: { topic: string; title: string; group: string; tries: number; wrong: number; weight: number; /** 마지막에 틀린 채로 남은 문제 */ left: number }[];
  /** 읽기, 단계 실습처럼 답을 적지 않는 것 */
  others: { name: string; count: number }[];
  /** 모두 적기 시작하기 전의 날이 들어 있다. */
  rough: boolean;
}

const inside = (day: string, from: string, to: string) => day >= from && day <= to;
/** 답을 적지 않는 공부. 이름마다 한 날의 목록이다. */
function otherDays({ grammar, sql, theory, dailyLog, hands, fixes, exams, readings }: Records): [string, string[]][] {
  return [
    ['설명을 다 읽은 주제', [grammar, sql, theory].flatMap(book => Object.values(book?.read ?? {}).map(dayOf))],
    ['마친 단계 실습', Object.entries(dailyLog?.days ?? {}).flatMap(([day, { completed }]) => completed.map(() => day))],
    ['손으로 추적한 문제', tracedAt(hands).map(dayOf)],
    ['고친 풀이', Object.values(fixes?.items ?? {}).flatMap(({ solved }) => { const all = Object.values(solved); return all.length ? [dayOf(Math.min(...all))] : []; })],
    ['치른 시험', [...exams?.results ?? [], ...readings?.results ?? []].map(({ startedAt, usedMs }) => dayOf(startedAt + usedMs))],
  ];
}
const freshDays = ({ grammar, sql, theory }: Records) => [grammar, sql, theory].flatMap(book => Object.values(book?.answers ?? {}).flatMap(({ solvedAt }) => solvedAt ? [dayOf(solvedAt)] : []));

/** 이론을 숨겼으면 이론의 기록을 넘기지 않고, 적어 둔 것에서도 뺀다. */
export function weekReport(log: WeekLog | undefined, records: Records, start: string, today: string, { theory: shown = true } = {}): WeekReport {
  const mine = shown ? records : { ...records, theory: undefined }, book = weekOf(log, mine), others = otherDays(mine), fresh = freshDays(mine);
  const tallies = (day: string) => Object.entries(book.days[day] ?? {}).filter(([topic]) => shown || !isCs(topic));
  const sumUp = (from: string, to: string): Total & { list: WeekReport['days'] } => {
    const list = weekDays(from).filter(day => day <= to).map(day => {
      const all = tallies(day), tries = all.reduce((sum, [, [n]]) => sum + n, 0), right = all.reduce((sum, [, [, n]]) => sum + n, 0);
      return { day, tries, right, studied: tries > 0 || others.some(([, days]) => days.includes(day)) };
    });
    return { list, days: list.filter(row => row.studied).length, tries: list.reduce((sum, row) => sum + row.tries, 0), right: list.reduce((sum, row) => sum + row.right, 0), fresh: fresh.filter(day => inside(day, from, to)).length };
  };
  const end = shiftDay(start, 6), now = today < end, { list, ...total } = sumUp(start, end), { list: _, ...before } = sumUp(shiftDay(start, -7), shiftDay(now ? today : end, -7));
  const topics = new Map<string, Tally>();
  for (const { day } of list) for (const [topic, [tries, right]] of tallies(day)) { const [a, b] = topics.get(topic) ?? [0, 0]; topics.set(topic, [a + tries, b + right]); }
  const groups = new Map<string, { name: string; tries: number; right: number }>(), weak: WeekReport['weak'] = [];
  for (const [topic, [tries, right]] of topics) {
    const { title, group } = topicInfo(topic), old = groups.get(group) ?? { name: group, tries: 0, right: 0 }, scope = scopeOf(topic);
    groups.set(group, { name: group, tries: old.tries + tries, right: old.right + right });
    if (right < tries) weak.push({ topic, title, group, tries, wrong: tries - right, weight: scope ? weightOf(scope) : 0, left: wrongLeft(mine, topic).length });
  }
  return {
    start, days: list, total, before, ...(now ? { until: today } : {}),
    groups: [...groups.values()].sort((a, b) => b.tries - a.tries || a.name.localeCompare(b.name)),
    weak: weak.sort((a, b) => b.wrong - a.wrong || b.weight - a.weight || b.tries - a.tries || a.title.localeCompare(b.title)).slice(0, 5),
    others: others.map(([name, days]) => ({ name, count: days.filter(day => inside(day, start, end)).length })).filter(row => row.count),
    rough: total.tries > 0 && start < book.since && list.some(row => row.tries && row.day < book.since),
  };
}
/** 마지막에 틀린 채로 남은 문제의 번호. 문법, SQL과 CS 이론에만 있다. */
export function wrongLeft({ grammar, sql, theory }: Records, topic: string): string[] {
  return [grammar, sql, theory].flatMap(book => toReview(book, topic).filter(id => id.slice(0, -2) === topic));
}
/** 보고서를 볼 수 있는 가장 이른 주 */
export function firstWeek(log: WeekLog | undefined, records: Records, today: string): string {
  const all = [...Object.keys(weekOf(log, records).days), ...otherDays(records).flatMap(([, days]) => days)].filter(day => day <= today);
  return weekStart(all.reduce((first, day) => day < first ? day : first, today));
}
/** 자주 나왔는데 아직 한 문제도 맞히지 못한 주제. 이번 주에 공부한 과목의 것을 먼저 고른다. */
export function untouched({ grammar, theory }: Records, studied: readonly string[], shown = true): { topic: string; title: string; group: string }[] {
  const all = [...grammarTopics.map(({ id }) => [id, grammar] as const), ...(shown ? csSubjects.flatMap(subject => subject.topics.map(({ id }) => [id, theory] as const)) : [])];
  const rows = all.filter(([id, book]) => { const scope = scopeOf(id); return !!scope && weightOf(scope) === 3 && !solvedIn(book, id); }).map(([topic]) => ({ topic, ...topicInfo(topic) }));
  const asked = (topic: string) => scopeOf(topic)!.asked.length;
  return rows.sort((a, b) => Number(studied.includes(b.group)) - Number(studied.includes(a.group)) || asked(b.topic) - asked(a.topic)).slice(0, 2);
}
export type Place = 'grammar' | 'sql' | 'cs' | 'learning' | 'note' | 'own';
/** 주제를 어느 화면에서 여는지 */
export const placeOf = (topic: string): Place | undefined => topic === noteTopic ? 'note' : topic === ownTopic ? 'own' : grammarTopics.some(item => item.id === topic) ? 'grammar' : sqlTopics.some(item => item.id === topic) ? 'sql' : getLearningTopicById(topic) ? 'learning' : csTopicOf(topic + '01') ? 'cs' : undefined;
