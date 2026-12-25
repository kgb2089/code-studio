// 루트에서 ./node_modules/.bin/vite-node scripts/measure-project.ts
// 실제 경로 계산과 ZIP 생성을 측정한다. 디스크 다운로드와 워커 실행은 제외한다.
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import JSZip from 'jszip';
import { JSDOM } from 'jsdom';
import { buildProjectFiles } from '../src/engines/projectFiles';
import { exportProjectAsZip } from '../src/storage/backup';
import { createInitialData } from '../src/storage/defaults';

const { window } = new JSDOM();
let download: Blob;
Object.assign(globalThis, { document: window.document, window });
window.HTMLAnchorElement.prototype.click = () => {};
URL.createObjectURL = blob => { download = blob; return 'blob:test'; };
window.setTimeout = () => 0;

async function median(task: () => unknown) {
  const times: number[] = [];
  for (let i = 0; i < 9; i++) {
    const start = performance.now();
    await task();
    if (i >= 2) times.push(performance.now() - start);
  }
  return times.sort((a, b) => a - b)[3].toFixed(3);
}

const { projects: [project], files: [base] } = createInitialData();
console.log('파일 수,실행용 프로젝트 준비(ms),단일 프로젝트 ZIP 생성(ms)');
for (const count of [100, 500, 1000, 2000]) {
  const folder = { ...base, id: 'src', type: 'folder' as const, name: 'src', content: '' };
  const nodes = Array.from({ length: count }, (_, i) => ({
    ...base, id: String(i), name: 'f' + i + '.py', parentId: folder.id, content: 'print(' + i + ')\n',
  }));
  nodes.push(folder);
  const active = nodes[count - 1];
  const prepare = () => buildProjectFiles(active, nodes);
  const prep = await median(prepare);
  const zip = await median(() => exportProjectAsZip(project, nodes));
  const data = prepare();
  assert.equal(data.filename, 'src/' + active.name);
  assert.equal(Object.keys(data.contents).length, count);
  const archive = await JSZip.loadAsync(await download!.arrayBuffer(), { checkCRC32: true });
  for (const file of nodes.slice(0, count)) {
    const path = 'src/' + file.name;
    assert.equal(data.contents[path], file.content);
    assert.equal(await archive.file(path)!.async('string'), file.content);
  }
  console.log([count, prep, zip].join(','));
}
window.close();
