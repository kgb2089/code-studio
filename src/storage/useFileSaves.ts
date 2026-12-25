import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { fileKey } from './saveKeys';
import { type SaveMonitor } from './useSaveStatus';
import type { FileNode } from '../types/ide';
import { compactSnapshot, saveFileNode, saveFileNodes } from './db';

// 편집 대기열의 타이머와 재시도는 이 훅에서만 관리한다.
export function useFileSaves(filesRef: RefObject<FileNode[]>, restoreLock: RefObject<boolean>, monitor: SaveMonitor) {
  const pendingSaves = useRef(new Map<string, { node: FileNode; timer?: number }>());

  // 같은 파일의 입력만 합치고, 가장 먼저 만료되는 타이머에서 전체 대기를 한 번에 쓴다.
  const discardPending = useCallback((id: string) => {
    const entry = pendingSaves.current.get(id);
    if (entry) window.clearTimeout(entry.timer);
    pendingSaves.current.delete(id);
  }, []);

  const writePendingFiles = useCallback(async (manual?: FileNode) => {
    const nodes = new Map<string, FileNode>();
    for (const { node, timer } of pendingSaves.current.values()) {
      window.clearTimeout(timer);
      nodes.set(node.id, node);
    }
    pendingSaves.current.clear();
    if (manual) nodes.set(manual.id, manual);
    const batch = [...nodes.values()];
    const saved = await monitor.track(batch.map(node => fileKey(node.id)),
      batch.length === 1 ? saveFileNode(batch[0]) : saveFileNodes(batch));
    if (!saved) {
      // 실패한 묶음 전체를 다음 저장에서 재시도한다. 그 사이 바뀌거나 삭제된 항목은 제외한다.
      const current = new Set(filesRef.current);
      const unresolved = new Set(monitor.unresolved());
      for (const node of batch) {
        if (current.has(node) && unresolved.has(fileKey(node.id)) && !pendingSaves.current.has(node.id)) {
          pendingSaves.current.set(node.id, { node });
        }
      }
    }
    return saved;
  }, [monitor]);

  const flushPendingSave = useCallback(() => {
    if (restoreLock.current) return;
    if (pendingSaves.current.size) void writePendingFiles();
  }, [writePendingFiles]);

  // 앱 전환·종료 직전 대기 중인 파일 저장
  useEffect(() => {
    const close = () => {
      if (restoreLock.current) return;
      compactSnapshot();
      flushPendingSave();
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') close();
    };
    window.addEventListener('pagehide', close);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      close();
      window.removeEventListener('pagehide', close);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [flushPendingSave]);

  const schedule = useCallback((node: FileNode, autoSave: boolean) => {
    discardPending(node.id);
    monitor.queue(fileKey(node.id), autoSave);
    if (autoSave) {
      pendingSaves.current.set(node.id, {
        node, timer: window.setTimeout(flushPendingSave, 150),
      });
    }
  }, [discardPending, flushPendingSave, monitor]);

  const discardProject = useCallback((projectId: string) => {
    for (const { node } of pendingSaves.current.values()) {
      if (node.projectId === projectId) discardPending(node.id);
    }
  }, [discardPending]);

  const pause = useCallback(() => {
    for (const { timer } of pendingSaves.current.values()) window.clearTimeout(timer);
  }, []);

  const clear = useCallback(() => {
    pause();
    pendingSaves.current.clear();
  }, [pause]);

  return { schedule, discardPending, discardProject, pause, clear, flushPendingSave, writePendingFiles };
}
