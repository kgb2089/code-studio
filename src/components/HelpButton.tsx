import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CircleHelp } from 'lucide-react';
import type { WindowId } from '../help/windows';
import { LoadFailed } from './ExamBar';

const WindowHelp = lazy(() => import('./WindowHelp').then(module => ({ default: module.WindowHelp }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="사용법" close={close}>사용법을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 쓰던 내용은 그대로 있습니다.</LoadFailed> })));

/** 따로 열리는 창의 머리말에 놓는 단추. 그 창에서 지금 보이는 것을 설명한다. */
export function HelpButton({ window }: { window: WindowId }) {
  const [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null), opened = useRef(false);
  // 설명이 완전히 닫힌 뒤에 옮겨야 Safari에서도 초점이 단추로 돌아온다.
  useEffect(() => { if (!open && opened.current) button.current?.focus({ preventScroll: true }); opened.current = open; }, [open]);
  return <>
    <button ref={button} type="button" aria-label="이 창의 사용법" title="이 창의 사용법" className="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]" onClick={() => setOpen(true)}><CircleHelp size={19} aria-hidden /></button>
    {open && <Suspense fallback={null}><WindowHelp window={window} close={() => setOpen(false)} /></Suspense>}
  </>;
}
