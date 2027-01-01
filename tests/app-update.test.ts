// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { UpdateBar } from '../src/components/UpdateBar';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { createUpdates, type UpdateState } from '../src/utils/appUpdate';
import { leavePlace, takePlace } from '../src/utils/returnPlace';
import { appVersion, versionText } from '../src/version';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
const worker = (state: string) => Object.assign(new EventTarget(), { state }), turn = (target: ReturnType<typeof worker>, state: string) => { target.state = state; target.dispatchEvent(new Event('statechange')); };
/** 이미 쓰던 앱. first면 처음 설치한 앱이다. */
function setup({ first = false, waiting, installing, memory = sessionStorage, now = () => 0 }: { first?: boolean; waiting?: ReturnType<typeof worker>; installing?: ReturnType<typeof worker>; memory?: Storage | undefined; now?: () => number } = {}) {
  const container = Object.assign(new EventTarget(), { controller: first ? null : {} }), reg = Object.assign(new EventTarget(), { waiting: waiting ?? null, installing: installing ?? null }), activate = vi.fn(async () => {}), reload = vi.fn(), seen: UpdateState[] = [];
  const updates = createUpdates({ container: container as any, activate, reload, memory, now }); updates.subscribe(() => seen.push(updates.get()));
  const arrive = () => { const next = worker('installing'); reg.installing = next; reg.dispatchEvent(new Event('updatefound')); return next; };
  return { updates, reg, container, activate, reload, seen, arrive, start: () => updates.start(reg as any), taken: () => container.dispatchEvent(new Event('controllerchange')) };
}
beforeEach(() => { sessionStorage.clear(); localStorage.clear(); });

describe('새 버전을 적용하는 때', () => {
  it('앱을 열고 아무것도 누르지 않았으면 다 받은 뒤 저절로 바꾼다', async () => {
    const app = setup(); app.start(); const next = app.arrive(); expect(app.updates.get()).toBe('getting'); expect(app.reload).not.toHaveBeenCalled();
    turn(next, 'installed'); await vi.waitFor(() => expect(app.reload).toHaveBeenCalledOnce()); expect(app.activate).toHaveBeenCalledWith(app.reg);
  });
  it('지난번에 받아 둔 것이 있으면 열자마자 바꾼다', async () => { const app = setup({ waiting: worker('installed') }); app.start(); await vi.waitFor(() => expect(app.reload).toHaveBeenCalledOnce()); });
  it('쓰는 중이면 알리기만 하고, 누르면 바꾼다', async () => {
    const app = setup(); app.start(); app.updates.touch(); turn(app.arrive(), 'installed'); await Promise.resolve(); expect(app.updates.get()).toBe('ready'); expect(app.activate).not.toHaveBeenCalled(); expect(app.reload).not.toHaveBeenCalled();
    await app.updates.apply(); expect(app.activate).toHaveBeenCalledOnce(); expect(app.reload).toHaveBeenCalledOnce();
  });
  it('처음 설치할 때는 새 버전이라고 하지 않는다', () => { const app = setup({ first: true, installing: worker('installing') }); app.start(); app.taken(); turn(app.reg.installing!, 'installed'); expect(app.seen).toEqual([]); expect(app.reload).not.toHaveBeenCalled(); });
  it('짧은 동안 두 번까지만 저절로 바꾼다', async () => {
    let clock = 1000; const open = async () => { const app = setup({ waiting: worker('installed'), now: () => clock }); app.start(); await new Promise(resolve => setTimeout(resolve)); return app.reload.mock.calls.length; };
    expect([await open(), await open(), await open()]).toEqual([1, 1, 0]); clock += 120001; expect(await open()).toBe(1);
  });
  it('바꾼 횟수를 셀 수 없으면 알리기만 한다', async () => {
    const broken = { getItem: () => null, setItem: () => { throw new Error('막힘'); } } as unknown as Storage; for (const memory of [broken]) { const app = setup({ waiting: worker('installed'), memory }); app.start(); await new Promise(resolve => setTimeout(resolve)); expect(app.reload).not.toHaveBeenCalled(); expect(app.updates.get()).toBe('ready'); }
  });
  it('받다가 실패하면 알리지 않고, 바꾸다 실패하면 다시 누를 수 있다', async () => {
    const app = setup(); app.start(); app.updates.touch(); turn(app.arrive(), 'redundant'); expect(app.seen).toEqual(['getting', 'none']);
    turn(app.arrive(), 'installed'); app.activate.mockRejectedValueOnce(new Error('시간 초과')); await expect(app.updates.apply()).rejects.toThrow('시간 초과'); expect(app.reload).not.toHaveBeenCalled(); await app.updates.apply(); expect(app.reload).toHaveBeenCalledOnce();
  });
  it('받은 비율을 전하고 모르는 말은 흘려듣는다', () => {
    const app = setup(); app.start(); app.arrive(); const say = (data: unknown) => app.container.dispatchEvent(Object.assign(new Event('message'), { data })), count = app.seen.length; say({ type: 'UPDATE_PROGRESS', percent: 40 }); expect(app.updates.percent()).toBe(40); expect(app.seen).toHaveLength(count + 1);
    for (const other of [undefined, { type: '다른 말', percent: 9 }, { type: 'UPDATE_PROGRESS', percent: '50' }, { type: 'UPDATE_PROGRESS', percent: 40 }]) say(other); expect(app.updates.percent()).toBe(40); expect(app.seen).toHaveLength(count + 1); app.arrive(); expect(app.updates.percent()).toBe(0);
  });
  it('다른 탭이 먼저 바꾸면 쓰던 탭에는 알리고, 직접 바꾸는 탭에는 알리지 않는다', async () => {
    const app = setup(); app.start(); app.updates.touch(); app.taken(); expect(app.updates.get()).toBe('replaced'); expect(app.reload).not.toHaveBeenCalled(); await app.updates.apply(); expect(app.activate).not.toHaveBeenCalled(); expect(app.reload).toHaveBeenCalledOnce();
    const own = setup(); own.start(); own.updates.hold(true); own.taken(); expect(own.updates.get()).toBe('none'); const idle = setup(); idle.start(); idle.taken(); expect(idle.reload).toHaveBeenCalledOnce();
  });
});

