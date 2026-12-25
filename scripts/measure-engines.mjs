// 빌드된 워커의 실제 WASM을 로컬에서 실행한다. 네트워크와 화면 갱신 시간은 제외한다.
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const base = process.argv[2] ? new URL(process.argv[2]) : new URL("../dist/", import.meta.url);
const assets = new URL('assets/', base);
for (const language of ['python', 'c']) {
  const entry = readdirSync(assets).find(x => x.startsWith(language + '.worker-') && x.endsWith('.js'));
  assert(entry, '먼저 npm run build를 실행하세요.');
  const filename = language === 'python' ? 'main.py' : 'main.c';
  const code = language === 'python' ? 'x = 42\nprint(x)' :
    '#include <stdio.h>\nint main(void) {\n  int x = 42;\n  printf("%d\\n", x);\n  return 0;\n}';
  let reply;
  globalThis.self = { postMessage: msg => { if (msg.type !== 'status') reply = msg; } };
  await import(new URL(entry, assets));
  for (const type of ['init', 'run', 'run', 'trace', 'trace']) {
    reply = null;
    const t = performance.now();
    await self.onmessage({data: {type, id: type, baseUrl: fileURLToPath(base), filename, code, files: {[filename]:code}}});
    const ms = (performance.now() - t).toFixed(2);
    assert(reply && reply.type === type + '-result', reply?.error);
    const result = reply.result;
    if (type !== 'init') {
      assert(result.ok, result.stderr);
      assert.equal(result.stdout.trim(), '42');
      if (type === 'trace') assert(result.steps.length > 0);
    }
    console.log(language, type, '전체(ms)', ms, '컴파일', result?.compileTimeMs ?? '-', '실행', result?.executionTimeMs ?? '-');
  }

  // 같은 이름의 다른 파일을 건드리지 않고 하위 폴더에서도 일반 실행과 추적이 일치해야 한다.
  if (language === 'c') {
    const entry = 'b/main.c';
    const nestedCode = '#include "__cs_trace.h"\n' + code.replace('x = 42', 'x = ANSWER');
    const files = {
      'a/main.c': '#error wrong file', [entry]: nestedCode, 'b/__cs_trace.h': '#define ANSWER 42',
    };
    for (const type of ['run', 'trace']) {
      reply = null;
      await self.onmessage({ data: {
        type, id: 'nested-' + type, baseUrl: fileURLToPath(base), filename: entry, code: nestedCode, files,
      } });
      assert.equal(reply?.type, type + '-result', reply?.error);
      assert(reply.result.ok, reply.result.stderr);
      assert.equal(reply.result.stdout.trim(), '42');
      if (type === 'trace') assert(reply.result.steps.length > 0);
    }
    console.log('C17 하위 폴더 실행·추적 출력 일치');
  }
}
