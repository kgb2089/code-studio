import { fileUrl, packageFiles, packages, partsOf, sizeOf } from './catalog';

const marker = 'X-Code-Studio-SHA256';
/** 엔진 캐시와 이름이 달라 앱을 업데이트해도 지워지지 않는다. 화면과 실행 워커가 함께 쓴다. */
export const packageCache = (baseUrl: string) => 'code-studio-packages:' + new URL(baseUrl, 'http://localhost').pathname;

const nameOf = (url: string) => url.split('/').pop()!.split('-')[0];
const isCurrent = (id: string, hit?: Response) => hit?.headers.get(marker) === packageFiles[id].sha256;

export interface PackageShelf {
  /** 기기에 있는 파일 */
  files: ReadonlySet<string>;
  /** 엔진이 바뀌기 전에 받아 지금은 쓸 수 없는 파일의 수와 크기 */
  oldFiles: number;
  bytes: number;
}
export const hasPackage = (shelf: PackageShelf, id: string) => partsOf(id).every(part => shelf.files.has(part));

export async function readShelf(baseUrl: string): Promise<PackageShelf> {
  const files = new Set<string>(), none = { files, oldFiles: 0, bytes: 0 };
  if (typeof caches === 'undefined') return none;
  const key = packageCache(baseUrl);
  // 보기만 할 때 빈 캐시를 만들지 않는다.
  if (!await caches.has(key)) return none;
  const cache = await caches.open(key), known = new Map(Object.keys(packageFiles).map(id => [fileUrl(id), id]));
  let oldFiles = 0, bytes = 0;
  for (const request of await cache.keys()) {
    const id = known.get(request.url), hit = await cache.match(request);
    bytes += Number(hit?.headers.get('Content-Length')) || 0;
    if (id && isCurrent(id, hit)) files.add(id); else oldFiles++;
  }
  return { files, oldFiles, bytes };
}

/** 실행 워커가 쓰는 파일. 기기에 없거나 지금 엔진의 것이 아니면 비어 있다. */
export async function readPart(baseUrl: string, id: string): Promise<Uint8Array | undefined> {
  const hit = await (await caches.open(packageCache(baseUrl))).match(fileUrl(id));
  return isCurrent(id, hit) ? new Uint8Array(await hit!.arrayBuffer()) : undefined;
}

async function fetchPart(id: string, signal: AbortSignal | undefined, onBytes: (count: number) => void) {
  const { size, sha256, file } = packageFiles[id], label = file.split('/').pop();
  let response: Response;
  try { response = await fetch(fileUrl(id), { signal, cache: 'no-store', credentials: 'omit' }); }
  catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('배포처에 연결하지 못했습니다. 인터넷 연결을 확인하세요.');
  }
  if (!response.ok || !response.body) throw new Error(`파일을 받지 못했습니다 (${response.status}) · ${label}`);
  const bytes = new Uint8Array(size), reader = response.body.getReader();
  let at = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (at + value.byteLength > size) { await reader.cancel(); throw new Error('받은 파일의 크기가 다릅니다 · ' + label); }
    bytes.set(value, at); at += value.byteLength; onBytes(at);
  }
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
  if (at !== size || hash !== sha256) throw new Error('받은 파일의 내용이 다릅니다. 다시 받으세요 · ' + label);
  return new Response(bytes, { headers: { [marker]: hash, 'Content-Type': 'application/octet-stream', 'Content-Length': String(size) } });
}

/** 없는 파일만 받아 검사한 뒤 저장한다. 도중에 멈추면 다 받은 파일은 남아 다음에 이어진다. */
export async function installPackage(baseUrl: string, id: string, onProgress: (done: number, total: number) => void, signal?: AbortSignal) {
  if (typeof caches === 'undefined') throw new Error('이 브라우저에서는 패키지를 저장할 수 없습니다.');
  const shelf = await readShelf(baseUrl), missing = partsOf(id).filter(part => !shelf.files.has(part)), total = sizeOf(missing);
  const room = await navigator.storage?.estimate?.().catch(() => undefined);
  if (room?.quota && room.quota - (room.usage ?? 0) < total * 1.2) throw new Error('저장 공간이 모자랍니다. 쓰지 않는 패키지나 파일을 지운 뒤 다시 받으세요.');
  const cache = await caches.open(packageCache(baseUrl));
  let done = 0;
  onProgress(0, total);
  for (const part of missing) {
    const response = await fetchPart(part, signal, count => onProgress(done + count, total));
    signal?.throwIfAborted();
    try { await cache.put(fileUrl(part), response); }
    catch { throw new Error('저장하지 못했습니다. 저장 공간을 확인하세요.'); }
    done += packageFiles[part].size;
    onProgress(done, total);
  }
  // 같은 패키지의 이전 엔진용 파일만 치운다.
  const names = new Set(partsOf(id).map(part => nameOf(fileUrl(part)))), current = new Set(Object.keys(packageFiles).map(fileUrl));
  for (const { url } of await cache.keys()) if (!current.has(url) && names.has(nameOf(url))) await cache.delete(url);
}

/** 이 패키지를 지우면 쓸 수 없게 되는 다른 패키지 */
export const dependents = (shelf: PackageShelf, id: string) => packages.filter(item => item.id !== id && partsOf(item.id).includes(id) && hasPackage(shelf, item.id));

/** 남은 패키지가 쓰지 않는 파일을 함께 지운다. */
export async function removePackage(baseUrl: string, id: string) {
  const shelf = await readShelf(baseUrl), gone = new Set([id, ...dependents(shelf, id).map(item => item.id)]);
  const keep = new Set(partsOf(...packages.filter(item => !gone.has(item.id) && hasPackage(shelf, item.id)).map(item => item.id)));
  const cache = await caches.open(packageCache(baseUrl));
  for (const part of shelf.files) if (!keep.has(part)) await cache.delete(fileUrl(part));
}
export const removeAllPackages = (baseUrl: string) => caches.delete(packageCache(baseUrl));
