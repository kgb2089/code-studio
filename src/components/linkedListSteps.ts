import { emptyWord } from '../engines/languages';
import type { Language } from '../types/ide';
import type { HeapBlock, TraceStep, TraceVariable } from '../types/trace';

interface NodeState {
  block: HeapBlock;
  number: number;
  names: string[];
  changes: string[];
  next: string;
  prev?: string;
}

interface Chain {
  nodes: NodeState[];
  end: string;
  primary: boolean;
}

export interface LinkedStep {
  chains: Chain[];
  notes: string[];
  mutated: boolean;
  omitted: number;
  head?: string;
  empty: string;
}

const LIMIT = 24;

// 같은 호출 안의 같은 선언만 비교한다. 전역은 함수 안에서 보일 때도 같은 키다.
function binding(step: TraceStep, v: TraceVariable) {
  const frame = step.frames[step.frames.length - 1];
  const global = frame?.functionName === '<전역>' || step.globals.includes(v) ||
    (v.firstSeenStep !== undefined && step.globals.some(g =>
      g.name === v.name && g.value.address === v.value.address && g.firstSeenStep === v.firstSeenStep));
  return [global ? 'global' : frame?.id, v.name, v.firstSeenStep].join(':');
}

export function createLinkedListTracker(steps: TraceStep[], language: Language) {
  const empty = emptyWord(language);
  // head = None만으로 큐나 트리를 연결 리스트로 판정하지 않는다.
  const knownHeads = new Set<string>();
  for (const step of steps) {
    const frame = step.frames[step.frames.length - 1];
    const vars = [...step.globals, ...(frame?.locals ?? [])];
    const head = vars.reverse().find(v => v.name === 'head');
    const target = head?.value.targetAddress;
    if (head && target && (step.heap.some(b => b.address === target && b.linkKind && !b.freed) ||
      vars.some(v => v.value.localNode?.linkKind && v.value.localNode.address === target))) knownHeads.add(binding(step, head));
  }

  let serial = 0;
  let previous = new Map<string, NodeState>();
  const heads = new Map<string, { address?: string | null; label: string; next?: string | null }>();
  const allocations = new Map<number, number>();
  const declarations = new Map<string, number>();

  return (step: TraceStep, vars: TraceVariable[]): LinkedStep => {
    const nodes = new Map<string, NodeState>();
    const freed = new Set<string>();
    const notes: string[] = [];
    const chains: Chain[] = [];
    const add = (block: HeapBlock, number: number, names: string[]) => {
      nodes.set(block.address, {block, number, names, changes: [], next: empty});
    };
    for (const block of step.heap) {
      if (!block.linkKind) continue;
      const old = previous.get(block.address);
      if (block.freed) {
        freed.add(block.address);
        if (old && old.block.allocationId === block.allocationId) notes.push(`노드 #${old.number} 해제`);
        continue;
      }
      const id = block.allocationId;
      const number = id === undefined ? old?.number ?? ++serial : allocations.get(id) ?? ++serial;
      if (id !== undefined) allocations.set(id, number);
      add(block, number, []);
    }
    for (const v of vars) {
      const local = v.value.localNode;
      if (!local?.linkKind) continue;
      const key = binding(step, v);
      const number = declarations.get(key) ?? ++serial;
      declarations.set(key, number);
      add(local, number, [v.name]);
    }

    function label(address?: string | null): string {
      if (!address) return empty;
      const node = nodes.get(address);
      if (node) return '#' + node.number;
      return (freed.has(address) ? '해제된 주소 ' : '대상 미확인 ') + address;
    }

    const head = vars.find(v => v.name === 'head' && (v.value.kind === 'pointer' || v.value.kind === 'null'));
    const headKey = head && binding(step, head);
    const start = head?.value.targetAddress ?? null;
    const hasHead = !!headKey && (knownHeads.has(headKey) || !!start && nodes.has(start));
    if (headKey && hasHead) {
      const before = heads.get(headKey);
      const now = label(start);
      const next = start ? nodes.get(start)?.block.nextAddress : undefined;
      if (!before) notes.unshift(`head → ${now}`);
      else if (before.address !== start) {
        const reason = before.address && before.next === start ? ' · 이전 첫 노드의 다음으로 이동'
          : before.address && next === before.address ? ' · 기존 첫 노드 앞에 연결' : '';
        notes.unshift(`head 변경 · ${before.label} → ${now}${reason}`);
      } else if (before.label !== now) notes.unshift(`head 대상 · ${now}`);
      heads.set(headKey, { address: start, label: now, next });
    }

    for (const v of vars) {
      const address = v.value.targetAddress;
      if (address && v.value.kind === 'pointer') nodes.get(address)?.names.push(v.name);
    }
    const incoming = new Set<string>();
    let mutated = false;
    for (const [address, node] of nodes) {
      const {block, number, changes} = node;
      if (block.nextAddress) incoming.add(block.nextAddress);
      node.next = label(block.nextAddress);
      if (block.linkKind === 'double') node.prev = label(block.prevAddress);
      const old = previous.get(address);
      if (old?.number !== number) {
        notes.push(`노드 #${number} 첫 기록 · next → ${node.next}`);
        continue;
      }
      const diff = (field: string, before?: string, after?: string) => {
        if (before !== after && before !== undefined && after !== undefined) {
          changes.push(`#${number}.${field} ${before} → ${after}`);
          mutated = true;
        }
      };
      if (old.block.nextAddress !== block.nextAddress) diff('next', old.next, node.next);
      if (old.block.prevAddress !== block.prevAddress) diff('prev', old.prev, node.prev);
      diff('값', old.block.valueDisplay, block.valueDisplay);
      notes.push(...changes);
      if (!changes.length && old.names.join() !== node.names.join() && step.event === 'line') {
        const added = node.names.filter(n => n !== 'head' && !old.names.includes(n));
        if (added.length) notes.push(`${added.join(', ')} → #${number}`);
      }
    }

    // 경로 안의 재방문만 순환이다. 다른 경로에 이미 있는 노드는 공유 대상이다.
    const placed = new Set<string>();
    function walk(address: string | null | undefined, primary: boolean) {
      const path = new Set<string>();
      const chain: NodeState[] = [];
      let end = empty;
      while (address) {
        const node = nodes.get(address);
        if (!node) { end = label(address); break; }
        if (placed.has(address)) {
          end = (path.has(address) ? '순환 ↩ ' : '연결 → ') + label(address);
          break;
        }
        if (placed.size >= LIMIT) { end = '표시 한도 · ' + label(address); break; }
        placed.add(address);
        path.add(address);
        chain.push(node);
        address = node.block.nextAddress;
      }
      chains.push({nodes: chain, end, primary});
    }
    if (hasHead) walk(start, true);
    for (const rootsOnly of [true, false]) {
      for (const address of nodes.keys()) {
        if (placed.size >= LIMIT) break;
        if (!placed.has(address) && !(rootsOnly && incoming.has(address))) walk(address, false);
      }
    }
    const previousNames = new Set(Array.from(previous.values()).flatMap(n => n.names));
    // 순회 변수가 끝에 도달한 단계도 기록한다. 호출이 끝나서 사라진 이름은 제외한다.
    for (const v of vars) {
      if (v.name === 'head' || !(v.value.kind === 'null' || (v.value.kind === 'pointer' && !v.value.targetAddress))) continue;
      if (previousNames.has(v.name) && step.event === 'line') {
        notes.push(`${v.name} → ${empty}`);
      }
    }
    previous = nodes;
    return {chains, notes, mutated, omitted: nodes.size - placed.size, head: hasHead ? label(start) : undefined, empty};
  };
}
