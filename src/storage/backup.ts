import { portableSession, readExtras, type BackupExtras } from './backupState';
import type { SqlBase } from '../sql/records';
import type { Textbook } from '../textbook/records';
import JSZip from 'jszip';
import type { FileNode, Project } from '../types/ide';
import { createPathResolver, ProjectPathError } from './projectPaths';

const ALLOWED_EXTENSIONS = ['.py', '.c', '.h', '.txt'];

export function isSupportedFilename(name: string): boolean {
  const lower = name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * 단일 파일을 iPadOS 파일 앱 / 로컬 PC로 내보냅니다.
 */
export function exportSingleFile(file: FileNode): void {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, file.name);
}

/**
 * 프로젝트 전체를 ZIP 파일로 백업합니다. (메타데이터 포함)
 */
export async function exportProjectAsZip(project: Project, projectFiles: FileNode[]): Promise<void> {
  const zip = new JSZip();

  const manifest = {
    format: 'code-studio-backup-v1',
    exportedAt: new Date().toISOString(),
    project: {
      name: project.name,
      description: project.description || '',
    },
  };
  zip.file('.code-studio.json', JSON.stringify(manifest, null, 2));

  const relativePath = createPathResolver(projectFiles);
  const used = new Set(['.code-studio.json', 'code-studio-workspace.json']);
  const utf8 = new TextEncoder();
  for (const node of projectFiles) {
    const relPath = relativePath(node.id);
    if (used.has(relPath)) throw new ProjectPathError('중복되거나 백업용으로 예약된 경로입니다. 이름을 변경하세요.');
    used.add(relPath);
    const dir = node.type === 'folder';
    const entry = dir ? relPath + '/' : relPath;
    // ZIP의 파일명 길이는 UTF-8 바이트 단위의 16비트 값이다.
    const length = utf8.encode(entry).length;
    // 비 ASCII 이름은 JSZip이 추가하는 유니코드 필드(이름과 9바이트)도 한도 안에 있어야 한다.
    if (length + (length === entry.length ? 0 : 9) > 0xffff) throw new ProjectPathError('ZIP에 담기에는 경로가 너무 깁니다.');
    // 빈 폴더도 직접 기록한다. 자식이 먼저 와도 ZIP 도구가 부모를 재귀 생성할 필요가 없다.
    zip.file(entry, dir ? '' : node.content, { dir, createFolders: false });
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const safeName = project.name.replace(/[^\w가-힣\-]+/g, '_') || 'project';
  triggerDownload(blob, `${safeName}_backup.zip`);
}

export interface FullBackup {
  kind: 'all';
  projects: Project[];
  files: FileNode[];
  extras?: BackupExtras;
  exportedAt?: string;
}

// 인자를 두 개만 전달하는 기존 호출은 v1을 유지한다. 앱의 전체 백업은 v2로 만든다.
export function serializeBackup(projects: Project[], files: FileNode[], extras?: BackupExtras) {
  const exportedAt = new Date().toISOString();
  if (!extras) return JSON.stringify({ format: 'code-studio-all-v1', exportedAt, projects, files });
  const session = portableSession(extras.session, projects, files);
  const raw = JSON.stringify({ format: 'code-studio-all-v2', exportedAt, projects, files,
    settings: extras.settings, layout: extras.layout, session, ...(extras.textbooks?.length ? { textbooks: extras.textbooks } : {}),
    ...(extras.databases?.length ? { databases: extras.databases } : {}) });
  // 자동 사본도 실제 가져오기와 같은 검사를 통과해야 교체에 사용할 수 있다.
  parseWorkspace(raw);
  return raw;
}

/** 교재와 SQL 실습 자료를 읽어 함께 담는다. 읽지 못해도 코드와 학습 기록은 백업하고, 무엇이 빠졌는지 알린다. */
export async function exportAllProjectsAsZip(projects: Project[], files: FileNode[], extras?: BackupExtras,
  readBooks?: () => Promise<Textbook[]>, readBases?: () => Promise<SqlBase[]>): Promise<{ missingBooks: boolean; missingBases: boolean }> {
  const zip = new JSZip();
  const [textbooks, databases] = await Promise.all([readBooks?.().catch(() => undefined), readBases?.().catch(() => undefined)]);
  zip.file('code-studio-workspace.json', serializeBackup(projects, files, extras && { ...extras, ...(textbooks ? { textbooks } : {}), ...(databases ? { databases } : {}) }));
  const blob = await zip.generateAsync({ type: 'blob' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `CodeStudio_FullBackup_${dateStr}.zip`);
  return { missingBooks: !!readBooks && !textbooks, missingBases: !!readBases && !databases };
}

/**
 * ZIP 파일에서 프로젝트를 복원합니다. (단일 프로젝트 ZIP 및 일반 소스 ZIP 모두 지원)
 */
export async function importProjectFromZip(
  file: File
): Promise<{ project: Project; files: FileNode[] }> {
  return readProject(await openZip(file), file.name);
}

async function openZip(file: File): Promise<JSZip> {
  try {
    return await JSZip.loadAsync(file, { checkCRC32: true });
  } catch {
    throw new Error('ZIP이 손상되었거나 지원하지 않는 압축 형식입니다.');
  }
}

async function readProject(zip: JSZip, filename: string): Promise<{ project: Project; files: FileNode[] }> {
  const now = Date.now();
  const projectId = `proj_${now}_${Math.random().toString(36).slice(2, 7)}`;

  let projectName = filename.replace(/\.zip$/i, '').replace(/_backup$/i, '') || '가져온 프로젝트';
  let description = 'ZIP 백업에서 복원된 프로젝트';

  let appBackup = false;
  const metaEntry = zip.file('.code-studio.json');
  if (metaEntry) {
    try {
      const parsed = JSON.parse(await metaEntry.async('string'));
      appBackup = parsed?.format === 'code-studio-backup-v1';
      if (parsed?.project?.name) projectName = String(parsed.project.name);
      if (parsed?.project?.description) description = String(parsed.project.description);
    } catch {
      // 메타데이터 파싱 실패 시 기본 이름 사용
    }
  }

  const project: Project = {
    id: projectId,
    name: projectName,
    description,
    isExample: false,
    createdAt: now,
    updatedAt: now,
  };

  const folderIdByPath = new Map<string, string>();
  const nodes: FileNode[] = [];

  const ensureFolder = (folderPath: string): string | null => {
    const clean = folderPath.replace(/^\/+|\/+$/g, '');
    if (!clean) return null;
    if (folderIdByPath.has(clean)) return folderIdByPath.get(clean)!;

    const parts = clean.split('/');
    let parentId: string | null = null;
    let acc = '';
    for (const part of parts) {
      acc = acc ? `${acc}/${part}` : part;
      if (!folderIdByPath.has(acc)) {
        const id = `node_${now}_${Math.random().toString(36).slice(2, 8)}`;
        folderIdByPath.set(acc, id);
        nodes.push({
          id,
          projectId,
          parentId,
          name: part,
          type: 'folder',
          content: '',
          createdAt: now,
          updatedAt: now,
        });
      }
      parentId = folderIdByPath.get(acc)!;
    }
    return parentId;
  };

  const entries = Object.values(zip.files);
  for (const entry of entries) {
    const rel = entry.name.replace(/^\/+/, '');
    if (!rel || rel === '.code-studio.json' || (!appBackup && rel.startsWith('__MACOSX/'))) continue;

    if (entry.dir) {
      ensureFolder(rel);
      continue;
    }

    const parts = rel.split('/');
    const filename = parts.pop()!;
    if (!isSupportedFilename(filename)) continue;

    const parentId = parts.length > 0 ? ensureFolder(parts.join('/')) : null;
    const content = await entry.async('string');
    nodes.push({
      id: `node_${now}_${Math.random().toString(36).slice(2, 8)}`,
      projectId,
      parentId,
      name: filename,
      type: 'file',
      content,
      createdAt: now,
      updatedAt: now,
    });
  }

  return { project, files: nodes };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validBase(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && hasText(value.id) && hasText(value.name)
    && Number.isSafeInteger(value.createdAt) && Number.isSafeInteger(value.updatedAt)
    && (value.isExample === undefined || typeof value.isExample === 'boolean');
}

function isProject(value: unknown): value is Project {
  return validBase(value) && (value.description === undefined || typeof value.description === 'string');
}

function isFileNode(value: unknown): value is FileNode {
  return validBase(value) && hasText(value.projectId) && (value.parentId === null || hasText(value.parentId))
    && (value.type === 'file' || value.type === 'folder') && typeof value.content === 'string';
}

export function parseWorkspace(raw: string): FullBackup {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('전체 백업 JSON을 읽을 수 없습니다.');
  }
  if (!isRecord(data) || (data.format !== 'code-studio-all-v1' && data.format !== 'code-studio-all-v2')) {
    throw new Error('지원하지 않는 전체 백업 형식입니다.');
  }
  if (!hasText(data.exportedAt) || !Number.isFinite(Date.parse(data.exportedAt))) {
    throw new Error('백업 생성 시각이 올바르지 않습니다.');
  }
  const { projects, files } = data;
  if (!Array.isArray(projects) || projects.length === 0 || !projects.every(isProject)) {
    throw new Error('프로젝트 목록이나 필수 정보가 올바르지 않습니다.');
  }
  if (!Array.isArray(files) || !files.every(isFileNode)) {
    throw new Error('파일 또는 폴더의 필수 정보가 올바르지 않습니다.');
  }
  const projectIds = new Set(projects.map(p => p.id));
  if (projectIds.size !== projects.length) throw new Error('중복된 프로젝트 ID가 있습니다.');
  const nodes = new Map(files.map(f => [f.id, f]));
  if (nodes.size !== files.length) throw new Error('파일 또는 폴더 ID가 중복되었습니다.');

  // 부모가 뒤에 나와도 검사한다. 검사를 마친 경로는 다시 따라가지 않는다.
  const checked = new Set<string>();
  for (const file of files) {
    if (!projectIds.has(file.projectId)) throw new Error('소속 프로젝트가 없는 항목이 있습니다.');
    const path = new Set<string>();
    let node = file;
    while (node.parentId !== null && !checked.has(node.id)) {
      if (path.has(node.id)) throw new Error('폴더가 순환 참조합니다.');
      path.add(node.id);
      const parent = nodes.get(node.parentId);
      if (!parent || parent.type !== 'folder' || parent.projectId !== file.projectId) {
        throw new Error('같은 프로젝트에 올바른 부모 폴더가 없습니다.');
      }
      node = parent;
    }
    for (const id of path) checked.add(id);
  }
  if (data.format === 'code-studio-all-v2') {
    return { kind: 'all', projects, files, exportedAt: data.exportedAt, extras: readExtras(data, projectIds, nodes) };
  }
  return { kind: 'all', projects, files };
}

/**
 * 전체 백업 ZIP (v1·v2) 또는 단일 프로젝트 ZIP을 자동 판별하여 복원합니다.
 */
export async function importBackupZip(
  file: File
): Promise<
  | FullBackup
  | { kind: 'project'; project: Project; files: FileNode[] }
> {
  const zip = await openZip(file);
  const fullEntry = zip.file('code-studio-workspace.json');
  // 전체 백업의 오류를 단일 프로젝트로 잘못 처리하지 않는다.
  if (fullEntry) return parseWorkspace(await fullEntry.async('string'));
  const single = await readProject(zip, file.name);
  return { kind: 'project', ...single };
}

/**
 * 선택한 로컬 텍스트/코드 파일들을 읽어 FileNode 배열로 변환합니다.
 */
export async function importLooseFiles(
  fileList: FileList,
  projectId: string,
  parentId: string | null
): Promise<FileNode[]> {
  const now = Date.now();
  const imported: FileNode[] = [];
  // 입력란을 비우면 고른 목록도 함께 비워진다. 첫 파일을 읽기 전에 옮겨 둔다.
  const chosen = Array.from(fileList);
  for (const [i, f] of chosen.entries()) {
    if (!isSupportedFilename(f.name)) continue;
    const content = await f.text();
    imported.push({
      id: `node_${now}_${i}_${Math.random().toString(36).slice(2, 7)}`,
      projectId,
      parentId,
      name: f.name,
      type: 'file',
      content,
      createdAt: now,
      updatedAt: now,
    });
  }
  return imported;
}
