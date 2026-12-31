import { useMemo, type ComponentType } from 'react';
import { callSteps, firstAlias, firstArray, firstCalls, firstHeap, firstScope, heapSteps, heapText, lineOf, nests, outward, passSteps, randomAlias, randomArray, randomCalls, randomHeap, randomScope, runHeap, runPass, scopeCode, scopeSteps, type Pass, type Way } from '../learning/cs/lang/engine/memory';
import { derive, deriveSteps, firstGroup, firstGuard, firstKinds, firstPair, firstPhrase, groupSteps, guardSteps, guardText, kindSteps, kindText, leftFirst, lineText, pairSteps, pairText, parse, phrases, randomGroup, randomGuard, randomKinds, randomPair, randomPhrase, rightFirst, sortings, type Node, type Pair } from '../learning/cs/lang/engine/trace';
import { modes, SortSim } from './CsSort';
import { CsWalk, useFresh } from './CsWalk';

const sort = (key: keyof typeof sortings, rule: string, title: string, text: string) => () => <SortSim sorting={sortings[key]} rule={rule} end={{ title, text }} />;
const ConceptSims = modes([['way', '번역 방법', sort('ways', '모습을 읽고 어떤 번역 방법인지 고릅니다. 미리 옮기는지, 읽으면서 하는지, 가운데 단계를 두는지 보세요.', '여섯 모습을 나누었습니다', '같은 언어라도 만든 방법에 따라 달라집니다. 언어의 성질이 아니라 구현의 성질입니다.')],
  ['merit', '좋은 언어의 조건', sort('merits', '언어를 두고 한 말을 읽고 어떤 성질에 관한 것인지 고릅니다. 나쁜 점을 말한 것도 있습니다.', '여섯 말을 나누었습니다', '단순성은 수가 적은지, 직교성은 섞을 때 예외가 없는지를 봅니다. 가장 헷갈리는 둘입니다.')]]);

