import { MemoryView } from './MemoryView';
import { createMemoryTracker, type MemorySnapshot } from './memorySteps';
import { createCallTracker, type CallSnapshot } from './callSteps';
import { CallStack } from './CallStack';
import { createTreeTracker, type TreeSnapshot } from './treeSteps';
import { TraceTree } from './TreeDiagram';
import {
  Activity,
  AlertCircle,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BreakpointBar, StopStack, type BreakpointActions } from './BreakpointBar';
import { createWatchIndex, watchChanges } from './variableWatch';
import { WatchPanel, type WatchActions } from './WatchPanel';
import { RecordPanel, type SearchActions } from './RecordPanel';
import { VersusPanel, type VersusActions } from './VersusPanel';
import { createGraphTracker, type GraphSnapshot } from './graphSteps';
import { createLinearTracker, projectLinear, ringBuffers, type ArrayEntry, type LinearChange, type LinearState } from './linearSteps';
import { LinearSummary } from './LinearSummary';
import { createLinkedListTracker, type LinkedStep } from './linkedListSteps';
import { TraceLinkedList } from './TraceLinkedList';
import { TraceGraph } from './TraceGraph';
import { DictionaryView } from './DictionaryView';
import { createDictTracker, type DictStep } from './pythonDictSteps';
import { containerWords, listId } from '../engines/pythonValues';
import { createListTracker, is2DArray, type ListStep } from './pythonListSteps';
import { matchArrayPointers, type PointerTargets } from './arrayPointers';
import type { SceneSource } from '../textbook/scene';
import { languageName } from '../engines/languages';
import type { Language } from '../types/ide';
import type { TraceResult, TraceStep, TraceValue, TraceVariable } from '../types/trace';

interface TraceVisualizerProps {
  language: Language;
  sourceCode: string;
  isTracing: boolean;
  busy?: boolean;
  traceResult: TraceResult | null;
  currentStepIndex: number;
  isFullscreen: boolean;
  onChangeStep: (index: number) => void;
  onRunTrace: () => void;
  onToggleFullscreen: () => void;
  breakpoints?: BreakpointActions;
  watch?: WatchActions;
  search?: SearchActions;
  versus?: VersusActions;
  /** 지금 보는 단계를 교재에 담는다. */
  onCapture?: (source: SceneSource) => void;
}

type ArrayViewMode = 'auto' | 'bars' | 'cells' | 'stack' | 'queue';

interface EnrichedStep {
  lists: ListStep;
  dicts: DictStep;
  graphs: GraphSnapshot[];
  linked: LinkedStep;
  tree?: TreeSnapshot;
  calls?: CallSnapshot;
  memory?: MemorySnapshot;
  linearChanges: Map<number, LinearChange>;
  rawIndex: number;
  step: TraceStep;
  codeLine: string;
  narrative: string;
  arrayIndex: number;
  matrixChanges: Map<string, Map<string, string>>;
  comparedIndices: number[];
  compareExpr?: string;
  swappedPair: [number, number] | null;
  changedIndices: number[];
  comparisonsSoFar: number;
  mutationsSoFar: number;
  callsSoFar: number;
  hasVisualData: boolean;
  isMeaningful: boolean;
}

function isNumericItems(items: TraceValue[]): boolean {
  if (items.length === 0) return false;
  return items.every((it) => it.kind === 'primitive' && Number.isFinite(Number(it.display)));
}

function resolveAutoMode(name: string, items: TraceValue[]): Exclude<ArrayViewMode, 'auto'> {
  const lower = name.toLowerCase();
  // 표준 이름은 projectLinear에서 처리한다. 인덱스 선언 전의 배열은 원본 칸만 표시한다.
  if (/^(stack|stk|st|queue|q|dq|deque)$/.test(lower)) return 'cells';
  if (lower.includes('stack')) return 'stack';
  if (lower.includes('queue')) return 'queue';
  if (isNumericItems(items) && items.length >= 2) return 'bars';
  return 'cells';
}

/**
 * 한 단계에서 보이는 모든 변수를 추출하고, Python에서 같은 배열 참조(nums, arr)는 하나로 병합합니다.
 */
function extractStepVars(step: TraceStep) {
  const topVars = step.frames[step.frames.length - 1]?.locals || [];
  const allVarsMap = new Map<string, TraceVariable>();
  for (const gv of step.globals || []) allVarsMap.set(gv.name, gv);
  for (const lv of topVars) allVarsMap.set(lv.name, lv);
  const allVars = Array.from(allVarsMap.values());

  // 같은 메모리 주소/객체 ID를 가리키는 1D 배열은 이름 병합 (예: nums / arr)

  const arrays1DByAddr = new Map<string, ArrayEntry>();
  const arrays1DNoAddr: ArrayEntry[] = [];
  const arrays2D: TraceVariable[] = [];
  const matricesById = new Map<string, TraceVariable>();
  const pointers: TraceVariable[] = [];
  const scalars: TraceVariable[] = [];
  const intVarMap = new Map<string, number>();
  for (const v of allVars) {
    if (v.value.kind === 'array' && v.value.items) {
      if (v.value.type !== 'deque' && is2DArray(v.value.items)) {
        const id = listId(v.value);
        const existing = id && matricesById.get(id);
        if (existing) existing.name += ' / ' + v.name;
        else {
          const mat = { ...v };
          if (id) matricesById.set(id, mat);
          arrays2D.push(mat);
        }
      } else {
        const addr = v.value.address || v.value.targetAddress;
        if (addr) {
          const existing = arrays1DByAddr.get(addr);
          if (existing) {
            if (!existing.names.includes(v.name)) existing.names.push(v.name);
          } else {
            arrays1DByAddr.set(addr, { names: [v.name], variable: v });
          }
        } else {
          arrays1DNoAddr.push({ names: [v.name], variable: v });
        }
      }
    } else if (v.value.kind === 'pointer') {
      pointers.push(v);
    } else if (v.value.kind === 'primitive' || v.value.kind === 'string') {
      scalars.push(v);
      const num = Number(v.value.display);
      if (Number.isInteger(num)) intVarMap.set(v.name, num);
    }
  }

  const buffers = ringBuffers(step, allVars);
  for (const [id, {entry}] of buffers) {
    const existing = arrays1DByAddr.get(id);
    if (existing) existing.names.push(...entry.names);
    else arrays1DByAddr.set(id,entry);
  }
  const arrays1D = [...arrays1DByAddr.values(), ...arrays1DNoAddr].map((entry): ArrayEntry => {
    const {value} = entry.variable;
    const buffer = buffers.get(value.address ?? '');
    if (/^heap$/i.test(entry.names[0]) && value.type.includes('[') && (value.items?.length ?? 0) >= 8) {
      const size = intVarMap.get('sz') ?? intVarMap.get('size');
      if (size !== undefined) return {...entry, variable: {...entry.variable,
        value: {...value, items: value.items?.slice(0, Math.max(0,size))}}};
    }
    return projectLinear(entry,buffer?.counters ?? intVarMap,!!buffer);
  });
  return {
    allVars, arrays1D,
    arrays2D,
    pointers,
    scalars,
    intVarMap,
  };
}

/**
 * 간단한 인덱스 표현식(예: j, j + 1, mid, i - 1, 0)을 현재 스코프의 정수 변수로 평가합니다.
 */
function evalSimpleIndexExpr(expr: string, intVars: Map<string, number>): number | null {
  const clean = expr.trim();
  if (/^\d+$/.test(clean)) return Number(clean);
  if (intVars.has(clean)) return intVars.get(clean)!;
  const m = clean.match(/^([A-Za-z_]\w*)\s*([+-])\s*(\d+)$/);
  if (m && intVars.has(m[1])) {
    const base = intVars.get(m[1])!;
    const offset = Number(m[3]);
    return m[2] === '+' ? base + offset : base - offset;
  }
  return null;
}

/**
 * 전체 TraceStep[]을 학습 모드처럼 직관적인 시뮬레이션 이벤트(비교, 교환, 변경, 호출, 누적 카운터)로 보강합니다.
 */
