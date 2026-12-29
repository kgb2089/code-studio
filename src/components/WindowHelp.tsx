import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { zoneElement } from '../help/measure';
import { helpWindow, type WindowId } from '../help/windows';
import { HelpGuide, type Start } from './HelpGuide';

const stay = (event: SyntheticEvent) => event.stopPropagation();
/** 창 밖에 그려 창의 단추 모양을 물려받지 않게 하고, 누른 것이 창으로 올라가지 않게 막는다. */
export function WindowHelp({ window, close, start }: { window: WindowId; close(): void; start?: Start }) {
  const zones = useMemo(() => [helpWindow(window)], [window]);
  return <div className="contents" onClick={stay} onKeyDown={stay} onPointerDown={stay}>{createPortal(<HelpGuide zones={zones} close={close} start={start} />, document.body)}</div>;
}

/** 찾은 설명이 창 안에 있을 때. 창이 열린 뒤에 띄워야 창보다 위에 놓인다. */
export function WindowLanding({ window, start, close, fail }: { window: WindowId; start: Start; close(): void; fail(): void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready) return;
    const from = Date.now(), timer = setInterval(() => {
      const box = zoneElement(helpWindow(window));
      if (box && (!(box instanceof HTMLDialogElement) || box.open)) setReady(true); else if (Date.now() - from > 8000) fail();
    }, 60);
    return () => clearInterval(timer);
  }, [ready, window, fail]);
  const leave = () => {
    close();
    // 열린 창의 물음표로 초점을 옮긴다. 창 밖의 단추로 돌아가면 키보드로 창을 쓸 수 없다.
    setTimeout(() => zoneElement(helpWindow(window))?.querySelector<HTMLElement>('button[aria-label="이 창의 사용법"]')?.focus({ preventScroll: true }), 60);
  };
  return ready ? <WindowHelp window={window} close={leave} start={start} /> : null;
}
