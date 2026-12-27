import type { Figure } from '../../types/ide';
import { fileOfImport, packageFiles, partsOf } from './catalog';
import { readPart } from './store';

export const packageFolder = '/home/pyodide/packages';
const allNames = Object.values(packageFiles).flatMap(file => file.imports);
const mentions = new RegExp(`\\b(?:${allNames.join('|')})\\b`);

/** 그림은 앞에서부터 이만큼만 보낸다. */
export const maxFigures = 6;

// 앱이 패키지를 위해 쓰는 파이썬 코드. 처음 패키지를 풀 때 한 번 실행한다.
const helper = `
def __cs_packages(folder, workspace, limit):
    import ast, base64, importlib, io, os, sys, types, warnings

    state = types.SimpleNamespace(hidden={}, figures=[], skipped=0, options=None)
    # 프로젝트의 파일을 먼저 찾는다. 패키지와 이름이 같은 내 모듈이 있으면 내 것을 쓴다.
    for path in (workspace, folder):
        if path not in sys.path:
            sys.path.append(path)

    # import a.b와 from a import b에서 a, a.b처럼 불러올 만한 이름을 모두 찾는다.
    def names(code):
        try:
            nodes = list(ast.walk(ast.parse(code)))
        except (SyntaxError, ValueError):
            return []
        found = {}
        for node in nodes:
            if isinstance(node, ast.Import):
                found.update(dict.fromkeys(item.name for item in node.names))
            elif isinstance(node, ast.ImportFrom) and node.module and not node.level:
                found.update(dict.fromkeys([node.module, *(node.module + "." + item.name for item in node.names)]))
        return list(found)

    def family(name):
        return [key for key in sys.modules if key == name or key.startswith(name + ".")]

    def shadow(mine):
        for name in list(state.hidden):
            if name not in mine:
                for key in family(name):
                    del sys.modules[key]
                sys.modules.update(state.hidden.pop(name))
        for name in mine:
            module = sys.modules.get(name)
            if module and str(getattr(module, "__file__", "") or "").startswith(folder + "/"):
                state.hidden[name] = {key: sys.modules.pop(key) for key in family(name)}

    # 그래프 창 대신 그림을 모은다. plt.show()를 부른 순서대로 결과에 보인다.
    def draw():
        from matplotlib.backend_bases import FigureManagerBase
        from matplotlib.backends.backend_agg import FigureCanvasAgg
        from matplotlib._pylab_helpers import Gcf

        class Manager(FigureManagerBase):
            @classmethod
            def pyplot_show(cls, *, block=None):
                for manager in Gcf.get_all_fig_managers():
                    if len(state.figures) < limit:
                        data = io.BytesIO()
                        manager.canvas.figure.savefig(data, format="png", dpi=min(manager.canvas.figure.dpi, 110), bbox_inches="tight")
                        state.figures.append("data:image/png;base64," + base64.b64encode(data.getvalue()).decode())
                    else:
                        state.skipped += 1
                Gcf.destroy_all()

        class Canvas(FigureCanvasAgg):
            manager_class = Manager

        module = types.ModuleType("code_studio_figures")
        module.FigureCanvas, module.FigureManager = Canvas, Manager
        sys.modules["code_studio_figures"] = module

    def style():
        import matplotlib
        from matplotlib import font_manager, MatplotlibDeprecationWarning
        warnings.filterwarnings("ignore", category=MatplotlibDeprecationWarning)
        matplotlib.rcdefaults()
        font = folder + "/NanumGothic.ttf"
        if os.path.exists(font):
            if not any(item.fname == font for item in font_manager.fontManager.ttflist):
                font_manager.fontManager.addfont(font)
            matplotlib.rcParams["font.family"] = ["DejaVu Sans", "NanumGothic"]

    def prepare(targets):
        importlib.invalidate_caches()
        # 불러오는 시간이 실행 제한 시간을 쓰지 않게 미리 불러온다. 실패는 사용자의 코드에서 드러난다.
        for target in targets:
            root = target.partition(".")[0]
            try:
                if root in ("matplotlib", "pylab", "mpl_toolkits") and "code_studio_figures" not in sys.modules:
                    os.environ["MPLBACKEND"] = "module://code_studio_figures"
                    draw()
                    importlib.import_module("matplotlib.pyplot")
                    style()
                parent = target.rpartition(".")[0]
                # from a import b의 b가 함수나 클래스면 따로 불러올 것이 없다.
                if target not in sys.modules and not hasattr(sys.modules.get(parent), target.rpartition(".")[2]) or "." not in target:
                    importlib.import_module(target)
            except Exception:
                pass
        numpy = sys.modules.get("numpy")
        if numpy and state.options is None:
            state.options = numpy.get_printoptions()

    # 앞 실행에서 바꾼 표시 설정과 닫지 않은 그림이 다음 실행에 남지 않게 한다.
    def finish():
        figures, skipped = state.figures, state.skipped
        state.figures, state.skipped = [], 0
        def reset(name, action):
            if name in sys.modules and name.partition(".")[0] not in state.hidden:
                try:
                    action(sys.modules[name])
                except Exception:
                    pass
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            if state.options:
                reset("numpy", lambda numpy: numpy.set_printoptions(**state.options))
            if "code_studio_figures" in sys.modules:
                reset("matplotlib.pyplot", lambda plt: (plt.close("all"), style()))
            reset("pandas", lambda pandas: pandas.reset_option("^display"))
        return [figures, skipped]

    return types.SimpleNamespace(names=names, shadow=shadow, prepare=prepare, finish=finish)
__cs_packages("${packageFolder}", "/home/pyodide/workspace", ${maxFigures})
`;

