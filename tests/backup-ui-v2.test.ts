// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import JSZip from 'jszip';
import * as db from '../src/storage/db';
import * as backup from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode } from '../src/types/ide';
import { RuntimeController } from '../src/engines/runtimeController';
import App from '../src/App';
import { daySummary, emptyDaily, localDay, shiftDay } from '../src/learning/daily';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => {
  editor = props;
  return null;
} }));

let root: Root;
let host: HTMLElement;
const button = (text: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim() === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const settings = () => click(host.querySelector<HTMLButtonElement>('[aria-label="설정 및 엔진 관리"]')!);
const read = () => db.loadWorkspaceSnapshotSync()!;
const settle = async () => { await (await db.getDB()).get('meta', 'session'); };
const replace = async () => {
  const spy = vi.spyOn(db, 'replaceWorkspaceInDB');
  await act(async () => {
    button('복원하기').click();
    await spy.mock.results.at(-1)!.value;
  });
  await act(settle);
};
const mount = async () => {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(settle);
};
async function upload(raw?: string) {
  const zip = new JSZip();
  if (raw) zip.file('code-studio-workspace.json', raw);
  else zip.file('src/연습.py', 'print(42)');
  const file = new File([await zip.generateAsync({ type: 'blob' })], '새 프로젝트.zip');
  const input = host.querySelector<HTMLInputElement>('input[accept=".zip,application/zip"]')!;
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  const spy = vi.spyOn(backup, 'importBackupZip');
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await Promise.allSettled([spy.mock.results.at(-1)!.value]);
  });
}

function payload() {
  const { projects, files, session } = createInitialData();
  projects[0].name = '복원 대상';
  files[1].content = 'int x = 8;';
  return {
    format: 'code-studio-all-v2', exportedAt: new Date().toISOString(), projects, files,
    settings: { ...DEFAULT_SETTINGS, autoSave: false, theme: 'light', fontSize: 18 },
    session: { ...session, stdin: '8', language: 'c', activeFileId: files[1].id,
      testCases: [{id:'검사', name:'빈 출력', input:'0', expectedOutput:'', skipOutputCheck:false}] },
    layout: { sidebarOpen: false, rightPanelOpen: false, bottomCollapsed: true,
      sidebarWidth: 260, rightPanelWidth: 380, bottomHeight: 160, portraitVizHeight: 330 },
  };
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  const data = createInitialData();
  data.files[0].content = '원본';
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session);
  host = document.createElement('div');
  document.body.appendChild(host);
  await mount();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('검색과 파일 내용 미리보기 후 취소하면 작업 공간과 이전 자동 사본을 변경하지 않는다', async () => {
  await settings();
  const before = read();
  const saved = await db.readBeforeRestore();
  await upload(JSON.stringify(payload()));
  const dialog = host.querySelector('dialog')!;
  expect(dialog.textContent).toContain('복원 대상');
  const input = dialog.querySelector('input')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'main.c');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(dialog.textContent).not.toContain('main.py');
  await click(dialog.querySelector<HTMLButtonElement>('[aria-expanded]')!);
  expect(dialog.querySelector('pre')?.textContent).toBe('int x = 8;');
  await click(button('취소'));
  expect(read()).toEqual(before);
  expect(await db.readBeforeRestore()).toBe(saved);
});

it('설정과 입력, 테스트, 배치, 열린 파일을 복원하고 다시 연 뒤 직전 편집으로 되돌린다', async () => {
  const data = payload();
  await settings();
  await upload(JSON.stringify(data));
  await act(async () => editor.onChangeContent(editor.activeFile.id, '확인 직전 입력'));
  await replace();
  expect(editor.activeFile.content).toBe('int x = 8;');
  expect(read()).toMatchObject({ settings: data.settings, session: data.session, layout: data.layout });
  await act(async () => root.unmount());
  await mount();
  expect(read()).toMatchObject({ settings: data.settings, session: data.session, layout: data.layout });
  await settings();
  const spy = vi.spyOn(db, 'readBeforeRestore');
  await act(async () => {
    button('복원 전 사본 열기').click();
    await spy.mock.results[0].value;
  });
  expect(host.querySelector('dialog')?.textContent).toContain('복원 전 사본');
  await replace();
  expect(editor.activeFile.content).toBe('확인 직전 입력');
  expect(read().settings).toEqual(DEFAULT_SETTINGS);
  expect(backup.parseWorkspace((await db.readBeforeRestore())!).extras?.session.stdin).toBe('8');
});

it('손상된 v2의 확인 창과 저장을 차단한다', async () => {
  await settings();
  const data = payload();
  data.layout.bottomHeight = -1;
  await upload(JSON.stringify(data));
  expect(host.textContent).toContain('화면 배치가 올바르지 않습니다');
  expect(button('복원하기')).toBeUndefined();
  expect(editor.activeFile.content).toBe('원본');
});

it('일반 소스 ZIP은 미리보기 확인 뒤 기존 프로젝트를 유지하며 추가한다', async () => {
  await settings();
  const count = read().projects.length;
  await upload();
  expect(host.querySelector('dialog')?.textContent).toContain('src/연습.py');
  expect(read().projects.length).toBe(count);
  const spy = vi.spyOn(db, 'saveProjectFiles');
  await act(async () => {
    button('프로젝트 추가').click();
    await spy.mock.results[0].value;
  });
  await act(settle);
  expect(read().projects.length).toBe(count + 1);
  expect(read().files.some(f => f.content === '원본')).toBe(true);
  expect(editor.activeFile.content).toBe('print(42)');
});

it('테스트가 없는 v2를 복원하고 다시 열어도 임의의 테스트가 추가되지 않는다', async () => {
  await settings();
  const data = payload();
  data.session.testCases = [];
  await upload(JSON.stringify(data));
  await replace();
  expect(read().session.testCases).toEqual([]);
  await act(async () => root.unmount());
  await mount();
  expect(read().session.testCases).toEqual([]);
});

it('손상된 자동 사본은 검증을 거쳐 교체 전에 중단한다', async () => {
  await settings();
  const spy = vi.spyOn(db, 'readBeforeRestore').mockResolvedValueOnce('{"format":"알 수 없음"}');
  const original = read();
  await act(async () => {
    button('복원 전 사본 열기').click();
    await spy.mock.results[0].value;
  });
  expect(button('복원하기')).toBeUndefined();
  expect(host.textContent).toContain('지원하지 않는 전체 백업 형식');
  expect(read()).toEqual(original);
});

it('이전 v1을 가져와도 현재 설정, 입력, 테스트와 배치를 유지한다', async () => {
  const data = payload();
  await settings();
  await upload(JSON.stringify(data));
  await replace();
  await settings();
  const original = createInitialData();
  await upload(JSON.stringify({ format:'code-studio-all-v1', exportedAt: data.exportedAt,
    projects: original.projects, files: original.files }));
  expect(host.querySelector('dialog')?.textContent).toContain('유지합니다');
  await replace();
  expect(read()).toMatchObject({ settings: data.settings, layout: data.layout,
    session: { stdin: data.session.stdin, testCases: data.session.testCases } });
  expect(editor.activeFile.content).toBe(original.files[0].content);
});

it.each(['v1','v2'])('%s 복원 후 오프라인 그래프 비교와 재시작에서 작업 자료를 유지한다', async version => {
  const data = payload();
  await settings();
  await upload(JSON.stringify(version === 'v2' ? data : {
    format: 'code-studio-all-v1', exportedAt: data.exportedAt, projects: data.projects, files: data.files,
  }));
  await replace();
  const {projects, files, settings: prefs, session} = read();
  const preserved = {projects, files, settings: prefs, session};
  const saved = await db.readBeforeRestore();
  await click(button('학습 모드'));
  const menu = host.querySelector<HTMLSelectElement>('select[aria-label="학습 주제 선택"]')!;
  await act(async () => {
    menu.value = 'algo-dfs';
    menu.dispatchEvent(new Event('change', {bubbles:true}));
  });
  await click(host.querySelector<HTMLElement>('section[aria-label="그래프 탐색 비교"]')!.closest('details')!.querySelector('summary')!);
  await click(button('큰 번호부터'));
  await click(host.querySelector<HTMLButtonElement>('[aria-label="BFS 목표 발견 단계"]')!);
  expect(host.textContent).toContain('목표 5 · 0 → 2 → 5');
  await act(settle);
  expect(read()).toMatchObject(preserved);
  const layout = read().layout;
  await act(async () => root.unmount());
  await mount();
  expect(read()).toMatchObject({...preserved, layout});
  expect(await db.readBeforeRestore()).toEqual(saved);
});

