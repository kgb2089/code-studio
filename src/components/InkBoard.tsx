import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Eraser, Hand, Redo2, Undo2 } from 'lucide-react';
import { encodeStroke, inkColors, inkWidth, paperWidth, pathOf, thin, touches, type Point, type Stroke } from '../textbook/ink';
import { strokeAttrs } from '../textbook/page';
import type { Block, Textbook } from '../textbook/records';
import { SheetView } from './BookPage';

interface Props {
  book: Textbook;
  /** 처음에 보일 조각 */
  start?: string;
  /** 필기를 바꾼다. 바꿀 수 없으면 까닭을 돌려준다. */
  change(id: string, ink: readonly Stroke[]): string | undefined;
  addSheet(): void;
  done(): void;
}
interface Change { id: string; before: readonly Stroke[]; after: readonly Stroke[] }
interface Live { id: string; pointer: number; touch: boolean; sheet: HTMLElement; path: SVGPathElement; points: Point[]; erase: boolean; left: readonly Stroke[] }
const sizes = ['가늘게', '보통', '굵게'], plain = 'exam-button';
const none: readonly Stroke[] = [];
/** 마지막에 고른 도구. 화면을 닫았다가 다시 열어도 이어진다. */
let last = { color: 0, size: 1, finger: false };

/**
 * 펜과 손가락을 나누어 받는다. 펜은 쓰고, 손가락은 화면을 넘긴다.
 * iPad에서 펜으로 그으면 화면도 함께 넘어가므로, 펜이 닿은 터치만 막는다.
 */
