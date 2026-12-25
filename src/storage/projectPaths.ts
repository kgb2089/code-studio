import type { FileNode } from '../types/ide';

export class ProjectPathError extends Error {}

export function nameError(name: string): string | null {
  if (!name) return '이름을 입력해 주세요.';
  if (name === '.' || name === '..' || /[\\/\0]/.test(name)) {
    return '이름에 경로 구분자를 넣거나 점 한두 개만 사용할 수 없습니다.';
  }
  return null;
}

export function nameTaken(files: readonly FileNode[], projectId: string, parentId: string | null,
                          name: string, exceptId?: string) {
  return files.some(f => f.projectId === projectId && f.parentId === parentId && f.id !== exceptId && f.name === name);
}

// 한 작업 안에서만 ID와 폴더 경로를 공유한다. 다음 작업에서는 이동·이름 변경을 반영한다.
export function createPathResolver(files: readonly FileNode[]) {
  const byId = new Map<string, FileNode>();
  const folders = new Map<string, string>();
  for (const file of files) {
    const id = file.id;
    if (byId.has(id)) throw new ProjectPathError('중복된 파일 또는 폴더 ID가 있습니다.');
    byId.set(id, file);
  }

  return (fileId: string): string => {
    let node = byId.get(fileId);
    if (!node) throw new ProjectPathError('파일 또는 폴더를 찾을 수 없습니다.');
    const pending: FileNode[] = [];
    const visited = new Set<string>();
    let path = '';
    // 깊이로 잘라내면 서로 다른 경로가 겹친다. 같은 ID를 다시 방문했을 때만 순환이다.
    while (true) {
      const id = node.id;
      const known = folders.get(id);
      if (known !== undefined) {
        path = known;
        break;
      }
      if (visited.has(id)) throw new ProjectPathError('폴더가 순환 참조합니다.');
      visited.add(id);
      const error = nameError(node.name);
      if (error) throw new ProjectPathError(error);
      pending.push(node);
      if (node.parentId === null) break;
      const parent: FileNode | undefined = byId.get(node.parentId);
      if (!parent || parent.type !== 'folder' || parent.projectId !== node.projectId) {
        throw new ProjectPathError('같은 프로젝트에 올바른 부모 폴더가 없습니다.');
      }
      node = parent;
    }
    while (pending.length) {
      const item = pending.pop()!;
      path = path ? path + '/' + item.name : item.name;
      if (item.type === 'folder') folders.set(item.id, path);
    }
    return path;
  };
}

export function getRelativePath(fileId: string, allFiles: FileNode[]): string {
  return createPathResolver(allFiles)(fileId);
}

// 이동 창을 열 때와 실제 변경 직전에 같은 조건을 적용한다.
export function moveTargets(node: FileNode, files: readonly FileNode[]) {
  const folders = files.filter(f => f.projectId === node.projectId && f.type === 'folder');
  if (node.type === 'file') return folders;
  const children = new Map<string, string[]>();
  for (const folder of folders) {
    if (folder.parentId === null) continue;
    const ids = children.get(folder.parentId) ?? [];
    ids.push(folder.id);
    children.set(folder.parentId, ids);
  }
  const blocked = new Set([node.id]);
  // Set 순회 중 추가한 자손도 방문하며, 이미 들어 있는 ID는 중복되지 않는다.
  for (const id of blocked) {
    for (const child of children.get(id) ?? []) blocked.add(child);
  }
  return folders.filter(folder => !blocked.has(folder.id));
}
