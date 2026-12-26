import { breakRuntime, conditionHeader, findCallSites, joinStops, scanStatements } from './breakpoints';
import type { HeapBlock, TraceFrame, TraceStep, TraceValue, TraceVariable } from '../types/trace';

/**
 * C17 실제 실행 추적용 소스 계측기(Instrumenter) 및 런타임 헤더(__cs_trace.h) 생성기.
 *
 * 지원 범위 (명확히 표시):
 * - 기본 변수: int, long, short, char, unsigned, float, double, bool, size_t
 * - 1차원 고정 배열: int arr[N], int arr[] = {...}, double a[N]
 * - 2차원 고정 배열: 초기화한 int, double, float, char 배열과 정적 저장 기간의 배열
 * - 포인터 변수 및 주소 참조: int *p, Node *head (실제 스택/힙 주소와 화살표 연결)
 * - 동적 메모리 할당: malloc, calloc, realloc, free (실제 힙 블록 크기/해제 여부 추적)
 * - 구조체 노드 (예: struct Node { int val/data; struct Node *next/prev/left/right; }) 연결 리스트/트리 시각화
 * - 조건문(if/else), 반복문(for/while), 함수 호출 및 재귀 호출 스택
 *
 * 제한 사항:
 * - 복잡한 전처리기 매크로, 함수 포인터, 인라인 어셈블리, 공용체(union), 가변 길이 다차원 배열은
 *   자동 시각화에서 제외되거나 단순 값으로 표시될 수 있습니다 (일반 컴파일/실행은 전체 C17 표준 지원).
 */

export interface CInstrumentationResult {
  instrumentedCode: string;
  traceHeader: string;
  warnings: string[];
  unsupportedNotes: string[];
  trackedVarCount: number;
  /** 중단점을 둘 수 있는 줄 */
  breakableLines: number[];
}

interface TrackedVar {
  name: string;
  baseType: string;
  isPointer: boolean;
  pointerDepth: number;
  pointerType?: string;
  isArray: boolean;
  matrixType?: string;
  skipMatrix?: boolean;
  isStruct: boolean;
  structName?: string;
  scopeDepth: number;
  isStatic?: boolean;
  initializedPointer?: boolean;
  initializedNode?: boolean;
}

interface StructDef {
  name: string;
  fields: Array<{ name: string; baseType: string; isPointer: boolean; unsigned: boolean; depth: number }>;
}

const SCALAR_TYPES = new Set([
  'int',
  'long',
  'short',
  'char',
  'float',
  'double',
  'bool',
  '_Bool',
  'size_t',
  'int32_t',
  'int64_t',
  'uint32_t',
  'uint64_t',
]);

/**
 * 주석과 문자열 리터럴을 안전하게 보존하면서 분석용 정규화 문자열을 생성합니다.
 */
function stripCommentsPreserveLines(code: string): string {
  let out = '';
  let i = 0;
  const n = code.length;
  while (i < n) {
    const ch = code[i];
    const next = code[i + 1];
    // 문자열/문자 리터럴
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ch;
      i++;
      while (i < n) {
        if (code[i] === '\\' && i + 1 < n) {
          // 줄 연결이 있는 문자열에서도 원본과 분석본의 줄 번호를 일치시킨다.
          out += code[i + 1] === '\n' ? ' \n' : '  ';
          i += 2;
          continue;
        }
        if (code[i] === quote) {
          out += quote;
          i++;
          break;
        }
        out += code[i] === '\n' ? '\n' : ' ';
        i++;
      }
      continue;
    }
    // 한 줄 주석
    if (ch === '/' && next === '/') {
      while (i < n && code[i] !== '\n') {
        out += ' ';
        i++;
      }
      continue;
    }
    // 블록 주석
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < n && !(code[i] === '*' && code[i + 1] === '/')) {
        out += code[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i + 1 < n) {
        out += '  ';
        i += 2;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

/**
 * 구조체 정의(struct Foo { ... } 또는 typedef struct Foo { ... } Bar;)를 추출합니다.
 */
function extractStructs(cleanCode: string): Map<string, StructDef> {
  const map = new Map<string, StructDef>();
  const regex = /(typedef\s+)?struct\s+(\w+)?\s*\{([^}]*)\}\s*(\w+)?\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(cleanCode)) !== null) {
    const structTag = m[2];
    const body = m[3];
    const typedefName = m[4];
    const fields: StructDef['fields'] = [];
    const stmts = body.split(';');
    for (const st of stmts) {
      const trimmed = st.trim().replace(/(\w)\*/, '$1 *');
      if (!trimmed) continue;
      const fm = trimmed.match(/^(?:const\s+)?(?:unsigned\s+|signed\s+)?(?:struct\s+)?(\w+)\s+(.+)$/);
      if (!fm) continue;
      for (const member of fm[2].split(',')) {
        const field = member.trim().match(/^(\*+)?\s*(\w+)$/);
        if (field) fields.push({ baseType: fm[1], isPointer: !!field[1], name: field[2], unsigned: /\bunsigned\b/.test(trimmed), depth: field[1]?.length ?? 0 });
      }
    }
    const defName = typedefName || structTag;
    if (defName) {
      const def: StructDef = { name: defName, fields };
      if (structTag) map.set(structTag, def);
      if (typedefName) map.set(typedefName, def);
    }
  }
  return map;
}

/**
 * 코드에서 자동 추적이 제한되는 고급 C 문법을 검사합니다.
 */
