/**
 * 새 버전을 알아서 적용한다. 앱을 연 뒤 아직 아무것도 누르지 않았으면 바로 바꾸고, 쓰는 중이면 알리기만 한다.
 * Safari와 홈 화면 앱은 저장 공간이 달라 각각 따로 바뀐다.
 */
export type UpdateState = /** 새 버전이 없다 */ 'none' | /** 받는 중 */ 'getting' | /** 받아 두었다 */ 'ready' | /** 같은 기기의 다른 탭에서 먼저 바꾸었다 */ 'replaced';
interface Parts {
  container: Pick<ServiceWorkerContainer, 'controller' | 'addEventListener'>;
  /** 받아 둔 새 버전으로 바꾼다. */
  activate(reg: ServiceWorkerRegistration): Promise<void>;
  reload(): void;
  now?(): number;
  memory?: Pick<Storage, 'getItem' | 'setItem'>;
}
const autoKey = 'code-studio-auto-update', again = 120000, most = 2;

export function createUpdates({ container, activate, reload, now = Date.now, memory }: Parts) {
  let state: UpdateState = 'none', percent = 0, touched = false, applying = false, controlled = !!container.controller, current: ServiceWorkerRegistration | undefined;
  const listeners = new Set<() => void>();
  const set = (next: UpdateState) => { if (state === next) return; state = next; for (const each of [...listeners]) each(); };
  /** 바꾸자마자 또 바꾸는 일이 되풀이되지 않게 짧은 동안의 횟수를 센다. 셀 수 없으면 알리기만 한다. */
  const mayReload = () => {
    try {
      const recent = (JSON.parse(memory?.getItem(autoKey) ?? '[]') as number[]).filter(at => now() - at < again);
      if (!memory || recent.length >= most) return false;
      memory.setItem(autoKey, JSON.stringify([...recent, now()])); return true;
    } catch { return false; }
  };
  const quiet = () => !touched && !applying && mayReload();
  async function apply() {
    if (applying) return;
    applying = true;
    try { if (state !== 'replaced' && current) await activate(current); reload(); }
    catch (error) { applying = false; throw error; }
  }
  const ready = () => { set('ready'); if (quiet()) apply().catch(() => undefined); };
  function follow(worker: ServiceWorker | null) {
    // 처음 설치하는 것은 새 버전이 아니다.
    if (!worker || !controlled) return;
    if (state !== 'replaced') set('getting');
    const check = () => {
      if (worker.state === 'installed') ready();
      else if (worker.state === 'redundant' && state !== 'replaced') set(current?.waiting && current.waiting !== worker ? 'ready' : 'none');
    };
    worker.addEventListener('statechange', check); check();
  }
  return {
    get: () => state,
    /** 새 버전을 얼마나 받았는가 */
    percent: () => percent,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    /** 사용자가 무언가를 누르거나 적었다. 이제부터는 묻지 않고 바꾸지 않는다. */
    touch() { touched = true; },
    /** 설정의 새로고침처럼 다른 길로 바꾸는 동안에는 알리지 않는다. */
    hold(on: boolean) { applying = on; },
    apply,
    start(reg: ServiceWorkerRegistration) {
      current = reg;
      container.addEventListener('controllerchange', () => {
        const first = !controlled; controlled = true;
        if (first || applying) return;
        set('replaced'); if (quiet()) { applying = true; reload(); }
      });
      container.addEventListener('message', event => {
        const { type, percent: next } = ((event as MessageEvent).data ?? {}) as { type?: unknown; percent?: unknown };
        if (type !== 'UPDATE_PROGRESS' || typeof next !== 'number' || next === percent) return;
        percent = next; for (const each of [...listeners]) each();
      });
      reg.addEventListener('updatefound', () => { percent = 0; follow(reg.installing); });
      if (reg.waiting && controlled) ready(); else follow(reg.installing);
    },
  };
}
export type Updates = ReturnType<typeof createUpdates>;
