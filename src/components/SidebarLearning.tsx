import { ListChecks, Search } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { ALGORITHM_TOPICS, DATA_STRUCTURE_TOPICS } from '../learning';
import { csSubjects, subjectOf } from '../learning/cs/subjects';
import { byWeight, isAsked } from '../learning/examScope';
import { solvedIn, type GrammarBook } from '../learning/grammar/records';
import { grammarTopics, languageOf } from '../learning/grammar/topics';
import { progressLabel, type LearningProgress } from '../learning/progress';
import { ScopeTag } from './ExamScope';

/** 배울 분야. 오른쪽 배우기에는 여기에서 고른 주제가 열린다. */
export type StudyField = 'learning' | 'grammar' | 'cs';
export const fieldNames: Record<StudyField, string> = { learning: '자료구조·알고리즘', grammar: '문법', cs: 'CS 이론' };
export interface SidebarStudy {
  /** 오른쪽에 열려 있는 분야. 바뀌면 목록도 따라간다. */
  field: StudyField;
  progress?: LearningProgress; grammar?: GrammarBook; theory?: GrammarBook;
  /** 지금 보고 있는 주제 */
  current: Partial<Record<StudyField, string>>;
  /** 설정에서 숨겼으면 CS 이론은 나오지 않는다. */
  showTheory: boolean;
  /** 주제가 없으면 그 분야의 진도와 다시 풀 문제가 있는 목록을 연다. */
  open(field: StudyField, topicId?: string): void;
}
interface Row { id: string; title: string; also?: string; mark?: string; note?: string }
interface Group { id: string; field: StudyField; title: string; short: string; rows: Row[] }

const chip = (on: boolean) => `min-h-11 min-w-0 rounded-lg border px-1 text-[11px] font-semibold ${on ? 'bg-indigo-500/20 text-[var(--text-primary)] border-indigo-400/40' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-transparent'}`;
const solved = (book: GrammarBook | undefined, id: string, count: number) => solvedIn(book, id) || book?.read[id] ? `${solvedIn(book, id)}/${count}` : undefined;
const has = ({ title, also }: Row, word: string) => `${title} ${also ?? ''}`.toLowerCase().includes(word);