export function detectUnsupportedCFeatures(cleanCode: string): string[] {
  const notes: string[] = [];
  if (/\b__asm__\b|\basm\s*\(/.test(cleanCode)) {
    notes.push('인라인 어셈블리는 실행 추적에서 제외됩니다.');
  }
  if (/\bunion\s+\w*\s*\{/.test(cleanCode)) {
    notes.push('union(공용체) 필드는 추적 시각화에서 부분적으로만 표시됩니다.');
  }
  if (/\(\s*\*\s*\w+\s*\)\s*\(/.test(cleanCode)) {
    notes.push('함수 포인터는 주소 값으로만 표시되며 간접 호출 대상은 시각화되지 않습니다.');
  }
  if (/#\s*define\s+\w+\s*\([^)]*\)/.test(cleanCode)) {
    notes.push('함수형 매크로는 전처리 후 실행되므로 매크로 내부 단계는 별도 줄로 표시되지 않을 수 있습니다.');
  }
  return notes;
}

/**
 * C 추적 런타임 헤더(__cs_trace.h) 생성
 */
export function generateCTraceHeader(maxSteps = 400, stopping = false): string {
  const header = `
#ifndef __CS_TRACE_H__
#define __CS_TRACE_H__

#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <stdbool.h>
#include <stdarg.h>

#define __CS_MAX_STEPS ${maxSteps}
#define __CS_MAX_HEAP 128

typedef struct {
    uintptr_t addr;
    size_t size;
    int freed, uncertain, int_view;
    int id;
    int has_node_meta;
    int link_kind;
    char node_val[48];
    uintptr_t next_addr;
    uintptr_t prev_addr;
    uintptr_t left_addr;
    uintptr_t right_addr;
    char type_name[32];
} __cs_heap_entry;

static FILE *__cs_fp = NULL;
static int __cs_step_count = 0;
static int __cs_truncated = 0;
static int __cs_heap_count = 0;
static int __cs_frame_depth = 0;
static __cs_heap_entry __cs_heap[__CS_MAX_HEAP];

static void __cs_open_trace(void) {
    if (!__cs_fp) {
        __cs_fp = fopen("__cs_trace.jsonl", "w");
    }
}

static void __cs_json_escape(FILE *fp, const char *s, size_t limit) {
    fputc('"', fp);
    if (s) {
        for (size_t i = 0; i < limit && i < 120 && s[i]; i++) {
            unsigned char c = (unsigned char)s[i];
            if (c == '"' || c == '\\\\') { fputc('\\\\', fp); fputc(c, fp); }
            else if (c == '\\n') { fputs("\\\\n", fp); }
            else if (c == '\\r') { fputs("\\\\r", fp); }
            else if (c == '\\t') { fputs("\\\\t", fp); }
            else if (c >= 32) { fputc(c, fp); }
        }
    }
    fputc('"', fp);
}

// 같은 주소를 재사용해도 성공한 할당마다 새 번호를 부여한다.
// 기존 한 단계 안의 여러 동작은 순서대로 다음 스냅샷에 실어 보낸다.
typedef struct {
    const char *op;
    int line, id, previous;
    uintptr_t addr;
    size_t size;
} __cs_mem_event;

static __cs_mem_event __cs_events[32];
static int __cs_events_n, __cs_seq, __cs_memory_limit;

static void __cs_record(const char *op, int line, __cs_heap_entry *e, int previous) {
    if (__cs_events_n >= 32) { __cs_memory_limit = 1; return; }
    __cs_events[__cs_events_n++] = (__cs_mem_event){op, line, e->id, previous, e->addr, e->size};
}

static __cs_heap_entry *__cs_find_alloc(uintptr_t addr) {
    if (!addr) return NULL;
    for (int i = __cs_heap_count - 1; i >= 0; --i) {
        __cs_heap_entry *e = &__cs_heap[i];
        if (e->addr == addr && !e->freed && !e->uncertain) return e;
    }
    return NULL;
}

static void __cs_alloc(void *p, size_t sz, int line, const char *op, __cs_heap_entry *old) {
    if (!p) return;
    int previous = old ? old->id : 0;
    if (!old && __cs_heap_count >= __CS_MAX_HEAP) { __cs_memory_limit = 1; return; }
    __cs_heap_entry *e = old ? old : &__cs_heap[__cs_heap_count++];
    memset(e, 0, sizeof(*e));
    e->addr = (uintptr_t)p;
    e->size = sz;
    e->id = ++__cs_seq;
    snprintf(e->type_name, sizeof(e->type_name), "%s[%zuB]", op, sz);
    __cs_record(op, line, e, previous);
}

static void *__cs_malloc_impl(size_t sz, int line) {
    void *p = malloc(sz);
    __cs_alloc(p, sz, line, "malloc", NULL);
    return p;
}

static void *__cs_calloc_impl(size_t n, size_t sz, int line) {
    void *p = calloc(n, sz);
    __cs_alloc(p, n * sz, line, "calloc", NULL);
    return p;
}

static void *__cs_realloc_impl(void *oldp, size_t sz, int line) {
    __cs_heap_entry *old = __cs_find_alloc((uintptr_t)oldp);
    void *p = realloc(oldp, sz);
    if (p) __cs_alloc(p, sz, line, "realloc", old);
    else if (old && sz == 0) {
        // C17에서 크기 0과 NULL 결과만으로 이전 공간의 수명을 단정할 수 없다.
        old->uncertain = 1;
        old->has_node_meta = 0;
        __cs_record("unknown", line, old, 0);
    } else if (old) __cs_record("retained", line, old, 0);
    return p;
}

static void __cs_free_impl(void *p, int line) {
    __cs_heap_entry *e = __cs_find_alloc((uintptr_t)p);
    if (e) {
        e->freed = 1;
        __cs_record("free", line, e, 0);
    }
    free(p);
}

// 필드 접근 전에 할당 시작 주소, 크기, 생존 여부를 모두 확인한다.
static int __cs_live_node(const void *ptr, size_t size) {
    if (!ptr) return 0;
    for (int i = __cs_heap_count - 1; i >= 0; --i) {
        __cs_heap_entry *e = &__cs_heap[i];
        if (e->addr == (uintptr_t)ptr) return !e->freed && !e->uncertain && e->size >= size;
    }
    return 0;
}

// 호출 직후 결과를 노드별 저장소 또는 로그로 복사한다.
static const char *__cs_node_text(const char *fmt, ...) {
    static char text[48];
    va_list args;
    va_start(args, fmt);
    vsnprintf(text, sizeof(text), fmt, args);
    va_end(args);
    return text;
}

static void __cs_update_node_meta(uintptr_t addr, const char *type_name, const char *val, int link_kind, uintptr_t next_a, uintptr_t prev_a, uintptr_t left_a, uintptr_t right_a) {
    if (!addr) return;
    for (int i = 0; i < __cs_heap_count; i++) {
        if (__cs_heap[i].addr == addr && !__cs_heap[i].freed && !__cs_heap[i].uncertain) {
            __cs_heap[i].has_node_meta = 1;
            __cs_heap[i].link_kind = link_kind;
            snprintf(__cs_heap[i].node_val, sizeof(__cs_heap[i].node_val), "%s", val);
            __cs_heap[i].next_addr = next_a;
            __cs_heap[i].prev_addr = prev_a;
            __cs_heap[i].left_addr = left_a;
            __cs_heap[i].right_addr = right_a;
            if (type_name) {
                snprintf(__cs_heap[i].type_name, sizeof(__cs_heap[i].type_name), "%s", type_name);
            }
            return;
        }
    }
}

static void __cs_emit_heap(void) {
    if (!__cs_fp) return;
    fputs(",\\"heap\\":[", __cs_fp);
    for (int i = 0; i < __cs_heap_count; i++) {
        if (i > 0) fputc(',', __cs_fp);
        __cs_heap_entry *e = &__cs_heap[i];
        fprintf(__cs_fp, "{\\"address\\":\\"0x%lx\\",\\"sizeBytes\\":%zu,\\"freed\\":%s,\\"typeName\\":",
            (unsigned long)e->addr, e->size, e->freed ? "true" : "false");
        __cs_json_escape(__cs_fp, e->type_name, sizeof(e->type_name));
        fprintf(__cs_fp, ",\\"allocationId\\":%d", e->id);
        if (e->uncertain) fputs(",\\"uncertain\\":true", __cs_fp);
        if (e->has_node_meta) {
            fprintf(__cs_fp, ",\\"kind\\":\\"struct\\",\\"valueDisplay\\":\\"%s\\"", e->node_val);
            fprintf(__cs_fp, ",\\"linkKind\\":%d", e->link_kind);
            if (e->next_addr) fprintf(__cs_fp, ",\\"nextAddress\\":\\"0x%lx\\"", (unsigned long)e->next_addr);
            if (e->prev_addr) fprintf(__cs_fp, ",\\"prevAddress\\":\\"0x%lx\\"", (unsigned long)e->prev_addr);
            if (e->left_addr) fprintf(__cs_fp, ",\\"leftAddress\\":\\"0x%lx\\"", (unsigned long)e->left_addr);
            if (e->right_addr) fprintf(__cs_fp, ",\\"rightAddress\\":\\"0x%lx\\"", (unsigned long)e->right_addr);
        } else if (!e->freed && !e->uncertain && e->int_view && e->size >= sizeof(int) && e->size <= sizeof(int) * 32 && (e->size % sizeof(int) == 0)) {
            size_t cnt = e->size / sizeof(int);
            const unsigned char *bytes = (const unsigned char *)e->addr;
            fputs(",\\"kind\\":\\"array\\",\\"intItems\\":[", __cs_fp);
            for (size_t k = 0; k < cnt; k++) {
                if (k > 0) fputc(',', __cs_fp);
                int sample;
                memcpy(&sample, bytes + k * sizeof(int), sizeof(sample));
                fprintf(__cs_fp, "%d", sample);
            }
            fputc(']', __cs_fp);
        } else {
            fputs(",\\"kind\\":\\"buffer\\"", __cs_fp);
        }
        fputc('}', __cs_fp);
    }
    fputc(']', __cs_fp);
    if (__cs_memory_limit) fputs(",\\"memoryLimited\\":true", __cs_fp);
    if (!__cs_events_n) return;
    fputs(",\\"memoryEvents\\":[", __cs_fp);
    for (int i = 0; i < __cs_events_n; i++) {
        __cs_mem_event *m = &__cs_events[i];
        if (i) fputc(',', __cs_fp);
        fprintf(__cs_fp, "{\\"op\\":\\"%s\\",\\"line\\":%d,\\"id\\":%d,\\"previous\\":%d,\\"address\\":\\"0x%lx\\",\\"size\\":%zu}",
            m->op, m->line, m->id, m->previous, (unsigned long)m->addr, m->size);
    }
    __cs_events_n = 0;
    fputc(']', __cs_fp);
}

#ifdef __CS_CAPTURE_STDOUT
__attribute__((import_module("code_studio"), import_name("stdout_length")))
extern int __cs_stdout_length(void);
#endif

static int __cs_begin_step(const char *ev, const char *fn, int line) {
    __cs_open_trace();
    if (!__cs_fp) return 0;
    if (__cs_step_count >= __CS_MAX_STEPS) {
        __cs_truncated = 1;
        return 0;
    }
    __cs_step_count++;
    fprintf(__cs_fp, "{\\"event\\":\\"%s\\",\\"fn\\":", ev);
    __cs_json_escape(__cs_fp, fn, 120);
#ifdef __CS_CAPTURE_STDOUT
    fflush(stdout);
    fprintf(__cs_fp, ",\\"stdoutLength\\":%d", __cs_stdout_length());
#endif
    fprintf(__cs_fp, ",\\"line\\":%d,\\"depth\\":%d,\\"vars\\":[", line, __cs_frame_depth);
    return 1;
}

typedef struct {
    const char *fn;
    int line;
    const char *type;
    char result[32];
} __cs_scope;

static void __cs_end_step(const char *globals, const char *declared, const __cs_scope *scope) {
    if (!__cs_fp) return;
    fputc(']', __cs_fp);
    if (globals) fprintf(__cs_fp, ",\\"globals\\":\\"%s\\"", globals);
    if (declared) fprintf(__cs_fp, ",\\"declared\\":\\"%s\\"", declared);
    if (scope && scope->type)
        fprintf(__cs_fp, ",\\"resultType\\":\\"%s\\",\\"result\\":\\"%s\\"", scope->type, scope->result);
    __cs_emit_heap();
    fputs("}\\n", __cs_fp);
    fflush(__cs_fp);
}

static void __cs_var_int(int *first, const char *name, const char *type, long long v, const void *addr) {
    if (!__cs_fp) return;
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"primitive\\",\\"type\\":\\"%s\\",\\"display\\":\\"%lld\\",\\"address\\":\\"0x%lx\\"}",
        name, type, v, (unsigned long)(uintptr_t)addr);
}

static void __cs_var_double(int *first, const char *name, const char *type, double v, const void *addr) {
    if (!__cs_fp) return;
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"primitive\\",\\"type\\":\\"%s\\",\\"display\\":\\"%.17g\\",\\"address\\":\\"0x%lx\\"}",
        name, type, v, (unsigned long)(uintptr_t)addr);
}

static void __cs_var_char(int *first, const char *name, char v, const void *addr) {
    if (!__cs_fp) return;
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    if (v >= 32 && v < 127 && v != '"' && v != '\\\\') {
        fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"primitive\\",\\"type\\":\\"char\\",\\"display\\":\\"'%c' (%d)\\",\\"address\\":\\"0x%lx\\"}",
            name, v, (int)v, (unsigned long)(uintptr_t)addr);
    } else {
        fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"primitive\\",\\"type\\":\\"char\\",\\"display\\":\\"%d\\",\\"address\\":\\"0x%lx\\"}",
            name, (int)v, (unsigned long)(uintptr_t)addr);
    }
}

// 선언과 함께 초기화한 구조체의 필드를 직접 기록한다. 임의의 포인터를 역참조하지 않는다.
static void __cs_var_node(int *first, const char *name, const char *type, const void *addr,
                          const char *val, int links, uintptr_t next_a, uintptr_t prev_a, uintptr_t left_a, uintptr_t right_a) {
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"struct\\",\\"type\\":\\"%s\\",\\"address\\":\\"0x%lx\\",\\"valueDisplay\\":\\"%s\\",\\"linkKind\\":%d",
        name, type, (unsigned long)(uintptr_t)addr, val, links);
    if (next_a) fprintf(__cs_fp, ",\\"nextAddress\\":\\"0x%lx\\"", (unsigned long)next_a);
    if (left_a) fprintf(__cs_fp, ",\\"leftAddress\\":\\"0x%lx\\"", (unsigned long)left_a);
    if (right_a) fprintf(__cs_fp, ",\\"rightAddress\\":\\"0x%lx\\"", (unsigned long)right_a);
    if (prev_a) fprintf(__cs_fp, ",\\"prevAddress\\":\\"0x%lx\\"", (unsigned long)prev_a);
    fputc('}', __cs_fp);
}

static void __cs_var_ptr(int *first, const char *name, const char *type, const void *addr) {
    // WASM 포인터 변수의 바이트만 복사한다. free 후 남아 있는 주소로 대상 값을 읽지 않는다.
    uintptr_t bits;
    memcpy(&bits, addr, sizeof(bits));
    if (strcmp(type, "int*") == 0) {
        __cs_heap_entry *e = __cs_find_alloc(bits);
        if (e) e->int_view = 1;
    }
    if (!__cs_fp) return;
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    if (bits == 0) {
        fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"pointer\\",\\"type\\":\\"%s\\",\\"display\\":\\"NULL\\",\\"targetAddress\\":null,\\"address\\":\\"0x%lx\\"}",
            name, type, (unsigned long)(uintptr_t)addr);
    } else {
        fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"pointer\\",\\"type\\":\\"%s\\",\\"display\\":\\"0x%lx\\",\\"targetAddress\\":\\"0x%lx\\",\\"address\\":\\"0x%lx\\"}",
            name, type, (unsigned long)bits, (unsigned long)bits, (unsigned long)(uintptr_t)addr);
    }
}

static void __cs_var_int_array(int *first, const char *name, const int *arr, size_t len) {
    if (!__cs_fp) return;
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    size_t cap = len > 32 ? 32 : len;
    fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"array\\",\\"type\\":\\"int[%zu]\\",\\"address\\":\\"0x%lx\\",\\"elementBytes\\":%zu,\\"items\\":[",
        name, len, (unsigned long)(uintptr_t)arr, sizeof(arr[0]));
    for (size_t i = 0; i < cap; i++) {
        if (i > 0) fputc(',', __cs_fp);
        fprintf(__cs_fp, "%d", arr[i]);
    }
    fputs("]}", __cs_fp);
}

static void __cs_var_double_array(int *first, const char *name, const double *arr, size_t len) {
    if (!__cs_fp) return;
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    size_t cap = len > 32 ? 32 : len;
    fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"array\\",\\"type\\":\\"double[%zu]\\",\\"address\\":\\"0x%lx\\",\\"elementBytes\\":%zu,\\"items\\":[",
        name, len, (unsigned long)(uintptr_t)arr, sizeof(arr[0]));
    for (size_t i = 0; i < cap; i++) {
        if (i > 0) fputc(',', __cs_fp);
        if (__builtin_isfinite(arr[i])) fprintf(__cs_fp, "%.17g", arr[i]);
        else fprintf(__cs_fp, "\\"%g\\"", arr[i]);
    }
    fputs("]}", __cs_fp);
}

static void __cs_matrix_start(int *first, const char *name, const char *type, const void *addr,
                              size_t rows, size_t cols, size_t bytes) {
    if (!*first) fputc(',', __cs_fp);
    *first = 0;
    fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"matrix\\",\\"type\\":\\"%s\\",\\"address\\":\\"0x%lx\\","
        "\\"rows\\":%zu,\\"columns\\":%zu,\\"elementBytes\\":%zu,\\"items\\":[",
        name, type, (unsigned long)(uintptr_t)addr, rows, cols, bytes);
}

static void __cs_matrix_real(double value) {
    if (__builtin_isfinite(value)) fprintf(__cs_fp, "%.17g", value);
    else fprintf(__cs_fp, "\\"%g\\"", value);
}

static void __cs_var_str(int *first, const char *name, const char *s, size_t len, const void *addr) {
    if (!__cs_fp) return;
    if (!(*first)) fputc(',', __cs_fp);
    *first = 0;
    fprintf(__cs_fp, "{\\"name\\":\\"%s\\",\\"kind\\":\\"string\\",\\"type\\":\\"char[]\\",\\"address\\":\\"0x%lx\\",\\"display\\":",
        name, (unsigned long)(uintptr_t)addr);
    __cs_json_escape(__cs_fp, s, len);
    fputc('}', __cs_fp);
}

// 반환식 안의 하위 호출이 모두 끝난 뒤 이 호출의 결과만 내보낸다.
static void __cs_on_exit(__cs_scope *scope) {
    if (__cs_begin_step("return", scope->fn, scope->line)) {
        __cs_end_step(NULL, NULL, scope);
    }
    if (__cs_frame_depth > 0) __cs_frame_depth--;
}
#define __CS_ENTER(fn, line) __cs_scope __cs_guard __attribute__((cleanup(__cs_on_exit))) = {fn, line, NULL, {0}}; __cs_frame_depth++

static void __cs_finalize_trace(void) __attribute__((destructor));
static void __cs_finalize_trace(void) {
    if (__cs_fp) {
        if (__cs_truncated) {
            fputs("{\\"event\\":\\"truncated\\"}\\n", __cs_fp);
        }
        fclose(__cs_fp);
        __cs_fp = NULL;
    }
}

#define malloc(sz) __cs_malloc_impl((sz), __LINE__)
#define calloc(n, sz) __cs_calloc_impl((n), (sz), __LINE__)
#define realloc(p, sz) __cs_realloc_impl((p), (sz), __LINE__)
#define free(p) __cs_free_impl((p), __LINE__)

#endif
`;
  return stopping ? stoppingHeader(header) : header;
}

// 기록하는 함수들은 그대로 쓰고 쓰는 곳과 단계의 시작·끝만 바꾼다. 사용자 코드의 입출력 함수는 건드리지 않는다.
const buffered = (text: string) => text.replace(/\bf(printf|putc|puts)\(/g, '__cs_f$1(');

function stoppingHeader(header: string) {
  const replace = (from: string, to: string, body: string) => {
    const start = header.indexOf(from);
    const end = header.indexOf(to, start);
    if (start < 0 || end < 0) throw new Error('추적 헤더의 구성이 달라졌습니다.');
    header = header.slice(0, start) + body + header.slice(end);
  };
  replace('static int __cs_begin_step(', 'typedef struct {\n    const char *fn;', `static void __cs_finalize_trace(void);

static int __cs_begin_step(const char *ev, const char *fn, int line) {
    int depth = __cs_frame_depth;
    if (ev[0] == 'r' || depth <= 0 || depth >= __CS_DEPTH) return 0;
    __cs_open_trace();
    if (!__cs_fp) return 0;
    __cs_kind = ev[0];
    if (__cs_kind == 'c') __cs_call_end[depth] = __cs_line_end[depth] = __cs_line_end[depth - 1];
    if (__cs_kind == 'b' && (__cs_step_count >= __CS_MAX_STEPS || __cs_saved > __CS_FILE_LIMIT)) {
        // 무한 반복에서도 이미 기록한 상태를 돌려주도록 여기서 정상 종료한다.
        __cs_truncated = 1;
        fflush(stdout);
        __cs_finalize_trace();
        _Exit(0);
    }
    __cs_pos = __cs_call_end[depth];
    if (__cs_pos > __CS_BUFFER - __CS_MARGIN) { __cs_missed |= __cs_kind == 'b'; return 0; }
    fprintf(__cs_fp, "{\\"event\\":\\"%s\\",\\"fn\\":", __cs_kind == 'c' ? "call" : "line");
    __cs_json_escape(__cs_fp, fn, 120);
    if (__cs_kind == 'c') fprintf(__cs_fp, ",\\"serial\\":%d", ++__cs_serial);
    fprintf(__cs_fp, ",\\"line\\":%d,\\"depth\\":%d,\\"vars\\":[", line, depth);
    return 1;
}

`);
  header = header.replace('    __cs_emit_heap();\n    fputs("}\\n", __cs_fp);\n    fflush(__cs_fp);\n', `    if (__cs_kind == 'b') __cs_emit_heap();
    fputs("}\\n", __cs_fp);
    int depth = __cs_frame_depth;
    __cs_line_end[depth] = __cs_pos;
    if (__cs_kind == 'c') __cs_call_end[depth] = __cs_pos;
    if (__cs_kind != 'b') return;
    __cs_step_count++;
    fflush(stdout);
    if (depth > __CS_FRAMES + 1) {
        size_t from = __cs_line_end[depth - __CS_FRAMES];
        RAW_WRITE(__cs_buffer, 1, __cs_line_end[1], __cs_fp);
        RAW_WRITE(__cs_buffer + from, 1, __cs_pos - from, __cs_fp);
        __cs_saved += __cs_line_end[1] + __cs_pos - from;
    } else {
        RAW_WRITE(__cs_buffer, 1, __cs_pos, __cs_fp);
        __cs_saved += __cs_pos;
    }
    RAW_PRINT(__cs_fp, "{\\"event\\":\\"stop\\",\\"stdoutLength\\":%d,\\"depth\\":%d}\\n", __cs_stdout_length(), depth);
    fflush(__cs_fp);
`);
  // 마지막 표시와 멈춤 표시는 버퍼가 아니라 파일에 바로 쓴다.
  header = header.replace('        if (__cs_truncated) {', '        if (__cs_missed) RAW_PRINT(__cs_fp, "%s", "{\\"event\\":\\"missed\\"}\\n");\n        if (__cs_truncated) {');
  header = header.replace('fputs("{\\"event\\":\\"truncated\\"}\\n", __cs_fp)', 'RAW_PRINT(__cs_fp, "%s", "{\\"event\\":\\"truncated\\"}\\n")');
  header = buffered(header).replace(/RAW_WRITE/g, 'fwrite').replace(/RAW_PRINT/g, 'fprintf');
  return header.replace('static void __cs_open_trace(void)', breakRuntime + '\nstatic void __cs_open_trace(void)');
}

/**
 * 한 문장으로 정리한 변수 선언에서 추적 가능한 변수들을 추출합니다.
 * 예: int a = 10, b = 20; / int arr[] = {1, 2, 3}; / Node *head = NULL;
 */
function parseDeclarations(
  trimmed: string,
  scopeDepth: number,
  structs: Map<string, StructDef>
): TrackedVar[] {
  // 제어문이나 return, typedef, struct 정의 자체는 제외
  if (
    /^(return|if|else|for|while|do|switch|case|break|continue|typedef|#|goto)\b/.test(trimmed) ||
    trimmed.includes('{') && !trimmed.includes('=')
  ) {
    return [];
  }

  // 선언 앞부분 타입 추출: [const] [static] [unsigned|signed] [struct] <Type> <rest>;
  // int* p와 int *p를 같은 방식으로 읽는다. 새로 인식할 대상은 초기화한 단순 포인터로 한정한다.
  const normalized = trimmed.replace(/^((?:(?:const|static|unsigned|signed)\s+)*(?:struct\s+)?\w+)(?=\*\s*\w+\s*=)/, '$1 ');
  const m = normalized.match(
    /^((?:const\s+|static\s+|register\s+)*)(?:(unsigned|signed)\s+)?(struct\s+)?(long\s+long|int|long|short|char|float|double|bool|_Bool|size_t|int32_t|int64_t|uint32_t|uint64_t|\w+)\s+(.+);$/
  );
  if (!m) return [];

  const [, prefix, sign, structKeyword, type, rest] = m;
  const isStructKw = Boolean(structKeyword);
  const rawType = type.replace(/\s+/g, ' ');

  const isKnownScalar = rawType === 'long long' || SCALAR_TYPES.has(rawType);
  const isKnownStruct = isStructKw || structs.has(rawType);
  if (!isKnownScalar && !isKnownStruct) return [];

  // 괄호 안 쉼표(함수 호출 또는 초기화 중괄호) 무시하고 최상위 쉼표로 분리
  const parts: string[] = [];
  let cur = '';
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i];
    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '{') brace++;
    else if (ch === '}') brace--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    else if (ch === ',' && paren === 0 && brace === 0 && bracket === 0) {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());

  const found: TrackedVar[] = [];
  for (const part of parts) {
    // 함수 선언 제외 (예: int foo(int x);)
    if (/^\*?\s*\w+\s*\(/.test(part) && !part.includes('=')) continue;
    const lhs = part.split('=')[0].trim();
    const vm = lhs.match(/^(\*+)?\s*(\w+)\s*((?:\[[^\]]*\]\s*){0,2})$/);
    if (!vm) continue;
    const ptrs = vm[1] || '';
    const name = vm[2];
    const rank = vm[3].split('[').length - 1;
    const isArray = rank > 0;
    const matrixType = rank === 2 ? (sign ? sign + ' ' : '') + rawType : undefined;
    // 초기화하지 않은 자동 배열의 값을 추적기만 먼저 읽지 않는다.
    const skipMatrix = rank === 2 && (
      !['int', 'double', 'float', 'char'].includes(rawType) || !!ptrs || isKnownStruct ||
      /\bregister\b/.test(prefix) ||
      (scopeDepth > 0 && !/\bstatic\b/.test(prefix) && !part.includes('='))
    );

    found.push({
      name,
      baseType: rawType,
      isPointer: ptrs.length > 0,
      pointerDepth: ptrs.length,
      isArray,
      matrixType,
      skipMatrix,
      isStruct: isKnownStruct,
      structName: isKnownStruct ? rawType : undefined,
      scopeDepth,
      isStatic: /\bstatic\b/.test(prefix),
      initializedNode: isKnownStruct && !ptrs && !rank && /=\s*\{/.test(part) && !/\bregister\b/.test(prefix),
      initializedPointer: ptrs === '*' && !rank && !/\bregister\b/.test(prefix) &&
        ['int', 'double', 'float', 'char'].includes(rawType) && part.includes('='),
    });
  }
  return found;
}

/**
 * 주석·리터럴을 가린 분석본에서 여러 줄 선언과 같은 줄에 대입이 이어지는 2차원 선언을 찾는다.
 * 함수 본문이나 문장 경계를 넘지 않고, 현재 표시 가능한 배열이 있을 때만 사용한다.
 */
function readArrayDeclaration(
  lines: string[], start: number, depth: number, structs: Map<string, StructDef>
) {
  const first = lines[start].trim();
  if (!/^(?:static|const|unsigned|signed|int|double|float|char)\b/.test(first)) return;
  if (first.includes(';') && !/\]\s*\[/.test(first)) return;
  if (start > 0 && lines[start - 1].trimEnd().endsWith('\\')) return;

  let braces = 0;
  let parens = 0;
  let brackets = 0;
  let initializer = false;
  for (let row = start; row < lines.length; row++) {
    const line = lines[row];
    if (line.trimStart().startsWith('#')) return;
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '(') parens++;
      if (ch === ')') parens--;
      if (ch === '[') brackets++;
      if (ch === ']') brackets--;
      if (ch === '=' && !parens && !brackets) initializer = true;
      if (ch === '{') {
        if (!initializer) return;
        braces++;
      }
      if (ch === '}') braces--;
      if (parens < 0 || brackets < 0 || braces < 0) return;
      if (ch !== ';') continue;
      if (braces || parens || brackets) return;
      const end = col + 1;
      const declaration = [...lines.slice(start, row), line.slice(0, end)].join(' ').trim();
      const vars = parseDeclarations(declaration, depth, structs);
      if (vars.some(v => v.matrixType || (row !== start && v.isArray && !v.isPointer && ['int', 'double', 'char'].includes(v.baseType)))) {
        return { row, end, vars };
      }
      return;
    }
  }
}

/**
 * 함수 파라미터 목록에서 추적 가능한 변수를 추출합니다.
 */
function parseFunctionParams(paramStr: string, structs: Map<string, StructDef>): TrackedVar[] {
  const trimmed = paramStr.trim();
  if (!trimmed || trimmed === 'void') return [];
  const params = trimmed.split(',');
  const result: TrackedVar[] = [];
  for (const p of params) {
    const pt = p.trim();
    // 배열 매개변수는 행 포인터다. 같은 이름의 전역 배열을 가리며 전체 행 수를 알 수 없다.
    const matrixParam = pt.match(/^((?:const\s+)?(?:(?:unsigned|signed)\s+)?(?:int|char|float|double))\s+(\w+)\s*\[[^\]]*\]\s*\[([^\]]*)\]$/);
    if (matrixParam) {
      const [, baseType, name, cols] = matrixParam;
      const width = /^\w+$/.test(cols.trim()) ? cols.trim() : '';
      result.push({
        name, baseType, pointerType: `${baseType} (*)[${width}]`, isPointer: true, pointerDepth: 1,
        isArray: false, isStruct: false, scopeDepth: 1,
      });
      continue;
    }
    const m = pt.match(
      /^(?:const\s+)?(?:unsigned\s+|signed\s+)?(struct\s+)?(long\s+long|int|long|short|char|float|double|bool|_Bool|size_t|\w+)\s*(\*+)?\s*(\w+)(\[\s*\])?$/
    );
    if (!m) continue;
    const rawType = m[2].replace(/\s+/g, ' ');
    const isStruct = Boolean(m[1]) || structs.has(rawType);
    const isScalar = rawType === 'long long' || SCALAR_TYPES.has(rawType);
    if (!isStruct && !isScalar) continue;
    const ptrCount = (m[3] ? m[3].length : 0) + (m[5] ? 1 : 0);
    result.push({
      name: m[4],
      baseType: rawType,
      isPointer: ptrCount > 0,
      pointerDepth: ptrCount,
      isArray: false,
      isStruct,
      structName: isStruct ? rawType : undefined,
      scopeDepth: 1,
    });
  }
  return result;
}