it.each(['v1','v2'])('%s 복원 뒤 진단을 확인해도 해설이 저장되거나 작업 자료가 바뀌지 않는다',async version=>{
  const data = payload();
  await settings();
  await upload(JSON.stringify(version === 'v2' ? data : {
    format:'code-studio-all-v1', exportedAt:data.exportedAt, projects:data.projects, files:data.files,
  }));
  await replace();
  const {projects,files,settings:prefs,session}=read();
  const before={projects,files,settings:prefs,session};
  const recovery=await db.readBeforeRestore();
  const language=editor.activeFile.name.endsWith('.c') ? 'c' : 'python';
  const message=language==='c' ? "expected ';' after expression" : 'IndexError: list index out of range';
  vi.spyOn(RuntimeController.prototype,'runCode').mockResolvedValue({
    language,ok:false,stdout:'',stderr:message,exitCode:1,executionTimeMs:3,
    terminatedReason:language==='c'?'compile_error':'runtime_error',
    diagnostics:[{file:editor.activeFile.name,line:1,column:1,severity:'error',message}],
  });
  await click(button('실행'));
  const summary=[...host.querySelectorAll('summary')].find(el=>el.textContent?.includes('오류 해설'))!;
  await click(summary);
  expect(summary.closest('details')?.open).toBe(true);
  await act(settle);
  expect(read()).toMatchObject(before);
  expect(JSON.stringify(read())).not.toContain(message);
  await act(async()=>root.unmount());
  await mount();
  expect(read()).toMatchObject(before);
  expect(host.textContent).not.toContain('오류 해설');
  expect(await db.readBeforeRestore()).toEqual(recovery);
});

const learningButton = (label:string) => host.querySelector<HTMLButtonElement>('button[aria-label="'+label+'"]')!;
const learningIndex = () => host.querySelector<HTMLInputElement>('[aria-label="학습 단계 이동"]')!.value;
const learningField = () => host.querySelector<HTMLInputElement>('.learning-input input')!;
const resizeLearning = (width:number) => act(async()=>{
  vi.stubGlobal('innerWidth',width);
  window.dispatchEvent(new Event('resize'));
});

it.each([320,390,520,768,959,960,1024])('창 너비 %i에서 학습을 열고 테마·전체 화면과 창 너비를 바꿔도 입력과 단계를 유지한다',async width=>{
  await resizeLearning(width);
  await click(button('학습 모드'));
  expect(learningButton('학습 모드').getAttribute('aria-pressed')).toBe('true');
  if(width < 960) expect(host.querySelector('aside')).toBeNull();
  await click(learningButton('다음 단계'));
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(learningField(),'8, 2, 5');
    learningField().dispatchEvent(new Event('input',{bubbles:true}));
  });
  const theme = document.documentElement.classList.contains('light');
  await click(learningButton('다크/라이트 테마 전환'));
  expect(document.documentElement.classList.contains('light')).toBe(!theme);
  await click(learningButton('학습 패널 전체 화면'));
  expect(learningIndex()).toBe('1');
  await resizeLearning(width<768 ? 1024 : 390);
  await click(learningButton('전체 화면 종료'));
  expect(learningIndex()).toBe('1');
  expect(learningField().value).toBe('8, 2, 5');
  await click(button('적용'));
  expect(learningIndex()).toBe('0');
  expect(learningField().value).toBe('8, 2, 5');
});

it.each(['v1','v2'])('%s 복원 뒤 입력·단계 조작은 편집기를 실행하지 않고 재시작 후 작업 자료를 유지한다',async version=>{
  const data=payload();
  await settings();
  await upload(JSON.stringify(version==='v2' ? data : {
    format:'code-studio-all-v1',exportedAt:data.exportedAt,projects:data.projects,files:data.files,
  }));
  await replace();
  const {projects,files,settings:prefs,session}=read();
  const recovery=await db.readBeforeRestore();
  const run=vi.spyOn(RuntimeController.prototype,'runCode');
  const trace=vi.spyOn(RuntimeController.prototype,'traceCode');
  await click(button('학습 모드'));
  await click(learningButton('다음 단계'));
  for(const mod of [{ctrlKey:true},{metaKey:true,shiftKey:true}]){
    await act(async()=>{
      learningField().dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'Enter',...mod}));
    });
  }
  expect(run).not.toHaveBeenCalled();
  expect(trace).not.toHaveBeenCalled();
  expect(learningIndex()).toBe('1');
  await click(learningButton('마지막 단계'));
  await act(settle);
  expect(read()).toMatchObject({projects,files,settings:prefs,session});
  const layout=read().layout;
  await act(async()=>root.unmount());
  await mount();
  expect(read()).toMatchObject({projects,files,settings:prefs,session,layout});
  expect(await db.readBeforeRestore()).toEqual(recovery);
});

async function restorePathFixture(mode: 'duplicate'|'tree') {
  const data = payload();
  data.layout.sidebarOpen = true;
  data.layout.bottomCollapsed = false;
  const folder = { ...data.files[1], type:'folder' as const, id:'root', parentId:null, name:'위쪽', content:'' };
  if (mode === 'tree') data.files.push(folder,
    {...folder,id:'branch',parentId:'root',name:'가지'}, {...folder,id:'leaf',parentId:'branch',name:'잎'},
    {...folder,id:'safe',name:'다른 위치'});
  else data.files.push({...data.files[1],id:'duplicate',content:'또 다른 본문'});
  await settings();
  await upload(JSON.stringify(data));
  await replace();
}

it.each(['실행','실행 추적','전체 실행 및 채점'])('동일 경로 복원 후 %s 요청을 안전하게 멈춘다',async action=>{
  await restorePathFixture('duplicate');
  const before = read().files;
  const run = vi.spyOn(RuntimeController.prototype,'runCode');
  const trace = vi.spyOn(RuntimeController.prototype,'traceCode');
  if (action === '전체 실행 및 채점') await click(button('테스트 케이스'));
  await click(button(action));
  expect(host.textContent).toContain('같은 경로가 겹칩니다');
  expect(run).not.toHaveBeenCalled();
  expect(trace).not.toHaveBeenCalled();
  expect(button('실행').disabled).toBe(false);
  expect(read().files).toEqual(before);
});

it('중복 경로의 단일 ZIP은 성공 안내와 다운로드 없이 전체 백업을 안내한다', async()=>{
  await restorePathFixture('duplicate');
  const before = read().files;
  const download = vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  await click(button('프로젝트'));
  await click(host.querySelector<HTMLButtonElement>('button[title="ZIP 백업 다운로드"]')!);
  expect(host.textContent).toContain('설정에서 전체 백업 (ZIP)을 시도하세요');
  expect(host.textContent).not.toContain('ZIP 다운로드를 요청했습니다');
  expect(download).not.toHaveBeenCalled();
  expect(read().files).toEqual(before);
});

it('폴더 이동 창은 자신과 모든 자손을 제외하고 최상위와 다른 폴더를 남긴다', async()=>{
  await restorePathFixture('tree');
  const row = [...host.querySelectorAll('aside span')].find(el=>el.textContent==='위쪽')!.parentElement!.parentElement!;
  await click(row.querySelector<HTMLButtonElement>('button[title="폴더 이동"]')!);
  const options = [...host.querySelectorAll('[role=dialog] button span')].map(el=>el.textContent);
  expect(options).toContain('프로젝트 루트 (최상위)');
  expect(options).toContain('다른 위치');
  for(const label of ['위쪽','가지','잎']) expect(options).not.toContain(label);
  await click(button('다른 위치'));
  await act(settle);
  expect(read().files.find(f=>f.id==='root')?.parentId).toBe('safe');
});

it.each(['main','main.py','../main.py'])('새 파일 이름 %s의 자동 확장자와 경로를 확인한다', async name=>{
  const before = read().files;
  await click(host.querySelector<HTMLButtonElement>('button[title="새 파일"]')!);
  const input = host.querySelector<HTMLInputElement>('[role=dialog] input')!;
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,name);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await click(button('만들기'));
  expect(host.querySelector('[role=dialog]')?.textContent).toContain(name.startsWith('.')?'경로 구분자':'같은 이름');
  expect(read().files).toEqual(before);
});

// 38단계 · 실사용 자료 대신 위의 임시 작업 공간과 별도 ZIP을 사용한다.
const progress = () => read().session.learningProgress!;
const topic = () => host.querySelector<HTMLSelectElement>('[aria-label="학습 주제 선택"]')!;
const chooseTopic = (id: string) => act(async () => {
  topic().value = id;
  topic().dispatchEvent(new Event('change', { bubbles: true }));
});
const draft = (text: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(learningField(), text);
  learningField().dispatchEvent(new Event('input', { bubbles: true }));
});
async function learn() {
  await click(button('학습 모드'));
  await chooseTopic('algo-recursion');
  await draft('fib 4');
  await click(button('적용'));
  await click(button('C17 예제'));
  await click(learningButton('다음 단계'));
  await click(learningButton('단계 실습 완료'));
  await act(settle);
}
async function reopen() {
  await act(settle);
  await act(async () => root.unmount());
  await mount();
  await click(button('학습 모드'));
}

