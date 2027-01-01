import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { itemElements, measure, safeTop, zoneElement } from '../help/measure';
import { placeCard, type Rect } from '../help/place';
import { helpZones, type ZoneId } from '../help/topics';
import type { Tour, TourState } from '../help/tours';
import './tour.css';

const spot = (zoneId: ZoneId, at: string) => { const zone = helpZones.find(each => each.id === zoneId)!; return { ...zone, items: zone.items.filter(item => item.id === at) }; };
const eye = (): Rect => { const vv = window.visualViewport, top = vv ? Math.max(0, vv.offsetTop) : 0, gap = Math.max(0, safeTop() - top); return { x: 0, y: top + gap, w: vv?.width ?? innerWidth, h: (vv?.height ?? innerHeight) - gap }; };

/** 진짜 화면 위에 다음에 누를 곳을 가리킨다. 화면을 막지 않으므로 사용자가 직접 누른다. */
export function TourGuide({ tour, state, away, show, back, reset, finish }: {
  tour: Tour;
  state: Omit<TourState, 'taps'>;
  /** 연습 파일이 아닌 다른 파일을 보고 있다. */
  away: boolean;
  /** 가리킬 구역이 보이게 접어 둔 칸을 편다. */
  show(zone: ZoneId): void;
  back(): void;
  /** 연습 코드를 처음 내용으로 되돌린다. */
  reset(): void;
  finish(keep: boolean): void;
}) {
  const [at, setAt] = useState(0), [taps, setTaps] = useState(0), [leaving, setLeaving] = useState(false);
  const step = tour.steps[at], ended = !step, now: TourState = { ...state, taps };
  const from = useRef(now), card = useRef<HTMLElement>(null);
  const [place, setPlace] = useState<{ view: Rect; target?: Rect }>({ view: eye() }), [size, setSize] = useState({ w: 340, h: 200 });
  const done = !!step?.done?.(now, from.current) && !away, next = useRef(now); next.current = now;
  const go = useCallback((to: number) => { from.current = { ...next.current, taps: 0 }; setTaps(0); setAt(to); }, []);

  useLayoutEffect(() => { if (step && !away) show(step.zone); }, [step, away, show]);
  // 누르는 단계는 해내면 잠깐 보여 주고 넘어간다. 글을 쓰는 단계는 다 쓸 때까지 기다린다.
  useEffect(() => {
    if (!done || step?.write || leaving) return;
    const timer = window.setTimeout(() => go(at + 1), 700);
    return () => clearTimeout(timer);
  }, [done, step, at, go, leaving]);
  useEffect(() => {
    if (!step) return;
    const press = (event: MouseEvent) => { if ((event.target as Element | null)?.closest?.(`[data-help="${step.at}"]`)) setTaps(count => count + 1); };
    document.addEventListener('click', press, true);
    return () => document.removeEventListener('click', press, true);
  }, [step]);

  const scrolled = useRef(-1);
  const look = useCallback(() => {
    const view = eye(), zone = step && spot(step.zone, step.at), found = zone && measure(zone, view).spots[0];
    if (found && !found.rect && scrolled.current !== at) {
      scrolled.current = at;
      const box = zoneElement(zone); itemElements(found.item, zone, box!)[0]?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    }
    const target = found?.rect;
    setPlace(old => JSON.stringify(old) === JSON.stringify({ view, target }) ? old : { view, target });
  }, [step, at]);
  useLayoutEffect(() => {
    look();
    const timer = window.setInterval(look, 250);
    addEventListener('resize', look); addEventListener('scroll', look, true);
    return () => { clearInterval(timer); removeEventListener('resize', look); removeEventListener('scroll', look, true); };
  }, [look]);
  useLayoutEffect(() => { const w = card.current?.offsetWidth || 340, h = card.current?.offsetHeight || 200; setSize(old => old.w === w && old.h === h ? old : { w, h }); });

  const { view, target } = place, asking = ended || leaving, ring = !asking && !away ? target : undefined, room = target && { x: target.x - 12, y: target.y - 12, w: target.w + 24, h: target.h + 24 };
  const seat = asking || away ? { x: Math.max(10, (view.w - size.w) / 2), y: view.y + Math.max(10, (view.h - size.h) / 2) } : placeCard(size, view, room, [], room);
  // 편집기처럼 큰 자리는 글이 시작하는 위쪽을 비워 둔다.
  const wide = ring && ring.w * ring.h > view.w * view.h * 0.2 && seat.x < ring.x + ring.w && seat.x + size.w > ring.x && seat.y < ring.y + ring.h && seat.y + size.h > ring.y;
  const y = wide ? view.y + view.h - size.h - 10 : seat.y, failed = !!step?.done && state.result?.ok === false && state.result !== from.current.result && !done && !state.running;

  return <div className="tour" data-tight={view.h < 460 || undefined}>
    {ring && <div aria-hidden className="tour-ring" style={{ left: ring.x - 4, top: ring.y - 4, width: ring.w + 8, height: ring.h + 8 }} />}
    <section ref={card} role="region" aria-label="따라 하기" className="tour-card" style={{ left: seat.x, top: y }}>
      {asking ? <>
        <h2 tabIndex={-1} ref={el => { el?.focus({ preventScroll: true }); }}>{ended ? '다 해냈습니다' : '여기까지 할까요?'}</h2>
        <p>{ended ? `‘${tour.title}’를 마쳤습니다. ` : ''}{tour.code !== undefined ? '연습 폴더를 지우면 하던 파일로 돌아갑니다. 남겨 두면 이어서 고쳐 볼 수 있습니다.' : '하던 화면으로 돌아가거나, 지금 화면을 그대로 쓸 수 있습니다.'}</p>
        <div className="tour-move" data-column><button type="button" className="tour-next" onClick={() => finish(false)}>{tour.code !== undefined ? '연습을 지우고 돌아가기' : '하던 화면으로 돌아가기'}</button>
          <button type="button" onClick={() => finish(true)}>{tour.code !== undefined ? '연습 폴더 남겨 두기' : '이 화면에 남기'}</button>
          {!ended && <button type="button" onClick={() => setLeaving(false)}>계속하기</button>}</div>
      </> : away ? <>
        <h2>다른 파일을 열었습니다</h2><p>따라 하기는 연습 파일에서 이어집니다.</p>
        <div className="tour-move"><button type="button" onClick={() => setLeaving(true)}>그만하기</button><button type="button" className="tour-next" onClick={back}>연습 파일로</button></div>
      </> : <>
        <header><small>{tour.title} · {at + 1}/{tour.steps.length}</small><button type="button" aria-label="따라 하기 그만하기" onClick={() => setLeaving(true)}><X size={18} aria-hidden /></button></header>
        <div aria-live="polite"><h2>{done && <Check size={20} aria-label="했습니다" />}{step.title}</h2><p>{step.text}</p>
          {failed && <p className="tour-note">오류가 났습니다. 인터넷 연결을 확인하거나, 연습 코드를 처음으로 되돌리고 다시 실행하세요.</p>}</div>
        <div className="tour-move">{at > 0 && <button type="button" onClick={() => go(at - 1)}>이전</button>}
          {failed && <button type="button" onClick={reset}>코드 되돌리기</button>}
          <button type="button" className={!step.done || done ? 'tour-next' : undefined} onClick={() => go(at + 1)}>{!step.done || done ? '다음' : '건너뛰기'}</button></div>
      </>}
    </section>
  </div>;
}
