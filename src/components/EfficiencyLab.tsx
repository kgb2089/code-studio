import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { efficiencyOf, rivalsOf } from '../learning/efficiency';
import { amount, guessOptions, pointsOf, short, ticksTo, times, withJosa, type Point } from '../learning/efficiency/analysis';
import { expectedLines, growths, type Efficiency, type Growth } from '../learning/efficiency/types';
import { sameOutput } from '../learning/labs/types';
import type { OutputRunner } from '../learning/sortComparison';
import type { StudyLanguage as Language } from '../types/ide';
import './efficiency.css';

export interface EfficiencyProps {
  topicId: string;
  lang: Language;
  setLang(lang: Language): void;
  busy: boolean;
  run?: OutputRunner;
  copy(code: string, lang: Language, name: string): void;
}
const button = 'min-h-11 rounded-lg border border-[var(--border-strong)] px-2.5 font-semibold disabled:opacity-45 aria-pressed:border-sky-500 aria-pressed:bg-sky-500/15';
const names: Record<Language, string> = { python: 'Python', c: 'C17' };
const firstShown = 3;

interface Line { id: string; label: string; color: string; points: Point[]; main: boolean; square?: boolean }

const Key = ({ color, square }: { color: string; square?: boolean }) => <svg aria-hidden className="efficiency-key" viewBox="0 0 18 10">
  <line x1={0} y1={5} x2={18} y2={5} stroke={color} strokeWidth={2} />{square ? <rect x={5} y={1} width={8} height={8} fill={color} /> : <circle cx={9} cy={5} r={4} fill={color} />}
</svg>;

