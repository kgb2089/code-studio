import { containerWords } from '../engines/pythonValues';
import type { Language } from '../types/ide';
import type { TraceValue } from '../types/trace';
import type { DictCard } from './pythonDictSteps';

const badge = {
  '추가': 'bg-emerald-100 text-emerald-900',
  '삭제': 'bg-rose-100 text-rose-900',
  '수정': 'bg-amber-100 text-amber-900',
  '내부 변경': 'bg-sky-100 text-sky-900',
  '참조 변경': 'bg-violet-100 text-violet-900',
};

interface Props {
  language?: Language;
  card: DictCard;
  lists: Map<string, number>;
  dicts: Map<string, number>;
  previous?: { lists: { numbers: Map<string, number> }; dicts: { numbers: Map<string, number> } };
}

export function DictionaryView({ card, lists, dicts, previous, language = 'python' }: Props) {
  const words = containerWords(language);
  const { name, number, rows, size, limited } = card;
  const title = words.dict + ' #' + number;
  function target(value: TraceValue, listIds = lists, dictIds = dicts) {
    const id = value.targetAddress;
    if (!id) return;
    if (listIds.has(id)) return words.list + ' #' + listIds.get(id);
    if (dictIds.has(id)) return words.dict + ' #' + dictIds.get(id);
  }
  return (
    <section data-dict-number={number} aria-label={name + ' ' + title}
      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-[var(--border-subtle)] bg-[var(--bg-root)]/40 px-3 py-2 text-xs">
        <span className="break-all font-mono font-bold">{name}</span>
        <span className="font-semibold text-[var(--accent)]">{title}</span>
        {card.type === 'Map' && <span>Map</span>}
        <span className="ml-auto text-[var(--text-secondary)]">키 {size}개</span>
        {limited && <span className="w-full text-[var(--text-secondary)]">앞 25개만 기록 · 보이지 않는 키의 추가·삭제는 확정할 수 없습니다.</span>}
      </div>
      {size === 0 && <div className="px-3 py-2 text-xs text-[var(--text-secondary)]">{language === 'javascript' ? '키가 없습니다.' : <>빈 딕셔너리 {'{}'}</>}</div>}
      {!!rows.length && (
        <table aria-label={name + ' 키와 값'} className="w-full table-fixed text-left text-[11px]">
          <thead className="text-[var(--text-secondary)]">
            <tr><th className="w-[31%] px-3 py-1.5">키</th><th className="px-1 py-1.5">값</th>
              <th className="w-[72px] px-1 py-1.5 text-center">변화</th></tr>
          </thead>
          <tbody>
            {rows.map(({ id, label, value, old, change }) => {
              const ref = target(value);
              const deleted = change === '삭제';
              const oldRef = old && previous && change === '참조 변경'
                ? target(old, previous.lists.numbers, previous.dicts.numbers) : undefined;
              return (
                <tr key={id} data-dict-change={change} className={'border-t border-[var(--border-subtle)] ' +
                  (change ? 'bg-[var(--bg-elevated)]' : '')}>
                  <th scope="row" className="break-all px-3 py-2 font-mono font-medium">{label}</th>
                  <td className="break-all px-1 py-2 font-mono">
                    {old && old.display !== value.display &&
                      <span className="text-[var(--text-secondary)]">{old.display} → </span>}
                    <span>{value.display}</span>
                    {!deleted && ref && <span data-dict-target={ref} className="block text-[var(--accent)]">
                      {oldRef ? oldRef + ' → ' + ref : '→ ' + ref}
                    </span>}
                  </td>
                  <td className="px-1 py-2 text-center">{change &&
                    <span className={'whitespace-nowrap rounded px-1.5 py-0.5 font-semibold ' + badge[change]}>{change}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