/** 유도하면서 자라는 나무. 잎의 차례가 문장의 차례이다. */
interface Spot { node: Node; x: number; y: number; from?: Spot }
function spread(root: Node): { spots: Spot[]; wide: number; deep: number } {
  const spots: Spot[] = []; let leaf = 0, deep = 0;
  const visit = (node: Node, level: number): Spot => { const spot: Spot = { node, x: 0, y: level }; deep = Math.max(deep, level); const kids = node.kids.map(kid => visit(kid, level + 1)); spot.x = kids.length ? (kids[0].x + kids.at(-1)!.x) / 2 : leaf++; kids.forEach(kid => kid.from = spot); spots.push(spot); return spot; };
  visit(root, 0); return { spots, wide: leaf, deep };
}
function Tree({ root, open, now }: { root: Node; open: ReadonlySet<Node>; now?: Node }) {
  const { spots, wide, deep } = useMemo(() => spread(root), [root]), gap = Math.min(64, 300 / wide), left = 170 - gap * (wide - 1) / 2, x = (spot: Spot) => left + spot.x * gap, y = (spot: Spot) => 18 + spot.y * 38, seen = spots.filter(spot => !spot.from || open.has(spot.from.node));
  return <svg className="cs-net cs-ai cs-plan cs-parse" viewBox={`0 0 340 ${deep * 38 + 36}`} role="img" aria-label={`파스 트리. 잎은 왼쪽부터 ${seen.filter(spot => !open.has(spot.node)).sort((a, b) => a.x - b.x).map(spot => spot.node.mark).join(' ')}`}>
    {seen.map(spot => spot.from && <line key={`${spot.x}-${spot.y}`} x1={x(spot.from)} y1={y(spot.from) + 13} x2={x(spot)} y2={y(spot) - 13} />)}
    {seen.map(spot => <g key={`${spot.x}-${spot.y}`} data-lit={!spot.node.rule || undefined} data-here={spot.node === now || undefined}><circle cx={x(spot)} cy={y(spot)} r="13" /><text x={x(spot)} y={y(spot) + 5} textAnchor="middle">{spot.node.mark}</text></g>)}</svg>;
}
function DeriveSim() {
  const { value: which, turn, fresh } = useFresh(firstPhrase, () => randomPhrase(Math.random)), steps = useMemo(() => deriveSteps(which), [which]), { root, list } = useMemo(() => { const root = parse(phrases[which]); return { root, list: derive(root) }; }, [which]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`규칙은 E → E + T | T 그리고 T → T * F | F 그리고 F → 이름 | (E)입니다. 좌측 유도로 ‘${phrases[which]}’ 문장을 만듭니다.`} end={{ title: '문장을 만들었습니다', text: '잎을 왼쪽부터 읽으면 문장입니다. 더 아래에 있는 연산을 먼저 계산하므로 곱하기가 더하기보다 앞섭니다.' }}
    draw={at => { const pick = (step: number) => list[step].line.find(node => node.rule), open = new Set(Array.from({ length: at }, (_, i) => pick(i)!)); return <><Tree root={root} open={open} now={pick(at)} /><p className="cs-trail">{at > 3 && '… ⇒ '}{list.slice(Math.max(0, at - 3), at + 1).map(({ line }) => lineText(line)).join(' ⇒ ')}</p></>; }} />;
}
const sign = (mark: string) => mark === '-' ? '−' : mark === '*' ? '×' : '+';
function PairTree({ pair: { a, b, c, left, right }, way, value }: { pair: Pair; way: 'left' | 'right'; value?: number }) {
  const first = way === 'left', top = first ? right : left, low = first ? left : right, tx = first ? 112 : 68, lx = first ? 70 : 110, dots: [number, number, string | number, boolean][] = first ? [[tx, 22, sign(top), false], [lx, 74, sign(low), false], [154, 74, c, true], [36, 126, a, true], [104, 126, b, true]] : [[tx, 22, sign(top), false], [26, 74, a, true], [lx, 74, sign(low), false], [76, 126, b, true], [144, 126, c, true]];
  const lines = first ? [[0, 1], [0, 2], [1, 3], [1, 4]] : [[0, 1], [0, 2], [2, 3], [2, 4]];
  return <figure><figcaption>{first ? '나무 1' : '나무 2'}{value !== undefined && ` = ${value}`}</figcaption><svg className="cs-net cs-ai cs-plan" viewBox="0 0 180 146" role="img" aria-label={first ? `${a} ${sign(low)} ${b}가 아래에 있다` : `${b} ${sign(low)} ${c}가 아래에 있다`}>{lines.map(([from, to]) => <line key={to} x1={dots[from][0]} y1={dots[from][1]} x2={dots[to][0]} y2={dots[to][1]} />)}{dots.map(([x, y, mark, leaf], i) => <g key={i} data-lit={leaf || undefined}><circle cx={x} cy={y} r="17" /><text x={x} y={y + 5} textAnchor="middle">{mark}</text></g>)}</svg></figure>;
}
function PairSim() {
  const { value: pair, turn, fresh } = useFresh(firstPair, () => randomPair(Math.random)), steps = useMemo(() => pairSteps(pair), [pair]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`문법: 식 → 식 − 식 | 식 × 식 | 식 + 식 | 수. 이 문법으로 ${pairText(pair)}를 읽으면 나무가 둘입니다.`.replace(/(\d)를 읽/, (_, digit) => `${digit}${'013678'.includes(digit) ? '을' : '를'} 읽`)} end={{ title: '모호한 문법을 찾았습니다', text: '순위마다 기호를 따로 두고, 왼쪽에만 자기 자신을 두면 나무가 하나로 정해집니다. E, T, F로 나눈 문법이 그렇게 만든 것입니다.' }}
    draw={at => <div className="cs-pair cs-twins"><PairTree pair={pair} way="left" value={at > 0 ? leftFirst(pair) : undefined} /><PairTree pair={pair} way="right" value={at > 1 ? rightFirst(pair) : undefined} /></div>} />;
}
const SyntaxSims = modes([['derive', '좌측 유도', DeriveSim], ['pair', '두 나무의 값', PairSim]]);