describe('지금 버전', () => {
  it('설정의 번호가 README의 단계와 같다', () => { expect(readFileSync('README.md', 'utf8')).toContain(`개발 ${appVersion.stage}단계 완료`); expect(appVersion.date).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(versionText()).toMatch(new RegExp(`^${appVersion.stage} \\(\\d{4}년 \\d{1,2}월 \\d{1,2}일\\)$`)); });
});

describe('보던 이론으로 돌아오기', () => {
  it('한 번만 꺼내고 모르는 값은 버린다', () => {
    leavePlace({ subjectId: 'OS', topicId: 'OS-03', tab: 'ask', sort: 'weight' }); expect(takePlace()).toMatchObject({ subjectId: 'OS', topicId: 'OS-03', tab: 'ask', sort: 'weight' }); expect(takePlace()).toBeUndefined();
    for (const text of ['null', '3', '{', '"글"']) { sessionStorage.setItem('code-studio-return', text); expect(takePlace()).toBeUndefined(); } sessionStorage.setItem('code-studio-return', '{"topicId":5,"tab":"?"}'); expect(takePlace()).toMatchObject({ topicId: undefined, tab: 'read' });
  });
});

describe('화면', () => {
  let root: Root, host: HTMLElement;
  const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), button = (name: string) => [...host.querySelectorAll('button')].find(el => text(el) === name || el.getAttribute('aria-label') === name)!, click = (el: HTMLElement) => act(async () => el.click());
  beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const bar = async (state: UpdateState, busy = false) => { const apply = vi.fn(async () => {}); await act(async () => root.render(React.createElement(UpdateBar, { state, busy, apply }))); return apply; };

  it('받아 둔 뒤에만 보이고, 실행 중에는 누를 수 없고, 닫으면 사라진다', async () => {
    for (const state of ['none', 'getting'] as const) { await bar(state); expect(host.textContent).toBe(''); }
    await bar('ready', true); expect(text(host)).toContain('실행이 끝나면'); expect(button('지금 적용').disabled).toBe(true);
    const apply = await bar('ready'); expect(text(host)).toContain('새 버전이 있습니다. 쓰던 파일과 기록은 그대로입니다.'); await click(button('지금 적용')); expect(apply).toHaveBeenCalledOnce();
    await click(button('새 버전 알림 닫기')); expect(host.textContent).toBe(''); await bar('replaced'); expect(text(host)).toContain('다른 탭에서');
  });
  it('누른 뒤에는 닫지 말라는 말과 받은 비율이 보인다', async () => {
    const show = (percent: number) => act(async () => root.render(React.createElement(UpdateBar, { state: 'getting', percent, working: true, busy: false, apply: async () => {} })));
    await show(0); expect(text(host)).toContain('새 버전으로 바꾸는 중입니다. 앱을 닫지 말고'); expect(host.querySelector('progress')!.hasAttribute('value')).toBe(false); expect(host.querySelector('button')).toBeNull(); await show(45); expect(text(host)).toContain('45%'); expect(host.querySelector('progress')!.value).toBe(45);
  });
  it('설정에 지금 버전이 보이고, 바꾸기 전에 보던 이론에서 다시 시작한다', async () => {
    const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session); leavePlace({ subjectId: 'OS', topicId: 'OS-03', tab: 'read' });
    const load = vi.spyOn(db, 'loadWorkspaceState'); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; });
    await vi.waitFor(async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); expect(text(host.querySelector('[data-guide-zone="cs"] h2'))).toContain('동기화와 교착 상태'); }, { timeout: 5000 }); expect(takePlace()).toBeUndefined();
    await click(button('설정 및 엔진 관리')); const version = host.querySelector('[data-guide="set-version"]'); expect(text(version)).toContain('지금 버전 ' + versionText()); expect(host.querySelectorAll('[data-guide="set-update"]')).toHaveLength(1);
  });
});
