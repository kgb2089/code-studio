import { useMemo, type ComponentType } from 'react';
import { endOf, ends, fairSteps, firstFair, firstForm, firstPlan, firstPlea, firstUses, formSteps, licenseName, markNames, notices, planSteps, planText, pleaSteps, randomFair, randomForm, randomPlan, randomPlea, randomUses, rateOf, reasons, sortings, useSteps } from '../learning/cs/ethics/engine/cases';
import { modes, SortSim } from './CsSort';
import { CsWalk, useFresh } from './CsWalk';

const sort = (key: keyof typeof sortings, rule: string, title: string, text: string) => () => <SortSim sorting={sortings[key]} rule={rule} end={{ title, text }} />;
const SocietySims = modes([['view', '네 가지 눈', sort('views', '말을 읽고 어느 윤리 이론에 기댄 것인지 고릅니다. 원칙, 결과, 사람, 앞날 가운데 무엇을 보는지 찾으세요.', '여섯 말을 나누었습니다', '한 가지 일도 여러 눈으로 볼 수 있습니다. 결론이 다르면 어떤 가치를 앞세웠는지 견주어 보세요.')],
  ['rule', '네 원칙', sort('principles', '행동을 읽고 어떤 정보윤리의 원칙에 관한 일인지 고릅니다.', '여섯 행동을 나누었습니다', '한 행동이 여러 원칙과 이어지기도 합니다. 시험에서는 설명에 가장 가까운 것을 고릅니다.')]]);