export function SidebarLearning({ study }: { study: SidebarStudy }) {
  const [field, setField] = useState(study.field), [part, setPart] = useState<Partial<Record<StudyField, string>>>({}), [query, setQuery] = useState(''), [askedOnly, setAskedOnly] = useState(false);
  useEffect(() => setField(study.field), [study.field]);
  const shown = field === 'cs' && !study.showTheory ? 'learning' : field, word = query.trim().toLowerCase();
  const basic = (id: string, title: string, topics: typeof ALGORITHM_TOPICS): Group => ({ id, field: 'learning', title, short: title, rows: topics.map(topic => ({ id: topic.id, title: topic.title, also: topic.englishTitle, note: topic.englishTitle.split(' ')[0], mark: study.progress?.topics[topic.id] && progressLabel(study.progress.topics[topic.id]) })) });
  const groups: Group[] = [basic('ds', '자료구조', DATA_STRUCTURE_TOPICS), basic('algo', '알고리즘', ALGORITHM_TOPICS),
    ...(['python', 'c'] as const).map((language): Group => ({ id: language, field: 'grammar', title: language === 'python' ? 'Python 문법' : 'C17 문법', short: language === 'python' ? 'Python' : 'C17', rows: grammarTopics.filter(topic => topic.language === language).map(({ id, title, summary, count }) => ({ id, title, also: summary, mark: solved(study.grammar, id, count) })) })),
    ...(study.showTheory ? csSubjects.map((subject): Group => ({ id: subject.id, field: 'cs', title: subject.title, short: subject.title, rows: subject.topics.map(({ id, title, summary, count }) => ({ id, title, also: summary, mark: solved(study.theory, id, count) })) })) : [])];
  const mine = groups.filter(group => group.field === shown), here = study.current[shown], home = shown === 'grammar' ? here && languageOf(here) : here && subjectOf(here)?.id;
  // CS 이론은 주제가 많아 한 과목씩, 나머지는 모두 함께 보여 준다.
  const chosen = part[shown] ?? (shown === 'cs' ? home ?? mine[0].id : 'all'), asking = askedOnly;
  const list = (word ? groups : mine.filter(group => chosen === 'all' || group.id === chosen)).map(group => ({ ...group, rows: word ? group.rows.filter(row => has(row, word)) : asking ? byWeight(group.rows.filter(row => isAsked(row.id))) : group.rows })).filter(group => group.rows.length);
  const tabs: [string, ReactNode][] = [...(shown === 'cs' ? [] : [['all', '전체'] as [string, ReactNode]]), ...mine.map((group): [string, ReactNode] => [group.id, group.short])];

  return <div className="flex min-h-0 flex-1 flex-col">
    <div className="space-y-1.5 border-b border-[var(--border-subtle)] p-2">
      <div className="relative"><Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
        <input data-help="topic-search" type="search" aria-label="주제 검색" value={query} onChange={event => setQuery(event.target.value)} placeholder="모든 분야에서 주제 찾기"
          className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none" /></div>
      {!word && <><div data-help="topic-field" role="group" aria-label="학습할 분야" className="flex gap-1">{(Object.keys(fieldNames) as StudyField[]).filter(id => id !== 'cs' || study.showTheory).map(id => <button key={id} type="button" aria-pressed={shown === id} onClick={() => setField(id)}
        className={`${chip(shown === id)} ${id === 'learning' ? 'flex-[1.7]' : 'flex-1'} whitespace-nowrap tracking-tight`}>{fieldNames[id]}</button>)}</div>
        <div data-help="topic-filter" role="group" aria-label="목록 추리기" className="flex flex-wrap gap-x-1">
          {tabs.map(([id, name]) => <button key={id} type="button" aria-pressed={chosen === id} onClick={() => setPart({ ...part, [shown]: id })}
            className={`min-h-11 flex-auto whitespace-nowrap border-b-2 px-1.5 text-[11px] font-semibold ${chosen === id ? 'border-indigo-400 text-[var(--text-primary)]' : 'border-transparent text-[var(--text-secondary)]'}`}>{name}</button>)}
          <button data-help="topic-asked" type="button" aria-label="임용 기출이 있는 주제만 보기" aria-pressed={askedOnly} onClick={() => setAskedOnly(!askedOnly)}
            className={`min-h-11 flex-auto whitespace-nowrap border-b-2 px-1.5 text-[11px] font-semibold ${askedOnly ? 'border-amber-400 text-[var(--text-primary)]' : 'border-transparent text-[var(--text-secondary)]'}`}>기출만</button></div></>}
    </div>
    {!word && shown !== 'learning' && <div className="px-2 pt-2"><button data-help="topic-home" type="button" onClick={() => study.open(shown)}
      className="flex min-h-11 w-full items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"><ListChecks className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />진도와 다시 풀 문제</button></div>}
    <div data-help="topic-list" className="scroll-pane flex-1 space-y-3 p-2">
      {asking && !word && list.length > 0 && <p className="px-1.5 text-[11px] text-[var(--text-secondary)]">중요도(★)가 높은 주제부터 보입니다.</p>}
      {list.map(group => <section key={group.id} aria-label={group.title}><h3 className="mb-1 px-1.5 text-[11px] font-bold text-[var(--accent)]">{group.title} ({group.rows.length})</h3>
        <div className="space-y-0.5">{group.rows.map(row => { const on = study.current[group.field] === row.id && group.field === study.field; return <button key={row.id} type="button" aria-current={on || undefined} onClick={() => study.open(group.field, row.id)}
          className={`flex min-h-10 w-full items-center gap-1 rounded-md border px-2.5 py-1 text-left text-xs transition-colors ${on ? 'border-indigo-400/40 bg-indigo-500/20 font-semibold text-[var(--text-primary)]' : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}`}>
          <span className="min-w-0">{row.title}</span><span className="mr-auto shrink-0"><ScopeTag topicId={row.id} /></span>
          {row.mark ? <span className="shrink-0 text-[11px] font-semibold">{row.mark}</span> : row.note && <span className="max-w-[64px] shrink-0 truncate text-[10px] text-[var(--text-muted)]">{row.note}</span>}</button>; })}</div></section>)}
      {!list.length && <p className="px-1.5 text-xs text-[var(--text-secondary)]">{word ? '찾는 주제가 없습니다. 다른 말로 찾아보세요.' : '임용 기출이 있는 주제가 없습니다.'}</p>}
    </div></div>;
}
