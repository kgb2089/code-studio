import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 시각은 0부터 100까지다. 검사점과 장애의 자리는 늘 같다. */
export interface Run { name: string; from: number; commit?: number }
export type Mode = 'now' | 'later';
export type Action = 'REDO' | 'UNDO' | '할 일 없음';
export const checkpoint = 45, crash = 92;
export function actionOf({ commit }: Run, mode: Mode): Action { return commit === undefined ? mode === 'now' ? 'UNDO' : '할 일 없음' : commit < checkpoint ? '할 일 없음' : 'REDO'; }
export const firstRuns: Run[] = [{ name: 'T1', from: 5, commit: 35 }, { name: 'T2', from: 20, commit: 70 }, { name: 'T3', from: 30 }, { name: 'T4', from: 55, commit: 82 }, { name: 'T5', from: 65 }];
export function randomRuns(random: Random): Run[] {
  const at = (low: number, high: number) => between(random, low, high);
  const kinds = shuffled([{ from: at(2, 12), commit: at(24, 40) }, { from: at(10, 38), commit: at(55, 86) }, { from: at(8, 38) }, { from: at(50, 60), commit: at(70, 86) }, { from: at(52, 76) }], random);
  return kinds.map((run, i) => ({ name: `T${i + 1}`, ...run }));
}
export function recoverSteps(runs: readonly Run[], mode: Mode): WalkStep[] {
  return runs.map((run): WalkStep => {
    const action = actionOf(run, mode), { commit, name } = run;
    return { now: `${name} · ${commit === undefined ? '확정하지 못함' : commit < checkpoint ? '검사점 앞에서 확정' : '검사점 뒤에 확정'}`, ask: `${name}에 할 일은?`, ...listed(action, [['REDO', '새 값으로 다시'], ['UNDO', '옛 값으로 되돌림'], ['할 일 없음', '그대로 둠']]),
      told: action === 'REDO' ? '확정했지만 디스크에 없을 수 있어 새 값으로 다시 씁니다.' : action === 'UNDO' ? '확정하지 못한 값이 디스크에 있을 수 있어 옛 값으로 되돌립니다.' : commit === undefined ? '디스크를 고친 적이 없으므로 로그만 버립니다.' : '검사점에서 이미 디스크에 적었습니다.',
      why: () => commit === undefined ? mode === 'now' ? '확정하지 못했습니다. 고친 값이 디스크에 적혔을 수도 있습니다.' : '지연 갱신은 확정할 때까지 디스크를 건드리지 않습니다.' : commit < checkpoint ? '검사점은 그때까지의 것을 모두 디스크에 적었다는 표시입니다.' : '확정한 것은 남아야 합니다. 검사점 뒤의 것은 디스크에 없을 수 있습니다.' };
  });
}
