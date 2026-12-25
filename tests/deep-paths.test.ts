// @vitest-environment jsdom
import JSZip from 'jszip';
import { afterEach, expect, it, vi } from 'vitest';
import { buildProjectFiles } from '../src/engines/projectFiles';
import { getRelativePath, createPathResolver } from '../src/storage/db';
import { exportAllProjectsAsZip, exportProjectAsZip, importBackupZip } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { parseClangDiagnostics } from '../src/engines/diagnostics';
import type { FileNode } from '../src/types/ide';

const { projects: [project], files: [base], session } = createInitialData();
function branch(root: string, depth: number, name = 'main.py') {
  const folders: FileNode[] = [];
  for (let i = 0; i < depth; i++) {
    folders.push({ ...base, type:'folder', content:'', name: i ? 'd' : root,
      id: root + i, parentId: folders.at(-1)?.id ?? null });
  }
  const file = { ...base, id:root, name, parentId:folders.at(-1)?.id ?? null, content: 'print("'+root+'")' };
  return { file, nodes:[file, ...folders.reverse()], path: root + '/d'.repeat(depth - 1) + '/' + name };
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

async function roundTrip(write: () => Promise<void>) {
  let blob!: Blob;
  vi.stubGlobal('URL', { createObjectURL(data: Blob) { blob = data; return 'blob:test'; }, revokeObjectURL() {} });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  await write();
  return importBackupZip(new File([blob], '경로.zip'));
}

it.each([29, 30, 31, 64, 256])('폴더 %i개 아래 같은 이름의 두 소스를 구분한다', depth => {
  const a = branch('왼쪽', depth);
  const b = branch('오른쪽', depth);
  const nodes = [...a.nodes, ...b.nodes];
  const result = buildProjectFiles(b.file, nodes);
  expect(result.filename).toBe(b.path);
  expect(result.contents).toEqual({[a.path]:a.file.content, [b.path]:b.file.content});
  expect(getRelativePath(a.file.id, nodes)).toBe(a.path);
});

it.each([30, 64])('폴더 %i개 아래 C17 동명 파일의 진단을 각 ID에 연결한다', depth => {
  const a = branch('left', depth, 'main.c');
  const b = branch('right', depth, 'main.c');
  const result = buildProjectFiles(a.file, [...b.nodes, ...a.nodes]);
  for (const entry of [a, b]) {
    const diag = parseClangDiagnostics('./'+entry.path+':3:2: error: unexpected')[0];
    expect(result.locate(diag)).toMatchObject({fileId:entry.file.id, line:3});
  }
  expect(result.locate(parseClangDiagnostics('main.c:3:2: error: unexpected')[0]).fileId).toBeUndefined();
});

it.each([30, 64])('단일 ZIP을 다시 열어 폴더 %i개 아래 두 파일과 빈 폴더를 확인한다', async depth => {
  const a = branch('왼쪽', depth);
  const b = branch('오른쪽', depth);
  const empty = {...a.nodes[1], name:'비어 있음', id:'empty', parentId:a.nodes[1].id};
  const nodes = [empty, ...a.nodes, ...b.nodes];
  const restored = await roundTrip(() => exportProjectAsZip(project, nodes));
  expect(restored.kind).toBe('project');
  const path = createPathResolver(restored.files);
  const files = restored.files.filter(f=>f.type==='file');
  expect(files).toHaveLength(2);
  expect(Object.fromEntries(files.map(f=>[path(f.id),f.content]))).toEqual({
    [a.path]:a.file.content, [b.path]:b.file.content,
  });
  expect(restored.files.map(f=>path(f.id))).toContain(a.path.replace('main.py','비어 있음'));
  expect(restored.files).toHaveLength(nodes.length);
});

it.each(['v1','v2'])('전체 백업 %s에 깊은 경로와 두 ID를 그대로 보관한다', async version => {
  const a = branch('가', 48);
  const b = branch('나', 48);
  const nodes = [...a.nodes, ...b.nodes];
  const extras = {
    settings: DEFAULT_SETTINGS,
    session: { ...session, activeFileId:b.file.id, openFileIds:[a.file.id,b.file.id], recentFileIds:[b.file.id], testCases:[] },
    layout: { sidebarOpen:true, rightPanelOpen:false, bottomCollapsed:false,
      sidebarWidth:250, rightPanelWidth:360, bottomHeight:180, portraitVizHeight:300 },
  };
  const restored = await roundTrip(() => exportAllProjectsAsZip([project], nodes, version==='v1' ? undefined : extras));
  if (restored.kind !== 'all') throw Error('전체 백업이 필요합니다.');
  expect(restored.files).toEqual(nodes);
  expect(restored.extras).toEqual(version === 'v1' ? undefined : extras);
  expect(buildProjectFiles(b.file, restored.files).filename).toBe(b.path);
});

it('재귀 호출 없이 12,000개 폴더의 전체 경로를 읽는다', () => {
  const entry = branch('루트', 12000);
  expect(getRelativePath(entry.file.id,entry.nodes)).toBe(entry.path);
});

it('순환을 만난 뒤에도 다른 가지의 경로를 올바르게 읽는다', () => {
  const a = branch('a', 70);
  const b = branch('b', 70);
  a.nodes.at(-1)!.parentId = a.nodes[1].id;
  const resolve = createPathResolver([...a.nodes,...b.nodes]);
  expect(() => resolve(a.file.id)).toThrow(/순환/);
  expect(() => resolve(a.nodes[1].id)).toThrow(/순환/);
  expect(resolve(b.file.id)).toBe(b.path);
});

it.each(['자기 참조', '부모 누락', '파일 부모', '다른 프로젝트', 'ID 중복'])('%s 경로로 단일 ZIP을 만들지 않는다', async kind => {
  const { file, nodes } = branch('가지', 2);
  const parent = nodes[1];
  if (kind === '자기 참조') parent.parentId = parent.id;
  if (kind === '부모 누락') file.parentId = 'missing';
  if (kind === '파일 부모') parent.type = 'file';
  if (kind === '다른 프로젝트') parent.projectId = 'other';
  if (kind === 'ID 중복') nodes.push({...file});
  await expect(exportProjectAsZip(project,nodes)).rejects.toThrow(/순환|부모|중복/);
});

it.each(['.', '..', 'a/b', 'a\\b', 'a\0b'])('구분할 수 없는 폴더 이름 %j을 임의의 경로로 해석하지 않는다', name => {
  const { file, nodes } = branch('가지', 3);
  nodes[1].name = name;
  expect(() => buildProjectFiles(file,nodes)).toThrow(/경로/);
});

it.each(['.code-studio.json', 'code-studio-workspace.json'])('식별 파일 %s 덮어쓰기를 방지한다', async name => {
  await expect(exportProjectAsZip(project,[{...base,name}])).rejects.toThrow(/예약/);
});

it.each(['영문', '한글'])('ZIP %s 이름이나 추가 필드가 16비트 길이를 넘으면 중단한다', async kind => {
  const name = kind === '영문' ? 'a'.repeat(65536) : '한'.repeat(21843);
  await expect(exportProjectAsZip(project,[{...base,name}])).rejects.toThrow(/너무 깁니다/);
});

it.each(['file','folder'] as const)('동일 경로의 %s 충돌을 식별하되 전체 백업으로는 양쪽 ID를 복구한다', async type => {
  const nodes = [base, {...base, id:'동일', type, content:type === 'file' ? '변경' : ''}];
  expect(buildProjectFiles(base,nodes).conflict).toBe(true);
  await expect(exportProjectAsZip(project,nodes)).rejects.toThrow(/중복/);
  const all = await roundTrip(() => exportAllProjectsAsZip([project], nodes));
  expect(all.files).toEqual(nodes);
});

it('앱에서 만든 단일 ZIP은 사용자가 만든 __MACOSX 폴더의 소스도 보존한다', async()=>{
  const entry = branch('__MACOSX', 32);
  const result = await roundTrip(() => exportProjectAsZip(project,entry.nodes));
  const files = result.files.filter(node=>node.type==='file');
  expect(files).toHaveLength(1);
  expect(getRelativePath(files[0].id,result.files)).toBe(entry.path);
  expect(files[0].content).toBe(entry.file.content);
});

it('일반 소스 ZIP에서는 기존처럼 운영체제의 __MACOSX 항목을 제외한다', async()=>{
  const zip = new JSZip();
  zip.file('__MACOSX/._main.py','부가 정보');
  zip.file('main.py','print(1)');
  const file = new File([await zip.generateAsync({type:'blob'})],'일반.zip');
  const result = await importBackupZip(file);
  expect(result.files.map(f=>f.name)).toEqual(['main.py']);
});