// 원본의 첨자식은 다시 평가하지 않는다. 행 경계를 넘는 포인터 연산 없이 실제 원소를 읽는다.
function matrixSnapshot(v: TrackedVar): string {
  const a = v.name;
  const cell = `${a}[__cs_r][__cs_c]`;
  const emit = v.baseType === 'float' || v.baseType === 'double'
    ? `__cs_matrix_real(${cell});`
    : `fprintf(__cs_fp, "%lld", (long long)${cell});`;
  return `{
    const size_t __cs_rows = sizeof(${a}) / sizeof(${a}[0]);
    const size_t __cs_cols = sizeof(${a}[0]) / sizeof(${a}[0][0]);
    __cs_matrix_start(&__cs_f, "${a}", "${v.matrixType}", ${a}, __cs_rows, __cs_cols, sizeof(${a}[0][0]));
    for (size_t __cs_r = 0; __cs_r < __cs_rows && __cs_r < 16; ++__cs_r) {
      if (__cs_r) fputc(',', __cs_fp);
      fputc('[', __cs_fp);
      for (size_t __cs_c = 0; __cs_c < __cs_cols && __cs_c < 16; ++__cs_c) {
        if (__cs_c) fputc(',', __cs_fp);
        ${emit}
      }
      fputc(']', __cs_fp);
    }
    fputs("]}", __cs_fp);
  }`.replace(/\s+/g, ' ');
}

