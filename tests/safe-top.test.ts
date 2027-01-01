// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { safeTop } from '../src/help/measure';

const files = (readdirSync('src', { recursive: true }) as string[]).map(file => 'src/' + file.replaceAll('\\', '/')), read = (file: string) => readFileSync(file, 'utf8');
const styles = files.filter(file => file.endsWith('.css')), screens = files.filter(file => file.endsWith('.tsx'));
/** 고른 이름 하나의 규칙을 모두 모은다. */
const rule = (file: string, name: string) => [...read(file).matchAll(new RegExp(`(?:^|\\n)${name.replace(/[.[\]]/g, '\\$&')} \\{([^}]*)\\}`, 'g'))].map(found => found[1]).join(' ');

describe('홈 화면 앱에서 흐려지는 위쪽', () => {
  it('비워 둘 높이를 한 곳에서만 정한다', () => {
    expect([...styles, ...screens].filter(file => read(file).includes('env(safe-area-inset-top'))).toEqual(['src/index.css']);
    expect(read('src/index.css').match(/--safe-top: max\(calc\(env\(safe-area-inset-top, 0px\) \+ 28px\), 54px\);/g)).toHaveLength(2);
  });
  it.each([['src/components/learningDashboard.css', '.study-board'], ['src/components/finder.css', '.find'], ['src/index.css', '.safe-sheet']])('%s의 %s는 그 아래에서 시작하고 높이도 그만큼 줄인다', (file, name) => {
    const text = rule(file, name); expect(text).toMatch(/inset(-block)?: var\(--safe-top\)/); expect(text).toMatch(/height: min\([^;]*100dvh - var\(--safe-top\)/);
  });
  it('높이를 따로 정한 창도 같은 만큼 줄인다', () => {
    for (const file of styles) for (const [line] of read(file).matchAll(/max-height: min\(9\ddvh[^;]*/g)) expect(line, file).toContain('var(--safe-top)');
    expect(rule('src/components/help.css', '.help-zones[data-above]')).toContain('var(--safe-top)');
  });
  it('화면을 덮는 창은 모두 위쪽을 비운다', () => {
    for (const file of screens) for (const [, name] of read(file).matchAll(/className="(fixed inset-0 [^"]*justify-center[^"]*)"/g)) expect(name, file).toContain('safe-overlay');
    for (const file of screens) for (const [tag] of read(file).matchAll(/<dialog [^>]*(?:=>[^>]*)*className="[^"]*"/g)) expect(tag, file).toMatch(/className="(study-board|help|find|[^"]*safe-sheet)/);
    expect(read('src/App.tsx')).toContain('pt-[var(--safe-top)]');
  });
});

describe('설명 카드의 자리', () => {
  afterEach(() => { document.body.innerHTML = ''; });
  it.each([['', 0], ['6px', 0], ['54px', 54], ['60.5px', 60.5]])('위쪽 여백이 %s이면 %s만큼 비운다', (pad, gap) => {
    if (pad) document.body.innerHTML = `<header class="safe-top" style="padding-top: ${pad}"></header>`; expect(safeTop()).toBe(gap);
  });
});
