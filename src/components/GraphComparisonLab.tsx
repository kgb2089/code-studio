import { useState } from 'react';
import type { StudyLanguage as Language } from '../types/ide';
import type { Graph, Traversal } from '../learning/graphComparison';
import { graphCode, matchesGraph } from '../learning/graphCode';
import type { OutputRunner } from '../learning/sortComparison';

interface Props {
  graph: Graph;
  rows: [Traversal, Traversal];
  target: number;
  descending: boolean;
  change: (target: number, descending: boolean) => void;
  selected: Traversal;
  select: (id: string, step: number) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  busy: boolean;
  run?: OutputRunner;
  copy: (code: string, lang: Language, name: string) => void;
}

const button = 'min-h-11 px-2 rounded-lg border border-[var(--border-strong)] font-semibold aria-pressed:border-teal-500 aria-pressed:bg-teal-500/15 disabled:opacity-50';

function GraphRun({graph, rows, target, descending, lang, setLang, busy, run, copy}: Props) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const code = graphCode(graph, target, descending, lang);
  const label = lang === 'python' ? 'Python' : 'C17';

  async function check() {
    if (busy || running || !run) return;
    setRunning(true);
    setError('');
    setVerified(false);
    try {
      const result = await run(lang, code);
      if (!result || result.terminatedReason === 'user') setError('비교를 중단했습니다. 같은 그래프로 다시 시도하세요.');
      else if (!result.ok) setError('실행하지 못했습니다. 엔진과 시간 제한을 확인하세요.');
      else if (!matchesGraph(rows, target, lang, result)) setError('출력이 불완전하거나 방문 순서 또는 경로가 다릅니다.');
      else setVerified(true);
    } catch {
      setError('실행 결과를 받지 못했습니다. 엔진을 확인한 뒤 다시 시도하세요.');
    } finally {
      setRunning(false);
    }
  }
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-1.5">
      {(['python','c'] as const).map(l => <button type="button" key={l} className={button}
        aria-pressed={lang === l} disabled={running} onClick={() => setLang(l)}>
        {l === 'python' ? 'Python' : 'C17'} 탐색
      </button>)}
      <button type="button" className="flex-1 whitespace-nowrap min-h-11 px-2 rounded-lg bg-teal-400 font-bold text-slate-950 disabled:opacity-50"
        disabled={busy || running || !run} onClick={() => void check()}>
        {running ? '대조 중…' : verified ? '다시 대조' : '두 탐색 실행'}
      </button>
    </div>
    {verified && <div role="status" className="rounded-lg bg-emerald-500/15 p-2 font-semibold">
      {label} 실행 일치 · 두 방문 순서와 발견 경로
    </div>}
    {error && <div role="alert">{error}</div>}
    <details>
      <summary className="cursor-pointer py-2 font-semibold">{label} 탐색 비교 코드 보기</summary>
      <pre className="selectable-text max-h-64 overflow-auto text-[11px]">{code}</pre>
      <button type="button" className={button} onClick={() => copy(code, lang, lang === 'python' ? 'graph-compare.py' : 'graph-compare.c')}>
        비교 코드 편집기로 복사
      </button>
    </details>
  </div>;
}

export function GraphComparisonLab(props: Props) {
  const {graph, rows, target, descending, change, selected, select} = props;
  const [dfs, bfs] = rows;
  const first = dfs.order.findIndex((u,i) => u !== bfs.order[i]);
  const gap = dfs.pathTo(target).length - bfs.pathTo(target).length;
  return <section aria-label="그래프 탐색 비교" className="px-3 pb-2 space-y-2.5 leading-relaxed tabular-nums break-words">
    <div className="flex flex-wrap items-center gap-2">
      <b>시작 {graph.start} → 목표</b>
      <select aria-label="목표 정점" value={target} onChange={e => change(Number(e.target.value), descending)}
        className={button+' bg-[var(--bg-surface)] max-w-full'}>
        {graph.nodes.map(u => <option key={u} value={u}>{u}</option>)}
      </select>
      {[false, true].map(reverse => <button type="button" key={String(reverse)} className={button}
        aria-pressed={descending === reverse} onClick={() => change(target, reverse)}>
        {reverse ? '큰 번호부터' : '작은 번호부터'}
      </button>)}
    </div>
    <p>각 정점에서 이웃 번호를 {descending ? '내림차순' : '오름차순'}으로 살핍니다. 이미 발견한 이웃은 건너뜁니다.
      시작점의 이웃은 {dfs.adj.get(graph.start)!.join(' → ') || '없음'}입니다.</p>
    {rows.map(row => {
      const path = row.pathTo(target);
      const step = row.steps.findIndex(s => s.state.found === target);
      const id = 'algo-' + row.method.toLowerCase();
      return <div key={id} className="space-y-1.5 rounded-lg bg-[var(--bg-elevated)] p-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <button type="button" className={button} aria-pressed={selected === row}
            onClick={() => select(id, 0)}>{row.method} 단계 보기</button>
          {step >= 0 && <button type="button" className={button} aria-label={row.method+' 목표 발견 단계'}
            onClick={() => select(id, step)}>발견 순간 보기</button>}
        </div>
        <div>{row === dfs ? '호출 스택 · 한 갈래를 끝까지 탐색한 뒤 돌아옵니다.' : '큐 · 먼저 넣은 정점부터 꺼내 방문합니다.'}</div>
        <div>방문 순서 · {row.order.join(' → ')}</div>
        <div className="rounded-md bg-teal-500/10 px-2 py-1 font-bold">
          발견 경로 · {path.length ? path.join(' → ')+' · 간선 '+(path.length-1)+'개' : '도달 불가'}
        </div>
      </div>;
    })}
    <div aria-live="polite" className="space-y-1">
      <p>{first < 0 ? '두 방문 순서가 같습니다.' : `${first+1}번째 방문에서 처음 갈립니다. DFS는 정점 ${dfs.order[first]}, BFS는 정점 ${bfs.order[first]}에 도착합니다.`}</p>
      <p>목표를 찾은 뒤에도 탐색을 계속합니다. 경로는 처음 발견한 부모를 따라 복원합니다.</p>
      <strong>{!bfs.parent.has(target) ? '시작점과 목표가 연결되어 있지 않습니다.'
        : target === graph.start ? '시작점이 목표라서 이동할 필요가 없습니다.'
        : gap ? `BFS가 찾은 경로는 DFS 경로보다 간선이 ${gap}개 적습니다.` : '두 경로의 간선 수가 같습니다.'}</strong>
      <p>가중치가 없는 그래프에서 BFS는 가까운 순서로 탐색해 최소 간선 수를 보장합니다. DFS는 더 긴 길을 먼저 찾을 수 있습니다.</p>
    </div>
    <GraphRun key={JSON.stringify([graph.edges, graph.start, target, descending, props.lang])} {...props} />
  </section>;
}
