import type { EngineStatus, StudyLanguage as Language } from '../types/ide';

interface EngineManifestEntry {
  name: string;
  version: string;
  cacheName: string;
  totalBytes: number;
  directory: string;
  files: Array<{ path: string; size: number; sha256: string }>;
}

interface EngineManifest {
  engines: Record<Language, EngineManifestEntry>;
}

declare global {
  const __ENGINE_MANIFEST__: EngineManifest;
}

function cacheKey(info: EngineManifestEntry) {
  return info.cacheName + ':' + new URL(getBaseUrl()).pathname;
}

// 4단계 워커가 아직 이전 캐시를 제공하는 전환 구간에는 준비 완료를 표시하지 않는다.
function supportsEngine(info: EngineManifestEntry): Promise<boolean> {
  const controller = navigator.serviceWorker?.controller;
  if (!controller || typeof MessageChannel === 'undefined') return Promise.resolve(false);
  return new Promise(resolve => {
    const { port1, port2 } = new MessageChannel();
    const finish = (ok: boolean) => {
      clearTimeout(timer);
      port1.close();
      resolve(ok && navigator.serviceWorker?.controller === controller);
    };
    const timer = setTimeout(() => finish(false), 3000);
    port1.onmessage = event => finish(event.data === true);
    try {
      controller.postMessage({ type: 'CHECK_ENGINE', key: cacheKey(info) }, [port2]);
    } catch {
      finish(false);
    }
  });
}

function getBaseUrl(): string {
  // Vite base './' 지원: 현재 문서 경로 기준 상대 경로 계산
  const href = window.location.href;
  const url = new URL('./', href);
  return url.href;
}

export async function loadEngineManifest(): Promise<EngineManifest> {
  // 앱과 워커 모두 빌드에 포함된 동일한 파일 목록을 쓴다.
  return __ENGINE_MANIFEST__;
}

/**
 * Safari/iPadOS에서 브라우저가 캐시를 임의로 삭제하지 않도록 영구 저장 권한을 요청합니다.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      return await navigator.storage.persist();
    }
  } catch {
    // 지원하지 않는 환경 무시
  }
  return false;
}

/**
 * 특정 언어의 실행 엔진 파일이 모두 Cache API에 저장되어 오프라인 실행이 가능한지 확인합니다.
 */
