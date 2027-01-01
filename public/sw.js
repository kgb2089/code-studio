// npm run build의 마지막 단계에서 이 파일 앞에 BUILD 목록을 넣는다.
const scope = self.registration.scope;
const suffix = ':' + new URL(scope).pathname;
const absolute = path => new URL(path, scope).href;
const app = 'code-studio-app-' + BUILD.revision + suffix;
const engines = Object.values(BUILD.engines);
const shell = new Map(BUILD.files.map(f => [absolute(f.path), f]));
const resources = new Map();
for (const engine of engines) {
  for (const f of engine.files) resources.set(absolute(f.path), { file: f, key: engine.cacheName + suffix });
}
const marker = 'X-Code-Studio-SHA256';

async function verify(file, response) {
  if (response?.status !== 200) throw Error('파일을 받을 수 없습니다 · ' + file.path);
  const bytes = await response.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== file.sha256) throw Error('파일 검증 실패 · ' + file.path);
  // 리디렉션 이력과 압축 전송 헤더를 남기지 않는다.
  const headers = new Headers({ [marker]: hex, 'Content-Length': String(bytes.byteLength) });
  const mime = file.path.endsWith('.wasm') ? 'application/wasm'
    : /\.m?js$/.test(file.path) ? 'application/javascript'
    : file.path.endsWith('.html') ? 'text/html; charset=utf-8'
    : file.path.endsWith('.css') ? 'text/css'
    : response.headers.get('Content-Type') || 'application/octet-stream';
  headers.set('Content-Type', mime);
  return new Response(bytes, { headers });
}

async function obtain(key, file, required = false, previous) {
  const url = absolute(file.path);
  const cache = await caches.open(key).catch(() => null);
  const hit = await cache?.match(url).catch(() => null);
  if (hit?.headers.get(marker) === file.sha256) return hit;
  const reused = previous && await verify(file, previous).catch(() => null);
  const response = reused || await verify(file, await fetch(url, { cache: 'no-store' }));
  if (!cache) {
    if (required) throw Error('오프라인 캐시를 열 수 없습니다.');
    return response;
  }
  try {
    await cache.put(url, response.clone());
  } catch (error) {
    if (required) throw error;
    // 저장 공간이 부족해도 검증한 온라인 응답은 사용할 수 있다.
  }
  return response;
}

// 이전에 설치한 엔진만 이전한다. 같은 크기의 다른 파일도 반드시 다시 검증한다.
async function migrate(lang, info, keys) {
  const key = info.cacheName + suffix;
  const prefix = 'code-studio-engine-' + lang + '-';
  const sources = keys.filter(k => k === prefix + 'v1' ||
    (k.startsWith(prefix) && k.endsWith(suffix) && k !== key));
  for (const name of sources) {
    const old = await caches.open(name);
    const entries = (await old.keys()).filter(req => req.url.startsWith(absolute('engines/')));
    if (!entries.length) continue;
    const byName = new Map(entries.map(req => [new URL(req.url).pathname.split('/').pop(), req]));
    // 이전 설치가 일부 파일만 받은 상태라면 대용량 엔진 전체를 임의로 내려받지 않는다.
    const complete = info.files.every(file => byName.has(file.path.split('/').pop()));
    for (const file of info.files) {
      const req = byName.get(file.path.split('/').pop());
      if (!complete && !req) continue;
      const previous = req && await old.match(req);
      if (complete) await obtain(key, file, true, previous);
      else {
        const valid = await verify(file, previous).catch(() => null);
        if (valid) await (await caches.open(key)).put(absolute(file.path), valid);
      }
    }
    return;
  }
}

const olderApps = keys => keys.filter(k => /^code-studio-app-[a-f0-9]{24}:/.test(k) && k.endsWith(suffix) && k !== app);

// 135단계까지의 화면은 새 버전을 스스로 적용하지 못한다. 이름이 TraceLab이 된 136단계부터는 화면이 때를 고른다.
async function needsPush(keys) {
  for (const key of olderApps(keys)) {
    const found = await (await caches.open(key)).match(absolute('manifest.webmanifest')).catch(() => null);
    if (found && !(await found.text()).includes('"TraceLab"')) return true;
  }
  return false;
}

async function tell(message) {
  const all = await self.clients.matchAll?.({ type: 'window', includeUncontrolled: true }).catch(() => []);
  for (const client of all ?? []) client.postMessage(message);
}

