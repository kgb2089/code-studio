import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { itemElements, measure, safeTop, zoneElement, type AnyZone, type Layout } from '../help/measure';
import { placeCard, placeMarks, type Rect } from '../help/place';
import { helpZones, type HelpItem } from '../help/topics';
import './help.css';

/** 찾아서 온 설명. 화면에 없으면 어떻게 하면 나오는지 알려 준다. */
export interface Start { zone: string; item: HelpItem; need?: string }
interface Props<Id extends string> {
  close(): void;
  start?: Start;
  /** 사용법 찾기를 연다. */
  find?(): void;
  /** 아래 막대에 놓을 구역. 따로 열리는 창은 하나뿐이다. */
  zones?: readonly (AnyZone & { id: Id })[];
  /** 구역이 보이도록 접어 둔 목록이나 패널을 편다. 닫을 때 처음 모습으로 돌아간다. */
  show?(zone: Id): void;
  /** 오른쪽 패널은 연 기능에 따라 이름이 다르다. */
  names?: Partial<Record<Id, string>>;
}
const inside = ({ x, y, w, h }: Rect, at: { x: number; y: number }) => at.x >= x && at.x <= x + w && at.y >= y && at.y <= y + h;

/** 실제 화면 위에 번호를 붙이고, 고른 번호의 단추를 설명한다. */
export function HelpGuide<Id extends string>({ close, zones = helpZones as unknown as readonly (AnyZone & { id: Id })[], show, names, start, find }: Props<Id>) {
  const dialog = useRef<HTMLDialogElement>(null), card = useRef<HTMLElement>(null), nav = useRef<HTMLElement>(null);
  const [zoneId, setZoneId] = useState<Id>((start?.zone as Id | undefined) ?? zones[0].id), [itemId, setItemId] = useState<string | undefined>(start?.item.id), [layout, setLayout] = useState<Layout>({ spots: [] });
  const [size, setSize] = useState({ w: 340, h: 260 }), [view, setView] = useState<Rect>({ x: 0, y: 0, w: innerWidth, h: innerHeight }), [navHeight, setNavHeight] = useState(72);
  const zone = zones.find(each => each.id === zoneId)!, place0 = layout.spots.findIndex(spot => spot.item.id === itemId);
  const lost = !!start && zoneId === start.zone && itemId === start.item.id && place0 < 0, index = lost ? -1 : Math.max(0, place0), current = lost ? { item: start.item, rect: undefined } : layout.spots[index];
  // 받는 중인 화면이 뜰 시간을 준 다음에 없다고 말한다.
  const [waited, setWaited] = useState(false);
  useEffect(() => { if (!start) return; const timer = window.setTimeout(() => setWaited(true), 900); return () => clearTimeout(timer); }, [start]);
  const above = zoneId === 'state';
  // 뒤로 넘어간 구역에서는 마지막 번호부터 보여 준다.
  const fromEnd = useRef(false), scrolled = useRef<string>(undefined);

  const look = useCallback(() => {
    const next = { x: 0, y: 0, w: innerWidth, h: innerHeight };
    setView(old => old.w === next.w && old.h === next.h ? old : next);
    setLayout(old => { const now = measure(zone, next); return JSON.stringify(old) === JSON.stringify(now) ? old : now; });
  }, [zone]);
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => { show?.(zoneId); }, [zoneId, show]);
  useLayoutEffect(() => {
    look();
    // 패널이 펴지거나 재생이 이어지면 단추의 자리가 바뀐다.
    const timer = window.setInterval(look, 250), frame = requestAnimationFrame(look);
    addEventListener('resize', look); addEventListener('scroll', look, true);
    return () => { clearInterval(timer); cancelAnimationFrame(frame); removeEventListener('resize', look); removeEventListener('scroll', look, true); };
  }, [look]);
  useLayoutEffect(() => {
    if (!layout.spots.length) return;
    if (fromEnd.current) { fromEnd.current = false; setItemId(layout.spots.at(-1)!.item.id); return; }
    const chosen = layout.spots.find(spot => spot.item.id === itemId);
    if (!chosen || chosen.rect || scrolled.current === itemId) return;
    // 아래쪽에 있어 보이지 않으면 한 번만 끌어올린다.
    scrolled.current = itemId; const box = zoneElement(zone); (box && itemElements(chosen.item, zone, box)[0])?.scrollIntoView?.({ block: 'center', inline: 'nearest' }); look();
  }, [layout, itemId, zone, look]);
  useLayoutEffect(() => {
    const w = card.current?.offsetWidth || 340, h = card.current?.offsetHeight || 260; setSize(old => old.w === w && old.h === h ? old : { w, h });
    // 홈 막대나 상태 표시줄을 피해 옮겨진 만큼도 뺀다.
    const box = nav.current!.getBoundingClientRect(), next = Math.max(64, Math.round(above ? box.bottom : view.h - box.top) + 8); setNavHeight(old => old === next ? old : next);
  }, [current, view, above]);
  useEffect(() => { card.current?.focus({ preventScroll: true }); }, []);

  const top = safeTop(), open: Rect = { ...view, y: above ? navHeight : top, h: view.h - navHeight - (above ? 0 : top) };
  const marks = useMemo(() => layout.zone ? placeMarks(layout.zone, layout.spots.map(spot => spot.rect), open) : [], [layout, open.y, open.h, open.w]);
  const at = placeCard(size, open, current?.rect, marks, layout.zone, marks[index]);
  const pick = (id: string) => { scrolled.current = undefined; setItemId(id); };
  const enter = (id: Id, item?: string) => { scrolled.current = undefined; setLayout({ spots: [] }); setZoneId(id); setItemId(item); };
  const move = (step: 1 | -1) => {
    const next = layout.spots[index + step]; if (next) { pick(next.item.id); return; }
    if (zones.length < 2) { const end = step > 0 ? layout.spots[0] : layout.spots.at(-1); if (end) pick(end.item.id); return; }
    const order = zones.map(each => each.id), to = order[(order.indexOf(zoneId) + step + order.length) % order.length];
    fromEnd.current = step < 0; enter(to);
  };
  /** 번호 대신 단추를 바로 눌러도 설명한다. */
  const touch = (point: { x: number; y: number }) => {
    for (const each of [zone, ...zones.filter(other => other !== zone)]) {
      const found = measure(each, view).spots.filter(spot => spot.rect && inside(spot.rect, point)).sort((a, b) => a.rect!.w * a.rect!.h - b.rect!.w * b.rect!.h)[0];
      if (found) { if (each === zone) pick(found.item.id); else enter(each.id, found.item.id); return; }
    }
  };
  const frame = layout.zone, name = names?.[zoneId] ?? zone.name;

  return <dialog ref={dialog} aria-label="사용법" className="help" onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}
    onClick={event => { if ((event.target as Element).closest('button, .help-card, .help-zones')) return; touch({ x: event.clientX, y: event.clientY }); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1); }
      else if (event.ctrlKey || event.metaKey) event.preventDefault();
    }}>
    <div aria-hidden className="help-light" data-empty={!frame || undefined} style={frame && { left: frame.x + 2, top: frame.y + 2, width: Math.max(0, frame.w - 4), height: Math.max(0, frame.h - 4) }} />
    {current?.rect && <div aria-hidden className="help-now" style={{ left: current.rect.x - 3, top: current.rect.y - 3, width: current.rect.w + 6, height: current.rect.h + 6 }} />}
    <svg aria-hidden className="help-lines" width={view.w} height={view.h}>{marks.map((mark, i) => mark?.to && <line key={layout.spots[i].item.id} x1={mark.x} y1={mark.y} x2={mark.to.x} y2={mark.to.y} data-on={i === index || undefined} />)}</svg>
    {marks.map((mark, i) => mark && <button key={layout.spots[i].item.id} type="button" className="help-mark" aria-pressed={i === index} aria-label={`${i + 1}번 ${layout.spots[i].item.name}`} style={{ left: mark.x, top: mark.y }} onClick={() => pick(layout.spots[i].item.id)}><span>{i + 1}</span></button>)}
    <section ref={card} tabIndex={-1} className="help-card" aria-live="polite" style={{ left: at.x, top: at.y }}>
      {current ? <><h2>{!lost && <span aria-hidden>{index + 1}</span>}{current.item.name}</h2>
        <p>{current.item.what}</p><p className="help-when"><b>이럴 때 쓰세요</b>{current.item.when}</p>{lost && waited && <p className="help-need"><b>지금 화면에는 없습니다</b>{start.need ?? '화면이 넓거나 보여 줄 내용이 있을 때 나옵니다.'}</p>}</>
        : <><h2>{name}</h2><p>지금은 화면에 보이지 않는 구역입니다. 다른 구역을 고르세요.</p></>}
      <div className="help-move"><small>{current && !lost ? `${name} ${index + 1} / ${layout.spots.length}` : ''}</small>
        <button type="button" onClick={() => move(-1)}>이전</button><button type="button" className="help-next" onClick={() => move(1)}>다음</button></div></section>
    <nav ref={nav} aria-label="설명할 구역" className="help-zones" data-above={above || undefined}><div>
      {zones.length < 2 ? <p>{name}<small>번호를 누르면 설명이 바뀝니다.</small></p> : zones.map(each => <button key={each.id} type="button" aria-pressed={each.id === zoneId} onClick={event => { event.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'center' }); enter(each.id); }}>{names?.[each.id] ?? each.name}</button>)}</div>
      {find && <button type="button" aria-label="사용법 찾기" onClick={find}><Search size={18} aria-hidden /><span>찾기 · 따라 하기</span></button>}
      <button type="button" aria-label="사용법 닫기" onClick={close}><X size={18} aria-hidden /><span>닫기</span></button></nav>
  </dialog>;
}