it('오프라인 재시작 시 마지막 주제·언어·단계와 적용한 입력만 복구하고 이어보기로 초점을 이동한다', async () => {
  const before = read();
  await learn();
  await draft('저장하지 않을 답');
  await click(button('적용'));
  const state = progress();
  expect(state.topics['algo-recursion']).toMatchObject({ language: 'c', input: 'fib 4', step: 1 });
  expect(JSON.stringify(state)).not.toContain('저장하지');
  expect((await (await db.getDB()).get('meta', 'session')).learningProgress).toEqual(state);
  await reopen();
  expect(topic().value).toBe('algo-recursion');
  expect(learningField().value).toBe('fib 4');
  expect(learningIndex()).toBe('1');
  expect(button('C17 예제').getAttribute('aria-pressed')).toBe('true');
  expect(learningButton('단계 실습 완료').getAttribute('aria-pressed')).toBe('true');
  expect(learningButton('재생')).toBeTruthy();
  await click(learningButton('이어서 학습'));
  expect(document.activeElement?.getAttribute('aria-label')).toBe('학습 단계 그림');
  expect(read()).toMatchObject({ files: before.files, projects: before.projects, settings: before.settings,
    session: { language: before.session.language, stdin: before.session.stdin, testCases: before.session.testCases } });
  expect(progress()).toEqual(state);
});

it('주제별 완료와 취소를 메뉴·사이드바·본문에 반영하고 기본 입력 복원 시에도 보존한다', async () => {
  await learn();
  await click(learningButton('예제 코드 완료'));
  await click(learningButton('연습 문제 완료'));
  expect(topic().selectedOptions[0].textContent).toContain('완료');
  expect(host.querySelector('aside')?.textContent).toContain('완료');
  await chooseTopic('ds-stack');
  expect(learningIndex()).toBe('0');
  expect(learningButton('연습 문제 완료').getAttribute('aria-pressed')).toBe('false');
  await click(learningButton('마지막 단계'));
  expect(progress().topics['ds-stack'].completed).toEqual({});
  await chooseTopic('algo-recursion');
  expect(learningField().value).toBe('fib 4');
  expect(learningIndex()).toBe('1');
  await click(learningButton('기본 입력으로 복원'));
  await click(learningButton('학습 진도 관리'));
  expect(host.querySelectorAll('.learning-progress time')).toHaveLength(3);
  await click(learningButton('연습 문제 완료'));
  expect(topic().selectedOptions[0].textContent).toContain('2/3');
  expect(host.querySelectorAll('.learning-progress time')).toHaveLength(2);
});

it('취소·한 주제·모든 주제 초기화를 구분하고 재시작 후에도 파일과 테스트를 유지한다', async () => {
  await learn();
  await chooseTopic('ds-array');
  await click(learningButton('연습 문제 완료'));
  const before = read();
  await click(learningButton('학습 진도 관리'));
  await click(button('이 주제 초기화'));
  await click(button('취소'));
  expect(read()).toEqual(before);
  await click(button('이 주제 초기화'));
  await click(button('기록 지우기'));
  expect(Object.keys(progress().topics)).toEqual(['algo-recursion']);
  await click(button('전체 진도 초기화'));
  await click(button('기록 지우기'));
  await reopen();
  expect(progress()).toEqual({ version: 1, topics: {} });
  expect(topic().value).toBe('algo-bubble-sort');
  expect(read()).toMatchObject({ files: before.files, projects: before.projects, settings: before.settings,
    session: { testCases: before.session.testCases, stdin: before.session.stdin } });
  await click(learningButton('다음 단계'));
  expect(progress().topics['algo-bubble-sort'].step).toBe(1);
});

it.each(['v1', 'v2', 'single'])('%s 진도 필드 없는 백업과 단일 프로젝트는 기존 진도를 보존한다', async version => {
  await learn();
  const original = progress();
  const data = payload();
  await settings();
  await upload(version === 'single' ? undefined : JSON.stringify(version === 'v2' ? data : {
    format: 'code-studio-all-v1', exportedAt: data.exportedAt, projects: data.projects, files: data.files,
  }));
  if (version === 'single') {
    const spy = vi.spyOn(db, 'saveProjectFiles');
    await act(async () => { button('프로젝트 추가').click(); await spy.mock.results[0].value; });
  } else {
    expect(host.querySelector('dialog')?.textContent).toContain('현재 학습 진도는 유지');
    await replace();
  }
  await reopen();
  expect(progress()).toEqual(original);
  expect(learningField().value).toBe('fib 4');
});

it('새 v2 진도 교체와 빈 사본으로 되돌리기, 다시 복원하기', async () => {
  await learn();
  const saved = progress();
  const snapshot = read();
  const raw = backup.serializeBackup(snapshot.projects, snapshot.files, snapshot);
  await click(learningButton('학습 진도 관리'));
  await click(button('전체 진도 초기화'));
  await click(button('기록 지우기'));
  await act(settle);
  await settings();
  await upload(raw);
  expect(host.querySelector('dialog')?.textContent).toContain('학습 진도도 교체');
  await replace();
  expect(progress()).toEqual(saved);
  expect(learningField().value).toBe('fib 4');
  for (const expected of [{ version: 1, topics: {} }, saved]) {
    await settings();
    const spy = vi.spyOn(db, 'readBeforeRestore');
    await act(async () => { button('복원 전 사본 열기').click(); await spy.mock.results.at(-1)!.value; });
    await replace();
    expect(progress()).toEqual(expected);
  }
  await reopen();
  expect(progress()).toEqual(saved);
});

it.each(['취소', '손상', '저장 실패'])('진도가 있는 v2 복원 %s 시 기존 자료 유지', async mode => {
  await learn();
  await settings();
  const before = read();
  const data = payload();
  Object.assign(data.session, { learningProgress: { version: mode === '손상' ? 9 : 1, topics: {} } });
  await upload(JSON.stringify(data));
  if (mode === '손상') {
    expect(host.textContent).toContain('학습 진도와 완료 기록을 확인');
    expect(button('복원하기')).toBeUndefined();
  } else if (mode === '취소') await click(button('취소'));
  else {
    vi.spyOn(db, 'replaceWorkspaceInDB').mockResolvedValueOnce({ localStorage: false, indexedDB: false });
    await replace();
  }
  expect(read()).toEqual(before);
  expect(learningField().value).toBe('fib 4');
});

it('비교표에서 고른 그래프와 이웃 순서·목표·단계가 재시작 후 일치한다', async () => {
  await click(button('학습 모드'));
  await chooseTopic('algo-dfs');
  await draft('0-1,0-2,1-3,2-3,3-4 | start 0');
  await click(button('적용'));
  const goal = host.querySelector<HTMLSelectElement>('[aria-label="목표 정점"]')!;
  await act(async () => { goal.value = '3'; goal.dispatchEvent(new Event('change', { bubbles: true })); });
  await click(button('큰 번호부터'));
  await click(learningButton('BFS 목표 발견 단계'));
  const index = learningIndex();
  await reopen();
  expect(topic().value).toBe('algo-bfs');
  expect(learningIndex()).toBe(index);
  expect(host.textContent).toContain('목표 3 · 0 → 2 → 3');
});

it('정렬 입력의 원래 순서와 비교표 전환을 복구한다', async () => {
  await click(button('학습 모드'));
  await draft('3,1,2');
  await click(button('적용'));
  await click(button('내림차순'));
  await click(learningButton('선택 정렬 단계 보기'));
  await reopen();
  expect(learningField().value).toBe('3, 2, 1');
  await click(button('원래 순서'));
  expect(learningField().value).toBe('3, 1, 2');
});

// 실제 ZIP 생성은 그대로 실행하고, 다운로드용 URL 해제를 이 테스트 안에서 끝낸다.
async function exportTestZip(state: ReturnType<typeof read>) {
  let blob!: Blob;
  const revoke = vi.fn();
  vi.stubGlobal('URL', {
    createObjectURL: (b: Blob) => {
      blob = b;
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      return 'blob:test-zip';
    },
    revokeObjectURL: revoke,
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  try {
    await backup.exportAllProjectsAsZip(state.projects, state.files, state);
    vi.advanceTimersByTime(5000);
    expect(revoke).toHaveBeenCalledWith('blob:test-zip');
    return blob;
  } finally {
    vi.useRealTimers();
  }
}

it('실제 v2 ZIP을 내려받아 다시 읽으면 학습 입력과 완료 시각이 보존된다', async () => {
  await learn();
  const state = read();
  const blob = await exportTestZip(state);
  const result = await backup.importBackupZip(new File([blob], '실습.zip'));
  expect(result).toMatchObject({ kind: 'all', projects: state.projects, files: state.files,
    extras: { session: { learningProgress: state.session.learningProgress } } });
});

it('자동 재생을 멈추면 중간 단계도 저장하고 다시 열 때 재생을 시작하지 않는다', async () => {
  await click(button('학습 모드'));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await click(learningButton('재생'));
    for (let i = 0; i < 3; i++) await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    expect(learningIndex()).toBe('3');
    await click(learningButton('일시정지'));
  } finally { vi.useRealTimers(); }
  await reopen();
  expect(learningIndex()).toBe('3');
  expect(learningButton('재생')).toBeTruthy();
});

it('재생 중 패널을 닫아도 마지막으로 본 단계를 복구한다', async () => {
  await click(button('학습 모드'));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await click(learningButton('재생'));
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
    expect(learningIndex()).toBe('1');
    await click(learningButton('시각화 패널 열기/닫기'));
  } finally { vi.useRealTimers(); }
  await click(button('학습 모드'));
  expect(learningIndex()).toBe('1');
  expect(progress().topics['algo-bubble-sort'].step).toBe(1);
});