function Chart({ lines, sizes, theory, log, at, setAt, label }: { lines: Line[]; sizes: readonly number[]; theory?: Growth; log: boolean; at: number; setAt(at: number): void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  useEffect(() => {
    const el = box.current!, fit = () => { if (el.clientWidth) setWidth(el.clientWidth); };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const main = lines.find(line => line.main)!, last = main.points.at(-1)!;
  // 이론의 선은 모양만 말하므로 마지막 점에 높이를 맞춘다.
  const from = sizes[0], smooth = theory && theory.id !== 'factorial';
  const grid = smooth ? Array.from({ length: 41 }, (_, i) => from * (last.n / from) ** (i / 40)) : main.points.map(point => point.n);
  const expected = theory && last.count ? grid.map(n => ({ n, count: last.count * theory.of(n) / theory.of(last.n) })) : undefined;
  const top = Math.max(1, ...lines.flatMap(line => line.points.map(point => point.count)), ...(expected ?? []).map(point => point.count));
  const ticks = ticksTo(top, log), high = ticks.at(-1)!, height = 214;
  const area = { left: Math.max(...ticks.map(value => short(value).length)) * 7 + 10, right: width - 14, top: 12, bottom: height - 24 };
  const end = last.n;
  const doubling = sizes[1] / sizes[0] === 2 && sizes[2] / sizes[1] === 2;
  const x = (n: number) => area.left + 8 + (area.right - area.left - 8) * (log && doubling ? Math.log(n / from) / Math.log(end / from) : (n - from) / (end - from));
  const y = (value: number) => area.bottom - (area.bottom - area.top) * (log ? Math.log(Math.max(1, value)) / Math.log(high) : value / high);
  const path = (points: readonly { n: number; count: number }[]) => points.map((point, i) => `${i ? 'L' : 'M'}${x(point.n).toFixed(1)} ${y(point.count).toFixed(1)}`).join(' ');
  // 글자가 겹치지 않게 오른쪽부터 자리가 있는 크기만 적는다.
  const labels: number[] = [];
  for (const n of sizes.slice(0, main.points.length).reverse()) if (!labels.length || x(labels.at(-1)!) - x(n) > 30) labels.push(n);
  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left, px = event.clientX - left;
    let best = 0;
    main.points.forEach((point, i) => { if (Math.abs(x(point.n) - px) < Math.abs(x(main.points[best].n) - px)) best = i; });
    setAt(best);
  };
  return <div ref={box}><svg className="efficiency-chart" height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} onPointerDown={pick} onPointerMove={pick}>
    {ticks.map(value => <g key={value}><line x1={area.left} x2={area.right} y1={y(value)} y2={y(value)} stroke="var(--border-subtle)" strokeWidth={1} />
      <text x={area.left - 5} y={y(value) + 4} textAnchor="end">{short(value)}</text></g>)}
    {labels.map(n => <text key={n} x={x(n)} y={area.bottom + 16} textAnchor="middle">{amount(n)}</text>)}
    <text x={area.left - 5} y={area.bottom + 16} textAnchor="end">N</text>
    <line x1={x(sizes[at])} x2={x(sizes[at])} y1={area.top} y2={area.bottom} stroke="var(--border-strong)" strokeWidth={1} />
    {[...lines].sort((a, b) => Number(a.main) - Number(b.main)).map(line => <g key={line.id} data-line={line.id}>
      <path d={path(line.points)} fill="none" stroke={line.color} strokeWidth={line.main ? 3 : 2} strokeLinejoin="round" strokeLinecap="round" />
      {line.points.map(point => line.square
        ? <rect key={point.n} x={x(point.n) - 4} y={y(point.count) - 4} width={8} height={8} fill={line.color} stroke="var(--bg-surface)" strokeWidth={2} paintOrder="stroke" />
        : <circle key={point.n} cx={x(point.n)} cy={y(point.count)} r={line.main ? 5 : 4} fill={line.color} stroke="var(--bg-surface)" strokeWidth={2} paintOrder="stroke" />)}
    </g>)}
    {expected && <path d={path(expected)} data-line="theory" fill="none" stroke="var(--text-primary)" strokeWidth={1.5} strokeDasharray="5 5" />}
  </svg></div>;
}

/** 화면에서 센 횟수를 실제 프로그램의 출력과 대조하고, 걸린 시간을 참고로 남긴다. */
function RealCode({ item, lang, setLang, busy, run, copy }: EfficiencyProps & { item: Efficiency }) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [spent, setSpent] = useState<Partial<Record<Language, number>>>({});
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const code = useMemo(() => item.code(lang), [item, lang]), expected = useMemo(() => expectedLines(item), [item]);
  async function check() {
    if (busy || running || !run) return;
    setRunning(true); setError('');
    let problem = '', time: number | undefined;
    try {
      const result = await run(lang, code);
      if (!result || result.terminatedReason === 'user') problem = '실행을 중단했습니다. 다시 시도하세요.';
      else if (!result.ok) problem = '실행하지 못했습니다. 엔진과 시간 제한을 확인하세요.';
      else if (!sameOutput(result.stdout, expected)) problem = '실행한 횟수가 위의 표와 다릅니다.';
      else time = result.executionTimeMs;
    } catch { problem = '실행 결과를 받지 못했습니다. 엔진을 확인한 뒤 다시 시도하세요.'; }
    if (!mounted.current) return;
    setError(problem); setRunning(false);
    if (time !== undefined) setSpent(old => ({ ...old, [lang]: time }));
  }
  const measured = (['python', 'c'] as const).filter(value => spent[value] !== undefined);
  return <div className="grid grid-cols-1 gap-2">
    <h4 className="m-0 font-bold">실제 코드로 세어 보기</h4>
    <div className="flex flex-wrap gap-1.5">
      {(['python', 'c'] as const).map(value => <button key={value} type="button" className={button} aria-pressed={lang === value} disabled={running} onClick={() => { setLang(value); setError(''); }}>{names[value]} 코드</button>)}
      <button type="button" className="min-h-11 flex-1 whitespace-nowrap rounded-lg bg-[var(--learning-action)] px-3 font-bold text-white disabled:opacity-50" disabled={busy || running || !run} onClick={() => void check()}>{running ? '실행 중…' : '실행해 횟수 확인'}</button>
    </div>
    {error && <p role="alert" className="m-0 rounded-lg bg-rose-500/15 p-2 font-semibold">{error}</p>}
    {measured.length > 0 && <div role="status" className="grid grid-cols-1 gap-1 rounded-lg bg-emerald-500/15 p-2">
      <p className="m-0 font-semibold">{measured.map(value => names[value]).join('과 ')} 실행 일치 · 횟수 {expected.length * item.metrics.length}개</p>
      <p className="m-0">걸린 시간 · {measured.map(value => `${names[value]} ${amount(spent[value]!)}ms`).join(', ')}</p>
      <p className="m-0 text-[var(--text-secondary)]">시간은 이 기기에서 모든 크기를 한 번씩 돌린 값이라 잴 때마다 달라집니다. 횟수는 언어와 기기가 달라도 같습니다.</p>
    </div>}
    <details>
      <summary className="cursor-pointer py-2 font-semibold">{names[lang]} 코드 보기</summary>
      <pre className="selectable-text max-h-72 overflow-auto text-[11px]">{code}</pre>
      <button type="button" className={`${button} mt-2`} onClick={() => copy(code, lang, `${item.topicId.replace('algo-', '')}-efficiency.${lang === 'python' ? 'py' : 'c'}`)}>코드를 편집기로 복사</button>
    </details>
  </div>;
}

