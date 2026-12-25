import { useMemo, useState } from 'react';
import type { RestoreResult } from './db';
import type { SaveKey } from './saveKeys';

export interface SaveStatus {
  local: boolean | null;
  pending: boolean;
  failed: boolean;
  lastSaved: number | null;
  manual: boolean;
  blocked: boolean;
}

const initial: SaveStatus = {
  local: null, pending: false, failed: false, lastSaved: null, manual: false, blocked: false,
};

// 파일별로 마지막 요청만 반영한다. 다른 파일이나 화면 배치의 저장이 오류를 지우면 안 된다.
export function useSaveStatus() {
  const [status, setStatus] = useState(initial);
  const monitor = useMemo(() => {
    const pending = new Map<SaveKey, symbol>();
    const failed = new Set<SaveKey>();
    const manual = new Set<SaveKey>();
    let local: boolean | null = null;
    let lastSaved: number | null = null;
    let changed = false;

    function publish() {
      if (changed && local && !pending.size && !failed.size && !manual.size) {
        lastSaved = Date.now();
        changed = false;
      }
      const next: SaveStatus = {
        local, lastSaved, pending: pending.size > 0, failed: failed.size > 0,
        manual: manual.size > 0, blocked: failed.has('workspace'),
      };
      setStatus(old => (Object.keys(next) as (keyof SaveStatus)[]).every(k => next[k] === old[k]) ? old : next);
    }

    function reset(result: RestoreResult, restored = true) {
      pending.clear();
      failed.clear();
      manual.clear();
      if (!result.indexedDB) failed.add('workspace');
      lastSaved = null;
      local = result.localStorage;
      changed = restored;
      publish();
    }

    function queue(key: SaveKey, enabled: boolean) {
      changed = true;
      if (enabled) pending.set(key, Symbol());
      else {
        pending.delete(key);
        manual.add(key);
      }
      publish();
    }

    async function track(keys: SaveKey[], operation: Promise<boolean>) {
      const request = Symbol();
      for (const key of keys) {
        pending.set(key, request);
        manual.delete(key);
        if (key.startsWith('file:') || key.startsWith('project:')) changed = true;
      }
      publish();
      const ok = await operation.catch(() => false);
      for (const key of keys) {
        if (pending.get(key) !== request) continue;
        pending.delete(key);
        if (ok) failed.delete(key);
        else failed.add(key);
      }
      publish();
      return ok;
    }

    return {
      track, queue, reset,
      snapshot(ok: boolean) { local = ok; publish(); },
      unresolved: () => [...new Set([...failed, ...manual, ...pending.keys()])],
      hasFailures: () => failed.size > 0,
      needsRetry: (active: SaveKey) => failed.size > 0 || [...manual].some(key => key !== active),
    };
  }, []);
  return { status, monitor };
}

export type SaveMonitor = ReturnType<typeof useSaveStatus>['monitor'];
