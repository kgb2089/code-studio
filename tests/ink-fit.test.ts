// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { SheetView } from '../src/components/BookPage';
import { encodeStroke, paperWidth } from '../src/textbook/ink';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
/** jsdom은 크기를 재지 않으므로 화면의 폭과 종이의 높이를 정해 준다. */
it.each([[738, 738 / paperWidth], [677, 677 / paperWidth], [545, 545 / paperWidth], [352, 0.6], [1200, 1.2]])('화면 폭 %i에서 종이의 자리를 줄인 크기만큼만 차지한다', async (wide, scale) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(wide); vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400);
  const host = document.createElement('div'), root = createRoot(host); await act(async () => root.render(React.createElement(SheetView, { block: { id: 'a', type: 'text', text: '글', ink: [encodeStroke(0, 1, [{ x: 5, y: 5 }])] } })));
  const fit = host.querySelector<HTMLElement>('.ink-frame > .ink-fit')!, page = fit.querySelector<HTMLElement>('.ink-scale')!; expect(parseFloat(fit.style.width)).toBeCloseTo(paperWidth * scale, 3); expect(parseFloat(fit.style.height)).toBe(Math.ceil(400 * scale)); expect(page.style.width).toBe(paperWidth + 'px'); if (wide >= paperWidth * 0.6) expect(parseFloat(fit.style.width)).toBeLessThanOrEqual(wide + 0.001);
  await act(async () => root.unmount());
});
