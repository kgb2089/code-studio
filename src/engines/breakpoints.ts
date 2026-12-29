import type { Language } from '../types/ide';
import type { BreakCheck, TraceFrame, TraceStep, TraceVariable } from '../types/trace';
import { conditionProblem, parseCondition, type ConditionNode } from './breakCondition';

export const breakLimitNote = (limit: number) =>
  `중단점을 ${limit}번 지나 기록을 마치고 프로그램을 끝냈습니다. 출력도 그때까지만 나옵니다. 설정에서 추적 단계를 늘리거나 중단점을 옮기세요.`;

export const breakDepthNote = '함수 호출이 너무 깊어 일부 중단점을 기록하지 못했습니다. 입력을 줄이거나 호출이 얕은 곳에 중단점을 두세요.';

export const breakTrapNote = '조건에서 배열의 범위를 벗어난 칸이나 NULL이 가리키는 값을 읽어도 이 오류가 날 수 있습니다. 조건 없이 다시 실행해 비교하세요.';

/** 요청한 조건을 해석한다. 해석하지 못한 줄에서는 멈추지 않고 까닭을 돌려준다. */
export function readConditions(conditions: Record<number, string> | undefined, language: Language) {
  const tests = new Map<number, { code: string; names: string[]; node: ConditionNode }>();
  const problems = new Map<number, string>();
  for (const [line, text] of Object.entries(conditions ?? {})) {
    const parsed = parseCondition(text, language);
    if (parsed.ok) tests.set(Number(line), parsed);
    else problems.set(Number(line), parsed.message);
  }
  return { tests, problems };
}

/** 추적기가 센 결과에 적용하지 못한 조건을 더한다. */
export function mergeChecks(rows: [line: number, passed: number, failed: number, reason?: string | null][], problems: ReadonlyMap<number, string>): BreakCheck[] {
  return [...rows.map(([line, passed, failed, reason]): BreakCheck => ({ line, passed, failed, ...(reason ? { problem: conditionProblem(reason) } : {}) })),
    ...[...problems].map(([line, problem]): BreakCheck => ({ line, passed: 0, failed: 0, problem }))].sort((a, b) => a.line - b.line);
}

/** 조건 때문에 추적용 컴파일이 실패했을 때 어느 줄의 조건인지 찾는다. */
export function findBadConditions(compileOutput: string): Map<number, string> {
  const found = new Map<number, string>();
  let message = '';
  for (const text of compileOutput.split('\n')) {
    const error = /:\d+:\d+: (?:fatal )?error: (.+)$/.exec(text);
    if (error) message = error[1];
    else if (/:\d+:\d+: warning: /.test(text)) message = '';
    const line = Number(/__CS_COND_(\d+)/.exec(text)?.[1]);
    if (!message || !line || found.has(line)) continue;
    const name = /undeclared identifier '(.+?)'/.exec(message)?.[1];
    found.set(line, name ? conditionProblem('name:' + name) : `조건을 C17로 계산할 수 없습니다. ${message}`);
  }
  return found;
}