/** 중단점 실행용 코드를 만드는 동안만 참이다. 계측은 동기 함수라 서로 겹치지 않는다. */
let stopping = false;
/** 중단점 실행에서 모든 단계를 남길 함수 안에 있는지 */
let keepSteps = true;

/**
 * 현재 스코프의 변수들을 JSON 스냅샷으로 출력하는 C 코드 조각을 생성합니다.
 */
function buildSnapshotStatement(
  fnName: string,
  lineNum: number,
  vars: TrackedVar[],
  structs: Map<string, StructDef>,
  declarations: TrackedVar[] = [],
  event: 'line' | 'call' | 'break' = 'line'
): string {
  if (stopping && !keepSteps && event === 'line') return '';
  const unique = new Map<string, TrackedVar>();
  for (const v of vars) {
    unique.set(v.name, v);
  }
  const lines: string[] = [];

  // 구조체 포인터(연결 리스트/트리 노드)가 힙을 가리킬 때 노드 메타데이터(val, next, prev, left, right) 자동 업데이트
  for (const v of unique.values()) {
    if (event !== 'call' && v.isStruct && v.structName && (v.initializedNode || (v.isPointer && !v.isArray && v.pointerDepth === 1))) {
      const def = structs.get(v.structName);
      if (def) {
        const valField = def.fields.find((f) => !f.isPointer && /^(val|value|data|key)$/.test(f.name));
        const nextField = def.fields.find((f) => f.depth === 1 && f.name === 'next');
        const prevField = def.fields.find((f) => f.depth === 1 && f.name === 'prev');
        const leftField = def.fields.find((f) => f.isPointer && f.name === 'left');
        const rightField = def.fields.find((f) => f.isPointer && f.name === 'right');
        const tree = !nextField && leftField?.depth === 1 && rightField?.depth === 1 &&
          structs.get(leftField.baseType) === def && structs.get(rightField.baseType) === def;
        const linkKind = nextField ? (prevField ? 2 : 1) : tree ? 3 : 0;
        // wasm32의 long으로 일괄 변환하면 소수부와 큰 정수가 사라진다.
        const nodeText = (prefix: string) => {
          if (!valField) return '"값 미기록"';
          const value = prefix + valField.name;
          if (['float', 'double'].includes(valField.baseType)) return `__cs_node_text("%.17g", (double)${value})`;
          if (valField.unsigned || valField.baseType.startsWith('uint') || valField.baseType === 'size_t') {
            return `__cs_node_text("%llu", (unsigned long long)${value})`;
          }
          return `__cs_node_text("%lld", (long long)${value})`;
        };
        if (v.initializedNode) {
          if ((nextField || tree) && (!valField || SCALAR_TYPES.has(valField.baseType))) {
            const prev = prevField ? '(uintptr_t)' + v.name + '.prev' : '0';
            const next = nextField ? '(uintptr_t)' + v.name + '.next' : '0';
            const children = tree ? `(uintptr_t)${v.name}.left, (uintptr_t)${v.name}.right` : '0, 0';
            lines.push(`__cs_var_node(&__cs_f, "${v.name}", "${v.structName}", &${v.name}, ${nodeText(v.name + '.')}, ${linkKind}, ${next}, ${prev}, ${children});`);
          }
          continue;
        }
        if (valField || nextField || leftField || rightField) {
          const valExpr = nodeText(v.name + '->');
          const nextExpr = nextField ? `(uintptr_t)(${v.name}->${nextField.name})` : '0';
          const prevExpr = prevField ? `(uintptr_t)(${v.name}->${prevField.name})` : '0';
          const leftExpr = leftField ? `(uintptr_t)(${v.name}->${leftField.name})` : '0';
          const rightExpr = rightField ? `(uintptr_t)(${v.name}->${rightField.name})` : '0';
          lines.push(
            `if (__cs_live_node(${v.name}, sizeof(*${v.name}))) { __cs_update_node_meta((uintptr_t)${v.name}, "${v.structName}", ${valExpr}, ${linkKind}, ${nextExpr}, ${prevExpr}, ${leftExpr}, ${rightExpr}); }`
          );
          // 연결 리스트 순회하여 헤드에서 연결된 모든 노드도 최신 메타데이터 반영
          if (nextField && structs.get(nextField.baseType) === def) {
            lines.push(
              `{ __typeof__(${v.name}) __cs_it = ${v.name}; int __cs_hop = 0; while (__cs_hop < 24 && __cs_live_node(__cs_it, sizeof(*__cs_it))) { __cs_update_node_meta((uintptr_t)__cs_it, "${v.structName}", ${nodeText('__cs_it->')}, ${linkKind}, (uintptr_t)(__cs_it->${nextField.name}), ${prevField ? `(uintptr_t)(__cs_it->${prevField.name})` : '0'}, 0, 0); __cs_it = __cs_it->${nextField.name}; __cs_hop++; } }`
            );
          }
          // 살아 있는 같은 구조체의 시작 주소만 읽고, 순환·공유는 한 번만 큐에 넣는다.
          if (tree) {
            lines.push(`{
              __typeof__(${v.name}) __cs_q[24];
              int __cs_qh = 0, __cs_qt = 0;
              if (${v.name}) __cs_q[__cs_qt++] = ${v.name};
              while (__cs_qh < __cs_qt) {
                __typeof__(${v.name}) __cs_nd = __cs_q[__cs_qh++];
                if (!__cs_live_node(__cs_nd, sizeof(*__cs_nd))) continue;
                __cs_update_node_meta((uintptr_t)__cs_nd, "${v.structName}", ${nodeText('__cs_nd->')}, 3, 0, 0,
                  (uintptr_t)__cs_nd->left, (uintptr_t)__cs_nd->right);
                for (int __cs_side = 0; __cs_side < 2 && __cs_qt < 24; ++__cs_side) {
                  __typeof__(${v.name}) __cs_child = __cs_side ? __cs_nd->right : __cs_nd->left;
                  if (!__cs_child) continue;
                  int __cs_k = 0;
                  while (__cs_k < __cs_qt && __cs_q[__cs_k] != __cs_child) ++__cs_k;
                  if (__cs_k == __cs_qt) __cs_q[__cs_qt++] = __cs_child;
                }
              }
            }`);
          }
        }
      }
    }
  }

  lines.unshift(`if (__cs_begin_step("${event}", "${fnName}", ${lineNum})) { int __cs_f = 1;`);
  for (const v of unique.values()) {
    if (v.isArray) {
      if (v.isPointer || v.skipMatrix) continue;
      if (v.matrixType) {
        lines.push(matrixSnapshot(v));
      } else if (v.baseType === 'int') {
        lines.push(`__cs_var_int_array(&__cs_f, "${v.name}", ${v.name}, sizeof(${v.name})/sizeof(${v.name}[0]));`);
      } else if (v.baseType === 'double') {
        lines.push(`__cs_var_double_array(&__cs_f, "${v.name}", ${v.name}, sizeof(${v.name})/sizeof(${v.name}[0]));`);
      } else if (v.baseType === 'char') {
        lines.push(`__cs_var_str(&__cs_f, "${v.name}", ${v.name}, sizeof(${v.name}), ${v.name});`);
      }
    } else if (v.isPointer) {
      const tLabel = v.pointerType ?? `${v.baseType}${'*'.repeat(v.pointerDepth)}`;
      lines.push(`__cs_var_ptr(&__cs_f, "${v.name}", "${tLabel}", &${v.name});`);
    } else if (!v.isStruct) {
      if (v.baseType === 'float' || v.baseType === 'double') {
        lines.push(`__cs_var_double(&__cs_f, "${v.name}", "${v.baseType}", (double)${v.name}, &${v.name});`);
      } else if (v.baseType === 'char') {
        lines.push(`__cs_var_char(&__cs_f, "${v.name}", ${v.name}, &${v.name});`);
      } else {
        lines.push(`__cs_var_int(&__cs_f, "${v.name}", "${v.baseType}", (long long)${v.name}, &${v.name});`);
      }
    }
  }
  const globals = [...unique.values()].filter(v => v.scopeDepth === 0).map(v => v.name);
  // 반복해서 실행되는 자동 변수 선언은 같은 스택 주소를 재사용해도 새 변수다.
  const fresh = declarations.filter(v => !v.isStatic).map(v => v.name);
  lines.push(`__cs_end_step("${globals.join(',')}", ${fresh.length ? '"' + fresh.join(',') + '"' : 'NULL'}, NULL); }`);
  const text = `{ ${lines.join(' ')} }`;
  return stopping ? buffered(text) : text;
}

