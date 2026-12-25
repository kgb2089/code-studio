import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { checkEngineCacheStatus, downloadAndCacheEngine } from '../src/engines/engineManager';
import { updateAppShell } from '../src/utils/pwa';

const bytes = 'wasm';
const file = { path: 'engines/pyodide/abc/test.wasm', size: 4,
  sha256: createHash('sha256').update(bytes).digest('hex') };
const info = { name: '시험', version: '1', cacheName: 'engine-v2', files: [file], totalBytes: 4 };
let stored: Response | undefined;
let supported: boolean;
const fetchFile = vi.fn();
const put = vi.fn(async (_url: string, response: Response) => { stored = response; });

beforeEach(() => {
  stored = undefined;
  supported = true;
  vi.stubGlobal('__ENGINE_MANIFEST__', {engines:{python:info}});
  vi.stubGlobal('window', { location: { href: 'https://example.test/code-studio/' }, caches: {}, setTimeout, clearTimeout });
  vi.stubGlobal('caches', {open: async (key: string) => {
    expect(key).toBe('engine-v2:/code-studio/');
    return {put, match: async () => stored?.clone()};
  }});
  vi.stubGlobal('navigator', {serviceWorker:{controller:{
    postMessage: ({key}: {key:string}, [port]:MessagePort[]) => {
      port.postMessage(supported && key === 'engine-v2:/code-studio/');
      port.close();
    },
  }}});
  vi.stubGlobal('fetch', fetchFile);
  fetchFile.mockImplementation(async () => new Response(bytes));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.useRealTimers();
});

it('크기와 SHA-256을 검증한 후 저장하고 같은 버전은 다시 받지 않는다', async () => {
  expect((await downloadAndCacheEngine('python', vi.fn())).cached).toBe(true);
  expect(stored?.headers.get('Content-Type')).toBe('application/wasm');
  await downloadAndCacheEngine('python', vi.fn());
  expect(fetchFile).toHaveBeenCalledOnce();
  expect(put).toHaveBeenCalledOnce();
});
it.each(['wa','xxxx','wasmx'])('잘못된 재설치 응답 %s은 정상 캐시를 교체하지 않는다', async bad => {
  await downloadAndCacheEngine('python', vi.fn());
  fetchFile.mockResolvedValueOnce(new Response(bad));
  await expect(downloadAndCacheEngine('python', vi.fn(), true)).rejects.toThrow();
  expect(await stored!.text()).toBe(bytes);
  expect(put).toHaveBeenCalledOnce();
});
it('이전 워커가 제어하면 완료를 표시하지 않는다', async () => {
  await downloadAndCacheEngine('python', vi.fn());
  supported = false;
  expect((await checkEngineCacheStatus('python')).cached).toBe(false);
  await expect(downloadAndCacheEngine('python', vi.fn())).rejects.toThrow();
});
it('캐시가 없으면 다운로드 완료를 보고하지 않는다', async () => {
  vi.stubGlobal('window', {});
  const progress = vi.fn();
  await expect(downloadAndCacheEngine('python', progress)).rejects.toThrow();
  expect(progress).not.toHaveBeenCalled();
});
it('캐시 쓰기 실패 시 완료 상태를 반환하지 않는다', async () => {
  put.mockRejectedValueOnce(new Error('저장 한도'));
  await expect(downloadAndCacheEngine('python', vi.fn())).rejects.toThrow('저장 한도');
  expect((await checkEngineCacheStatus('python')).cached).toBe(false);
});
it.each(['activated','redundant','timeout'])('갱신 시 활성화를 기다린다 · %s', async state => {
  vi.useFakeTimers();
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  const next = Object.assign(new EventTarget(), {state:'installed',postMessage:vi.fn()});
  const job = updateAppShell({waiting:next} as unknown as ServiceWorkerRegistration);
  expect(next.postMessage).toHaveBeenCalledWith({type:'SKIP_WAITING'});
  if (state === 'timeout') vi.advanceTimersByTime(120000);
  else {
    next.state = state;
    next.dispatchEvent(new Event('statechange'));
  }
  if (state === 'activated') await expect(job).resolves.toBeUndefined();
  else await expect(job).rejects.toThrow();
  expect(vi.getTimerCount()).toBe(0);
});
