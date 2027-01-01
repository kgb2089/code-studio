// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement;
const zone = (name: string) => host.querySelector<HTMLElement>(`[data-help-zone="${name}"]`)!, label = (name: string) => host.querySelector<HTMLElement>(`[aria-label="${name}"]`)!, click = (el: HTMLElement) => act(async () => el.click()), size = (text: string) => parseInt(text) || 0;
async function mount(width: number, height: number) {
  vi.stubGlobal('innerWidth', width); vi.stubGlobal('innerHeight', height); const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session); const load = vi.spyOn(db, 'loadWorkspaceState');
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); if (!zone('right')) await click(label('시각화 패널 열기/닫기'));
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each([[440, 760, 182], [375, 480, 120], [440, 956, 190]])('휴대폰 %s×%s에서 세 칸을 모두 열어도 코드가 %spx는 남는다', async (width, height, least) => {
  await mount(width, height); const edit = zone('edit'), middle = edit.parentElement!; expect(size(edit.style.minHeight)).toBe(least); expect(size(zone('result').style.minHeight)).toBe(96); expect(zone('result').style.flexShrink).toBe('1');
  expect(size(middle.style.minHeight)).toBe(least + 96 + 12); expect(zone('right').className.split(' ')).toContain('shrink'); expect(zone('right').className).not.toContain('shrink-0');
  await click(label('패널 접기 (Cmd+J)') ?? host.querySelector('[title="패널 접기 (Cmd+J)"]')); expect(size(middle.style.minHeight)).toBe(least + 36); expect([zone('result').style.height, zone('result').style.flexShrink]).toEqual(['36px', '0']);
});
it('학습 화면을 넓게 펼치거나 iPad처럼 나란히 놓을 때는 크기를 건드리지 않는다', async () => {
  await mount(440, 760); await click(label('학습 모드')); expect(zone('right').className).toContain('shrink-0'); expect(zone('edit').parentElement!.style.minHeight).toBe('');
  await act(async () => root.unmount()); root = createRoot(host); await mount(1180, 820); expect(zone('edit').parentElement!.style.minHeight).toBe(''); expect(zone('right').className).toContain('shrink-0'); expect(zone('result').style.height).toBe('195px');
});
