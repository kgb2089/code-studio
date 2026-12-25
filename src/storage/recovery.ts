import type { FileNode } from '../types/ide';

export interface RecoveryPoint {
  fileId: string;
  projectId: string;
  createdAt: number;
  recordedAt: number;
  content: string;
  source: 'auto' | 'manual';
}

export const MAX_RECOVERY_LENGTH = 262144;
export const recoveryKey = (id: string) => 'recovery:' + id;

export function validPoint(data: unknown, file: FileNode): data is RecoveryPoint {
  const point = data as Partial<RecoveryPoint> | null;
  return !!point && point.fileId === file.id && point.projectId === file.projectId
    && point.createdAt === file.createdAt && Number.isSafeInteger(point.recordedAt)
    && (point.source === 'auto' || point.source === 'manual')
    && typeof point.content === 'string' && point.content.length <= MAX_RECOVERY_LENGTH;
}

// 원본과 같은 폴더에서 확장자를 유지하며 사용하지 않은 이름을 고른다.
export function recoveryFilename(file: FileNode, files: FileNode[]) {
  const names = new Set(files.filter(f => f.projectId === file.projectId && f.parentId === file.parentId)
    .map(f => f.name));
  const dot = file.name.lastIndexOf('.');
  const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
  const ext = dot > 0 ? file.name.slice(dot) : '';
  let number = 1;
  let name = stem + '_복구' + ext;
  while (names.has(name)) name = stem + '_복구_' + (++number) + ext;
  return name;
}