export async function checkEngineCacheStatus(lang: Language): Promise<EngineStatus> {
  try {
    const manifest = await loadEngineManifest();
    const info = manifest.engines[lang];
    if (!('caches' in window)) {
      return {
        state: 'idle',
        cached: false,
        version: info.version,
        totalBytes: info.totalBytes,
        downloadedBytes: 0,
        progress: 0,
        message: '브라우저가 Cache API를 지원하지 않습니다.',
      };
    }

    const cache = await caches.open(cacheKey(info));
    let cachedBytes = 0;
    let allPresent = await supportsEngine(info);
    const base = getBaseUrl();

    for (const f of info.files) {
      const fullUrl = new URL(f.path, base).href;
      const match = await cache.match(fullUrl, { ignoreSearch: true });
      if (match?.headers.get('X-Code-Studio-SHA256') === f.sha256) {
        cachedBytes += f.size;
      } else {
        allPresent = false;
      }
    }

    const progress = info.totalBytes > 0 ? Math.round((cachedBytes / info.totalBytes) * 100) : 0;

    return {
      state: allPresent ? 'ready' : 'idle',
      cached: allPresent,
      version: info.version,
      totalBytes: info.totalBytes,
      downloadedBytes: cachedBytes,
      progress,
      message: allPresent ? '오프라인 캐시 완료' : '미설치 (실행 시 또는 다운로드 시 설치)',
    };
  } catch (err) {
    return {
      state: 'error',
      cached: false,
      version: 'unknown',
      totalBytes: 0,
      downloadedBytes: 0,
      progress: 0,
      message: '엔진 상태 확인 실패',
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * 지정한 엔진의 모든 WASM/리소스 파일을 스트리밍 다운로드하여 Cache API에 저장하고
 * 바이트 단위 진행률(0~100%)을 콜백으로 전달합니다.
 */
export async function downloadAndCacheEngine(
  lang: Language,
  onProgress: (status: EngineStatus) => void,
  reinstall = false
): Promise<EngineStatus> {
  await requestPersistentStorage();
  const manifest = await loadEngineManifest();
  const info = manifest.engines[lang];
  const base = getBaseUrl();

  if (!('caches' in window) || !(await supportsEngine(info))) {
    throw new Error('오프라인 저장을 사용할 수 없습니다. 온라인에서 앱을 다시 열어 주세요.');
  }
  const cache = await caches.open(cacheKey(info));
  let completedBytes = 0;

  onProgress({
    state: 'downloading',
    cached: false,
    version: info.version,
    totalBytes: info.totalBytes,
    downloadedBytes: 0,
    progress: 0,
    message: `${info.name} 다운로드 시작...`,
  });

  for (const file of info.files) {
    const fileUrl = new URL(file.path, base).href;

    // 이미 캐시되어 있으면 재다운로드 건너뛰기
    if (!reinstall) {
      const existing = await cache.match(fileUrl, { ignoreSearch: true });
      if (existing?.headers.get('X-Code-Studio-SHA256') === file.sha256) {
        completedBytes += file.size;
        const pct = Math.min(100, Math.round((completedBytes / info.totalBytes) * 100));
        onProgress({
          state: 'downloading',
          cached: false,
          version: info.version,
          totalBytes: info.totalBytes,
          downloadedBytes: completedBytes,
          progress: pct,
          message: `캐시 확인 중... (${pct}%)`,
        });
        continue;
      }
    }

    const resp = await fetch(fileUrl + '?install=1', { cache: 'no-store' });
    if (!resp.ok) {
      throw new Error(`파일 다운로드 실패 (${resp.status}): ${file.path}`);
    }

    const merged = new Uint8Array(file.size);
    let fileLoaded = 0;

    if (resp.body) {
      const reader = resp.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          if (fileLoaded + value.byteLength > file.size) {
            await reader.cancel();
            throw new Error('예상 크기 초과 · ' + file.path);
          }
          merged.set(value, fileLoaded);
          fileLoaded += value.byteLength;
          const totalNow = Math.min(info.totalBytes, completedBytes + fileLoaded);
          const pct = info.totalBytes > 0 ? Math.min(100, Math.round((totalNow / info.totalBytes) * 100)) : 0;
          onProgress({
            state: 'downloading',
            cached: false,
            version: info.version,
            totalBytes: info.totalBytes,
            downloadedBytes: totalNow,
            progress: pct,
            message: `${file.path.split('/').pop()} 다운로드 중 (${pct}%)`,
          });
        }
      }
    } else {
      const buf = new Uint8Array(await resp.arrayBuffer());
      if (buf.byteLength === file.size) merged.set(buf);
      fileLoaded = buf.byteLength;
    }

    completedBytes += file.size;

    if (fileLoaded !== file.size) throw new Error('다운로드 크기 불일치 · ' + file.path);
    {
      // Safari 오프라인 WASM MIME 타입 및 비리디렉션 Response 보장
      const hash = await crypto.subtle.digest('SHA-256', merged);
      const actual = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
      if (actual !== file.sha256) throw new Error('다운로드 내용 불일치 · ' + file.path);
      const headers = new Headers({ 'X-Code-Studio-SHA256': actual });
      if (file.path.endsWith('.wasm')) {
        headers.set('Content-Type', 'application/wasm');
      } else if (file.path.endsWith('.mjs') || file.path.endsWith('.js')) {
        headers.set('Content-Type', 'application/javascript; charset=utf-8');
      } else if (file.path.endsWith('.json')) {
        headers.set('Content-Type', 'application/json; charset=utf-8');
      } else {
        headers.set('Content-Type', 'application/octet-stream');
      }
      headers.set('Content-Length', String(merged.byteLength));

      const cleanResponse = new Response(merged, {
        status: 200,
        statusText: 'OK',
        headers,
      });
      await cache.put(fileUrl, cleanResponse);
    }
  }

  const finalStatus = await checkEngineCacheStatus(lang);
  if (!finalStatus.cached) throw new Error('오프라인 저장을 확인하지 못했습니다. 저장 공간과 앱 버전을 확인하세요.');
  onProgress(finalStatus);
  return finalStatus;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
