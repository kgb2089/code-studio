import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const read = file => readFileSync(join(dist, file));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const shell = ['index.html', 'manifest.webmanifest', 'engines/manifest.json'];
for (const dir of ['assets', 'icons']) {
  for (const file of readdirSync(join(dist, dir)).sort()) {
    if (!file.startsWith('.')) shell.push(dir + '/' + file);
  }
}
const files = shell.map(path => ({ path, sha256: hash(read(path)) }));
const { engines } = JSON.parse(read('engines/manifest.json'));
const revision = hash(JSON.stringify(files)).slice(0, 24);
const build = JSON.stringify({ revision, files, engines });
writeFileSync(join(dist, 'sw.js'), 'const BUILD = ' + build + ';\n' + readFileSync(new URL('../public/sw.js', import.meta.url)));
console.log('오프라인 준비 목록', revision, files.length, '개');
