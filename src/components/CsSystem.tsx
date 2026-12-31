import { useMemo, type ComponentType } from 'react';
import { fdSteps, fdText, firstFds, firstPair, firstSeek, pairCode, pairSteps, randomFds, randomPair, randomSeek, runFds, runSeek, seekSteps, seekText } from '../learning/cs/system/engine/calls';
import { addresses, firstLink, firstSource, firstStruct, linkSteps, offsetOf, randomLink, randomSource, randomStruct, sizeOf, sortings, sourceSteps, startsOf, structSteps, tableOf } from '../learning/cs/system/engine/build';
import { callWalk, firstCall, firstFlow, firstJump, flowPath, flowSteps, jumpCode, jumpSteps, randomCall, randomFlow, randomJump, slotsOf, type Op } from '../learning/cs/system/engine/machine';
import { modes, SortSim } from './CsSort';
import { CsWalk, useFresh } from './CsWalk';

const sort = (key: keyof typeof sortings, rule: string, title: string, text: string) => () => <SortSim sorting={sortings[key]} rule={rule} end={{ title, text }} />;
/** 주소와 레이블이 붙은 기계어 */
const Code = ({ ops, now, dim, plain }: { ops: readonly Op[]; now?: number; dim?(op: Op): boolean; plain?: boolean }) => <ol className="cs-codes cs-asm">{ops.map(op => <li key={op.at} aria-current={op.at === now ? 'step' : undefined} data-past={dim?.(op) || undefined}>{!plain && <small>{op.at}</small>}<b>{op.label && `${op.label}:`}</b><code>{op.name === 'END' ? '…' : `${op.name.padEnd(5)} ${op.args.join(', ')}`}</code></li>)}</ol>;

function StructSim() {
  const { value: it, turn, fresh } = useFresh(firstStruct, () => randomStruct(Math.random)), steps = useMemo(() => structSteps(it), [it]), size = sizeOf(it), head = it.start + it.index * size;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`구조체의 배열 list가 ${it.start}번지에서 시작합니다. 멤버는 빈칸 없이 차례대로 놓입니다. list[${it.index}].${it.fields[it.field][0]}의 주소를 구합니다.`} end={{ title: '주소를 셈으로 바꾸었습니다', text: '컴파일러는 이름을 남기지 않고 시작 주소에 거리를 더하는 명령을 만듭니다. 실제 컴파일러는 주소를 맞추려고 멤버 사이에 빈칸을 두기도 합니다.' }}
    draw={at => <><table className="cs-grid"><thead><tr><th scope="col">멤버</th><th scope="col">크기</th><th scope="col">거리</th></tr></thead><tbody>{it.fields.map(([name, bytes], i) => <tr key={name} data-lit={at > 1 && i === it.field || undefined}><td>{name}</td><td>{bytes}</td><td>{at > 2 ? offsetOf(it, i) : '?'}</td></tr>)}</tbody></table>
      <div className="cs-blocks" role="img" aria-label={`0번부터 ${it.index}번까지의 칸`}>{Array.from({ length: it.index + 1 }, (_, i) => <span key={i} data-now={i === it.index || undefined}><b>[{i}]</b><small>{i === 0 ? it.start : i === it.index && at > 1 ? head : at > 0 && i < it.index ? it.start + i * size : '?'}</small></span>)}</div></>} />;
}
const DataSims = modes([['address', '주소 구하기', StructSim], ['line', '어떤 명령일까', sort('lines', '어셈블리어 한 줄을 보고 종류를 고릅니다. 대괄호나 변수 이름이 있으면 메모리를 봅니다.', '여섯 줄을 나누었습니다', '메모리를 보는 명령이 가장 느립니다. 그래서 자주 쓰는 값은 레지스터에 둡니다.')], ['place', '어디에 놓일까', sort('places', 'C의 변수와 자료가 놓이는 곳을 고릅니다. 함수의 안인지 밖인지, 처음 값이 있는지 보세요.', '여섯 가지를 나누었습니다', '포인터 변수와 포인터가 가리키는 자리는 서로 다른 곳에 있습니다.')]]);

