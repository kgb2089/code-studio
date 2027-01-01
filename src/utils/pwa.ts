/// <reference types="vite/client" />
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createUpdates, type Updates, type UpdateState } from './appUpdate';

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
  const iosStandalone = (window.navigator as any)?.standalone === true;
  return mq || iosStandalone;
}

export function isIPadOrTouchDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  // iPadOS 13+ Safari reports Macintosh with multi-touch support
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isIOS || isIPadOS || navigator.maxTouchPoints > 0;
}

export function syncThemeColor(theme: 'dark' | 'light'): void {
  const color = theme === 'dark' ? '#0f172a' : '#f8fafc';
  const meta = document.getElementById('theme-color-meta') as HTMLMetaElement | null;
  if (meta) {
    meta.content = color;
  }
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.classList.toggle('light', theme === 'light');
  document.body.style.backgroundColor = color;
}

let updates: Updates | undefined;
const still = () => () => undefined;
/** 새 버전이 어디까지 왔는지 화면에 알린다. */
export const useUpdateState = (): UpdateState => useSyncExternalStore(updates?.subscribe ?? still, updates?.get ?? (() => 'none' as const));
/** 새 버전을 받은 비율. 모르면 0이다. */
export const useUpdatePercent = (): number => useSyncExternalStore(updates?.subscribe ?? still, updates?.percent ?? (() => 0));

export async function registerServiceWorker(): Promise<void> {
  if (import.meta.env.DEV || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  let memory: Storage | undefined;
  try { memory = window.sessionStorage; } catch { /* 셀 수 없으면 알리기만 한다. */ }
  updates = createUpdates({ container: navigator.serviceWorker, activate: updateAppShell, reload: () => window.location.reload(), memory });
  for (const kind of ['pointerdown', 'keydown'] as const) window.addEventListener(kind, () => updates!.touch(), { capture: true, once: true, passive: true });
  try {
    const swUrl = new URL('./sw.js', window.location.href).href;
    const reg = await navigator.serviceWorker.register(swUrl, { scope: './', updateViaCache: 'none' });
    updates!.start(reg);
    const look = () => { if (navigator.onLine) reg.update().catch(() => {}); };
    look(); window.addEventListener('online', look);
    // 앱이 다시 열릴 때 백그라운드로 새 버전 확인
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        reg.update().catch(() => {});
      }
    });
  } catch (err) {
    console.warn('[PWA] Service Worker 등록 실패:', err);
  }
}

// 설치 실패 시 사용 중인 앱과 캐시를 그대로 둔다.
export async function updateAppShell(reg: ServiceWorkerRegistration): Promise<void> {
  if (!reg.waiting && !reg.installing) await reg.update();
  // 받아 둔 것보다 더 새로운 것을 받는 중이면 그것을 기다린다.
  const next = reg.installing || reg.waiting;
  if (!next) return;
  await new Promise<void>((resolve, reject) => {
    const finish = (ok: boolean) => {
      window.clearTimeout(timer);
      next.removeEventListener('statechange', check);
      if (ok) resolve();
      else reject(new Error('새 버전 설치를 확인하지 못했습니다.'));
    };
    const check = () => {
      if (next.state === 'installed') next.postMessage({ type: 'SKIP_WAITING' });
      if (next.state === 'activated') finish(true);
      if (next.state === 'redundant') finish(false);
    };
    const timer = window.setTimeout(() => finish(false), 120000);
    next.addEventListener('statechange', check);
    check();
  });
}

export async function forceRefreshAppShell(): Promise<void> {
  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) {
      updates?.hold(true);
      try {
        // 받아 둔 버전이 있어도 그 뒤에 나온 것이 있는지 먼저 본다.
        await reg.update().catch(error => { if (!reg.waiting && !reg.installing && updates?.get() !== 'replaced') throw error; });
        if (reg.waiting || reg.installing) await updateAppShell(reg);
      } catch (error) { updates?.hold(false); throw error; }
    }
  }
  window.location.reload();
}

/**
 * iPadOS 가상 키보드가 올라올 때 visualViewport 높이를 실시간으로 반영하여
 * 코드 에디터가 키보드에 가려지지 않도록 보장하는 훅입니다.
 */
export function useVisualViewport(): {
  height: number;
  width: number;
  keyboardOpen: boolean;
  isPortrait: boolean;
} {
  const getSnapshot = () => {
    if (typeof window === 'undefined') {
      return { height: 800, width: 1024, keyboardOpen: false, isPortrait: false };
    }
    const vv = window.visualViewport;
    const height = vv ? Math.round(vv.height) : window.innerHeight;
    const width = vv ? Math.round(vv.width) : window.innerWidth;
    const keyboardOpen = vv ? window.innerHeight - vv.height > 120 : false;
    return { height, width, keyboardOpen, isPortrait: height > width };
  };

  const [vp, setVp] = useState(getSnapshot);

  useEffect(() => {
    const update = () => {
      const next = getSnapshot();
      setVp(next);
      document.documentElement.style.setProperty('--app-height', `${next.height}px`);
      // iOS Safari 키보드 오픈 시 불필요한 문서 스크롤 원위치
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };

    update();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return vp;
}

export function canUseFullscreen(): boolean {
  return typeof document !== 'undefined' && typeof document.documentElement.requestFullscreen === 'function';
}
