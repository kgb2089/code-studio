import { createPathResolver } from '../storage/projectPaths';
import type { Diagnostic, FileNode } from '../types/ide';

function normalizePath(raw: string) {
  const path = raw.replace(/\\/g, '/');
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path)) return null;
  const parts: string[] = [];
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!parts.pop()) return null;
    } else parts.push(part);
  }
  return parts.join('/');
}

// 같은 경로가 두 번 등록되면 순서로 대상을 정하지 않는다.
function register(index: Map<string, string | null>, key: string, id: string) {
  index.set(key, index.has(key) ? null : id);
}

// 실행 시점의 파일 ID를 보존한다. 응답을 기다리는 동안 탭이나 프로젝트가 바뀔 수 있다.
export function buildProjectFiles(active: FileNode, files: FileNode[]) {
  const project = files.filter(node => node.projectId === active.projectId);
  const contents: Record<string, string> = Object.create(null);
  const paths = new Map<string, string | null>();
  const names = new Map<string, string | null>();
  let filename = active.name;
  let conflict = false;
  const relativePath = createPathResolver(project);
  const used = new Set<string>();
  for (const node of project) {
    const path = relativePath(node.id);
    if (used.has(path)) conflict = true;
    used.add(path);
    if (node.type !== 'file') continue;
    if (!(path in contents)) contents[path] = node.content;
    if (node.id === active.id) filename = path;
    const key = normalizePath(path);
    if (key) register(paths, key, node.id);
    register(names, node.name, node.id);
  }

  function locate(diagnostic: Diagnostic): Diagnostic {
    const path = normalizePath(diagnostic.file);
    // 루트 파일도 정확한 경로다. 경로 정보가 없는 경우에만 유일한 이름으로 보완한다.
    const id = path && paths.has(path) ? paths.get(path)
      : path && !/[\\/]/.test(diagnostic.file) ? names.get(path) : null;
    return { ...diagnostic, fileId: id ?? undefined };
  }
  return { filename, contents, locate, conflict };
}
