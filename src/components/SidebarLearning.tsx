import { ListChecks, Search } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { ALGORITHM_TOPICS, DATA_STRUCTURE_TOPICS } from '../learning';
import { csSubjects } from '../learning/cs/subjects';
import { byWeight, sortNames, type TopicSort } from '../learning/examScope';
import { solvedIn, type GrammarBook } from '../learning/grammar/records';
import { grammarTopics, languageOf } from '../learning/grammar/topics';
import { progressLabel, type LearningProgress } from '../learning/progress';
import type { StudyLanguage } from '../types/ide';
import { ScopeTag } from './ExamScope';

/** 배울 분야. 오른쪽 배우기에는 여기에서 고른 주제가 열린다. */
export type StudyField = 'learning' | 'grammar';
/** 배우는 차례로 적는다. 단추도 이 차례로 놓인다. */
export const fieldNames: Record<StudyField, string> = { grammar: '문법', learning: '자료구조·알고리즘' };
export interface SidebarStudy {
  /** 오른쪽에 열려 있는 분야. 바뀌면 목록도 따라간다. */
  field: StudyField;
  /** 문법은 위쪽에서 고른 언어의 것만 보여 준다. */
  language: StudyLanguage;
  progress?: LearningProgress; grammar?: GrammarBook; theory?: GrammarBook;
  /** 지금 보고 있는 주제 */
  current: Partial<Record<StudyField, string>>;
  /** 이론은 다른 공간에 있어 찾을 때만 함께 나온다. 설정에서 숨겼으면 나오지 않는다. */
  showTheory: boolean;
  /** 주제가 없으면 그 분야의 진도와 다시 풀 문제가 있는 목록을 연다. */
  open(field: StudyField | 'cs', topicId?: string): void;
}
interface Row { id: string; /** 배우는 차례 */ no: number; title: string; /** 묶음을 풀었을 때 붙이는 묶음의 이름 */ from?: string; also?: string; mark?: string; note?: string }
interface Group { id: string; field: StudyField | 'cs'; title: string; short: string; rows: Row[] }

const chip = (on: boolean) => `min-h-11 min-w-0 rounded-lg border px-1 text-[11px] font-semibold ${on ? 'bg-indigo-500/20 text-[var(--text-primary)] border-indigo-400/40' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-transparent'}`;
const solved = (book: GrammarBook | undefined, id: string, count: number) => solvedIn(book, id) || book?.read[id] ? `${solvedIn(book, id)}/${count}` : undefined;
const has = ({ title, also }: Row, word: string) => `${title} ${also ?? ''}`.toLowerCase().includes(word);