function KindSim() {
  const { value: it, turn, fresh } = useFresh(firstKinds, () => randomKinds(Math.random)), steps = useMemo(() => kindSteps(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="자료형을 네 가지 선언하고 변수를 하나씩 만들었습니다. 세 규칙으로 두 변수의 자료형이 같은지 따집니다." end={{ title: '세 규칙을 견주었습니다', text: '이름 동치가 가장 엄격하고 구조 동치가 가장 너그럽습니다. 선언 동치는 별명만 풀어 줍니다.' }}
    draw={at => { const now = steps[at]?.now ?? ''; return <><ol className="cs-codes cs-kinds">{it.vars.map(([name, kind]) => <li key={name} aria-current={now.includes(name) ? 'step' : undefined}><code>{kindText(it, kind)}</code><span className="cs-goes">{name}</span></li>)}</ol><p className="cs-trail">{at ? steps.slice(0, at).map(step => `${step.now} ${step.ask.slice(0, 2)}: ${step.options[step.right].label}`).join(' / ') : '오른쪽 글자가 그 자료형으로 만든 변수입니다.'}</p></>; }} />;
}
const TypeSims = modes([['same', '같은 자료형일까', KindSim], ['cast', '형 변환 나누기', sort('casts', 'C의 문장입니다. 저절로 바뀌는지 적어서 바꾸는지, 넓어지는지 좁아지는지 보세요.', '여섯 문장을 나누었습니다', '저절로 좁아지는 것이 가장 위험합니다. 값을 잃어도 알려 주지 않는 때가 많습니다.')]]);

function GuardSim() {
  const { value: it, turn, fresh } = useFresh(firstGuard, () => randomGuard(Math.random)), steps = useMemo(() => guardSteps(it), [it]), names = ['f()', 'g()', 'h()'];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`C의 식 ${guardText(it)}를 계산합니다. 함수는 불리면 자기 이름을 출력하고 정해진 값을 돌려줍니다.`} end={{ title: '불리지 않은 함수가 있습니다', text: '결과가 정해지면 바로 멈춥니다. 오른쪽에 꼭 해야 할 일을 적어 두면 하지 않고 지나갈 수 있습니다.' }}
    draw={at => <table className="cs-grid"><thead><tr><th scope="col">함수</th><th scope="col">돌려줄 값</th><th scope="col">불렸나</th></tr></thead><tbody>{names.map((name, i) => <tr key={name} data-lit={at === i && i > 0 || undefined}><td><code>{name}</code></td><td>{it.values[i] ? '참' : '거짓'}</td><td>{i === 0 ? '불린다' : at > i ? steps[i].options[steps[i].right].label : '?'}</td></tr>)}</tbody></table>} />;
}
function GroupSim() {
  const { value: it, turn, fresh } = useFresh(firstGroup, () => randomGroup(Math.random)), steps = useMemo(() => groupSteps(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="순위가 같은 연산이 이어지면 어느 쪽부터 묶는지에 따라 값이 달라집니다." end={{ title: '묶는 방향을 정했습니다', text: '사칙 연산은 왼쪽부터, 거듭제곱과 대입은 오른쪽부터입니다. 헷갈리면 괄호를 적어 두는 것이 가장 안전합니다.' }}
    draw={at => <table className="cs-grid"><thead><tr><th scope="col">식</th><th scope="col">값</th></tr></thead><tbody>{[[`(${it.less[0]} − ${it.less[1]}) − ${it.less[2]}`, 0], [`${it.less[0]} − (${it.less[1]} − ${it.less[2]})`, 1], [`${it.power.join(' ** ')}`, 4]].map(([text, step]) => <tr key={text} data-lit={at === step || at === 3 && step === 4 || undefined}><td>{text}</td><td><b>{at > Number(step) ? steps[Number(step)].options[steps[Number(step)].right].label : '?'}</b></td></tr>)}</tbody></table>} />;
}
const FlowSims = modes([['guard', '다 보지 않고 끝내기', GuardSim], ['group', '어느 쪽부터 묶을까', GroupSim]]);

function HeapSim() {
  const { value: lines, turn, fresh } = useFresh(firstHeap, () => randomHeap(Math.random)), steps = useMemo(() => heapSteps(lines), [lines]), { states } = useMemo(() => runHeap(lines), [lines]), names = ['p', 'q', 'r'], tags = { live: '쓰는 중', gone: '돌려줌', lost: '잃어버림' };
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="포인터 셋이 힙의 자리를 가리킵니다. 한 줄씩 실행하며 허상 포인터와 누수를 찾습니다." end={{ title: '여섯 줄을 따라갔습니다', text: '돌려주기 전에는 다른 포인터가 남았는지, 새 값을 담기 전에는 예전 자리를 돌려주었는지 살핍니다.' }}
    draw={at => { const step = Math.min(at, lines.length - 1) + 1, { points, blocks } = states[at < lines.length ? at + 1 : step], row = (i: number) => 34 + i * 48; return <div className="cs-pair"><ol className="cs-codes cs-numbered">{lines.map((line, i) => <li key={i} data-past={i < at || undefined} aria-current={i === at + 1 ? 'step' : undefined}><code>{heapText(line)}</code></li>)}</ol>
      <figure><figcaption>{Math.min(at + 1, lines.length)}번 줄 뒤</figcaption><svg className="cs-net cs-ai cs-heap" viewBox="0 0 230 206" role="img" aria-label={[...names.map(name => `${name}: ${points[name] === undefined ? '빈 포인터' : `${points[name]! + 1}번 자리`}`), ...blocks.map((state, i) => `${i + 1}번 자리 ${tags[state]}`)].join(', ')}><defs><marker id="cs-heap-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" className="cs-tip" /></marker></defs>
        {names.map((name, i) => <g key={name}><circle cx="24" cy={row(i)} r="16" /><text x="24" y={row(i) + 5} textAnchor="middle">{name}</text>{points[name] === undefined ? <text x="48" y={row(i) + 4} className="cs-small">NULL</text> : <line x1="41" y1={row(i)} x2="130" y2={row(points[name]!)} markerEnd="url(#cs-heap-tip)" data-bad={blocks[points[name]!] === 'gone' || undefined} />}</g>)}
        {blocks.map((state, i) => <g key={i} data-state={state}><rect x="134" y={row(i) - 18} width="90" height="36" rx="8" /><text x="179" y={row(i) - 1} textAnchor="middle">{i + 1}번</text><text x="179" y={row(i) + 13} textAnchor="middle" className="cs-small">{tags[state]}</text></g>)}</svg></figure></div>; }} />;
}
const BindingSims = modes([['heap', '포인터 따라가기', HeapSim], ['time', '언제 정해질까', sort('times', 'C 프로그램의 여러 성질이 언제 정해지는지 고릅니다.', '여섯 성질을 나누었습니다', '일찍 정해지는 것은 빠르고 안전하며, 늦게 정해지는 것은 유연합니다.')], ['store', '네 가지 변수', sort('stores', '변수를 보고 자리를 언제 받고 언제 돌려주는지 고릅니다.', '여섯 변수를 나누었습니다', 'static이 붙으면 함수 안에 적었어도 정적 변수입니다. malloc으로 받은 자리와 그것을 가리키는 포인터는 서로 다른 변수입니다.')]]);

function ScopeSim() {
  const { value: it, turn, fresh } = useFresh(firstScope, () => randomScope(Math.random)), steps = useMemo(() => scopeSteps(it), [it]), code = useMemo(() => scopeCode(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="main이 Q를, Q가 R을, R이 P를 부릅니다. P가 출력하는 x와 y를 두 규칙으로 찾습니다." end={{ title: '두 규칙의 답을 견주었습니다', text: '정적 영역은 적힌 모양, 동적 영역은 부른 차례를 봅니다. 프로그램은 그대로인데 답이 달라졌습니다.' }}
    draw={at => { const way = at < 3 ? '정적' : '동적', path = outward(it, way), known = at % 3 > 0 || at > 5; return <><ol className="cs-codes">{code.map(({ text, place }, i) => <li key={i} aria-current={place === 'P' ? 'step' : undefined}><code>{text}</code></li>)}</ol><p className="cs-trail">{way} 영역에서 찾는 차례 · P → {known ? path.join(' → ') : '?'}</p>{at > 2 && <p className="cs-trail">정적 영역의 출력 · {steps[1].options[steps[1].right].label}, {steps[2].options[steps[2].right].label}{at > 5 && ` / 동적 영역의 출력 · ${steps[4].options[steps[4].right].label}, ${steps[5].options[steps[5].right].label}`}</p>}</>; }} />;
}
function LinkSim() {
  const { value: it, turn, fresh } = useFresh(firstCalls, () => randomCalls(Math.random)), steps = useMemo(() => callSteps(it), [it]), nest = nests[it.nest], { chain } = it, row = (i: number) => 206 - i * 44;
  const inside = (name: string): readonly string[] => Object.keys(nest).filter(each => nest[each] === name), lines = (name: string, level: number): readonly (readonly [string, number])[] => [[name, level], ...inside(name).flatMap(each => lines(each, level + 1))];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`왼쪽은 적힌 모양입니다. 들여 쓴 것이 안에 있는 함수입니다. 부른 차례는 ${chain.join(' → ')}입니다.`} end={{ title: '두 링크를 모두 이었습니다', text: '동적 링크는 언제나 바로 아래를 가리키지만, 정적 링크는 여러 칸을 건너뛰기도 합니다.' }}
    draw={at => <div className="cs-pair"><ol className="cs-codes">{lines('main', 0).map(([name, level]) => <li key={name} style={{ paddingLeft: 10 + level * 22 }}><code>{name}</code></li>)}</ol>
      <figure><figcaption>스택</figcaption><svg className="cs-net cs-ai cs-links" viewBox="0 0 230 236" role="img" aria-label={`활성 레코드 아래부터 ${chain.join(', ')}`}><defs><marker id="cs-link-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" className="cs-tip" /></marker></defs>
        {chain.map((name, i) => <g key={name} data-here={at > 0 && at < 4 && i === at + 1 || at === 0 && i === 4 || undefined}><rect x="72" y={row(i) - 17} width="86" height="34" rx="8" /><text x="115" y={row(i) + 5} textAnchor="middle">{name}</text>
          {i > 0 && (i < 4 || at > 0) && <path d={`M158 ${row(i) + 2}q18 20 3 ${row(i - 1) - row(i) - 6}`} markerEnd="url(#cs-link-tip)" />}
          {i > 0 && at >= i && <path data-static d={`M72 ${row(i)}C${40 - (i - chain.indexOf(nest[name])) * 9} ${row(i)} ${40 - (i - chain.indexOf(nest[name])) * 9} ${row(chain.indexOf(nest[name])) - 4} 69 ${row(chain.indexOf(nest[name])) - 4}`} markerEnd="url(#cs-link-tip)" />}</g>)}
        <text x="38" y="16" textAnchor="middle" className="cs-small">정적 링크</text><text x="192" y="16" textAnchor="middle" className="cs-small">동적 링크</text></svg></figure></div>} />;
}
const ScopeSims = modes([['scope', '이름 찾기', ScopeSim], ['link', '두 개의 링크', LinkSim]]);

const PassCode = ({ it }: { it: Pass }) => { const lines = it.body.map(lineOf); return <ol className="cs-codes cs-numbered">{lines.map((line, i) => <li key={i}><code>{line}</code></li>)}</ol>; };
function PassSim({ first, make, ways, rule, title, text }: { first: Pass; make: typeof randomAlias; ways: readonly (readonly [Way, number])[]; rule(it: Pass): string; title: string; text: string }) {
  const { value: it, turn, fresh } = useFresh(first, () => make(Math.random)), steps = useMemo(() => passSteps(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={rule(it)} end={{ title, text }} draw={at => { const done = ways.filter(([, step]) => at > step), last = done.at(-1)?.[0]; return <><PassCode it={it} />
    <table className="cs-grid"><thead><tr><th scope="col">방법</th><th scope="col">부른 뒤</th></tr></thead><tbody>{ways.map(([way, step], i) => <tr key={way} data-lit={at <= step && (!i || at > ways[i - 1][1]) || undefined}><td>{way} 전달</td><td>{at > step ? runPass(it, way).text : '?'}</td></tr>)}</tbody></table>
    {last && <p className="cs-trail">{last} 전달 · {runPass(it, last).log.map((line, i) => `${i + 1}번 줄 뒤 ${line}`).join(' / ')}</p>}</>; }} />;
}
const AliasSim = () => <PassSim first={firstAlias} make={randomAlias} ways={[['값', 0], ['참조', 1], ['값-결과', 2]]} rule={it => `전역 변수 a = ${it.start}입니다. 프로시저 work(x, y)의 몸이 아래와 같을 때 work(a, a)를 부릅니다. 값-결과 전달은 x, y의 차례로 돌려줍니다.`} title="세 방법의 답이 모두 달랐습니다" text="값은 베끼고 버리고, 참조는 자리를 함께 쓰고, 값-결과는 끝날 때 한 번 돌려줍니다. 같은 변수를 두 번 넘기면 그 차이가 드러납니다." />;
const ArraySim = () => <PassSim first={firstArray} make={randomArray} ways={[['값', 0], ['참조', 2], ['이름', 4]]} rule={it => `i = ${it.start}, v = [${it.list.join(', ')}]입니다. 번호는 0부터입니다. 프로시저 work(x, y)의 몸이 아래와 같을 때 work(i, v[i])를 부릅니다.`} title="묶이는 때가 달랐습니다" text="참조 전달은 부르는 순간 한 번 묶이고, 이름 전달은 쓸 때마다 다시 찾습니다. 그 사이에 i가 바뀌면 다른 칸이 됩니다." />;
const CallSims = modes([['alias', '같은 변수를 두 번', AliasSim], ['array', '배열의 칸 넘기기', ArraySim], ['mark', '부작용과 이명', sort('marks', '모습을 읽고 부작용, 이명, 중복 정의 가운데 고릅니다.', '여섯 모습을 나누었습니다', '일이 바깥에 남으면 부작용, 자리 하나에 이름이 여럿이면 이명, 이름 하나에 일이 여럿이면 중복 정의입니다.')]]);

export const csSims: Record<string, ComponentType> = { 'PL-01': ConceptSims, 'PL-02': SyntaxSims, 'PL-03': TypeSims, 'PL-04': FlowSims, 'PL-05': BindingSims, 'PL-06': ScopeSims, 'PL-07': CallSims };
