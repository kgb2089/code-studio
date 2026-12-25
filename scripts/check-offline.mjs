// 임시 메모리 캐시에서 빌드된 서비스 워커를 새로 시작하고, 그 응답만으로 실행 파일을 재구성한다.
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

const scope = 'https://example.test/code-studio/';
const dist = new URL('../dist/', import.meta.url);
const read = path => readFileSync(new URL(path, dist));
const source = read('sw.js').toString();
const { engines } = JSON.parse(read('engines/manifest.json'));
const stores = new Map();
const caches = {
  keys: async () => [...stores.keys()],
  delete: async key => stores.delete(key),
  async open(key) {
    if (!stores.has(key)) stores.set(key, new Map());
    const data = stores.get(key);
    const url = req => req.url || req;
    return {
      match: async req => data.get(url(req))?.clone(),
      put: async (req, resp) => data.set(url(req), resp),
      keys: async () => [...data.keys()].map(u => new Request(u)),
      delete: async req => data.delete(url(req)),
    };
  },
};
let online = true, broken = '', requests = [];
function boot() {
  const events = {};
  const self = {
    registration: {scope}, clients: {claim: async () => {}}, skipWaiting: async () => {},
    addEventListener(name, fn) { events[name] = fn; },
  };
  const fetch = async url => {
    assert(online, '오프라인에서 네트워크 요청 발생 · ' + url);
    const path = url.slice(scope.length);
    requests.push(path);
    return new Response(path === broken ? '불완전한 파일' : read(path));
  };
  const build = runInNewContext(source + '\nBUILD', { self, caches, fetch, URL, Headers, Response, crypto });
  function send(name, request) {
    let result;
    events[name]({ request, waitUntil: p => { result = p; }, respondWith: p => { result = p; } });
    return result;
  }
  return {build, send};
}
const initial = boot();
broken = 'index.html';
await assert.rejects(initial.send('install'), /검증 실패/);
broken = '';
await initial.send('install');
await initial.send('activate');
assert(!requests.some(p => p.endsWith('.wasm')), '새 설치에서 엔진을 강제로 받음');
assert.equal(initial.send('fetch', new Request('https://example.test/other/')), undefined);
const partial = await caches.open('code-studio-engine-python-v1');
const only = engines.python.files[0];
await partial.put(scope + 'engines/pyodide/pyodide.mjs', new Response(read(only.path)));
requests = [];
await boot().send('install');
assert.deepEqual(requests, [], '부분 설치를 전체 다운로드로 변경함');
stores.clear();
const legacy = await caches.open('code-studio-app-v1');
await legacy.put(scope + 'index.html', new Response('기존 화면'));
await legacy.put('https://example.test/other/index.html', new Response('다른 앱'));
for (const [lang, engine] of Object.entries(engines)) {
  const cache = await caches.open('code-studio-engine-' + lang + '-v1');
  for (const f of engine.files) {
    const bytes = read(f.path);
    if (f === engine.files[0]) bytes[0] ^= 1;
    await cache.put(scope + f.path.replace(/\/[a-f0-9]{24}\//, '/'), new Response(bytes));
  }
}
const upgrade = boot();
broken = engines.python.files[0].path;
await assert.rejects(upgrade.send('install'), /검증 실패/);
assert.equal(await (await legacy.match(scope + 'index.html')).text(), '기존 화면');
broken = '';
requests = [];
await upgrade.send('install');
assert.deepEqual(requests.sort(), Object.values(engines).map(e => e.files[0].path).sort());
await upgrade.send('activate');
assert.equal(await (await legacy.match('https://example.test/other/index.html')).text(), '다른 앱');
online = false;
const offline = boot();
const root = mkdtempSync(join(tmpdir(), 'code-studio-'));
try {
  const nav = await offline.send('fetch', {method:'GET', mode:'navigate', url:scope});
  assert.equal(await nav.text(), read('index.html').toString());
  const files = [...offline.build.files, ...Object.values(engines).flatMap(e => e.files)];
  for (const { path } of files) {
    const response = await offline.send('fetch', new Request(scope + path));
    assert(response, path);
    if (path.endsWith('.wasm')) assert.equal(response.headers.get('Content-Type'), 'application/wasm');
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(bytes.equals(read(path)), path);
    mkdirSync(dirname(join(root, path)), {recursive:true});
    writeFileSync(join(root, path), bytes);
  }
  console.log('새 설치·갱신 실패·재시도·오프라인 응답 일치', files.length, '개');
  writeFileSync(join(root, 'package.json'), '{"type":"module"}');
  execFileSync(process.execPath, [fileURLToPath(new URL('measure-engines.mjs',import.meta.url)),
    pathToFileURL(root + '/').href], {stdio:'inherit'});
} finally {
  rmSync(root, {recursive:true, force:true});
}