export function SidebarLearning({ study }: { study: SidebarStudy }) {
  const [shown, setField] = useState(study.field), [part, setPart] = useState<Partial<Record<StudyField, string>>>({}), [query, setQuery] = useState(''), [sort, setSort] = useState<TopicSort>('order');
  useEffect(() => setField(study.field), [study.field]);
  const word = query.trim().toLowerCase();
  const basic = (id: string, title: string, topics: typeof ALGORITHM_TOPICS): Group => ({ id, field: 'learning', title, short: title, rows: topics.map((topic, i) => ({ id: topic.id, no: i + 1, title: topic.title, also: topic.englishTitle, note: topic.englishTitle.split(' ')[0], mark: study.progress?.topics[topic.id] && progressLabel(study.progress.topics[topic.id]) })) });
  const groups: Group[] = [...(['python', 'c'] as const).map((language): Group => ({ id: language, field: 'grammar', title: language === 'python' ? 'Python 문법' : 'C17 문법', short: language === 'python' ? 'Python' : 'C17', rows: grammarTopics.filter(topic => topic.language === language).map(({ id, title, summary, count }, i) => ({ id, no: i + 1, title, also: summary, mark: solved(study.grammar, id, count) })) })),
    basic('ds', '자료구조', DATA_STRUCTURE_TOPICS), basic('algo', '알고리즘', ALGORITHM_TOPICS),
    ...(study.showTheory ? csSubjects.map((subject): Group => ({ id: subject.id, field: 'cs', title: subject.title, short: subject.title, rows: subject.topics.map(({ id, title, summary, count }, i) => ({ id, no: i + 1, title, also: summary, mark: solved(study.theory, id, count) })) })) : [])];
  const mine = groups.filter(group => group.field === shown && (shown !== 'grammar' || group.id === study.language));
  const chosen = shown === 'grammar' ? 'all' : part[shown] ?? 'all', picked = mine.filter(group => chosen === 'all' || group.id === chosen);
  // 여러 묶음을 중요도순으로 볼 때는 묶음을 풀어 한 줄로 세우고 묶음의 이름을 붙인다.
  const mixed = sort === 'weight' && picked.length > 1, tagged = picked.flatMap(group => group.rows.map(row => ({ ...row, from: group.short })));
  const list: Group[] = (word ? groups.map(group => ({ ...group, rows: group.rows.filter(row => has(row, word)) })) : mixed ? [{ id: 'mixed', field: shown, title: '중요한 것부터', short: '', rows: byWeight(tagged) }] : sort === 'weight' ? picked.map(group => ({ ...group, rows: byWeight(group.rows) })) : picked).filter(group => group.rows.length);
  const tabs = shown === 'grammar' ? [] : [['all', '전체'], ...mine.map(group => [group.id, group.short])];

  return <div className="flex min-h-0 flex-1 flex-col">
    <div className="space-y-1.5 border-b border-[var(--border-subtle)] p-2">
      <div className="relative"><Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
        <input data-help="topic-search" type="search" aria-label="주제 검색" value={query} onChange={event => setQuery(event.target.value)} placeholder="모든 분야에서 주제 찾기"
          className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none" /></div>
      {!word && <><div data-help="topic-field" role="group" aria-label="학습할 분야" className="flex gap-1">{(Object.keys(fieldNames) as StudyField[]).map(id => <button key={id} type="button" aria-pressed={shown === id} onClick={() => setField(id)}
        className={`${chip(shown === id)} ${id === 'learning' ? 'flex-[1.7]' : 'flex-1'} whitespace-nowrap tracking-tight`}>{fieldNames[id]}</button>)}</div>
        {tabs.length > 0 && <div data-help="topic-filter" role="group" aria-label="목록 추리기" className="flex flex-wrap gap-x-1">
          {tabs.map(([id, name]) => <button key={id} type="button" aria-pressed={chosen === id} onClick={() => setPart({ ...part, [shown]: id })}
            className={`min-h-11 flex-auto whitespace-nowrap border-b-2 px-1.5 text-[11px] font-semibold ${chosen === id ? 'border-indigo-400 text-[var(--text-primary)]' : 'border-transparent text-[var(--text-secondary)]'}`}>{name}</button>)}</div>}
        <div data-help="topic-sort" role="group" aria-label="보는 차례" className="flex gap-1">{(Object.keys(sortNames) as TopicSort[]).map(id => <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)}
          className={`${chip(sort === id)} flex-1`}>{sortNames[id]}</button>)}</div></>}
    </div>
    {!word && shown !== 'learning' && <div className="px-2 pt-2"><button data-help="topic-home" type="button" onClick={() => study.open(shown)}
      className="flex min-h-11 w-full items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"><ListChecks className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />진도와 다시 풀 문제</button></div>}
    <div data-help="topic-list" className="scroll-pane flex-1 space-y-3 p-2">
      {sort === 'weight' && !word && <p className="px-1.5 text-[11px] text-[var(--text-secondary)]">별이 많은 주제, 옛 기출, 범위의 차례입니다. 앞의 번호는 배우는 차례입니다.</p>}
      {list.map(group => <section key={group.id} aria-label={group.title}><h3 className="mb-1 px-1.5 text-[11px] font-bold text-[var(--accent)]">{group.title} ({group.rows.length})</h3>
        <div className="space-y-0.5">{group.rows.map(row => { const on = group.field === study.field && study.current[group.field] === row.id; return <button key={row.id} type="button" aria-current={on || undefined} onClick={() => study.open(group.field, row.id)}
          className={`flex min-h-10 w-full items-center gap-1 rounded-md border px-1.5 py-1 text-left text-xs transition-colors ${on ? 'border-indigo-400/40 bg-indigo-500/20 font-semibold text-[var(--text-primary)]' : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}`}>
          <span className="topic-no" data-no={row.no} /><span className="min-w-0">{row.title}{row.from && <small className="block text-[10px] font-normal text-[var(--text-secondary)]">{row.from}</small>}</span><span className="mr-auto shrink-0"><ScopeTag topicId={row.id} /></span>
          {row.mark ? <span className="shrink-0 text-[11px] font-semibold">{row.mark}</span> : row.note && <span className="max-w-[64px] shrink-0 truncate text-[10px] text-[var(--text-muted)]">{row.note}</span>}</button>; })}</div></section>)}
      {!list.length && <p className="px-1.5 text-xs text-[var(--text-secondary)]">찾는 주제가 없습니다. 다른 말로 찾아보세요.</p>}
    </div></div>;
}