it('긴 입력을 적용해도 완료를 저장하고 과도한 입력은 ZIP에서 제외한다', async () => {
  await click(button('학습 모드'));
  await chooseTopic('ds-string');
  const long = 'abc'.repeat(400);
  await draft(long);
  await click(button('적용'));
  await click(learningButton('예제 코드 완료'));
  expect(learningField().value).toBe(long);
  expect(host.textContent).toContain('긴 입력은 현재 화면');
  const state = read();
  expect(backup.serializeBackup(state.projects, state.files, state)).not.toContain(long);
  await reopen();
  expect(learningField().value).toBe('ALGORITHM');
  expect(learningButton('예제 코드 완료').getAttribute('aria-pressed')).toBe('true');
});

// 39단계 · 실제 App에서 주제 이동과 세션 복구를 함께 확인한다.
const board = () => host.querySelector<HTMLDialogElement>('dialog.study-board')!;
const openBoard = () => click(button('대시보드'));
const summaryBar = () => board().querySelector('progress')!;
const sectionOf = (label: string) => board().querySelector<HTMLElement>('section[aria-label="' + label + '"]')!;
const escapeBoard = () => act(async () => {
  board().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
});

it('빈 진도를 열고 분야·검색을 바꾼 뒤 닫아도 사용자 작업과 진도에 쓰지 않는다', async () => {
  await click(button('학습 모드'));
  await act(settle);
  const before = read();
  await openBoard();
  expect(board().open).toBe(true);
  expect(summaryBar().max).toBe(84);
  expect(summaryBar().value).toBe(0);
  expect(sectionOf('최근 학습').textContent).toContain('실습을 시작하면');
  expect(sectionOf('완료한 주제').textContent).toContain('모두 완료하면');
  await click(button('알고리즘'));
  expect(summaryBar().max).toBe(45);
  const search = board().querySelector('input')!;
  for (const query of ['없는 주제', ' dfs ']) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, query);
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(sectionOf('남은 실습').querySelectorAll('button')).toHaveLength(query === ' dfs ' ? 3 : 0);
    expect(summaryBar().max).toBe(45);
  }
  await click(button('자료구조'));
  expect(summaryBar().max).toBe(39);
  expect(search.value).toBe('');
  await escapeBoard();
  expect(board()).toBeNull();
  expect(read()).toEqual(before);
});

it('한 주제의 완료 세 건과 다른 주제의 한 건을 집계하고 복습과 취소를 반영한다', async () => {
  await learn();
  await chooseTopic('ds-array');
  for (const label of ['단계 실습 완료','예제 코드 완료','연습 문제 완료']) await click(learningButton(label));
  await openBoard();
  expect(summaryBar().value).toBe(4);
  expect(sectionOf('학습 요약').textContent).toContain('남은 실습80개');
  expect(sectionOf('완료한 주제').querySelectorAll('time')).toHaveLength(1);
  expect(sectionOf('남은 실습').querySelectorAll('button')).toHaveLength(80);
  expect(sectionOf('최근 학습').textContent).toContain('C17 · 2단계');
  await click(learningButton('재귀 이어보기'));
  expect(topic().value).toBe('algo-recursion');
  expect(learningIndex()).toBe('1');
  expect(learningField().value).toBe('fib 4');
  expect(document.activeElement?.getAttribute('aria-label')).toBe('학습 단계 그림');
  await openBoard();
  await click(learningButton('배열 복습하기'));
  await click(learningButton('예제 코드 완료'));
  await openBoard();
  expect(summaryBar().value).toBe(3);
  expect(sectionOf('완료한 주제').querySelectorAll('time')).toHaveLength(0);
  expect(learningButton('배열 · 예제 코드')).toBeTruthy();
});

it.each([
  ['단계 실습','[aria-label="학습 단계 그림"]'], ['예제 코드','[aria-label="예제 코드"]'], ['연습 문제','h4[tabindex="-1"]'],
])('남은 실습에서 다른 주제의 %s로 바로 이동해도 자동 완료하지 않는다', async (label, selector) => {
  await click(button('학습 모드'));
  await openBoard();
  await click(learningButton('배열 · ' + label));
  expect(board()).toBeNull();
  expect(topic().value).toBe('ds-array');
  expect(document.activeElement).toBe(host.querySelector(selector));
  expect(progress().topics['ds-array'].completed).toEqual({});
});

it('같은 주제 이동은 입력 초안을 유지하고 다른 주제로 갈 때는 취소하거나 확인한다', async () => {
  await click(button('학습 모드'));
  await draft('3, 7, 1');
  await openBoard();
  await click(learningButton('버블 정렬 · 연습 문제'));
  expect(learningField().value).toBe('3, 7, 1');
  await openBoard();
  await click(learningButton('배열 · 예제 코드'));
  expect(document.activeElement).toBe(button('돌아가기'));
  expect(board().textContent).toContain('아직 적용하지 않은 입력');
  await escapeBoard();
  expect(document.activeElement).toBe(learningButton('배열 · 예제 코드'));
  expect(summaryBar().max).toBe(84);
  await click(learningButton('배열 · 예제 코드'));
  await click(button('돌아가기'));
  await click(learningButton('대시보드 닫기'));
  expect(learningField().value).toBe('3, 7, 1');
  await openBoard();
  await click(learningButton('배열 · 예제 코드'));
  await click(button('입력 버리고 이동'));
  expect(topic().value).toBe('ds-array');
  expect(document.activeElement?.getAttribute('aria-label')).toBe('예제 코드');
});

it('구역 이동 메뉴·키보드로 열고 닫을 때 편집기 실행을 막고 재생 위치를 유지한다', async () => {
  const run = vi.spyOn(RuntimeController.prototype,'runCode');
  await click(button('학습 모드'));
  await click(learningButton('다음 단계'));
  await click(learningButton('재생'));
  const menu = host.querySelector<HTMLSelectElement>('[aria-label="학습 구역 이동"]')!;
  await act(async () => { menu.value = 'dashboard'; menu.dispatchEvent(new Event('change', {bubbles:true})); });
  expect(board().open).toBe(true);
  expect(learningButton('재생')).toBeTruthy();
  const key = new KeyboardEvent('keydown', {key:'Enter', ctrlKey:true, bubbles:true, cancelable:true});
  await act(async () => { board().dispatchEvent(key); });
  expect(key.defaultPrevented).toBe(true);
  expect(run).not.toHaveBeenCalled();
  await escapeBoard();
  expect(learningIndex()).toBe('1');
});

it('DFS·BFS를 대시보드로 오갈 때 비교표 대신 해당 주제의 마지막 그래프를 복구한다', async () => {
  await click(button('학습 모드'));
  await chooseTopic('algo-dfs');
  await draft('1-2,2-3 | start 1');
  await click(button('적용'));
  await click(learningButton('다음 단계'));
  await chooseTopic('algo-bfs');
  await draft('4-5 | start 4');
  await click(button('적용'));
  await openBoard();
  await click(learningButton('DFS (깊이 우선 탐색) 이어보기'));
  expect(learningField().value).toBe('1-2,2-3 | start 1');
  expect(learningIndex()).toBe('1');
  expect(progress().topics['algo-bfs'].input).toBe('4-5 | start 4');
});

it.each(['v1','v2','기록 포함 v2','빈 기록 v2'])('%s 복원과 재시작 뒤 대시보드 수치를 다시 계산한다', async version => {
  await learn();
  const data = payload();
  const saved = progress();
  if (version === '기록 포함 v2') Object.assign(data.session,{learningProgress: saved});
  if (version === '빈 기록 v2') Object.assign(data.session,{learningProgress:{version:1,topics:{}}});
  await click(learningButton('예제 코드 완료'));
  await act(settle);
  await settings();
  await upload(JSON.stringify(version === 'v1' ? {
    format:'code-studio-all-v1',exportedAt:data.exportedAt,projects:data.projects,files:data.files,
  } : data));
  await replace();
  await reopen();
  await openBoard();
  const expected = version === '빈 기록 v2' ? 0 : version === '기록 포함 v2' ? 1 : 2;
  expect(summaryBar().value).toBe(expected);
  expect(sectionOf('남은 실습').querySelectorAll('button')).toHaveLength(84 - expected);
  expect(sectionOf('최근 학습').querySelectorAll('button')).toHaveLength(expected ? 1 : 0);
  expect(read().files).toEqual(data.files);
});

