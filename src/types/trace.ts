import type { ExecutionResult, Language } from './ide';

export type TraceValueKind =
  | 'primitive'
  | 'array'
  | 'object'
  | 'pointer'
  | 'struct'
  | 'null'
  | 'string';

/** 딕셔너리의 키 순서와 자료형을 보존한다. field로 기존 fields에서 값을 찾는다. */
export interface DictKey {
  id: string;
  label: string;
  field: string;
}

export interface TraceValue {
  kind: TraceValueKind;
  type: string;
  display: string;
  /** 원시값 또는 숫자 배열 등 */
  raw?: unknown;
  /** 배열/리스트 요소들 */
  items?: TraceValue[];
  /** Python 리스트와 deque의 실제 길이. items에는 앞 40개까지만 담는다. */
  listLength?: number;
  /** Python deque의 선택적 최대 길이 */
  maxLength?: number;
  /** C 2차원 배열의 전체 크기. items에는 표시 범위만 들어간다. */
  matrix?: { rows: number; columns: number; elementBytes: number };
  /** 구조체/딕셔너리/객체 필드 */
  fields?: Record<string, TraceValue>;
  dictKeys?: DictKey[];
  dictSize?: number;
  /** C의 선언과 함께 초기화된 구조체를 힙 할당과 구별한다. */
  localNode?: HeapBlock;
  /** 변수 자신의 메모리 주소 (C) 또는 객체 ID (Python) */
  address?: string;
  /** 포인터/참조가 가리키는 대상 주소 또는 ID */
  targetAddress?: string | null;
}

export interface TraceVariable {
  name: string;
  value: TraceValue;
  changed?: boolean;
  previousDisplay?: string;
  /** 같은 이름의 리스트 참조와 원소 변경을 구별하기 위한 실행 중 정보 */
  listBinding?: 'new' | 'rebound' | 'released';
  dictBinding?: 'new' | 'rebound' | 'released';
  /** C 추적에서 이 변수가 처음 기록된 단계. 같은 이름과 주소를 재사용하는 새 선언을 구분한다. */
  firstSeenStep?: number;
}

export interface TraceFrame {
  id: string;
  functionName: string;
  line: number;
  locals: TraceVariable[];
  /** 호출 이벤트에만 기록한 매개변수 이름. 값은 그 시점의 locals에 있다. */
  parameterNames?: string[];
  /** 같은 이름을 쓰는 서로 다른 함수를 구분하는 정의 위치 */
  definitionLine?: number;
  exitKind?: 'exception' | 'yield';
  returnValue?: TraceValue;
  isNew?: boolean;
  isReturning?: boolean;
}

export interface HeapBlock {
  address: string;
  label: string;
  sizeBytes?: number;
  freed?: boolean;
  uncertain?: boolean;
  kind: 'array' | 'struct' | 'object' | 'buffer';
  typeName?: string;
  items?: TraceValue[];
  fields?: Record<string, TraceValue>;
  dictKeys?: DictKey[];
  dictSize?: number;
  /** 연결 리스트/트리 노드 자동 감지용 */
  treeNode?: boolean;
  linkKind?: 'single' | 'double';
  /** C17의 할당 번호. 같은 주소의 재할당도 새 번호로 구분한다. */
  allocationId?: number;
  nextAddress?: string | null;
  prevAddress?: string | null;
  leftAddress?: string | null;
  rightAddress?: string | null;
  valueDisplay?: string;
}

/** 직전 기록 뒤 실제로 일어난 C17 할당·해제. previous는 재할당 전의 번호다. */
export interface MemoryEvent {
  op: 'malloc' | 'calloc' | 'realloc' | 'free' | 'unknown' | 'retained';
  id: number;
  previous: number;
  line: number;
  address: string;
  size: number;
}

export interface TraceStep {
  memoryEvents?: MemoryEvent[];
  memoryLimited?: boolean;
  index: number;
  line: number;
  event: 'line' | 'call' | 'return' | 'exception' | 'alloc' | 'free';
  functionName: string;
  description: string;
  frames: TraceFrame[];
  globals: TraceVariable[];
  heap: HeapBlock[];
  stdout: string;
  stderr?: string;
  /** 중단점 실행에서 열려 있던 호출의 수. frames에는 맨 바깥과 최근 40개까지만 담는다. */
  depth?: number;
}

export interface BreakCheck {
  line: number;
  /** 이 줄에 도달해 조건을 검사한 횟수 */
  passed: number;
  /** 그중 조건을 계산하지 못한 횟수 */
  failed: number;
  /** 계산하지 못한 까닭. passed가 0이면 조건을 아예 적용하지 못했다. */
  problem?: string;
}

export interface BreakpointRun {
  lines: number[];
  /** 상태를 기록할 수 있는 줄. 빈 줄이나 주석, 닫는 괄호 등은 없다. */
  breakable: number[];
  /** 기록 한도에 닿아 프로그램을 중간에 끝냈다. */
  stopped: boolean;
  /** 조건을 붙인 줄과 그 조건 */
  conditions?: Record<number, string>;
  /** 조건을 검사한 결과. 멈춘 횟수는 steps에서 센다. */
  checks?: BreakCheck[];
}

export interface TraceResult extends Partial<Pick<ExecutionResult,
  'compiled' | 'exitCode' | 'terminatedReason' | 'diagnostics' | 'truncatedOutput' | 'stdoutTruncated' | 'linked' | 'startedIn' | 'figures' | 'skippedFigures'>> {
  language: Language;
  ok: boolean;
  /** 실제 실행 추적 여부 (학습용 애니메이션과 명확히 구분) */
  isRealExecution: true;
  steps: TraceStep[];
  truncated?: boolean;
  maxSteps?: number;
  stdout: string;
  stderr: string;
  compileOutput?: string;
  preparationTimeMs?: number;
  compileTimeMs?: number;
  executionTimeMs: number;
  /** 중단점 실행에서만 있다. steps는 멈춘 때의 상태만 담는다. */
  breakpoints?: BreakpointRun;
  warnings: string[];
  unsupportedNotes?: string[];
  errorMessage?: string;
}
