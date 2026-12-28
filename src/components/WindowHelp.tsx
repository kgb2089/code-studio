import { useMemo, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { helpWindow, type WindowId } from '../help/windows';
import { HelpGuide } from './HelpGuide';

const stay = (event: SyntheticEvent) => event.stopPropagation();
/** 창 밖에 그려 창의 단추 모양을 물려받지 않게 하고, 누른 것이 창으로 올라가지 않게 막는다. */
export function WindowHelp({ window, close }: { window: WindowId; close(): void }) {
  const zones = useMemo(() => [helpWindow(window)], [window]);
  return <div className="contents" onClick={stay} onKeyDown={stay} onPointerDown={stay}>{createPortal(<HelpGuide zones={zones} close={close} />, document.body)}</div>;
}
