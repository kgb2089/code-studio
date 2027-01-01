import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

const scope = 'https://example.test/code-studio/', suffix = ':/code-studio/', source = readFileSync('public/sw.js', 'utf8'), hash = (text: string) => createHash('sha256').update(text).digest('hex'), rev = (letter: string) => letter.repeat(24);
type Files = Record<string, string>;
const shell = (name: string, more: Files = {}): Files => ({ 'index.html': `<title>${name}</title>`, 'manifest.webmanifest': JSON.stringify({ name }, null, 2).replace('{\n  "name":', '{ "name":'), 'assets/same.js': '그대로', ...more });
/** 기기 하나. 캐시는 남고 서비스 워커만 바뀐다. */
function device() {
  const stores = new Map<string, Map<string, Response>>(), requests: string[] = [], messages: any[] = []; let most = 0, open = 0, broken = '';
  const urlOf = (request: any) => request.url ?? request;
  const caches = { keys: async () => [...stores.keys()], delete: async (key: string) => stores.delete(key), open: async (key: string) => { const data = stores.get(key) ?? stores.set(key, new Map()).get(key)!; return { match: async (r: any) => data.get(urlOf(r))?.clone(), put: async (r: any, response: Response) => { data.set(urlOf(r), response); }, keys: async () => [...data.keys()].map(url => new Request(url)), delete: async (r: any) => data.delete(urlOf(r)) }; } };
  const boot = (letter: string, files: Files) => {
    const events: Record<string, any> = {}, skipWaiting = vi.fn(async () => {}), navigate = vi.fn(async () => null), claim = vi.fn(async () => {});
    const fetch = async (url: string) => { const path = url.slice(scope.length); requests.push(path); most = Math.max(most, ++open); await new Promise(resolve => setTimeout(resolve, 3)); open--; return new Response(path === broken ? '끊김' : files[path]); };
    const self = { registration: { scope }, skipWaiting, clients: { claim, matchAll: async () => [{ url: scope, navigate, postMessage: (message: unknown) => messages.push(message) }] }, addEventListener: (name: string, run: any) => { events[name] = run; } };
    runInNewContext(`const BUILD = ${JSON.stringify({ revision: rev(letter), files: Object.entries(files).map(([path, text]) => ({ path, sha256: hash(text) })), engines: {} })};\n${source}`, { self, caches, fetch, URL, Headers, Response, crypto: webcrypto, setTimeout, clearTimeout });
    const send = (name: string) => { let result: Promise<unknown> | undefined; events[name]({ waitUntil: (job: Promise<unknown>) => { result = job; } }); return result!; };
    return { install: () => send('install'), activate: () => send('activate'), skipWaiting, navigate, claim };
  };
  return { boot, stores, requests, messages, most: () => most, cut: (path: string) => { broken = path; } };
}
const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`assets/${i}.js`, `글 ${i}`]));

it('바뀐 파일만 받고 나머지는 쓰던 것을 옮긴다', async () => {
  const phone = device(); await phone.boot('a', shell('TraceLab', { ...many, 'assets/old.js': '옛' })).install(); expect(phone.requests).toHaveLength(34); phone.requests.length = 0;
  await phone.boot('b', shell('TraceLab', { ...many, 'assets/3.js': '고친 글', 'assets/new.js': '새' })).install(); expect(phone.requests.sort()).toEqual(['assets/3.js', 'assets/new.js']);
  const saved = phone.stores.get(`code-studio-app-${rev('b')}${suffix}`)!; expect(saved.size).toBe(34); expect(await saved.get(scope + 'assets/3.js')!.clone().text()).toBe('고친 글'); expect(await saved.get(scope + 'assets/7.js')!.clone().text()).toBe('글 7');
});
it('여러 파일을 함께 받고 얼마나 받았는지 알린다', async () => {
  const phone = device(); await phone.boot('a', shell('TraceLab', many)).install(); expect(phone.most()).toBe(8);
  const steps = phone.messages.map(message => message.percent); expect(phone.messages.every(message => message.type === 'UPDATE_PROGRESS')).toBe(true); expect(steps).toEqual([...steps].sort((a, b) => a - b)); expect(steps.at(-1)).toBe(100);
});
it('받다가 끊기면 실패로 끝나고 다음에 남은 것만 받는다', async () => {
  const phone = device(); await phone.boot('a', shell('합격 실습실')).install(); phone.requests.length = 0; phone.cut('assets/9.js'); const next = phone.boot('b', shell('TraceLab', many)); await expect(next.install()).rejects.toThrow('검증 실패'); expect(next.skipWaiting).not.toHaveBeenCalled();
  const first = phone.requests.length; phone.cut(''); phone.requests.length = 0; await phone.boot('b', shell('TraceLab', many)).install(); expect(phone.requests).toContain('assets/9.js'); expect(phone.requests.length).toBeLessThan(first); expect(phone.stores.has(`code-studio-app-${rev('a')}${suffix}`)).toBe(true);
});
it.each(['Code Studio', '합격 실습실'])('스스로 바꾸지 못하는 옛 화면(%s)은 새 화면으로 다시 연다', async name => {
  const phone = device(); await phone.boot('a', shell(name)).install(); await phone.boot('b', shell('TraceLab')).install(); const next = phone.boot('c', shell('TraceLab', { 'assets/new.js': '새' })); await next.install(); expect(next.skipWaiting).toHaveBeenCalledOnce();
  await next.activate(); expect(next.claim).toHaveBeenCalledOnce(); expect(next.navigate).toHaveBeenCalledWith(scope); expect([...phone.stores.keys()]).toEqual([`code-studio-app-${rev('c')}${suffix}`]);
});
it('스스로 바꿀 수 있는 화면과 처음 설치는 건드리지 않는다', async () => {
  const phone = device(), first = phone.boot('a', shell('TraceLab')); await first.install(); await first.activate(); const next = phone.boot('b', shell('TraceLab')); await next.install(); await next.activate();
  for (const worker of [first, next]) { expect(worker.skipWaiting).not.toHaveBeenCalled(); expect(worker.navigate).not.toHaveBeenCalled(); }
});
it('이름을 다시 바꾸면 옛 화면을 가리는 기준도 함께 고쳐야 한다', () => { expect(JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')).name).toBe('TraceLab'); expect(source).toContain(`includes('"TraceLab"')`); });
