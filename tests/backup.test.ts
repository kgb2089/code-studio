// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import JSZip from 'jszip';
import { exportAllProjectsAsZip, exportProjectAsZip, importBackupZip } from '../src/storage/backup';
import { createInitialData } from '../src/storage/defaults';

function manifest() {
  const { projects, files } = createInitialData();
  return { format: 'code-studio-all-v1', exportedAt: new Date().toISOString(), projects, files };
}

async function read(zip: JSZip) {
  return importBackupZip(new File([await zip.generateAsync({ type: 'blob' })], '예제.zip'));
}

function parse(value: unknown) {
  const zip = new JSZip();
  zip.file('code-studio-workspace.json', JSON.stringify(value));
  zip.file('main.py', 'print(1)');
  return read(zip);
}

async function roundTrip(exporter: () => Promise<void>) {
  let blob!: Blob;
  vi.stubGlobal('URL', { createObjectURL: (b: Blob) => { blob = b; return 'blob:test'; }, revokeObjectURL() {} });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  await exporter();
  return importBackupZip(new File([blob], '백업.zip'));
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('알 수 없는 형식과 빈 프로젝트 객체를 거부한다', async () => {
  await expect(parse({ format: 'unknown', projects: [{}], files: [] })).rejects.toThrow();
});

it('앱에서 내보낸 전체 ZIP을 그대로 복원한다', async () => {
  const { projects, files } = manifest();
  expect(await roundTrip(() => exportAllProjectsAsZip(projects, files))).toEqual({ kind: 'all', projects, files });
});

it('빈 파일 목록도 정상 프로젝트라면 복원한다', async () => {
  const { projects } = manifest();
  await expect(parse({ ...manifest(), projects, files: [] })).resolves.toEqual({ kind: 'all', projects, files: [] });
});

it('순서가 섞인 폴더와 파일도 보존한다', async () => {
  const { projects, files } = manifest();
  const folder = { ...files[0], id: 'folder', name: '연습', type: 'folder', content: '' };
  const nodes = [{ ...files[0], parentId: 'folder' }, folder];
  await expect(parse({ ...manifest(), projects, files: nodes })).resolves.toEqual({ kind: 'all', projects, files: nodes });
});

const cases: [string, (m: ReturnType<typeof manifest>) => unknown][] = [
  ['형식 불일치', m => ({ ...m, format: 'unknown' })],
  ['생성 시각 누락', m => ({ ...m, exportedAt: undefined })],
  ['빈 프로젝트 목록', m => ({ ...m, projects: [] })],
  ['파일 배열 누락', m => ({ ...m, files: null })],
  ['잘못된 프로젝트', m => ({ ...m, projects: [{}], files: [] })],
  ['비어 있는 ID', m => ({ ...m, projects: [{ ...m.projects[0], id: '  ' }], files: [] })],
  ['프로젝트 중복', m => ({ ...m, projects: [...m.projects, m.projects[0]] })],
  ['파일 중복', m => ({ ...m, files: [...m.files, m.files[0]] })],
  ['잘못된 시각', m => ({ ...m, files: [{ ...m.files[0], updatedAt: '어제' }] })],
  ['본문 누락', m => ({ ...m, files: [{ ...m.files[0], content: undefined }] })],
  ['잘못된 유형', m => ({ ...m, files: [{ ...m.files[0], type: 'unknown' }] })],
  ['없는 프로젝트', m => ({ ...m, files: [{ ...m.files[0], projectId: 'unknown' }] })],
  ['없는 폴더', m => ({ ...m, files: [{ ...m.files[0], parentId: 'unknown' }] })],
  ['파일을 부모로 지정', m => ({ ...m, files: [m.files[0], { ...m.files[1], parentId: m.files[0].id }] })],
  ['다른 프로젝트의 폴더', m => ({ ...m, files: [
    { ...m.files[0], type: 'folder', content: '', projectId: m.projects[1].id },
    { ...m.files[1], parentId: m.files[0].id },
  ] })],
  ['자기 참조', m => ({ ...m, files: [{ ...m.files[0], content: '', type: 'folder', parentId: m.files[0].id }] })],
  ['순환 참조', m => ({ ...m, files: [
    { ...m.files[0], type: 'folder', content: '', parentId: m.files[1].id },
    { ...m.files[1], type: 'folder', content: '', parentId: m.files[0].id },
  ] })],
];
it.each(cases)('%s 오류를 단일 프로젝트로 넘기지 않는다', async (_, change) => {
  await expect(parse(change(manifest()))).rejects.toThrow();
});

it('단일 백업을 새 ID로 가져오고 일반 소스 ZIP도 지원한다', async () => {
  const { projects, files } = manifest();
  const project = projects[0];
  const imported = await roundTrip(() => exportProjectAsZip(project, [files[0]]));
  expect(imported).toMatchObject({ kind: 'project', project: { name: project.name }, files: [{ content: files[0].content }] });
  if (imported.kind === 'project') expect(imported.project.id).not.toBe(project.id);
  const zip = new JSZip();
  zip.file('src/main.py', 'print("한글")');
  await expect(read(zip)).resolves.toMatchObject({ kind: 'project', project: { name: '예제' },
    files: expect.arrayContaining([expect.objectContaining({ name: 'main.py', content: 'print("한글")' })]) });
});

it('잘못된 JSON과 손상된 ZIP에는 한국어 오류를 반환한다', async () => {
  const zip = new JSZip();
  zip.file('code-studio-workspace.json', '{');
  await expect(read(zip)).rejects.toThrow(/백업/);
  await expect(importBackupZip(new File(['손상'], '오류.zip'))).rejects.toThrow(/손상/);
});

it('JSON 문법이 유지되어도 CRC가 다른 백업은 거부한다', async () => {
  const zip = new JSZip();
  zip.file('code-studio-workspace.json', JSON.stringify(manifest()));
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' });
  const pattern = new TextEncoder().encode('main.py');
  const pos = bytes.findIndex((_, index) => pattern.every((b, j) => bytes[index + j] === b));
  expect(pos).toBeGreaterThan(0);
  bytes[pos] = 'M'.charCodeAt(0);
  await expect(importBackupZip(new File([bytes], '손상.zip'))).rejects.toThrow(/손상/);
});

it.each([32, 256])('단일 ZIP에서 파일 %i개와 동명 파일의 폴더를 보존하고 ID를 반복 순회하지 않는다', async count => {
  const { projects, files:[base] } = manifest();
  const folders = ['왼쪽', '오른쪽', '빈 폴더'].map(name => ({
    ...base, type:'folder' as const, id:name, name, content:'',
  }));
  let reads = 0;
  const nodes = Array.from({length:count}, (_,i) => ({
    ...base, name:'이름'+Math.floor(i/2)+'.py', content:String(i), parentId:folders[i%2].id,
    get id() { reads++; return 'id'+i; },
  }));
  const result = await roundTrip(() => exportProjectAsZip(projects[0], [...nodes, ...folders]));
  expect(reads).toBeLessThanOrEqual(count * 5);
  if (result.kind !== 'project') throw Error('단일 프로젝트 형식이 아님');
  const names = new Map(result.files.filter(f=>f.type==='folder').map(f=>[f.id,f.name]));
  expect([...names.values()].sort()).toEqual(folders.map(f=>f.name).sort());
  const actual = result.files.filter(f=>f.type==='file').map(f=>[names.get(f.parentId!), f.name, f.content]);
  expect(actual).toEqual(nodes.map(f=>[f.parentId,f.name,f.content]));
});
