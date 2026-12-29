import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult, TraceStep } from '../types/trace';
import { sharingCode, type memoryExamples } from './memory';

export type PracticeRunner = (language: Language, code: string) => Promise<TraceResult | undefined>;
type Stage = 'write' | 'allocate' | 'split' | 'return';

export interface Question {
  stage: Stage;
  line: number;
  labels: string[];
  relation: string;
  reason: string;
}

export function predictionLesson(language: Language, example: typeof memoryExamples[number], variant: boolean) {
  const py = language === 'python';
  const returning = example.id === 'return';
  const extra = variant && !returning;
  const [initial, first, last] = extra ? [7, 15, 15] : [10, 12, 20];
  const code = extra ? sharingCode(initial, first, last)[language] : example[language];
  const lines = code.split('\n');
  const questions: Question[] = [];
  function add(stage: Stage, statement: string, reason: string) {
    // 응용 문제의 C17에서는 같은 대입문이 두 번 나온다. 이전 문제 다음부터 찾는다.
    const start = questions.at(-1)?.line ?? 0;
    const line = lines.findIndex((s, i) => i >= start && s.trim() === statement) + 1;
    questions.push({
      stage, line, reason,
      labels: returning ? [py ? 'saved["value"]' : '*saved'] : py ? ['a[0]', 'b[0]'] : ['*a', '*b'],
      relation: returning ? '반환 전 box와 반환 후 saved' : 'a와 b',
    });
  }
  if (returning) {
    add('return', py ? 'saved = make()' : 'int *saved = make();', py
      ? '함수의 지역 이름 box가 사라져도 saved가 반환된 딕셔너리를 계속 참조합니다.'
      : '지역 포인터 box의 수명이 끝나도 반환한 주소의 동적 할당은 free 전까지 유지됩니다.');
  } else {
    add('write', py ? `b[0] = ${first}` : `*b = ${first};`, py
      ? 'b = a로 같은 리스트를 참조합니다. b로 원소를 바꾸면 a에서도 바뀐 값이 보입니다.'
      : 'b에 a의 주소를 복사했습니다. *b에 쓰면 *a로 읽는 값도 바뀝니다.');
    if (!py) add('allocate', 'b = calloc(1, sizeof(int));',
      'calloc으로 새로 확보한 int의 값은 0입니다. a는 처음 할당을 계속 가리킵니다.');
    add('split', py ? `b = [${last}]` : `*b = ${last};`, (py
      ? 'b에 새 리스트를 대입했습니다. a는 원래 리스트를 참조합니다.'
      : 'b는 두 번째 할당을 가리킵니다. *b에 써도 첫 번째 할당의 값은 유지됩니다.')
      + (extra ? ' 두 값이 같아도 대상은 다릅니다.' : ''));
  }
  return { language, code, questions, choices: returning ? [0, 1, 42] : [...new Set([0, initial, first, last])] };
}

export type Lesson = ReturnType<typeof predictionLesson>;
interface Target { id: string; value: number }
export interface Observation {
  targets: [Target, Target];
  values: number[];
  same: boolean;
  line: number;
}

function readTarget(step: TraceStep, name: string, py: boolean): Target | undefined {
  const vars = py && name !== 'box' ? step.globals : step.frames.at(-1)?.locals;
  const ref = vars?.find(v => v.name === name)?.value;
  const address = ref?.targetAddress;
  if (!address || step.memoryLimited) return;
  const blocks = step.heap.filter(h => h.address === address);
  const block = blocks[0];
  if (blocks.length !== 1 || block.freed || block.uncertain) return;
  const dict = py && (name === 'box' || name === 'saved');
  const value = dict ? block.fields?.value?.raw : block.items?.[0]?.raw;
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return;
  if (py) return {id: address, value};
  if (!block.allocationId || ref.kind !== 'pointer') return;
  return {id: '할당 #' + block.allocationId, value};
}

// 내장 예제는 각 문장을 한 번만 실행한다. 실행 전 기록인 Python은 다음 행에서 읽는다.
export function observePrediction(lesson: Lesson, question: Question, trace: TraceResult): Observation | undefined {
  if (!trace.ok || trace.exitCode !== 0 || trace.terminatedReason || trace.truncated ||
      !trace.isRealExecution || trace.language !== lesson.language || !question.line) return;
  const py = trace.language === 'python';
  const line = question.line + (py ? 1 : 0);
  const hits = trace.steps.filter(s => s.event === 'line' && s.line === line &&
    s.functionName === (py ? '<전역>' : 'main'));
  if (hits.length !== 1) return;
  const step = hits[0];
  const returning = question.stage === 'return';
  const before = returning
    ? trace.steps.find(s => s.event === 'return' && s.functionName === 'make' && s.index < step.index)
    : step;
  if (!before) return;
  const a = readTarget(before, returning ? 'box' : 'a', py);
  const b = readTarget(step, returning ? 'saved' : 'b', py);
  if (!a || !b) return;
  return {targets:[a,b], values:returning ? [b.value] : [a.value,b.value], same:a.id === b.id, line};
}

export function comparePrediction(actual: Observation, values: number[], same: boolean) {
  const matches = actual.values.map((v, i) => v === values[i]);
  const relation = same === actual.same;
  return { matches, relation, correct: relation && matches.every(Boolean) && values.length === matches.length };
}
