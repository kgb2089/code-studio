import { containerWords, isSetType } from '../engines/pythonValues';
import type { Language } from '../types/ide';
import { outerVariables } from './variableWatch';
import type { HeapBlock, MemoryEvent, TraceStep, TraceValue, TraceVariable } from '../types/trace';

export interface MemoryRef {
  name: string;
  scope: string;
  storage?: string;
  target?: string;
  offset?: number;
  ambiguous?: boolean;
}

export interface MemoryRow {
  key: string;
  title: string;
  address?: string;
  refs: MemoryRef[];
  values: string[];
  state: 'object' | 'live' | 'freed' | 'variable' | 'null' | 'unknown';
  detail?: string;
  changed?: boolean;
}

export interface MemorySnapshot {
  rows: MemoryRow[];
  notes: string[];
  omitted: number;
  limited: boolean;
  objects: number;
  beforeLine?: number;
  liveBytes: number;
  freed: number;
}

interface Binding {
  id: string;
  ref: MemoryRef;
  variable: TraceVariable;
}

// 전역 사본은 한 번만 표시한다. 같은 이름의 호출자 변수는 별도의 연결이다.
function bindings(step: TraceStep, python: boolean) {
  const result: Binding[] = [];
  function add(v: TraceVariable, scope: string, id: string) {
    const target = v.value.targetAddress ?? undefined;
    if (python && !target) return;
    const ref = { name:v.name, scope, target, storage: python ? undefined : v.value.address };
    result.push({id:id + ':' + v.name + ':' + (v.firstSeenStep ?? ''), ref, variable:v});
  }
  for (const v of outerVariables(step)) add(v, '전역', 'global');
  let depth = 0;
  for (const frame of step.frames) {
    if (frame.functionName === '<전역>') continue;
    if (python || depth || frame.functionName !== 'main') depth++;
    const waiting = !python && frame !== step.frames.at(-1);
    for (const v of frame.locals) {
      if (!python && step.globals.some(g => g.name === v.name && g.value.address === v.value.address &&
        g.firstSeenStep === v.firstSeenStep)) continue;
      add(v, frame.functionName + (depth ? ' · 깊이 ' + depth : '') + (waiting ? ' · 대기 전 기록' : ''), frame.id);
    }
  }
  return result;
}

function describe(e: MemoryEvent) {
  const prefix = e.line + '행 · ';
  if (e.op === 'free') return prefix + `free · 할당 #${e.id} 해제`;
  if (e.op === 'retained') return prefix + `realloc 실패 · 할당 #${e.id} 유지`;
  if (e.op === 'unknown') return prefix + `realloc 크기 0 · 할당 #${e.id} 수명 미확정`;
  const from = e.previous ? `#${e.previous} → ` : '';
  return prefix + `${e.op} · 할당 ${from}#${e.id} (${e.size} B)`;
}

// 자식의 내용을 재귀적으로 펴지 않는다. 순환 참조와 얕은 복사에서 같은 대상 번호를 사용한다.
function objectValues(block: HeapBlock, titles: Map<string,string>) {
  const show = (value: TraceValue) => value.targetAddress
    ? '→ ' + (titles.get(value.targetAddress) ?? '기록 범위 밖') : value.display;
  if (block.items) return block.items.map((v,i) => (isSetType(block.typeName) ? '' : '[' + i + '] ') + show(v));
  const fields = block.fields ?? {};
  const keys = block.dictKeys ?? Object.keys(fields).map(field => ({field,label:field}));
  return keys.map(k => {
    const value = fields[k.field];
    return k.label + (value.targetAddress ? ' ' : ' = ') + show(value);
  });
}

function inBlock(address: string, block: HeapBlock) {
  const offset = Number(address) - Number(block.address);
  return offset === 0 || (offset > 0 && offset < (block.sizeBytes ?? 0));
}