/** 코드에서 쓰는 패키지만 기기의 저장 공간에서 꺼내 푼다. 받지 않은 패키지는 그대로 두어 파이썬의 오류가 나게 한다. */
export function createPackageLoader(py: any) {
  const opened = new Set<string>();
  let tools: any;

  /** 실행할 파일에서 시작해 프로젝트 안에서 불러오는 파일까지 살핀다. */
  function importsOf(entry: string, files: Record<string, string>) {
    const mine = (name: string) => Object.keys(files).filter(path => path === name + '.py' || path.startsWith(name + '/'));
    const seen = new Set<string>(), names = new Set<string>(), own = new Set<string>(), queue = [entry];
    for (let path = queue.pop(); path !== undefined; path = queue.pop()) {
      if (seen.has(path) || !path.endsWith('.py') && path !== entry) continue;
      seen.add(path);
      const found = tools.names(files[path] ?? '');
      for (const name of found.toJs() as string[]) {
        const root = name.split('.')[0], local = mine(root);
        if (local.length) { own.add(root); queue.push(...local); } else names.add(name);
      }
      found.destroy();
    }
    return { names: [...names], own: [...own].filter(name => allNames.includes(name)) };
  }

  return {
    /** 새로 풀 패키지가 있으면 먼저 onLoad로 알린다. */
    async load(baseUrl: string, entry: string, files: Record<string, string>, onLoad: () => void) {
      if (typeof caches === 'undefined' || !Object.values(files).some(code => mentions.test(code))) return;
      tools ??= py.runPython(helper);
      const { names, own } = importsOf(entry, files);
      if (opened.size) { const hidden = py.toPy(own); tools.shadow(hidden); hidden.destroy(); }
      let told = false;
      for (const name of new Set(names.map(name => name.split('.')[0]))) {
        const id = fileOfImport(name);
        if (!id || opened.has(id)) continue;
        const parts = partsOf(id).filter(part => !opened.has(part)), bytes: Uint8Array[] = [];
        for (const part of parts) { const data = await readPart(baseUrl, part); if (data) bytes.push(data); else break; }
        if (bytes.length < parts.length) continue;
        if (!told) onLoad();
        told = true;
        py.FS.mkdirTree(packageFolder);
        parts.forEach((part, i) => {
          if (packageFiles[part].file.endsWith('.ttf')) py.FS.writeFile(packageFolder + '/NanumGothic.ttf', bytes[i]);
          else py.unpackArchive(bytes[i], 'wheel', { extractDir: packageFolder });
          opened.add(part);
        });
      }
      const ready = names.filter(name => opened.has(fileOfImport(name.split('.')[0]) ?? ''));
      if (ready.length) { const list = py.toPy(ready); tools.prepare(list); list.destroy(); }
    },
    /** 실행이 끝난 뒤 모은 그림을 꺼내고 표시 설정을 되돌린다. */
    finish(): { figures?: Figure[]; skippedFigures?: number } {
      if (!opened.size) return {};
      const result = tools.finish(), [figures, skipped] = result.toJs() as [string[], number];
      result.destroy();
      return { ...(figures.length ? { figures } : {}), ...(skipped ? { skippedFigures: skipped } : {}) };
    },
  };
}
