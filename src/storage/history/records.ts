import type { FileNode, Project } from '../../types/ide';
import { createPathResolver } from '../projectPaths';

/** auto는 편집하는 동안, delete는 파일을 지우기 직전, restore는 되돌리기 직전에 저절로 남긴다. */
export type VersionKind = 'auto' | 'manual' | 'delete' | 'restore';
export interface Version {
  no: number;
  at: number;
  kind: VersionKind;
  note?: string;
  /** text는 texts의 자리다. 바뀌지 않은 파일은 앞 버전과 같은 자리를 쓴다. */
  files: { id: string; path: string; text: number }[];
}
/** 프로젝트 하나의 변경 이력. 오래된 버전이 앞에 온다. */
export interface History {
  version: 1;
  projectId: string;
  /** 같은 번호로 다시 만든 프로젝트와 섞이지 않게 한다. */
  createdAt: number;
  /** 마지막으로 붙인 번호. 버전을 지워도 줄지 않는다. */
  count: number;
  versions: Version[];
  texts: string[];
}
export const day = 86_400_000;
export const limits = { manual: 30, auto: 60, days: 30, characters: 2_000_000, note: 60 };
export const autoEvery = 10 * 60_000;
export const historyKey = (projectId: string) => 'history:' + projectId;

/** 한때의 파일들 */
export interface FileState { id: string; path: string; content: string }
export function stateOf(projectId: string, files: readonly FileNode[]): FileState[] {
  const mine = files.filter(file => file.projectId === projectId);
  let path = (file: FileNode) => file.name;
  try { const resolve = createPathResolver(mine); mine.forEach(file => resolve(file.id)); path = file => resolve(file.id); } catch { /* 폴더 구조가 깨졌으면 이름만 남긴다. */ }
  return mine.filter(file => file.type === 'file').map(file => ({ id: file.id, path: path(file), content: file.content })).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
export const versionState = (history: History, version: Version): FileState[] =>
  version.files.map(file => ({ id: file.id, path: file.path, content: history.texts[file.text] }));
const sameState = (a: readonly FileState[], b: readonly FileState[]) => a.length === b.length && a.every((file, i) => file.id === b[i].id && file.path === b[i].path && file.content === b[i].content);

export const cleanNote = (note = '') => note.replace(/\s+/g, ' ').trim().slice(0, limits.note);
/** 버전이 쓰지 않는 글을 버리고 자리를 다시 매긴다. */
function pack(history: Omit<History, 'texts'>, contentOf: (version: Version) => FileState[]): History {
  const texts: string[] = [], at = new Map<string, number>();
  const place = (content: string) => { if (!at.has(content)) { at.set(content, texts.length); texts.push(content); } return at.get(content)!; };
  const versions = history.versions.map(version => ({ ...version, files: contentOf(version).map(({ id, path, content }) => ({ id, path, text: place(content) })) }));
  return { ...history, versions, texts };
}
const keep = (history: History, versions: Version[]) => pack({ version: 1, projectId: history.projectId, createdAt: history.createdAt, count: history.count, versions }, version => versionState(history, version));
export const sizeOf = (history: History) => history.texts.reduce((sum, text) => sum + text.length, 0) + history.versions.reduce((sum, version) => sum + version.files.reduce((all, file) => all + file.path.length + 40, 0), 0);
const dayOf = (at: number) => { const date = new Date(at); return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`; };

/** 저절로 남긴 버전을 정리한다. 직접 남긴 버전과 마지막 버전은 지우지 않는다. */
export function thin(history: History, now: number): History {
  const last = history.versions.at(-1), lastOfDay = new Map<string, number>();
  for (const { kind, at, no } of history.versions) if (kind === 'auto') lastOfDay.set(dayOf(at), no);
  let versions = history.versions.filter(version => version === last || version.kind === 'manual' || (now - version.at < limits.days * day
    && (version.kind !== 'auto' || now - version.at < day || lastOfDay.get(dayOf(version.at)) === version.no)));
  const extra = versions.filter(version => version.kind !== 'manual').length - limits.auto;
  const drop = (count: number) => { versions = versions.filter(version => version === last || version.kind === 'manual' || count-- <= 0); };
  if (extra > 0) drop(extra);
  let next = versions.length === history.versions.length ? history : keep(history, versions);
  while (sizeOf(next) > limits.characters && versions.some(version => version !== last && version.kind !== 'manual')) { drop(1); next = keep(history, versions); }
  return next;
}

export type Taken = { history: History; no: number } | { reason: 'same' | 'empty' | 'full' | 'large' };
export const reasonText = { same: '마지막 버전에서 바뀐 것이 없습니다.', empty: '프로젝트에 파일이 없습니다.', full: `직접 남긴 버전은 ${limits.manual}개까지입니다. 쓰지 않는 버전을 지우고 다시 남기세요.`, large: '프로젝트가 커서 이력에 넣을 수 없습니다. ZIP으로 백업하세요.' };

/** 지금의 파일들을 새 버전으로 남긴다. 마지막 버전과 같으면 남기지 않되, 직접 남길 때는 그 버전에 이름을 붙인다. */
export function takeVersion(old: History | undefined, project: Pick<Project, 'id' | 'createdAt'>, files: readonly FileState[], kind: VersionKind, now: number, note?: string): Taken {
  const history = old ?? { version: 1, projectId: project.id, createdAt: project.createdAt, count: 0, versions: [], texts: [] };
  const last = history.versions.at(-1), text = cleanNote(note), named = text ? { note: text } : {};
  if (!files.length) return { reason: 'empty' };
  const same = last && sameState(versionState(history, last), files);
  if (same && (kind !== 'manual' || last.kind === 'manual' && (!text || last.note === text))) return { reason: 'same' };
  if (kind === 'manual' && !(same && last.kind === 'manual') && history.versions.filter(version => version.kind === 'manual').length >= limits.manual) return { reason: 'full' };
  if (same) { const { note: _, ...rest } = last; return { history: { ...history, versions: [...history.versions.slice(0, -1), { ...rest, kind, ...named }] }, no: last.no }; }
  const no = history.count + 1, added: Version = { no, at: Math.max(now, last?.at ?? 0), kind, ...named, files: [] };
  const next = thin(pack({ ...history, count: no, versions: [...history.versions, added] }, version => version === added ? [...files] : versionState(history, version)), now);
  return sizeOf(next) > limits.characters ? { reason: 'large' } : { history: next, no };
}
export const removeVersion = (history: History, no: number) => keep(history, history.versions.filter(version => version.no !== no));

const isText = (value: unknown): value is string => typeof value === 'string';
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
/** 저장소에서 읽은 이력. 읽을 수 없는 버전만 뺀다. */
export function readHistory(raw: unknown, project: Pick<Project, 'id' | 'createdAt'>): History | undefined {
  const data = raw as Partial<History> | null | undefined;
  if (!data || data.version !== 1 || data.projectId !== project.id || data.createdAt !== project.createdAt || !Array.isArray(data.texts) || !data.texts.every(isText) || !Array.isArray(data.versions)) return;
  const texts = data.texts as string[], seen = new Set<number>();
  const versions = data.versions.filter((version): version is Version => {
    const ok = !!version && isCount(version.no) && !seen.has(version.no) && isCount(version.at) && ['auto', 'manual', 'delete', 'restore'].includes(version.kind) && (version.note === undefined || isText(version.note))
      && Array.isArray(version.files) && version.files.length > 0 && version.files.every(file => !!file && isText(file.id) && isText(file.path) && isCount(file.text) && file.text < texts.length);
    if (ok) seen.add(version.no);
    return ok;
  });
  return { version: 1, projectId: project.id, createdAt: project.createdAt, count: Math.max(isCount(data.count) ? data.count : 0, 0, ...versions.map(version => version.no)), versions, texts };
}

export interface FileChange {
  kind: 'added' | 'deleted' | 'changed' | 'moved';
  id: string;
  path: string;
  /** 이름이나 자리를 옮기기 전의 경로 */
  from?: string;
  before: string;
  after: string;
}
/** 두 때의 파일을 견준다. 같은 파일은 번호로 찾고, 없으면 경로가 같은 파일을 찾는다. */
export function compareStates(before: readonly FileState[], after: readonly FileState[]): FileChange[] {
  const ids = new Set(after.map(file => file.id)), left = new Map(before.map(file => [file.id, file]));
  const orphans = new Map(before.filter(file => !ids.has(file.id)).map(file => [file.path, file]));
  const changes: FileChange[] = [];
  for (const file of after) {
    const old = left.get(file.id) ?? orphans.get(file.path);
    if (!old) { changes.push({ kind: 'added', id: file.id, path: file.path, before: '', after: file.content }); continue; }
    left.delete(old.id); orphans.delete(old.path);
    const moved = old.path !== file.path;
    if (old.content !== file.content || moved) changes.push({ kind: old.content === file.content ? 'moved' : 'changed', id: file.id, path: file.path, ...(moved ? { from: old.path } : {}), before: old.content, after: file.content });
  }
  for (const file of left.values()) changes.push({ kind: 'deleted', id: file.id, path: file.path, before: file.content, after: '' });
  return changes.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

/** 저절로 남은 버전에 이름을 붙여 정리에서 빼거나, 직접 남긴 버전의 이름을 고친다. */
export function nameVersion(history: History, no: number, note: string): Taken {
  const version = history.versions.find(item => item.no === no);
  if (!version) return { reason: 'empty' };
  if (version.kind !== 'manual' && history.versions.filter(item => item.kind === 'manual').length >= limits.manual) return { reason: 'full' };
  const { note: _, ...rest } = version, text = cleanNote(note);
  return { no, history: { ...history, versions: history.versions.map(item => item === version ? { ...rest, kind: 'manual', ...(text ? { note: text } : {}) } : item) } };
}
