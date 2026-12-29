import type { Language } from '../types/ide';
import type { TraceStep, TraceValue, TraceVariable } from '../types/trace';
import { containerWords, dictId, listId, sameItem } from './pythonValues';

/**
 * 이전 단계와 비교해 변경된 변수에 changed / previousDisplay를 표시합니다.
 */
export function annotateStepDiffs(steps: TraceStep[], language: Language = 'python'): TraceStep[] {
  const { list, dict } = containerWords(language);
  let prevMap = new Map<string, TraceValue>();
  return steps.map((step) => {
    const nextMap = new Map<string, TraceValue>();
    function annotate(v: TraceVariable, key: string, fresh = false): TraceVariable {
      const prev = fresh ? undefined : prevMap.get(key);
      function binding(getId: typeof listId): TraceVariable['listBinding'] {
        const from = getId(prev), to = getId(v.value);
        if (from === to) return;
        if (!to) return 'released';
        return prev ? 'rebound' : 'new';
      }
      const listBinding = binding(listId);
      const dictBinding = binding(dictId);
      const compareContents = listId(v.value) || dictId(v.value) || v.value.kind === 'pointer' || v.value.type === 'deque' || v.value.type === 'ndarray';
      const changed = !!prev && (!!listBinding || !!dictBinding ||
        (compareContents ? !sameItem(prev, v.value) : prev.display !== v.value.display));
      nextMap.set(key, v.value);
      return { ...v, changed, previousDisplay: changed ? prev?.display : undefined, listBinding, dictBinding };
    }
    const frames = step.frames.map(frame => ({
      ...frame,
      locals: frame.locals.map(v => annotate(v, 'f:' + frame.id + ':' + v.name, frame.isNew)),
    }));
    const globals = step.globals.map(v => annotate(v, 'g:' + v.name));
    prevMap = nextMap;
    const changedList: string[] = [];
    const topFrame = frames[frames.length - 1];
    if (topFrame) {
      for (const lv of topFrame.locals) {
        if (lv.changed) {
          if (lv.listBinding === 'rebound' || lv.dictBinding === 'rebound') changedList.push(lv.name + ' 참조 변경');
          else if (lv.listBinding === 'released') changedList.push(lv.name + `의 ${list} 참조 종료`);
          else if (lv.dictBinding === 'released') changedList.push(lv.name + `의 ${dict} 참조 종료`);
          else if (lv.value.kind === 'pointer' && lv.previousDisplay === lv.value.display) changedList.push(lv.name + ' 참조 변경');
          else if (dictId(lv.value)) changedList.push(lv.name + ` ${dict} 내용 변경`);
          else if (listId(lv.value)) changedList.push(lv.name + ` ${list} 내용 변경`);
          else changedList.push(`${lv.name}: ${lv.previousDisplay} → ${lv.value.display}`);
        }
      }
    }
    const description =
      step.event === 'line' && changedList.length > 0
        ? `줄 ${step.line} 실행 전 — 변경: ${changedList.slice(0, 3).join(', ')}`
        : step.description;

    return { ...step, frames, globals, description };
  });
}
