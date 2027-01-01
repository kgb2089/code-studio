import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8'), name = 'TraceLab', page = read('index.html'), manifest = JSON.parse(read('public/manifest.webmanifest'));
/** PNG의 너비와 높이 */
const sizeOf = (path: string) => { const head = readFileSync(path); return [head.readUInt32BE(16), head.readUInt32BE(20)]; };

it('탭, 로딩 화면, 설치 정보와 위쪽 막대의 이름이 같다', () => {
  expect(page).toContain(`<title>${name}</title>`); expect(page).toContain(`<meta name="apple-mobile-web-app-title" content="${name}" />`); expect(page).toContain(`<div class="splash-title">${name}</div>`); expect([manifest.name, manifest.short_name]).toEqual([name, name]); expect(read('src/components/TopBar.tsx')).toContain(name);
  const sources = (readdirSync('src', { recursive: true }) as string[]).map(file => 'src/' + file).filter(file => /\.(tsx?|json|css)$/.test(file)); expect(sources.length).toBeGreaterThan(100);
  for (const file of ['index.html', 'public/manifest.webmanifest', ...sources]) expect(read(file), file).not.toMatch(/Code Studio|합격 ?실습실/);
});
it('설치 정보에 적은 아이콘이 모두 있고 크기가 맞다', () => {
  for (const { src, sizes, type } of manifest.icons) { const path = 'public/' + src.replace('./', ''); expect(existsSync(path), src).toBe(true); if (type === 'image/png') expect(sizeOf(path).join('x')).toBe(sizes); }
  expect(sizeOf('public/icons/tracelab-180.png')).toEqual([180, 180]); expect(sizeOf('public/icons/tracelab-32.png')).toEqual([32, 32]); expect(manifest.icons.filter((icon: { purpose: string }) => icon.purpose === 'maskable')).toHaveLength(1);
});
it('기기가 기억한 옛 그림이 나오지 않게 아이콘의 주소에 새 이름을 쓴다', () => {
  const used = [...page.matchAll(/\.\/icons\/([^"]+)/g)].map(found => found[1]).concat(manifest.icons.map((icon: { src: string }) => icon.src.replace('./icons/', ''))); expect(used.length).toBeGreaterThan(6);
  for (const file of used) expect(file).toMatch(/^tracelab[-.]/); expect(new Set(used)).toEqual(new Set(readdirSync('public/icons')));
});
it('이름을 바꾸어도 주소와 저장하는 곳은 그대로다', () => {
  expect([manifest.start_url, manifest.scope]).toEqual(['./', './']); const db = read('src/storage/db.ts'), backup = read('src/storage/backup.ts');
  for (const key of ["'code-studio-db'", "'code-studio-workspace-v1'", "'code-studio-edit-v1'", "'code-studio-before-restore-v1'"]) expect(db).toContain(key); for (const format of ["'code-studio-all-v1'", "'code-studio-all-v2'", "'code-studio-backup-v1'", "'code-studio-workspace.json'"]) expect(backup).toContain(format);
});
