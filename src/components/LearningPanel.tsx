import { topicPacks } from '../learning/topicProblems';
import type { NextLesson } from '../learning/next';
import { NextStep } from './NextStep';
import { ConceptGuide } from './ConceptGuide';
import { EfficiencySection } from './EfficiencySection';
import { ProblemBank } from './ProblemBank';
import type { ProblemSolver } from './ProblemSolve';
import { ReviewNotebook } from './ReviewNotebook';
import { localDay, logCompletion, type DailyLog } from '../learning/daily';
import { ReviewContext, type SetDailyLog, type SetNotebook } from './useNotebook';
import { emptyNotebook, maxNotes, type Notebook } from '../learning/review';
import { LearningDashboard } from './LearningDashboard';
import { CompletionButton, LearningProgressBar } from './LearningProgressBar';
import { emptyProgress, maxProgressInput, progressLabel, recordProgress, resetProgress,
  type Activity, type LearningProgress, type Position } from '../learning/progress';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { LearningPlayback } from './LearningPlayback';
import './learningPanel.css';
import { GraphComparisonLab } from './GraphComparisonLab';
import { graphInput, isTraversal, traverse, type Traversal } from '../learning/graphComparison';
import { SortComparisonLab } from './SortComparisonLab';
import { methods, sortInput, type OutputRunner } from '../learning/sortComparison';
import { KnapsackSpaceLab } from './KnapsackSpaceLab';
import { KnapsackLab } from './KnapsackLab';
import { guideLoaders } from '../learning/guides';
import { inputRules, type ForestState, type MatrixState } from '../learning/moreDesigns';
import type { BucketState } from '../learning/moreSorts';
import { BoundFigure, ForestFigure, MatrixFigure, PolynomialFigure } from './DesignFigures';
import type { BoundState } from '../learning/branchBound';
import type { PolyState } from '../learning/polynomial';
import { bagCode, parseBag, type BagState } from '../learning/knapsack';
import { FibComparisonLab } from './FibComparisonLab';
import { RecursionPrediction } from './RecursionPrediction';
import type { PracticeRunner } from '../learning/prediction';
import { MemoryLab } from './MemoryLab';
import { DeepLabPanel } from './DeepLabPanel';
import { ScopeNote } from './ExamScope';
import { labsOf } from '../learning/labs';
import { recursionInput, recursionCode, recursionHint, type DemoFrame } from '../learning/recursion';
import { TreeDiagram } from './TreeDiagram';
import {
  BookOpen,
  PenLine,
  Code2,
  Copy,
  HelpCircle,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ALL_LEARNING_TOPICS, generateLearningSteps, getLearningTopicById } from '../learning';
import type { StudyLanguage as Language } from '../types/ide';
import type { AlgoStep, LearningTopic } from '../types/learning';

interface LearningPanelProps {
  /** 위쪽에 켜져 있는 언어. 처음 여는 주제의 예제 코드가 이것으로 나온다. */
  topLanguage?: Language;
  /** 앱을 연 뒤에 위쪽에서 언어를 골랐다. 그 뒤로는 주제마다 기억해 둔 언어보다 앞선다. */
  followTop?: boolean;
  runPractice: PracticeRunner;
  runPracticeOutput?: OutputRunner;
  busy: boolean;
  topicId: string;
  dailyLog?: DailyLog;
  solvedDays?: Record<string, number>;
  setDailyLog?: SetDailyLog;
  notebook?: Notebook;
  setNotebook?: SetNotebook;
  stopPractice?: () => void;
  progress?: LearningProgress;
  setProgress?: Dispatch<SetStateAction<LearningProgress>>;
  existingNames?: string[];
  solver?: ProblemSolver;
  isFullscreen: boolean;
  onSelectTopic: (topicId: string) => void;
  openNext?: (next: NextLesson) => void;
  onCopyToEditor: (
    code: string,
    language: Language,
    filename: string,
    sampleInput?: string,
    expectedOutput?: string
  ) => void;
  onToggleFullscreen: () => void;
  /** 사용법에서 찾아온 창을 연다. */
  enter?: LearningWindow;
  onEntered?(): void;
  /** 배우기가 아닌 묶음의 목록. 있으면 주제 대신 보이고, 보던 단계와 적던 값은 그대로 둔다. */
  cover?: ReactNode;
  /** 대시보드에서 주제로 갈 때 배우기로 돌아간다. */
  uncover?(): void;
}
export type LearningWindow = 'bank' | 'dashboard' | 'notes';

function LearningEnds({step}: {step: AlgoStep}) {
  const {items, buf, count, front, rear, top, back, removed} = step.state;
  if (typeof count !== 'number' || (!Array.isArray(buf) && !Array.isArray(items))) return null;
  const ring = Array.isArray(buf);
  const order = ring ? Array.from({length: count}, (_,i) => buf[(Number(front)+i)%buf.length]) : [];
  return (
    <div aria-label="사용 구간과 꺼낸 순서" className="px-3 pt-2 space-y-1 text-[11px] text-[var(--text-primary)]">
      <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono font-semibold">
        <span>{count === 0 ? '비어 있음' : ring && count === buf.length ? '가득 참' : `사용 중 ${count}개`}</span>
        {typeof top === 'number' && <span>top = {top}</span>}
        {typeof front === 'number' && <span>front = {front}</span>}
        {typeof rear === 'number' && <span>rear = {rear} (다음 삽입)</span>}
        {typeof back === 'number' && count > 0 && <span>back = {back}</span>}
      </div>
      {ring && count > 0 && <div>꺼낼 순서　{order.join(' → ')}</div>}
      {Array.isArray(removed) && <div>꺼낸 순서　{removed.join(' → ') || '없음'}</div>}
    </div>
  );
}

/** 수가 놓인 줄과 자릿수마다의 통. 통은 위가 먼저 넣은 쪽이다. */
function BucketFigure({ state: { values, buckets, place, active }, highlights, sorted }: { state: BucketState; highlights: ReadonlySet<number>; sorted: ReadonlySet<number> }) {
  const digits = String(place).length, tall = Math.max(3, ...buckets.map(list => list.length)), width = 304, start = (width - values.length * 30) / 2;
  const word = (value: number) => { const text = String(value), at = text.length - digits; return at < 0 ? <>{text}</> : <>{text.slice(0, at)}<tspan className="fill-sky-600 dark:fill-sky-300" textDecoration="underline">{text[at]}</tspan>{text.slice(at + 1)}</>; };
  return <svg viewBox={`0 0 ${width} ${92 + tall * 26}`} width={width * 1.2} className="block mx-auto max-w-full h-auto" role="img" aria-label={`줄 ${values.join(', ')}. ${buckets.flatMap((list, i) => list.length ? [`${i}번 통 ${list.join(', ')}`] : []).join('. ') || '통이 모두 비어 있음'}`}>
    {values.map((value, i) => <g key={i}><rect x={start + i * 30 + 1} y={4} width={28} height={28} rx={5} fill={highlights.has(i) ? 'rgba(251,191,36,0.32)' : sorted.has(i) ? 'rgba(52,211,153,0.28)' : 'rgba(56,189,248,0.16)'} stroke={highlights.has(i) ? '#f59e0b' : sorted.has(i) ? '#34d399' : '#38bdf8'} /><text x={start + i * 30 + 15} y={23} textAnchor="middle" className="fill-[var(--text-primary)] text-[12px] font-mono font-bold">{word(value)}</text></g>)}
    {buckets.map((list, i) => { const x = i * 30 + 3; return <g key={i}><path d={`M${x} 48V${62 + tall * 26}H${x + 28}V48`} fill={i === active ? 'rgba(251,191,36,0.14)' : 'none'} stroke={i === active ? '#f59e0b' : '#64748b'} strokeWidth={i === active ? 2.5 : 1.5} />
      {list.map((value, k) => <text key={k} x={x + 14} y={68 + k * 26} textAnchor="middle" className="fill-[var(--text-primary)] text-[12px] font-mono font-semibold">{word(value)}</text>)}
      <text x={x + 14} y={80 + tall * 26} textAnchor="middle" className="fill-[var(--text-secondary)] text-xs font-bold">{i}</text></g>; })}
  </svg>;
}

/**
 * 시각화 유형을 모두 지원하는 2D SVG 인터랙티브 캔버스
 */