export function InkBoard({ book, start, change, addSheet, done }: Props) {
  const scroller = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), board = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState(last.color), [size, setSize] = useState(last.size), [erase, setErase] = useState(false), [finger, setFinger] = useState(last.finger);
  const [past, setPast] = useState<Change[]>([]), [future, setFuture] = useState<Change[]>([]), [erasing, setErasing] = useState<{ id: string; ink: readonly Stroke[] }>();
  const [message, setMessage] = useState('');
  last = { color, size, finger };
  const inkOf = (id: string) => book.blocks.find(block => block.id === id)?.ink ?? none;
  const commit = (id: string, after: readonly Stroke[]) => {
    const before = inkOf(id), reason = change(id, after);
    setMessage(reason ?? '');
    if (!reason) { setPast(old => [...old.slice(-99), { id, before, after }]); setFuture([]); }
  };
  const step = (from: Change[], back: boolean) => {
    const item = from[from.length - 1];
    if (!item) return;
    // 다른 화면에서 지운 조각이면 건너뛴다.
    if (book.blocks.some(block => block.id === item.id)) { const reason = change(item.id, back ? item.before : item.after); if (reason) { setMessage(reason); return; } }
    setMessage('');
    if (back) { setPast(from.slice(0, -1)); setFuture(old => [...old, item]); } else { setFuture(from.slice(0, -1)); setPast(old => [...old, item]); }
  };
  const now = useRef({ color, size, erase, finger, inkOf, commit });
  now.current = { color, size, erase, finger, inkOf, commit };

  // 열자마자 Cmd+Z를 쓸 수 있게 한다.
  useEffect(() => board.current?.focus({ preventScroll: true }), []);
  useLayoutEffect(() => {
    if (start) page.current?.querySelector(`[data-ink="${start}"]`)?.scrollIntoView?.({ block: 'start' });
  }, [start, book.blocks.length]);

  const listen = useCallback((host: HTMLElement) => {
    let live: Live | undefined;
    const fingers = new Map<number, number>();
    const place = (event: { clientX: number; clientY: number }, sheet: HTMLElement): Point => {
      const box = sheet.getBoundingClientRect(), scale = box.width / paperWidth || 1, high = box.height / scale || Infinity;
      const inside = (value: number, limit: number) => Math.max(-4, Math.min(limit + 4, value));
      return { x: inside((event.clientX - box.left) / scale, paperWidth), y: inside((event.clientY - box.top) / scale, high) };
    };
    const paint = ({ path, points }: Live) => {
      const { color, size } = now.current, attrs = strokeAttrs(color, size, pathOf(points));
      for (const [name, value] of Object.entries(attrs)) path.setAttribute(name, String(value));
    };
    const wipe = () => { live?.path.removeAttribute('d'); live = undefined; };
    const rub = (from: Point, to: Point) => {
      const left = live!.left.filter(stroke => !touches(stroke, from, to));
      if (left.length !== live!.left.length) { live!.left = left; setErasing({ id: live!.id, ink: left }); }
    };
    const cancel = () => { if (live?.erase) setErasing(undefined); wipe(); };
    const down = (event: PointerEvent) => {
      const touch = event.pointerType === 'touch';
      if (touch) {
        fingers.set(event.pointerId, event.clientY);
        if (!now.current.finger) { if (!live) setMessage(old => old || '손가락은 화면을 넘깁니다. 손가락으로 쓰려면 위의 ‘손가락’을 켜세요.'); return; }
        // 두 손가락이면 쓰던 획을 버리고 화면을 넘긴다.
        if (fingers.size > 1) { if (live?.touch) cancel(); return; }
      }
      const area = (event.target as Element).closest<HTMLElement>('[data-ink]');
      if (!area || (event.pointerType === 'mouse' && event.button !== 0) || (live && !(live.touch && !touch))) return;
      if (live) cancel();
      setMessage('');
      // 펜을 쓰면 손바닥이 닿아도 쓰이지 않게 손가락 쓰기를 끈다.
      if (event.pointerType === 'pen' && now.current.finger) setFinger(false);
      event.preventDefault();
      try { area.setPointerCapture(event.pointerId); } catch { /* 이미 뗀 펜 */ }
      const sheet = area.querySelector<HTMLElement>('.bk-sheet')!, id = area.dataset.ink!, point = place(event, sheet);
      live = { id, pointer: event.pointerId, touch, sheet, path: area.querySelector<SVGPathElement>('[data-live]')!, points: [point], erase: now.current.erase || event.button === 5 || (event.buttons & 32) > 0, left: now.current.inkOf(id) };
      if (live.erase) rub(point, point); else paint(live);
    };
    const move = (event: PointerEvent) => {
      const before = fingers.get(event.pointerId);
      if (before !== undefined) {
        fingers.set(event.pointerId, event.clientY);
        if (now.current.finger && fingers.size > 1 && scroller.current) { scroller.current.scrollTop -= (event.clientY - before) / fingers.size; return; }
      }
      if (live?.pointer !== event.pointerId) return;
      const events = event.getCoalescedEvents?.() ?? [];
      for (const item of events.length ? events : [event]) {
        const point = place(item, live.sheet), old = live.points[live.points.length - 1];
        if (live.erase) rub(old, point);
        live.points.push(point);
      }
      if (!live.erase) paint(live);
    };
    const finish = (event: PointerEvent) => {
      fingers.delete(event.pointerId);
      if (live?.pointer !== event.pointerId) return;
      const { id, points, erase, left, touch } = live;
      // 화면을 넘기느라 끊긴 손가락은 버리고, 끊긴 펜은 쓴 곳까지 남긴다.
      if (event.type === 'pointercancel' && touch) { cancel(); return; }
      const { color, size, inkOf, commit } = now.current;
      flushSync(() => {
        if (erase) { setErasing(undefined); if (left !== inkOf(id)) commit(id, left); }
        else commit(id, [...inkOf(id), encodeStroke(color, size, thin(points))]);
      });
      wipe();
    };
    const hold = (event: TouchEvent) => {
      if (!event.cancelable || !(event.target as Element).closest('[data-ink]')) return;
      const stylus = [...event.changedTouches].some(touch => (touch as Touch & { touchType?: string }).touchType === 'stylus');
      if (stylus || now.current.finger || (live && !live.touch)) event.preventDefault();
    };
    const stay = (event: Event) => event.preventDefault();
    host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move); host.addEventListener('pointerup', finish); host.addEventListener('pointercancel', finish);
    host.addEventListener('touchstart', hold, { passive: false }); host.addEventListener('touchmove', hold, { passive: false }); host.addEventListener('contextmenu', stay); host.addEventListener('dragstart', stay);
    return () => {
      host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', finish); host.removeEventListener('pointercancel', finish);
      host.removeEventListener('touchstart', hold); host.removeEventListener('touchmove', hold); host.removeEventListener('contextmenu', stay); host.removeEventListener('dragstart', stay);
    };
  }, []);
  useEffect(() => listen(page.current!), [listen]);
  const blocks = useMemo(() => !erasing ? book.blocks : book.blocks.map(block => block.id === erasing.id ? { ...block, ink: [...erasing.ink] } as Block : block), [book.blocks, erasing]);

  return <div ref={board} tabIndex={-1} style={{ outline: 'none' }} className="ink-board" onKeyDown={event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) step(future, false); else step(past, true); }
  }}>
    <div className="ink-tools" role="toolbar" aria-label="필기 도구">
      <div data-guide="ink-color" role="group" aria-label="색">{inkColors.map((name, i) => <button key={name} type="button" className={plain} aria-label={name} title={name} aria-pressed={!erase && color === i} onClick={() => { setColor(i); setErase(false); }}><i className={`ink-dot ink-dot${i}`} /></button>)}
        <button data-guide="ink-erase" type="button" className={plain} aria-label="지우개" title="지우개" aria-pressed={erase} onClick={() => setErase(!erase)}><Eraser size={18} aria-hidden /></button></div>
      <div data-guide="ink-size" role="group" aria-label="굵기">{sizes.map((name, i) => <button key={name} type="button" className={plain} aria-label={name} title={name} aria-pressed={size === i} onClick={() => setSize(i)}><i className="ink-line" style={{ height: inkWidth(0, i) * 1.5 }} /></button>)}</div>
      <div data-guide="ink-undo" role="group" aria-label="고침"><button type="button" className={plain} aria-label="되돌리기" disabled={!past.length} onClick={() => step(past, true)}><Undo2 size={18} aria-hidden /></button>
        <button type="button" className={plain} aria-label="다시 하기" disabled={!future.length} onClick={() => step(future, false)}><Redo2 size={18} aria-hidden /></button></div>
      <button data-guide="ink-finger" type="button" className={plain} aria-pressed={finger} title="펜이 없을 때 손가락으로 씁니다" onClick={() => { setFinger(!finger); setMessage(finger ? '' : '한 손가락으로 쓰고 두 손가락으로 화면을 넘깁니다.'); }}><Hand size={16} aria-hidden className="inline" /> 손가락</button>
      <button data-guide="ink-done" type="button" className="study-action px-4 font-semibold" onClick={done}>완료</button></div>
    <p role="status" className="ink-message">{message || (erase ? '지울 획 위를 지나가세요. 닿은 획이 통째로 지워집니다.' : '펜이나 마우스로 쓰세요. 쓰는 대로 저장됩니다.')}</p>
    <div ref={scroller} className="study-body scroll-pane exam-body">
      <div data-guide="ink-paper" ref={page} className="bk-page ink-page">{blocks.map(block => <SheetView key={block.id} block={block} writing />)}</div>
      <div className="exam-row"><button data-guide="ink-sheet" type="button" className={plain} onClick={addSheet}>빈 필기장 더하기</button></div></div>
  </div>;
}
