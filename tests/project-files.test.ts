import { expect, it } from 'vitest';
import { runClang } from '@yowasp/clang';
import { parseClangDiagnostics, parsePythonDiagnostics } from '../src/engines/diagnostics';
import { buildProjectFiles } from '../src/engines/projectFiles';
import type { FileNode } from '../src/types/ide';

function file(id: string, name: string, parentId: string | null = null): FileNode {
  return { id, name, parentId, projectId: 'p', type: 'file', content: '', createdAt: 1, updatedAt: 1 };
}
const folders = ['a', 'b'].map(id => ({ ...file(id, id), type: 'folder' as const }));
const a = { ...file('a1', 'main.c', 'a'), content: 'int main(void){ return 0; }' };
const b = { ...file('b1', 'main.c', 'b'), content: 'int main(void){\n  int x = 0;\n  return bad;\n}' };
const project = (...nodes: FileNode[]) => buildProjectFiles(b, [...folders, a, b, ...nodes]);
const diagnostic = (path: string) => parseClangDiagnostics(path + ':3:10: error: 오류')[0];

it('실제 Clang으로 하위 폴더의 B 파일을 컴파일해 오류 경로와 행을 확인한다', async () => {
  const { contents, filename, locate } = project();
  const decoder = new TextDecoder();
  let output = '';
  try {
    await runClang(['clang', '-std=c17', '-fsyntax-only', filename], {
      a: { 'main.c': contents['a/main.c'] }, b: { 'main.c': contents['b/main.c'] },
    }, { stderr: chunk => { if (chunk) output += decoder.decode(chunk, { stream: true }); } });
  } catch {
    // 컴파일 실패 시에도 표준 오류에서 실제 진단을 읽는다.
  }
  expect(parseClangDiagnostics(output).map(locate)).toContainEqual(
    expect.objectContaining({ file: 'b/main.c', fileId: 'b1', line: 3, severity: 'error' })
  );
});

it('루트 상대 경로가 하위 폴더의 동명 파일보다 우선한다', () => {
  expect(project(file('root', 'main.c')).locate(diagnostic('main.c')).fileId).toBe('root');
});

it('프로젝트 안에서 이름이 유일할 때만 파일명으로 찾고 폴더와 다른 프로젝트는 제외한다', () => {
  const { locate } = project(file('header', 'foo.h', 'b'),
    { ...file('other', 'foo.h'), projectId: 'q' }, { ...file('folder', 'foo.h'), type: 'folder' });
  expect(locate(diagnostic('foo.h')).fileId).toBe('header');
  expect(locate(diagnostic('oo.h')).fileId).toBeUndefined();
  expect(locate(diagnostic('a/foo.h')).fileId).toBeUndefined();
});

it('구분자와 현재·상위 폴더를 정리하고 프로젝트 밖의 경로와 중복 경로는 거부한다', () => {
  const { locate } = project(file('duplicate', 'main.c', 'a'));
  expect(locate(diagnostic('a/../b\\.\\main.c')).fileId).toBe('b1');
  for (const path of ['a/main.c', '../b/main.c', '/b/main.c', 'main.c']) {
    expect(locate(diagnostic(path)).fileId).toBeUndefined();
  }
});

it('Python 작업 공간 절대 경로의 예외도 해당 모듈로 연결한다', () => {
  const { locate } = project(file('py-a', 'lib.py', 'a'), file('py-b', 'lib.py', 'b'));
  const traceback = '  File "/home/pyodide/workspace/b/lib.py", line 9\nValueError: 오류';
  expect(locate(parsePythonDiagnostics(traceback)[0])).toMatchObject({ fileId: 'py-b', line: 9 });
});

it.each([64, 512, 2048])('파일 %i개의 실행 준비는 파일 수에 비례하는 횟수만큼만 ID를 읽는다', count => {
  let reads = 0;
  const files = Array.from({ length: count }, (_, i) => ({
    ...file('id'+i, '예제'+i+'.py', 'a'), content: String(i),
    get id() { reads++; return 'id'+i; },
  }));
  const result = buildProjectFiles(files[count - 1], [...files, ...folders]);
  // 측정 시간은 환경마다 다르므로 매 경로에서 전체 목록을 다시 읽는지 직접 검사한다.
  expect(reads).toBeLessThanOrEqual(count * 10);
  expect(Object.keys(result.contents)).toHaveLength(count);
  expect(result.filename).toBe('a/예제'+(count - 1)+'.py');
  for (let i = 0; i < count; i++) expect(result.contents['a/예제'+i+'.py']).toBe(String(i));
});

it('폴더 이동·이름 변경과 편집 뒤 새 요청에만 변경된 경로와 내용이 반영된다', () => {
  const before = project();
  const changed = { ...b, name: '수정.c', parentId:'a', content:'int main(void){ return 2; }' };
  const after = buildProjectFiles(changed, [changed, a, ...folders]);
  expect(before.filename).toBe('b/main.c');
  expect(before.contents['b/main.c']).toBe(b.content);
  expect(before.locate(diagnostic('b/main.c')).fileId).toBe(b.id);
  expect(after.filename).toBe('a/수정.c');
  expect(after.contents['a/수정.c']).toBe(changed.content);
  expect(after.locate(diagnostic('a/수정.c')).fileId).toBe(b.id);
  expect(after.locate(diagnostic('b/main.c')).fileId).toBeUndefined();
  expect(after.contents['b/main.c']).toBeUndefined();
});

it('같은 ID를 가진 다른 복원본을 읽어도 이전 요청의 진단 경로는 독립적이다', () => {
  const first = project();
  const second = buildProjectFiles(b, [b, { ...folders[1], name: '복원본' }]);
  expect(second.filename).toBe('복원본/main.c');
  expect(first.locate(diagnostic('복원본/main.c')).fileId).toBeUndefined();
  expect(first.locate(diagnostic('b/main.c')).fileId).toBe('b1');
  expect(second.locate(diagnostic('b/main.c')).fileId).toBeUndefined();
});

it.each([1, 5, 29])('부모가 뒤에 오는 %i개 폴더에서 가장 위의 폴더까지 보존한다', depth => {
  const dirs = Array.from({length:depth}, (_,i) => ({
    ...file('d'+i, '폴더'+i, i === 0 ? null : 'd'+(i - 1)), type:'folder' as const,
  }));
  const active = { ...a, parentId:dirs[depth - 1].id };
  const path = [...dirs.map(d=>d.name), active.name].join('/');
  const result = buildProjectFiles(active, [active, ...dirs.reverse()]);
  expect(result.filename).toBe(path);
  expect(result.locate(diagnostic(path)).fileId).toBe(a.id);
});