function LearningSvgCanvas({ topic, step, language }: { topic: LearningTopic; step: AlgoStep; language: Language }) {
  const st = step.state || {};
  const highlights = new Set(step.highlights || []);
  const secondary = new Set(step.secondaryHighlights || []);
  const sorted = new Set(step.sortedIndices || []);
  const foundIdx = step.foundIndex;

  // 1. 막대 정렬 시각화 (Bubble, Selection, Insertion, Merge, Quick, Heap, Shell Sort)
  if (topic.visualKind === 'bars') {
    const values = (st.values as number[]) || [];
    const maxVal = Math.max(1, ...values.map((v) => Math.abs(v)));
    const barW = Math.max(24, Math.min(44, Math.floor(420 / Math.max(1, values.length)) - 6),
      ...values.map(v=>String(v).length*7+4));
    const gap = 6;
    const width = Math.max(280, values.length * (barW + gap) + 28);
    const height = 190;

    return (
      <svg width={width} height={height} className="block mx-auto">
        {values.map((val, idx) => {
          const barH = Math.max(18, Math.round((Math.abs(val) / maxVal) * 128));
          const x = 14 + idx * (barW + gap);
          const y = 154 - barH;
          let fill = '#38bdf8';
          if (sorted.has(idx)) fill = '#34d399';
          if (highlights.has(idx)) fill = '#fbbf24';
          if (secondary.has(idx)) fill = '#f43f5e';
          return (
            <g key={idx}>
              <rect x={x} y={y} width={barW} height={barH} rx={5} fill={fill} opacity={0.9} />
              <text
                x={x + barW / 2}
                y={y - 5}
                textAnchor="middle"
                className="fill-[var(--text-primary)] text-[11px] font-mono font-bold"
              >
                {val}
              </text>
              <text
                x={x + barW / 2}
                y={172}
                textAnchor="middle"
                className="fill-[var(--text-muted)] text-[10px] font-mono"
              >
                {idx}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // 2. 배열 / 탐색 / 문자열 / 그리디
  if (topic.visualKind === 'array' || topic.visualKind === 'string') {
    const items = (topic.visualKind === 'string' ? (st.chars as string[]) : (st.items as Array<number | string>)) || [];
    const pointers = step.pointers || {};
    const range = st.range as [number, number] | undefined;
    const cellW = Math.max(46, Math.min(72, Math.floor(440 / Math.max(1, items.length))));
    const width = Math.max(260, items.length * cellW + 24);

    return (
      <svg width={width} height={116} className="block mx-auto">
        {items.map((item, idx) => {
          const x = 12 + idx * cellW;
          const outOfRange = range && (idx < range[0] || idx > range[1]);
          const ptrLabels = Object.entries(pointers)
            .filter(([, pIdx]) => pIdx === idx)
            .map(([k]) => k);
          let fill = 'rgba(148,163,184,0.12)';
          let stroke = '#475569';
          if (foundIdx === idx) {
            fill = 'rgba(52,211,153,0.28)';
            stroke = '#34d399';
          } else if (highlights.has(idx)) {
            fill = 'rgba(251,191,36,0.25)';
            stroke = '#fbbf24';
          } else if (secondary.has(idx)) {
            fill = 'rgba(244,63,94,0.25)';
            stroke = '#f43f5e';
          }
          return (
            <g key={idx} opacity={outOfRange ? 0.3 : 1}>
              {ptrLabels.length > 0 && (
                <text
                  x={x + cellW / 2}
                  y={18}
                  textAnchor="middle"
                  className="fill-amber-400 text-[11px] font-mono font-bold"
                >
                  {ptrLabels.join(',')}
                </text>
              )}
              <rect
                x={x + 3}
                y={28}
                width={cellW - 6}
                height={44}
                rx={7}
                fill={fill}
                stroke={stroke}
                strokeWidth={highlights.has(idx) || foundIdx === idx ? 2 : 1}
              />
              <text
                x={x + cellW / 2}
                y={55}
                textAnchor="middle"
                className="fill-[var(--text-primary)] text-xs font-mono font-bold"
              >
                {String(item).slice(0, 8)}
              </text>
              <text
                x={x + cellW / 2}
                y={88}
                textAnchor="middle"
                className="fill-[var(--text-muted)] text-[10px] font-mono"
              >
                [{idx}]
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // 3. 연결 리스트 / 이중 연결 리스트
  if (topic.visualKind === 'linked-list' || topic.visualKind === 'doubly-linked-list') {
    const nodes = (st.nodes as number[]) || [];
    const doubly = topic.visualKind === 'doubly-linked-list';
    const empty = language === 'python' ? 'None' : 'NULL';
    const pending = st.pending as number | undefined;
    const left = pending === undefined ? 16 : 118;
    const boxW = 68;
    const gap = 34;
    const width = Math.max(280, nodes.length * (boxW + gap) + left + 70);

    return (
      <svg width={width} height={106} className="block mx-auto">
        <defs>
          <marker id="ll-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 Z" fill="#38bdf8" />
          </marker>
          <marker id="ll-back" markerWidth="7" markerHeight="7" refX="1" refY="3.5" orient="auto">
            <path d="M7,0 L0,3.5 L7,7 Z" fill="#a78bfa" />
          </marker>
        </defs>
        {pending !== undefined && (
          <g className="fill-[var(--text-primary)] text-xs" textAnchor="middle">
            <text x={50} y={18}>새 노드</text>
            <rect x={16} y={28} width={boxW} height={42} rx={8} fill="#10b98122" stroke="#10b981" />
            <text x={50} y={54}>{pending}</text>
            {nodes.length ? <line x1={84} y1={49} x2={114} y2={49} stroke="#38bdf8" strokeWidth={2} markerEnd="url(#ll-arrow)" />
              : <text x={50} y={88}>next → {empty}</text>}
          </g>
        )}
        {!nodes.length && <text x={left + 6} y={54} className="fill-[var(--text-primary)] text-xs">head → {empty}</text>}
        {nodes.map((val, idx) => {
          const x = left + idx * (boxW + gap);
          const isHl = highlights.has(idx) || foundIdx === idx;
          return (
            <g key={idx}>
              {idx === 0 && (
                <text x={x + boxW / 2} y={18} textAnchor="middle" className="fill-sky-400 text-[10px] font-mono font-bold">
                  HEAD
                </text>
              )}
              <rect
                x={x}
                y={28}
                width={boxW}
                height={42}
                rx={8}
                fill={foundIdx === idx ? 'rgba(52,211,153,0.24)' : isHl ? 'rgba(251,191,36,0.22)' : 'rgba(56,189,248,0.14)'}
                stroke={foundIdx === idx ? '#34d399' : isHl ? '#fbbf24' : '#38bdf8'}
                strokeWidth={isHl ? 2 : 1.5}
              />
              <text
                x={x + boxW / 2}
                y={54}
                textAnchor="middle"
                className="fill-[var(--text-primary)] text-sm font-mono font-bold"
              >
                {val}
              </text>
              {idx < nodes.length - 1 ? (
                <>
                  <line
                    x1={x + boxW}
                    y1={doubly ? 43 : 49}
                    x2={x + boxW + gap - 4}
                    y2={doubly ? 43 : 49}
                    stroke="#38bdf8"
                    strokeWidth="2"
                    markerEnd="url(#ll-arrow)"
                  />
                  {doubly && (
                    <line
                      x1={x + boxW + 4}
                      y1={57}
                      x2={x + boxW + gap}
                      y2={57}
                      stroke="#a78bfa"
                      strokeWidth="1.8"
                      markerStart="url(#ll-back)"
                    />
                  )}
                </>
              ) : (
                <text x={x + boxW + 24} y={53} textAnchor="middle" className="fill-[var(--text-muted)] text-[11px] font-mono">
                  {empty}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  // 4. 스택 (수직 LIFO)
  if (topic.visualKind === 'stack') {
    const items = (st.items as number[]) || [];
    const height = Math.max(150, items.length * 36 + 44);
    return (
      <svg width={220} height={height} className="block mx-auto">
        <rect x={44} y={14} width={132} height={height - 26} rx={8} fill="none" stroke="#475569" strokeDasharray="4 4" />
        {items.length === 0 && (
          <text x={110} y={height / 2} textAnchor="middle" className="fill-[var(--text-muted)] text-xs">
            비어 있음 (Empty)
          </text>
        )}
        {items.map((val, idx) => {
          const y = height - 20 - (idx + 1) * 34;
          const isTop = idx === items.length - 1;
          return (
            <g key={idx}>
              <text x={36} y={y + 19} textAnchor="end" className="fill-[var(--text-secondary)] text-[11px] font-mono">#{(st.ids as number[])[idx]}</text>
              <rect
                x={54}
                y={y}
                width={112}
                height={30}
                rx={6}
                fill={highlights.has(idx) ? 'rgba(251,191,36,0.3)' : isTop ? 'rgba(56,189,248,0.28)' : 'rgba(148,163,184,0.16)'}
                stroke={isTop ? '#38bdf8' : '#64748b'}
                strokeWidth={isTop ? 2 : 1}
              />
              <text x={110} y={y + 20} textAnchor="middle" className="fill-[var(--text-primary)] text-xs font-mono font-bold">
                {val}
              </text>
              {isTop && (
                <text x={182} y={y + 19} className="fill-amber-400 text-[10px] font-mono font-bold">
                  ← TOP
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  // 5. 큐 / 덱
  if (topic.visualKind === 'queue' || topic.visualKind === 'deque') {
    const items = (st.items as number[]) || [];
    const boxW = 54;
    const width = Math.max(260, items.length * (boxW + 8) + 60);
    return (
      <svg width={width} height={96} className="block mx-auto">
        {items.length === 0 ? (
          <text x={width / 2} y={52} textAnchor="middle" className="fill-[var(--text-muted)] text-xs">
            비어 있음 (Empty)
          </text>
        ) : (
          items.map((val, idx) => {
            const x = 30 + idx * (boxW + 8);
            const isFront = idx === 0;
            const isRear = idx === items.length - 1;
            return (
              <g key={idx}>
                {isFront && (
                  <text x={x + boxW / 2} y={18} textAnchor="middle" className="fill-emerald-400 text-[10px] font-mono font-bold">
                    FRONT
                  </text>
                )}
                {isRear && (
                  <text x={x + boxW / 2} y={88} textAnchor="middle" className="fill-sky-400 text-[10px] font-mono font-bold">
                    BACK
                  </text>
                )}
                <rect
                  x={x}
                  y={26}
                  width={boxW}
                  height={42}
                  rx={7}
                  fill={highlights.has(idx) ? 'rgba(251,191,36,0.25)' : 'rgba(56,189,248,0.16)'}
                  stroke={highlights.has(idx) ? '#fbbf24' : '#38bdf8'}
                  strokeWidth={1.5}
                />
                <text x={x + boxW / 2} y={39} textAnchor="middle" className="fill-[var(--text-secondary)] text-[10px] font-mono">#{(st.ids as number[])[idx]}</text>
                <text x={x + boxW / 2} y={58} textAnchor="middle" className="fill-[var(--text-primary)] text-xs font-mono font-bold">
                  {val}
                </text>
              </g>
            );
          })
        )}
      </svg>
    );
  }

  // 6. 원형 큐 (링 버퍼)
  if (topic.visualKind === 'circular-queue') {
    const buf = (st.buf as Array<number | null>) || [];
    const front = Number(st.front ?? 0);
    const rear = Number(st.rear ?? 0);
    const cap = buf.length || 6;
    const cx = 135, cy = 116, r = 76;

    return (
      <svg width={270} height={224} className="block mx-auto">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="5 4" />
        {buf.map((val, idx) => {
          const angle = (idx / cap) * Math.PI * 2 - Math.PI / 2;
          const nx = cx + Math.cos(angle) * r;
          const ny = cy + Math.sin(angle) * r;
          const isF = idx === front;
          const isR = idx === rear;
          return (
            <g key={idx}>
              <circle
                cx={nx}
                cy={ny}
                r={21}
                fill={highlights.has(idx) ? 'rgba(251,191,36,0.28)' : val !== null ? 'rgba(56,189,248,0.22)' : 'rgba(100,116,139,0.12)'}
                stroke={isF && isR ? '#34d399' : isF ? '#34d399' : isR ? '#f43f5e' : '#475569'}
                strokeWidth={isF || isR ? 2.5 : 1.5}
              />
              <text x={nx} y={ny + 4} textAnchor="middle" className="fill-[var(--text-primary)] text-xs font-mono font-bold">
                {val !== null ? val : '-'}
              </text>
              <text x={nx} y={ny - 25} textAnchor="middle" className="fill-[var(--text-muted)] text-[9px] font-mono">
                [{idx}]{isF ? ' F' : ''}{isR ? ' R' : ''}
              </text>
            </g>
          );
        })}
        <text x={cx} y={cy + 4} textAnchor="middle" className="fill-[var(--text-secondary)] text-[11px] font-mono">
          count={String(st.count ?? 0)}/{cap}
        </text>
      </svg>
    );
  }

  if (topic.visualKind === 'buckets') return <BucketFigure state={st as unknown as BucketState} highlights={highlights} sorted={sorted} />;

  if (topic.visualKind === 'forest') return <ForestFigure state={st as unknown as ForestState} />;
  if (topic.visualKind === 'polynomial') return <PolynomialFigure state={st as unknown as PolyState} />;
  if (topic.visualKind === 'bound') return <BoundFigure state={st as unknown as BoundState} />;
  if (topic.visualKind === 'matrix') return <MatrixFigure state={st as unknown as MatrixState} />;

  // 7. 해시 테이블 (체이닝)
  if (topic.visualKind === 'hash-table') {
    const buckets = (st.buckets as number[][]) || [];
    const activeBucket = st.activeBucket as number | undefined;
    const height = Math.max(120, buckets.length * 30 + 16);
    return (
      <svg width={360} height={height} className="block mx-auto">
        {buckets.map((chain, idx) => {
          const y = 8 + idx * 30;
          const isAct = activeBucket === idx;
          return (
            <g key={idx}>
              <rect
                x={10}
                y={y}
                width={52}
                height={24}
                rx={5}
                fill={isAct ? 'rgba(251,191,36,0.28)' : 'rgba(56,189,248,0.16)'}
                stroke={isAct ? '#fbbf24' : '#38bdf8'}
              />
              <text x={36} y={y + 16} textAnchor="middle" className="fill-[var(--text-primary)] text-[11px] font-mono font-bold">
                [{idx}]
              </text>
              {chain.map((k, ci) => {
                const bx = 82 + ci * 64;
                return (
                  <g key={`${idx}_${ci}`}>
                    <line x1={bx - 18} y1={y + 12} x2={bx} y2={y + 12} stroke="#64748b" strokeWidth="1.5" />
                    <rect
                      x={bx}
                      y={y}
                      width={46}
                      height={24}
                      rx={5}
                      fill="rgba(52,211,153,0.18)"
                      stroke="#34d399"
                    />
                    <text x={bx + 23} y={y + 16} textAnchor="middle" className="fill-[var(--text-primary)] text-xs font-mono font-semibold">
                      {k}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    );
  }

  if (topic.visualKind === 'tree') {
    const arr = st.treeArray as (number|null)[];
    const nodes = arr.flatMap((v,i)=>v==null ? [] : [{
      id:i+1, value:String(v), left:arr[2*i+1]!=null?2*i+2:undefined, right:arr[2*i+2]!=null?2*i+3:undefined,
    }]);
    if (!nodes.length) return <div className="py-6 text-center text-sm">{st.inputError?'입력을 확인하세요':'빈 트리'}</div>;
    const visited = st.visited as number[];
    return <div className="text-[11px] space-y-1">
      <strong>{String(st.rule)}</strong>
      <div aria-label="트리 방문 순서">{visited.join(' → ') || '방문 전'}</div>
      <TreeDiagram nodes={nodes} root={1} active={typeof st.activeIndex==='number'?st.activeIndex+1:undefined}
        order={(st.order as number[]).map(i=>i+1)} found={foundIdx===undefined?undefined:foundIdx+1}/>
      <div className="text-[var(--text-secondary)]">#은 배열 칸의 순번 · 원 안은 방문 순서</div>
    </div>;
  }
  // 8. 힙
  if (topic.visualKind === 'heap') {
    const arr = (st.heap as Array<number | null>) || [];
    const width = 420;
    const height = 210;
    const getPos = (idx: number) => {
      const level = Math.floor(Math.log2(idx + 1));
      const posInLevel = idx - (Math.pow(2, level) - 1);
      const countInLevel = Math.pow(2, level);
      const x = ((posInLevel + 0.5) / countInLevel) * (width - 24) + 12;
      const y = 28 + level * 52;
      return { x, y };
    };

    return (
      <svg width={width} height={height} className="block mx-auto">
        {arr.map((val, idx) => {
          if (val === null || val === undefined || idx >= 15) return null;
          const p = getPos(idx);
          const left = 2 * idx + 1;
          const right = 2 * idx + 2;
          return (
            <g key={`edge_${idx}`}>
              {left < arr.length && arr[left] !== null && arr[left] !== undefined && left < 15 && (
                <line x1={p.x} y1={p.y} x2={getPos(left).x} y2={getPos(left).y} stroke="#475569" strokeWidth="1.8" />
              )}
              {right < arr.length && arr[right] !== null && arr[right] !== undefined && right < 15 && (
                <line x1={p.x} y1={p.y} x2={getPos(right).x} y2={getPos(right).y} stroke="#475569" strokeWidth="1.8" />
              )}
            </g>
          );
        })}
        {arr.map((val, idx) => {
          if (val === null || val === undefined || idx >= 15) return null;
          const p = getPos(idx);
          const isFound = foundIdx === idx;
          const isHl = highlights.has(idx);
          return (
            <g key={`node_${idx}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r={17}
                fill={isFound ? '#10b981' : isHl ? '#f59e0b' : '#1e293b'}
                stroke={isFound ? '#34d399' : isHl ? '#fbbf24' : '#38bdf8'}
                strokeWidth={2}
              />
              <text
                x={p.x}
                y={p.y + 4}
                textAnchor="middle"
                className={`${isFound || isHl ? 'fill-slate-950' : 'fill-slate-100'} text-xs font-mono font-bold`}
              >
                {val}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // 9. 그래프 (Graph / DFS / BFS / Dijkstra)
  if (topic.visualKind === 'graph') {
    const nodes = (st.nodes as number[]) || [];
    const edges = (st.edges as Array<{ u: number; v: number; w: number }>) || [];
    const visited = new Set((st.visited as number[]) || []);
    const current = st.current as number | null | undefined;
    const dist = st.dist as Record<number, number | string> | undefined;
    const weighted = Boolean(st.weighted);
    const activeEdge = st.activeEdge as { u: number; v: number } | undefined;

    const path = st.path as number[] | undefined;
    const cx = 180, cy = 105, r = 74;
    const coords = new Map<number, { x: number; y: number }>();
    nodes.forEach((n, idx) => {
      const ang = (idx / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
      coords.set(n, { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
    });

    return (
      <div className="space-y-1.5">
        <svg width={360} height={212} viewBox="0 0 360 212" className="block mx-auto max-w-full">
          {edges.map((e, i) => {
            const a = coords.get(e.u);
            const b = coords.get(e.v);
            if (!a || !b) return null;
            const inPath = path?.some((u, j) => j > 0 && (
              (u === e.u && path[j - 1] === e.v) || (u === e.v && path[j - 1] === e.u)
            ));
            const isAct = activeEdge && ((activeEdge.u === e.u && activeEdge.v === e.v) || (!weighted && activeEdge.u === e.v && activeEdge.v === e.u));
            return (
              <g key={i}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={inPath ? '#14b8a6' : isAct ? '#fbbf24' : '#475569'}
                  strokeWidth={inPath ? 5 : isAct ? 3 : 1.8}
                />
                {e.u === e.v && <circle cx={a.x} cy={a.y - 18} r={10} fill="none" stroke="#64748b" strokeWidth={2} />}
                {weighted && (
                  <text
                    x={(a.x + b.x) / 2}
                    y={(a.y + b.y) / 2 - 4}
                    textAnchor="middle"
                    className="fill-amber-300 text-[11px] font-mono font-bold"
                  >
                    {e.w}
                  </text>
                )}
              </g>
            );
          })}

          {nodes.map((n) => {
            const p = coords.get(n)!;
            const isCur = current === n;
            const isVis = visited.has(n);
            return (
              <g key={n}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={18}
                  fill={isCur ? '#f59e0b' : isVis ? '#10b981' : '#1e293b'}
                  stroke={isCur ? '#fde68a' : isVis ? '#34d399' : '#38bdf8'}
                  strokeWidth={2.2}
                />
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  textLength={String(n).length > 4 ? 32 : undefined}
                  lengthAdjust="spacingAndGlyphs"
                  className={`${isCur || isVis ? 'fill-slate-950' : 'fill-slate-100'} text-xs font-mono font-bold`}
                >
                  {n}
                </text>
                {dist && dist[n] !== undefined && (
                  <text
                    x={p.x}
                    y={p.y + 30}
                    textAnchor="middle"
                    className="fill-sky-300 text-[10px] font-mono font-semibold"
                  >
                    d={dist[n]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {Array.isArray(st.neighbors) && <div className="space-y-1 text-center text-xs text-[var(--text-primary)]">
          <div>방문 순서 · {[...visited].join(' → ') || '방문 전'}</div>
          {current != null && <div>{current}의 이웃 · {(st.neighbors as number[]).join(' → ') || '없음'}</div>}
          {path && <div className="font-bold">목표 {String(st.target)} · {path.length ? path.join(' → ') : st.done ? '도달 불가' : '발견 전'}</div>}
        </div>}
        {Array.isArray(st.frontier) && (
          <div className="text-center text-[11px] font-mono text-[var(--text-secondary)]">
            {String(st.frontierLabel || '대기열')}: [{(st.frontier as number[]).join(', ')}]
          </div>
        )}
      </div>
    );
  }

  // 10. 재귀 호출 스택 시각화
  if (topic.visualKind === 'recursion') {
    const frames = (st.frames ?? []) as DemoFrame[];
    const returned = (st.returned ?? []) as number[];
    return (
      <section aria-label="재귀 학습 단계" className="space-y-2 text-xs text-[var(--text-primary)]">
        <div className="flex justify-between text-[var(--text-secondary)]">
          <span>학습 모형 · 호출 {String(st.calls ?? 0)}회</span>
          <span>깊이 {frames.length} · 반환 {returned.length}회</span>
        </div>
        {frames.slice().reverse().map((f, i) => (
          <div key={f.id} className={`rounded-lg border px-3 py-2 flex flex-wrap justify-between gap-1
            ${i ? 'border-[var(--border-subtle)]' : f.status === 'base' ? 'border-amber-500 bg-amber-500/10'
              : f.status === 'returning' ? 'border-emerald-500 bg-emerald-500/10' : 'border-sky-500 bg-sky-500/10'}`}>
            <b className="font-mono">#{f.id} {f.label}</b>
            {f.left !== undefined && <code>left={f.left}{f.right !== undefined && ` · right=${f.right}`}</code>}
            <span>{i ? '대기' : f.status === 'base' ? '기저 조건 충족' :
              f.status === 'returning' ? `반환 → ${f.result}` : '실행 중'}</span>
          </div>
        ))}
        {st.finalResult !== undefined && <div className="rounded-lg bg-emerald-500/10 p-3 text-center font-bold">
          최종 반환 결과 {String(st.finalResult)}
        </div>}
        {returned.length > 0 && <p className="break-words">반환 순서　{returned.map(id => '#' + id).join(' → ')}</p>}
      </section>
    );
  }

  // 12. N-Queens 체스보드 (백트래킹)
  if (topic.visualKind === 'chessboard') {
    const n = Number(st.n ?? 4);
    const board = (st.board as number[]) || Array(n).fill(-1);
    const tryCell = st.tryCell as [number, number] | undefined;
    const status = String(st.status || '');
    const cell = Math.min(42, Math.floor(220 / n));
    const size = cell * n;

    return (
      <svg width={size + 4} height={size + 4} className="block mx-auto">
        {Array.from({ length: n }, (_, r) =>
          Array.from({ length: n }, (_, c) => {
            const dark = (r + c) % 2 === 1;
            const isTry = tryCell && tryCell[0] === r && tryCell[1] === c;
            let fill = dark ? '#1e293b' : '#334155';
            if (isTry && status === 'conflict') fill = 'rgba(244,63,94,0.6)';
            else if (isTry && status === 'backtrack') fill = 'rgba(251,191,36,0.45)';
            else if (status === 'solved' && board[r] === c) fill = 'rgba(16,185,129,0.5)';
            return (
              <g key={`${r}_${c}`}>
                <rect x={2 + c * cell} y={2 + r * cell} width={cell} height={cell} fill={fill} stroke="#0f172a" />
                {board[r] === c && (
                  <text
                    x={2 + c * cell + cell / 2}
                    y={2 + r * cell + cell / 2 + 6}
                    textAnchor="middle"
                    className="fill-amber-300 text-lg font-bold"
                  >
                    ♛
                  </text>
                )}
              </g>
            );
          })
        )}
      </svg>
    );
  }

  return null;
}

export function LearningPanel({
  runPractice, runPracticeOutput, busy,
  existingNames = [], solver,
  solvedDays, dailyLog, setDailyLog, topicId, progress = emptyProgress, setProgress, notebook = emptyNotebook, setNotebook, stopPractice,
  isFullscreen,
  onSelectTopic, openNext,
  onCopyToEditor,
  onToggleFullscreen,
  enter, onEntered, cover, uncover, topLanguage = 'python', followTop = false,
}: LearningPanelProps) {
  const topic = getLearningTopicById(topicId) || ALL_LEARNING_TOPICS[0];

  const saved = progress.topics[topic.id];
  const initialInput = saved?.input ?? topic.defaultInput;
  const [bankOpen, setBankOpen] = useState(false);
  const [bankTopic, setBankTopic] = useState<string>();
  const openBank = (from?: string) => { setPlaying(false); setBankTopic(from); setBankOpen(true); };
  const [notesOpen, setNotesOpen] = useState(false);
  const openNotes = () => { setPlaying(false); setNotesOpen(true); };
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [destination, setDestination] = useState<{ id: string; section: Activity }>();
  const fieldId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const practiceRef = useRef<HTMLHeadingElement>(null);
  const overviewRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null), jumped = useRef(-1000), [part, setPart] = useState('overview');
  const [inputError, setInputError] = useState(false);
  const [inputText, setInputText] = useState(initialInput);
  const [appliedInput, setAppliedInput] = useState(initialInput);
  const [stepIdx, setStepIdx] = useState(saved?.step ?? 0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(750);
  const [codeLang, setCodeLang] = useState<Language>(followTop ? topLanguage : saved?.language ?? topLanguage);
  // 위쪽에서 고른 언어를 따른다. 이 화면에서 잠깐 다른 언어를 볼 수는 있다.
  const byTop = useRef(false);
  useEffect(() => { if (followTop && topLanguage !== codeLang) { byTop.current = true; setCodeLang(topLanguage); } }, [followTop, topLanguage]);
  const [showHint, setShowHint] = useState(false);
  const [openLab, setOpenLab] = useState('');
  const [writeError, setWriteError] = useState('');
  const labRef = useRef<HTMLDetailsElement>(null);
  const [efficiencyOpen, setEfficiencyOpen] = useState(false);
  const efficiencyRef = useRef<HTMLDetailsElement>(null);

  const keepSort=useRef<string | undefined>(undefined);
  const [sortOriginal,setSortOriginal]=useState(saved?.original ?? initialInput);
  const sortValues=useMemo(()=>topic.visualKind==='bars'
    ? sortInput(appliedInput) ?? sortInput(topic.defaultInput) : undefined,[topic,appliedInput]);
  // 여섯 정렬의 비교에 들어 있는 주제
  const compared = sortValues && methods.some(([name]) => topic.id === `algo-${name}-sort`);

  const [loadedId, setLoadedId] = useState(topic.id);
  const entered = useRef(!!setProgress && !!progress.lastTopicId && progress.lastTopicId !== topic.id);
  const pendingStep = useRef(0);
  const canvas = useRef<HTMLDivElement>(null);
  const [descending, setDescending] = useState(saved?.descending ?? false);
  const [goal, setGoal] = useState<number | undefined>(saved?.goal);
  const graph = useMemo(() => isTraversal(topic.id)
    ? graphInput(appliedInput) ?? graphInput(topic.defaultInput)! : undefined, [topic, appliedInput]);
  const target = graph && goal !== undefined && graph.neighbors.has(goal) ? goal : graph?.nodes[graph.nodes.length - 1] ?? 0;
  const rows = useMemo<[Traversal, Traversal] | undefined>(() => graph && graph.nodes.length <= 12
    ? [traverse(graph, 'DFS', descending), traverse(graph, 'BFS', descending)] : undefined, [graph, descending]);
  const selected = rows?.[topic.id === 'algo-dfs' ? 0 : 1];

  // 비교표에서 넘어온 입력과 단계가 저장된 위치보다 우선한다.
  useEffect(() => {
    if (loadedId === topic.id) return;
    // 대시보드에서 고른 주제는 비교 중인 그래프가 아닌 그 주제의 위치를 복구한다.
    const shared = !destination && (keepSort.current === topic.id || (isTraversal(loadedId) && isTraversal(topic.id)));
    if (shared) {
      setInputText(appliedInput);
    } else {
      setInputText(initialInput);
      setAppliedInput(initialInput);
      setSortOriginal(saved?.original ?? initialInput);
      setDescending(saved?.descending ?? false);
      setGoal(saved?.goal);
      if (followTop) setCodeLang(topLanguage); else if (saved) setCodeLang(saved.language);
    }
    setLoadedId(topic.id);
    entered.current = true;
    keepSort.current = undefined;
    setStepIdx(shared ? pendingStep.current : saved?.step ?? 0);
    pendingStep.current = 0;
    setPlaying(false);
    setShowHint(false);
    setInputError(false);
    setWriteError('');
  }, [topic.id, loadedId]);

  const simulationInput = loadedId === topic.id ? appliedInput : initialInput;
  const steps = useMemo(
    () => selected?.steps ?? generateLearningSteps(topic.id, simulationInput),
    [topic.id, simulationInput, selected]
  );

  const safeIdx = Math.max(0, Math.min(steps.length - 1, stepIdx));
  const longInput = appliedInput.length > maxProgressInput;
  const position = useMemo<Position>(() => ({
    input: longInput ? topic.defaultInput : appliedInput,
    step: longInput ? 0 : safeIdx, language: codeLang,
    ...(!longInput && graph ? { descending, goal } : {}),
    ...(!longInput && sortValues && sortOriginal.length <= maxProgressInput ? { original: sortOriginal } : {}),
  }), [longInput, topic, appliedInput, safeIdx, codeLang, graph, descending, goal, sortValues, sortOriginal]);

  // 전환 직전 주제의 입력을 새 주제에 기록하지 않는다. 재생 중 전체 세션 쓰기는 줄인다.
  const previous = useRef(position);
  const clearing = useRef(false);
  const buffered = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    const flush = () => { buffered.current?.(); buffered.current = undefined; };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, [topic.id]);

  useEffect(() => {
    if (!setProgress || loadedId !== topic.id) return;
    if (clearing.current) {
      clearing.current = false;
      previous.current = position;
      return;
    }
    // 위쪽에서 언어만 바꾼 것은 공부를 시작한 것으로 세지 않는다.
    const switched = byTop.current;
    byTop.current = false;
    if (switched && !entered.current && !progress.topics[topic.id]) { previous.current = position; return; }
    if (!entered.current && previous.current === position && (!buffered.current || playing)) return;
    previous.current = position;
    entered.current = false;
    const now = Date.now();
    const commit = () => setProgress(old => recordProgress(old, topic.id, position, undefined, now));
    if (playing && safeIdx % 10 !== 0) buffered.current = commit;
    else {
      buffered.current = undefined;
      commit();
    }
  }, [position, loadedId, topic.id, playing, setProgress, safeIdx, progress]);

  function toggleCompletion(activity: Activity) {
    setPlaying(false);
    buffered.current = undefined;
    const now = Date.now();
    const day = localDay(new Date(now));
    setDailyLog?.(old => logCompletion(old, day, topic.id, activity, !saved?.completed[activity]));
    setProgress?.(old => recordProgress(old, topic.id, position, activity, now));
  }

  function restoreDefaults() {
    setInputError(false);
    setInputText(topic.defaultInput);
    setAppliedInput(topic.defaultInput);
    setSortOriginal(topic.defaultInput);
    setGoal(undefined);
    setDescending(false);
    setStepIdx(0);
    setPlaying(false);
  }

  function clearRecords(all: boolean) {
    clearing.current = true;
    buffered.current = undefined;
    restoreDefaults();
    setShowHint(false);
    setCodeLang(topLanguage);
    setProgress?.(old => resetProgress(old, all ? undefined : topic.id));
  }

  const step = steps[safeIdx] || steps[0];
  const found = selected?.steps.findIndex(s => s.state.found === target) ?? -1;
  const currentStep = selected ? {...step, state: {
    ...step.state, target, done: safeIdx === steps.length - 1,
    path: found >= 0 && found <= safeIdx ? selected.pathTo(target) : [],
  }} : step;

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStepIdx((i) => i + 1), speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, safeIdx, steps.length, speedMs]);

  const recursion = topic.visualKind === 'recursion', rule = inputRules[topic.visualKind];
  const activeInput = recursion && recursionInput(appliedInput) ? appliedInput : topic.defaultInput;
  const appliedRecursion = recursion ? recursionInput(activeInput) : null;
  const bag = topic.visualKind === 'dp-table' ? currentStep.state as BagState : null;
  const example = bag ? bagCode(bag, codeLang) : recursion ? recursionCode(activeInput, codeLang)
    : codeLang === 'python' ? topic.pythonCode : topic.cCode;
  const applyCustomInput = (value = inputText, reordered=false) => {
    setPlaying(false);
    if ((graph && !graphInput(value)) || (recursion && !recursionInput(value)) || (bag && !parseBag(value)) || (sortValues && !sortInput(value)) || (rule && !rule.read(value))) {
      setInputError(true);
      return;
    }
    setInputError(false);
    if (graph && value !== appliedInput) setGoal(undefined);
    if(sortValues && !reordered) setSortOriginal(value);
    setInputText(value);
    setAppliedInput(value);
    setStepIdx(0);
  };

  /** 설명의 예를 단계 그림에 넣는다. step이 -1이면 마지막 단계다. */
  function showExample(value: string, at: number) {
    setDescending(false);
    applyCustomInput(value);
    setStepIdx(at < 0 ? generateLearningSteps(topic.id, value).length - 1 : at);
    jumpTo('steps');
  }

  /** 설명이나 단계 그림을 교재에 담고 필기한다. 담는 코드는 누를 때 불러온다. */
  async function writeOn(what: '설명' | '그림') {
    setPlaying(false); setWriteError('');
    try {
      const { lessonBlocks, stepBlocks } = await import('../textbook/lesson');
      const blocks = what === '그림' ? await stepBlocks(topic, currentStep, safeIdx, steps.length, canvas.current?.querySelector('svg'))
        : lessonBlocks(topic, await guideLoaders[topic.id]?.().then(module => module.default, () => undefined), example, codeLang);
      solver!.book!.write!(blocks, what);
    } catch { setWriteError(`${what}을 담지 못했습니다. 앱을 다시 연 뒤에도 같으면 인터넷에 연결해 앱을 업데이트하세요.`); }
  }
  const writer = (what: '설명' | '그림') => solver?.book?.write && <button type="button" onClick={() => void writeOn(what)}
    className="min-h-11 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"><PenLine className="mr-1 inline h-3.5 w-3.5" aria-hidden />이 {what}에 필기</button>;

  function moveTo(index: number) {
    setPlaying(false);
    setStepIdx(Math.max(0, Math.min(steps.length - 1, index)));
  }

  function placeOf(section: string) {
    const destinations: Record<string, HTMLElement | null> = {
      overview: overviewRef.current, input: inputRef.current, steps: canvas.current, playback: sliderRef.current,
      code: codeRef.current, practice: practiceRef.current, lab: labRef.current, efficiency: efficiencyRef.current,
    };
    return destinations[section];
  }

  function jumpTo(section: string) {
    const element = placeOf(section);
    if (!element) return;
    setPlaying(false);
    element.focus({preventScroll: true});
    element.scrollIntoView?.({block: section === 'input' || section === 'playback' ? 'center' : 'start'});
  }

  function openDashboard() {
    setPlaying(false);
    setDashboardOpen(true);
  }

  function goFromDashboard(id: string, section: Activity) {
    setDashboardOpen(false);
    uncover?.();
    setDestination({ id, section });
    if (id !== topic.id) onSelectTopic(id);
    else if (setProgress) {
      const now = Date.now();
      setProgress(old => recordProgress(old, id, position, undefined, now));
    }
  }

  // 주제 전환과 입력 복구가 끝나고 대화상자가 닫힌 뒤 해당 실습에 초점을 둔다.
  useEffect(() => {
    if (!destination || destination.id !== topic.id || loadedId !== topic.id) return;
    jumpTo(destination.section);
    setDestination(undefined);
  }, [destination, loadedId, topic.id]);

  // 맨 아래의 다음에 배울 것을 눌러도 새 주제는 처음부터 보인다.
  useLayoutEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0; }, [topic.id]);
  useEffect(() => { setPart('overview'); jumped.current = -1000; }, [topic.id]);
  useEffect(() => { if (cover) setPlaying(false); }, [!cover]);
  useEffect(() => {
    if (!enter) return;
    if (enter === 'bank') openBank(); else if (enter === 'dashboard') openDashboard(); else openNotes();
    onEntered?.();
  }, [enter]);

  const draft = inputText !== appliedInput;
  const labs = labsOf(topic.id);
  // 화면에 나오는 차례와 같다. 값을 바꾸는 칸과 재생 단추는 그림과 붙어 있다.
  const parts: [string, string][] = [['overview', '설명'], ['steps', '그림'], ...(labs.length ? [['lab', '심화'] as [string, string]] : []), ...(topic.category === 'algorithm' ? [['efficiency', '효율'] as [string, string]] : []), ['code', '코드'], ['practice', '문제']];
  const watchPart = () => {
    const body = bodyRef.current;
    // 단추로 옮긴 직후에는 고른 구역을 그대로 둔다.
    if (!body || performance.now() - jumped.current < 400) return;
    const top = body.getBoundingClientRect().top + 80, end = body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
    setPart(end ? 'practice' : [...parts].reverse().find(([id]) => { const element = placeOf(id); return element && element.getBoundingClientRect().top <= top; })?.[0] ?? 'overview');
  };
  return (
    <ReviewContext.Provider value={{ setNotebook, setDailyLog }}>
    <div className="learning-panel flex flex-col h-full min-h-0 min-w-0 bg-[var(--bg-panel)]"
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
          event.stopPropagation();
        } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
          // 학습 입력이나 예측 답을 다루는 동안 편집기 실행 단축키로 전파하지 않는다.
          event.preventDefault();
        }
      }}>
      {/* 상단 헤더 */}
      <div hidden={!!cover} className="learning-header ide-chrome flex items-center gap-1 p-1 border-b border-[var(--border-subtle)] bg-[var(--bg-root)] shrink-0">
        <div className="flex flex-1 items-center gap-1 min-w-0">
          <BookOpen className="learning-book w-4 h-4 shrink-0" />
          <select data-help="learn-topic"
            aria-label="학습 주제 선택"
            value={topic.id}
            onChange={(e) => onSelectTopic(e.target.value)}
            className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-md px-2 py-1 text-xs font-bold min-w-0 flex-1 truncate"
          >
            <optgroup label="자료구조 (13)">
              {ALL_LEARNING_TOPICS.filter((t) => t.category === 'data-structure').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.englishTitle.split(' ')[0]}) {progressLabel(progress.topics[t.id])}
                </option>
              ))}
            </optgroup>
            <optgroup label="알고리즘 (15)">
              {ALL_LEARNING_TOPICS.filter((t) => t.category === 'algorithm').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.englishTitle.split(' ')[0]}) {progressLabel(progress.topics[t.id])}
                </option>
              ))}
            </optgroup>
          </select>
          <span className="learning-badge text-[11px] font-semibold px-2">학습용 시뮬레이션</span>
        </div>
        <button
          type="button"
          aria-label={isFullscreen ? '전체 화면 종료' : '학습 패널 전체 화면'}
          onClick={onToggleFullscreen}
          title={isFullscreen ? '전체 화면 종료' : '학습 패널 전체 화면'}
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
      <div data-help="learn-jump" role="group" aria-label="이 주제에서 이동" className="learning-parts ide-chrome flex shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-root)] px-1" hidden={!!cover}>
        {parts.map(([id, name]) => <button key={id} type="button" data-part={id} aria-current={part === id || undefined} onClick={() => {
          if (id === 'lab') setOpenLab(labs[0].id);
          if (id === 'efficiency') setEfficiencyOpen(true);
          jumpTo(id); setPart(id); jumped.current = performance.now();
        }}>{name}</button>)}
      </div>
      {cover}

      {bankOpen && <ProblemBank solver={solver} initialTopic={bankTopic} close={() => setBankOpen(false)} />}
      {notesOpen && setNotebook && <ReviewNotebook book={notebook} change={setNotebook}
        busy={busy} runPractice={runPractice} stopPractice={stopPractice} close={() => setNotesOpen(false)} />}
      {dashboardOpen && <LearningDashboard solvedDays={solvedDays} dailyLog={dailyLog} setDailyLog={setDailyLog} progress={progress} currentId={topic.id} draft={draft}
        close={() => setDashboardOpen(false)} go={goFromDashboard} />}
      {/* 본문 스크롤 영역 */}
      <div ref={bodyRef} hidden={!!cover} onScroll={watchPart} className="learning-body scroll-pane flex-1 min-h-0 min-w-0 space-y-3">
        {setProgress && <LearningProgressBar key={topic.id} title={topic.title} item={saved}
          hasRecords={!!progress.lastTopicId} longInput={longInput} index={safeIdx} count={steps.length}
          full={notebook.entries.length >= maxNotes}
          jump={jumpTo} toggle={toggleCompletion} reset={clearRecords} />}
        {/* 1. 요약 및 개념 */}
        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
          <div data-help="learn-idea">
            <h3 ref={overviewRef} tabIndex={-1} className="text-sm font-bold text-[var(--text-primary)] m-0">
              {topic.title}{' '}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                {topic.englishTitle}
              </span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1 mb-0">{topic.summary}</p>
          </div>
          <div data-help="learn-scope"><ScopeNote topicId={topic.id} /></div>
          <ul className="m-0 pl-4 space-y-1 text-xs text-[var(--text-secondary)]">
            {topic.concept.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>

          {/* 시간/공간 복잡도 */}
          <div className="learning-complexity grid gap-1.5 pt-1 text-[11px]">
            {topic.complexity.best && (
              <div className="p-1.5 rounded-md bg-[var(--bg-root)]/70 border border-[var(--border-subtle)]">
                <div className="text-[10px] text-[var(--text-muted)]">최선 시간</div>
                <div className="font-mono font-semibold text-emerald-400">{topic.complexity.best}</div>
              </div>
            )}
            <div className="p-1.5 rounded-md bg-[var(--bg-root)]/70 border border-[var(--border-subtle)]">
              <div className="text-[10px] text-[var(--text-muted)]">평균 시간</div>
              <div className="font-mono font-semibold text-sky-400">{topic.complexity.average}</div>
            </div>
            <div className="p-1.5 rounded-md bg-[var(--bg-root)]/70 border border-[var(--border-subtle)]">
              <div className="text-[10px] text-[var(--text-muted)]">최악 시간</div>
              <div className="font-mono font-semibold text-amber-400">{topic.complexity.worst}</div>
            </div>
            <div className="p-1.5 rounded-md bg-[var(--bg-root)]/70 border border-[var(--border-subtle)]">
              <div className="text-[10px] text-[var(--text-muted)]">공간 복잡도</div>
              <div className="font-mono font-semibold text-purple-400">{topic.complexity.space}</div>
            </div>
          </div>
          {writer('설명')}
          {writeError && <p role="alert" className="m-0 text-xs font-semibold">{writeError}</p>}
        </div>

        <ConceptGuide key={'guide-' + topic.id} topicId={topic.id} show={showExample} open={onSelectTopic} />
        <MemoryLab runPractice={runPractice} busy={busy} names={existingNames} copy={onCopyToEditor} />

        {/* 2. 사용자 입력 + 단계별 2D 애니메이션 */}
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="p-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-root)]/40 space-y-1.5">
            <label htmlFor={fieldId} className="block text-xs font-semibold text-[var(--text-secondary)]">
              {topic.inputLabel}
            </label>
            {recursion && <div className="flex flex-wrap items-center gap-2 text-xs">
              {['4', 'fib 4'].map((value, i) => <button type="button" key={value}
                className="rounded-md border border-[var(--border-strong)] px-2 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                onClick={() => applyCustomInput(value)}>{i ? '두 갈래 · fib(4)' : '단일 · 4!'}</button>)}
              <span>적용된 입력 <code>{activeInput}</code></span>
            </div>}
            {graph && <div className="text-xs text-[var(--text-secondary)] break-words">
              <div>적용한 무방향 그래프 · {appliedInput}</div>
              {inputError && <div role="alert" className="font-semibold text-[var(--text-primary)]">
                0-1, 1-2 | start 0처럼 입력하세요. 정점 번호는 0~9,007,199,254,740,991 사이의 정수입니다. 이전 그래프를 유지합니다.
              </div>}
            </div>}
            {sortValues && <div className="text-xs text-[var(--text-secondary)]">
              정수 1~12개 · 쉼표 또는 공백으로 구분
              {inputError && <div role="alert" className="font-semibold text-[var(--text-primary)]">
                −2,147,483,648부터 2,147,483,647까지의 정수를 1~12개 입력하세요. 이전 배열을 유지합니다.
              </div>}
            </div>}
            {bag && <div className="space-y-1 text-xs text-[var(--text-secondary)]">
              <div className="break-words">적용된 입력 · cap {bag.cap} | {bag.items.map(x=>x.w+':'+x.v).join(', ')}</div>
              <div>용량 0~10 · 물건 1~6개 · 무게와 가치는 0 이상의 정수</div>
              {inputError && <div role="alert" className="font-semibold text-[var(--text-primary)]">
                예시처럼 입력하세요. 물건 하나의 무게와 전체 가치의 합은 각각 2,147,483,647 이하여야 합니다. 이전 입력을 유지합니다.
              </div>}
            </div>}
            {rule && inputError && <p role="alert" className="text-xs font-semibold text-[var(--text-primary)]">{rule.hint} 이전 입력을 유지합니다.</p>}
            {recursion && inputError && <p role="alert" className="text-xs">{recursionHint} 이전 예제를 유지합니다.</p>}
            <div data-help="learn-input" className="learning-input">
              <input ref={inputRef} id={fieldId} type="text" autoComplete="off" autoCapitalize="none"
                spellCheck={false} enterKeyHint="done" aria-invalid={inputError}
                aria-describedby={fieldId+'-hint'}
                aria-label={topic.inputLabel}
                value={inputText}
                onChange={e => {
                  setPlaying(false);
                  setInputText(e.target.value);
                  setInputError(false);
                }}
                onKeyDown={e => {
                  if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) {
                    e.stopPropagation();
                    return;
                  }
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) applyCustomInput();
                  } else if (e.key === 'Escape' && !busy && (draft || inputError)) {
                    e.preventDefault();
                    setInputText(appliedInput);
                    setInputError(false);
                  }
                }}
                placeholder={topic.inputHint}
                className="min-w-0 flex-1 px-2.5 py-1.5 rounded-lg text-xs font-mono bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => applyCustomInput()}
                className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-xs shrink-0"
              >
                적용
              </button>
              <button
                type="button"
                onClick={restoreDefaults}
                title="기본 입력으로 복원" aria-label="기본 입력으로 복원"
                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            <div id={fieldId+'-hint'} className="text-xs text-[var(--text-secondary)]" aria-live="polite">
              {inputError ? '입력을 수정한 뒤 다시 적용하세요.' : draft
                ? (busy ? '아직 적용하지 않았습니다. Enter로 적용하세요.' : '아직 적용하지 않았습니다. Enter로 적용하거나 Esc로 되돌리세요.')
                : sortValues || bag || graph ? 'Enter로 적용할 수 있습니다.' : topic.inputHint}
            </div>
          </div>

          {['stack','queue','deque','circular-queue'].includes(topic.visualKind) &&
            <LearningEnds step={currentStep} />}
          {/* 2D SVG 캔버스 */}
          <div data-help="learn-picture" ref={canvas} tabIndex={0} role="region" aria-label="학습 단계 그림"
            className="learning-canvas overflow-x-auto bg-[var(--bg-root)]/30">
            {bag ? <KnapsackLab key={codeLang+appliedInput} state={bag} index={safeIdx}
              jump={i=>{ setPlaying(false); setStepIdx(i); }} lang={codeLang} setLang={setCodeLang}
              code={example} busy={busy} runPractice={runPractice} />
              : <LearningSvgCanvas topic={topic} step={currentStep} language={codeLang} />}
          </div>

          {/* 현재 단계 설명 & 비교/교환 횟수 */}
          <div className="px-3 py-2 border-t border-[var(--border-subtle)] bg-indigo-500/10 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-indigo-300" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
                단계 {safeIdx + 1} / {steps.length}
              </span>
              <div className="flex flex-wrap items-center gap-2 font-mono">
                {typeof currentStep.comparisons === 'number' && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                    {sortValues ? `비교 ${currentStep.comparisons}회` : `비교: ${currentStep.comparisons}`}
                  </span>
                )}
                {sortValues ? <>
                  <span className="font-semibold">교환 {currentStep.swaps??0}회</span>
                  <span className="font-semibold">이동 {currentStep.moves??0}회</span>
                </> : typeof currentStep.swaps === 'number' && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">
                    교환/이동: {currentStep.swaps}
                  </span>
                )}
              </div>
            </div>
            <p className="text-xs text-[var(--text-primary)] m-0">{currentStep.description}</p>
            {writer('그림')}
          </div>

          <LearningPlayback sliderRef={sliderRef} index={safeIdx} count={steps.length} playing={playing} speed={speedMs}
            setSpeed={setSpeedMs} move={moveTo}
            toggle={() => {
              if (safeIdx === steps.length - 1) setStepIdx(0);
              setPlaying(p => !p);
            }} />
          {setProgress && <CompletionButton activity="steps" item={saved} toggle={toggleCompletion} />}
          {/* 열었을 때만 그려서 위쪽의 단계 제어와 섞이지 않게 한다. */}
          {labs.map((lab, i) => <details key={lab.id} ref={i ? undefined : labRef} tabIndex={-1} open={openLab === lab.id}
            className="border-b border-violet-500/40 bg-violet-500/5 text-xs text-[var(--text-primary)]"
            onToggle={event => {
              const { open } = event.currentTarget;
              if (open) setPlaying(false);
              setOpenLab(old => open ? lab.id : old === lab.id ? '' : old);
            }}>
            <summary data-help="learn-lab" className="cursor-pointer p-3 font-bold">심화 실습 · {lab.title}</summary>
            {openLab === lab.id && <DeepLabPanel lab={lab} lang={codeLang} setLang={setCodeLang} busy={busy} run={runPracticeOutput} copy={onCopyToEditor} />}
          </details>)}
          {topic.category === 'algorithm' && <EfficiencySection topicId={topic.id} anchor={efficiencyRef} open={efficiencyOpen} lang={codeLang} setLang={setCodeLang} busy={busy} run={runPracticeOutput} copy={onCopyToEditor}
            setOpen={open => { if (open) setPlaying(false); setEfficiencyOpen(open); }} />}
          {graph && (rows && selected ?
            <details key="graph-comparison" className="border-b border-teal-500/40 bg-teal-500/5 text-xs text-[var(--text-primary)]"
              onToggle={e => { if (e.currentTarget.open) setPlaying(false); }}>
              <summary className="cursor-pointer p-3 font-bold">DFS·BFS 그래프 탐색 비교</summary>
              <GraphComparisonLab graph={graph} rows={rows} target={target} descending={descending} selected={selected}
                change={(value, reverse) => {
                  setGoal(value);
                  setDescending(reverse);
                  setPlaying(false);
                  setStepIdx(0);
                }}
                select={(id, index) => {
                  setPlaying(false);
                  if (id === topic.id) setStepIdx(index);
                  else {
                    pendingStep.current = index;
                    onSelectTopic(id);
                  }
                  canvas.current?.scrollIntoView?.({block: 'nearest'});
                }}
                lang={codeLang} setLang={setCodeLang} busy={busy} run={runPracticeOutput} copy={onCopyToEditor} />
            </details> : <p className="p-3 text-xs">DFS·BFS 비교는 시작점을 포함해 정점 12개까지 지원합니다. 아래에서 개별 단계를 볼 수 있습니다.</p>)}
          {compared && <details key="sort-comparison"
            className="border-b border-sky-500/40 bg-sky-500/5 text-xs text-[var(--text-primary)]"
            onToggle={e=>{if(e.currentTarget.open) setPlaying(false);}}>
            <summary className="cursor-pointer p-3 font-bold">여섯 정렬 연산 비교</summary>
            <SortComparisonLab values={sortValues} original={sortInput(sortOriginal)??sortValues}
              reorder={a=>applyCustomInput(a.join(', '),true)} topicId={topic.id}
              select={id=>{
                setPlaying(false);
                setStepIdx(0);
                if(id!==topic.id) {
                  keepSort.current=id;
                  onSelectTopic(id);
                }
              }}
              lang={codeLang} setLang={setCodeLang} busy={busy} run={runPracticeOutput} copy={onCopyToEditor} />
          </details>}
          {bag && <details
            className="border-b border-teal-500/40 bg-teal-500/5 text-xs text-[var(--text-primary)]"
            onToggle={e=>{if(e.currentTarget.open) setPlaying(false);}}>
            <summary className="cursor-pointer p-3 font-bold">배낭 선택 예측과 저장 공간 최적화</summary>
            <KnapsackSpaceLab key={codeLang+appliedInput} bag={bag} lang={codeLang} setLang={setCodeLang}
              runPractice={runPractice} busy={busy} copy={onCopyToEditor} />
          </details>}
          {appliedRecursion && <details
            className="border-b border-sky-500/40 bg-sky-500/5 text-xs text-[var(--text-primary)]"
            onToggle={e => { if (e.currentTarget.open) setPlaying(false); }}>
            <summary className="cursor-pointer p-3 font-bold">재귀 호출 예측 연습 · {appliedRecursion.fib ? `fib(${appliedRecursion.n})` : `${appliedRecursion.n}!`}</summary>
            <div className="space-y-2.5 px-3 pb-3">
              <div className="flex gap-2">
                {(['python','c'] as const).map(lang => <button key={lang} type="button"
                  className="min-h-11 rounded-lg border border-[var(--border-strong)] px-3 font-semibold aria-pressed:border-sky-500 aria-pressed:bg-sky-500/15"
                  aria-pressed={codeLang === lang} onClick={() => setCodeLang(lang)}>
                  {lang === 'python' ? 'Python' : 'C17'} 예측
                </button>)}
              </div>
              <RecursionPrediction key={codeLang + (appliedRecursion.fib ? 'fib' : 'fact') + appliedRecursion.n}
                fib={appliedRecursion.fib} n={appliedRecursion.n}
                lang={codeLang} code={example} busy={busy} runPractice={runPractice} />
            </div>
          </details>}
          {appliedRecursion && appliedRecursion.fib && (['memo', 'table', 'space', 'predict'] as const).map(mode =>
            <FibComparisonLab key={mode} mode={mode}
              n={appliedRecursion.n} lang={codeLang} setLang={setCodeLang} pause={() => setPlaying(false)}
              runPractice={runPractice} busy={busy} />)}
        </div>

        {/* 3. Python & C17 예제 코드 + 편집기로 복사 */}
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
          <div data-help="learn-code" ref={codeRef} tabIndex={-1} role="group" aria-label="예제 코드"
            className="ide-chrome flex flex-wrap items-center justify-between px-2 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-root)]/40 gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-pressed={codeLang === 'python'} onClick={() => setCodeLang('python')}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  codeLang === 'python'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                Python 예제
              </button>
              <button
                type="button"
                aria-pressed={codeLang === 'c'} onClick={() => setCodeLang('c')}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  codeLang === 'c'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                C17 예제
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const ext = codeLang === 'python' ? '.py' : '.c';
                const baseName = appliedRecursion?.fib ? 'recursion-fib' : topic.id.replace(/^(ds|algo)-/, '');
                const safeName = baseName + ext;
                onCopyToEditor(example, codeLang, safeName);
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 font-semibold text-xs"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>편집기로 복사하여 실행</span>
            </button>
          </div>
          {graph && <div className="px-3 pt-2 text-xs text-[var(--text-secondary)]">기본 그래프의 작은 번호 우선 예제입니다. 정점이 12개 이하면 위의 비교에서 현재 그래프의 코드를 복사할 수 있습니다.</div>}
          {compared && <div className="px-3 pt-2 text-xs text-[var(--text-secondary)]">기본 입력 예제입니다. 현재 배열 코드는 위의 여섯 정렬 연산 비교에서 복사할 수 있습니다.</div>}
          <pre className="selectable-text p-3 m-0 text-[11px] font-mono overflow-x-auto text-[var(--text-primary)] leading-relaxed">
            {example}
          </pre>
          <div className="px-3 py-1.5 border-t border-[var(--border-subtle)] bg-[var(--bg-root)]/30 text-[10px] text-[var(--text-muted)]">
            ℹ 편집기로 복사해 코드를 수정한 뒤 상단 [실행] 또는 [실행 추적]을 누르면, 고정 애니메이션이 아니라 수정된 코드의 실제 실행 결과가 표시됩니다.
          </div>
          {setProgress && <CompletionButton activity="code" item={saved} toggle={toggleCompletion} />}
        </div>

        {/* 4. 연습 문제 */}
        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <h4 data-help="learn-practice" ref={practiceRef} tabIndex={-1} className="m-0 text-xs font-bold text-[var(--text-primary)]">
                연습 문제: {topic.practice.title}
              </h4>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-semibold">
              {topic.practice.difficulty}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] m-0">{topic.practice.prompt}</p>
          <div className="learning-samples grid gap-1.5 font-mono text-[11px]">
            <div className="p-2 rounded bg-[var(--bg-root)]/60 border border-[var(--border-subtle)]">
              <div className="text-[10px] text-[var(--text-muted)] font-sans mb-0.5">예시 입력</div>
              <pre className="m-0 whitespace-pre-wrap">{topic.practice.sampleInput}</pre>
            </div>
            <div className="p-2 rounded bg-[var(--bg-root)]/60 border border-[var(--border-subtle)]">
              <div className="text-[10px] text-[var(--text-muted)] font-sans mb-0.5">기대 출력</div>
              <pre className="m-0 whitespace-pre-wrap text-emerald-400">{topic.practice.expectedOutput}</pre>
            </div>
          </div>

          {showHint && (
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
              💡 힌트: {topic.practice.hint}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              aria-expanded={showHint} onClick={() => setShowHint((v) => !v)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-medium"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              <span>{showHint ? '힌트 숨기기' : '힌트 보기'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const code = codeLang === 'python' ? topic.practice.starterPython : topic.practice.starterC;
                const ext = codeLang === 'python' ? '.py' : '.c';
                onCopyToEditor(
                  code,
                  codeLang,
                  `practice_${topic.id.replace(/^(ds|algo)-/, '')}${ext}`,
                  topic.practice.sampleInput,
                  topic.practice.expectedOutput
                );
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{codeLang === 'python' ? 'Python' : 'C17'} 연습 시작하기</span>
            </button>
          </div>
          {setProgress && <CompletionButton activity="practice" item={saved} toggle={toggleCompletion} />}
        </div>
        {topicPacks[topic.id] && <section aria-label="문제 더 풀기" className="grid justify-items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
          <h4 className="m-0 font-bold text-[var(--text-primary)]">{topic.title} 문제 10개</h4>
          <p className="m-0 text-[var(--text-secondary)]">쉬운 문제부터 풀어 보세요. 예시와 숨겨진 테스트로 채점하고, 막히면 힌트를 하나씩 열 수 있습니다.</p>
          <button type="button" className="rounded-lg bg-[var(--learning-action)] px-3 font-semibold text-white" onClick={() => openBank(topic.id)}>{topic.title} 문제 풀기</button>
          {solver?.fix && <button type="button" className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 font-semibold text-[var(--text-primary)]" onClick={() => { setPlaying(false); solver.fix!.show(topic.id); }}>틀린 풀이 고치기</button>}
          {solver?.ask && <button type="button" className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 font-semibold text-[var(--text-primary)]" onClick={() => { setPlaying(false); solver.ask!.show(topic.id); }}>AI에게 새 문제 받기</button>}
        </section>}
        <NextStep from={topic.id} open={openNext && (next => { setPlaying(false); openNext(next); })} />
      </div>
    </div>
    </ReviewContext.Provider>
  );
}
