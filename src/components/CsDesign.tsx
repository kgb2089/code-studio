import { useMemo } from 'react';
import { bondSteps, convert, firstBonds, firstChanges, firstModel, layerNotes, layerSteps, modelSteps, randomBonds, randomChanges, randomModel, type Model, type Sheet } from '../learning/cs/data/engine/design';
import { after, aimed, answer, askSteps, canEdit, firstAsk, firstRight, firstScores, firstViews, given, groups, nullAnswers, nullAsks, nullSteps, people, randomAsk, randomRight, randomScores, randomViews, rightSteps, sqlOf, viewSteps, type Grant } from '../learning/cs/data/engine/query';
import { CsModes, CsWalk, useFresh } from './CsWalk';

/** ER 그림의 네모와 마름모. 두 겹이면 약한 개체와 그 관계이다. */
const Box = ({ x, y, name, weak }: { x: number; y: number; name: string; weak?: boolean }) => <g><rect x={x - 38} y={y - 17} width="76" height="34" />{weak && <rect x={x - 34} y={y - 13} width="68" height="26" />}<text x={x} y={y + 5} textAnchor="middle">{name}</text></g>;
const Tie = ({ x, y, name, weak }: { x: number; y: number; name: string; weak?: boolean }) => <g>{[0, weak ? 5 : 0].slice(0, weak ? 2 : 1).map(cut => <path key={cut} d={`M${x - 44 + cut * 1.9} ${y}L${x} ${y - 22 + cut}L${x + 44 - cut * 1.9} ${y}L${x} ${y + 22 - cut}Z`} />)}<text x={x} y={y + 4} textAnchor="middle" className="cs-small">{name}</text></g>;
const Line = ({ from, to }: { from: readonly [number, number]; to: readonly [number, number] }) => <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />;

