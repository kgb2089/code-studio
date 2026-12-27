import type { FileNode, Project } from '../../types/ide';

/** 달라진 것마다 고른 답. skip은 새로 들어오는 것을 넣지 않는다. */
export type Choice = 'mine' | 'theirs' | 'both' | 'skip';
export type Side = 'mine' | 'theirs';
/** 두 기기에서 서로 다른 것. 어느 쪽을 쓸지 사용자가 고른다. */
export interface Difference {
  key: string;
  kind: 'file' | 'project' | 'own' | 'book' | 'base';
  title: string;
  where?: string;
  mineAt: number;
  theirsAt: number;
  /** 고르지 않았을 때 쓰는 쪽과 그 까닭 */
  suggest: Side;
  why: string;
  /** 견주어 보여 줄 글 */
  mine: string;
  theirs: string;
  /** 두 쪽을 함께 둘 수 있다. */
  both: boolean;
}
/** 이 기기에 없어서 새로 들어오는 것 */
export interface Added { key: string; kind: 'file' | 'project' | 'own' | 'book' | 'base'; group: string; title: string }
export type Pick = (key: string, otherwise: Choice) => Choice;
export interface Workspace { projects: Project[]; files: FileNode[] }
export interface MergedFiles extends Workspace {
  differences: Difference[];
  added: Added[];
  /** 내용이 바뀌는 이 기기의 프로젝트 */
  touched: Set<string>;
  /** 고르지 않은 백업 쪽 내용. 변경 이력에 남긴다. */
  dropped: Map<string, { id: string; path: string; content: string }[]>;
}

export const newest = (mineAt: number, theirsAt: number): Pick2 => theirsAt > mineAt ? { suggest: 'theirs', why: '백업 쪽을 더 나중에 고쳤습니다.' } : { suggest: 'mine', why: mineAt === theirsAt ? '고친 시각이 같습니다.' : '이 기기에서 더 나중에 고쳤습니다.' };
type Pick2 = { suggest: Side; why: string };
/** 고른 쪽이 더 나중이 되게 한다. 합친 결과를 다시 다른 기기에 합칠 때 고른 것이 그대로 제안된다. */
export const stamp = (chosenAt: number, otherAt: number, now: number) => chosenAt > otherAt ? chosenAt : Math.max(now, otherAt + 1);
/** 속성의 순서는 견주지 않는다. 저장한 버전마다 순서가 다를 수 있다. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = (value: object) => Object.keys(value).filter(key => value[key as never] !== undefined), left = keys(a), right = new Set(keys(b));
  return left.length === right.size && left.every(key => right.has(key) && same(a[key as never], b[key as never]));
}
const untouched = (file: FileNode) => file.updatedAt === file.createdAt;
/** 앱을 새로 설치한 기기의 기본 파일은 만든 시각이 늦어도 고친 파일보다 앞세우지 않는다. */
function suggestFile(mine: FileNode, theirs: FileNode): Pick2 {
  if (mine.id === theirs.id && untouched(mine) !== untouched(theirs)) return untouched(mine) ? { suggest: 'theirs', why: '이 기기에서는 고친 적이 없습니다.' } : { suggest: 'mine', why: '백업 쪽에서는 고친 적이 없습니다.' };
  return newest(mine.updatedAt, theirs.updatedAt);
}
const joint = '\u0000';
/** Mac에서 가져온 한글 이름은 자모가 풀려 있을 수 있다. 눈에 같은 이름은 같은 것으로 본다. */
const joined = (parts: readonly string[]) => parts.join(joint).normalize('NFC');
/** 맨 위 폴더부터 이름을 늘어놓는다. 폴더 구조가 깨진 곳에서는 멈춘다. */
function partsOf(file: FileNode, byId: ReadonlyMap<string, FileNode>): string[] {
  const parts = [file.name], seen = new Set([file.id]);
  for (let parent = file.parentId; parent !== null && !seen.has(parent);) { const folder = byId.get(parent); if (!folder) break; seen.add(parent); parts.unshift(folder.name); parent = folder.parentId; }
  return parts;
}
/** 이름 뒤에 붙이고 확장자는 지킨다. */
const marked = (name: string, count: number) => { const dot = name.lastIndexOf('.'), stem = dot > 0 ? name.slice(0, dot) : name, mark = count > 1 ? ` (백업 ${count})` : ' (백업)'; return stem + mark + (dot > 0 ? name.slice(dot) : ''); };

