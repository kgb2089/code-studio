// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { fitLayout } from '../src/storage/backupState';
import JSZip from 'jszip';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { exportAllProjectsAsZip, importBackupZip } from '../src/storage/backup';

function sample() {
  const { projects, files, session } = createInitialData();
  return {
    format: 'code-studio-all-v2', exportedAt: new Date().toISOString(), projects, files,
    settings: { ...DEFAULT_SETTINGS, theme: 'light' as const, autoSave: false, fontSize: 24 },
    session: { ...session, stdin: '한글\n', testCases: [
      { id: 'a', name: '무출력', input: '', expectedOutput: '' },
      { id: 'b', name: '', input: '2', expectedOutput: '4\n', skipOutputCheck: true },
    ] },
    layout: { sidebarWidth: 256, rightPanelWidth: 350, bottomHeight: 170, portraitVizHeight: 320,
      sidebarOpen: false, rightPanelOpen: true, bottomCollapsed: false },
  };
}

async function read(data: unknown) {
  const zip = new JSZip();
  zip.file('code-studio-workspace.json', JSON.stringify(data));
  zip.file('main.py', '가져오면 안 됨');
  return importBackupZip(new File([await zip.generateAsync({ type: 'blob' })], '전체.zip'));
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('실제 전체 ZIP 다운로드와 다시 읽기에서 설정, 입력, 탭, 테스트와 화면 배치를 보존한다', async () => {
  let blob!: Blob;
  vi.stubGlobal('URL', { createObjectURL: (b: Blob) => { blob = b; return 'blob:검사'; }, revokeObjectURL() {} });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const { projects, files, settings, session, layout } = sample();
  session.recentFileIds.push('이미 삭제한 파일');
  await exportAllProjectsAsZip(projects, files, { settings, session, layout });
  const result = await importBackupZip(new File([blob], '백업.zip'));
  expect(result).toMatchObject({ kind: 'all', projects, files, extras: { settings, layout,
    session: { ...session, recentFileIds: session.recentFileIds.slice(0,-1) } } });
  expect(session.recentFileIds.at(-1)).toBe('이미 삭제한 파일');
});

it('테스트를 모두 삭제한 상태도 보존한다', async () => {
  const s = sample();
  s.session.testCases = [];
  expect(await read(s)).toMatchObject({ kind: 'all', extras: { session: {testCases: []} } });
});

const invalid: [string, (data: ReturnType<typeof sample>) => void][] = [
  ['알 수 없는 버전', s => { s.format = 'code-studio-all-v3'; }],
  ['설정 누락', s => { Reflect.deleteProperty(s, 'settings'); }],
  ['글자 크기 범위', s => { s.settings.fontSize = 900; }],
  ['실행 제한', s => { s.settings.timeoutSec = -5; }],
  ['추적 한도', s => { s.settings.maxTraceSteps = 999999; }],
  ['자동 저장 자료형', s => { Object.assign(s.settings, {autoSave:'아니오'}); }],
  ['화면 높이', s => { s.layout.bottomHeight = -5; }],
  ['패널 표시', s => { Reflect.deleteProperty(s.layout, 'sidebarOpen'); }],
  ['표준 입력', s => { Object.assign(s.session, {stdin: 0}); }],
  ['테스트 누락', s => { Reflect.deleteProperty(s.session, 'testCases'); }],
  ['테스트 ID 중복', s => { s.session.testCases[1].id = 'a'; }],
  ['비교 생략 자료형', s => { Object.assign(s.session.testCases[0], {skipOutputCheck: 'false'}); }],
  ['기대 출력 누락', s => { Reflect.deleteProperty(s.session.testCases[0], 'expectedOutput'); }],
  ['없는 프로젝트', s => { s.session.activeProjectId = '미등록'; }],
  ['없는 탭', s => { s.session.openFileIds.push('없는 파일'); }],
  ['열리지 않은 파일', s => { s.session.openFileIds = []; }],
  ['다른 프로젝트의 활성 파일', s => { s.session.activeProjectId = s.projects[1].id; }],
];
it.each(invalid)('잘못된 v2의 %s 오류를 단일 프로젝트로 넘기지 않는다', async (_, change) => {
  const data = sample();
  change(data);
  await expect(read(data)).rejects.toThrow();
});

it('큰 화면에서 저장한 배치는 작은 창의 편집 공간을 남기고 원본 수치를 유지한다', () => {
  const layout = { ...sample().layout, sidebarOpen: true, rightPanelWidth: 1500,
    bottomHeight: 900, portraitVizHeight: 1300 };
  expect(fitLayout(layout, 1024, 640)).toMatchObject({
    rightPanelWidth: 548, bottomHeight: 384, portraitVizHeight: 461,
  });
  expect(layout.rightPanelWidth).toBe(1500);
});
