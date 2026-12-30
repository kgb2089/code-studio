import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { WalkStep } from '../learning/cs/walk';

const plain = 'exam-button', main = 'study-action px-4 font-semibold';

/** 처음에는 정해 둔 값으로, 그다음부터는 새 값으로 한다. */
export function useFresh<T>(first: T, make: () => T) { const [state, setState] = useState({ value: first, turn: 0 }); return { ...state, fresh: () => setState(old => ({ value: make(), turn: old.turn + 1 })) }; }
/** 여러 방법을 견주는 막대. 짧을수록 좋다. */
export function CsBars({ title, rows }: { title: string; rows: { name: string; value: number; text: string; on: boolean }[] }) {
  const most = Math.max(...rows.map(row => row.value), 1);
  return <section className="exam-stack"><h3>{title}</h3><ul className="cs-bars">{rows.map(row => <li key={row.name} data-on={row.on || undefined}><b>{row.name}</b><span aria-hidden><i style={{ width: `${row.value / most * 100}%` }} /></span><span>{row.text}</span></li>)}</ul></section>;
}
export function CsPick<T extends string>({ label, value, options, pick }: { label: string; value: T; options: readonly (readonly [T, string])[]; pick(next: T): void }) {
  return <div data-guide="cs-mode" role="group" aria-label={label} className="cs-pick">{options.map(([id, name]) => <button key={id} type="button" className={plain} aria-pressed={id === value} onClick={() => pick(id)}>{name}</button>)}</div>;
}

type Mode<T extends string> = readonly (readonly [T, string, () => ReactNode])[];
/** 해 볼 것을 고르는 단추와 고른 실습 */
export function CsModes<T extends string>({ all }: { all: Mode<T> }) {
  const [mode, setMode] = useState(all[0][0]), Found = all.find(([id]) => id === mode)![2];
  return <><CsPick<T> label="해 볼 것" value={mode} options={all.map(([id, name]) => [id, name] as const)} pick={setMode} /><Found /></>;
}
/** 다음에 일어날 일을 맞히며 나아간다. 그림은 과목마다 다르고 묻는 방법은 같다. */
export function CsWalk({ steps, draw, rule, end, fresh }: {
  steps: readonly WalkStep[];
  /** at은 지금까지 지나온 걸음의 수 */
  draw(at: number): ReactNode;
  rule: string;
  /** 모두 마친 뒤에 보여 줄 것 */
  end: { title: string; text: string; more?: ReactNode };
  /** 다른 값으로 다시 한다. */
  fresh(): void;
}) {
  const [at, setAt] = useState(0), [said, setSaid] = useState<{ right: boolean; text: string }>(), [missed, setMissed] = useState<ReadonlySet<number>>(new Set());
  const picture = useRef<HTMLDivElement>(null);
  // 좁은 화면에서 옆으로 긴 그림은 방금 채운 칸이 보이게 민다.
  useLayoutEffect(() => {
    for (const box of picture.current?.querySelectorAll<HTMLElement>('.cs-scroll') ?? []) {
      const spot = box.querySelector('[data-now]') ?? [...box.querySelectorAll('[data-stage]')].at(-1);
      if (spot && box.scrollWidth > box.clientWidth) box.scrollLeft += spot.getBoundingClientRect().right - box.getBoundingClientRect().right + 40;
    }
  }, [at]);
  const step = steps[at], go = (next: number, text?: string) => { setAt(next); setSaid(text ? { right: true, text } : undefined); };
  const pick = (i: number) => { if (i === step.right) go(at + 1, '맞습니다. ' + step.told); else { setMissed(old => new Set(old).add(at)); setSaid({ right: false, text: step.why(i) }); } };
  return <div className="cs-walk"><div className="cs-stage exam-stack"><p className="cs-text">{rule}</p><div ref={picture} data-guide="cs-draw" className="cs-draw">{draw(at)}</div>{!step && end.more}</div>
    <section data-guide="cs-guess" className="cs-side exam-stack">
      {step ? <><p className="cs-now">{step.now}</p><h3>{step.ask}</h3>
        <div className="cs-picks" data-long={step.options.some(option => option.label.length > 15) || undefined}>{step.options.map((option, i) => <button key={option.label} type="button" className={plain} onClick={() => pick(i)}><b>{option.label}</b>{option.note && <span>{option.note}</span>}</button>)}</div></>
        : <><p className="cs-now">모두 끝남</p><h3>{end.title}</h3><p className="cs-text">{end.text}</p><p className="cs-text">{steps.length}번 가운데 {steps.length - missed.size}번을 한 번에 맞혔습니다.</p></>}
      <p role="status" className="cs-said" data-right={said?.right}>{said?.text}</p>
      <progress max={steps.length} value={at} aria-label="지나온 걸음" />
      <div className="exam-row cs-steps"><button type="button" className={plain} disabled={!at} onClick={() => go(at - 1)}>이전</button>
        {step ? <button type="button" className={plain} onClick={() => { setMissed(old => new Set(old).add(at)); go(at + 1, step.told); }}>답 보고 넘기기</button> : <button type="button" className={main} onClick={() => { setMissed(new Set()); go(0); }}>처음부터</button>}
        <button data-guide="cs-fresh" type="button" className={plain} onClick={fresh}>다른 값으로</button></div>
    </section></div>;
}
