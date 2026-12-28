import { CornerDownLeft } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { InputEntry } from '../types/ide';

/** 실행 중인 프로그램의 지금까지 출력과 보낸 입력. 끝나면 사라지고 실행 결과로 바뀐다. */
export interface LiveRun {
  stdout: string;
  stderr: string;
  inputs: InputEntry[];
  /** 지금 입력을 기다리고 있다. */
  waiting: boolean;
}

/** 출력 사이에 보낸 입력을 끼워 터미널에서 본 순서대로 보여 준다. */
export function Transcript({ stdout, inputs }: { stdout: string; inputs: readonly InputEntry[] }) {
  const parts: ReactNode[] = [];
  let from = 0;
  inputs.forEach(({ at, text }, i) => {
    parts.push(stdout.slice(from, at),
      <span key={i} data-input className="font-bold text-[var(--accent)]"><span className="sr-only">입력 </span>{text ?? '(입력 끝)\n'}</span>);
    from = Math.max(from, at);
  });
  return <>{parts}{stdout.slice(from)}</>;
}

/** 보낸 입력을 표준 입력 탭에 적을 수 있는 글로 바꾼다. */
export const joinInputs = (inputs: readonly InputEntry[]) => inputs.map(entry => entry.text ?? '').join('');

export function LiveInput({ live, onSend }: { live: LiveRun; onSend: (text: string | null) => void }) {
  const [value, setValue] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (live.waiting) box.current?.focus({ preventScroll: true });
    end.current?.scrollIntoView?.({ block: 'end' });
  }, [live]);

  const send = () => {
    if (!live.waiting) return;
    onSend(value.endsWith('\n') ? value : value + '\n');
    setValue('');
    // 버튼을 눌러도 화면 키보드가 내려가지 않게 한다.
    box.current?.focus({ preventScroll: true });
  };
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div data-help="result-body" className="scroll-pane selectable-text min-h-0 flex-1 p-3 font-mono text-xs space-y-2">
        <pre aria-label="지금까지의 출력" className="whitespace-pre-wrap break-words m-0 text-[var(--text-primary)]"><Transcript {...live} /></pre>
        {live.stderr && <pre aria-label="지금까지의 표준 오류" className="whitespace-pre-wrap break-words m-0 text-rose-300">{live.stderr}</pre>}
        <div ref={end} />
      </div>
      <form data-help="input-live" className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-root)] p-2 space-y-1.5"
        onSubmit={event => { event.preventDefault(); send(); }}>
        <p role="status" className="text-xs text-[var(--text-secondary)]">
          {live.waiting ? '입력을 기다립니다. 그동안 시간 제한은 멈춥니다.' : '입력을 보냈습니다. 실행을 이어 갑니다.'}
        </p>
        <div className="flex items-end gap-1.5">
          {/* 글자가 16px보다 작으면 iPad가 화면을 확대한다. */}
          <textarea ref={box} rows={Math.min(4, value.split('\n').length)} value={value} onChange={event => setValue(event.target.value)}
            aria-label="프로그램에 보낼 입력" placeholder="입력" spellCheck={false} autoCapitalize="off" autoCorrect="off" enterKeyHint="send"
            onKeyDown={event => {
              // 한글을 조합하는 중의 Enter는 글자를 확정할 뿐이다. Safari는 이때 keyCode 229를 보낸다.
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
              event.preventDefault();
              send();
            }}
            className="selectable-text min-h-11 min-w-0 flex-1 resize-none rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none" />
          <button type="submit" disabled={!live.waiting} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-emerald-500 px-3 text-xs font-bold text-slate-950 disabled:opacity-50">
            <CornerDownLeft className="h-4 w-4" />보내기
          </button>
          <button type="button" disabled={!live.waiting} onClick={() => onSend(null)}
            className="min-h-11 shrink-0 rounded-lg border border-[var(--border-strong)] px-2.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50">
            입력 끝
          </button>
        </div>
      </form>
    </div>
  );
}