// 한 줄에 이어지는 반복문은 마지막 본문만 감싸야 매 반복마다 기록된다.
// 단일 배열 문장으로 경계를 확인할 수 없는 경우 원래 줄을 그대로 처리한다.
function inlineMatrixLoop(line: string, vars: TrackedVar[], structs: Map<string, StructDef>) {
  let start = 0;
  while (true) {
    const header = /^\s*(?:for|while)\s*\(/.exec(line.slice(start));
    if (!header) break;
    start += header[0].length;
    // 반복 변수와 이름이 같은 바깥쪽 배열은 본문에서 참조할 수 없다.
    if (header[0].trimStart().startsWith('for')) {
      const init = line.slice(start, line.indexOf(';', start) + 1).trim();
      const declared = parseDeclarations(init, 2, structs);
      vars = vars.filter(v => !declared.some(d => d.name === v.name));
    }
    let depth = 1;
    while (start < line.length && depth) {
      const ch = line[start++];
      if (ch === '(') depth++;
      if (ch === ')') depth--;
    }
    if (depth) return;
  }
  if (!start) return;
  const body = /^\s*(\{?)\s*((?:\+\+|--)?\s*(\w+)\s*\[[^;{}]*;)\s*(\}?)\s*$/.exec(line.slice(start));
  if (!body || Boolean(body[1]) !== Boolean(body[4])) return;
  if (!vars.some(v => v.name === body[3] && v.matrixType && !v.skipMatrix)) return;
  const end = line.indexOf(';', start) + 1;
  return { start: end - body[2].length, end, vars };
}

// 분석본의 위치로 원문을 자른다. for 헤더와 배열 초기화 안쪽은 문장 경계가 아니다.
// 중첩 블록이나 서로 연결된 분기를 쪼개면 제어 흐름이 달라질 수 있어 함수 전체를 그대로 둔다.
function oneLineStatements(body: string) {
  if (/\b(?:else|do|switch|goto|case|default)\b/.test(body)) return;
  const ends: number[] = [];
  let parens = 0, brackets = 0, braces = 0, start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '(') parens++;
    if (ch === ')') parens--;
    if (ch === '[') brackets++;
    if (ch === ']') brackets--;
    if (ch === '{') {
      if (!braces && !/=\s*$/.test(body.slice(start, i))) return;
      braces++;
    }
    if (ch === '}') braces--;
    if (parens < 0 || brackets < 0 || braces < 0) return;
    if (ch === ';' && !parens && !brackets && !braces) {
      ends.push(i + 1);
      start = i + 1;
    }
  }
  if (!body.slice(start).trim()) return ends;
}

function instrumentOneLineMatrices(
  raw: string, clean: string, fn: string, line: number, outer: TrackedVar[],
  structs: Map<string, StructDef>, notes: string[]
) {
  if (!/\]\s*\[/.test(clean)) return;
  const ends = oneLineStatements(clean);
  if (!ends) {
    // 전역 표만 쓰는 함수는 기존의 본문 종료 시점 기록을 유지한다.
    if (!/\b(?:int|double|float|char)\s+\w+\s*\[[^\]]*\]\s*\[/.test(clean)) return;
    notes.push(`한 줄 함수 ${fn}의 복합 문장은 2차원 배열의 세부 기록을 생략합니다. 여러 줄로 나누어 보세요.`);
    // 본문 끝에서는 동명 지역 선언이 전역 변수를 가릴 수 있어 진입 시점만 기록한다.
    return { body: raw, count: 0, entryOnly: true };
  }

  let visible = outer;
  let start = 0, count = 0;
  let hasMatrix = false;
  const parts: string[] = [];
  for (const end of ends) {
    const statement = clean.slice(start, end);
    const source = raw.slice(start, end);
    start = end;
    const declared = parseDeclarations(statement.trim(), 1, structs);
    const matrices = declared.filter(v => v.matrixType);
    const pointers = hasMatrix ? declared.filter(v => v.initializedPointer) : [];
    count += pointers.length;
    // 다른 지역 선언도 동명의 전역 변수를 가린다. 미초기화 스칼라까지 새로 읽지 않는다.
    if (declared.length) {
      visible = visible.filter(v => !declared.some(d => d.name === v.name)).concat(matrices, pointers);
    }
    for (const v of matrices) {
      hasMatrix = true;
      if (v.skipMatrix) notes.push(`${v.name} 배열은 추적에서 제외했습니다. 지원하는 자료형과 선언 시 초기화 여부를 확인하세요.`);
      else count++;
    }
    if (!hasMatrix) {
      parts.push(source);
      continue;
    }

    const ret = /\breturn\b/.exec(statement);
    const loop = inlineMatrixLoop(statement, visible, structs);
    const snap = buildSnapshotStatement(fn, line, loop?.vars ?? visible, structs, [...matrices, ...pointers]);
    if (ret) {
      // if (...) return ...; 의 반환식과 기록을 같은 분기에 둔다.
      parts.push(source.slice(0, ret.index), '{ ', snap, source.slice(ret.index), ' }');
    } else if (loop) {
      parts.push(source.slice(0, loop.start), '{ ', source.slice(loop.start, loop.end), snap, ' }', source.slice(loop.end));
    } else {
      parts.push(source, snap);
    }
  }
  if (!hasMatrix) return;
  parts.push(raw.slice(start));
  return { body: parts.join(''), count, entryOnly: false };
}