function buildEnrichedSteps(steps: TraceStep[], sourceCode: string, language: Language, stops = false): EnrichedStep[] {
  const codeLines = sourceCode.split(/\r?\n/);
  let comparisonsSoFar = 0;
  let mutationsSoFar = 0;
  let callsSoFar = 0;

  // 호출 중 보이지 않는 지역 배열은 호출자의 마지막 기록과 비교한다.
  const arraysByFrame = new Map<string, Map<string, TraceValue[]>>();
  let previousArrays = new Map<string, TraceValue[]>();
  let previousStrings = new Set<string>();
  // C에서 가려진 배열은 화면에서만 사라진다. 같은 주소의 새 선언은 별도로 비교한다.
  const cArrays = new Map<string, TraceValue[]>();
  const trackMemory = createMemoryTracker(language);
  const trackCalls = createCallTracker(language, sourceCode);
  const trackTree = createTreeTracker(language, codeLines);
  const trackLinear = createLinearTracker();
  const trackLinked = createLinkedListTracker(steps, language);
  const trackGraphs = createGraphTracker(sourceCode);
  const trackLists = createListTracker(language);
  const trackDicts = createDictTracker(language);
  let prevStdoutLen = 0;

  const seen = new Map<number, number>();
  const enriched = steps.map((step, rawIndex): EnrichedStep => {
    const codeLine = (codeLines[step.line - 1] || '').trim();
    const vars = extractStepVars(step);
    const { graphs, changed: graphChanged } = trackGraphs(vars.allVars);
    const managed = new Set(vars.arrays1D.flatMap(entry =>
      entry.linear && entry.variable.value.address ? [entry.variable.value.address] : []));
    const lists = trackLists(step, vars.allVars, managed);
    const dicts = trackDicts(step, vars.allVars);
    const memory = trackMemory(step, lists.numbers, dicts.numbers);
    const tree = trackTree(step);
    const linked = trackLinked(step, vars.allVars);
    const previousStep = steps[rawIndex - 1];
    const previousLine = language !== 'c' && previousStep?.event === 'line' &&
      previousStep.frames.at(-1)?.id === step.frames.at(-1)?.id
      ? (codeLines[previousStep.line - 1] ?? '').trim() : '';
    const linearChanges = trackLinear(vars.arrays1D, step, previousLine);
    const changes = Array.from(linearChanges.values());
    const containerNotes = [...(tree?.notes ?? []), ...changes.map(c => c.text), ...linked.notes, ...dicts.notes, ...lists.notes];
    const frame = step.frames[step.frames.length - 1];
    const frameId = frame?.id ?? '';
    const lastInFrame = frame?.isNew ? undefined : arraysByFrame.get(frameId);
    const nextArrays = new Map<string, TraceValue[]>();
    function rememberArray(variable: TraceVariable, key: string, items: TraceValue[]) {
      if (variable.firstSeenStep !== undefined) {
        const id = variable.firstSeenStep + ':' + key;
        const before = cArrays.get(id);
        cArrays.set(id, items);
        return before;
      }
      // Python 객체와 이전 형식의 기록은 기존 프레임별 비교를 사용한다.
      const before = previousArrays.get(key) ?? lastInFrame?.get(key);
      nextArrays.set(key, items);
      return before;
    }
    const arrays = vars.arrays1D.map(({ names, variable, linear }) => {
      const { address, targetAddress, items = [] } = variable.value;
      // Python 별칭은 객체 ID를 공유한다. C는 재사용된 스택 주소도 구분한다.
      const key = address?.startsWith('0x') ? address + ':' + variable.name : address || targetAddress || variable.name;
      const id = listId(variable.value);
      return { names, items, id, linear, before: id || linear ? undefined : rememberArray(variable, key, items) };
    });
    // 같은 이름의 다른 배열을 비교하지 않는다. 호출 뒤에는 호출자의 마지막 표를 사용한다.
    const matrixChanges = lists.cells;
    const matrixSummary: string[] = [];
    const newMatrices: string[] = [];
    for (const variable of vars.arrays2D) {
      const { name, value } = variable;
      if (listId(value)) continue;
      const rows = value.items!;
      const key = 'matrix:' + (value.address ?? value.targetAddress ?? '') + ':' + name;
      const before = rememberArray(variable, key, rows);
      if (!before) {
        if (value.matrix) newMatrices.push(name);
        continue;
      }
      const changes = new Map<string, string>();
      rows.forEach((row, r) => row.items?.forEach((cell, c) => {
        const old = before[r]?.items?.[c]?.display;
        if (old === undefined || old === cell.display) return;
        const label = `${name}[${r}][${c}] ${old} → ${cell.display}`;
        changes.set(`${r},${c}`, label);
        if (value.matrix) matrixSummary.push(label);
      }));
      if (changes.size) matrixChanges.set(name, changes);
    }
    previousArrays = nextArrays;
    if (step.event === 'return') arraysByFrame.delete(frameId);
    else arraysByFrame.set(frameId, nextArrays);

    // Python 리스트는 객체마다 따로 강조한다. 나머지는 첫 배열이 그대로여도 새로 선언되거나 바뀐 다른 배열의 단계를 보인다.
    const isCondLine = (language === 'javascript' ? /^(?:\}\s*)?(?:if|else\s+if|while)\b/ : /^(if|elif|else\s+if|while)\b/).test(codeLine);
    const comparedName = isCondLine ? codeLine.match(/\b([A-Za-z_]\w*)\s*\[/)?.[1] : undefined;
    let arrayIndex = arrays.findIndex(({ before, items }) => before &&
      (items.length !== before.length || items.some((item, i) => item.display !== before[i].display)));
    if (arrayIndex < 0) arrayIndex = arrays.findIndex(a => !a.linear && !a.id && !a.before);
    if (arrayIndex < 0 && comparedName) arrayIndex = arrays.findIndex(a => a.names.includes(comparedName));
    if (arrayIndex < 0) arrayIndex = 0;
    const primary = arrays[arrayIndex];
    const primaryArr = primary?.items ?? null;
    const originalIndex = (i: number) => primary?.linear?.indices[i] ?? i;
    const primaryArrName = primary?.names[0] ?? '';
    const prevPrimaryArray = primary?.before ?? null;

    // 1. 배열 변경 & 교환(Swap) & push/pop 크기 변화 감지
    const changedIndices: number[] = [];
    let swappedPair: [number, number] | null = null;
    let lengthDelta = 0;
    let pushedDisplay: string | undefined;
    let poppedDisplay: string | undefined;

    if (primaryArr && prevPrimaryArray && primaryArr.length === prevPrimaryArray.length) {
      for (let i = 0; i < primaryArr.length; i++) {
        if (primaryArr[i]?.display !== prevPrimaryArray[i]?.display) {
          changedIndices.push(i);
        }
      }
      if (
        changedIndices.length === 2 &&
        primaryArr[changedIndices[0]]?.display === prevPrimaryArray[changedIndices[1]]?.display &&
        primaryArr[changedIndices[1]]?.display === prevPrimaryArray[changedIndices[0]]?.display
      ) {
        swappedPair = [changedIndices[0], changedIndices[1]];
      }
      if (changedIndices.length > 0) mutationsSoFar++;
    } else if (primaryArr && prevPrimaryArray && primaryArr.length !== prevPrimaryArray.length) {
      lengthDelta = primaryArr.length - prevPrimaryArray.length;
      if (lengthDelta > 0 && primaryArr.length > 0) {
        changedIndices.push(primaryArr.length - 1);
        pushedDisplay = primaryArr[primaryArr.length - 1]?.display;
      } else if (lengthDelta < 0 && prevPrimaryArray.length > 0) {
        poppedDisplay = prevPrimaryArray[prevPrimaryArray.length - 1]?.display;
      }
      mutationsSoFar++;
    }

    if ((changes.some(c => c.mutation) || tree?.mutated || linked.mutated || lists.diffs.size || dicts.changed || matrixSummary.length) && !changedIndices.length && !lengthDelta) mutationsSoFar++;

    // 2. 코드 줄에서 배열 원소 비교(if arr[j] > arr[j + 1] 등) 감지
    const comparedIndices: number[] = [];
    let compareExpr: string | undefined;
    if (isCondLine && primaryArr) {
      const idxRegex = /\b([A-Za-z_]\w*)\s*\[\s*([^\]]+)\s*\]/g;
      let m: RegExpExecArray | null;
      while ((m = idxRegex.exec(codeLine)) !== null) {
        if (!primary.names.includes(m[1])) continue;
        const sourceIndex = evalSimpleIndexExpr(m[2], vars.intVarMap);
        if (sourceIndex === null) continue;
        const val = primary.linear ? primary.linear.indices.indexOf(sourceIndex) : sourceIndex;
        if (val >= 0 && val < primaryArr.length && !comparedIndices.includes(val)) {
          comparedIndices.push(val);
        }
      }
      if (comparedIndices.length > 0) {
        comparisonsSoFar++;
        if (comparedIndices.length >= 2) {
          const a = comparedIndices[0];
          const b = comparedIndices[1];
          const opMatch = codeLine.match(/(<=|>=|===?|!==?|<|>)/);
          const op = opMatch ? opMatch[1] : 'vs';
          compareExpr = `${primaryArr[a].display} ${op} ${primaryArr[b].display}`;
        } else {
          const a = comparedIndices[0];
          compareExpr = `[${originalIndex(a)}] = ${primaryArr[a].display}`;
        }
      }
    }

    const calls = trackCalls(step);
    if (step.event === 'call' && calls?.depth) {
      callsSoFar++;
    }

    const stdoutGrew = step.stdout.length > prevStdoutLen;
    prevStdoutLen = step.stdout.length;

    // C의 char 배열은 문자열로 표시되므로 숫자 배열과 별도로 첫 등장을 확인한다.
    const strings = vars.scalars.filter(v => v.value.type === 'char[]');
    const newString = strings.find(v => v.firstSeenStep === undefined
      ? !previousStrings.has(v.value.address ?? v.name) : v.firstSeenStep === rawIndex);
    previousStrings = new Set(strings.map(v => v.value.address ?? v.name));
    const changedScalars = vars.scalars.filter((s) => s.changed);
    // 배열 자체가 그대로여도 실제 포인터의 선언과 이동은 따라갈 수 있게 한다.
    const movedPointers = step.event === 'line'
      ? vars.pointers.filter(v => v.firstSeenStep === rawIndex || v.changed)
      : [];
    const hasVisualData =
      !!memory ||
      !!calls ||
      containerNotes.length > 0 ||
      vars.pointers.length > 0 ||
      vars.arrays1D.length > 0 ||
      vars.arrays2D.length > 0 ||
      !!tree ||
      linked.chains.length > 0 ||
      graphs.length > 0 ||
      step.heap.length > 0 ||
      vars.scalars.length > 0 ||
      step.frames.length > 1;

    // 3. 직관적인 한국어 시뮬레이션 설명 생성
    let narrative = step.description;
    if (containerNotes.length) {
      narrative = containerNotes.slice(0, 3).join(' · ') +
        (containerNotes.length > 3 ? ' 외 ' + (containerNotes.length - 3) + '건' : '');
      if (step.event === 'exception' || (step.event === 'return' && step.functionName !== '<전역>')) {
        narrative += ' · ' + step.description;
      }
    } else if (matrixSummary.length) {
      narrative = matrixSummary.slice(0, 3).join(', ') +
        (matrixSummary.length > 3 ? ` 외 ${matrixSummary.length - 3}칸` : '');
    } else if (newMatrices.length) {
      narrative = `2차원 배열 ${newMatrices.join(', ')} 생성`;
    } else if (swappedPair && primaryArr) {
      const [i, j] = swappedPair;
      narrative = `🔄 교환(Swap): ${primaryArrName}[${originalIndex(i)}](${primaryArr[i]?.display}) ↔ ${primaryArrName}[${originalIndex(j)}](${primaryArr[j]?.display})`;
    } else if (lengthDelta > 0 && primaryArr) {
      narrative = `➕ ${primaryArrName} 추가(Push): ${pushedDisplay ?? ''} (크기 ${prevPrimaryArray?.length ?? 0} → ${primaryArr.length})`;
    } else if (lengthDelta < 0 && primaryArr) {
      narrative = `➖ ${primaryArrName} 제거(Pop): ${poppedDisplay ?? ''} (크기 ${prevPrimaryArray?.length ?? 0} → ${primaryArr.length})`;
    } else if (changedIndices.length > 0 && primaryArr) {
      const summary = changedIndices
        .filter((idx) => idx >= 0 && idx < primaryArr.length)
        .slice(0, 3)
        .map((idx) => `${primaryArrName}[${originalIndex(idx)}]=${primaryArr[idx]?.display ?? ''}`)
        .join(', ');
      narrative = `✏️ 배열 값 변경: ${summary}`;
    } else if (comparedIndices.length >= 2 && primaryArr) {
      const [a, b] = comparedIndices;
      narrative = `🔍 원소 비교: ${primaryArrName}[${originalIndex(a)}](${primaryArr[a].display}) vs ${primaryArrName}[${originalIndex(b)}](${primaryArr[b].display})`;
    } else if (comparedIndices.length === 1 && primaryArr) {
      const a = comparedIndices[0];
      narrative = `🔍 조건 확인: ${primaryArrName}[${originalIndex(a)}] = ${primaryArr[a].display}`;
    } else if (step.event === 'call' && step.functionName !== '<전역>') {
      narrative = `📞 함수 호출: ${step.functionName}() 진입 (스택 깊이 ${step.frames.length})`;
    } else if (step.event === 'return' && step.functionName !== '<전역>') {
      const ret = step.frames[step.frames.length - 1]?.returnValue?.display;
      narrative = ret !== undefined ? `✅ ${step.functionName}() → ${ret} 반환` : `✅ ${step.functionName}() 반환`;
    } else if (stdoutGrew) {
      const lines = step.stdout.trimEnd().split('\n');
      narrative = `🖨 출력: ${lines[lines.length - 1]}`;
    } else if (changedScalars.length > 0) {
      narrative = `📌 변수 갱신: ${changedScalars
        .slice(0, 3)
        .map((v) => `${v.name}: ${v.previousDisplay} → ${v.value.display}`)
        .join(', ')}`;
    } else if (movedPointers.length) {
      narrative = '포인터 ' + movedPointers.map(p => `${p.name} → ${p.value.display}`).join(', ');
    } else if (newString) {
      narrative = `문자 배열 ${newString.name} 생성: ${newString.value.display}`;
    } else if (!primary?.linear && !primary?.id && primaryArr && !prevPrimaryArray) {
      narrative = `✨ 배열 ${primaryArrName} 생성: [${primaryArr.map((x) => x.display).join(', ')}]`;
    }

    const called = calls?.rows[0];
    if (called && step.event === 'call') {
      narrative = `#${called.number} ${called.signature} 호출 · 깊이 ${calls.depth}`;
    } else if (called && step.event === 'return') {
      const result = calls.returning;
      narrative = result ? `#${called.number} ${called.signature} 반환${result.value === undefined ? '' : ' → ' + result.value}` : step.description;
    }

    // 시뮬레이션 모드에서 보여줄 "의미 있는 핵심 단계" 판정
    const isMeaningful =
      !!memory?.notes.length ||
      !!calls?.localAdded ||
      graphChanged ||
      containerNotes.length > 0 ||
      newMatrices.length > 0 ||
      matrixSummary.length > 0 ||
      swappedPair !== null ||
      lengthDelta !== 0 ||
      changedIndices.length > 0 ||
      comparedIndices.length > 0 ||
      stdoutGrew ||
      changedScalars.length > 0 ||
      movedPointers.length > 0 ||
      newString !== undefined ||
      (!primary?.linear && !primary?.id && primaryArr !== null && prevPrimaryArray === null) ||
      (step.event === 'call' && step.functionName !== '<전역>') ||
      (step.event === 'return' && step.functionName !== '<전역>') ||
      step.heap.some(block => !block.treeNode && block.typeName !== 'deque' && !lists.numbers.has(block.address) && !dicts.numbers.has(block.address)) ||
      step.event === 'exception' ||
      rawIndex === steps.length - 1;

    return {
      rawIndex, lists, dicts, graphs, linked, tree, calls, memory, linearChanges,
      matrixChanges,
      arrayIndex,
      step,
      codeLine,
      narrative,
      comparedIndices,
      compareExpr,
      swappedPair,
      changedIndices,
      comparisonsSoFar,
      mutationsSoFar,
      callsSoFar,
      hasVisualData,
      isMeaningful,
    };
  });
  return stops ? enriched.map(entry => describeStop(entry, seen)) : enriched;
}

