// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import path from 'node:path';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EditorView } from '@codemirror/view';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import * as backup from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import type { Language } from '../src/types/ide';

// jsdom의 Worker 통신만 대체한다. 앱의 제어기와 두 워커의 실제 실행·추적 코드를 거친다.
// 이 테스트에서는 한 번에 한 요청만 보낸다.
type Handler = (event: { data: unknown }) => Promise<void>;
const handlers = new Map<Language, Handler>();
let receiver: LocalWorker;
class LocalWorker {
  language: Language;
  onmessage?: (event: { data: unknown }) => void;
  constructor(url: URL) {
    this.language = url.pathname.endsWith('/python.worker.ts') ? 'python' : 'c';
  }
  postMessage(message: object) {
    receiver = this;
    void handlers.get(this.language)!({ data: { ...structuredClone(message), baseUrl: path.resolve('node_modules') } });
  }
  terminate() {}
}
const channel = {
  onmessage: undefined as Handler | undefined,
  postMessage(data: unknown) { receiver.onmessage?.({ data: structuredClone(data) }); },
};

beforeAll(async () => {
  vi.stubGlobal('self', channel);
  await import('../src/workers/python.worker');
  handlers.set('python', channel.onmessage!);
  await import('../src/workers/c.worker');
  handlers.set('c', channel.onmessage!);
  vi.unstubAllGlobals();
});
let root: Root;
let host: HTMLDivElement;
const button = (label: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim().startsWith(label))!;
const view = () => EditorView.findFromDOM(host.querySelector('.cm-content')!)!;
const settle = async () => { await (await db.getDB()).get('meta','session'); };
async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(settle);
}
async function edit(text: string) {
  const editor = view();
  await act(async () => editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: text } }));
  expect(editor.state.doc.toString()).toBe(text);
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('self', channel);
  vi.stubGlobal('Worker', LocalWorker);
  // Vite는 테스트에서 워커 URL을 루트 상대 주소로 변환한다.
  vi.stubGlobal('URL', class extends URL {
    constructor(url: string, base = window.location.href) { super(url, base); }
  });
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: {
    python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' },
  } });
  vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  localStorage.clear();
  host = document.createElement('div');
  document.body.appendChild(host);
});
afterEach(async () => {
  vi.useRealTimers();
  if (root) await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const cases = [
  { id: 'pos', name: '양수', input: '12\n', expectedOutput: '36' },
  { id: 'neg', name: '음수', input: '-3\n', expectedOutput: '-9' },
  { id: 'zero', name: '틀린 기대값', input: '0\n', expectedOutput: '1' },
];
const programs = {
  python: 'n = int(input())\nresult = n * 3\nprint(result)\n',
  c: '#include <stdio.h>\nint main(void) {\n int n = 0;\n scanf("%d", &n);\n int result = n * 3;\n printf("%d\\n", result);\n return 0;\n}\n',
};
for (const language of ['python', 'c'] as const) {
  it.each([['v1',1], ['v2',1], ['v1',36], ['v2',36]] as const)(
    '%s · 폴더 %i개 · '+language+' 편집·저장·실행·추적·채점과 복원 후 재실행', async (version,depth) => {
    const { projects, files, session } = createInitialData();
    const active = files[language === 'python' ? 0 : 1];
    const folder = { ...active, type: 'folder' as const, id: 'dir', name: 'src', content: '' };
    const decoy = { ...active, id: 'other', content: '동명 파일' };
    const folders = [folder];
    for (let i = 1; i < depth; i++) {
      folders.push({...folder, id:'sub'+i, name:'sub', parentId:folders[i-1].id});
    }
    const entryPath = 'src/' + 'sub/'.repeat(depth-1) + active.name;
    const nodes = [{ ...active, parentId: folders.at(-1)!.id, content: '변경 전' }, decoy, ...folders];
    Object.assign(session, { activeFileId: active.id, openFileIds: [active.id], recentFileIds: [active.id],
      language, stdin: '14\n', testCases: cases });
    await db.replaceWorkspaceInDB([projects[0]], nodes, DEFAULT_SETTINGS, session);
    await mount();
    await edit(programs[language]);
    const save = vi.spyOn(db, 'saveFileNode');
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { ctrlKey: true, key: 's', cancelable: true }));
      await save.mock.results.at(-1)!.value;
      await settle();
    });
    expect(host.textContent).toContain(active.name + ' 저장 완료');
    await act(async () => {
      expect((await (await db.getDB()).get('files', active.id))?.content).toBe(programs[language]);
    });
    expect(db.loadWorkspaceSnapshotSync()!.files.find(f => f.id === active.id)?.content).toBe(programs[language]);

    const run = vi.spyOn(RuntimeController.prototype, 'runCode');
    const trace = vi.spyOn(RuntimeController.prototype, 'traceCode');
    async function checkExecution(expected = 42) {
      await act(async () => {
        button('실행').click();
        const result = await run.mock.results.at(-1)!.value;
        expect(result, result.stderr).toMatchObject({ok:true, stdout:expected+'\n'});
      });
      expect(run.mock.lastCall![0]).toMatchObject({filename:entryPath, language,
        files: {[active.name]:decoy.content, [entryPath]:programs[language]}});
      expect(host.textContent).toContain(String(expected));
      await act(async () => {
        button('실행 추적').click();
        const result = await trace.mock.results.at(-1)!.value;
        expect(result, result.stderr).toMatchObject({ok:true, stdout:expected+'\n'});
        expect(result.steps.length).toBeGreaterThan(1);
      });
      await act(async () => button('테스트 케이스').click());
      const first = run.mock.calls.length;
      await act(async () => {
        button('전체 실행 및 채점').click();
        for (let i = 0; i < cases.length; i++) {
          await vi.waitFor(() => expect(run.mock.calls.length).toBeGreaterThan(first+i));
          await run.mock.results[first+i].value;
        }
      });
      expect(run.mock.calls.slice(first).map(([p]) => p.stdin)).toEqual(cases.map(tc => tc.input));
      expect(host.textContent?.match(/PASS ·/g)).toHaveLength(2);
      expect(host.textContent?.match(/FAIL ·/g)).toHaveLength(1);
    }
    await checkExecution();

    let blob!: Blob;
    // 다음 테스트에서 URL 모의가 교체되기 전에 다운로드 정리까지 확인한다.
    URL.createObjectURL = (data: Blob | MediaSource) => {
      blob = data as Blob;
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      return 'blob:backup';
    };
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const settings = () => act(async () => host.querySelector<HTMLButtonElement>('[aria-label="설정 및 엔진 관리"]')!.click());
    await settings();
    if (version === 'v2') {
      const write = vi.spyOn(backup, 'exportAllProjectsAsZip');
      await act(async () => {
        button('전체 백업 (ZIP)').click();
        await write.mock.results[0].value;
      });
    } else {
      const saved = db.loadWorkspaceSnapshotSync()!;
      await act(async () => backup.exportAllProjectsAsZip(saved.projects, saved.files));
    }
    await act(async () => { vi.advanceTimersByTime(5000); });
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:backup');
    vi.useRealTimers();
    const file = new File([blob], '학습.zip');
    await act(async () => {
      const imported = await backup.importBackupZip(file);
      if (imported.kind !== 'all') throw Error('전체 백업 누락');
      expect(!!imported.extras).toBe(version === 'v2');
      expect(imported.files.find(f => f.id === active.id)?.content).toBe(programs[language]);
    });
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="설정 닫기"]')!.click());
    await edit('복원 직전의 수정');
    await act(async () => button('표준 입력').click());
    await act(async () => {
      const field = host.querySelector<HTMLTextAreaElement>('textarea[placeholder^="예:"]')!;
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, '-7\n');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(settle);
    await settings();
    const input = host.querySelector<HTMLInputElement>('input[accept=".zip,application/zip"]')!;
    Object.defineProperty(input, 'files', { configurable:true, value:[file] });
    const read = vi.spyOn(backup, 'importBackupZip');
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles:true }));
      await read.mock.results[0].value;
    });
    const restore = vi.spyOn(db, 'replaceWorkspaceInDB');
    await act(async () => {
      button('복원하기').click();
      expect(await restore.mock.results[0].value).toEqual({ localStorage:true, indexedDB:true });
    });
    await act(settle);
    expect(view().state.doc.toString()).toBe(programs[language]);
    await act(async () => root.unmount());
    await mount();
    expect(view().state.doc.toString()).toBe(programs[language]);
    const saved = db.loadWorkspaceSnapshotSync()!;
    // v1은 현재 입력을 유지하며 v2는 백업한 입력을 되살린다.
    expect(saved.session).toMatchObject({ activeFileId: active.id, stdin: version === 'v1' ? '-7\n' : '14\n', language, testCases: cases });
    expect(saved.files.find(f => f.id === decoy.id)?.content).toBe(decoy.content);
    await act(async () => {
      const previous = backup.parseWorkspace((await db.readBeforeRestore())!);
      expect(previous.files.find(f => f.id === active.id)?.content).toBe('복원 직전의 수정');
      expect(previous.extras?.session.stdin).toBe('-7\n');
    });
    await checkExecution(version === 'v1' ? -21 : 42);
    expect(trace).toHaveBeenCalledTimes(2);
    expect(run).toHaveBeenCalledTimes(8);
  });
}