it('주제 초기화와 전체 초기화 직후 남은 실습과 최근 학습을 갱신한다', async () => {
  await learn();
  await chooseTopic('ds-array');
  await click(learningButton('연습 문제 완료'));
  await click(learningButton('학습 진도 관리'));
  for (const [name, count] of [['이 주제 초기화',1],['전체 진도 초기화',0]] as const) {
    await click(button(name));
    await click(button('기록 지우기'));
    await openBoard();
    expect(summaryBar().value).toBe(count);
    expect(sectionOf('최근 학습').querySelectorAll('button')).toHaveLength(count);
    await click(learningButton('대시보드 닫기'));
  }
});

it('모두 완료한 v2에서 남은 실습과 진행률이 일치하고 완료 목록을 펼치고 접는다', async () => {
  const { ALL_LEARNING_TOPICS } = await import('../src/learning');
  const data = payload();
  const topics = Object.fromEntries(ALL_LEARNING_TOPICS.map((t,i) => [t.id, {
    input: t.defaultInput, step: 0, language: 'python', updatedAt: 100+i,
    completed: {steps: 1, code: 2, practice: 100+i},
  }]));
  Object.assign(data.session, {learningProgress:{version:1,topics,lastTopicId:ALL_LEARNING_TOPICS.at(-1)!.id}});
  await settings();
  await upload(JSON.stringify(data));
  await replace();
  await click(button('학습 모드'));
  await openBoard();
  expect(summaryBar().value).toBe(84);
  expect(sectionOf('학습 요약').textContent).toContain('100%');
  expect(sectionOf('남은 실습').textContent).toContain('모두 마쳤습니다');
  expect(sectionOf('완료한 주제').querySelectorAll('time')).toHaveLength(3);
  await click(button('완료한 주제 28개 모두 보기'));
  expect(sectionOf('완료한 주제').querySelectorAll('time')).toHaveLength(28);
  await click(button('목록 접기'));
  expect(sectionOf('완료한 주제').querySelectorAll('time')).toHaveLength(3);
});

it('좁은 화면의 터치 조작과 오프라인 상태에서도 분야를 바꾸고 남은 실습으로 이동한다', async () => {
  await resizeLearning(320);
  await act(async () => { window.dispatchEvent(new Event('offline')); });
  await click(button('학습 모드'));
  async function tap(el: HTMLElement) {
    await act(async () => {
      for (const type of ['pointerdown', 'pointerup', 'click']) {
        const e = new MouseEvent(type, {bubbles:true,cancelable:true});
        Object.defineProperty(e, 'pointerType', {value:'touch'});
        el.dispatchEvent(e);
      }
    });
  }
  await tap(button('대시보드'));
  await tap(button('알고리즘'));
  expect(summaryBar().max).toBe(45);
  await tap(learningButton('재귀 · 단계 실습'));
  expect(topic().value).toBe('algo-recursion');
  expect(document.activeElement?.getAttribute('aria-label')).toBe('학습 단계 그림');
});

it('입력 조합 중 Esc와 대시보드 검색은 학습 기록과 편집기에 영향을 주지 않는다', async () => {
  await learn();
  const before = read();
  await openBoard();
  const search = board().querySelector('input')!;
  await act(async () => { search.dispatchEvent(new KeyboardEvent('keydown',{ key:'Escape', isComposing:true, bubbles:true })); });
  expect(board().open).toBe(true);
  await escapeBoard();
  expect(read()).toEqual(before);
});

it('같은 ZIP 오류를 다시 알리거나 앱을 닫으면 앞서 예약한 알림 종료를 취소한다', async () => {
  await settings();
  const timers = vi.spyOn(window, 'setTimeout');
  const clears = vi.spyOn(window, 'clearTimeout');
  const invalid = payload();
  invalid.layout.bottomHeight = -1;
  const warn = async () => {
    timers.mockClear();
    await upload(JSON.stringify(invalid));
    expect(host.textContent).toContain('ZIP 복원 실패');
    const index = timers.mock.calls.findIndex(([, ms]) => ms === 8000);
    expect(index).toBeGreaterThanOrEqual(0);
    return timers.mock.results[index].value;
  };
  const first = await warn();
  const second = await warn();
  expect(clears).toHaveBeenCalledWith(first);
  expect(clears).not.toHaveBeenCalledWith(second);
  await act(async () => root.unmount());
  expect(clears).toHaveBeenCalledWith(second);
});

// 40단계 · 별도 작업 공간에서 실제 화면과 두 저장 경로를 확인한다.
const notes = () => read().session.notebook!;
const openNotes = () => click(learningButton('오답 노트'));
const noteButton = (label: string) => [...board().querySelectorAll('button')].find(b =>
  !b.closest('[hidden]') && b.textContent?.trim() === label)!;
const noteClick = (label: string) => click(noteButton(label));
function memoryTrace() {
  const globals = ['a','b'].map(name => ({name,value:{targetAddress:'same'}}));
  return {ok:true, language:'python', isRealExecution:true, exitCode:0, steps:[
    {line:4,event:'line',functionName:'<전역>',globals,heap:[{address:'same',items:[{raw:12}]}]},
  ]};
}
async function memorySubmit(box: HTMLElement, answers = ['0','12','다른 대상']) {
  const quiz = box.querySelector<HTMLElement>('section[aria-label="예측 연습"]')!;
  await act(async () => {
    answers.forEach((value,i) => quiz.querySelectorAll('fieldset fieldset')[i]
      .querySelector<HTMLInputElement>('input[value="'+value+'"]')!.click());
  });
  await click(quiz.querySelector<HTMLButtonElement>('button[type=submit]')!);
}
async function missMemory(result: unknown = memoryTrace()) {
  const trace = vi.spyOn(RuntimeController.prototype,'traceCode').mockResolvedValue(result as any);
  await click(button('학습 모드'));
  await click(button('예측 연습'));
  await memorySubmit(host);
  await act(settle);
  return trace;
}

