/**
 * Pyodide 내부에서 실제 sys.settrace를 사용하여 Python 3 실행 과정을 단계별로 기록하는 드라이버 스크립트.
 * - 지역 변수, 전역 변수, 호출 스택, 재귀 깊이, 반환값, 리스트/배열, 딕셔너리, 커스텀 객체(예: Node) 및 힙 참조를 기록합니다.
 * - stdout 스냅샷을 단계별로 포함합니다.
 */
export function buildPythonTraceScript(): string {
  return `
import sys
import io
import json
import types
import traceback
import math
import opcode
import itertools
from collections import deque, OrderedDict

# 두 실행 경로에서 같은 UTF-8 접두사를 수집한다. 잘려도 사용자 코드에는 전체 쓰기 길이를 돌려준다.
class _CSOutput(io.StringIO):
    def __init__(self, limit):
        super().__init__()
        self.remaining = limit
        self.truncated = False
        self.js_length = 0

    def write(self, s):
        if not isinstance(s, str):
            return super().write(s)
        if self.truncated:
            return len(s)
        data = s[:self.remaining].encode("utf-8", "replace")
        self.truncated = len(s) > self.remaining or len(data) > self.remaining
        text = data[:self.remaining].decode("utf-8", "ignore")
        super().write(text)
        self.js_length += len(text) if text.isascii() else len(text.encode("utf-16-le")) // 2
        self.remaining -= len(data)
        return len(s)


# 입력이 모자랄 때마다 화면에 물어보는 표준 입력. ask가 빈 문자열을 돌려주면 입력이 끝난 것이다.
class _CSInput(io.TextIOBase):
    def __init__(self, ask):
        super().__init__()
        self.ask = ask
        self.text = ""
        self.ended = False

    def readable(self):
        return True

    def _more(self):
        if self.ended:
            return False
        text = self.ask()
        self.ended = not text
        self.text += text
        return not self.ended

    def _take(self, size):
        text, self.text = self.text[:size], self.text[size:]
        return text

    def readline(self, size=-1):
        size = -1 if size is None else size
        while "\\n" not in self.text and (size < 0 or len(self.text) < size) and self._more():
            pass
        end = self.text.find("\\n") + 1 or len(self.text)
        return self._take(end if size < 0 else min(end, size))

    def read(self, size=-1):
        size = -1 if size is None else size
        while (size < 0 or len(self.text) < size) and self._more():
            pass
        return self._take(len(self.text) if size < 0 else size)


def __cs_run_with_trace(code_str, filename, stdin_str, max_steps=400, max_output_bytes=524288, compact=False, breakpoints=None, conditions=None, ask=None):
    steps = []
    truncated = False
    error_message = None

    stdout_buf = _CSOutput(max_output_bytes)
    stderr_buf = _CSOutput(max_output_bytes)
    old_stdin, old_stdout, old_stderr = sys.stdin, sys.stdout, sys.stderr
    sys.stdin = _CSInput(lambda: ask(stdout_buf.getvalue(), stderr_buf.getvalue())) if ask else io.StringIO(stdin_str)
    sys.stdout = stdout_buf
    sys.stderr = stderr_buf

    heap_map = {}
    pending_links = deque()
    queued_links = set()
    queued_children = set()

    package_folder = "/home/pyodide/packages/"

    def package_of(val):
        # 받은 패키지가 만든 값이면 그 패키지의 이름이다. 사용자가 이어받은 클래스는 사용자의 것으로 본다.
        root = str(type(val).__module__).partition(".")[0]
        path = getattr(sys.modules.get(root), "__file__", None)
        return root if isinstance(path, str) and path.startswith(package_folder) else None

    def package_text(val, root):
        # 속속들이 열지 않고 크기나 식만 보여 준다.
        name = type(val).__name__
        try:
            if root == "sympy":
                return str(val)
            if root == "networkx" and hasattr(val, "number_of_edges"):
                return f"{name}(정점 {val.number_of_nodes()}, 간선 {val.number_of_edges()})"
            if root == "pandas" and name in ("DataFrame", "Series"):
                return f"{name}({len(val)}행 {val.shape[1]}열)" if name == "DataFrame" else f"{name}({len(val)}개)"
            if isinstance(getattr(val, "shape", None), tuple):
                return f"{name}{val.shape}"
        except Exception:
            pass
        return f"<{name}>"

    def safe_repr(val, max_len=60, depth=0):
        # 컨테이너의 repr도 내부 객체의 사용자 코드를 실행할 수 있다.
        t = type(val)
        def preview(item):
            return safe_repr(item, max_len, depth + 1)
        try:
            if t in (str, bytes, int, float, bool, complex, range, type(None)):
                r = repr(val)
            elif depth >= 3:
                r = "..."
            elif t in (list, tuple, set, dict, deque):
                if t is dict:
                    parts = [preview(k) + ": " + preview(v) for k, v in itertools.islice(val.items(), 25)]
                else:
                    parts = [preview(x) for x in itertools.islice(val, 40)]
                if len(parts) < len(val):
                    parts.append("...")
                left, right = {list: ("[", "]"), tuple: ("(", ",)" if len(val) == 1 else ")"),
                               deque: ("deque([", "])")}.get(t, ("{", "}"))
                r = "set()" if t is set and not val else left + ", ".join(parts) + right
            else:
                root = package_of(val)
                plain = val.item() if root == "numpy" and getattr(val, "ndim", None) == 0 else None
                if type(plain) in (bool, int, float, complex, str):
                    return safe_repr(plain, max_len, depth)
                r = package_text(val, root) if root else f"<{t.__name__}>"
        except Exception:
            r = f"<{type(val).__name__}>"
        if len(r) > max_len:
            return r[:max_len - 3] + "..."
        return r

    def is_user_var(name, val):
        if name.startswith("__") and name.endswith("__"):
            return False
        if name.startswith("__cs_"):
            return False
        if isinstance(val, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)):
            return False
        return True

    def serialize_val(val, depth=0, seen=None):
        if seen is None:
            seen = set()
        if val is None:
            return {"kind": "null", "type": "NoneType", "display": "None", "raw": None}
        if isinstance(val, bool):
            return {"kind": "primitive", "type": "bool", "display": str(val), "raw": val}
        root = package_of(val)
        if root == "numpy" and getattr(val, "ndim", None) == 0 and type(val.item()) in (bool, int, float, str):
            plain = serialize_val(val.item())
            return {**plain, "type": type(val).__name__, "display": plain["display"] if isinstance(val, str) else str(val)}
        if type(val) in (int, float):
            # JSON에서 표현할 수 없거나 JS 정밀도를 벗어나면 표시 문자열을 보존한다.
            numeric = (math.isfinite(val) if isinstance(val, float) else abs(val) < 2**53)
            display = str(val) if numeric else safe_repr(val, 120)
            return {"kind": "primitive", "type": type(val).__name__, "display": display, "raw": val if numeric else display}
        if isinstance(val, str):
            disp = safe_repr(val, 48)
            return {"kind": "string", "type": "str", "display": disp, "raw": val[:120]}

        obj_id = f"py_{hex(id(val))}"

        # 값이 바뀌어도 같은 객체이므로 앞부분의 값을 그때마다 옮겨 담는다.
        if root == "numpy" and getattr(val, "ndim", None) in (1, 2) and hasattr(val, "tolist"):
            def cells(row, path):
                shown = [cells(row[i], f"{path}_{i}") if row.ndim > 1 else serialize_val(row[i], depth + 1, seen) for i in range(min(40, len(row)))]
                if len(row) > 40:
                    shown.append({"kind": "primitive", "type": "ellipsis", "display": f"...(+{len(row)-40})"})
                return {"kind": "array", "type": "ndarray", "display": safe_repr(row[:40].tolist(), 56), "items": shown, "address": path, "targetAddress": path}
            return cells(val, obj_id)
        if root == "sortedcontainers" and hasattr(val, "islice") and not isinstance(val, dict):
            items = list(val.islice(0, 40))
            shown = [serialize_val(x, depth + 1, seen | {id(val)}) for x in items]
            if len(val) > 40:
                shown.append({"kind": "primitive", "type": "ellipsis", "display": f"...(+{len(val)-40})"})
            return {"kind": "array", "type": type(val).__name__, "display": safe_repr(items, 56), "items": shown, "address": obj_id, "targetAddress": obj_id}

        if depth > 2 or id(val) in seen:
            return {
                "kind": "pointer",
                "type": type(val).__name__,
                "display": f"ref({type(val).__name__})",
                "targetAddress": obj_id,
            }

        seen = seen | {id(val)}

        if isinstance(val, (list, tuple)) or type(val) is deque:
            # deque는 슬라이스가 없어 원본을 꺼내지 않고 앞부분만 읽는다.
            sample = itertools.islice(val, 40) if type(val) is deque else val[:40]
            items = [serialize_val(x, depth + 1, seen) for x in sample]
            if type(val) not in (list, deque) and len(val) > 40:
                items.append({"kind": "primitive", "type": "ellipsis", "display": f"...(+{len(val)-40})"})
            heap_map[obj_id] = {
                "address": obj_id,
                "label": f"{type(val).__name__}[{len(val)}]",
                "kind": "array",
                "typeName": type(val).__name__,
                "items": items,
            }
            return {
                "kind": "array",
                "type": type(val).__name__,
                "display": safe_repr(val, 56),
                **({"listLength": len(val)} if type(val) in (list, deque) else {}),
                **({"maxLength": val.maxlen} if type(val) is deque and val.maxlen is not None else {}),
                "items": items,
                "address": obj_id,
                "targetAddress": obj_id,
            }

        if isinstance(val, set):
            arr = list(val)[:30]
            items = [serialize_val(x, depth + 1, seen) for x in arr]
            heap_map[obj_id] = {
                "address": obj_id,
                "label": f"set({len(val)})",
                "kind": "array",
                "typeName": "set",
                "items": items,
            }
            return {
                "kind": "array",
                "type": "set",
                "display": safe_repr(val, 56),
                "items": items,
                "address": obj_id,
                "targetAddress": obj_id,
            }

        if isinstance(val, dict):
            # 그래프용 fields를 유지하고 키의 원래 순서와 비교용 식별자를 별도로 보관한다.
            fields = {}
            keys = []
            size = dict.__len__(val)
            ordered = type(val) is OrderedDict or root == "sortedcontainers"
            pairs = type(val).items(val) if ordered else dict.items(val)
            for k, v in itertools.islice(pairs, 25):
                label = safe_repr(k, 120)
                # 문자열 '1'과 숫자 1, 같은 표시의 서로 다른 객체를 한 칸에 쓰지 않는다.
                field = k if type(k) is str and len(k) <= 120 else label
                while field in fields:
                    field += "#"
                simple = type(k) in (str, int, bool, float, type(None)) and len(label) < 120
                if simple and not (type(k) is float and math.isnan(k)):
                    key_id = type(k).__name__ + ":" + label
                else:
                    key_id = "key_" + hex(id(k))
                keys.append({"id": key_id, "label": label, "field": field})
                fields[field] = serialize_val(v, depth + 1, seen)
            heap_map[obj_id] = {
                "address": obj_id,
                "label": f"dict({size})",
                "kind": "object",
                "typeName": "dict",
                "fields": fields,
                "dictKeys": keys,
                "dictSize": size,
            }
            return {
                "kind": "object",
                "type": "dict",
                "display": safe_repr(dict(itertools.islice(val.items(), 25)) if root == "sortedcontainers" else val, 56),
                "fields": fields,
                "dictKeys": keys,
                "dictSize": size,
                "address": obj_id,
                "targetAddress": obj_id,
            }

        if root:
            text = package_text(val, root)
            return {"kind": "primitive", "type": type(val).__name__, "display": text if len(text) <= 60 else text[:57] + "..."}

        # 사용자 정의 클래스 인스턴스 (Node 등 연결 리스트 / 트리 자동 감지)
        try:
            attributes = object.__getattribute__(val, "__dict__")
        except Exception:
            attributes = None
        if type(attributes) is dict:
            cls_name = type(val).__name__
            fields = {}
            next_addr = None
            prev_addr = None
            left_addr = None
            right_addr = None
            val_disp = None
            for k, v in itertools.islice(attributes.items(), 16):
                if type(k) is not str or k.startswith("__"):
                    continue
                sv = serialize_val(v, depth + 1, seen)
                fields[k] = sv
                if k in ("val", "value", "data", "key"):
                    val_disp = sv["display"]
                if k == "next" and v is not None:
                    next_addr = f"py_{hex(id(v))}"
                    # 일반 객체의 깊이 제한을 풀지 않고 next 경로만 따로 보완한다.
                    if next_addr not in queued_links and len(queued_links) < 24:
                        queued_links.add(next_addr)
                        pending_links.append((next_addr, v))
                elif k == "prev" and v is not None:
                    prev_addr = f"py_{hex(id(v))}"
                elif k == "left" and v is not None:
                    left_addr = f"py_{hex(id(v))}"
                elif k == "right" and v is not None:
                    right_addr = f"py_{hex(id(v))}"
                # 일반 객체의 재귀 깊이는 유지하고 양쪽 자식만 보완한다.
                if k in ("left", "right") and v is not None:
                    child = f"py_{hex(id(v))}"
                    if child not in queued_children and len(queued_children) < 24:
                        queued_children.add(child)
                        pending_links.append((child, v))

            heap_map[obj_id] = {
                "address": obj_id,
                "label": f"{cls_name}",
                "kind": "struct",
                "typeName": cls_name,
                "fields": fields,
                **({"linkKind": "double" if "prev" in fields else "single"} if "next" in fields else {}),
                "nextAddress": next_addr,
                "prevAddress": prev_addr,
                "treeNode": any(k in fields and fields[k]["kind"] in ("pointer", "null") for k in ("left", "right"))
                    and (val_disp is not None or ("left" in fields and "right" in fields)),
                "leftAddress": left_addr,
                "rightAddress": right_addr,
                "valueDisplay": val_disp or cls_name,
            }
            return {
                "kind": "pointer",
                "type": cls_name,
                "display": f"{cls_name}({val_disp})" if val_disp is not None else f"{cls_name}@heap",
                "targetAddress": obj_id,
                "address": obj_id,
            }

        return {
            "kind": "primitive",
            "type": type(val).__name__,
            "display": safe_repr(val, 50),
        }

    # 종료한 프레임의 메모리 주소가 형제 호출에서 재사용될 수 있다.
    frame_ids = {}
    # 중단점 실행에서는 한 번에 여러 호출을 처음 만나므로 단계 번호 대신 일련번호를 쓴다.
    stops = frozenset(breakpoints) if breakpoints else None
    frame_serial = itertools.count()

    def collect_stack(frame, event, arg, limit=None):
        frames_list = []
        chain = []
        cur = frame
        while cur is not None:
            if cur.f_code.co_filename == filename:
                chain.append(cur)
            cur = cur.f_back
        # 깊은 재귀에서 멈출 때마다 모든 호출을 옮기지 않고 최근 호출과 맨 바깥만 남긴다.
        if limit is not None and len(chain) > limit + 1:
            chain = chain[:limit] + chain[-1:]
        for cur in chain:
            fn_name = cur.f_code.co_name
            if fn_name == "<module>":
                fn_name = "<전역>"
            locals_list = []
            for k, v in cur.f_locals.items():
                if is_user_var(k, v):
                    locals_list.append({
                        "name": k,
                        "value": serialize_val(v, 0)
                    })
            code = cur.f_code
            f_obj = {
                "id": frame_ids.setdefault(id(cur), f"f_{len(steps)}_{fn_name}" if stops is None
                    else f"b_{next(frame_serial)}_{fn_name}"),
                "definitionLine": code.co_firstlineno,
                "functionName": fn_name,
                "line": cur.f_lineno,
                "locals": locals_list,
            }
            if cur is frame and event == "return":
                # sys.settrace의 return에는 예외 전파와 제너레이터 중단도 포함된다.
                instruction = opcode.opname[code.co_code[cur.f_lasti]] if cur.f_lasti >= 0 else ""
                if instruction == "YIELD_VALUE":
                    f_obj["exitKind"] = "yield"
                elif arg is None and instruction not in ("RETURN_VALUE", "RETURN_CONST"):
                    f_obj["exitKind"] = "exception"
                else:
                    f_obj["returnValue"] = serialize_val(arg, 0)
                    f_obj["isReturning"] = True
            if cur is frame and event == "call":
                f_obj["isNew"] = True
                count = code.co_argcount + code.co_kwonlyargcount
                count += bool(code.co_flags & 4) + bool(code.co_flags & 8)
                f_obj["parameterNames"] = list(code.co_varnames[:count])
            frames_list.append(f_obj)
        frames_list.reverse()
        return frames_list

    def collect_globals(frame):
        g_list = []
        for k, v in frame.f_globals.items():
            if is_user_var(k, v):
                g_list.append({
                    "name": k,
                    "value": serialize_val(v, 0)
                })
        return g_list

    def trace_fn(frame, event, arg):
        nonlocal truncated
        if frame.f_code.co_filename != filename:
            # 받은 패키지 안은 줄마다 살피지 않는다. 패키지가 다시 부른 사용자 함수는 따로 기록된다.
            return None if frame.f_code.co_filename.startswith(package_folder) else trace_fn
        if frame.f_lineno <= 0:
            return trace_fn
        if event not in ("call", "line", "return", "exception"):
            return trace_fn
        if len(steps) >= max_steps:
            truncated = True
            return None

        heap_map.clear()
        queued_links.clear()
        queued_children.clear()
        frames_snap = collect_stack(frame, event, arg)
        globals_snap = collect_globals(frame)
        while pending_links:
            address, target = pending_links.popleft()
            if address not in heap_map:
                serialize_val(target, 2)

        fn_name = frame.f_code.co_name
        if fn_name == "<module>":
            fn_name = "<전역>"

        if event == "call":
            desc = f"{fn_name}() 함수 호출 (줄 {frame.f_lineno})"
        elif event == "return":
            frame_ids.pop(id(frame), None)
            exit_kind = frames_snap[-1].get("exitKind")
            if exit_kind:
                reason = "예외 전파" if exit_kind == "exception" else "실행 일시 중단"
                desc = f"{fn_name}() {reason} (줄 {frame.f_lineno})"
            else:
                ret_disp = safe_repr(arg, 36)
                desc = f"{fn_name}() 반환 → {ret_disp} (줄 {frame.f_lineno})"
        elif event == "exception":
            exc_type = arg[0].__name__ if arg and arg[0] else "Exception"
            desc = f"예외 발생: {exc_type} (줄 {frame.f_lineno})"
        else:
            desc = f"줄 {frame.f_lineno} 실행 ({fn_name})"

        steps.append({
            "index": len(steps),
            "line": frame.f_lineno,
            "event": event,
            "functionName": fn_name,
            "description": desc,
            "frames": frames_snap,
            "globals": globals_snap,
            "heap": list(heap_map.values()),
            # 워커로 넘기는 JSON에는 매 단계마다 누적 출력 전체를 복제하지 않는다.
            "stdout": stdout_buf.js_length if compact else stdout_buf.getvalue(),
        })
        return trace_fn

    class StopRun(BaseException):
        pass

    breakable = set()
    definitions = set()
    watched = {}

    def scan_code(code):
        lines = {line for _, _, line in code.co_lines() if line}
        breakable.update(lines)
        # 함수를 정의하는 줄에서는 정의할 때가 아니라 호출될 때 멈춘다. 클래스 본문은 제외한다.
        if code.co_flags & 1 and not code.co_name.startswith("<"):
            definitions.add(code.co_firstlineno)
        watched[code] = not lines.isdisjoint(stops)
        for const in code.co_consts:
            if isinstance(const, types.CodeType):
                scan_code(const)

    def watch_exit(frame, event, arg):
        # 끝난 호출의 주소를 새 호출이 다시 쓰면 같은 호출로 오해한다.
        if event == "return":
            frame_ids.pop(id(frame), None)
        return watch_exit

    def record_stop(frame):
        nonlocal truncated
        if len(steps) >= max_steps:
            truncated = True
            raise StopRun()
        depth = 0
        cur = frame
        while cur is not None:
            depth += cur.f_code.co_filename == filename
            # 지금 멈춘 호출은 이어서 줄마다 확인해야 한다.
            if cur is not frame and cur.f_code.co_filename == filename and cur.f_trace is None:
                cur.f_trace_lines = False
                cur.f_trace = watch_exit
            cur = cur.f_back
        heap_map.clear()
        queued_links.clear()
        queued_children.clear()
        frames_snap = collect_stack(frame, "line", None, 40)
        globals_snap = collect_globals(frame)
        while pending_links:
            address, target = pending_links.popleft()
            if address not in heap_map:
                serialize_val(target, 2)
        steps.append({
            "index": len(steps),
            "line": frame.f_lineno,
            "event": "line",
            "functionName": frames_snap[-1]["functionName"],
            "description": f"줄 {frame.f_lineno}에서 멈춤",
            "depth": depth,
            "frames": frames_snap,
            "globals": globals_snap,
            "heap": list(heap_map.values()),
            "stdout": stdout_buf.js_length if compact else stdout_buf.getvalue(),
        })

    def is_in(item, group):
        # 제너레이터처럼 읽으면 줄어드는 값에는 쓰지 않는다.
        if not isinstance(group, (list, tuple, set, frozenset, dict, str, range, deque)):
            raise TypeError()
        return item in group

    tests = {}
    checks = {}
    for line, (source, names) in (conditions or {}).items():
        tests[int(line)] = (compile(source, "<condition>", "eval"), names)
        checks[int(line)] = [0, 0, None]

    # 조건이 읽는 변수만 꺼내 계산한다. 계산하지 못하면 멈추지 않고 횟수와 까닭을 남긴다.
    def matches(frame, line):
        test = tests.get(line)
        if test is None:
            return True
        check = checks[line]
        check[0] += 1
        scope = {"__builtins__": {}, "__cs_len": len, "__cs_in": is_in}
        local = frame.f_locals
        for name in test[1]:
            if name in local:
                scope[name] = local[name]
            elif name in frame.f_globals:
                scope[name] = frame.f_globals[name]
        try:
            return bool(eval(test[0], scope))
        except Exception as exc:
            check[1] += 1
            # 앞쪽만 보고 결과가 정해지면 뒤쪽의 아직 없는 변수는 문제 삼지 않는다.
            kind = ("name:" + (exc.name or "") if isinstance(exc, NameError) else "index" if isinstance(exc, IndexError) else "key" if isinstance(exc, (KeyError, AttributeError))
                else "zero" if isinstance(exc, ZeroDivisionError) else "type" if isinstance(exc, TypeError) else "other")
            check[2] = check[2] or kind
            return False

    # 중단점이 없는 함수는 줄 단위로 추적하지 않아 긴 반복도 빠르게 지나간다.
    def break_fn(frame, event, arg):
        code = frame.f_code
        if code.co_filename != filename:
            return None
        line = frame.f_lineno
        if event == "call":
            if not watched.get(code, True):
                return None
            if line in stops and line in definitions and line == code.co_firstlineno and matches(frame, line):
                record_stop(frame)
        elif event == "return":
            frame_ids.pop(id(frame), None)
        elif event == "line" and line in stops and line not in definitions and matches(frame, line):
            record_stop(frame)
        return break_fn

    exit_code = 0
    exec_globals = {"__name__": "__main__", "__file__": filename}
    try:
        compiled = compile(code_str, filename, "exec")
        if stops is not None:
            scan_code(compiled)
            sys.settrace(break_fn)
        elif max_steps is not None:
            sys.settrace(trace_fn)
        exec(compiled, exec_globals, exec_globals)
    except StopRun:
        pass
    except SystemExit as exc:
        code = exc.code
        exit_code = 0 if code is None else int(code) if isinstance(code, int) else 1
        if code is not None and not isinstance(code, int):
            stderr_buf.write(str(code) + "\\n")
        if exit_code != 0:
            error_message = stderr_buf.getvalue() or f"종료 코드 {exit_code}"
    except BaseException:
        exit_code = 1
        error_message = traceback.format_exc()
        stderr_buf.write(error_message)
    finally:
        sys.settrace(None)
        sys.stdin, sys.stdout, sys.stderr = old_stdin, old_stdout, old_stderr

    return json.dumps({
        "ok": exit_code == 0,
        "exitCode": exit_code,
        "truncatedOutput": stdout_buf.truncated or stderr_buf.truncated,
        "stdoutTruncated": stdout_buf.truncated,
        "steps": steps,
        "truncated": truncated,
        "breakable": sorted(breakable),
        "checks": [[line, *check] for line, check in sorted(checks.items())],
        "maxSteps": max_steps,
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "errorMessage": error_message,
    }, ensure_ascii=True, allow_nan=False)
`;
}
