import { GraduationCap } from 'lucide-react';
import { askedFrom, askedTo, kindNames, kindOf, scopeOf, shapeNames, shapesOf, yearsOf } from '../learning/examScope';
import './examScope.css';

/** 목록의 이름 옆에 붙는 작은 표시 */
export function ScopeTag({ topicId }: { topicId: string }) {
  const scope = scopeOf(topicId);
  if (!scope) return null;
  const kind = kindOf(scope);
  return <span className="scope-tag" data-kind={kind} aria-label={kind === 'asked' ? `임용 기출 ${scope.asked.length}문항` : `임용 ${kindNames[kind]}`}>{kindNames[kind]}{kind === 'asked' && ` ${scope.asked.length}`}</span>;
}

/** 주제의 맨 위에서 임용 시험의 어디에 필요한지 알린다. */
export function ScopeNote({ topicId }: { topicId: string }) {
  const scope = scopeOf(topicId);
  if (!scope) return null;
  const kind = kindOf(scope);
  return <section className="scope-note" data-kind={kind} aria-label="임용 시험과의 관계">
    <p className="scope-line"><GraduationCap size={17} aria-hidden /><b>임용 {kindNames[kind]}</b>{kind === 'asked' ? <span>{yearsOf(scope).join(', ')}</span> : kind === 'listed' ? <span>{askedFrom}~{askedTo}학년도에는 나오지 않았습니다.</span> : <span>평가 요소와 기출에 없습니다. 시간이 남을 때 보세요.</span>}</p>
    {scope.element && <p>평가 요소 · {scope.element}</p>}
    {kind === 'asked' && <details><summary>나온 모양 · {shapesOf(scope).map(shape => shapeNames[shape]).join(', ')}</summary>
      <ul>{scope.asked.map(({ year, what, shapes }) => <li key={`${year}${what}`}><b>{year}</b><span>{what}<small>{shapes.map(shape => shapeNames[shape]).join(', ')}</small></span></li>)}</ul></details>}
    {scope.note && <p>{scope.note}</p>}
  </section>;
}
