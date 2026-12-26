import { RangeSet, StateEffect, StateField, type Extension, type Transaction } from '@codemirror/state';
import { EditorView, GutterMarker, gutter, lineNumbers } from '@codemirror/view';
import type { BreakStop } from '../engines/breakCondition';

class StopMarker extends GutterMarker {
  constructor(private conditional: boolean) { super(); }
  eq(other: StopMarker) { return other.conditional === this.conditional; }
  toDOM() {
    const dot = document.createElement('span');
    dot.className = 'cm-stop-dot' + (this.conditional ? ' cm-stop-if' : '');
    return dot;
  }
}
const marker = new StopMarker(false);
const conditionalMarker = new StopMarker(true);

/** 화면 밖에서 정한 중단점으로 바꾼다. */
export const setStops = StateEffect.define<readonly BreakStop[]>();
const toggleStop = StateEffect.define<number>();
interface Placed { from: number; condition?: string }

// 줄 번호가 아니라 줄이 시작하는 위치를 기억해 위에서 줄이 늘거나 줄어도 같은 코드를 따라간다. 조건도 함께 옮긴다.
const stopField = StateField.define<readonly Placed[]>({
  create: () => [],
  update(stops, tr) {
    const { doc } = tr.state;
    /** 두 줄이 합쳐지면 앞의 중단점 하나만 남긴다. */
    const settle = (placed: Placed[]) => placed.sort((a, b) => a.from - b.from).filter((stop, i, all) => !i || all[i - 1].from !== stop.from);
    if (tr.docChanged && stops.length) {
      stops = settle(stops.map(stop => ({ ...stop, from: doc.lineAt(Math.min(tr.changes.mapPos(stop.from, 1), doc.length)).from })));
    }
    for (const effect of tr.effects) {
      if (effect.is(setStops)) {
        stops = settle(effect.value.filter(({ line }) => line >= 1 && line <= doc.lines).map(({ line, condition }) => ({ from: doc.line(line).from, condition })));
      } else if (effect.is(toggleStop)) {
        const { from } = doc.lineAt(effect.value);
        stops = stops.some(stop => stop.from === from) ? stops.filter(stop => stop.from !== from) : settle([...stops, { from }]);
      }
    }
    return stops;
  },
});

export const changesStops = (tr: Transaction) => tr.docChanged || tr.effects.some(effect => effect.is(toggleStop));
export const readStops = (view: EditorView): BreakStop[] => view.state.field(stopField).map(({ from, condition }) =>
  ({ line: view.state.doc.lineAt(from).number, ...(condition ? { condition } : {}) }));
/** 두 목록이 같은지 비교할 때 쓴다. */
export const stopsKey = (stops: readonly BreakStop[]) => JSON.stringify(stops.map(({ line, condition }) => [line, condition ?? '']));
export const toggleStopAt = (view: EditorView, pos: number) => view.dispatch({ effects: toggleStop.of(pos) });

/** 조건을 적을 줄을 돌려준다. 중단점이 없으면 먼저 만든다. */
export function ensureStopAt(view: EditorView, pos: number): number {
  const { from, number } = view.state.doc.lineAt(pos);
  if (!view.state.field(stopField).some(stop => stop.from === from)) toggleStopAt(view, from);
  return number;
}

/** 줄 번호와 그 왼쪽을 누르면 중단점을 켜고 끈다. 손가락으로도 누르기 쉽게 두 칸을 모두 쓴다. 마우스 오른쪽 버튼은 조건을 연다. */
export function stopGutter(enabled: () => boolean, editCondition: (line: number) => void): Extension {
  const click = (view: EditorView, line: { from: number }) => {
    if (!enabled()) return false;
    toggleStopAt(view, line.from);
    return true;
  };
  const contextmenu = (view: EditorView, line: { from: number }, event: Event) => {
    if (!enabled()) return false;
    event.preventDefault();
    editCondition(ensureStopAt(view, line.from));
    return true;
  };
  return [
    stopField,
    gutter({
      class: 'cm-stop-gutter',
      markers: view => RangeSet.of(view.state.field(stopField).map(({ from, condition }) => (condition ? conditionalMarker : marker).range(from))),
      initialSpacer: () => marker,
      domEventHandlers: { click, contextmenu },
    }),
    lineNumbers({ domEventHandlers: { click, contextmenu } }),
  ];
}
