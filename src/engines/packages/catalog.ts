import list from './catalog.json';
import table from './files.json';

/** 배포처에서 받는 파일 하나. 목록은 scripts/update-packages.mjs가 엔진과 같은 버전으로 만든다. */
export interface PackageFile {
  file: string;
  size: number;
  sha256: string;
  /** 함께 있어야 하는 파일 */
  needs: string[];
  /** import에 쓰는 이름 */
  imports: string[];
}
/** 화면에서 고를 수 있는 패키지 */
export interface PackageInfo {
  id: string;
  name: string;
  about: string;
  sample: string;
  /** 예제를 실행하면 나오는 출력. 그림만 나오면 비어 있다. */
  output: string;
  license: string;
}

export const packages: readonly PackageInfo[] = list;
export const packageFiles: Readonly<Record<string, PackageFile>> = table;
/** Pyodide가 공식으로 쓰는 배포처다. 한글 글꼴도 같은 곳에서 받는다. */
export const source = 'https://cdn.jsdelivr.net/';

export const fileUrl = (id: string) => source + packageFiles[id].file;

/** 이 패키지에 필요한 모든 파일. 먼저 풀어야 하는 것이 앞에 온다. */
export function partsOf(...ids: readonly string[]): string[] {
  const parts = new Set<string>();
  const add = (id: string) => { if (!parts.has(id)) { packageFiles[id].needs.forEach(add); parts.add(id); } };
  ids.forEach(add);
  return [...parts];
}
export const sizeOf = (parts: readonly string[]) => parts.reduce((sum, id) => sum + packageFiles[id].size, 0);

/** import에 쓴 이름이 들어 있는 파일 */
export const fileOfImport = (name: string) => Object.keys(packageFiles).find(id => packageFiles[id].imports.includes(name));

/** 불러오지 못한 모듈이 받을 수 있는 패키지에 있으면 그 패키지다. 딸린 파일이면 가장 작게 받는 패키지를 고른다. */
export function packageForModule(module: string): PackageInfo | undefined {
  const id = fileOfImport(module.split('.')[0]);
  if (!id) return;
  return packages.find(item => item.id === id)
    ?? packages.filter(item => partsOf(item.id).includes(id)).sort((a, b) => sizeOf(partsOf(a.id)) - sizeOf(partsOf(b.id)))[0];
}
