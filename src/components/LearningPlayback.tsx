import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useId, type KeyboardEvent, type Ref } from 'react';

interface Props {
  sliderRef: Ref<HTMLInputElement>;
  index: number;
  count: number;
  playing: boolean;
  speed: number;
  move: (index: number) => void;
  toggle: () => void;
  setSpeed: (ms: number) => void;
}

export function LearningPlayback({sliderRef, index, count, playing, speed, move, toggle, setSpeed}: Props) {
  const helpId = useId();
  const last = count - 1;
  const label = playing ? '일시정지' : '재생';

  // 키보드는 재생 버튼 묶음과 슬라이더에만 적용한다. 다른 입력과 선택 상자는 그대로 둔다.
  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey) return;
    const slider = event.target instanceof HTMLInputElement;
    switch (event.key) {
      case 'ArrowLeft': move(Math.max(0, index - 1)); break;
      case 'ArrowRight': move(Math.min(last, index + 1)); break;
      case 'Home': move(0); break;
      case 'End': move(last); break;
      case ' ':
        if (!slider) return; // 버튼의 기본 Space 동작 유지
        if (!event.repeat && count > 1) toggle();
        break;
      default: return;
    }
    event.preventDefault();
  }

  return <div className="learning-player ide-chrome border-t border-[var(--border-subtle)]">
    <div data-help="learn-play" className="learning-transport" role="group" aria-label="단계 재생 제어" onKeyDown={navigate}>
      <button type="button" aria-label="첫 단계" title="첫 단계 (Home)" onClick={() => move(0)}>
        <SkipBack size={17} />
      </button>
      <button type="button" aria-label="이전 단계" title="이전 단계 (←)" onClick={() => move(index - 1)}
        disabled={index === 0}><ChevronLeft size={20} /></button>
      <button type="button" className="learning-play" aria-label={label} title={label}
        onClick={toggle} disabled={count < 2}>
        {playing ? <Pause size={18} /> : <Play size={18} />}<span>{label}</span>
      </button>
      <button type="button" aria-label="다음 단계" title="다음 단계 (→)" onClick={() => move(index + 1)}
        disabled={index === last}><ChevronRight size={20} /></button>
      <button type="button" aria-label="마지막 단계" title="마지막 단계 (End)" onClick={() => move(last)}>
        <SkipForward size={17} />
      </button>
    </div>
    <div className="flex items-center gap-2">
      <input ref={sliderRef} aria-label="학습 단계 이동" type="range" min={0} max={last} value={index}
        aria-valuetext={`전체 ${count}단계 중 ${index + 1}단계`} aria-describedby={helpId} aria-keyshortcuts="ArrowLeft ArrowRight Home End Space"
        className="flex-1 min-w-0 cursor-pointer" disabled={count < 2}
        onPointerDown={() => { if (playing) move(index); }}
        onKeyDown={navigate} onChange={e => move(Number(e.target.value))} />
      <select aria-label="애니메이션 속도" value={speed} onChange={e => setSpeed(Number(e.target.value))}
        className="rounded-lg px-2 text-xs font-semibold bg-[var(--bg-elevated)]">
        <option value={1400}>0.5x</option>
        <option value={750}>1.0x</option>
        <option value={350}>2.0x</option>
        <option value={150}>4.0x</option>
      </select>
    </div>
    <p id={helpId} className="m-0 text-[11px] text-[var(--text-secondary)]">
      슬라이더에서 ← → 이동 · Home / End 처음과 끝 · Space 재생과 정지
    </p>
  </div>;
}
