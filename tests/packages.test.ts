import path from 'node:path';
import JSZip from 'jszip';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import lock from '../node_modules/pyodide/pyodide-lock.json';
import pyodide from '../node_modules/pyodide/package.json';
import { explainExecution, missingPackage } from '../src/diagnostics/explain';
import { fileOfImport, fileUrl, packageFiles, packageForModule, packages, partsOf, sizeOf } from '../src/engines/packages/catalog';
import { dependents, hasPackage, installPackage, packageCache, readPart, readShelf, removeAllPackages, removePackage } from '../src/engines/packages/store';
import { parsePythonDiagnostics } from '../src/engines/diagnostics';
import type { ExecutionResult } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';
import { contents, fakeCaches, fakeContents, fakeSource, restoreContents, setContent, stored } from './fixtures/packageShelf';

const base = 'https://example.test/code-studio/', name = 'code-studio-packages:/code-studio/';
let boxes: ReturnType<typeof fakeCaches>, source: ReturnType<typeof fakeSource>;
beforeEach(() => { fakeContents(); boxes = fakeCaches(); source = fakeSource(); vi.stubGlobal('fetch', source); });
afterEach(() => { restoreContents(); vi.unstubAllGlobals(); });
const install = (id: string, signal?: AbortSignal) => installPackage(base, id, () => {}, signal);
const files = async () => [...(await readShelf(base)).files].sort();

describe('목록', () => {
  it('설치된 Pyodide와 같은 파일이고 딸린 파일이 빠지지 않는다', () => {
    restoreContents();
    const known = lock.packages as unknown as Record<string, { file_name: string; sha256: string; depends: string[]; imports: string[] }>;
    for (const [id, file] of Object.entries(packageFiles)) {
      expect(file.size).toBeGreaterThan(5000);
      if (id === 'nanum-gothic') { expect(file.file).toMatch(/^npm\/@expo-google-fonts\/nanum-gothic@0\.4\.0\/.+\.ttf$/); continue; }
      expect(file.file, id).toBe(`pyodide/v${pyodide.version}/full/${known[id].file_name}`); expect(file.sha256, id).toBe(known[id].sha256);
      // networkx는 그리기에만 다른 패키지를 쓴다.
      if (id !== 'networkx') expect(file.needs.filter(part => part !== 'nanum-gothic'), id).toEqual(known[id].depends);
      for (const root of file.imports) expect(known[id].imports).toContain(root);
    }
    expect(packages).toHaveLength(11); for (const item of packages) { expect(partsOf(item.id).at(-1)).toBe(item.id); expect(item.sample).toMatch(/^(import|from) /); expect(item.license).not.toBe(''); }
    expect(sizeOf(partsOf('matplotlib'))).toBeGreaterThan(12e6); expect(partsOf('pandas')).toEqual(['numpy', 'six', 'python-dateutil', 'pytz', 'pandas']);
  });
  it('import한 이름으로 받을 패키지를 찾는다', () => {
    expect(['sklearn', 'bs4', 'PIL', 'json'].map(fileOfImport)).toEqual(['scikit-learn', 'beautifulsoup4', 'pillow', undefined]);
    expect(packageForModule('numpy.linalg')!.id).toBe('numpy'); expect(packageForModule('PIL')!.id).toBe('matplotlib'); expect(packageForModule('mpmath')!.id).toBe('sympy'); expect(packageForModule('six')).toBeDefined(); expect(packageForModule('requests')).toBeUndefined();
    expect(missingPackage("ModuleNotFoundError: No module named 'numpy'")!.name).toBe('NumPy'); expect(missingPackage("ModuleNotFoundError: No module named 'numpy.none'")).toBeUndefined(); expect(missingPackage("ImportError: cannot import name 'x' from 'numpy'")).toBeUndefined();
  });
});

