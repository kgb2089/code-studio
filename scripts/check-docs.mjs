// 저장소 루트에서 node scripts/check-docs.mjs [Vitest JSON 결과 경로]
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

const read = file => readFileSync(file, 'utf8');
const docs = [
  ...readdirSync('.').filter(name => name.endsWith('.md')),
  ...readdirSync('docs', { recursive: true }).filter(name => name.endsWith('.md')).map(name => 'docs/' + name),
];
const index = read('README.md');
const handoff = read('docs/HANDOFF.md');
const testing = read('docs/developer/TESTING.md');
const pkg = JSON.parse(read('package.json'));
let links = 0;
for (const file of docs) {
  if (file !== 'README.md') assert(index.includes('(' + file.split(sep).join('/') + ')'), 'README 누락 ' + file);
  const body = read(file);
  for (const [,target] of body.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|#)/.test(target)) continue;
    const local = relative('.', resolve(dirname(file), target.split('#')[0]));
    assert(!local.startsWith('..') && existsSync(local), file + ' 연결 오류 ' + target);
    links++;
  }
}
assert(handoff.includes('전체 문서 ' + docs.length + '개'), '인수인계 문서 수');
for (const page of [index, handoff, testing]) assert(page.includes('v' + pkg.version), '앱 버전 확인');
const tests = readdirSync('tests', { recursive:true }).filter(name => name.endsWith('.test.ts')).sort();
const rows = [...testing.matchAll(/tests\/([^\s)]+\.test\.ts)\) \| (\d+) \|/g)];
assert.deepEqual(rows.map(row => row[1]).sort(), tests.map(name => name.split(sep).join('/')), '검증표와 테스트 파일');
const total = rows.reduce((n,row) => n + Number(row[2]), 0);
for (const page of [index, handoff, testing]) {
  assert(page.includes(total.toLocaleString('en-US')) && page.includes(tests.length+'개 파일'), '검증 집계 확인');
}
console.log('문서', docs.length, '상대 링크', links, '테스트 파일', tests.length, '문서상 집계', total);
if (process.argv[2]) {
  const result = JSON.parse(read(process.argv[2]));
  assert(result.success && result.numPassedTests === total && result.numTotalTests === total, '전체 테스트 결과 확인');
  const counts = new Map(result.testResults.map(item => [
    relative('tests', item.name).split(sep).join('/'), item.assertionResults.filter(a => a.status === 'passed').length,
  ]));
  for (const [,name,n] of rows) assert.equal(counts.get(name), Number(n), name);
  console.log('Vitest 결과와 파일별 통과 건수 일치');
}