function BondSim() {
  const { value: list, turn, fresh } = useFresh(firstBonds, () => randomBonds(Math.random)), steps = useMemo(() => bondSteps(list), [list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="요구 사항을 두 문장으로 적었습니다. 왼쪽 하나에 오른쪽이 몇인지, 오른쪽 하나에 왼쪽이 몇인지 저마다 따져 보세요."
    end={{ title: '네 관계를 모두 정했습니다', text: '1:N은 N 쪽에 외래키를 넣고, N:M은 새 표를 만듭니다. 관계가 표가 되는 것은 N:M뿐입니다.' }}
    draw={at => { const bond = list[Math.min(Math.floor(at / 2), list.length - 1)], known = at >= steps.length || at % 2 === 1, [a, b] = bond.ratio.split(':'); return <><ul className="cs-list">{bond.lines.map(line => <li key={line}>{line}</li>)}</ul>
      <svg className="cs-net cs-er" viewBox="0 0 340 60" role="img" aria-label={`${bond.left}, ${bond.name}, ${bond.right}${known ? `. ${bond.ratio}` : ''}`}><Line from={[46, 30]} to={[294, 30]} /><Box x={46} y={30} name={bond.left} /><Tie x={170} y={30} name={bond.name} /><Box x={294} y={30} name={bond.right} /><text x="104" y="23" textAnchor="middle" className="cs-ratio">{known ? a : '?'}</text><text x="236" y="23" textAnchor="middle" className="cs-ratio">{known ? b : '?'}</text></svg>
      {at > 1 && <ul className="cs-log" aria-label="정한 관계">{list.slice(0, Math.floor(at / 2)).map((each, i) => <li key={each.name}>{each.left} : {each.right} = {each.ratio} · {steps[i * 2 + 1].options[steps[i * 2 + 1].right].label}</li>)}</ul>}</>; }} />;
}

const Relation = ({ sheet }: { sheet: Sheet }) => <p className="cs-relation"><b>{sheet.name}</b>({sheet.columns.map((column, i) => <span key={column}>{i ? ', ' : ''}{sheet.key.includes(column) ? <u>{column}</u> : column}{sheet.outer.includes(column) && '*'}</span>)})</p>;
function ErPicture({ model }: { model: Model }) {
  const { one, many, other, belongs, joins, weak, owner } = model, top = owner === 'many', y = top ? 96 : 162;
  return <svg className="cs-net cs-er" viewBox="0 0 340 192" role="img" aria-label={`${one.name} 1:N ${many.name}, ${many.name} N:M ${other.name}, 약한 개체 ${weak.name}의 주인은 ${model[owner].name}`}>
    <Line from={[46, 30]} to={[294, 30]} /><Line from={[294, 30]} to={[294, 162]} /><Line from={[46, y]} to={[170, y]} />{top ? <Line from={[262, 44]} to={[170, y]} /> : <Line from={[170, y]} to={[294, y]} />}
    <Box x={46} y={30} name={one.name} /><Tie x={170} y={30} name={belongs} /><Box x={294} y={30} name={many.name} /><Tie x={294} y={96} name={joins.name} /><Box x={294} y={162} name={other.name} /><Tie x={170} y={y} name={weak.rel} weak /><Box x={46} y={y} name={weak.name} weak />
    {([['1', 104, 23], ['N', 236, 23], ['N', 306, 64], ['M', 308, 134], ['N', 104, y - 7], ['1', top ? 212 : 236, top ? 64 : y - 7]] as const).map(([text, x, at], i) => <text key={i} x={x} y={at} textAnchor="middle" className="cs-ratio">{text}</text>)}</svg>;
}
function ModelSim() {
  const { value: model, turn, fresh } = useFresh(firstModel, () => randomModel(Math.random)), steps = useMemo(() => modelSteps(model), [model]), sheets = useMemo(() => convert(model), [model]), { one, many, other, joins, weak, multi } = model;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="ER 그림을 가장 적은 수의 표로 바꿉니다. 네모는 개체, 마름모는 관계이고 두 겹이면 약한 개체와 그 관계입니다."
    end={{ title: `표 ${sheets.length}개로 바꾸었습니다`, text: '밑줄은 기본키, 별표는 외래키입니다. 관계의 선은 외래키가 되어 표 사이를 잇습니다.' }}
    draw={at => { const tables = [...(at > 0 ? [sheets[0], sheets[1], sheets[2]] : []), ...(at > 1 ? [at > 2 ? sheets[3] : { ...sheets[3], columns: sheets[3].key }] : []), ...(at > 3 ? [sheets[4]] : []), ...(at > 4 && multi ? [sheets[5]] : [])]; return <><ErPicture model={model} />
      {at < 4 && <table className="cs-grid"><thead><tr><th scope="col">이름</th><th scope="col">속성</th></tr></thead><tbody>{at < 1 && [one, many, other].map(thing => <tr key={thing.name}><td>{thing.name}</td><td><u>{thing.key}</u>, {thing.rest.join(', ')}{thing === many && multi ? `, ${multi}(여럿)` : ''}</td></tr>)}<tr><td>{weak.name}</td><td>{weak.part}(부분키), {weak.rest.join(', ')}</td></tr>{at < 3 && <tr><td>{joins.name}</td><td>{joins.extra}</td></tr>}</tbody></table>}
      {tables.length > 0 && <div className="cs-relations">{tables.map(sheet => <Relation key={sheet.name} sheet={sheet} />)}</div>}</>; }} />;
}
function LayerSim() {
  const { value: list, turn, fresh } = useFresh(firstChanges, () => randomChanges(Math.random)), steps = useMemo(() => layerSteps(list), [list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="데이터베이스는 세 단계로 나누어 적습니다. 한 단계가 바뀌어도 사이를 잇는 사상만 고치면 위 단계는 그대로입니다."
    end={{ title: '네 가지 변화를 가려냈습니다', text: '저장 방법이 바뀌어도 표를 고치지 않으면 물리적 독립성, 표가 바뀌어도 프로그램을 고치지 않으면 논리적 독립성입니다.' }}
    draw={at => { const step = steps[at], second = step?.ask.startsWith('그래도'), found = second ? list.find(change => change.does === step.now)!.layer : undefined; return <><ol className="cs-layers">{layerNotes.map(([name, note], i) => <li key={name}><div data-main={name === found || undefined}><b>{name} 스키마</b><small>{note}</small></div>{i < 2 && <span>{i ? '개념/내부 사상' : '외부/개념 사상'}</span>}</li>)}</ol>
      {at > 0 && <ul className="cs-log" aria-label="가려낸 변화">{list.filter(change => { const last = steps.map(each => each.now).lastIndexOf(change.does); return last < at; }).map(change => <li key={change.does}>{change.does} · {change.layer}</li>)}</ul>}</>; }} />;
}
export const DesignSim = () => <CsModes all={[['bond', '대응수 정하기', BondSim], ['model', '표로 바꾸기', ModelSim], ['layer', '데이터 독립성', LayerSim]]} />;

function AskSim() {
  const { value: ask, turn, fresh } = useFresh(firstAsk, () => randomAsk(Math.random)), steps = useMemo(() => askSteps(ask), [ask]), made = useMemo(() => groups(ask), [ask]), left = useMemo(() => answer(ask), [ask]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="SELECT 문은 적힌 차례대로 실행되지 않습니다. 절마다 무엇이 남는지 따라가 보세요."
    end={{ title: `결과는 ${left.length}줄입니다`, text: 'FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY의 차례입니다. WHERE는 줄을, HAVING은 묶음을 고릅니다.' }}
    draw={at => { const shown = at > 5 ? left : made; return <><pre className="sql-code"><code>{sqlOf(ask)}</code></pre><div className="cs-maps"><table className="cs-grid"><caption>판매</caption><thead><tr><th scope="col">번호</th><th scope="col">지점</th><th scope="col">수량</th></tr></thead><tbody>{ask.rows.map(row => <tr key={row.no} data-gone={at > 1 && row.count < ask.least || undefined}><td>{row.no}</td><td>{row.shop}</td><td>{at > 1 && row.count < ask.least ? <s>{row.count}</s> : row.count}</td></tr>)}</tbody></table>
      {at > 2 && <table className="cs-grid"><caption>{at > 5 ? '결과' : '묶음'}</caption><thead><tr><th scope="col">지점</th><th scope="col">합</th></tr></thead><tbody>{shown.map(group => { const gone = at === 5 && group.sum < ask.over; return <tr key={group.shop} data-gone={gone || undefined}><td>{gone ? <s>{group.shop}</s> : group.shop}</td><td>{at > 4 || at > 3 && group === made.find(each => each.shop === left[0].shop) ? group.sum : '?'}</td></tr>; })}</tbody></table>}</div></>; }} />;
}
function NullSim() {
  const { value: scores, turn, fresh } = useFresh(firstScores, () => randomScores(Math.random)), steps = useMemo(() => nullSteps(scores), [scores]), found = useMemo(() => nullAnswers(scores), [scores]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="시험을 보지 않은 사람의 점수는 NULL입니다. NULL은 0이 아니라 모른다는 뜻입니다."
    end={{ title: 'NULL은 세지도, 견주지도 않습니다', text: '집계 함수는 NULL을 빼고, 견주면 알 수 없음이 됩니다. COUNT(*)만 줄을 모두 셉니다.' }}
    draw={at => <div className="cs-maps"><table className="cs-grid"><caption>시험</caption><thead><tr><th scope="col">이름</th><th scope="col">점수</th></tr></thead><tbody>{scores.map((score, i) => <tr key={i} data-gone={score === null || undefined}><td>{people[i]}</td><td>{score ?? 'NULL'}</td></tr>)}</tbody></table>
      <ul className="cs-log" aria-label="지금까지의 결과"><li><b>결과</b></li>{nullAsks.slice(0, at).map((text, i) => <li key={text}>{text.replace('SELECT ', '').replace(' FROM 시험', '').replace('WHERE ', '').replace('값', String(aimed(scores)))} → {found[i]}{i > 2 ? '줄' : ''}</li>)}</ul></div>} />;
}
function ViewSim() {
  const { value: list, turn, fresh } = useFresh(firstViews, () => randomViews(Math.random)), steps = useMemo(() => viewSteps(list), [list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="뷰의 값을 고치면 원래 표가 바뀌어야 합니다. 여기서는 표 하나에서 줄과 열만 고른 뷰를 고칠 수 있다고 봅니다."
    end={{ title: '뷰 네 개를 살폈습니다', text: '뷰의 한 칸이 원래 표의 어느 칸인지 하나로 정해져야 고칠 수 있습니다. 자세한 규칙은 DBMS마다 조금씩 다릅니다.' }}
    draw={at => { const now = steps[Math.min(at, steps.length - 1)], view = list.find(each => `뷰 ${each.name}` === now.now)!, past = list.slice(0, at < steps.length ? list.indexOf(view) : undefined); return <><pre className="sql-code"><code>{`CREATE VIEW ${view.name} AS\n${view.sql}`}</code></pre>{past.length > 0 && <ul className="cs-log" aria-label="살펴본 뷰">{past.map(each => <li key={each.name}>{each.name} · {canEdit(each) ? '고칠 수 있다' : `고칠 수 없다 (${each.reason})`}</li>)}</ul>}</>; }} />;
}
const seats: Record<string, readonly [number, number]> = { A: [44, 92], B: [170, 28], C: [296, 92], D: [170, 156] };
function RightSim() {
  const { value: right, turn, fresh } = useFresh(firstRight, () => randomRight(Math.random)), steps = useMemo(() => rightSteps(right), [right]), all = useMemo(() => given(right), [right]), last = useMemo(() => after(right), [right]), { tries, cut } = right;
  const arrow = ({ from, to, pass }: Grant, gone: boolean) => { const [ax, ay] = seats[from], [bx, by] = seats[to], long = Math.hypot(bx - ax, by - ay), [dx, dy] = [(bx - ax) / long, (by - ay) / long], [x, y] = [bx - dx * 22, by - dy * 22]; return <g key={from + to} data-used={pass && !gone || undefined} data-gone={gone || undefined}><line x1={ax + dx * 18} y1={ay + dy * 18} x2={x} y2={y} /><path d={`M${x + dx * 5} ${y + dy * 5}L${x - dx * 8 - dy * 6} ${y - dy * 8 + dx * 6}L${x - dx * 8 + dy * 6} ${y - dy * 8 - dx * 6}Z`} /></g>; };
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="성적 표의 주인은 A입니다. 권한을 차례로 주어 본 뒤 A가 하나를 거둡니다. 넘겨줄 권한은 WITH GRANT OPTION으로 받아야 생깁니다."
    end={{ title: `${cut}에게 준 권한을 거두었습니다`, text: 'CASCADE를 쓰면 그 사람이 넘겨준 권한까지 사라집니다. 다른 사람에게서도 받았다면 그 권한은 남습니다.' }}
    draw={at => { const tried = tries.slice(0, at), seen = all.filter(each => tried.includes(each)); return <><svg className="cs-net cs-rights" viewBox="0 0 340 184" role="img" aria-label={`준 권한: ${seen.map(({ from, to, pass }) => `${from}에서 ${to}${pass ? '(넘겨줄 수 있음)' : ''}`).join(', ') || '없음'}`}>
      {seen.map(each => arrow(each, at > tries.length - 1 && each.from === 'A' && each.to === cut || at >= steps.length && !last.includes(each)))}{Object.entries(seats).map(([name, [cx, cy]]) => <g key={name} data-sure={name === 'A' || undefined}><circle cx={cx} cy={cy} r="17" /><text x={cx} y={cy + 5} textAnchor="middle">{name}</text></g>)}</svg><p className="exam-note">굵은 화살표는 넘겨줄 권한까지 준 것, 점선은 사라진 것입니다.</p></>; }} />;
}
export const QuerySim = () => <CsModes all={[['ask', '실행 차례', AskSim], ['null', 'NULL 세기', NullSim], ['view', '뷰 고치기', ViewSim], ['right', '권한 주기', RightSim]]} />;
