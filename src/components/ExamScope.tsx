import { GraduationCap } from 'lucide-react';
import { askedFrom, askedTo, kindNames, kindOf, recentFrom, scopeOf, shapeNames, shapesOf, weightNames, weightOf, yearsOf, type Scope } from '../learning/examScope';
import './examScope.css';

const stars = (scope: Scope) => '★'.repeat(weightOf(scope));
/** 목록의 이름 옆에 붙는 작은 표시 */
export function ScopeTag({ topicId }: { topicId: string }) {
  const scope = scopeOf(topicId);
  if (!scope) return null;
  const kind = kindOf(scope);
  return <span className="scope-tag" data-kind={kind} aria-label={kind === 'asked' ? `임용 기출 ${scope.asked.length}문항, 중요도 ${weightNames[weightOf(scope)]}` : `임용 ${kindNames[kind]}`}>{kindNames[kind]}{kind === 'asked' && ` ${scope.asked.length} ${stars(scope)}`}</span>;
}

/** 주제의 맨 위에서 임용 시험의 어디에 필요한지 알린다. */
export function ScopeNote({ topicId }: { topicId: string }) {
  const scope = scopeOf(topicId);
  if (!scope) return null;
  const kind = kindOf(scope);
  return <section className="scope-note" data-kind={kind} aria-label="임용 시험과의 관계">
    <p className="scope-line"><GraduationCap size={17} aria-hidden /><b>임용 {kindNames[kind]}</b>{kind === 'asked' ? <span>{yearsOf(scope).join(', ')}</span> : kind === 'base' ? <span>직접 묻기보다 다른 문항을 읽는 데 씁니다.</span> : kind === 'listed' ? <span>{askedFrom}~{askedTo}학년도에는 나오지 않았습니다.</span> : <span>평가 요소와 기출에 없습니다. 시간이 남을 때 보세요.</span>}</p>
    {kind === 'asked' && <p>중요도 · <b className="scope-stars" data-weight={weightOf(scope)}><span aria-hidden>{stars(scope).padEnd(3, '☆')}</span> {weightNames[weightOf(scope)]}</b> · {topicId.startsWith('PY-') ? `Python이 나온 ${askedTo - 2024}년` : `${askedTo - askedFrom + 1}년`} 가운데 {yearsOf(scope).length}번, 최근 3년에 {yearsOf(scope).filter(year => year >= recentFrom).length}번</p>}
    {scope.element && <p>평가 요소 · {scope.element}</p>}
    {kind === 'asked' && <details><summary>나온 모양 · {shapesOf(scope).map(shape => shapeNames[shape]).join(', ')}</summary>
      <ul>{scope.asked.map(({ year, what, shapes }) => <li key={`${year}${what}`}><b>{year}</b><span>{what}<small>{shapes.map(shape => shapeNames[shape]).join(', ')}</small></span></li>)}</ul>
      <p>중요도는 나온 학년도의 수에 최근 3년을 한 번 더 세어 이 앱이 매긴 어림입니다. 나온 적 없는 주제가 새로 나오기도 합니다.</p></details>}
    {scope.note && <p>{scope.note}</p>}
  </section>;
}