function localTarget(binding: Binding, address: string, type: string) {
  const {value:v, name} = binding.variable;
  const element = v.type.split('[')[0].replace(/^(unsigned|signed) /, '');
  if (type !== element + '*') return;
  if (v.kind !== 'array') {
    if (v.address === address) return {name, value:v};
    return;
  }
  for (const [i, item] of (v.items ?? []).entries()) {
    if (item.items) {
      const j = item.items.findIndex(cell => cell.address === address);
      if (j !== -1) return {name:name + '[' + i + '][' + j + ']',value:item.items[j]};
    } else if (item.address === address) return {name:name + '[' + i + ']',value:item};
  }
}

interface Connection {
  ref: MemoryRef;
  key: string;
  title: string;
}

export function createMemoryTracker(language: Language) {
  const python = language !== 'c', words = containerWords(language);
  let serial = 0;
  let priorRows = new Map<string,MemoryRow>();
  let priorTitles = new Map<string,string>();
  let previous = new Map<string,Connection>();
  const origins = new Map<number,MemoryEvent>();
  const endings = new Map<number,MemoryEvent>();
  return (step: TraceStep, lists = new Map<string,number>(), dicts = new Map<string,number>()): MemorySnapshot | undefined => {
    const vars = bindings(step, python);
    const rows = new Map<string,MemoryRow>();
    const titles = new Map<string,string>();
    const next = new Map<string,Connection>();
    const notes: string[] = [];
    let liveBytes = 0, freed = 0;
    const heap = step.heap;
    for (const event of step.memoryEvents ?? []) {
      notes.push(describe(event));
      if (event.op === 'free' || event.op === 'unknown') endings.set(event.id,event);
      else if (event.op !== 'retained') {
        if (event.previous) endings.set(event.previous,event);
        origins.set(event.id,event);
      }
    }

    if (python) {
      for (const b of heap) {
        const id = b.address;
        const name = lists.has(id) ? words.list + ' #' + lists.get(id) : dicts.has(id) ? words.dict + ' #' + dicts.get(id) :
          (priorRows.get(id)?.detail === b.label || priorTitles.get(id)?.startsWith((b.typeName ?? '객체') + ' #')
            ? priorTitles.get(id) : undefined) ?? (b.typeName ?? '객체') + ' #' + (++serial);
        titles.set(id,name);
      }
      for (const b of heap) {
        rows.set(b.address,{key:b.address, title:titles.get(b.address)!, address:b.address, refs:[],
          values:objectValues(b,titles), state:'object', detail:b.label});
      }
      for (const [id,title] of priorTitles) {
        if (!titles.has(id)) notes.push(title + ' 관찰 종료');
      }
    } else {
      for (const [index,b] of heap.entries()) {
        const key = b.allocationId ? 'alloc:' + b.allocationId : 'old:' + index + ':' + b.address;
        const start = b.allocationId && origins.get(b.allocationId);
        const end = b.allocationId && endings.get(b.allocationId);
        const state = b.freed ? 'freed' : b.uncertain ? 'unknown' : 'live';
        if (b.freed) freed++;
        if (state === 'live') liveBytes += b.sizeBytes ?? 0;
        const info = [`${b.sizeBytes ?? '?'} B`];
        if (start) info.push(start.op + ' ' + start.line + '행');
        if (end) info.push((b.freed ? 'free ' : '수명 미확정 ') + end.line + '행');
        rows.set(key, {key,title:b.allocationId ? '할당 #' + b.allocationId : b.label,
          address:b.address, refs:[], values:state === 'live' && b.valueDisplay ? ['값 ' + b.valueDisplay] : [],
          state, detail:info.join(' · ')});
      }
    }
    for (const {ref,id,variable} of vars) {
      const address = ref.target;
      const prior = previous.get(id);
      let row: MemoryRow | undefined;
      if (python) {
        if (address) row = rows.get(address);
      } else if (variable.value.kind === 'pointer') {
        if (!address) {
          row = rows.get('null') ?? {key:'null',title:'NULL',state:'null',refs:[],values:[]};
        } else {
          // 주소가 같은 새 할당과 옛 별칭을 혼동하지 않도록 이전 연결도 확인한다.
          const block = heap.find(b=>!b.freed && !b.uncertain && inBlock(address,b)) ??
            heap.slice().reverse().find(b=>inBlock(address,b));
          if (block) {
            const key = block.allocationId ? 'alloc:' + block.allocationId : 'old:' + heap.indexOf(block) + ':' + block.address;
            row = rows.get(key)!;
            ref.offset = Number(address) - Number(block.address);
            if (prior && prior.ref.target === address && (prior.key !== key || prior.ref.ambiguous))
              ref.ambiguous = true;
            if (row.state === 'live' && !ref.ambiguous && !ref.offset && variable.value.type === 'int*' && block.items)
              row.values = block.items.map((v,i)=>`[${i}] ${v.display}`);
          } else {
            for (const owner of vars) {
              const target = localTarget(owner,address,variable.value.type);
              if (!target) continue;
              const key = 'var:' + owner.id + ':' + address;
              row = rows.get(key) ?? {key, address, state:'variable', title:target.name, refs:[],
                detail:owner.ref.scope, values:[target.value.type + ' · ' + target.value.display]};
              break;
            }
            if (!row && prior?.ref.target === address && (prior.key.startsWith('alloc:') || prior.key.startsWith('ended:'))) {
              const oldId = Number(prior.key.split(':')[1]);
              const end = endings.get(oldId);
              if (end?.op === 'realloc') {
                const key = 'ended:' + oldId + ':' + address;
                row = rows.get(key) ?? {key, address, state:'freed', title:'이전 할당 #' + oldId,
                  detail:end.line + '행 재할당으로 수명 종료', refs:[], values:[]};
              }
            }
            if (!row) {
              const key = 'outside:' + address;
              row = rows.get(key) ?? {key,address,state:'unknown',title:'대상 미확인',refs:[],values:[]};
            }
          }
        }
      }
      if (!row) continue;
      rows.set(row.key,row);
      row.refs.push(ref);
      next.set(id,{ref,key:row.key,title:row.title});
      if (!prior || prior.key !== row.key || prior.ref.target !== ref.target) {
        row.changed = true;
        const to = row.state === 'freed' ? '해제된 주소' : row.title;
        notes.push(ref.name + (prior ? ' · ' + prior.title : '') + ' → ' + to +
          (ref.offset ? ' +' + ref.offset + ' B' : '') + (ref.ambiguous ? ' (주소 재사용)' : ''));
      }
    }
    for (const [id,old] of previous) {
      if (next.has(id)) continue;
      notes.push(`${old.ref.scope} · ${old.ref.name} 연결 표시 종료`);
      const row = rows.get(old.key);
      if (row) row.changed = true;
    }
    for (const row of rows.values()) {
      const old = priorRows.get(row.key);
      if (!old || row.state !== old.state) {
        row.changed = true;
        if (python && row.refs.length === 0) notes.push(row.title + ' 관찰 시작');
      }
      else if (old.values.length !== row.values.length || old.values.some((v,i)=>v !== row.values[i])) {
        row.changed = true;
        if (python || (old.values.length && row.values.length)) {
          const first = old.values.findIndex((v,i)=>v !== row.values[i]);
          const before = old.values[first], after = row.values[first];
          const example = before && after ? ' · ' + before + ' → ' + after : '';
          notes.push(row.title + ' 내용 변화' + example);
        }
      }
    }
    previous = next;
    priorRows = rows;
    priorTitles = titles;
    if (!rows.size && !notes.length && !step.memoryLimited) return;
    const ordered = [...rows.values()];
    if (ordered.length > 24) ordered.sort((a,b)=>Number(!!b.changed)-Number(!!a.changed) ||
      Number(a.state === 'freed')-Number(b.state === 'freed') || b.refs.length-a.refs.length);
    return {rows:ordered.slice(0,24), notes, liveBytes, freed, objects:heap.length,
      beforeLine:python && step.event === 'line' ? step.line : undefined,
      omitted:Math.max(0,rows.size-24), limited:!!step.memoryLimited};
  };
}