describe('받기와 지우기', () => {
  it('빈 캐시를 만들지 않고, 딸린 파일까지 검사해 받고, 있는 파일은 다시 받지 않는다', async () => {
    expect(packageCache(base)).toBe(name); expect(await readShelf(base)).toEqual({ files: new Set(), oldFiles: 0, bytes: 0 }); expect(boxes.size).toBe(0);
    const steps: number[][] = []; await installPackage(base, 'pandas', (done, total) => steps.push([done, total]));
    const total = sizeOf(partsOf('pandas')), shelf = await readShelf(base); expect(steps[0]).toEqual([0, total]); expect(steps.at(-1)).toEqual([total, total]); expect(shelf.bytes).toBe(total); expect(hasPackage(shelf, 'pandas')).toBe(true); expect(hasPackage(shelf, 'numpy')).toBe(true); expect(hasPackage(shelf, 'matplotlib')).toBe(false);
    expect(source.mock.calls.map(([url]) => url)).toEqual(partsOf('pandas').map(fileUrl)); expect(source.mock.calls[0][1]).toMatchObject({ credentials: 'omit' });
    await install('scipy'); expect(source).toHaveBeenCalledTimes(6); expect(await readPart(base, 'scipy')).toEqual(contents.get('scipy')); expect(await readPart(base, 'sympy')).toBeUndefined();
  });
  it.each([['짧은 파일', '파'], ['긴 파일', '파일 numpy보다 긴 내용'], ['다른 내용', '파일 numpX']])('%s은 저장하지 않는다', async (_, body) => {
    source.mockResolvedValueOnce(new Response(body)); await expect(install('numpy')).rejects.toThrow('다릅니다'); expect(await files()).toEqual([]);
    await install('numpy'); expect(await files()).toEqual(['numpy']);
  });
  it('실패한 까닭을 알려 주고 받은 파일부터 이어서 받는다', async () => {
    source.mockRejectedValueOnce(new TypeError('Failed to fetch')); await expect(install('sympy')).rejects.toThrow('인터넷 연결'); source.mockResolvedValueOnce(new Response('', { status: 503 })); await expect(install('sympy')).rejects.toThrow('503');
    vi.stubGlobal('navigator', { storage: { estimate: async () => ({ quota: 100, usage: 95 }) } }); await expect(install('sympy')).rejects.toThrow('저장 공간이 모자랍니다'); vi.stubGlobal('navigator', {});
    const control = new AbortController(); source.mockClear(); source.mockImplementationOnce(async () => new Response(contents.get('mpmath') as BodyInit)).mockImplementationOnce(async () => { control.abort(); throw new DOMException('멈춤', 'AbortError'); });
    await expect(install('sympy', control.signal)).rejects.toThrow('멈춤'); expect(await files()).toEqual(['mpmath']); source.mockClear(); await install('sympy'); expect(source).toHaveBeenCalledTimes(1);
  });
  it('다른 패키지가 쓰는 파일은 남기고, 쓸 수 없게 되는 패키지는 함께 지운다', async () => {
    for (const id of ['pandas', 'scikit-learn', 'sortedcontainers']) await install(id);
    const shelf = await readShelf(base); expect(dependents(shelf, 'numpy').map(item => item.id)).toEqual(['pandas', 'scipy', 'scikit-learn']); expect(dependents(shelf, 'pandas')).toEqual([]);
    await removePackage(base, 'pandas'); expect(await files()).toEqual(['joblib', 'numpy', 'scikit-learn', 'scipy', 'sortedcontainers', 'threadpoolctl']);
    await removePackage(base, 'numpy'); expect(await files()).toEqual(['sortedcontainers']); await removeAllPackages(base); expect(boxes.size).toBe(0);
  });
  it('엔진이 바뀌면 전에 받은 파일을 쓰지 않고, 다시 받은 패키지의 것만 치운다', async () => {
    await install('sympy'); await install('numpy'); const box = boxes.get(name)!, old = 'https://cdn.jsdelivr.net/pyodide/v1/full/numpy-1.0-py3.whl';
    box.set(old, box.get(fileUrl('numpy'))!); box.delete(fileUrl('numpy')); setContent('sympy', new TextEncoder().encode('새 sympy'));
    expect(await readShelf(base)).toMatchObject({ files: new Set(['mpmath']), oldFiles: 2 }); expect(await readPart(base, 'sympy')).toBeUndefined();
    await install('sympy'); expect(await readShelf(base)).toMatchObject({ files: new Set(['mpmath', 'sympy']), oldFiles: 1 }); await install('numpy'); expect(box.has(old)).toBe(false);
  });
});