function UseSim() {
  const { value: list, turn, fresh } = useFresh(firstUses, () => randomUses(Math.random)), steps = useMemo(() => useSteps(list), [list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="저작물을 쓰려는 상황입니다. 허락이 없어도 되는 까닭이 있는지 찾고 결론을 내립니다." end={{ title: '세 상황을 따졌습니다', text: '실제로는 사정에 따라 판단이 달라질 수 있습니다. 망설여지면 허락을 받거나 자유롭게 쓰라고 표시한 저작물을 찾으세요.' }}
    draw={at => <table className="cs-grid"><thead><tr><th scope="col">상황</th><th scope="col">까닭</th><th scope="col">결론</th></tr></thead><tbody>{list.map((use, i) => <tr key={use.text} data-lit={Math.floor(at / 2) === i || undefined}><td>{use.text}</td><td>{at > i * 2 ? reasons[use.reason] : '?'}</td><td>{at > i * 2 + 1 ? ends[endOf(use.reason)] : '?'}</td></tr>)}</tbody></table>} />;
}
const RightSims = modes([['right', '어떤 권리일까', sort('rights', '저작권을 침해한 일입니다. 앞의 셋은 저작인격권, 마지막은 저작재산권입니다.', '여섯 일을 나누었습니다', '저작인격권은 만든 사람만의 것이라 넘길 수 없습니다. 저작재산권을 산 사람도 이름을 지우거나 내용을 함부로 바꿀 수 없습니다.')], ['use', '허락이 필요할까', UseSim]]);

function PlanSim() {
  const { value: plan, turn, fresh } = useFresh(firstPlan, () => randomPlan(Math.random)), steps = useMemo(() => planSteps(plan), [plan]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`그림에 ${licenseName(plan.marks)} 표시가 붙어 있습니다. 계획: ${planText(plan)}.`} end={{ title: `${licenseName(plan.marks)}의 조건을 읽었습니다`, text: '기호가 막는 것만 막습니다. 막은 것을 하고 싶으면 저작권자에게 따로 허락을 받으면 됩니다.' }}
    draw={at => <><div className="cs-marks">{Object.entries(markNames).map(([mark, name]) => <p key={mark} data-on={plan.marks.includes(mark) || undefined}><b>{mark}</b><small>{at > 0 ? name : plan.marks.includes(mark) ? '들어 있음' : '없음'}</small></p>)}</div><p className="cs-trail">{at ? steps.slice(0, at).map(step => `${step.now} · ${step.options[step.right].label}`).join(' / ') : '밝은 기호가 이 라이선스에 들어 있는 조건입니다.'}</p></>} />;
}
const LicenseSims = modes([['cc', 'CCL 읽기', PlanSim], ['open', '공개할 소스', sort('sources', '오픈 소스 코드를 써서 만든 것을 남에게 배포합니다. 라이선스를 보고 공개해야 하는 내 소스의 범위를 고릅니다.', '여섯 경우를 나누었습니다', '표의 위에 있을수록 엄격합니다. 배포하지 않고 혼자 쓰면 공개할 의무가 생기지 않는 것이 보통입니다.')]]);

function FormSim() {
  const { value: form, turn, fresh } = useFresh(firstForm, () => randomForm(Math.random)), steps = useMemo(() => formSteps(form), [form]), items = [...form.need, form.extra].sort(), told = [form.title, items.join(', '), '행사가 끝난 뒤 한 달까지', '동의하지 않을 수 있으며 그때는 신청할 수 없음'];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${form.title}서의 개인정보 동의 부분입니다. 만드는 사람이 되어 잘못된 곳을 찾아 고칩니다.`} end={{ title: '동의서를 고쳤습니다', text: '적게 모으면 지킬 것도 줄어듭니다. 쓸 일이 끝나면 정한 날까지 되살릴 수 없게 없앱니다.' }}
    draw={at => <table className="cs-grid"><tbody>{notices.map((name, i) => { const gone = i === form.missing, list = i === 1 ? items.filter(item => at < 2 || item !== form.extra).map(item => item === form.tender && at > 2 ? `${item}(따로 동의)` : item).join(', ') : told[i]; return <tr key={name} data-lit={at > 0 && gone || at > 1 && i === 1 || undefined}><th scope="row">{name}</th><td>{gone && at < 1 ? <span className="cs-soft">(적혀 있지 않음)</span> : list}</td></tr>; })}{form.missing === 1 && at < 1 && <tr><th scope="row">적는 칸</th><td>{items.join(', ')}</td></tr>}<tr><th scope="row">신청한 학생</th><td>만 {form.age}세</td></tr></tbody></table>} />;
}
const PrivacySims = modes([['kind', '정보 나누기', sort('kinds', '정보를 읽고 어느 종류에 드는지 고릅니다. 한 사람을 알아볼 수 있는지부터 보세요.', '여섯 정보를 나누었습니다', '민감정보와 고유식별정보는 따로 동의를 받거나 법에 근거가 있어야 합니다.')], ['form', '동의서 고치기', FormSim]]);

const SafeSims = modes([['code', '악성 코드', sort('codes', '일어난 일을 읽고 어떤 악성 코드인지 고릅니다. 어떻게 퍼지고 무엇을 하는지 보세요.', '여섯 일을 나누었습니다', '요즘 악성 코드는 여러 성질을 함께 갖습니다. 트로이 목마로 들어와 랜섬웨어를 내려받기도 합니다.')],
  ['trick', '속이는 방법', sort('tricks', '공격의 모습을 읽고 이름을 고릅니다.', '여섯 공격을 나누었습니다', '받은 주소를 누르지 않고 알고 있는 주소로 직접 들어가면 많은 공격을 피할 수 있습니다. 파밍은 주소가 맞아도 속으므로 요구하는 것이 이상한지 보세요.')],
  ['goal', '무엇이 깨졌나', sort('goals', '일어난 일에서 보안의 세 목표 가운데 무엇이 깨졌는지 고릅니다.', '여섯 일을 나누었습니다', '보면 안 되는 것을 보았으면 기밀성, 바뀌었으면 무결성, 쓸 수 없으면 가용성입니다.')]]);

function PleaSim() {
  const { value: plea, turn, fresh } = useFresh(firstPlea, () => randomPlea(Math.random)), steps = useMemo(() => pleaSteps(plea), [plea]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`게시판에 올라온 글 때문에 권리가 침해되었다고 합니다. ${plea.text}. 지워 달라고 할 때의 차례를 따라갑니다.`} end={{ title: '차례를 모두 밟았습니다', text: '요청하기 전에 글의 주소와 화면을 저장해 두세요. 피해를 입은 사람의 권리와 글쓴이의 표현의 자유를 함께 살피려고 만든 차례입니다.' }}
    draw={at => <ol className="cs-codes cs-numbered">{['침해된 사실을 밝혀 요청', '제공자가 살피고 조치', '두 사람에게 알림', '임시조치는 30일 이내', '분쟁 조정이나 재판'].map((name, i) => <li key={name} data-past={i < at || undefined} aria-current={i === at ? 'step' : undefined}><span>{name}</span>{i < at && <span className="cs-goes">{steps[i].options[steps[i].right].label}</span>}</li>)}</ol>} />;
}
const CyberSims = modes([['plea', '글 지워 달라고 하기', PleaSim], ['sign', '과의존 살피기', sort('signs', '모습을 읽고 과의존의 세 요인 가운데 어느 것인지 고릅니다.', '여섯 모습을 나누었습니다', '누구나 한두 가지는 겪습니다. 스스로 조절하기 어렵고 생활에 문제가 이어지면 믿을 만한 사람이나 상담 기관에 이야기하세요.')]]);

function FairSim() {
  const { value: it, turn, fresh } = useFresh(firstFair, () => randomFair(Math.random)), steps = useMemo(() => fairSteps(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="채용을 돕는 인공지능이 자격이 있는 사람을 얼마나 뽑았는지 집단마다 재어 봅니다." end={{ title: rateOf(it.a) === rateOf(it.b) ? '이 기준에서는 차이가 없습니다' : '합치면 보이지 않던 차이를 찾았습니다', text: '사람이 많은 집단의 결과가 전체를 끌고 갑니다. 그래서 공정성은 집단마다 따로 재어야 합니다.' }}
    draw={at => <table className="cs-grid"><thead><tr><th scope="col">집단</th><th scope="col">자격 있음</th><th scope="col">뽑음</th><th scope="col">비율</th></tr></thead><tbody>{([['가', it.a], ['나', it.b], ['합계', [it.a[0] + it.b[0], it.a[1] + it.b[1]]]] as const).map(([name, pair], i) => <tr key={name} data-lit={i === at || at > 2 && i < 2 || undefined}><td>{name}</td><td>{pair[0]}</td><td>{pair[1]}</td><td><b>{i < at ? `${Math.round(rateOf(pair))}%` : '?'}</b></td></tr>)}</tbody></table>} />;
}
const MachineSims = modes([['value', '어떤 가치일까', sort('values', '인공지능에 던지는 물음입니다. 어떤 가치를 묻는지 고릅니다.', '여섯 물음을 나누었습니다', '가치끼리 부딪히기도 합니다. 까닭을 자세히 보여 주려다 개인정보가 드러날 수도 있습니다.')], ['fair', '집단마다 재기', FairSim]]);

export const csSims: Record<string, ComponentType> = { 'IE-01': SocietySims, 'IE-02': RightSims, 'IE-03': LicenseSims, 'IE-04': PrivacySims, 'IE-05': SafeSims, 'IE-06': CyberSims, 'IE-07': MachineSims };