// 숫자형 반환만 선언된 형으로 한 번 변환한다. 포인터·구조체·void는 원문을 유지한다.
function scalarReturnType(header: string, name: string) {
  const prefix = header.slice(0, header.indexOf('(')).trimEnd().slice(0, -name.length)
    .replace(/\b(?:static|inline|const)\b/g, '').trim().replace(/\s+/g, ' ');
  return /^(?:(?:unsigned |signed )?(?:long long|long|int|short|char)|unsigned|signed|bool|_Bool|float|double|size_t|u?int(?:32|64)_t)$/.test(prefix)
    ? prefix : '';
}

function captureReturn(source: string, type: string) {
  if (!type) return source;
  const value = source.slice('return'.length, -1);
  if (!value.trim()) return source;
  const [format, cast] = /^(float|double)$/.test(type) ? ['%.17g', 'double']
    : /^(unsigned|uint|size_t)/.test(type) ? ['%llu', 'unsigned long long'] : ['%lld', 'long long'];
  return `{ ${type} __cs_ret = (${value}); if (__cs_step_count < __CS_MAX_STEPS) { __cs_guard.type = "${type}"; snprintf(__cs_guard.result, sizeof __cs_guard.result, "${format}", (${cast})__cs_ret); } return __cs_ret; }`;
}

function wrapReturns(raw: string, clean: string, type: string, prefix = '') {
  const matches = [...clean.matchAll(/\breturn\b[^;{}]*;/g)];
  for (const match of matches.reverse()) {
    const start = match.index!;
    const end = start + match[0].length;
    const statement = captureReturn(raw.slice(start, end), type);
    raw = raw.slice(0, start) + `{ ${prefix} ${statement} }` + raw.slice(end);
  }
  return { raw, found: matches.length > 0 };
}

/**
 * 사용자 C17 소스코드를 실제 실행 추적 가능하도록 계측합니다.
 */
export function instrumentCCode(sourceCode: string, maxSteps = 400, headerName = '__cs_trace.h',
  breakpoints: readonly number[] = [], conditions: ReadonlyMap<number, { code: string }> = new Map()): CInstrumentationResult {
  stopping = breakpoints.length > 0;
  try {
    return instrument(sourceCode, maxSteps, headerName, new Set(breakpoints), conditions);
  } finally {
    stopping = false;
    keepSteps = true;
  }
}

