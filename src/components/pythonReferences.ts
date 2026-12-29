import { containerWords, dictId, isDictType, isListType, listId } from '../engines/pythonValues';
import type { Language } from '../types/ide';
import type { TraceStep, TraceValue, TraceVariable } from '../types/trace';

interface ReferenceGroup {
  id: string;
  name: string;
  number: number;
  subject: string;
  value: TraceValue;
  before?: TraceValue;
}

// 번호는 한 실행에서만 유효하다. 기록에서 사라졌다가 다시 나타난 ID는 새로 매긴다.
export function createReferenceTracker(kind: 'list' | 'dict', language: Language = 'python') {
  const isList = kind === 'list';
  const getId = isList ? listId : dictId;
  const title = containerWords(language)[kind], isType = isList ? isListType : isDictType;
  const binding = isList ? 'listBinding' : 'dictBinding';
  let serial = 0;
  let previousNumbers = new Map<string, number>();
  let previous = new Map<string, TraceValue>();
  let lastFrame: string | undefined;
  let lastNames = new Set<string>();
  return (step: TraceStep, visible: TraceVariable[]) => {
    const numbers = new Map<string, number>();
    for (const block of step.heap) {
      if (isType(block.typeName) && block.kind === (isList ? 'array' : 'object')) {
        numbers.set(block.address, previousNumbers.get(block.address) ?? ++serial);
      }
    }
    const notes: string[] = [];
    const release = (name: string) => notes.push(name + '의 ' + title + ' 참조 종료');
    const frame = step.frames.at(-1);
    if (frame && !frame.isNew && lastFrame === frame.id && lastNames.size) {
      const active = new Set(visible.map(v => v.name));
      for (const name of lastNames) if (!active.has(name)) release(name);
    }
    lastFrame = frame?.id;
    lastNames = new Set<string>();
    const aliases = new Map<string, TraceVariable[]>();
    for (const v of visible) {
      if (v[binding] === 'released') release(v.name);
      const id = getId(v.value);
      if (!id) continue;
      lastNames.add(v.name);
      const group = aliases.get(id);
      if (group) group.push(v);
      else aliases.set(id, [v]);
    }
    const groups: ReferenceGroup[] = [];
    for (const [id, group] of aliases) {
      const name = group.map(v => v.name).join(' / ');
      const number = numbers.get(id) ?? previousNumbers.get(id) ?? ++serial;
      numbers.set(id, number);
      const label = title + ' #' + number;
      if (group.some(v => v[binding]) && step.event !== 'call') {
        const action = group.length > 1 ? ' 공유' : group[0][binding] === 'rebound' ? ' 참조 변경' : ' 연결';
        notes.push(name + ' → ' + label + action);
      }
      const subject = group.length > 1 ? '공유 ' + label : name;
      groups.push({ id, name, number, subject, value: group[0].value, before: previous.get(id) });
    }
    // 가려진 호출자의 기록도 갱신해서 함수 복귀 후 같은 변경을 다시 집계하지 않는다.
    previous = new Map<string, TraceValue>();
    function remember(v: TraceVariable) {
      const id = getId(v.value);
      if (id) previous.set(id, v.value);
    }
    step.globals.forEach(remember);
    step.frames.forEach(f => f.locals.forEach(remember));
    previousNumbers = numbers;
    return { numbers, notes, groups };
  };
}
