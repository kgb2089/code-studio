import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { FileNode, Project } from '../types/ide';
import { changeHistory } from './db';
import { autoEvery, stateOf, takeVersion, type Taken, type VersionKind } from './history/records';

/** 편집이 이어지는 동안 바로 쓰지 않고 잠깐 모아 쓴다. */
const delay = 1500;

/** 편집하는 프로젝트의 버전을 저절로 남긴다. 실패해도 본문 저장에는 영향을 주지 않는다. */
export function useHistory({ ready, epoch, files, projects, restoreLock }: {
  ready: boolean;
  /** 작업 공간을 통째로 바꾸면 달라진다. 그 전후를 편집으로 보지 않는다. */
  epoch: number;
  files: FileNode[];
  projects: Project[];
  restoreLock: RefObject<boolean>;
}) {
  const latest = useRef({ files, projects });
  latest.current = { files, projects };
  const seen = useRef<{ epoch: number; files: FileNode[]; last: Map<string, number> }>(undefined);
  const timers = useRef(new Set<number>());

  const capture = useCallback(async (projectId: string, kind: VersionKind, note?: string, from?: FileNode[]): Promise<Taken | { reason: 'failed' }> => {
    const project = latest.current.projects.find(item => item.id === projectId);
    if (!project || restoreLock.current) return { reason: 'failed' };
    const state = stateOf(projectId, from ?? latest.current.files);
    let taken: Taken | undefined;
    const saved = await changeHistory(project, old => {
      taken = takeVersion(old, project, state, kind, Date.now(), note);
      return 'history' in taken ? taken.history : undefined;
    });
    return saved && taken ? taken : { reason: 'failed' };
  }, [restoreLock]);

  useEffect(() => {
    if (!ready || restoreLock.current) return;
    const before = seen.current;
    seen.current = { epoch, files, last: before?.epoch === epoch ? before.last : new Map() };
    if (!before || before.epoch !== epoch || before.files === files) return;
    const old = new Map(before.files.map(file => [file.id, file])), now = Date.now(), here = new Set(files.map(file => file.id));
    const changed = new Set<string>(), deleted = new Set<string>();
    for (const file of files) { const was = old.get(file.id); if (was && was !== file && was.type === 'file' && (was.content !== file.content || was.name !== file.name || was.parentId !== file.parentId)) changed.add(file.projectId); }
    for (const file of before.files) if (!here.has(file.id) && file.type === 'file' && file.content) deleted.add(file.projectId);
    for (const id of new Set([...changed, ...deleted])) {
      const last = seen.current.last.get(id);
      if (!deleted.has(id) && last !== undefined && now - last < autoEvery) continue;
      seen.current.last.set(id, now);
      // 바뀌기 바로 전의 모습을 남긴다.
      const kind = deleted.has(id) ? 'delete' : 'auto', snapshot = before.files;
      const timer = window.setTimeout(() => { timers.current.delete(timer); void capture(id, kind, undefined, snapshot); }, delay);
      timers.current.add(timer);
    }
  }, [ready, epoch, files, restoreLock, capture]);
  useEffect(() => { const waiting = timers.current; return () => { waiting.forEach(timer => window.clearTimeout(timer)); waiting.clear(); }; }, []);

  return { capture };
}
export type CaptureVersion = ReturnType<typeof useHistory>['capture'];