function FlowSim() {
  const { value: flow, turn, fresh } = useFresh(firstFlow, () => randomFlow(Math.random)), steps = useMemo(() => flowSteps(flow), [flow]), { ops, asks, last, states } = useMemo(() => flowPath(flow), [flow]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`아래는 C의 ‘${flow.c}’ 문장을 옮긴 것입니다. 색칠한 줄에서 건너뛸지 정합니다.`} end={{ title: '끝까지 따라갔습니다', text: '기계는 견준 결과를 보고 PC를 바꿀 뿐입니다. if와 while의 차이는 앞으로 뛰는지 뒤로 뛰는지입니다.' }}
    draw={at => { const state = asks[at] ?? last, seen = new Set(states.slice(0, states.indexOf(state)).map(each => each.pc)); return <div className="cs-pair cs-machine"><Code ops={ops} now={state.pc} dim={op => seen.has(op.at)} plain /><table className="cs-grid"><thead><tr><th scope="col">레지스터</th><th scope="col">C의 변수</th><th scope="col">값</th></tr></thead><tbody>{Object.entries(flow.names).map(([reg, name]) => <tr key={reg}><td>{reg}</td><td>{name}</td><td><b>{!asks[at] && at === asks.length && reg === flow.result ? '?' : state.regs[reg]}</b></td></tr>)}</tbody></table></div>; }} />;
}
function JumpSim() {
  const { value: it, turn, fresh } = useFresh(firstJump, () => randomJump(Math.random)), steps = useMemo(() => jumpSteps(it), [it]), ops = useMemo(() => jumpCode(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="명령어는 4바이트입니다. 분기 명령에는 갈 주소가 아니라 다음 명령에서 떨어진 거리를 적습니다." end={{ title: '거리를 모두 적었습니다', text: '거리로 적은 코드는 메모리의 어디에 놓아도 고칠 것이 없습니다. 이것을 위치 독립 코드라고 합니다.' }}
    draw={at => <><Code ops={ops} now={it.back && at === 2 ? ops.at(-2)!.at : at < 2 ? ops[1].at : undefined} /><p className="cs-trail">{at > 1 ? `JGE END의 거리 ${steps[1].options[steps[1].right].label}${it.back && at > 2 ? ` · JMP TOP의 거리 ${steps[2].options[steps[2].right].label}` : ''}` : '왼쪽의 수가 명령이 놓인 주소입니다.'}</p></>} />;
}
const BranchSims = modes([['flow', '기계어 따라가기', FlowSim], ['jump', '분기 거리', JumpSim]]);

function CallSim() {
  const { value: it, turn, fresh } = useFresh(firstCall, () => randomCall(Math.random)), steps = useMemo(() => callWalk(it), [it]), slots = slotsOf(it), count = it.args.length;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${it.name}(${it.args.join(', ')})를 부릅니다. SP는 ${it.sp}, FP는 ${it.fp}이고 CALL은 ${it.at}번지에 있습니다. 지역 변수는 ${it.locals}개이고 모두 4바이트입니다.`} end={{ title: '부르고 돌아왔습니다', text: '넣은 차례의 거꾸로 치워 SP와 FP가 처음으로 돌아왔습니다. 이 약속이 지켜지므로 몇 겹으로 불러도 섞이지 않습니다.' }}
    draw={at => { const shown = at === 0 ? 0 : at === 1 ? count : at === 2 ? count + 1 : at < 5 ? count + 2 : at === 7 ? 0 : slots.length, sp = it.sp - shown * 4, base = slots[count + 1].at, fp = at > 3 && at < 7 ? base : it.fp; return <><div className="cs-memory" role="img" aria-label={`스택에 ${shown}칸이 쌓여 있다`}>{slots.map((slot, i) => <p key={slot.at} data-kind={i < shown ? slot.kind : undefined}><small>{slot.at}</small><b>{i < shown ? slot.text : ''}</b><span>{i < shown ? slot.note : ''}</span><i>{[at > 0 && slot.at === sp && 'SP', at > 3 && slot.at === fp && 'FP'].filter(Boolean).join(' ')}</i></p>)}</div><p className="cs-trail">위가 높은 주소입니다. {at > 0 ? `SP = ${sp}` : `SP = ${it.sp}, 아직 비어 있습니다.`}{at > 3 && `, FP = ${fp}`}</p></>; }} />;
}
const FrameSims = modes([['call', '스택 쌓기', CallSim], ['role', '누가 할까', sort('roles', '함수를 부르고 돌아올 때 하는 일입니다. 누가 하는지 고릅니다.', '여섯 일을 나누었습니다', '누가 치우는지는 호출 규약마다 다를 수 있습니다. 여기서는 부르는 쪽이 치우기로 약속했습니다.')]]);

function SourceSim() {
  const { value: it, turn, fresh } = useFresh(firstSource, () => randomSource(Math.random)), steps = useMemo(() => sourceSteps(it), [it]), at0 = addresses(it), table = tableOf(it), labels = table.map(([name]) => name);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`START ${it.start}으로 시작하는 프로그램입니다. 명령어와 WORD는 4바이트, SPACE는 적힌 만큼 자리를 차지합니다.`} end={{ title: '이름이 모두 주소가 되었습니다', text: '1패스에서 표를 만들고 2패스에서 찾아 씁니다. 다른 파일에 있는 이름은 표에 없으므로 링커에게 맡깁니다.' }}
    draw={at => { const known = Math.max(0, at - 1), upto = at === 0 ? 0 : at > table.length ? it.lines.length : it.lines.findIndex(line => line.label === labels[at - 1]); return <div className="cs-pair cs-machine"><ol className="cs-codes cs-asm">{it.lines.map((line, i) => <li key={i} aria-current={(at > 0 && at <= table.length ? i === upto : line.text.startsWith('JMP')) ? 'step' : undefined}><small>{i === 0 || i < upto ? at0[i] : '?'}</small><b>{line.label && `${line.label}:`}</b><code>{line.text}</code></li>)}</ol>
      <table className="cs-grid"><caption>기호표</caption><thead><tr><th scope="col">이름</th><th scope="col">주소</th></tr></thead><tbody>{table.map(([name, address], i) => <tr key={name} data-lit={at - 1 === i || undefined}><td>{name}</td><td>{i < known ? address : '?'}</td></tr>)}</tbody></table></div>; }} />;
}
function LinkSim() {
  const { value: it, turn, fresh } = useFresh(firstLink, () => randomLink(Math.random)), steps = useMemo(() => linkSteps(it), [it]), starts = startsOf(it);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`목적 파일 셋을 ${it.base}번지부터 차례대로 이어 붙입니다. 자리는 그 파일의 처음에서 잰 것입니다.`} end={{ title: '비어 있던 곳을 모두 채웠습니다', text: '시작 주소를 정하고, 이름을 정의한 파일을 찾아 더합니다. 같은 이름은 어느 파일에서 써도 같은 주소가 됩니다.' }}
    draw={at => <><table className="cs-grid"><thead><tr><th scope="col">파일</th><th scope="col">크기</th><th scope="col">시작</th><th scope="col">정의한 이름</th></tr></thead><tbody>{it.units.map((unit, i) => <tr key={unit.name} data-lit={(at < 2 ? i === at + 1 : it.use[at - 2]?.[1] === i) || undefined}><td>{unit.name}</td><td>{unit.size}</td><td>{at >= i ? starts[i] : '?'}</td><td>{unit.define} (자리 {unit.at})</td></tr>)}</tbody></table>
      <ol className="cs-codes">{it.use.map(([from, to], i) => <li key={i} aria-current={at === i + 2 ? 'step' : undefined}><code>{it.units[from].name}  {to === 0 ? 'LOAD  R1,' : 'CALL '} {at > i + 2 ? starts[to] + it.units[to].at : it.units[to].define}</code></li>)}</ol></>} />;
}
const LinkSims = modes([['table', '기호표 만들기', SourceSim], ['link', '주소 채우기', LinkSim], ['tool', '누가 하는 일일까', sort('tools', 'C로 쓴 글이 실행되기까지 일어나는 일입니다. 어느 도구가 하는지 고릅니다.', '여섯 일을 나누었습니다', '문법과 자료형은 컴파일러가, 다른 파일에 있는 것은 링커가 찾습니다. 오류를 만나면 누가 알려 주는지부터 보세요.')]]);

function PairSim() {
  const { value: it, turn, fresh } = useFresh(firstPair, () => randomPair(Math.random)), steps = useMemo(() => pairSteps(it), [it]), code = pairCode(it), mine = it.start + it.child, lines = it.pipe ? [2, 3, 3, 7, 8, 9] : [1, 2, 2, 5, 6];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="모든 호출이 성공한다고 보고 부모와 자식의 변수를 따로 따라갑니다." end={{ title: '두 프로세스를 따라갔습니다', text: '변수는 따로이고, 건너오는 것은 종료 상태와 파이프로 보낸 값뿐입니다.' }}
    draw={at => <div className="cs-pair cs-machine"><ol className="cs-codes cs-numbered">{code.map((line, i) => <li key={i} aria-current={lines[at] === i ? 'step' : undefined}><code>{line}</code></li>)}</ol>
      <table className="cs-grid"><thead><tr><th scope="col">변수</th><th scope="col">부모</th><th scope="col">자식</th></tr></thead><tbody><tr data-lit={at === 1 || at === 2 || at === steps.length - 1 || undefined}><td>n</td><td>{at >= steps.length ? steps.at(-1)!.options[steps.at(-1)!.right].label : at > 2 || at < 1 ? it.start : '?'}</td><td>{at > 1 ? mine : at < 1 ? it.start : '?'}</td></tr>{it.pipe && <tr data-lit={at === 3 || undefined}><td>got</td><td>{at > 3 ? mine : at > 2 ? '?' : 0}</td><td>0</td></tr>}<tr data-lit={at === (it.pipe ? 4 : 3) || undefined}><td>종료 상태</td><td>{at > (it.pipe ? 4 : 3) ? it.exit : '?'}</td><td>exit({it.exit})</td></tr></tbody></table></div>} />;
}
const ProcessSims = modes([['pair', '두 프로세스 따라가기', PairSim], ['call', '어떤 호출일까', sort('calls', '프로세스를 다루는 네 시스템 호출의 모습입니다. 어느 것인지 고릅니다.', '여섯 모습을 나누었습니다', '셸은 이 넷을 되풀이하는 프로그램입니다. fork로 만들고, 자식이 exec로 바뀌고, 끝나면 wait로 거둡니다.')]]);

function FdSim() {
  const { value: lines, turn, fresh } = useFresh(firstFds, () => randomFds(Math.random)), steps = useMemo(() => fdSteps(lines), [lines]), { tables, given } = useMemo(() => runFds(lines), [lines]), asks = given.flatMap((value, i) => value === undefined ? [] : [i]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="프로그램이 막 시작해 0, 1, 2번만 쓰고 있습니다. 한 줄씩 실행하며 받는 번호를 맞힙니다. 모든 호출은 성공합니다." end={{ title: '번호를 모두 따라갔습니다', text: '닫은 번호는 다시 쓰입니다. 1번을 닫고 파일을 열면 그 파일이 1번이 되어 표준 출력이 됩니다.' }}
    draw={at => { const line = asks[at] ?? lines.length, table = line ? tables[line - 1] : { 0: '표준 입력', 1: '표준 출력', 2: '표준 오류' }; return <div className="cs-pair cs-machine"><ol className="cs-codes cs-numbered">{lines.map((each, i) => <li key={i} data-past={i < line || undefined} aria-current={i === line ? 'step' : undefined}><code>{fdText(each)}</code></li>)}</ol>
      <table className="cs-grid"><thead><tr><th scope="col">번호</th><th scope="col">열린 파일</th></tr></thead><tbody>{Object.entries(table).map(([no, file]) => <tr key={no}><td>{no}</td><td>{file}</td></tr>)}</tbody></table></div>; }} />;
}
function SeekSim() {
  const { value: it, turn, fresh } = useFresh(firstSeek, () => randomSeek(Math.random)), steps = useMemo(() => seekSteps(it), [it]), states = useMemo(() => runSeek(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="파일에는 8바이트가 있고 읽고 쓸 수 있게 열었습니다. 삼각형이 지금 위치입니다." end={{ title: '파일을 끝까지 따라갔습니다', text: '읽어도 써도 위치가 나아갑니다. 되돌아가려면 lseek를 부릅니다.' }}
    draw={at => { const { at: here, text } = states[at]; return <><div className="cs-tape" role="img" aria-label={`내용 ${text}, 위치 ${here}`}>{[...text, ''].map((letter, i) => <span key={i} data-now={i === here || undefined}><b>{letter || '끝'}</b><small>{i}</small></span>)}</div>
      <ol className="cs-codes cs-numbered">{it.lines.map((line, i) => <li key={i} data-past={i < at || undefined} aria-current={i === at ? 'step' : undefined}><code>{seekText(line)}</code>{i < at && line[0] === 'read' && <span className="cs-goes">{states[i + 1].got || '(없음)'}</span>}</li>)}</ol></>; }} />;
}
const FileSims = modes([['fd', '번호 따라가기', FdSim], ['seek', '위치 따라가기', SeekSim], ['flag', '여는 방법', sort('flags', '파일을 열 때의 바람을 읽고 꼭 필요한 값을 고릅니다.', '여섯 바람을 나누었습니다', '쓰려면 O_WRONLY나 O_RDWR도 함께 적습니다. O_CREAT를 쓰면 세 번째 인수로 권한을 줍니다.')]]);

export const csSims: Record<string, ComponentType> = { 'SP-01': DataSims, 'SP-02': BranchSims, 'SP-03': FrameSims, 'SP-04': LinkSims, 'SP-05': ProcessSims, 'SP-06': FileSims };
