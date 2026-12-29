import type { HeapBlock, TraceStep, TraceVariable } from '../types/trace';
import { emptyWord } from '../engines/languages';
import type { Language } from '../types/ide';

export interface TreeItem {
  id: number;
  value: string;
  left?: number;
  right?: number;
}

interface TreeRecord extends TreeItem {
  address: string;
  names: string[];
  sides: [string, string];
  changed: boolean;
}

interface Route {
  title: string;
  ids: number[];
  values: string[];
  result?: string;
}

export interface TreeSnapshot {
  nodes: TreeRecord[];
  root?: number;
  rootLabel?: string;
  active?: number;
  notes: string[];
  alerts: string[];
  routes: Route[];
  mutated: boolean;
}

const modes: Record<string,string> = {preorder:'전위', inorder:'중위', postorder:'후위', levelorder:'레벨'};
const addressOf = (v?: TraceVariable) => v?.value.localNode?.address ?? v?.value.targetAddress;
const sides = ['left','right'] as const;
const LIMIT = 24;

// 실행 시점의 호출과 주소를 사용한다. 순회 함수를 호출한 순서와 값을 방문한 순서는 다르다.
export function createTreeTracker(language: Language, codeLines: string[] = []) {
  const empty = emptyWord(language);
  const ids = new Map<string, number>();
  let previous = new Map<number, TreeRecord>();
  let oldRoot: string | undefined;
  let routes: Route[] = [];
  let visitFrame: string | undefined;
  let routeFrame: string | undefined;
  let lastSearch: string | undefined;
  let serial = 0;
  let previousStep: TraceStep | undefined;

  return (step: TraceStep): TreeSnapshot | undefined => {
    const prev = previousStep;
    previousStep = step;
    const frame = step.frames.at(-1);
    const locals = frame?.locals ?? [];
    const vars = [...step.globals, ...step.frames.flatMap(f => f.locals)];
    // 재귀 함수의 지역 root가 전체 트리의 루트를 가리지 않도록 바깥쪽부터 찾는다.
    const root = vars.find(v => v.name === 'root' &&
      (v.value.localNode?.treeNode || v.value.kind === 'pointer' || v.value.kind === 'null'));
    const start = addressOf(root);
    const blocks = new Map<string, HeapBlock>();
    const freed = new Set<string>();
    const keys = new Map<string, string>();
    for (const b of step.heap) {
      if (b.freed) { freed.add(b.address); continue; }
      if (!b.treeNode) continue;
      blocks.set(b.address,b);
      keys.set(b.address, b.allocationId != null ? 'heap:' + b.allocationId : b.address);
    }
    for (const v of vars) {
      const b = v.value.localNode;
      if (!b?.treeNode) continue;
      blocks.set(b.address,b);
      keys.set(b.address,'local:' + b.address + ':' + v.firstSeenStep);
    }
    const emptyRoot = root && !start && (language!=='c' || /node|tree/i.test(root.value.type) || !!oldRoot);
    const knownRoot = !!root && (emptyRoot || !!start && (blocks.has(start) || freed.has(start) && oldRoot !== undefined));
    if (!blocks.size && !knownRoot) {
      previous = new Map();
      oldRoot = undefined;
      return;
    }
    const notes: string[] = [], alerts: string[] = [];
    const nodes = new Map<string, TreeRecord>();
    const used = new Set<string>();
    let mutated = false;
    const missing = (addr: string) => (freed.has(addr) ? '해제된 주소 ' : '대상 미확인 ') + addr;
    const label = (n: TreeRecord) => '#' + n.id;
    // 루트를 먼저 배치하고, 다른 변수만 가리키는 노드도 별도로 남긴다.
    function walk(address: string, ancestors: Set<string>): TreeRecord | undefined {
      if (nodes.has(address) || nodes.size >= LIMIT) return;
      const block = blocks.get(address);
      if (!block) return;
      const key = keys.get(address)!;
      used.add(key);
      const id = ids.get(key) ?? ++serial;
      ids.set(key,id);
      const names = [...new Set(vars.filter(v=>addressOf(v)===address && (v.name!=='root' || address===start)).map(v=>v.name))];
      const n: TreeRecord = {id, address, names, value:block.valueDisplay ?? block.label,
        sides:[empty,empty], changed:false};
      nodes.set(address,n);
      ancestors.add(address);
      for (const [i,side] of sides.entries()) {
        const target = side === 'left' ? block.leftAddress : block.rightAddress;
        if (!target) {
          if (block.fields && !block.fields[side]) n.sides[i] = '필드 미기록';
          continue;
        }
        const existing = nodes.get(target);
        const child = walk(target,ancestors);
        if (child) {
          n[side] = child.id;
          n.sides[i] = label(child);
        } else {
          n.sides[i] = existing ? (ancestors.has(target) ? '순환 ' : '공유 ') + label(existing)
            : blocks.has(target) ? '표시 한도' : missing(target);
          alerts.push(`#${id} ${side} → ${n.sides[i]}`);
        }
      }
      ancestors.delete(address);
      const before = previous.get(id);
      if (before) {
        const diffs = [before.value,...before.sides];
        [n.value,...n.sides].forEach((v,i)=>{
          if (diffs[i] === v) return;
          notes.push(`#${id} ${['값','왼쪽','오른쪽'][i]} 변경 · ${diffs[i]} → ${v}`);
          n.changed = mutated = true;
        });
      }
      return n;
    }
    const children = new Set([...blocks.values()].flatMap(b=>[b.leftAddress,b.rightAddress]));
    const primary = start && blocks.has(start) ? walk(start,new Set()) : undefined;
    for (const address of blocks.keys()) if (!children.has(address)) walk(address,new Set());
    for (const address of blocks.keys()) walk(address,new Set());
    if (blocks.size > nodes.size) alerts.push('표시 한도 · 최대 24개 노드');
    if (!previous.size && nodes.size && !knownRoot) notes.push(`이진 트리 · ${nodes.size}개 노드`);
    const rootLabel = knownRoot ? primary ? label(primary) : start ? missing(start) : empty : undefined;
    if (rootLabel !== oldRoot && rootLabel !== undefined) {
      if (oldRoot !== undefined) {
        notes.unshift(`root 변경 · ${oldRoot} → ${rootLabel}`);
        mutated = true;
      } else notes.unshift('root → ' + rootLabel);
    }
    oldRoot = rootLabel;
    for (const n of previous.values()) {
      if (!nodes.has(n.address) && freed.has(n.address)) {
        notes.push(`노드 #${n.id} 해제`);
        mutated = true;
      }
    }
    for (const key of ids.keys()) if (!used.has(key) && /^(?:py|js)_/.test(key)) ids.delete(key);
    previous = new Map([...nodes.values()].map(n=>[n.id,n]));
    const fn = step.functionName;
    const search = fn === 'search';
    const visiting = fn === 'visit';
    const cursor = search ? locals.find(v=>v.name==='cur') ?? locals.find(v=>v.name==='root')
      : locals.find(v=>['n','node','cur','current','self'].includes(v.name) && v.value.kind==='pointer')
        ?? (visiting || Object.hasOwn(modes,fn) || fn==='insert' ? locals.find(v=>v.name==='root') : undefined);
    const active = nodes.get(addressOf(cursor) ?? '');
    if (step.event === 'call' && visiting) visitFrame = undefined;
    const traversal = step.frames.find(f=>Object.hasOwn(modes,f.functionName));
    if (traversal && step.event === 'call' && frame === traversal) routeFrame = undefined;
    function begin(title:string) {
      routes = [...routes.slice(-5), {title,ids:[],values:[]}];
    }
    function append(node: TreeRecord) {
      const last = routes.at(-1)!;
      last.ids.push(node.id);
      last.values.push(node.value);
      notes.unshift(`${last.title} · ${last.ids.length}번째 ${node.value} (#${node.id})`);
    }
    // 기존 코드의 직접 출력도 같은 호출에서 노드 필드를 실제로 출력한 경우에만 기록한다.
    const directPrint = () => {
      if (!active || !cursor || !traversal || traversal.functionName !== fn || !prev ||
        prev.frames.at(-1)?.id !== frame?.id || step.stdout.length <= prev.stdout.length) return false;
      const line = codeLines[(language!=='c' ? prev.line : step.line)-1]?.trim() ?? '';
      const match = language==='python'
        ? /^print\(\s*(\w+)\.(?:val|value|key|data)\s*(?:,\s*end\s*=\s*["']\s*["'])?\s*\)$/.exec(line)
        : language==='javascript'
        ? /^(?:console\.log\(\s*(\w+)\.(?:val|value|key|data)\s*\)|process\.stdout\.write\(\s*`\$\{\s*(\w+)\.(?:val|value|key|data)\s*\} ?`\s*\));?$/.exec(line)
        : /^printf\(\s*"[^"]*"\s*,\s*(\w+)->(?:val|value|key|data)\s*\);$/.exec(line);
      return (match?.[1] ?? match?.[2])===cursor.name && step.stdout.slice(prev.stdout.length).trim()===active.value;
    };
    if (active && frame && ((visiting && frame.id !== visitFrame) || directPrint())) {
      if (visiting) visitFrame = frame.id;
      const run = traversal?.id ?? 'visit';
      if (routeFrame !== run) {
        begin(traversal ? modes[traversal.functionName] + ' 순회' : '방문 순서');
        routeFrame = run;
      }
      append(active);
    }
    if (search && frame) {
      if (step.event === 'call') lastSearch = undefined;
      const target = locals.find(v=>v.name==='key')?.value.display;
      if (target !== undefined && cursor) {
        if (lastSearch !== frame.id) {
          begin(target + ' 탐색');
          lastSearch = frame.id;
          routeFrame = undefined;
        }
        const path = routes.at(-1)!;
        if (active && path.ids.at(-1) !== active.id) append(active);
        if (active?.value === target) path.result = '값 일치';
        else if (!addressOf(cursor)) path.result = empty + ' 도달';
      }
    }
    return {nodes:[...nodes.values()],root:primary?.id,rootLabel,notes,alerts,active:active?.id,mutated,
      routes:routes.map(r=>({...r,ids:[...r.ids],values:[...r.values]}))};
  };
}
