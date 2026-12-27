import { createHash } from 'node:crypto';
import { vi } from 'vitest';
import { fileUrl, packageFiles, source } from '../../src/engines/packages/catalog';

const original = structuredClone(packageFiles) as Record<string, (typeof packageFiles)[string]>;
export const contents = new Map<string, Uint8Array>();
/** 배포처의 파일을 시험용 내용으로 바꾼다. 크기와 해시도 함께 맞춘다. */
export function setContent(id: string, bytes: Uint8Array) {
  contents.set(id, bytes);
  Object.assign(packageFiles[id], { size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
}
export function fakeContents() { for (const id of Object.keys(packageFiles)) setContent(id, new TextEncoder().encode('파일 ' + id)); }
export function restoreContents() { for (const [id, file] of Object.entries(original)) Object.assign(packageFiles[id], file); contents.clear(); }

/** 이름마다 주소와 응답을 기억하는 Cache API */
export function fakeCaches() {
  const boxes = new Map<string, Map<string, Response>>();
  const url = (key: string | { url: string }) => typeof key === 'string' ? key : key.url;
  vi.stubGlobal('caches', {
    has: async (name: string) => boxes.has(name), delete: async (name: string) => boxes.delete(name), keys: async () => [...boxes.keys()],
    open: async (name: string) => {
      const box = boxes.get(name) ?? new Map<string, Response>(); boxes.set(name, box);
      return { keys: async () => [...box.keys()].map(url => ({ url })), match: async (key: string) => box.get(url(key))?.clone(),
        put: async (key: string, response: Response) => { box.set(url(key), response.clone()); }, delete: async (key: string) => box.delete(url(key)) };
    },
  });
  return boxes;
}
export const stored = (id: string) => new Response(contents.get(id) as BodyInit, { headers: { 'X-Code-Studio-SHA256': packageFiles[id].sha256, 'Content-Length': String(packageFiles[id].size) } });
/** 배포처 대신 시험용 내용을 돌려준다. */
export const fakeSource = () => vi.fn(async (url: string, _options?: RequestInit) => {
  const id = Object.keys(packageFiles).find(item => fileUrl(item) === url);
  if (!url.startsWith(source) || !id) return new Response('', { status: 404 });
  return new Response(contents.get(id) as BodyInit);
});
