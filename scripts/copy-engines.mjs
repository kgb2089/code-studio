import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const enginesDir = path.join(rootDir, 'public', 'engines');

const pyodideSrc = path.join(rootDir, 'node_modules', 'pyodide');
const pyodideFiles = [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
];

const clangSrc = path.join(rootDir, 'node_modules', '@yowasp', 'clang', 'gen');
const clangFiles = [
  'bundle.js',
  'llvm-resources.tar',
  'llvm.core.wasm',
  'llvm.core2.wasm',
  'llvm.core3.wasm',
  'llvm.core4.wasm',
];


const digest = data => createHash('sha256').update(data).digest('hex');

function copyEngine(lang, name, src, folder, names, pkg) {
  const version = JSON.parse(fs.readFileSync(pkg, 'utf8')).version;
  const entries = names.map(file => {
    const bytes = fs.readFileSync(path.join(src, file));
    return { file, size: bytes.length, sha256: digest(bytes) };
  });
  const revision = digest(JSON.stringify({ version, entries })).slice(0, 24);
  const directory = `engines/${folder}/${revision}/`;
  const dest = path.join(enginesDir, folder);
  fs.mkdirSync(path.join(dest, revision), { recursive: true });
  const files = entries.map(({file, size, sha256}) => {
    fs.copyFileSync(path.join(src, file), path.join(dest, revision, file));
    return { path: directory + file, size, sha256 };
  });
  // 예전 빌드에서 생성한 파일만 정리한다.
  for (const old of fs.readdirSync(dest)) {
    if (old === revision) continue;
    if (names.includes(old)) fs.rmSync(path.join(dest, old), { force: true });
    if (/^[a-f0-9]{24}$/.test(old)) fs.rmSync(path.join(dest, old), { recursive: true, force: true });
  }
  return { name, version, directory, cacheName: `code-studio-engine-${lang}-${revision}`,
    totalBytes: files.reduce((sum, f) => sum + f.size, 0), files };
}

const engines = {
  python: copyEngine('python', 'Pyodide (Python 3)', pyodideSrc, 'pyodide', pyodideFiles,
    path.join(pyodideSrc, 'package.json')),
  c: copyEngine('c', 'YoWASP Clang/LLVM (C17)', clangSrc, 'clang', clangFiles,
    path.join(clangSrc, '..', 'package.json')),
};
fs.writeFileSync(path.join(enginesDir, 'manifest.json'), JSON.stringify({ engines }, null, 2));
for (const engine of Object.values(engines)) {
  console.log(engine.name, engine.version, (engine.totalBytes / 1048576).toFixed(1), 'MiB');
}
