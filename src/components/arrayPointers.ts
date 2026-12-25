import type { TraceValue, TraceVariable } from '../types/trace';

interface PointerTarget {
  label: string;
  names: string[];
}

export type PointerTargets = Map<TraceValue, PointerTarget>;

/** 화면에 보이는 배열 원소와 같은 단계의 포인터 주소만 대조한다. 메모리를 추가로 읽지 않는다. */
export function matchArrayPointers(
  pointers: TraceVariable[],
  arrays: { variable: TraceVariable; indices?: number[] }[],
  matrices: TraceVariable[]
) {
  const targets: PointerTargets = new Map();
  const labels = new Map<TraceVariable, string>();
  const byAddress = new Map<string, TraceVariable[]>();
  for (const pointer of pointers) {
    const { type, targetAddress } = pointer.value;
    // 행 포인터, 이중 포인터 등은 첫 원소와 주소가 같아도 원소 포인터가 아니다.
    if (!targetAddress || !/^(int|double|float|char)\*$/.test(type)) continue;
    const group = byAddress.get(targetAddress) ?? [];
    group.push(pointer);
    byAddress.set(targetAddress, group);
  }
  if (!byAddress.size) return { targets, labels };

  function match(cell: TraceValue, array: TraceVariable, suffix: string) {
    if (!cell.address) return;
    const candidates = byAddress.get(cell.address);
    if (!candidates) return;
    const element = array.value.type.split('[')[0].replace(/^(unsigned|signed) /, '');
    const refs = candidates.filter(p => p.value.type === element + '*');
    if (!refs.length) return;
    const label = array.name + suffix;
    targets.set(cell, { label, names: refs.map(p => p.name) });
    for (const pointer of refs) labels.set(pointer, label);
  }

  for (const { variable, indices } of arrays) {
    variable.value.items?.forEach((cell, i) => match(cell, variable, `[${indices?.[i] ?? i}]`));
  }
  for (const matrix of matrices) {
    if (!matrix.value.matrix) continue;
    matrix.value.items?.forEach((row, r) =>
      row.items?.forEach((cell, c) => match(cell, matrix, `[${r}][${c}]`)));
  }
  return { targets, labels };
}