/**
 * 실제 실행 중인 1차원 배열을 학습 모드와 동일한 시뮬레이션 스테이지(막대+교환아크+비교배지 / 배열 / 스택 / 큐)로 렌더링합니다.
 */
function RealArraySimulationView({
  label, listNumber, listLength,
  items,
  changedIndices,
  comparedIndices,
  compareExpr,
  swappedPair,
  indexPointers,
  pointerTargets,
  linear, change, listWord,
}: {
  listWord: string;
  label: string;
  listNumber?: number;
  listLength?: number;
  items: TraceValue[];
  changedIndices: Set<number>;
  comparedIndices: Set<number>;
  compareExpr?: string;
  swappedPair: [number, number] | null;
  indexPointers: Array<{ label: string; idx: number }>;
  pointerTargets: PointerTargets;
  linear?: LinearState;
  change?: LinearChange;
}) {
  const originalIndex = (i: number) => linear?.indices[i] ?? i;
  const incomplete = !!linear && linear.count > items.length;
  // 원소 모서리의 마름모는 비교·교환 색이나 정수 인덱스 라벨과 겹치지 않는다.
  function marker(idx: number, x: number, y: number) {
    const cell = items[idx];
    const target = pointerTargets.get(cell);
    if (!target) return null;
    const description = `${target.names.join(', ')} → ${target.label} · ${cell.address}`;
    return (
      <g transform={`translate(${x} ${y})`} role="img" aria-label={description} data-pointer-target={target.label}>
        <title>{description}</title>
        <path d="M0 -6 L6 0 L0 6 L-6 0 Z" fill="#a78bfa" stroke="#312e81" strokeWidth="1.5" />
      </g>
    );
  }
  function listCellProps(index: number) {
    const attrs = linear ? {
      'data-linear-index': originalIndex(index), 'data-linear-value': items[index].display,
      'aria-label': `${label}[${originalIndex(index)}] 값 ${items[index].display}`,
    } : {};
    if (!listNumber || !changedIndices.has(index)) return attrs;
    return {
      ...attrs,
      'data-list-change': index,
      'aria-label': listWord + ' #' + listNumber + '[' + index + '] 변경 ' + items[index].display,
    };
  }
  const [userMode, setUserMode] = useState<ArrayViewMode>('auto');
  const canBars = isNumericItems(items);
  const effectiveMode = userMode === 'auto' || (userMode === 'bars' && !canBars)
    ? linear ? (linear.kind === '스택' ? 'stack' : 'queue') : resolveAutoMode(label.split(' ')[0], items)
    : userMode;
  const numericValues = useMemo(
    () => (canBars ? items.map((it) => Number(it.display)) : []),
    [canBars, items]
  );

  return (
    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden shadow-sm">
      <div className="ide-chrome flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-root)]/40">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
          <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
          <span className="break-all font-bold text-[var(--text-primary)]">{label}</span>
          {listNumber && <span className="text-sky-400">{listWord} #{listNumber}</span>}
          <span className="text-[var(--text-muted)]">({linear?.warning ? '?' : linear?.count ?? listLength ?? items.length})</span>
          {!linear && listLength !== undefined && listLength > items.length &&
            <span className="text-amber-500">앞 {items.length}개만 기록</span>}
          {swappedPair && (
            <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-sans font-bold animate-pulse">
              ⇄ 교환됨
            </span>
          )}
          {!swappedPair && comparedIndices.size > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-sans font-bold">
              비교 중 {compareExpr ? `(${compareExpr})` : ''}
            </span>
          )}
        </div>

        <div data-help="trace-shape" className="flex items-center gap-0.5 text-[10px]">
          {(
            [
              ['bars', '막대', !canBars],
              ['cells', '배열', false],
              ['stack', '스택', false],
              ['queue', '큐', false],
            ] as const
          ).map(([m, text, disabled]) => (
            <button
              key={m}
              type="button"
              disabled={disabled}
              onClick={() => setUserMode(m)}
              className={`px-2 py-0.5 rounded font-semibold transition-colors disabled:opacity-30 ${
                effectiveMode === m
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {linear && <LinearSummary state={linear} change={change} />}
      {(!linear || items.length > 0) && <div className="p-3 overflow-x-auto bg-[var(--bg-root)]/25">
        {/* 1) VisuAlgo 스타일 막대 그래프 + 교환 곡선 화살표 + 비교 브래킷 */}
        {effectiveMode === 'bars' && canBars && (() => {
          const maxVal = Math.max(1, ...numericValues.map((v) => Math.abs(v)));
          const barW = Math.max(28, Math.min(48, Math.floor(390 / Math.max(1, items.length)) - 8));
          const gap = 8;
          const padX = 18;
          const width = Math.max(260, items.length * (barW + gap) + padX * 2);
          const baselineY = 176;
          const maxBarH = 112;
          const height = indexPointers.length > 0 ? 222 : 202;

          const barCenterX = (idx: number) => padX + idx * (barW + gap) + barW / 2;

          return (
            <svg width={width} height={height} className="block mx-auto">
              {/* 교환 곡선 아크 */}
              {swappedPair && (() => {
                const [a, b] = swappedPair;
                const x1 = barCenterX(a);
                const x2 = barCenterX(b);
                const midX = (x1 + x2) / 2;
                return (
                  <g>
                    <path
                      d={`M ${x1} 36 Q ${midX} 6 ${x2} 36`}
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                    />
                    <rect x={midX - 24} y={6} width={48} height={18} rx={9} fill="#f43f5e" />
                    <text x={midX} y={18} textAnchor="middle" className="fill-white text-[10px] font-bold">
                      ⇄ SWAP
                    </text>
                  </g>
                );
              })()}

              {/* 비교 브래킷 */}
              {!swappedPair && comparedIndices.size >= 2 && (() => {
                const pair = Array.from(comparedIndices).slice(0, 2);
                const x1 = barCenterX(pair[0]);
                const x2 = barCenterX(pair[1]);
                const midX = (x1 + x2) / 2;
                return (
                  <g>
                    <path
                      d={`M ${x1} 36 L ${x1} 24 L ${x2} 24 L ${x2} 36`}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="2"
                    />
                    {compareExpr && (
                      <>
                        <rect x={midX - 34} y={5} width={68} height={18} rx={9} fill="#f59e0b" />
                        <text x={midX} y={17} textAnchor="middle" className="fill-slate-950 text-[10px] font-mono font-bold">
                          {compareExpr}
                        </text>
                      </>
                    )}
                  </g>
                );
              })()}

              {numericValues.map((val, idx) => {
                const barH = Math.max(20, Math.round((Math.abs(val) / maxVal) * maxBarH));
                const x = padX + idx * (barW + gap);
                const y = baselineY - barH;
                const ptrsHere = indexPointers.filter((p) => p.idx === originalIndex(idx));
                const isChanged = changedIndices.has(idx);
                const isCompared = comparedIndices.has(idx);
                const isPtr = ptrsHere.length > 0;

                let fill = '#38bdf8';
                if (isPtr) fill = '#60a5fa';
                if (isCompared) fill = '#fbbf24';
                if (isChanged) fill = '#f43f5e';

                return (
                  <g key={idx} {...listCellProps(idx)}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill={fill}
                      stroke={isChanged ? '#fda4af' : isCompared ? '#fde68a' : 'none'}
                      strokeWidth={isChanged || isCompared ? 2 : 0}
                      style={{ transition: 'all 240ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 7}
                      textAnchor="middle"
                      className="fill-[var(--text-primary)] text-xs font-mono font-bold"
                      style={{ transition: 'all 240ms ease' }}
                    >
                      {val}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={baselineY + 16}
                      textAnchor="middle"
                      className="fill-[var(--text-muted)] text-[10px] font-mono"
                    >
                      [{originalIndex(idx)}]
                    </text>
                    {marker(idx, x + barW - 2, y + 2)}
                    {ptrsHere.length > 0 && (
                      <text
                        x={x + barW / 2}
                        y={baselineY + 34}
                        textAnchor="middle"
                        className="fill-amber-400 text-[10px] font-mono font-bold"
                      >
                        ▲ {ptrsHere.map((p) => p.label).join(',')}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          );
        })()}

        {/* 2) 배열 박스 뷰 */}
        {effectiveMode === 'cells' && (() => {
          const cellW = 58;
          const cellH = 44;
          const padX = 14;
          const topY = indexPointers.length > 0 ? 32 : 10;
          const width = Math.max(240, padX * 2 + items.length * cellW);
          const height = topY + cellH + 26;

          return (
            <svg width={width} height={height} className="block mx-auto">
              {items.map((item, idx) => {
                const x = padX + idx * cellW;
                const ptrsHere = indexPointers.filter((p) => p.idx === originalIndex(idx));
                const isChanged = changedIndices.has(idx);
                const isCompared = comparedIndices.has(idx);
                const isPtr = ptrsHere.length > 0;
                const fill = isChanged
                  ? 'rgba(244, 63, 94, 0.3)'
                  : isCompared || isPtr
                    ? 'rgba(251, 191, 36, 0.24)'
                    : 'rgba(56, 189, 248, 0.14)';
                const stroke = isChanged ? '#f43f5e' : isCompared || isPtr ? '#fbbf24' : '#475569';
                return (
                  <g key={idx} {...listCellProps(idx)}>
                    {ptrsHere.length > 0 && (
                      <>
                        <text x={x + cellW / 2} y={14} textAnchor="middle" className="fill-amber-400 text-[11px] font-mono font-bold">
                          {ptrsHere.map((p) => p.label).join(',')}
                        </text>
                        <line x1={x + cellW / 2} y1={18} x2={x + cellW / 2} y2={topY - 3} stroke="#fbbf24" strokeWidth="1.5" />
                      </>
                    )}
                    <rect
                      x={x + 3}
                      y={topY}
                      width={cellW - 6}
                      height={cellH}
                      rx={8}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isChanged || isCompared || isPtr ? 2 : 1}
                      style={{ transition: 'all 220ms ease' }}
                    />
                    {marker(idx, x + cellW - 5, topY + 2)}
                    <text x={x + cellW / 2} y={topY + cellH / 2 + 4} textAnchor="middle" className="fill-[var(--text-primary)] text-xs font-mono font-bold">
                      {item.display.length > 6 ? item.display.slice(0, 5) + '…' : item.display}
                    </text>
                    <text x={x + cellW / 2} y={topY + cellH + 16} textAnchor="middle" className="fill-[var(--text-muted)] text-[10px] font-mono">
                      [{originalIndex(idx)}]
                    </text>
                  </g>
                );
              })}
            </svg>
          );
        })()}

        {/* 3) 수직 스택 */}
        {effectiveMode === 'stack' && (() => {
          const height = Math.max(130, items.length * 34 + 36);
          return (
            <svg width={220} height={height} className="block mx-auto">
              <rect x={42} y={10} width={132} height={height - 20} rx={8} fill="none" stroke="#475569" strokeDasharray="4 4" />
              {items.length === 0 && (
                <text x={108} y={height / 2} textAnchor="middle" className="fill-[var(--text-muted)] text-xs">비어 있음</text>
              )}
              {items.map((item, idx) => {
                const y = height - 16 - (idx + 1) * 32;
                const isTop = !incomplete && idx === items.length - 1;
                const isChanged = changedIndices.has(idx);
                return (
                  <g key={idx} {...listCellProps(idx)}>
                    <rect
                      x={52}
                      y={y}
                      width={112}
                      height={28}
                      rx={6}
                      fill={isChanged ? 'rgba(244,63,94,0.3)' : isTop ? 'rgba(56,189,248,0.28)' : 'rgba(148,163,184,0.16)'}
                      stroke={isChanged ? '#f43f5e' : isTop ? '#38bdf8' : '#64748b'}
                      strokeWidth={isTop || isChanged ? 2 : 1}
                    />
                    <text x={108} y={y + 18} textAnchor="middle" className="fill-[var(--text-primary)] text-xs font-mono font-bold">
                      {item.display.slice(0, 10)}
                    </text>
                    <text x={36} y={y + 18} textAnchor="end" className="fill-[var(--text-secondary)] text-[10px] font-mono">[{originalIndex(idx)}]</text>
                    {marker(idx, 54, y + 2)}
                    {isTop && <text x={180} y={y + 18} className="fill-amber-400 text-[10px] font-mono font-bold">← TOP</text>}
                  </g>
                );
              })}
            </svg>
          );
        })()}

        {/* 4) 수평 큐 */}
        {effectiveMode === 'queue' && (() => {
          const boxW = 54;
          const width = Math.max(240, items.length * (boxW + 8) + 48);
          return (
            <svg width={width} height={92} className="block mx-auto">
              {items.length === 0 ? (
                <text x={width / 2} y={48} textAnchor="middle" className="fill-[var(--text-muted)] text-xs">비어 있음</text>
              ) : (
                items.map((item, idx) => {
                  const x = 24 + idx * (boxW + 8);
                  const isChanged = changedIndices.has(idx);
                  return (
                    <g key={idx} {...listCellProps(idx)}>
                      {idx === 0 && <text x={x + boxW / 2} y={16} textAnchor="middle" className="fill-emerald-400 text-[10px] font-mono font-bold">FRONT</text>}
                      {!incomplete && idx === items.length - 1 && <text x={x + boxW / 2} y={84} textAnchor="middle" className="fill-sky-400 text-[10px] font-mono font-bold">BACK</text>}
                      <rect
                        x={x}
                        y={24}
                        width={boxW}
                        height={40}
                        rx={7}
                        fill={isChanged ? 'rgba(244,63,94,0.28)' : 'rgba(56,189,248,0.16)'}
                        stroke={isChanged ? '#f43f5e' : '#38bdf8'}
                        strokeWidth={1.6}
                      />
                      <text x={x + boxW / 2} y={36} textAnchor="middle" className="fill-[var(--text-secondary)] text-[10px] font-mono">[{originalIndex(idx)}]</text>
                      {marker(idx, x + boxW - 2, 26)}
                      <text x={x + boxW / 2} y={55} textAnchor="middle" className="fill-[var(--text-primary)] text-xs font-mono font-bold">
                        {item.display.slice(0, 7)}
                      </text>
                    </g>
                  );
                })
              )}
            </svg>
          );
        })()}
      </div>}
    </div>
  );
}

/**
 * 2차원 배열 / DP 테이블 시각화
 */
function RealMatrix2DView({ name, value, changes, pointerTargets, numbers, listWord }: {
  listWord: string;
  numbers: Map<string, number>;
  pointerTargets: PointerTargets;
  name: string;
  value: TraceValue;
  changes?: Map<string, string>;
}) {
  const rows = value.items || [];
  const maxCols = Math.max(0, ...rows.map((r) => r.items?.length || 0));
  const fullCols = Math.max(maxCols, ...rows.map(row => row.listLength ?? 0));
  const shape = value.matrix;
  const number = numbers.get(value.address ?? '');
  const clippedRows = rows.some(row => (row.listLength ?? 0) > (row.items?.length ?? 0));
  const cropped = shape && (shape.rows > rows.length || shape.columns > maxCols);
  return (
    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
      <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-root)]/40 text-[11px] font-mono font-bold text-indigo-400">
        {shape ? '2차원 배열' : '2D 테이블 / DP 배열'} <span className="text-[var(--text-primary)]">{name}</span>
        {' '}({shape?.rows ?? rows.length}×{shape?.columns ?? fullCols})
        {number && <span className="ml-2">{listWord} #{number}</span>}
        {clippedRows && <div className="mt-1 text-amber-500">긴 행은 앞 40개만 기록합니다.</div>}
        {shape && <span className="ml-2 text-[var(--text-secondary)]">{value.type} · {value.address}</span>}
        {cropped && <div className="mt-1 text-amber-500">앞 {rows.length}행 × {maxCols}열만 기록합니다.</div>}
      </div>
      <div className="p-2.5 overflow-x-auto">
        <table aria-label={`${name} 배열`} className="mx-auto border-collapse font-mono text-xs">
          <thead>
            <tr>
              <th className="px-2 py-1 border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[10px] text-[var(--text-muted)]">행 / 열</th>
              {Array.from({ length: maxCols }, (_, c) => (
                <th scope="col" key={c} className="px-2 py-1 border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[10px]">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx}>
                <th scope="row" className="px-2 py-1 border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[10px] font-bold">{rIdx}
                  {numbers.has(row.address ?? '') && (
                    <span className="ml-1 text-sky-400" data-list-row={numbers.get(row.address!)}>
                      {listWord} #{numbers.get(row.address!)}
                    </span>
                  )}
                </th>
                {(row.items || []).map((cell, cIdx) => {
                  const target = pointerTargets.get(cell);
                  const pointerText = target ? `${target.names.join(', ')} → ${target.label}` : undefined;
                  const changed = changes?.get(`${rIdx},${cIdx}`);
                  const label = changed ?? `${name}[${rIdx}][${cIdx}] = ${cell.display}`;
                  return (
                    <td
                      key={cIdx}
                      aria-label={label}
                      data-pointer-target={target?.label}
                      aria-description={pointerText}
                      title={shape ? [label, cell.address, pointerText].filter(Boolean).join(' · ') : label}
                      data-changed={changed ? 'true' : undefined}
                      className={`relative px-2.5 py-1 text-center border border-[var(--border-subtle)] transition-colors ${
                        changed
                          ? 'bg-rose-700 text-white font-bold ring-2 ring-inset ring-rose-400'
                          : cell.display !== '0'
                            ? 'bg-sky-500/10 text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {cell.display}
                      {target && <span aria-hidden="true" className="absolute right-0 top-0.5 h-2 w-2 rotate-45 rounded-[1px] border border-indigo-950 bg-violet-400" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 중단점 사이에는 기록하지 않은 단계가 있다. 이어진 단계로 보고 추정한 교환·삽입·호출 설명을 쓰지 않는다.
function describeStop(entry: EnrichedStep, seen: Map<number, number>): EnrichedStep {
  const { step } = entry;
  const count = (seen.get(step.line) ?? 0) + 1;
  seen.set(step.line, count);
  const top = step.frames[step.frames.length - 1];
  const variables = new Map([...step.globals, ...(top?.locals ?? [])].map(v => [v.name, v]));
  const changed = [...variables.values()].filter(v => v.changed && v.previousDisplay !== undefined && v.previousDisplay !== v.value.display);
  const text = changed.slice(0, 3).map(v => `${v.name} ${v.previousDisplay} → ${v.value.display}`).join(', ');
  return { ...entry, swappedPair: null, linearChanges: new Map(), calls: undefined,
    narrative: `${step.line}줄을 실행하기 직전 · ${count}번째 멈춤`
      + (text ? ` · 앞의 멈춤 뒤 바뀐 값 ${text}${changed.length > 3 ? ` 외 ${changed.length - 3}개` : ''}` : '') };
}

const noSteps: TraceStep[] = [];

export function TraceVisualizer({
  language,
  sourceCode,
  isTracing,
  busy = false,
  traceResult,
  currentStepIndex,
  isFullscreen,
  onChangeStep,
  onRunTrace,
  onToggleFullscreen,
  breakpoints,
  watch,
  search,
  versus,
  onCapture,
}: TraceVisualizerProps) {
  const [memoryFirst, setMemoryFirst] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(600);
  const [showLimits, setShowLimits] = useState(false);
  const [simFilterMode, setSimFilterMode] = useState(true);
  const [showDebugDetails, setShowDebugDetails] = useState(false);

  const rawSteps = traceResult?.steps ?? noSteps;

  const traceLanguage = traceResult?.language ?? language;
  const listWord = containerWords(traceLanguage).list;
  const stopRun = traceResult?.breakpoints;
  const enrichedAll = useMemo(
    () => buildEnrichedSteps(rawSteps, sourceCode, traceLanguage, !!stopRun),
    [rawSteps, sourceCode, traceLanguage, stopRun]
  );

  const [watchOnly, setWatchOnly] = useState(false);
  /** 비교 기준으로 잡은 단계. 새 기록이 오면 뜻이 없으므로 비운다. */
  const [base, setBase] = useState<{ result: TraceResult; index: number }>();
  const watching = !!watch;
  const watchIndex = useMemo(() => watching ? createWatchIndex(rawSteps, traceLanguage) : undefined, [rawSteps, traceLanguage, watching]);
  const watchEntries = useMemo(() => watchIndex && watch
    ? watchChanges(rawSteps, watchIndex, watch.keys, { language: traceLanguage, stops: !!stopRun, source: sourceCode }) : [],
    [rawSteps, watchIndex, watch?.keys, traceLanguage, stopRun, sourceCode]);
  const onlyChanges = watchOnly && watchEntries.length > 0;

  // 시뮬레이션 모드에서는 빈 선언/함수정의 등 불필요한 준비 단계를 건너뛰고 실제 변화·비교·교환 중심으로 표시
  const visibleSteps = useMemo(() => {
    if (onlyChanges) {
      const steps = new Set(watchEntries.map(entry => entry.step));
      return enrichedAll.filter(s => steps.has(s.rawIndex));
    }
    if (!simFilterMode || stopRun) return enrichedAll;
    const filtered = enrichedAll.filter((s) => s.isMeaningful && s.hasVisualData);
    return filtered.length >= 2 ? filtered : enrichedAll;
  }, [enrichedAll, simFilterMode, stopRun, onlyChanges, watchEntries]);
  const jumpToChange = (index: number) => {
    setPlaying(false);
    // 핵심 변화나 바뀐 단계만 볼 때 숨긴 단계라면 전체 줄로 바꾼다.
    if (!visibleSteps.some(s => s.rawIndex === index)) { setSimFilterMode(false); setWatchOnly(false); }
    onChangeStep(index);
  };
  // 찾은 단계의 번호가 위쪽의 단계 표시와 같도록 전체 줄로 본다.
  const jumpToRecord = (index: number) => {
    setPlaying(false);
    setSimFilterMode(false);
    setWatchOnly(false);
    onChangeStep(index);
  };
  const toggleWatchOnly = () => {
    setPlaying(false);
    // 지금 값이 정해진 변화에서 시작한다.
    if (!onlyChanges) onChangeStep((watchEntries.filter(entry => entry.step <= currentStepIndex).pop() ?? watchEntries[0]).step);
    setWatchOnly(!onlyChanges);
  };

  // 현재 raw currentStepIndex가 visibleSteps에서 몇 번째인지 매핑
  const visibleIdx = useMemo(() => {
    if (visibleSteps.length === 0) return 0;
    const exact = visibleSteps.findIndex((s) => s.rawIndex === currentStepIndex);
    if (exact !== -1) return exact;
    const nextIdx = visibleSteps.findIndex((s) => s.rawIndex >= currentStepIndex);
    return nextIdx === -1 ? visibleSteps.length - 1 : nextIdx;
  }, [visibleSteps, currentStepIndex]);

  const current = visibleSteps[visibleIdx] || null;
  const changes = useMemo(() => enrichedAll.filter(s => s.memory?.notes.length).map(s=>s.rawIndex), [enrichedAll]);
  const memoryPanel = current && (current.memory || (memoryFirst && changes.length > 0)) ? (
    <MemoryView language={traceLanguage} state={current.memory}
      previous={changes.filter(i=>i<current.rawIndex).at(-1)}
      next={changes.find(i=>i>current.rawIndex)}
      jump={i=>{setPlaying(false); onChangeStep(i);}} />
  ) : null;

  // 추적 결과가 새로 도착하면: 첫 시각 데이터가 있는 의미 있는 단계로 자동 이동!
  useEffect(() => {
    setPlaying(false);
    if (visibleSteps.length > 0) {
      onChangeStep(visibleSteps[0].rawIndex);
    }
  }, [traceResult]);

  // 자동 재생
  useEffect(() => {
    if (!playing || visibleSteps.length === 0) return;
    if (visibleIdx >= visibleSteps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      onChangeStep(visibleSteps[visibleIdx + 1].rawIndex);
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, visibleIdx, visibleSteps, speedMs, onChangeStep]);

  // 외장 키보드 시뮬레이션 단축키 (에디터/입력창 외부 포커스 시 Space 재생·일시정지, ←/→ 이전·다음 단계)
  useEffect(() => {
    if (visibleSteps.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('.cm-editor'))
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space' && target?.closest('button')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (visibleIdx >= visibleSteps.length - 1) {
          onChangeStep(visibleSteps[0].rawIndex);
        }
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        const prev = Math.max(0, visibleIdx - 1);
        onChangeStep(visibleSteps[prev].rawIndex);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        const next = Math.min(visibleSteps.length - 1, visibleIdx + 1);
        onChangeStep(visibleSteps[next].rawIndex);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visibleSteps, visibleIdx, onChangeStep]);

  const stepVars = useMemo(
    () => (current ? extractStepVars(current.step) : null),
    [current]
  );

  const indexPointers = useMemo(() => {
    if (!stepVars) return [];
    const ptrs: Array<{ label: string; idx: number }> = [];
    for (const [name, num] of stepVars.intVarMap.entries()) {
      if (
        num >= 0 &&
        num < 40 &&
        /^(i|j|k|l|r|m|lo|hi|low|high|left|right|mid|min_idx|max_idx|pivot|pos|idx|front|rear|top|p)$/i.test(
          name
        )
      ) {
        ptrs.push({ label: name, idx: num });
      }
    }
    return ptrs;
  }, [stepVars]);

  const links = useMemo(() => stepVars
    ? matchArrayPointers(stepVars.pointers, stepVars.arrays1D, stepVars.arrays2D)
    : null, [stepVars]);

  const hasRichStructure =
    stepVars &&
    (!!current?.tree || stepVars.arrays1D.length > 0 ||
      stepVars.arrays2D.length > 0 ||
      (current?.graphs.length ?? 0) > 0 ||
      (current?.step.heap.length || 0) > 0);

  // 비교할 코드가 있으면 위에, 실행한 결과를 보는 중이면 다른 도구 아래에 둔다.
  const versusRun = versus?.run?.after === traceResult ? versus?.run : undefined;
  const versusPanel = versus && !isTracing && (traceResult || versus.baseline) && <VersusPanel actions={{ ...versus, run: versusRun }} language={traceLanguage}
    current={current?.rawIndex ?? 0} busy={busy} jump={jumpToRecord} />;
  const versusFirst = !current || !!versusRun;

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-panel)]">
      {/* 헤더 */}
      <div className="ide-chrome flex items-center justify-between px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-root)] shrink-0 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold truncate">내 코드 시뮬레이션</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
            실제 실행
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {rawSteps.length > 0 && !stopRun && !onlyChanges && (
            <button data-help="trace-lines"
              type="button"
              onClick={() => setSimFilterMode((v) => !v)}
              title="핵심 변화 중심 시뮬레이션 vs 모든 줄 디버깅 전환"
              className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition-colors ${
                simFilterMode
                  ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {simFilterMode ? '핵심 변화만' : '전체 줄'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowLimits((v) => !v)}
            title="안내 및 제한 사항"
            className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
          <button data-help="trace-again"
            type="button"
            onClick={onRunTrace}
            disabled={isTracing || busy}
            className="px-2.5 py-1 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[11px] disabled:opacity-50"
          >
            {isTracing ? '분석 중...' : stopRun ? '전체 추적' : '다시 실행'}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? '전체 화면 종료' : '시각화 전체 화면'}
            className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {showLimits && (
        <div className="px-3 py-2 text-[11px] bg-sky-500/10 border-b border-sky-500/20 text-[var(--text-secondary)] space-y-1 shrink-0 max-h-[35%] overflow-y-auto">
          <div className="font-semibold text-sky-300">
            직접 짠 코드의 실제 실행 결과를 학습 모드처럼 시각화합니다
          </div>
          <p className="m-0">
            배열/리스트(막대·배열·스택·큐), 2D DP 테이블, 딕셔너리의 키와 값, 그래프, 이진 트리, 연결 리스트, 재귀 호출 스택, 변수 변화를 실제 실행 데이터로 자동 렌더링합니다.
          </p>
          {language === 'c' && (
            <p className="m-0">
              2차원 배열은 앞 16행과 16열까지 기록합니다. 지역 배열은 선언할 때 초기화하세요.
            </p>
          )}
          {traceResult?.unsupportedNotes?.map((note, i) => <p key={i} className="m-0">{note}</p>)}
          <p className="m-0 text-amber-300/90">
            ※ &apos;이전 단계&apos;는 역방향 실행이 아니라 기록된 실행 스냅샷을 되돌아보는 기능입니다.
          </p>
        </div>
      )}

      {/* 재생 컨트롤 바 */}
      {visibleSteps.length > 0 && (
        <div className="ide-chrome px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2 shrink-0">
          <div className={`flex ${stopRun ? 'flex-wrap ' : ''}items-center justify-between gap-2`}>
            <div data-help="trace-play" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onChangeStep(visibleSteps[0].rawIndex);
                }}
                title="처음으로"
                className="p-1.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  const prev = Math.max(0, visibleIdx - 1);
                  onChangeStep(visibleSteps[prev].rawIndex);
                }}
                disabled={visibleIdx === 0}
                title="이전 단계 (기록된 상태)"
                className="p-1.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (visibleIdx >= visibleSteps.length - 1) {
                    onChangeStep(visibleSteps[0].rawIndex);
                  }
                  setPlaying((p) => !p);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-sm"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span className={stopRun ? 'whitespace-nowrap' : undefined}>{playing ? '일시정지' : stopRun ? '재생' : '시뮬레이션 재생'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  const next = Math.min(visibleSteps.length - 1, visibleIdx + 1);
                  onChangeStep(visibleSteps[next].rawIndex);
                }}
                disabled={visibleIdx >= visibleSteps.length - 1}
                title="다음 단계"
                className="p-1.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onChangeStep(visibleSteps[visibleSteps.length - 1].rawIndex);
                }}
                title="마지막 단계로"
                className="p-1.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px]">
              <select
                aria-label="재생 속도"
                value={speedMs}
                onChange={(e) => setSpeedMs(Number(e.target.value))}
                className="px-1.5 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-[11px]"
              >
                <option value={1200}>0.5x</option>
                <option value={600}>1.0x</option>
                <option value={280}>2.0x</option>
                <option value={120}>4.0x</option>
              </select>
              <span className={`${stopRun ? 'whitespace-nowrap ' : ''}font-mono text-[var(--text-secondary)] tabular-nums`}>
                {stopRun ? '멈춤 ' : ''}{visibleIdx + 1} / {visibleSteps.length}
              </span>
            </div>
          </div>

          <input data-help="trace-bar"
            type="range"
            min={0}
            max={Math.max(0, visibleSteps.length - 1)}
            value={visibleIdx}
            onChange={(e) => {
              setPlaying(false);
              onChangeStep(visibleSteps[Number(e.target.value)].rawIndex);
            }}
            aria-label="시뮬레이션 타임라인"
            className="w-full accent-emerald-400 h-1.5 cursor-pointer"
          />
        </div>
      )}

      {/* 메인 시뮬레이션 무대 */}
      <div className="scroll-pane flex-1 p-3 space-y-3">
        {breakpoints && (breakpoints.stops.length > 0 || stopRun) && !isTracing && (
          <BreakpointBar actions={breakpoints} run={stopRun} ended={!!stopRun && (!traceResult.ok || stopRun.stopped)} steps={stopRun ? rawSteps : []} current={currentStepIndex}
            busy={busy} jump={index => { setPlaying(false); onChangeStep(index); }} />
        )}
        {versusFirst && versusPanel}
        {isTracing && (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-sky-400">
            <RotateCcw className="w-6 h-6 animate-spin" />
            <p className="text-xs font-medium">
              {language !== 'c'
                ? `${languageName(language)} 코드를 실제 실행하며 시뮬레이션 장면을 기록하는 중...`
                : 'C17 코드를 Clang으로 컴파일하고 시뮬레이션 장면을 기록하는 중...'}
            </p>
          </div>
        )}

        {!isTracing && !traceResult && (
          <div className="flex flex-col items-center justify-center py-12 text-center gap-3 px-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-emerald-400" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                직접 짠 코드를 학습 모드처럼 애니메이션으로 확인하세요
              </h3>
              <p className="text-xs text-[var(--text-secondary)] max-w-xs">
                배열 정렬, 탐색, 스택/큐, 2D DP, 연결 리스트, 이진 트리, 재귀 함수를 직접 작성하고 실행하면
                비교·교환 화살표와 함께 살아 움직이는 시뮬레이션으로 보여줍니다.
              </p>
            </div>
            <button data-help="trace-start"
              type="button"
              onClick={onRunTrace}
              disabled={busy}
              className="disabled:opacity-50 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-sm"
            >
              내 코드 시뮬레이션 시작
            </button>
          </div>
        )}

        {!isTracing && traceResult && !traceResult.ok && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-rose-400">
              <AlertCircle className="w-4 h-4" />
              <span>{rawSteps.length ? '오류가 발생하기 전까지의 추적 기록입니다' : '실행 추적 기록을 생성하지 못했습니다'}</span>
            </div>
            {traceResult.warnings.map((w, i) => (
              <p key={i} className="text-[var(--text-secondary)] m-0">{w}</p>
            ))}
            {traceResult.errorMessage && (
              <pre className="selectable-text font-mono text-[11px] whitespace-pre-wrap text-rose-300 bg-[var(--bg-root)] p-2 rounded m-0">
                {traceResult.errorMessage}
              </pre>
            )}
          </div>
        )}

        {!isTracing && traceResult?.ok && traceResult.warnings.map((warning, i) => (
          <p key={i} className="m-0 text-xs text-amber-400">{warning}</p>
        ))}

        {!isTracing && current && stepVars && links && (
          <>
            {/* 상단 시뮬레이션 설명 + 라이브 카운터 (학습 모드와 동일한 감각) */}
            <div data-help="trace-now" className="rounded-xl bg-gradient-to-r from-sky-500/12 to-emerald-500/10 border border-sky-400/35 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words text-xs font-bold text-[var(--text-primary)]">
                  {current.narrative}
                </span>
                {onCapture && <button type="button" className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  onClick={() => { setPlaying(false); onCapture({ step: current.step, previous: rawSteps[current.rawIndex - 1], total: rawSteps.length, text: current.narrative, tree: current.tree, linked: current.linked, language: traceLanguage }); }}>이 장면 교재에 담기</button>}
                {!stopRun && <div className="flex items-center gap-1.5 text-[10px] font-mono">
                  {current.comparisonsSoFar > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                      비교 {current.comparisonsSoFar}
                    </span>
                  )}
                  {current.mutationsSoFar > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold">
                      변경/교환 {current.mutationsSoFar}
                    </span>
                  )}
                  {current.callsSoFar > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold">
                      호출 {current.callsSoFar}
                    </span>
                  )}
                </div>}
              </div>

              {current.codeLine && (
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--bg-root)]/75 border border-[var(--border-subtle)] font-mono text-[11px] overflow-x-auto">
                  <span className="text-sky-400 shrink-0 font-bold">L{current.step.line}</span>
                  <code className="text-[var(--text-primary)] whitespace-pre">{current.codeLine}</code>
                </div>
              )}
            </div>

            {watch && watchIndex && <WatchPanel actions={watch} index={watchIndex} entries={watchEntries} step={current.step}
              stops={!!stopRun} only={onlyChanges} onOnly={toggleWatchOnly} jump={jumpToChange} />}

            {search && traceResult && <RecordPanel search={search} steps={rawSteps} current={current.rawIndex} language={traceLanguage} source={sourceCode} stops={!!stopRun}
              base={base?.result === traceResult ? base.index : undefined} setBase={index => setBase(index === undefined ? undefined : { result: traceResult, index })}
              jump={jumpToRecord} />}

            {!versusFirst && versusPanel}

            {/* 색상 범례 */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[10px] text-[var(--text-muted)]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" /> 기본
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" /> 비교 / 인덱스
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> 교환 / 값 변경
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" /> 노드 / 방문 완료
              </span>
            </div>

            {changes.length > 0 && <button type="button" aria-pressed={memoryFirst}
              onClick={()=>setMemoryFirst(!memoryFirst)}
              className="rounded-md px-2.5 py-2 text-xs font-semibold border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]">
              {memoryFirst ? '메모리 보기 아래로' : '메모리 보기 위로'}
            </button>}
            {memoryFirst && memoryPanel}

            {stepVars.pointers.length > 0 && traceLanguage === 'c' && (
              <div className="flex flex-wrap items-center gap-1.5" aria-label="포인터 대상">
                {stepVars.pointers.map(pointer => {
                  const target = links.labels.get(pointer);
                  const address = pointer.value.targetAddress;
                  return (
                    <div key={pointer.name}
                      className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-mono">
                      {target && <span aria-hidden="true" className="h-2 w-2 shrink-0 rotate-45 rounded-[1px] border border-indigo-950 bg-violet-400" />}
                      <span className="break-all font-semibold text-[var(--text-primary)]">
                        {`${pointer.name} → ${target ?? address ?? 'NULL'}`}
                      </span>
                      {target && <span className="text-[var(--text-secondary)]">{address}</span>}
                    </div>
                  );
                })}
              </div>
            )}

            {stopRun && <StopStack step={current.step} language={traceLanguage} />}

            {current.tree && <TraceTree state={current.tree} />}
            <TraceLinkedList state={current.linked} />
            {current.graphs.map(graph => <TraceGraph key={graph.name} graph={graph} />)}

            {/* 1D 배열 시뮬레이션 (막대 + 교환아크 + 비교브래킷 / 배열 / 스택 / 큐) */}
            {stepVars.arrays1D.map(({ names, variable, linear }, idx) => {
              const id = listId(variable.value);
              const diff = id ? current.lists.diffs.get(id) : undefined;
              const number = id ? current.lists.numbers.get(id) : undefined;
              return <RealArraySimulationView listWord={listWord}
                key={number ? 'list:' + number : names.join('_')}
                listNumber={number}
                listLength={variable.value.listLength}
                label={names.join(' / ')}
                items={variable.value.items || []}
                changedIndices={new Set(linear ? current.linearChanges.get(idx)?.highlights : id ? diff?.indices : idx === current.arrayIndex ? current.changedIndices : [])}
                comparedIndices={idx === current.arrayIndex ? new Set(current.comparedIndices) : new Set()}
                compareExpr={idx === current.arrayIndex ? current.compareExpr : undefined}
                swappedPair={linear ? null : id ? diff?.swap ?? null : idx === current.arrayIndex ? current.swappedPair : null}
                indexPointers={indexPointers}
                linear={linear} change={current.linearChanges.get(idx)}
                pointerTargets={links.targets}
              />;
            })}

            {/* 2D DP 테이블 */}
            {stepVars.arrays2D.map((mat) => (
              <RealMatrix2DView listWord={listWord}
                key={mat.name}
                numbers={current.lists.numbers}
                name={mat.name}
                value={mat.value}
                changes={current.matrixChanges.get(mat.name)}
                pointerTargets={links.targets}
              />
            ))}

            {current.dicts.cards.map(card => (
              <DictionaryView language={traceLanguage} key={card.number} card={card} lists={current.lists.numbers}
                dicts={current.dicts.numbers} previous={enrichedAll[current.rawIndex - 1]} />
            ))}

            {!memoryFirst && memoryPanel}

            <CallStack state={current.calls} jump={index => { setPlaying(false); onChangeStep(index); }} />

            {/* 배열/트리/그래프가 없는 일반 변수 코드일 때: 시각적 변수 카드 보드 */}
            {stepVars.scalars.length > 0 && (
              <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 space-y-2">
                <div className="text-[11px] font-bold text-sky-400">
                  {hasRichStructure ? '핵심 변수 상태' : '변수 메모리 보드 (실시간 변화)'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {stepVars.scalars.map((v) => (
                    <div
                      key={v.name}
                      className={`p-2 rounded-lg border text-center transition-all ${
                        v.changed
                          ? 'bg-rose-500/20 border-rose-400 scale-[1.02]'
                          : 'bg-[var(--bg-root)]/60 border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">{v.name}</div>
                      <div className="text-base font-mono font-bold text-[var(--text-primary)] mt-0.5 truncate">
                        {v.value.display}
                      </div>
                      {v.changed && v.previousDisplay !== undefined && (
                        <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                          {v.previousDisplay} → {v.value.display}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 현재 시점 표준 출력 */}
            {current.step.stdout && (
              <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 mb-1">
                  현재 시점 출력 (stdout)
                </div>
                <pre className="selectable-text font-mono text-xs whitespace-pre-wrap m-0 text-[var(--text-primary)]">
                  {current.step.stdout}
                </pre>
              </div>
            )}

            {/* 디버그 상세(전체 호출 스택 프레임)는 접기/펼치기로 깔끔하게 분리 */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowDebugDetails((v) => !v)}
                className="ide-chrome w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  <span>호출 스택 상세 (깊이 {current.step.frames.length})</span>
                </span>
                {showDebugDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showDebugDetails && (
                <div className="p-2.5 pt-0 space-y-2 border-t border-[var(--border-subtle)]">
                  {current.step.frames.map((frame, fIdx) => (
                    <div
                      key={`${frame.id}_${fIdx}`}
                      className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-root)]/50 p-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-mono font-bold mb-1">
                        <span>{frame.functionName}() · 줄 {frame.line}</span>
                        {frame.isReturning && frame.returnValue && (
                          <span className="text-emerald-400">return {frame.returnValue.display}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                        {frame.locals.length === 0 ? (
                          <span className="text-[var(--text-muted)]">지역 변수 없음</span>
                        ) : (
                          frame.locals.map((lv) => (
                            <span
                              key={lv.name}
                              className={`px-1.5 py-0.5 rounded border ${
                                lv.changed
                                  ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                              }`}
                            >
                              {lv.name}={lv.value.display}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