it('빈 오답 노트에서 키보드로 닫고 구역 메뉴로 다시 열어도 진도와 파일은 유지된다', async () => {
  await learn();
  const before = read();
  await openNotes();
  expect(board().textContent).toContain('복습할 문제가 없습니다.');
  await escapeBoard();
  const select = host.querySelector<HTMLSelectElement>('[aria-label="학습 구역 이동"]')!;
  await act(async () => { select.value = 'notes'; select.dispatchEvent(new Event('change',{bubbles:true})); });
  expect(board().open).toBe(true);
  expect(noteButton('노트 전체 삭제')).toBeUndefined();
  await escapeBoard();
  expect(read()).toEqual(before);
});
it('오답과 다르게 예측한 칸만 표시하고 IndexedDB·사본·재시작 후에도 남긴다', async () => {
  const before = read();
  await missMemory();
  const saved = notes();
  expect(saved.entries).toHaveLength(1);
  expect(saved.entries[0]).toMatchObject({problem:{kind:'memory',lang:'python',example:'share',index:0,variant:false},
    answers:['0','12','다른 대상'],missed:[true,false,true],count:1});
  expect((await (await db.getDB()).get('meta','session')).notebook).toEqual(saved);
  await reopen();
  await openNotes();
  expect(notes()).toEqual(saved);
  expect(board().querySelector('details')!.open).toBe(false);
  await click(board().querySelector('summary')!);
  expect(board().querySelector('dl')!.textContent).toContain('다른 대상');
  expect(board().querySelectorAll('dd span')).toHaveLength(2);
  expect(read().files).toEqual(before.files);
  expect(JSON.stringify(saved)).not.toContain('targetAddress');
});
it('빈 답으로 같은 문제를 다시 실행하고 해결로 옮겨도 초안과 대시보드 진도는 변하지 않는다', async () => {
  const trace = await missMemory();
  await click(learningButton('단계 실습 완료'));
  await draft('3, 1, 4');
  const before = progress();
  await openNotes();
  await noteClick('다시 풀기');
  expect(board().querySelector('input:checked')).toBeNull();
  await memorySubmit(board(),['12','12','같은 대상']);
  expect(trace.mock.calls[0][0].code).toBe(trace.mock.calls[1][0].code);
  expect(board().textContent).toContain('모두 맞았습니다.');
  expect(notes().entries[0].solvedAt).toBeTruthy();
  await escapeBoard();
  expect(noteButton('해결 1').getAttribute('aria-pressed')).toBe('true');
  expect(document.activeElement).toBe(noteButton('다시 풀기'));
  await escapeBoard();
  expect(learningField().value).toBe('3, 1, 4');
  await openBoard();
  expect(summaryBar().value).toBe(1);
  expect(progress()).toEqual(before);
  await escapeBoard();
  await reopen();
  expect(notes().entries[0].solvedAt).toBeTruthy();
});
it('같은 문제를 다시 틀려도 하나만 보이고 이전 답을 갱신한다', async () => {
  await missMemory();
  await openNotes();
  await noteClick('다시 풀기');
  await memorySubmit(board(),['10','10','같은 대상']);
  await noteClick('목록');
  expect(noteButton('복습할 문제 1')).toBeTruthy();
  expect(notes().entries[0]).toMatchObject({count:2,answers:['10','10','같은 대상'],missed:[true,true,false]});
});
it.each(['중단','오류','잘린 추적','빈 기록','다른 언어'])('실행 %s 시 이전 답으로 오답을 만들지 않는다',async condition => {
  const extra = condition === '중단' ? {terminatedReason:'user'} : condition === '오류' ? {ok:false}
    : condition === '잘린 추적' ? {truncated:true} : condition === '빈 기록' ? {steps:[]} : {language:'c'};
  await missMemory({...memoryTrace(),...extra});
  expect(notes().entries).toEqual([]);
  expect(host.querySelector('section[aria-label="예측 연습"] [role=alert]')).toBeTruthy();
});
it('비교 도중 문제를 바꾸면 늦은 응답으로 기록하지 않는다', async () => {
  let done!: (value:any) => void;
  const pending = new Promise<any>(resolve => { done = resolve; });
  vi.spyOn(RuntimeController.prototype,'traceCode').mockReturnValue(pending);
  await click(button('학습 모드'));
  await click(button('예측 연습'));
  await memorySubmit(host);
  await click(button('C17 실습'));
  await act(async () => { done(memoryTrace()); await pending; });
  expect(notes().entries).toEqual([]);
});
it.each(['기록 삭제','노트 전체 삭제'])('%s의 취소와 확인을 구분하고 진도와 프로젝트는 보존한다',async label => {
  await missMemory();
  await click(learningButton('단계 실습 완료'));
  const before = read();
  await openNotes();
  await noteClick(label);
  expect(document.activeElement).toBe(noteButton('취소'));
  await escapeBoard();
  expect(document.activeElement).toBe(noteButton(label));
  expect(read()).toEqual(before);
  await noteClick(label);
  await noteClick('삭제 확인');
  await escapeBoard();
  await reopen();
  expect(notes().entries).toEqual([]);
  expect(progress()).toEqual(before.session.learningProgress);
  expect(read().files).toEqual(before.files);
});
it('전체 진도 초기화는 오답 노트를 지우지 않는다',async () => {
  await missMemory();
  const before = notes();
  await click(learningButton('단계 실습 완료'));
  await click(learningButton('학습 진도 관리'));
  await click(button('전체 진도 초기화'));
  await click(button('기록 지우기'));
  await reopen();
  expect(progress().topics).toEqual({});
  expect(notes()).toEqual(before);
});
it.each(['v1','v2','진도만 있는 v2','단일 ZIP'])('%s 복원 시 노트가 없으면 현재 오답을 유지한다',async version => {
  await missMemory();
  const saved = notes();
  const data = payload();
  if (version === '진도만 있는 v2') Object.assign(data.session,{learningProgress:{version:1,topics:{}}});
  await settings();
  await upload(version === '단일 ZIP' ? undefined : JSON.stringify(version === 'v1' ?
    {format:'code-studio-all-v1',projects:data.projects,files:data.files,exportedAt:data.exportedAt} : data));
  if (version === '단일 ZIP') {
    const spy = vi.spyOn(db,'saveProjectFiles');
    await act(async () => { button('프로젝트 추가').click(); await spy.mock.results[0].value; });
  } else {
    expect(host.querySelector('dialog')?.textContent).toContain('현재 노트를 유지');
    await replace();
  }
  await reopen();
  expect(notes()).toEqual(saved);
});
it('v2 빈 노트로 교체 후 복원 전 사본에서 오답을 되살린다',async () => {
  await missMemory();
  const saved = notes();
  const data = payload();
  Object.assign(data.session,{notebook:{version:1,entries:[]}});
  await settings();
  await upload(JSON.stringify(data));
  expect(host.querySelector('dialog')?.textContent).toContain('노트를 백업의 0문제로 교체');
  await replace();
  expect(notes().entries).toHaveLength(0);
  await settings();
  const spy = vi.spyOn(db,'readBeforeRestore');
  await act(async () => { button('복원 전 사본 열기').click(); await spy.mock.results.at(-1)!.value; });
  await replace();
  await reopen();
  expect(notes()).toEqual(saved);
});
it.each(['손상','취소','저장 실패'])('오답 노트 v2 복원 %s 시 이전 작업을 온전히 유지한다',async condition => {
  await missMemory();
  const before = read();
  const data = payload();
  Object.assign(data.session,{notebook:{version:1,entries:condition === '손상' ? [{}] : []}});
  await settings();
  await upload(JSON.stringify(data));
  if (condition === '손상') {
    expect(button('복원하기')).toBeUndefined();
    expect(host.textContent).toContain('오답 노트 형식');
  } else if (condition === '취소') await click(button('취소'));
  else {
    vi.spyOn(db,'replaceWorkspaceInDB').mockResolvedValueOnce({localStorage:false,indexedDB:false});
    await replace();
  }
  expect(read()).toEqual(before);
});
it('전체 ZIP 내보내기와 가져오기에서 진도와 오답을 함께 보존한다',async () => {
  await missMemory();
  await click(learningButton('단계 실습 완료'));
  const state = read();
  let result!: Awaited<ReturnType<typeof backup.importBackupZip>>;
  await act(async () => {
    const blob = await exportTestZip(state);
    result = await backup.importBackupZip(new File([blob],'노트.zip'));
  });
  expect(result).toMatchObject({kind:'all',extras:{session:{notebook:notes(),learningProgress:progress()}}});
});

// 41단계 · 추천은 현재 노트에서만 계산한다.
async function recommendations() {
  await openNotes();
  await noteClick('복습 추천');
}
const analysis = () => sectionOf('취약 분야 분석');
const pick = () => sectionOf('추천 문제 1');
const sampleNotes = () => ({ version:1, entries:[3,4].map(n => ({
  problem:{kind:'factorial',lang:'c',n}, answers:Array(n*2).fill('1'),
  missed:Array.from({length:n*2}, (_,i) => i === 1 || (n === 3 && i === 3)),
  count:1, wrongAt:n*100,
})) });
async function restoreNotes(notebook: unknown) {
  const data = payload();
  Object.assign(data.session,{notebook});
  await settings();
  await upload(JSON.stringify(data));
  await replace();
  await reopen();
}

it('추천이 없는 첫 화면에서도 노트와 진도에 쓰지 않는다',async () => {
  await learn();
  const before = read();
  await recommendations();
  expect(board().textContent).toContain('아직 오답 기록이 없습니다.');
  expect(pick()).toBeNull();
  await escapeBoard();
  expect(read()).toEqual(before);
});
it('한 문제의 여러 오답 칸을 취약 분야로 단정하지 않고 추천 이유와 한계를 보여 준다',async () => {
  const trace = await missMemory();
  const saved = read();
  await recommendations();
  expect(analysis().textContent).toContain('미해결 문제가 하나');
  expect(analysis().textContent).toContain('전체 시도 수');
  expect(pick().textContent).toContain('저장된 값');
  expect(pick().textContent).toContain('Python');
  expect(pick().textContent).toContain('누적 1회');
  expect(trace).toHaveBeenCalledTimes(1);
  expect(read()).toEqual(saved);
});
it('추천에서 열면 답을 비우고 같은 문제를 풀고 Esc로 추천 버튼에 돌아온다',async () => {
  await missMemory();
  await recommendations();
  await noteClick('추천 문제 풀기');
  expect(document.activeElement).toBe(noteButton('목록'));
  expect(board().querySelector('input:checked')).toBeNull();
  await escapeBoard();
  expect(document.activeElement).toBe(noteButton('추천 문제 풀기'));
});
it('추천을 해결하면 추천 탭에 초점을 두고 초안과 완료 기록, 대시보드를 보존한다',async () => {
  const trace = await missMemory();
  await click(learningButton('단계 실습 완료'));
  await draft('8, 2, 1');
  const before = read();
  await recommendations();
  await noteClick('추천 문제 풀기');
  await memorySubmit(board(),['12','12','같은 대상']);
  expect(trace.mock.calls[1][0].code).toBe(trace.mock.calls[0][0].code);
  await noteClick('목록');
  expect(document.activeElement).toBe(noteButton('복습 추천'));
  expect(board().textContent).toContain('모두 해결했습니다.');
  expect(pick()).toBeNull();
  await noteClick('해결 1');
  expect(noteButton('다시 풀기')).toBeTruthy();
  await escapeBoard();
  expect(learningField().value).toBe('8, 2, 1');
  await openBoard();
  expect(summaryBar().value).toBe(1);
  expect(progress()).toEqual(before.session.learningProgress);
  expect(read().files).toEqual(before.files);
});
it('추천 문제를 다시 틀리면 마지막에 놓친 개념으로 바뀐다',async () => {
  await missMemory();
  await recommendations();
  await noteClick('추천 문제 풀기');
  await memorySubmit(board(),['12','12','다른 대상']);
  await escapeBoard();
  expect(pick().textContent).toContain('같은 대상인지 구별');
  expect(pick().textContent).toContain('누적 2회');
  expect(analysis().querySelector('li')).toBeNull();
  expect(document.activeElement).toBe(noteButton('추천 문제 풀기'));
});
it('v2 복원 후 C17 추천을 실제 조건으로 열고 취소해도 세션은 유지된다',async () => {
  await restoreNotes(sampleNotes());
  const before = read();
  await recommendations();
  expect(analysis().querySelector('li')?.textContent).toBe('팩토리얼 · 반환값2문제');
  expect(pick().textContent).toContain('C17 · 팩토리얼(4)');
  expect(pick().textContent).toContain('이 문제를 포함해 2문제');
  await noteClick('추천 문제 풀기');
  expect(board().querySelectorAll('input')).toHaveLength(8);
  await escapeBoard();
  await escapeBoard();
  expect(read()).toEqual(before);
});
it.each(['기록 삭제','노트 전체 삭제'])('%s 직후 추천과 반복 개념을 다시 계산한다',async label => {
  await restoreNotes(sampleNotes());
  await recommendations();
  expect(analysis().querySelector('li')).toBeTruthy();
  await noteClick('복습할 문제 2');
  await noteClick(label);
  await noteClick('삭제 확인');
  await noteClick('복습 추천');
  if (label === '기록 삭제') {
    expect(analysis().querySelector('li')).toBeNull();
    expect(pick().textContent).toContain('팩토리얼(4)');
  } else expect(pick()).toBeNull();
});
it.each(['v1','v2','빈 노트'])('%s 백업의 노트 누락과 빈 노트를 추천에도 반영한다',async version => {
  await missMemory();
  const data = payload();
  if (version === '빈 노트') Object.assign(data.session,{notebook:{version:1,entries:[]}});
  await settings();
  await upload(JSON.stringify(version === 'v1' ?
    {format:'code-studio-all-v1',projects:data.projects,files:data.files,exportedAt:data.exportedAt} : data));
  await replace();
  await reopen();
  await recommendations();
  if (version === '빈 노트') expect(pick()).toBeNull();
  else expect(pick().textContent).toContain('공유와 재대입');
});