/** 조건을 매크로로 두면 오류가 어느 조건에서 났는지 컴파일러가 알려 준다. 횟수는 실행이 끝난 뒤 메모리에서 읽는다. */
export function conditionHeader(tests: ReadonlyMap<number, { code: string }>) {
  if (!tests.size) return '';
  return `
static int __cs_bad;
static unsigned __cs_checks[${tests.size * 2}];
__attribute__((export_name("__cs_checks"), used)) unsigned *__cs_check_counts(void) { return __cs_checks; }
static int __cs_check(int at, int yes) {
    __cs_checks[at * 2]++;
    if (!__cs_bad) return yes;
    __cs_checks[at * 2 + 1]++;
    return 0;
}
${[...tests].map(([line, { code }]) => `#define __CS_COND_${line} (__cs_bad = 0, (${code}) ? 1 : 0)`).join('\n')}
`;
}

export interface StatementMap {
  /** 앞에 다른 문장을 끼워 넣어도 뜻이 바뀌지 않는, 문장이 시작되는 줄 */
  starts: Set<number>;
  /** 중괄호 없는 if·for·else 등에 딸린 한 문장이 시작되는 줄 */
  controlled: Set<number>;
  /** 앞줄에서 시작한 문장이 이어지는 줄. header는 제어문의 괄호 안, owned는 중괄호 없는 제어문에 딸린 문장이다. */
  continued: Map<number, 'header' | 'owned' | 'plain'>;
}

// 주석과 문자열을 가린 C 코드에서 문장이 시작되는 줄을 찾는다. 구조체와 배열 초기화의 중괄호는 블록과 구분한다.
export function scanStatements(cleanLines: readonly string[]): StatementMap {
  const starts = new Set<number>();
  const controlled = new Set<number>();
  const continued = new Map<number, 'header' | 'owned' | 'plain'>();
  const braces: ('block' | 'data')[] = [];
  let parens = 0;
  let begin = false;
  let owned = false;
  let header = false;
  let last = '';
  let label = false;
  let directive = false;

  cleanLines.forEach((text, index) => {
    const line = index + 1;
    const macro = directive || /^\s*#/.test(text);
    directive = macro && /\\\s*$/.test(text);
    if (macro) return;
    let first = true;
    for (const [token] of text.matchAll(/[A-Za-z_]\w*|\d[\w.]*|\S/g)) {
      const inside = braces.length > 0;
      const block = braces[braces.length - 1] === 'block';
      if (first) {
        first = false;
        if (inside && (!begin || parens > 0 || !block)) continued.set(line, header ? 'header' : owned ? 'owned' : 'plain');
        else if (block && token !== '}' && token !== '{' && !/^(else|case|default)$/.test(token)
          && !(/^[A-Za-z_]/.test(token) && new RegExp('^\\s*' + token + '\\s*:').test(text))) {
          (owned ? controlled : starts).add(line);
        }
      }
      if (token === '(') { parens++; begin = false; }
      else if (token === ')') {
        parens = Math.max(0, parens - 1);
        if (!parens && header) { header = false; begin = true; owned = true; last = 'header'; continue; }
      } else if (token === '{') {
        const opens = !parens && (last === 'header' || begin || (!inside && last === ')'));
        braces.push(opens ? 'block' : 'data');
        if (opens) { begin = true; owned = false; }
      } else if (token === '}') {
        if (braces.pop() === 'block') { begin = true; owned = false; }
      } else if (!parens && token === ';') { begin = true; owned = false; }
      else if (!parens && block && begin && /^(if|for|while|switch)$/.test(token)) { header = true; begin = false; }
      else if (!parens && block && begin && /^(else|do)$/.test(token)) owned = true;
      else if (!parens && block && begin && /^(case|default)$/.test(token)) { label = true; begin = false; }
      else if (!parens && token === ':' && (label || new RegExp('^\\s*\\w+\\s*:').test(text))) { label = false; begin = true; owned = false; }
      else if (begin) begin = false;
      last = token;
    }
  });
  return { starts, controlled, continued };
}

// 멈출 때마다 지금 열려 있는 호출의 최근 기록만 파일로 옮긴다. 지나간 줄은 버퍼에서 덮어써 긴 반복도 기록이 쌓이지 않는다.
export const breakRuntime = `
#define __CS_BUFFER (2u << 20)
#define __CS_MARGIN (256u << 10)
#define __CS_DEPTH 4096
#define __CS_FILE_LIMIT (12u << 20)
static char __cs_buffer[__CS_BUFFER];
// 깊은 재귀에서는 맨 바깥과 최근 호출만 옮긴다.
#define __CS_FRAMES 40
static size_t __cs_pos, __cs_saved, __cs_line_end[__CS_DEPTH], __cs_call_end[__CS_DEPTH];
static int __cs_kind, __cs_serial, __cs_missed;

static void __cs_fprintf(FILE *fp, const char *format, ...) {
    (void)fp;
    va_list args;
    va_start(args, format);
    int n = vsnprintf(__cs_buffer + __cs_pos, __CS_BUFFER - __cs_pos, format, args);
    va_end(args);
    if (n > 0 && __cs_pos + (size_t)n < __CS_BUFFER) __cs_pos += (size_t)n;
}
static void __cs_fputc(int c, FILE *fp) {
    (void)fp;
    if (__cs_pos + 1 < __CS_BUFFER) __cs_buffer[__cs_pos++] = (char)c;
}
static void __cs_fputs(const char *s, FILE *fp) { __cs_fprintf(fp, "%s", s); }
`;

const key = (frame: string, v: TraceVariable) => frame + ':' + v.name + ':' + v.value.address;

/** 멈춘 때마다 독립적으로 기록한 상태를 한 줄로 잇고, 바뀐 값은 바로 앞의 멈춤과 비교한다. */
export function joinStops(stops: { step: TraceStep; serials: number[]; stdout: string; depth: number }[]): TraceStep[] {
  let previous = new Map<string, TraceVariable>();
  return stops.map(({ step, serials, stdout, depth }, index) => {
    const next = new Map<string, TraceVariable>();
    const compare = (frame: string, v: TraceVariable): TraceVariable => {
      const id = key(frame, v);
      const before = previous.get(id);
      const changed = !!before && before.value.display !== v.value.display;
      const joined = { ...v, changed, previousDisplay: changed ? before.value.display : undefined,
        firstSeenStep: before?.firstSeenStep ?? index };
      next.set(id, joined);
      return joined;
    };
    const globals = step.globals.map(v => compare('global', v));
    const shared = new Map(globals.map(v => [v.name + ':' + v.value.address, v]));
    const frames = step.frames.map((frame, i): TraceFrame => {
      const id = `c_stop_${serials[i] ?? i}_${frame.functionName}`;
      return { ...frame, id, isNew: undefined, isReturning: undefined,
        locals: frame.locals.map(v => shared.get(v.name + ':' + v.value.address) ?? compare(id, v)) };
    });
    previous = next;
    return { ...step, index, event: 'line', description: `줄 ${step.line}에서 멈춤`, frames, globals, stdout, depth,
      memoryEvents: undefined };
  });
}

export interface CallSites {
  /** 다른 함수를 부르기 직전에 호출한 쪽의 값을 남길 줄 */
  before: Set<number>;
  /** 부르는 곳마다 앞에서 기록할 수 없어 모든 단계를 남겨야 하는 함수. 여는 중괄호가 있는 줄로 구분한다. */
  every: Set<number>;
}

// 기다리는 호출의 상태는 다른 함수로 들어갈 때만 필요하다. 나머지 줄의 기록을 없애 긴 반복을 빠르게 지나간다.
export function findCallSites(cleanLines: readonly string[], statements: StatementMap): CallSites {
  const names = new Set<string>();
  for (const [, name] of cleanLines.join('\n').matchAll(/\b([A-Za-z_]\w*)\s*\([^(){};]*\)\s*\{/g)) {
    if (!/^(if|for|while|switch)$/.test(name)) names.add(name);
  }
  const before = new Set<number>();
  const every = new Set<number>();
  let depth = 0;
  let owner = 0;
  let hidden = false;
  const owners = new Set<number>();
  cleanLines.forEach((text, index) => {
    const line = index + 1;
    const outside = depth === 0;
    const open = text.indexOf('{');
    // 매크로로 감싼 호출은 부르는 줄에서 이름이 보이지 않는다.
    const macro = /^\s*#/.test(text);
    if (outside && open >= 0) { owner = line; owners.add(line); }
    for (const match of text.matchAll(/[A-Za-z_]\w*/g)) {
      if (!names.has(match[0])) continue;
      const at = match.index!;
      if (macro || !/^\s*\(/.test(text.slice(at + match[0].length))) { hidden = true; continue; }
      if (outside) {
        if (open >= 0 && at > open) every.add(line);
        continue;
      }
      let start = line;
      while (statements.continued.has(start) && start > 1) start--;
      const head = cleanLines[start - 1];
      const plain = (statements.starts.has(start) || (statements.controlled.has(start) && start === line && !/^\s*(if|switch)\b/.test(head)))
        && !/^\s*(for|while|do)\b/.test(head) && !text.slice(0, at).includes(';') && (start === line || !head.includes(';'));
      if (plain) before.add(start);
      else every.add(owner);
    }
    for (const ch of text) {
      if (ch === '{') depth++;
      else if (ch === '}') depth = Math.max(0, depth - 1);
    }
  });
  // 함수의 주소를 넘기거나 매크로에 넣으면 어디서 불리는지 글만으로 알 수 없다.
  return { before, every: hidden ? owners : every };
}
