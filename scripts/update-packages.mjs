// Pyodide를 올린 뒤 받을 수 있는 패키지의 목록을 다시 만든다.
// 사용: node scripts/update-packages.mjs <같은 버전 Pyodide 전체 배포본을 푼 폴더> <NanumGothic_400Regular.ttf>
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [folder, font] = process.argv.slice(2), root = new URL('../', import.meta.url);
const lock = JSON.parse(readFileSync(new URL('node_modules/pyodide/pyodide-lock.json', root)));
const catalog = JSON.parse(readFileSync(new URL('src/engines/packages/catalog.json', root)));
const { version } = JSON.parse(readFileSync(new URL('node_modules/pyodide/package.json', root)));
// networkx는 그리기에만 matplotlib을 쓴다. 나머지 기능은 혼자서도 된다.
const lighter = { networkx: [] };
const files = {};
function add(name) {
  if (files[name]) return;
  const { file_name: file, sha256, imports, depends } = lock.packages[name], needs = lighter[name] ?? depends;
  needs.forEach(add);
  const bytes = readFileSync(join(folder, file));
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw Error('목록과 다른 파일 · ' + file);
  files[name] = { file: `pyodide/v${version}/full/${file}`, size: bytes.length, sha256, needs, imports: imports.filter(item => /^[a-z][\w]*$/i.test(item)) };
}
catalog.forEach(item => add(item.id));
const bytes = readFileSync(font);
files['nanum-gothic'] = { file: 'npm/@expo-google-fonts/nanum-gothic@0.4.0/400Regular/NanumGothic_400Regular.ttf', size: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'), needs: [], imports: [] };
files.matplotlib.needs.push('nanum-gothic');
writeFileSync(new URL('src/engines/packages/files.json', root), JSON.stringify(files, null, 2) + '\n');

// 앱과 같은 방법으로 풀어 예제를 모두 실행한다. 하나라도 틀리면 목록을 올리지 않는다.
const { loadPyodide } = await import(new URL('node_modules/pyodide/pyodide.mjs', root));
const py = await loadPyodide(), loaded = new Set();
const open = id => {
  if (loaded.has(id)) return;
  loaded.add(id); files[id].needs.forEach(open);
  if (files[id].file.endsWith('.whl')) py.unpackArchive(new Uint8Array(readFileSync(join(folder, files[id].file.split('/').pop()))), 'wheel');
};
py.runPython('import os; os.environ["MPLBACKEND"] = "agg"');
for (const { id, sample, output } of catalog) {
  open(id);
  py.runPython('import importlib, io, sys; importlib.invalidate_caches(); sys.stdout = io.StringIO()');
  py.runPython(sample, { globals: py.toPy({}) });
  const printed = py.runPython('sys.stdout.getvalue()').trimEnd();
  if (printed !== output) throw Error(`${id} 예제의 출력이 다릅니다.\n${printed}`);
  console.log(id, files[id].size);
}