export function EfficiencyLab(props: EfficiencyProps) {
  const item = efficiencyOf(props.topicId)!, rivals = rivalsOf(item);
  const [variant, setVariant] = useState(item.variants[0].id);
  const [metric, setMetric] = useState(0);
  const [shown, setShown] = useState(firstShown);
  const [at, setAt] = useState(firstShown - 1);
  const [log, setLog] = useState(false);
  const [rivalId, setRivalId] = useState('');
  const [said, setSaid] = useState('');
  const rival = rivals.find(other => other.topicId === rivalId);
  const all = useMemo(() => item.variants.map(value => pointsOf(item, value.id, metric)), [item, metric]);
  const other = useMemo(() => rival && pointsOf(rival, variant, metric), [rival, variant, metric]);
  const index = item.variants.findIndex(value => value.id === variant), chosen = item.variants[index], count = item.metrics[metric];
  const growthId = chosen.growth[metric], growth = growthId && growths[growthId];
  const points = all[index], visible = points.slice(0, shown), spot = Math.min(at, shown - 1), last = visible.at(-1)!, before = visible.at(-2)!;
  const unit = count.id === 'space' ? '칸' : '번';
  const lines: Line[] = item.variants.map((value, i) => ({ id: value.id, label: value.label, color: `var(--line-${i + 1})`, points: all[i].slice(0, shown), main: i === index }));
  const drawn = other ? [...lines.filter(line => line.main), { id: 'rival', label: rival!.title, color: 'var(--text-primary)', points: other.slice(0, shown), main: false, square: true }] : lines;
  const same = other ? [] : lines.filter(line => !line.main && line.points.every((point, i) => point.count === visible[i].count));
  const options = shown < item.sizes.length ? guessOptions(item.sizes, shown, points.map(point => point.count)) : [];
  const change = (action: () => void) => { action(); setSaid(''); };
  const grow = (to: number, message = '') => { setShown(to); setAt(to - 1); setSaid(message); };
  function guess(value: number) {
    const next = points[shown];
    const rate = `N이 ${amount(last.n)}에서 ${withJosa(amount(next.n), '으로')} 커지자 ${next.ratio && Math.abs(next.ratio - 1) < 0.005 ? '그대로였습니다' : `${times(next.ratio!)}가 됐습니다`}.`;
    grow(shown + 1, value === next.count ? `맞았습니다. ${rate}` : `답은 ${amount(next.count)}${unit}입니다. ${rate}`);
  }
  return <section aria-label={`${item.title} 효율 분석`} className="efficiency grid grid-cols-1 gap-3 px-3 pb-3 leading-relaxed">
    <p className="m-0">같은 일을 크기만 바꾸어 되풀이하며 횟수를 셉니다. 여기서 <b>N은 {item.size}</b>입니다.</p>
    <div role="group" aria-label="세는 것" className="flex flex-wrap gap-1.5">{item.metrics.map((value, i) => <button key={value.id} type="button" className={button} aria-pressed={metric === i} onClick={() => change(() => setMetric(i))}>{value.label}</button>)}</div>
    <p className="m-0 text-[var(--text-secondary)]">{count.what}</p>

    <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5">
      <p className="m-0 font-semibold" aria-live="polite">N이 {amount(item.sizes[spot])}일 때의 {count.label}</p>
      <div role="group" aria-label="입력과 방법" className="efficiency-cases">{lines.map(line => <button key={line.id} type="button" className={`${button} efficiency-case`} aria-pressed={line.main} onClick={() => change(() => setVariant(line.id))}>
        <Key color={line.color} />{line.label}<b>{amount(line.points[spot].count)}</b></button>)}</div>
      {other && <p className="efficiency-case m-0"><Key color="var(--text-primary)" square />{rival!.title} · {chosen.label}<b>{amount(other[spot].count)}</b></p>}
      <Chart lines={drawn} sizes={item.sizes} theory={growth} log={log} at={spot} setAt={setAt}
        label={`${count.label} 횟수 그래프. ${withJosa(chosen.label, '은는')} ${visible.map(point => `N ${amount(point.n)}일 때 ${amount(point.count)}`).join(', ')}입니다.`} />
      <p className="m-0 text-[var(--text-secondary)]">{growth ? <>점선은 <b>{growth.label}</b>의 모양입니다. {growth.about}</> : '이 선에는 맞는 간단한 식이 없어 점선을 그리지 않았습니다.'}{same.length > 0 && ` ${same.map(line => line.label).join(', ')}의 선은 값이 같아 겹쳐 있습니다.`}</p>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={button} aria-pressed={log} onClick={() => setLog(!log)}>로그 눈금</button>
        {rivals.length > 0 && <select aria-label="다른 주제와 견주기" className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 font-semibold" value={rivalId} onChange={event => setRivalId(event.target.value)}>
          <option value="">다른 주제와 견주기</option>{rivals.map(value => <option key={value.topicId} value={value.topicId}>{value.title}</option>)}
        </select>}
      </div>
      {log && <p className="m-0 text-[var(--text-secondary)]">눈금 한 칸이 열 배입니다. 작은 값까지 함께 보이지만 벌어지는 정도는 실제보다 작아 보입니다.</p>}
    </div>

    <div className="grid grid-cols-1 gap-2 rounded-lg bg-sky-500/10 p-2.5">
      {said && <p role="status" className="m-0 font-semibold">{said}</p>}
      {shown < item.sizes.length ? <>
        {options.length > 1 && <div role="group" aria-label="다음 횟수 예측" className="grid grid-cols-1 gap-1.5"><p className="m-0 font-bold">{chosen.label}에서 N이 {amount(item.sizes[shown])}이면 {withJosa(count.label, '은는')} 몇 {unit}일까요?</p>
          <div className="flex flex-wrap gap-1.5">{options.map(value => <button key={value} type="button" className={button} onClick={() => guess(value)}>{amount(value)}{unit}</button>)}</div></div>}
        <div className="flex flex-wrap gap-1.5"><button type="button" className={button} onClick={() => grow(shown + 1)}>N을 {withJosa(amount(item.sizes[shown]), '으로')} 늘리기</button>
          <button type="button" className={button} onClick={() => grow(item.sizes.length)}>끝까지 늘리기</button></div>
      </> : <button type="button" className={button} onClick={() => grow(firstShown)}>작은 크기부터 다시 보기</button>}
    </div>

    <figure className="m-0"><figcaption className="mb-1 font-bold">{chosen.label} · {count.label}</figcaption>
      <p className="m-0 mb-1 text-[var(--text-secondary)]">{chosen.note}</p>
      <div className="overflow-auto"><table className="w-full border-collapse text-right">
        <thead><tr><th scope="col" className="p-1.5">N</th><th scope="col" className="p-1.5">{count.label}</th><th scope="col" className="p-1.5">앞보다</th><th scope="col" className="p-1.5">{growth ? growth.label : '이론'}</th>{other && <th scope="col" className="p-1.5">{rival!.title}</th>}</tr></thead>
        <tbody>{visible.map((point, i) => <tr key={point.n} className="border-t border-[var(--border-subtle)]"><th scope="row" className="p-1.5">{amount(point.n)}</th><td className="p-1.5 font-semibold">{amount(point.count)}</td>
          <td className="p-1.5">{point.ratio === undefined ? '–' : times(point.ratio)}</td><td className="p-1.5">{point.theory === undefined ? '–' : times(point.theory)}</td>{other && <td className="p-1.5">{amount(other[i].count)}</td>}</tr>)}</tbody>
      </table></div>
      {last.ratio !== undefined && last.theory !== undefined && <p className="m-0 mt-1">N이 {amount(before.n)}에서 {withJosa(amount(last.n), '으로')} {times(last.n / before.n)}가 될 때 {withJosa(count.label, '은는')} {times(last.ratio)}가 됐습니다. {growth!.label}대로라면 {times(last.theory)}입니다.</p>}
      <p className="m-0 mt-1 text-[var(--text-secondary)]">이론은 늘어나는 모양만 말합니다. 앞에 곱해진 수와 작은 항은 빼므로 N이 작을 때는 조금 어긋납니다.</p>
    </figure>

    <div className="grid grid-cols-1 gap-1.5"><h4 className="m-0 font-bold">그래프에서 읽을 것</h4>{item.lesson.map(text => <p key={text} className="m-0">{text}</p>)}</div>
    <RealCode {...props} item={item} />
  </section>;
}