function instrument(sourceCode: string, maxSteps: number, headerName: string, stops: ReadonlySet<number>,
  conditions: ReadonlyMap<number, { code: string }>): CInstrumentationResult {
  const cleanCode = stripCommentsPreserveLines(sourceCode);
  const structs = extractStructs(cleanCode);
  const unsupportedNotes = detectUnsupportedCFeatures(cleanCode);
  const warnings: string[] = [];

  const rawLines = sourceCode.split(/\r?\n/);
  const cleanLines = cleanCode.split(/\r?\n/);
  const statements = scanStatements(cleanLines);
  const breakable = new Set<number>();
  const sites = stopping ? findCallSites(cleanLines, statements) : undefined;
  const beforeCall = (line: number, vars: TrackedVar[]) => {
    if (keepSteps || !sites?.before.has(line)) return '';
    keepSteps = true;
    const snapshot = buildSnapshotStatement(currentFn!, line, vars, structs);
    keepSteps = false;
    return snapshot;
  };
  // 반복문과 else는 본문에 들어갈 때마다, 나머지 문장은 실행하기 직전에 멈춘다.
  const entersBlock = (text: string) => /^\s*(?:}\s*)*(?:for|while|else)\b/.test(text)
    && (text.match(/\{/g) ?? []).length > (text.replace(/^(?:\s*})+/, '').match(/\}/g) ?? []).length;
  const stopAt = (line: number, vars: TrackedVar[]) => {
    breakable.add(line);
    if (!stops.has(line)) return '';
    const snapshot = buildSnapshotStatement(currentFn!, line, vars, structs, [], 'break');
    const at = [...conditions.keys()].indexOf(line);
    return at < 0 ? snapshot : `if (__cs_check(${at}, __CS_COND_${line})) ${snapshot}`;
  };

  const outLines: string[] = [`#include "${headerName}"`, '#line 1'];
  let expectedLength = outLines.length;

  let braceDepth = 0;
  let currentFn: string | null = null;
  let pendingFn: { name: string; params: TrackedVar[]; line: number } | null = null;
  let returnType = '';
  const enter = (name: string, line: number, params: TrackedVar[]) =>
    `__CS_ENTER("${name}", ${line}); ${buildSnapshotStatement(name, line, params, structs, [], 'call')}`;
  const globalVars: TrackedVar[] = [];
  let activeVars: TrackedVar[] = [];
  let totalTracked = 0;
  const allScopeVars = () => [...globalVars, ...activeVars];

  // 함수 정의 정규식 (줄 단위)
  const fnHeaderRegex =
    /^(?:static\s+|inline\s+)?(?:const\s+)?(?:unsigned\s+|signed\s+)?(?:struct\s+)?(?:long\s+long|\w+)\s*\*?\s*(\w+)\s*\(([^)]*)\)\s*(\{)?\s*$/;
  const controlKeywords = new Set(['if', 'for', 'while', 'switch', 'else', 'do']);

  for (let i = 0; i < rawLines.length; i++) {
    if (sites && braceDepth === 0) keepSteps = [i + 1, i + 2].some(line => sites.every.has(line));
    if (currentFn && statements.starts.has(i + 1)) {
      const stop = (entersBlock(cleanLines[i]) ? '' : stopAt(i + 1, allScopeVars())) + beforeCall(i + 1, allScopeVars());
      if (stop) outLines.push(stop);
    }
    // 추가로 삽입한 줄만큼 원본 줄 번호를 복원한다. 여러 줄에 걸친 매크로는 분할하지 않는다.
    if (outLines.length !== expectedLength) outLines.push(`#line ${i + 1}`);
    let rawLine = rawLines[i];
    let cleanLine = cleanLines[i] || '';
    const array = currentFn || braceDepth === 0
      ? readArrayDeclaration(cleanLines, i, braceDepth, structs) : undefined;
    if (array) {
      // 원문을 그대로 내보내 초기화 식을 한 번만 평가하고 __LINE__도 보존한다.
      for (; i < array.row; i++) outLines.push(rawLines[i]);
      (currentFn ? activeVars : globalVars).push(...array.vars);
      for (const v of array.vars) {
        if (v.skipMatrix) unsupportedNotes.push(`${v.name} 배열은 추적에서 제외했습니다. 지원하는 자료형과 선언 시 초기화 여부를 확인하세요.`);
      }
      totalTracked += array.vars.filter(v => !v.skipMatrix).length;
      const snapshot = currentFn ? buildSnapshotStatement(currentFn, i + 1, allScopeVars(), structs, array.vars) : '';
      const prefix = rawLines[i].slice(0, array.end) + snapshot;
      rawLine = rawLines[i].slice(array.end);
      cleanLine = cleanLines[i].slice(array.end);
      if (!cleanLine.trim()) {
        outLines.push(prefix + rawLine);
        expectedLength = outLines.length;
        continue;
      }
      // 선언과 같은 줄에 이어지는 첫 대입도 별도의 단계로 기록한다.
      outLines.push(prefix, `#line ${i + 1}`);
    }
    expectedLength = outLines.length + 1;
    const lineNum = i + 1;
    // 같은 줄의 닫기와 열기를 상쇄하면 이전 분기의 지역 선언이 else에 남는다.
    // 반환식 계측보다 먼저 닫고 원문의 열 위치는 유지한다. 함수 종료는 아래에서 처리한다.
    if (currentFn && braceDepth > 1) {
      const prefix = cleanLine.match(/^(?:\s*})+/)?.[0];
      if (prefix) {
        const closed = prefix.split('}').length - 1;
        if (closed < braceDepth) {
          braceDepth -= closed;
          activeVars = activeVars.filter(v => v.scopeDepth <= braceDepth);
          cleanLine = ' '.repeat(prefix.length) + cleanLine.slice(prefix.length);
        }
      }
    }
    const trimmed = cleanLine.trim();

    // 스코프 밖(braceDepth === 0)에서 한 줄 함수 정의 감지: 예) int main(void) { printf("hi\n"); return 0; }
    if (braceDepth === 0 && !trimmed.startsWith('#') && trimmed.includes('{') && trimmed.endsWith('}')) {
      const oneLineFn = trimmed.match(
        /^(?:static\s+|inline\s+)?(?:const\s+)?(?:unsigned\s+|signed\s+)?(?:struct\s+)?(?:long\s+long|\w+)\s*\*?\s*(\w+)\s*\(([^)]*)\)\s*\{(.*)\}\s*$/
      );
      if (oneLineFn && !controlKeywords.has(oneLineFn[1])) {
        const fnName = oneLineFn[1];
        const params = parseFunctionParams(oneLineFn[2], structs);
        const firstBraceIdx = cleanLine.indexOf('{');
        const lastBraceIdx = cleanLine.lastIndexOf('}');
        const headerPart = rawLine.slice(0, firstBraceIdx + 1);
        const bodyPart = rawLine.slice(firstBraceIdx + 1, lastBraceIdx);
        const outer = [...globalVars, ...params];
        const type = scalarReturnType(trimmed, fnName);
        currentFn = fnName;
        const entry = enter(fnName, lineNum, params) + stopAt(lineNum, outer);
        currentFn = null;
        const snap = buildSnapshotStatement(fnName, lineNum, outer, structs);
        const matrix = instrumentOneLineMatrices(
          bodyPart, cleanLine.slice(firstBraceIdx + 1, lastBraceIdx), fnName, lineNum, outer, structs, unsupportedNotes
        );
        if (matrix) {
          totalTracked += matrix.count;
          outLines.push(
            `${headerPart} ${entry} ${matrix.entryOnly || outer.length ? snap : ''} ${matrix.body}${rawLine.slice(lastBraceIdx)}`
          );
          continue;
        }
        // 지역 표가 없으면 기존 함수 단위 기록을 유지한다.
        const body = cleanLine.slice(firstBraceIdx + 1, lastBraceIdx);
        const hasReturn = /\breturn\b/.test(body);
        let instrumented = wrapReturns(bodyPart, body, type).raw;
        // 단순한 한 줄 재귀 함수에서 초기화가 끝난 정수·실수 지역 변수도 보존한다.
        const ends = new RegExp(`\\b${fnName}\\s*\\(`).test(body) && oneLineStatements(body);
        if (ends) {
          let start = 0;
          const visible = [...params];
          const parts = [];
          for (const end of ends) {
            const statement = body.slice(start, end);
            const original = bodyPart.slice(start, end);
            start = end;
            parts.push(wrapReturns(original, statement, type).raw);
            if (!/^\s*(?:const\s+)?(?:(?:unsigned|signed)\s+)?(?:int|long(?:\s+long)?|short|float|double|char)\s+\w+\s*=[^,;]+;\s*$/.test(statement)) continue;
            const declared = parseDeclarations(statement.trim(), 1, structs);
            visible.push(...declared);
            parts.push(buildSnapshotStatement(fnName, lineNum, visible, structs, declared));
          }
          instrumented = parts.join('') + bodyPart.slice(start);
        }
        outLines.push(
          `${headerPart} ${entry} ${hasReturn ? snap : ''} ${instrumented} ${hasReturn ? '' : snap} ${rawLine.slice(lastBraceIdx)}`
        );
        continue;
      }
    }

    // 스코프 밖(braceDepth === 0)에서 함수 정의 감지
    if (braceDepth === 0 && !trimmed.startsWith('#') && !trimmed.endsWith(';')) {
      const fm = trimmed.match(fnHeaderRegex);
      if (fm && !controlKeywords.has(fm[1])) {
        const fnName = fm[1];
        const params = parseFunctionParams(fm[2], structs);
        returnType = scalarReturnType(trimmed, fnName);
        const opensHere = Boolean(fm[3]);
        if (opensHere) {
          currentFn = fnName;
          braceDepth = 1;
          activeVars = [...params];
          totalTracked += params.length;
          outLines.push(rawLine);
          outLines.push(enter(fnName, lineNum, params) + stopAt(lineNum, allScopeVars()));
          if (params.length > 0 || globalVars.length > 0) {
            outLines.push(buildSnapshotStatement(fnName, lineNum, allScopeVars(), structs));
          }
          continue;
        } else {
          pendingFn = { name: fnName, params, line: lineNum };
          outLines.push(rawLine);
          continue;
        }
      }
    }

    // 다음 줄에 `{`가 오는 함수 정의 처리
    if (pendingFn && trimmed === '{') {
      currentFn = pendingFn.name;
      braceDepth = 1;
      activeVars = [...pendingFn.params];
      totalTracked += pendingFn.params.length;
      outLines.push(rawLine);
      outLines.push(enter(currentFn, pendingFn.line, activeVars) + stopAt(pendingFn.line, allScopeVars()));
      if (pendingFn.params.length > 0 || globalVars.length > 0) {
        outLines.push(buildSnapshotStatement(currentFn, pendingFn.line, allScopeVars(), structs));
      }
      pendingFn = null;
      continue;
    } else if (pendingFn && trimmed.length > 0) {
      pendingFn = null;
    }

    // 현재 함수 내부가 아닐 때: 전역 변수 선언 감지 (예: int stack[MAX]; int top = -1;)
    if (!currentFn) {
      outLines.push(rawLine);
      if (braceDepth === 0 && trimmed.endsWith(';') && (!trimmed.includes('{') || /=\s*\{/.test(trimmed))) {
        const gDecls = parseDeclarations(trimmed, 0, structs);
        if (gDecls.length > 0) {
          globalVars.push(...gDecls);
          totalTracked += gDecls.length;
        }
      }
      // 전역 struct/enum 중괄호 깊이 추적
      for (const ch of cleanLine) {
        if (ch === '{') braceDepth++;
        else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
      }
      continue;
    }

    // 이전 비어있지 않은 줄이 중괄호 없는 단일 제어문(if/else/for/while)인지 확인
    let prevNonEmpty = '';
    for (let k = i - 1; k >= 0; k--) {
      const t = (cleanLines[k] || '').trim();
      if (t) {
        prevNonEmpty = t;
        break;
      }
    }
    const afterBracelessControl = statements.controlled.has(lineNum) ||
      /^(if\s*\(|else\s+if\s*\(|else\b|for\s*\(|while\s*\()/.test(prevNonEmpty) &&
      !prevNonEmpty.endsWith('{') &&
      !prevNonEmpty.endsWith(';') &&
      !prevNonEmpty.endsWith('}');

    // 중괄호가 없는 if/else도 한 문장으로 유지한다. 주석·문자열은 분석본에서 이미 가려져 있다.
    if (!trimmed.startsWith('#') && /\breturn\b/.test(cleanLine)) {
      const snap = (statements.controlled.has(lineNum) && stopAt(lineNum, allScopeVars()) + beforeCall(lineNum, allScopeVars()))
        || buildSnapshotStatement(currentFn, lineNum, allScopeVars(), structs);
      const wrapped = wrapReturns(rawLine, cleanLine, returnType, `${snap} __cs_guard.line = ${lineNum};`);
      rawLine = wrapped.raw;
      if (wrapped.found && !/[{}]/.test(cleanLine)) {
        outLines.push(rawLine);
        continue;
      }
    }

    // 닫는 중괄호 처리 (함수 종료 또는 블록 종료)
    const openCount = (cleanLine.match(/\{/g) || []).length;
    const closeCount = (cleanLine.match(/\}/g) || []).length;

    if (trimmed === '}' && braceDepth === 1) {
      outLines.push(`__cs_guard.line = ${lineNum};`);
      outLines.push(rawLine);
      braceDepth = 0;
      currentFn = null;
      activeVars = [];
      continue;
    }

    const loop = inlineMatrixLoop(cleanLine, allScopeVars(), structs);
    if (loop) {
      const snap = buildSnapshotStatement(currentFn, lineNum, loop.vars, structs);
      outLines.push(rawLine.slice(0, loop.start) + `{ ${rawLine.slice(loop.start, loop.end)} ${snap} }` + rawLine.slice(loop.end));
      continue;
    }

    // for 루프 헤더에 선언된 인덱스 변수 감지: for (int i = 0; ...) {
    const forDeclMatch = trimmed.match(/^for\s*\(\s*(int|long|size_t)\s+(\w+)\s*=/);
    if (forDeclMatch && openCount > closeCount) {
      outLines.push(rawLine);
      braceDepth += openCount - closeCount;
      const loopVar: TrackedVar = {
        name: forDeclMatch[2],
        baseType: forDeclMatch[1],
        isPointer: false,
        pointerDepth: 0,
        isArray: false,
        isStruct: false,
        scopeDepth: braceDepth,
      };
      activeVars.push(loopVar);
      totalTracked++;
      outLines.push(buildSnapshotStatement(currentFn, lineNum, allScopeVars(), structs) + stopAt(lineNum, allScopeVars()));
      continue;
    }

    // 일반 문장 출력
    outLines.push(rawLine);

    // 블록 열림/닫힘 반영
    const prevDepth = braceDepth;
    braceDepth = Math.max(0, braceDepth + openCount - closeCount);
    if (braceDepth < prevDepth) {
      activeVars = activeVars.filter((v) => v.scopeDepth <= braceDepth);
    }
    if (braceDepth === 0) {
      currentFn = null;
      activeVars = [];
      continue;
    }

    // 새 변수 선언 감지 및 스냅샷 삽입 (중괄호 없는 if/else/for/while 본문은 블록으로 감싸 문법 안전 보장)
    if (trimmed.endsWith(';') && openCount === closeCount && (openCount === 0 || /=\s*\{/.test(trimmed))) {
      const newlyDeclared = parseDeclarations(trimmed, braceDepth, structs);
      if (newlyDeclared.length > 0) {
        activeVars.push(...newlyDeclared);
        totalTracked += newlyDeclared.length;
      }

      const isSimpleStatement =
        trimmed.length > 1 &&
        !/^(break|continue|case\b|default\b|goto\b|#|\})/.test(trimmed) &&
        !trimmed.startsWith('for') &&
        !trimmed.startsWith('if') &&
        !trimmed.startsWith('else') &&
        !trimmed.startsWith('while');

      if (isSimpleStatement) {
        const snap = buildSnapshotStatement(currentFn, lineNum, allScopeVars(), structs, newlyDeclared);
        const tail = statements.continued.get(lineNum);
        const next = cleanLines.slice(i + 1).find(text => text.trim())?.trim() ?? '';
        if (tail === 'header' || (tail === 'owned' && /^else\b/.test(next))) {
          // 여러 줄로 나눈 조건이나 딸린 문장의 끝이다. 여기서 묶거나 덧붙이면 제어문의 짝이 달라진다.
        } else if (afterBracelessControl && newlyDeclared.length === 0) {
          // 직전에 추가한 rawLine을 { rawLine; snap } 형태로 감싸 else/루프와 안전하게 결합
          const end = cleanLine.lastIndexOf(';') + 1;
          const stop = statements.controlled.has(lineNum)
            ? stopAt(lineNum, allScopeVars()) + beforeCall(lineNum, allScopeVars()) : '';
          outLines[outLines.length - 1] = `{ ${stop} ${rawLine.slice(0, end)} ${snap} }${rawLine.slice(end)}`;
        } else if (!afterBracelessControl) {
          outLines.push(snap);
        }
      }
    } else if (/^(if|else\s+if|else|while)\b/.test(trimmed) && openCount > closeCount) {
      // 분기/반복문 진입 시 현재 상태 기록
      outLines.push(buildSnapshotStatement(currentFn, lineNum, allScopeVars(), structs)
        + (/^if\b/.test(trimmed) ? '' : stopAt(lineNum, allScopeVars())));
    } else if (/^for\b/.test(trimmed) && openCount > closeCount) {
      const stop = stopAt(lineNum, allScopeVars());
      if (stop) outLines.push(stop);
    }
  }

  return {
    instrumentedCode: outLines.join('\n'),
    traceHeader: generateCTraceHeader(maxSteps, stopping) + conditionHeader(conditions),
    warnings,
    unsupportedNotes,
    trackedVarCount: totalTracked,
    breakableLines: [...breakable].sort((a, b) => a - b),
  };
}

function parseMatrix(v: {
  type: string; rows: number; columns: number; elementBytes: number;
  address: string; items: (number | string)[][];
}): TraceValue {
  const { rows, columns, elementBytes, address } = v;
  // 잘린 열이 있어도 다음 행까지의 간격은 원래 열 수를 따른다.
  const addressAt = (r: number, c: number) =>
    '0x' + (Number(address) + (r * columns + c) * elementBytes).toString(16);
  const display = (values: TraceValue[], size: number) =>
    '[' + values.map(x => x.display).join(', ') + (values.length < size ? ', …' : '') + ']';
  const items = v.items.map((row, r): TraceValue => {
    const cells = row.map((raw, c): TraceValue => ({
      kind: 'primitive', type: v.type, raw, address: addressAt(r, c),
      display: Object.is(raw, -0) ? '-0' : String(raw),
    }));
    return { kind: 'array', type: `${v.type}[${columns}]`, address: addressAt(r, 0),
      items: cells, display: display(cells, columns) };
  });
  return { kind: 'array', type: `${v.type}[${rows}][${columns}]`, address, items,
    matrix: { rows, columns, elementBytes }, display: display(items, rows) };
}

/**
 * __cs_trace.jsonl 파일을 읽어 통합 TraceStep[] 형식으로 변환합니다.
 */
/** 중단점 실행의 기록. 멈출 때마다 열려 있던 호출 전체가 들어 있어 묶음마다 따로 읽는다. */
export function parseCStops(jsonl: string, stdout: string) {
  const stops: Parameters<typeof joinStops>[0] = [];
  let block: string[] = [];
  let truncated = false;
  let missed = false;
  for (const line of jsonl.split('\n')) {
    if (!line) continue;
    if (line.startsWith('{"event":"truncated"')) { truncated = true; continue; }
    if (line.startsWith('{"event":"missed"')) { missed = true; continue; }
    if (!line.startsWith('{"event":"stop"')) { block.push(line); continue; }
    const step = parseCTraceJsonl(block.join('\n'), '').steps.at(-1);
    const serials = block.flatMap(text => /"serial":(\d+)/.exec(text)?.[1] ?? []).map(Number);
    if (step) stops.push({ step, serials, depth: Number(/"depth":(\d+)/.exec(line)?.[1] ?? step.frames.length), stdout: stdout.slice(0, Number(/"stdoutLength":(\d+)/.exec(line)?.[1] ?? 0)) });
    block = [];
  }
  return { steps: joinStops(stops), truncated, missed };
}

export function parseCTraceJsonl(jsonl: string, stdout: string): {
  steps: TraceStep[];
  truncated: boolean;
} {
  const lines = jsonl.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const steps: TraceStep[] = [];
  let truncated = false;

  // 현재 활성 호출 스택 유지
  const frameStack: TraceFrame[] = [];
  let frameId = 0;
  const globals = new Map<string, TraceVariable>();
  // 가려진 값은 비교용으로만 남긴다. 재귀 호출과 복귀 후 주소 재사용을 구분한다.
  const history = new Map<string, Map<string, TraceVariable>>();

  for (const line of lines) {
    let rec: any;
    try {
      rec = JSON.parse(line);
    } catch {
      continue;
    }

    if (rec.event === 'truncated') {
      truncated = true;
      continue;
    }

    const fnName = String(rec.fn || 'main');
    const lineNum = Number(rec.line || 1);
    const event = rec.event as TraceStep['event'];

    // 기존 화면에서 쓰는 프레임별 가시 변수와 전역 상태를 함께 보존한다.
    const globalNames = new Set<string>(rec.globals?.split(',') || []);
    const declared = new Set<string>(rec.declared?.split(',') || []);
    const frame = event === 'call' ? undefined : frameStack[frameStack.length - 1];
    let locals = frame && history.get(frame.id);
    if (frame && !locals) {
      locals = new Map<string, TraceVariable>();
      history.set(frame.id, locals);
    }
    // 변수 변환
    const vars: TraceVariable[] = (rec.vars || []).map((v: any) => {
      let val: TraceValue;
      if (v.kind === 'struct' && v.linkKind) {
        val = {
          kind: 'struct', type: v.type, address: v.address, display: v.valueDisplay,
          localNode: {
            address: v.address, label: v.name, typeName: v.type, kind: 'struct',
            linkKind: v.linkKind === 2 ? 'double' : v.linkKind === 1 ? 'single' : undefined,
            treeNode: v.linkKind === 3, valueDisplay: v.valueDisplay,
            leftAddress: v.leftAddress || null, rightAddress: v.rightAddress || null,
            nextAddress: v.nextAddress || null, prevAddress: v.prevAddress || null,
          },
        };
      } else if (v.kind === 'matrix') {
        val = parseMatrix(v);
      } else if (v.kind === 'array') {
        // 같은 계측 실행의 시작 주소와 sizeof만 사용한다. 구형 로그라면 칸 주소를 추측하지 않는다.
        const base = Number(v.address);
        const bytes = Number(v.elementBytes);
        const known = Number.isSafeInteger(base) && base > 0 && Number.isSafeInteger(bytes) && bytes > 0;
        const items: TraceValue[] = (v.items || []).map((x: any, i: number) => ({
          address: known ? '0x' + (base + i * bytes).toString(16) : undefined,
          kind: 'primitive',
          type: 'num',
          display: String(x),
          raw: x,
        }));
        val = {
          kind: 'array',
          type: String(v.type || 'array'),
          display: `[${(v.items || []).join(', ')}]`,
          items,
          address: v.address,
        };
      } else if (v.kind === 'pointer') {
        val = {
          kind: 'pointer',
          type: String(v.type || 'void*'),
          display: String(v.display ?? 'NULL'),
          targetAddress: v.targetAddress || null,
          address: v.address,
        };
      } else if (v.kind === 'string') {
        val = {
          kind: 'string',
          type: 'char[]',
          display: `"${String(v.display ?? '')}"`,
          raw: v.display,
          address: v.address,
        };
      } else {
        val = {
          kind: 'primitive',
          type: String(v.type || 'int'),
          display: (v.type === 'float' || v.type === 'double') && Number.isFinite(Number(v.display))
            && v.display !== '-0' ? String(Number(v.display)) : String(v.display ?? ''),
          address: v.address,
        };
      }

      const global = globalNames.has(v.name);
      const key = v.name + ':' + val.address;
      const previous = global ? globals.get(v.name) : declared.has(v.name) ? undefined : locals?.get(key);
      const prev = previous?.value.display;
      const changed = prev !== undefined && prev !== val.display;

      const variable: TraceVariable = {
        name: String(v.name),
        value: val,
        changed,
        previousDisplay: changed ? prev : undefined,
        firstSeenStep: previous?.firstSeenStep ?? steps.length,
      };
      if (!global) locals?.set(key, variable);
      return variable;
    });

    for (const v of vars) {
      if (globalNames.has(v.name)) globals.set(v.name, v);
    }

    if (event === 'call') {
      frameStack.push({
        id: `c_frame_${frameId++}_${fnName}`,
        functionName: fnName,
        line: lineNum,
        locals: vars,
        parameterNames: vars.map(v => v.name),
        definitionLine: lineNum,
        isNew: true,
      });
      history.set(frameStack.at(-1)!.id, new Map(vars.map(v => [v.name + ':' + v.value.address, v])));
    } else if (event === 'return') {
      if (frameStack.length > 0) {
        const top = frameStack[frameStack.length - 1];
        top.line = lineNum;
        top.isReturning = true;
        if (typeof rec.result === 'string' && typeof rec.resultType === 'string') {
          const display = /^(float|double)$/.test(rec.resultType) && Number.isFinite(Number(rec.result)) && rec.result !== '-0'
            ? String(Number(rec.result)) : rec.result;
          top.returnValue = { kind: 'primitive', type: rec.resultType, display };
        }
      }
    } else {
      if (frameStack.length === 0) {
        frameStack.push({
          id: `c_frame_${frameId++}_${fnName}`,
          functionName: fnName,
          line: lineNum,
          locals: vars,
        });
        // 호출 이벤트 없이 시작한 이전 로그도 첫 변수 기록부터 같은 선언으로 이어 간다.
        history.set(frameStack.at(-1)!.id, new Map(vars.filter(v => !globalNames.has(v.name))
          .map(v => [v.name + ':' + v.value.address, v])));
      } else {
        const top = frameStack[frameStack.length - 1];
        top.line = lineNum;
        top.locals = vars;
        top.isNew = false;
        top.isReturning = false;
      }
    }

    const heap: HeapBlock[] = (rec.heap || []).map((h: any) => ({
      address: String(h.address),
      label: h.typeName || `heap`,
      sizeBytes: Number(h.sizeBytes || 0),
      freed: Boolean(h.freed),
      uncertain: h.uncertain || undefined,
      kind: h.kind || 'buffer',
      typeName: h.typeName,
      items: Array.isArray(h.intItems)
        ? h.intItems.map((x: number) => ({
            kind: 'primitive' as const,
            type: 'int',
            display: String(x),
            raw: x,
          }))
        : undefined,
      allocationId: h.allocationId,
      treeNode: h.linkKind === 3,
      linkKind: h.linkKind === 2 ? 'double' : h.linkKind === 1 ? 'single' : undefined,
      nextAddress: h.nextAddress || null,
      prevAddress: h.prevAddress || null,
      leftAddress: h.leftAddress || null,
      rightAddress: h.rightAddress || null,
      valueDisplay: h.valueDisplay,
    }));

    const changedNames = vars.filter((v) => v.changed).map((v) => `${v.name}=${v.value.display}`);
    let desc =
      event === 'call'
        ? `${fnName}() 함수 진입 (줄 ${lineNum})`
        : event === 'return'
          ? `${fnName}() 함수 반환 (줄 ${lineNum})`
          : changedNames.length > 0
            ? `줄 ${lineNum} 실행 — 변경: ${changedNames.join(', ')}`
            : `줄 ${lineNum} 실행 (${fnName})`;

    // 깊은 복사 스냅샷 저장
    const framesSnapshot: TraceFrame[] = frameStack.map((f) => ({
      ...f,
      locals: f.locals.map(lv => {
        // 호출 중 전역 배열이나 인덱스를 변경한 경우, 호출자가 보관한 옛 사본으로 되돌리지 않는다.
        const global = globals.get(lv.name);
        const shared = global && lv.value.address &&
          global.value.address === lv.value.address && global.firstSeenStep === lv.firstSeenStep;
        return { ...(shared ? global : lv) };
      }),
    }));

    steps.push({
      index: steps.length,
      line: lineNum,
      event,
      functionName: fnName,
      description: desc,
      frames: framesSnapshot,
      globals: [...globals.values()],
      heap,
      memoryEvents: rec.memoryEvents,
      memoryLimited: rec.memoryLimited,
      stdout: typeof rec.stdoutLength === 'number' ? stdout.slice(0, rec.stdoutLength) : stdout,
    });

    if (event === 'return' && frameStack.length > 0) {
      history.delete(frameStack.pop()!.id);
    }
  }

  return { steps, truncated };
}