/** 백업의 프로젝트와 파일을 이 기기의 것에 더한다. 어느 쪽에서도 저절로 지우지 않는다. */
export function mergeFiles(mine: Workspace, theirs: Workspace, pick: Pick, now: number, newId: () => string, rename: (name: string) => string = name => name): MergedFiles {
  const projects = [...mine.projects], files = [...mine.files], differences: Difference[] = [], added: Added[] = [], touched = new Set<string>(), dropped: MergedFiles['dropped'] = new Map();
  const used = new Set([...projects.map(project => project.id), ...files.map(file => file.id)]);
  const claim = (id: string) => { let next = id; while (used.has(next)) next = newId(); used.add(next); return next; };
  const slot = (projectId: string, parentId: string | null, name: string) => joined([projectId, parentId ?? '', name]);
  const places = new Map<string, FileNode>();
  for (const file of files) { const key = slot(file.projectId, file.parentId, file.name); if (!places.has(key)) places.set(key, file); }
  const at = (projectId: string, parentId: string | null, name: string) => places.get(slot(projectId, parentId, name));
  const put = (node: FileNode) => { files.push(node); places.set(slot(node.projectId, node.parentId, node.name), node); };
  const swap = (old: FileNode, next: FileNode) => { files[files.indexOf(old)] = next; places.delete(slot(old.projectId, old.parentId, old.name)); places.set(slot(next.projectId, next.parentId, next.name), next); };
  const theirById = new Map(theirs.files.map(file => [file.id, file]));

  function folder(projectId: string, parts: readonly string[], source?: FileNode): string | null {
    let parent: string | null = null;
    parts.forEach((part, depth) => {
      let name = part, count = 0, node = at(projectId, parent, name);
      // 같은 이름의 파일이 있으면 폴더의 이름을 바꾼다.
      while (node?.type === 'file') { name = `${part} (백업${++count > 1 ? ' ' + count : ''})`; node = at(projectId, parent, name); }
      if (!node) { const from = depth === parts.length - 1 ? source : undefined; node = { id: claim(from?.id ?? newId()), projectId, parentId: parent, name, type: 'folder', content: '', createdAt: from?.createdAt ?? now, updatedAt: from?.updatedAt ?? now }; put(node); }
      parent = node.id;
    });
    return parent;
  }
  /** 같은 이름이 있으면 번호를 붙인다. 같은 내용이 이미 있으면 넣지 않는다. */
  function place(projectId: string, parts: readonly string[], file: FileNode) {
    const parentId = folder(projectId, parts.slice(0, -1)), last = parts[parts.length - 1];
    let name = last;
    for (let count = 1; at(projectId, parentId, name); count++) { const here = at(projectId, parentId, name)!; if (here.type === 'file' && here.content === file.content) return; name = marked(last, count); }
    put({ ...file, id: claim(file.id), projectId, parentId, name }); touched.add(projectId);
  }

  const partner = new Map<string, Project>();
  for (const project of theirs.projects) { const same = mine.projects.find(item => item.id === project.id); if (same) partner.set(project.id, same); }
  // 두 기기에서 따로 만들었어도 이름이 같고 하나뿐이면 같은 프로젝트로 본다.
  const taken = new Set([...partner.values()].map(project => project.id));
  for (const project of theirs.projects) {
    if (partner.has(project.id)) continue;
    const named = mine.projects.filter(item => item.name === project.name && !taken.has(item.id));
    if (named.length === 1 && theirs.projects.filter(item => item.name === project.name).length === 1) { partner.set(project.id, named[0]); taken.add(named[0].id); }
  }

  for (const project of theirs.projects) {
    const list = theirs.files.filter(file => file.projectId === project.id), own = partner.get(project.id);
    const inside = list.filter(file => file.type === 'file'), folders = list.filter(file => file.type === 'folder');
    const pathOf = (file: FileNode) => { const parts = partsOf(file, theirById); return file.type === 'file' ? [...parts.slice(0, -1), rename(file.name)] : parts; };
    const emptyFolders = () => { for (const item of folders) if (!list.some(file => file.parentId === item.id)) folder(target.id, partsOf(item, theirById), item); };
    let target: Project;
    if (!own) {
      const key = 'project:' + project.id;
      added.push({ key, kind: 'project', group: '새 프로젝트', title: `${project.name} · 파일 ${inside.length}개` });
      if (pick(key, 'theirs') === 'skip') continue;
      target = { ...project, id: claim(project.id) }; projects.push(target);
      for (const file of inside) place(target.id, pathOf(file), file);
      emptyFolders();
      continue;
    }
    target = own;
    if (own.name !== project.name) {
      const key = 'name:' + project.id, choice = newest(own.updatedAt, project.updatedAt);
      differences.push({ key, kind: 'project', title: own.name, where: '프로젝트 이름', mineAt: own.updatedAt, theirsAt: project.updatedAt, ...choice, mine: own.name, theirs: project.name, both: false });
      projects[projects.indexOf(own)] = pick(key, choice.suggest) === 'theirs' ? { ...own, name: project.name, updatedAt: stamp(project.updatedAt, own.updatedAt, now) } : { ...own, updatedAt: stamp(own.updatedAt, project.updatedAt, now) };
    }
    const here = mine.files.filter(file => file.projectId === own.id && file.type === 'file'), myById = new Map(mine.files.map(file => [file.id, file]));
    const byPath = new Map<string, FileNode>(), byId = new Map(here.map(file => [file.id, file])), paths = new Map<string, string>();
    for (const file of here) { const path = joined(partsOf(file, myById)); paths.set(file.id, path); if (!byPath.has(path)) byPath.set(path, file); }
    const theirPaths = new Set(inside.map(file => joined(pathOf(file)))), paired = new Set<string>(), lost: { id: string; path: string; content: string }[] = [];
    for (const file of inside) {
      const parts = pathOf(file), path = joined(parts), shown = parts.join('/');
      let mate = byPath.get(path);
      // 한쪽에서 이름이나 자리를 바꾼 파일은 번호로 찾는다.
      if (!mate || paired.has(mate.id)) { const same = byId.get(file.id); mate = same && !paired.has(same.id) && !theirPaths.has(paths.get(same.id)!) ? same : undefined; }
      if (!mate) {
        const key = `file:${project.id}/${file.id}`;
        added.push({ key, kind: 'file', group: own.name, title: shown });
        if (pick(key, 'theirs') !== 'skip') place(own.id, parts, file);
        continue;
      }
      paired.add(mate.id);
      const moved = paths.get(mate.id) !== path;
      if (mate.content === file.content && !moved) continue;
      const key = `file:${project.id}/${file.id}`, choice = suggestFile(mate, file), old = paths.get(mate.id)!.split(joint).join('/');
      const sameText = mate.content === file.content;
      differences.push({ key, kind: 'file', title: old, where: own.name + (moved ? ` · 백업에서는 ${shown}` : ''), mineAt: mate.updatedAt, theirsAt: file.updatedAt, ...choice, mine: sameText ? old : mate.content, theirs: sameText ? shown : file.content, both: !sameText });
      const answer = pick(key, choice.suggest);
      if (answer === 'theirs') {
        const parentId = moved ? folder(own.id, parts.slice(0, -1)) : mate.parentId, last = parts[parts.length - 1];
        let name = moved ? last : mate.name;
        for (let count = 1; moved && at(own.id, parentId, name); count++) name = marked(last, count);
        swap(mate, { ...mate, name, parentId, content: file.content, updatedAt: stamp(file.updatedAt, mate.updatedAt, now) }); touched.add(own.id);
        continue;
      }
      if (mate.updatedAt <= file.updatedAt) swap(mate, { ...mate, updatedAt: stamp(mate.updatedAt, file.updatedAt, now) });
      if (answer === 'both') place(own.id, parts, file);
      else if (!sameText) lost.push({ id: mate.id, path: old, content: file.content });
    }
    emptyFolders();
    if (lost.length) dropped.set(own.id, lost);
  }
  return { projects, files, differences, added, touched, dropped };
}