// 42단계 · 완료 표시와 실제 비교가 일별 기록에 연결되는지 검사한다.
const daily = () => read().session.dailyLog!;
const dailyButton = () => board().querySelector<HTMLButtonElement>('[aria-label="학습 목표와 일별 기록"]')!;
const openDaily = async () => { await openBoard(); await click(dailyButton()); };
async function dailyInput(value: string, label = '하루 목표 횟수') {
  const el = board().querySelector<HTMLInputElement>('[aria-label="'+label+'"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
async function setGoal(value: string) {
  await dailyInput(value);
  await click(button('목표 저장'));
  await act(settle);
}
async function startDaily() {
  await learn();
  await openDaily();
  await setGoal('2');
  await escapeBoard();
  await escapeBoard();
}

it('목표 화면 열람과 날짜 선택은 파일, 진도, 오답, 일별 기록을 쓰지 않는다', async () => {
  await click(button('학습 모드'));
  await act(settle);
  const before = read();
  await openDaily();
  expect(sectionOf('최근 7일').querySelectorAll('button')).toHaveLength(7);
  await click(sectionOf('최근 7일').querySelector('button')!);
  expect(sectionOf('날짜별 활동').textContent).toContain(shiftDay(localDay(), -6));
  await dailyInput('2024-02-29','기록 날짜');
  expect(sectionOf('날짜별 활동').textContent).toContain('2024-02-29');
  await click(button('오늘'));
  expect(sectionOf('날짜별 활동').textContent).toContain(localDay());
  await escapeBoard();
  expect(document.activeElement).toBe(dailyButton());
  await escapeBoard();
  expect(read()).toEqual(before);
});
it('목표 변경과 해제, 달성 표시, 실습별 상세와 재시작을 확인한다', async () => {
  await startDaily();
  await click(learningButton('예제 코드 완료'));
  await act(settle);
  const before = daily();
  expect((await (await db.getDB()).get('meta','session')).dailyLog).toEqual(before);
  await reopen();
  await openDaily();
  expect(sectionOf('오늘의 학습').textContent).toContain('2 / 2회 · 목표 달성');
  expect(sectionOf('날짜별 활동').textContent).toContain('재귀 · 예제 코드');
  await setGoal('3');
  expect(sectionOf('오늘의 학습').textContent).toContain('2 / 3회');
  await click(button('목표 해제'));
  expect(sectionOf('오늘의 학습').textContent).toContain('목표 없음');
  expect(daily().days).toEqual(before.days);
});
it('잘못된 목표 입력이나 미저장 변경은 기존 목표를 덮어쓰지 않는다', async () => {
  await startDaily();
  const before = daily();
  await openDaily();
  for (const text of ['0','-1','100','2.5','하루','']) {
    await dailyInput(text);
    expect(button('목표 저장').disabled).toBe(true);
    expect(board().querySelector('[role=alert]')).toBeTruthy();
  }
  await dailyInput('99');
  await escapeBoard();
  expect(daily()).toEqual(before);
});
it('진도 취소는 오늘 활동을 차감하고 진도 초기화만으로 기록을 지우지 않는다', async () => {
  await learn();
  const before = daily();
  await click(learningButton('단계 실습 완료'));
  expect(daily()).toEqual(emptyDaily);
  await click(learningButton('단계 실습 완료'));
  await click(learningButton('학습 진도 관리'));
  await click(button('전체 진도 초기화'));
  await click(button('기록 지우기'));
  expect(daily()).toEqual(before);
  await click(learningButton('단계 실습 완료'));
  expect(daily()).toEqual(before);
});
it('재생·입력·단계 이동과 대시보드 검색은 완료 횟수를 늘리지 않는다', async () => {
  await learn();
  await click(learningButton('다음 단계'));
  await draft('fib 5');
  await click(button('적용'));
  await openBoard();
  await dailyInput('재귀','남은 주제 검색');
  expect(daySummary(daily(),localDay()).total).toBe(1);
});
it('오답과 추천 재도전은 비교 횟수만 기록하고 답은 일별 자료에 넣지 않는다', async () => {
  await missMemory();
  await recommendations();
  await noteClick('추천 문제 풀기');
  await memorySubmit(board(),['12','12','같은 대상']);
  await escapeBoard();
  await escapeBoard();
  await openDaily();
  expect(sectionOf('날짜별 활동').textContent).toContain('메모리 예측 비교 · 2회');
  expect(daily().days[localDay()]).toEqual({completed:[], predictions:{memory:2}});
  expect(notes().entries[0].solvedAt).toBeTruthy();
});
it('처음부터 맞힌 예측도 일별 활동으로만 남는다',async () => {
  vi.spyOn(RuntimeController.prototype,'traceCode').mockResolvedValue(memoryTrace() as any);
  await click(button('학습 모드'));
  await click(button('예측 연습'));
  await memorySubmit(host,['12','12','같은 대상']);
  expect(notes().entries).toEqual([]);
  expect(daySummary(daily(),localDay()).predictions).toBe(1);
});
it.each([{ok:false},{terminatedReason:'user'},{truncated:true}])('비교 실패 %j는 활동에서 제외한다', async extra => {
  await missMemory({...memoryTrace(),...extra});
  expect(daily()).toEqual(emptyDaily);
});
it('목표와 일별 기록 삭제를 취소하거나 확인해도 진도와 오답은 보존한다',async () => {
  await missMemory();
  await click(learningButton('단계 실습 완료'));
  await openDaily();
  await setGoal('1');
  const before = read();
  await click(button('목표와 일별 기록 삭제'));
  expect(document.activeElement).toBe(button('취소'));
  await escapeBoard();
  expect(document.activeElement).toBe(button('목표와 일별 기록 삭제'));
  expect(read()).toEqual(before);
  await click(button('목표와 일별 기록 삭제'));
  await click(button('삭제 확인'));
  await reopen();
  expect(daily()).toEqual(emptyDaily);
  expect(notes()).toEqual(before.session.notebook);
  expect(progress()).toEqual(before.session.learningProgress);
});
it.each(['v1','v2','빈 기록','교체'])('%s 전체 복원과 재시작 후 목표와 일별 기록 처리',async mode => {
  await startDaily();
  const before = daily();
  const data = payload();
  const sample = {version:1,goals:{'2026-01-01':4},days:{'2026-01-02':{completed:[],predictions:{fib:4}}}};
  if (mode==='빈 기록' || mode==='교체') Object.assign(data.session,{dailyLog:mode==='빈 기록'?emptyDaily:sample});
  await settings();
  await upload(JSON.stringify(mode==='v1' ?
    {format:'code-studio-all-v1',projects:data.projects,files:data.files,exportedAt:data.exportedAt}: data));
  expect(host.textContent).toContain(mode.startsWith('v')?'현재 학습 목표와 일별 기록을 유지':'학습 목표와 일별 기록을 백업으로 교체');
  await replace();
  await reopen();
  expect(daily()).toEqual(mode==='교체'?sample:mode==='빈 기록'?emptyDaily:before);
});
it('전체 ZIP 왕복에서 목표와 일별 기록을 복구한다', async () => {
  await startDaily();
  const state = read();
  const blob = await exportTestZip(state);
  const result = await backup.importBackupZip(new File([blob],'목표.zip'));
  expect(result).toMatchObject({kind:'all',extras:{session:{dailyLog:state.session.dailyLog}}});
});
it('빈 기록으로 교체한 후 복원 전 사본으로 목표와 활동을 되살린다',async () => {
  await startDaily();
  const saved = daily();
  const data = payload();
  Object.assign(data.session,{dailyLog:emptyDaily});
  await settings();
  await upload(JSON.stringify(data));
  await replace();
  expect(daily()).toEqual(emptyDaily);
  await settings();
  const spy = vi.spyOn(db,'readBeforeRestore');
  await act(async () => { button('복원 전 사본 열기').click(); await spy.mock.results.at(-1)!.value; });
  await replace();
  expect(daily()).toEqual(saved);
});
it.each(['손상','취소','저장 실패'])('일별 기록 v2 복원 %s 시 이전 작업을 유지한다',async mode => {
  await startDaily();
  const before = read();
  const data = payload();
  Object.assign(data.session,{dailyLog: mode==='손상'?{...emptyDaily,goals:{'2026-02-29':1}}:emptyDaily});
  await settings();
  await upload(JSON.stringify(data));
  if(mode==='손상') {
    expect(host.textContent).toContain('백업의 학습 목표와 일별 기록');
    expect(button('복원하기')).toBeUndefined();
  } else if (mode==='취소') await click(button('취소'));
  else {
    vi.spyOn(db,'replaceWorkspaceInDB').mockResolvedValueOnce({localStorage:false,indexedDB:false});
    await replace();
  }
  expect(read()).toEqual(before);
});
it('대시보드를 열어 둔 채 자정이 되면 어제 결과를 유지하고 오늘 활동을 0회로 갱신한다', async () => {
  vi.useFakeTimers({toFake:['Date','setTimeout','clearTimeout']});
  try {
    vi.setSystemTime(new Date(2026,11,31,23,59,58));
    await click(button('학습 모드'));
    await click(learningButton('단계 실습 완료'));
    await openDaily();
    await setGoal('1');
    expect(sectionOf('오늘의 학습').textContent).toContain('목표 달성');
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(sectionOf('오늘의 학습').textContent).toContain('2027-01-01');
    expect(sectionOf('오늘의 학습').textContent).toContain('0 / 1회');
    await setGoal('3');
    await dailyInput('2026-12-31','기록 날짜');
    expect(sectionOf('날짜별 활동').textContent).toContain('1 / 1회 · 목표 달성');
    expect(sectionOf('오늘의 학습').textContent).toContain('0 / 3회');
    await escapeBoard();
    await escapeBoard();
  } finally { vi.useRealTimers(); }
});

// 43단계 · 실제 학습 화면에서 읽기 전용 문제은행을 연다.
async function enterBank() {
  await click(button('학습 모드'));
  await click(button('문제은행'));
}
const bankRows = () => [...board().querySelectorAll<HTMLButtonElement>('.bank-row')];
const bankConcept = () => board().querySelector<HTMLSelectElement>('[aria-label="문제 개념"]')!;
const selectConcept = (concept:string) => act(async () => {
  bankConcept().value = concept;
  bankConcept().dispatchEvent(new Event('change',{bubbles:true}));
});

it('문제은행 첫 화면에 세 난이도와 모든 개념, 24문제를 표시한다', async () => {
  await enterBank();
  expect(board().open).toBe(true);
  expect(bankRows()).toHaveLength(24);
  expect(bankConcept().options).toHaveLength(9);
  expect(noteButton('전체').getAttribute('aria-pressed')).toBe('true');
});
it('난이도와 개념, 검색어가 모두 맞는 문제만 표시한다', async () => {
  await enterBank();
  await noteClick('입문');
  expect(bankRows()).toHaveLength(8);
  await selectConcept('배열');
  await dailyInput('영하','문제 검색');
  expect(bankRows()).toHaveLength(1);
  expect(bankRows()[0].textContent).toContain('CS-101');
  await noteClick('중급');
  expect(bankRows()).toHaveLength(0);
});
it('결과가 없을 때 검색 조건 전체를 초기화한다', async () => {
  await enterBank();
  await noteClick('중급');
  await selectConcept('그래프');
  await dailyInput('없는문제번호','문제 검색');
  expect(board().textContent).toContain('조건에 맞는 문제가 없습니다.');
  await noteClick('검색 조건 초기화');
  expect(bankRows()).toHaveLength(24);
  expect(bankConcept().value).toBe('');
  expect(board().querySelector('input')!.value).toBe('');
});
it('문제 상세는 제약과 관련 학습, 두 쌍의 입출력을 줄바꿈과 함께 제공한다', async () => {
  await enterBank();
  await click(bankRows()[0]);
  const article = board().querySelector('article')!;
  expect(article.textContent).toContain('입력과 제약 조건');
  expect(article.textContent).toContain('관련 학습');
  expect([...article.querySelectorAll('pre')].map(p=>p.textContent)).toEqual(['6\n4 0 2 -1 -3 1','4','3\n0 1 0','0']);
});
it('이전과 다음은 같은 개념 검색 결과 안에서만 이동한다', async () => {
  await enterBank();
  await selectConcept('스택');
  await click(bankRows()[0]);
  expect(noteButton('이전 문제').disabled).toBe(true);
  await noteClick('다음 문제');
  expect(board().querySelector('article')!.textContent).toContain('CS-203');
  await noteClick('다음 문제');
  expect(noteButton('다음 문제').disabled).toBe(true);
  await noteClick('이전 문제');
  expect(board().querySelector('article')!.textContent).toContain('CS-203');
});
it('상세에서 Esc로 돌아오면 검색어와 누른 항목의 초점이 남고 두 번째 Esc로 닫힌다', async () => {
  await enterBank();
  await dailyInput('CS-20','문제 검색');
  const row = bankRows()[2];
  await click(row);
  expect(document.activeElement).toBe(noteButton('목록'));
  await escapeBoard();
  expect(document.activeElement).toBe(row);
  expect(bankRows()).toHaveLength(8);
  await escapeBoard();
  expect(board()).toBeNull();
});
it('문제은행의 한글 조합 취소와 편집기 단축키는 바깥에 전달되지 않는다', async () => {
  await enterBank();
  const input = board().querySelector('input')!;
  for(const key of ['Escape','Enter','s']) {
    const event = new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,isComposing:key==='Escape',ctrlKey:key==='Enter',metaKey:key==='s'});
    await act(async () => { input.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(key!=='Escape');
    expect(board().open).toBe(true);
  }
});
it('두 번째 예시 입력만 복사하고 다음 문제에서 복사 표시를 지운다', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const original = Object.getOwnPropertyDescriptor(navigator,'clipboard');
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
  try {
    await enterBank();
    await click(bankRows()[0]);
    await click(learningButton('예시 2 입력 복사'));
    expect(writeText).toHaveBeenCalledWith('3\n0 1 0');
    expect(board().textContent).toContain('입력을 복사했습니다.');
    await noteClick('다음 문제');
    expect(board().textContent).not.toContain('입력을 복사했습니다.');
  } finally {
    if (original) Object.defineProperty(navigator,'clipboard',original);
    else Reflect.deleteProperty(navigator,'clipboard');
  }
});
it('자동 복사가 불가능하면 선택된 입력을 직접 복사할 수 있다', async () => {
  await enterBank();
  await click(bankRows()[0]);
  await click(learningButton('예시 1 입력 복사'));
  expect(window.getSelection()?.toString()).toBe('6\n4 0 2 -1 -3 1');
  expect(board().textContent).toContain('직접 복사하세요.');
});
it('문제 열람은 미적용 입력과 작업 공간, 진도, 목표, 오답을 바꾸지 않는다', async () => {
  await learn();
  await draft('fib 6');
  await act(settle);
  const before = read();
  await click(button('문제은행'));
  await click(bankRows()[1]);
  await click(learningButton('문제은행 닫기'));
  await act(settle);
  expect(learningField().value).toBe('fib 6');
  expect(read()).toEqual(before);
  await openBoard();
  expect(summaryBar().value).toBe(1);
});
it('좁은 화면으로 전환해도 문제가 유지되고 재시작하면 이전 학습 주제로 돌아간다', async () => {
  await learn();
  await click(button('문제은행'));
  await click(bankRows()[0]);
  await resizeLearning(320);
  expect(board().querySelector('article')!.textContent).toContain('CS-101');
  await noteClick('목록');
  await escapeBoard();
  await reopen();
  expect(topic().value).toBe('algo-recursion');
  expect(board()).toBeNull();
});