describe('실제 워커에서 불러오기', () => {
  const wheel = async (id: string, sources: Record<string, string>) => {
    const zip = new JSZip(); for (const [file, text] of Object.entries(sources)) zip.file(file, text);
    zip.file(`${id}-1.dist-info/METADATA`, 'Metadata-Version: 2.1\nName: x\nVersion: 1\n'); zip.file(`${id}-1.dist-info/WHEEL`, 'Wheel-Version: 1.0\n'); setContent(id, await zip.generateAsync({ type: 'uint8array' }));
  };
  let reply: { type: string; result: ExecutionResult & TraceResult; error?: string }, handler: (event: { data: unknown }) => Promise<void>;
  const messages: string[] = [], root = path.resolve('node_modules');
  async function execute(type: 'run' | 'trace', code: string, more: Record<string, string> = {}) {
    vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' } } });
    vi.stubGlobal('self', { postMessage(msg: typeof reply & { message: string }) { if (msg.type === 'status') messages.push(msg.message); else if (msg.type !== 'prepared') reply = msg; } });
    if (!handler) { await import('../src/workers/python.worker'); handler = self.onmessage as never; }
    messages.length = 0; await handler({ data: { type, id: '1', baseUrl: root, filename: 'main.py', code, stdin: '', maxSteps: 200, files: { ...more, 'main.py': code } } });
    if (reply.error) throw new Error(reply.error);
    return reply.result;
  }
  async function shelve(...ids: string[]) { const cache = await caches.open(packageCache(root)); for (const id of partsOf(...ids)) await cache.put(fileUrl(id), stored(id)); }
  const last = (result: TraceResult, variable: string) => result.steps.at(-1)!.globals.find(item => item.name === variable)!.value;
  afterAll(() => vi.unstubAllGlobals());

  it('받지 않은 패키지는 까닭을 알려 주고, 받으면 그대로 실행하며 추적에서 안쪽을 건너뛴다', async () => {
    await wheel('sortedcontainers', { 'sortedcontainers/__init__.py': 'class SortedList:\n    def __init__(self, items):\n        self.data = []\n        for item in items:\n            self.add(item)\n    def add(self, item):\n        self.data.append(item)\n        self.data.sort()\n    def __len__(self):\n        return len(self.data)\n    def islice(self, a, b):\n        return iter(self.data[a:b])\n    def each(self, call):\n        return [call(x) for x in self.data]\n' });
    const code = 'from sortedcontainers import SortedList\ns = SortedList([3, 1])\ns.add(2)\ndef twice(x):\n    return x * 2\nprint(s.each(twice))\n';
    const failed = await execute('run', code); expect(failed.ok).toBe(false); expect(messages.some(text => text.includes('패키지'))).toBe(false); expect(explainExecution(failed)!.title).toContain('Sorted Containers 패키지를 받아야'); expect(parsePythonDiagnostics(failed.stderr, 'main.py')).toHaveLength(1);
    await shelve('sortedcontainers'); const run = await execute('run', code); expect(run.stderr).toBe(''); expect(run.stdout).toBe('[2, 4, 6]\n'); expect(messages).toEqual(['Python 패키지를 불러오는 중...', expect.stringContaining('준비 완료')]);
    const trace = await execute('trace', code); expect(messages).toEqual([]); expect(last(trace, 's')).toMatchObject({ kind: 'array', type: 'SortedList', display: '[1, 2, 3]' }); expect(new Set(trace.steps.map(step => step.functionName))).toEqual(new Set(['<전역>', 'twice'])); expect(trace.steps.filter(step => step.event === 'call' && step.functionName === 'twice')).toHaveLength(3);
  }, 60000);
  it('배열은 값과 바뀐 때를, 다른 값은 크기를 보여 주고 표시 설정을 되돌린다', async () => {
    await wheel('numpy', { 'numpy/__init__.py': `options = {"precision": 8}
def get_printoptions(): return dict(options)
def set_printoptions(**new): options.update(new)
class float64(float):
    ndim = 0
    def item(self): return float(self)
class ndarray:
    def __init__(self, rows):
        self.rows = rows
        self.ndim = 2 if isinstance(rows[0], list) else 1
        self.shape = (len(rows), len(rows[0])) if self.ndim == 2 else (len(rows),)
    def __len__(self): return len(self.rows)
    def tolist(self): return self.rows
    def __getitem__(self, i): return ndarray(self.rows[i]) if isinstance(i, slice) or self.ndim == 2 else float64(self.rows[i])
def array(rows): return ndarray(rows)
class cube:
    ndim, shape = 3, (2, 3, 4)
` }); await shelve('numpy');
    const trace = await execute('trace', 'import numpy as np\na = np.array([[1, 2], [3, 4]])\nb = np.array(list(range(50)))\na.rows[0][1] = 9\nc = np.float64(1.5)\nd = np.cube()\ne = [c]\nnp.set_printoptions(precision=2)\n'); expect(trace.stderr).toBe('');
    expect(last(trace, 'a')).toMatchObject({ kind: 'array', type: 'ndarray', display: '[[1, 9], [3, 4]]' }); expect(last(trace, 'a').items![0].items!.map(item => item.display)).toEqual(['1.0', '9.0']); expect(last(trace, 'b').items).toHaveLength(41); expect(last(trace, 'c')).toMatchObject({ kind: 'primitive', type: 'float64', raw: 1.5 }); expect(last(trace, 'd').display).toBe('cube(2, 3, 4)'); expect(last(trace, 'e').display).toBe('[1.5]');
    expect(trace.steps.filter(step => step.globals.some(item => item.name === 'a' && item.changed))).toHaveLength(1); expect((await execute('run', 'import numpy\nprint(numpy.get_printoptions())')).stdout).toBe("{'precision': 8}\n");
  }, 60000);
  it('이름이 같은 내 모듈을 먼저 쓰고, 다른 파일이 불러오는 패키지도 찾는다', async () => {
    await shelve('numpy'); const mine = await execute('run', 'import numpy\nprint(numpy.name)', { 'numpy.py': 'name = "내 모듈"' }); expect(mine.stdout).toBe('내 모듈\n');
    expect((await execute('run', 'import helper', { 'helper.py': 'import numpy\nprint(numpy.array([1]).shape)', 'other.py': 'import sympy' })).stdout).toBe('(1,)\n');
    await wheel('regex', { 'regex/__init__.py': '', 'regex/extra.py': 'value = 7\n' }); await shelve('regex'); expect((await execute('run', 'def f():\n    from regex.extra import value\n    return value\nprint(f())')).stdout).toBe('7\n'); expect((await execute('run', 'import regex\nprint(1')).stderr).toContain('SyntaxError');
  }, 60000);
  it('plt.show()의 그림을 차례로 모으고 다음 실행에 남기지 않는다', async () => {
    const empty = ['contourpy', 'cycler', 'fonttools', 'kiwisolver', 'packaging', 'pillow', 'pyparsing', 'python-dateutil', 'pytz', 'six']; for (const id of empty) await wheel(id, {});
    await wheel('matplotlib', { 'matplotlib/__init__.py': 'rcParams = {}\nclass MatplotlibDeprecationWarning(DeprecationWarning): pass\ndef rcdefaults(): rcParams.clear()\n', 'matplotlib/font_manager.py': 'class Fonts:\n    ttflist = []\n    def addfont(self, path): self.ttflist.append(type("F", (), {"fname": path}))\nfontManager = Fonts()\n',
      'matplotlib/backend_bases.py': 'class FigureManagerBase: pass\n', 'matplotlib/backends/__init__.py': '', 'matplotlib/backends/backend_agg.py': 'class FigureCanvasAgg: pass\n',
      'matplotlib/_pylab_helpers.py': 'class Gcf:\n    figs = []\n    @classmethod\n    def get_all_fig_managers(cls): return list(cls.figs)\n    @classmethod\n    def destroy_all(cls): cls.figs.clear()\n',
      'matplotlib/pyplot.py': 'import os, sys\nfrom types import SimpleNamespace as S\nfrom matplotlib import rcParams\nfrom matplotlib._pylab_helpers import Gcf\nclass Figure:\n    dpi = 100\n    def __init__(self, text): self.text = text\n    def savefig(self, out, **options): out.write(self.text.encode())\ndef figure(text): Gcf.figs.append(S(canvas=S(figure=Figure(text))))\ndef show(): sys.modules[os.environ["MPLBACKEND"].removeprefix("module://")].FigureManager.pyplot_show()\ndef close(_): Gcf.destroy_all()\n' });
    await shelve('matplotlib'); const text = (figure: string) => Buffer.from(figure.split(',')[1], 'base64').toString();
    const result = await execute('run', 'import matplotlib.pyplot as plt\nprint(plt.rcParams["font.family"])\nplt.rcParams["font.family"] = "x"\nplt.figure("첫째"); plt.show()\nplt.figure("둘째"); plt.show()\nplt.figure("안 보임")'); expect(result.stderr).toBe(''); expect(result.stdout).toBe("['DejaVu Sans', 'NanumGothic']\n"); expect(result.figures!.map(text)).toEqual(['첫째', '둘째']); expect(result.figures![0]).toMatch(/^data:image\/png;base64,/);
    const next = await execute('trace', 'import matplotlib.pyplot as plt\nprint(plt.rcParams["font.family"][1])\nplt.show()\nfor i in range(8):\n    plt.figure(str(i))\nplt.show()'); expect(next.stdout).toBe('NanumGothic\n'); expect(next.figures).toHaveLength(6); expect(next.skippedFigures).toBe(2); expect((await execute('run', 'print(1)')).figures).toBeUndefined();
  }, 60000);
});
