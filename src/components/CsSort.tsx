import { useMemo, type ReactNode } from 'react';
import { firstCases, pickCases, sortSteps, type Sorting } from '../learning/cs/sorting';
import { CsModes, CsWalk, useFresh } from './CsWalk';

/** 상황을 네 가지쯤 되는 이름으로 나누는 실습 */
export function SortSim({ sorting, rule, end, picture }: { sorting: Sorting; rule: string; end: { title: string; text: string }; picture?: (kind?: number) => ReactNode }) {
  const { value: list, turn, fresh } = useFresh(useMemo(() => firstCases(sorting), [sorting]), () => pickCases(sorting, Math.random)), steps = useMemo(() => sortSteps(sorting, list), [sorting, list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={rule} end={end} draw={at => <>{picture?.(at ? list[at - 1].kind : undefined)}<table className="cs-grid"><caption>지금까지 나눈 것</caption><thead><tr><th scope="col">이름</th><th scope="col">상황</th></tr></thead>
    <tbody>{sorting.names.map((name, kind) => { const found = list.slice(0, at).filter(each => each.kind === kind); return <tr key={name} data-lit={at > 0 && list[at - 1].kind === kind || undefined}><td>{name}</td><td>{found.map(each => each.text).join(' / ') || <span className="cs-soft">{sorting.notes[kind]}</span>}</td></tr>; })}</tbody></table></>} />;
}
/** 방법의 목록을 한 번만 만들어, 창이 다시 그려져도 하던 자리를 잃지 않는다. */
export const modes = (all: Parameters<typeof CsModes<string>>[0]['all']) => () => <CsModes all={all} />;