// 파일이 수백 개라 하나씩 받으면 휴대폰에서 1분 가까이 걸린다. 바뀌지 않은 파일은 쓰던 것을 옮기고 나머지는 함께 받는다.
async function fill(keys) {
  const sources = await Promise.all(olderApps(keys).map(key => caches.open(key)));
  const left = [...BUILD.files];
  let done = 0, told = 0, failed;
  async function work() {
    for (let file = left.shift(); file && !failed; file = left.shift()) {
      let previous;
      for (const source of sources) {
        const found = await source.match(absolute(file.path)).catch(() => null);
        if (found?.headers.get(marker) === file.sha256) { previous = found; break; }
      }
      await obtain(app, file, true, previous);
      const percent = Math.floor(++done / BUILD.files.length * 100);
      if (percent >= told + 5 || (percent === 100 && told < 100)) { told = percent; void tell({ type: 'UPDATE_PROGRESS', percent }); }
    }
  }
  // 하나라도 실패하면 모두 멈춘 뒤에 알린다. 받은 것은 남아 다음에 이어서 받는다.
  await Promise.all(Array.from({ length: 8 }, () => work().catch(error => { failed ??= error; })));
  if (failed) throw failed;
}

async function install() {
  const keys = await caches.keys();
  await fill(keys);
  for (const [lang, info] of Object.entries(BUILD.engines)) await migrate(lang, info, keys);
  // 기존 v1 앱은 대기 워커에 전환 메시지를 보낼 수 없다.
  if (keys.some(k => /^code-studio-(app|engine-(python|c))-v1$/.test(k)) &&
      !keys.some(k => k.startsWith('code-studio-app-') && k.endsWith(suffix) && k !== app)) {
    await self.skipWaiting();
  } else if (await needsPush(keys)) await self.skipWaiting();
}

async function activate() {
  const allowed = new Set([app, ...engines.map(e => e.cacheName + suffix)]);
  const push = await needsPush(await caches.keys());
  await self.clients.claim();
  for (const key of await caches.keys()) {
    if (allowed.has(key)) continue;
    if (/^code-studio-(app|engine-(python|c))-[a-f0-9]{24}:/.test(key) &&
        key.slice(key.indexOf(':')) === suffix) {
      await caches.delete(key);
    } else if (/^code-studio-(app|engine-(python|c))-v1$/.test(key)) {
      // v1 캐시는 같은 출처의 다른 경로와 공유할 수 있다.
      const legacy = await caches.open(key);
      for (const req of await legacy.keys()) {
        if (req.url.startsWith(scope)) await legacy.delete(req);
      }
      if (!(await legacy.keys()).length) await caches.delete(key);
    }
  }
  // 옛 화면을 새 화면으로 다시 연다. 기다리면 이 워커가 켜지기를 서로 기다리게 되므로 맡겨만 둔다.
  if (push) for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url).catch(() => {});
}

// 실행 중인 프로그램의 입력. 워커의 동기 요청을 화면이 보낸 답이 올 때까지 잡아 둔다. 캐시에는 남기지 않는다.
const inputPath = absolute('__cs_input/');
const inputs = new Map();
const inputHeaders = { 'X-Code-Studio-Input': '1', 'Cache-Control': 'no-store' };

function takeInput(key) {
  if (key === 'ready') return new Response('', { headers: inputHeaders });
  const give = answer => new Response(JSON.stringify(answer), { headers: inputHeaders });
  const early = inputs.get(key);
  if (early && typeof early !== 'function') {
    inputs.delete(key);
    return give(early);
  }
  return new Promise(resolve => {
    const finish = response => {
      clearTimeout(timer);
      if (inputs.get(key) === answered) inputs.delete(key);
      resolve(response);
    };
    const answered = answer => finish(give(answer));
    // 오래 걸리는 요청 때문에 서비스 워커가 종료되지 않도록 끊고, 실행 워커가 다시 묻게 한다.
    const timer = setTimeout(() => finish(new Response(null, { status: 204, headers: inputHeaders })), 20000);
    inputs.set(key, answered);
  });
}

function giveInput(key, text) {
  const waiting = inputs.get(key);
  if (typeof waiting === 'function') waiting({ text });
  else {
    // 답이 먼저 도착했거나 서비스 워커가 다시 시작한 경우다. 찾아가지 않은 답은 오래된 것부터 버린다.
    inputs.set(key, { text });
    for (const old of inputs.keys()) {
      if (inputs.size <= 20) break;
      if (typeof inputs.get(old) !== 'function') inputs.delete(old);
    }
  }
}

self.addEventListener('install', event => event.waitUntil(install()));
self.addEventListener('activate', event => event.waitUntil(activate()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  if (req.url.startsWith(inputPath)) {
    event.respondWith(takeInput(req.url.slice(inputPath.length)));
    return;
  }
  const url = new URL(req.url);
  const manual = url.searchParams.has('install');
  url.search = '';
  const asset = resources.get(url.href);
  if (asset) {
    if (manual) return;
    event.respondWith(obtain(asset.key, asset.file));
    return;
  }
  const file = shell.get(req.mode === 'navigate' ? absolute('index.html') : url.href);
  if (file) event.respondWith(obtain(app, file));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'CHECK_ENGINE') {
    event.ports[0]?.postMessage(engines.some(e => e.cacheName + suffix === event.data.key));
  }
  if (event.data?.type === 'INPUT') giveInput(event.data.key, event.data.text);
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
