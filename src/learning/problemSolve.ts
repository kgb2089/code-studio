import { extensionOf, languageName, languageOf, shownLanguages } from '../engines/languages';
import type { FileNode, Language, TestCase } from '../types/ide';
import { loadedProblems } from './topicProblems';
import { problemBank, type CodingProblem } from './problemBank';

// 입력 모양만 기록한다. 시작 코드와 읽기 규칙은 여기서 언어마다 만든다.
interface Part {
  name: string;
  /** 한 줄에 놓인 값의 개수 또는 줄 수를 담은 변수 */
  count: string;
  max: number;
  /** 줄마다 여러 값이 있을 때의 열. 숫자가 아니면 열 수를 담은 변수 이름이다. */
  cols?: number | string;
  maxCols?: number;
  /** 열의 뜻을 시작 코드에 적는다. */
  label?: string;
}
export interface Shape {
  head: string[];
  parts: Part[];
  text?: { name: string; max: number };
  /** 낱말을 두 줄에 하나씩 읽을 때 */
  texts?: { name: string; max: number }[];
  output: 'one' | 'line' | 'lines';
}

const list = (name: string, max: number, ...head: string[]): Pick<Shape, 'head' | 'parts'> =>
  ({ head: head.length ? head : ['n'], parts: [{ name, count: 'n', max }] });
const rows = (name: string, count: string, max: number, label: string): Part =>
  ({ name, count, max, cols: label.split(', ').length, label });
const text = (max: number, output: Shape['output'] = 'one'): Shape =>
  ({ head: [], parts: [], text: { name: 's', max }, output });
const graph: Shape = { head: ['n', 'm'], parts: [rows('edges', 'm', 4950, '한쪽 정점, 다른 쪽 정점')], output: 'one' };

const shapes: Record<string, Shape> = {
  'CS-101': { ...list('temps', 1000), output: 'one' },
  'CS-102': text(1000),
  'CS-103': { ...list('cards', 1000), output: 'line' },
  'CS-104': { ...list('people', 1000, 'n', 'k'), output: 'one' },
  'CS-105': { ...list('values', 1000), output: 'one' },
  'CS-106': { ...list('ships', 1000, 'n', 'x'), output: 'one' },
  'CS-107': graph,
  'CS-108': { head: ['a', 'b', 'n'], parts: [], output: 'one' },
  'CS-201': { ...list('light', 10000, 'n', 'k'), output: 'line' },
  'CS-202': text(1000),
  'CS-203': { ...list('records', 10000), output: 'line' },
  'CS-204': { ...list('times', 100), output: 'line' },
  'CS-205': { head: ['n'], parts: [rows('photos', 'n', 1000, '점수, 촬영 시각')], output: 'line' },
  'CS-206': { head: ['n', 'q'], parts: [
    { name: 'times', count: 'n', max: 10000 }, rows('queries', 'q', 10000, 'L, R'),
  ], output: 'lines' },
  'CS-207': graph,
  'CS-208': { ...list('light', 10000), output: 'one' },
  'CS-301': { ...list('records', 100000), output: 'one' },
  'CS-302': text(10000, 'line'),
  'CS-303': { ...list('waves', 100000), output: 'line' },
  'CS-304': { head: ['n', 'k'], parts: [rows('books', 'n', 10000, '도착 시각, 처리 시간')], output: 'line' },
  'CS-305': { head: ['n'], parts: [rows('spans', 'n', 10000, '시작 시각, 종료 시각')], output: 'one' },
  'CS-306': { ...list('weights', 10000, 'n', 'k'), output: 'one' },
  'CS-307': { head: ['n', 'm'], parts: [rows('links', 'm', 1000, '출발점, 도착점, 소요 시간')], output: 'one' },
  'CS-308': { head: ['r', 'c'], parts: [{ name: 'grid', count: 'r', max: 100, cols: 'c', maxCols: 100 }], output: 'one' },
};

export const languageLabel = languageName;
export const otherLanguages = (lang: Language): Language[] => shownLanguages.filter(each => each !== lang);

/** 풀이를 적을 자리. 시작 코드마다 한 번만 나온다. */
export const solveHere = '여기에 풀이를 작성하세요.';

/** 직접 만든 문제는 입력 모양을 알 수 없어 풀이 자리만 만든다. */
const ownStarter = ({ id, title }: CodingProblem, lang: Language) => lang === 'javascript'
  ? `// ${id} · ${title}\nconst lines = require('fs').readFileSync(0, 'utf8').split('\\n');\n\n// ${solveHere} 답은 console.log()로 출력합니다.\n`
  : lang === 'python'
  ? `# ${id} · ${title}\n\n# ${solveHere} 답은 print()로 출력합니다.\n`
  : `// ${id} · ${title}\n#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    // ${solveHere} 답은 printf()로 출력합니다.\n\n    return 0;\n}\n`;

export function starterCode(problem: CodingProblem, lang: Language): string {
  if (problem.own) return ownStarter(problem, lang);
  const shape = problem.pack?.shape ?? shapes[problem.id], { head, parts } = shape;
  const words = shape.texts ?? (shape.text ? [shape.text] : []);
  const out: string[] = [];
  if (lang === 'python') {
    out.push(`# ${problem.id} · ${problem.title}`);
    for (const { name } of words) out.push(`${name} = input()`);
    if (head.length === 1) out.push(`${head[0]} = int(input())`);
    else if (head.length) out.push(`${head.join(', ')} = map(int, input().split())`);
    for (const part of parts) {
      if (part.label) out.push(`# ${part.name}[i] = [${part.label}]`);
      out.push(part.cols === undefined ? `${part.name} = list(map(int, input().split()))`
        : `${part.name} = [list(map(int, input().split())) for _ in range(${part.count})]`);
    }
    out.push('', `# ${solveHere} 답은 print()로 출력합니다.`, '');
    return out.join('\n');
  }
  if (lang === 'javascript') {
    out.push(`// ${problem.id} · ${problem.title}`, "const lines = require('fs').readFileSync(0, 'utf8').split('\\n');");
    let line = 0, rows = '';
    /** 앞에 여러 줄짜리 자료가 있으면 그 줄 수를 더한다. */
    const at = () => rows ? `${line} + ${rows}` : String(line);
    for (const { name } of words) out.push(`const ${name} = lines[${line++}].trim();`);
    if (head.length === 1) out.push(`const ${head[0]} = Number(lines[${line++}]);`);
    else if (head.length) out.push(`const [${head.join(', ')}] = lines[${line++}].split(' ').map(Number);`);
    for (const part of parts) {
      if (part.label) out.push(`// ${part.name}[i] = [${part.label}]`);
      if (part.cols === undefined) { out.push(`const ${part.name} = lines[${at()}].split(' ').map(Number);`); line++; continue; }
      const from = at();
      rows = rows ? `${rows} + ${part.count}` : part.count;
      out.push(`const ${part.name} = lines.slice(${from}, ${at()}).map(line => line.split(' ').map(Number));`);
    }
    out.push('', `// ${solveHere} 답은 console.log()로 출력합니다.`, '');
    return out.join('\n');
  }
  out.push(`// ${problem.id} · ${problem.title}`, '#include <stdio.h>', '#include <stdlib.h>', '');
  if (words.length) out.push(...words.map(({ name, max }) => `char ${name}[${max + 1}];`), '');
  for (const { name, max, cols, maxCols, label } of parts) {
    if (label) out.push(`// ${name}[i] = {${label}}`);
    out.push(`int ${name}[${max}]${cols === undefined ? '' : `[${maxCols ?? cols}]`};`);
  }
  if (parts.length) out.push('');
  out.push('int main(void) {');
  for (const { name, max } of words) out.push(`    scanf("%${max}s", ${name});`);
  if (head.length) {
    out.push(`    int ${head.join(', ')};`,
      `    scanf("${head.map(() => '%d').join(' ')}", ${head.map(v => '&' + v).join(', ')});`);
  }
  for (const { name, count, cols } of parts) {
    out.push(`    for (int i = 0; i < ${count}; i++) {`);
    if (cols === undefined) out.push(`        scanf("%d", &${name}[i]);`);
    else if (typeof cols === 'number') {
      const each = Array.from({ length: cols }, (_, j) => `&${name}[i][${j}]`);
      out.push(`        scanf("${each.map(() => '%d').join(' ')}", ${each.join(', ')});`);
    } else {
      out.push(`        for (int j = 0; j < ${cols}; j++) {`, `            scanf("%d", &${name}[i][j]);`, '        }');
    }
    out.push('    }');
  }
  out.push('', `    // ${solveHere} 답은 printf()로 출력합니다.`, '', '    return 0;', '}', '');
  return out.join('\n');
}

export interface IoRules { input: string[]; output: string[] }

/** 시작 코드가 하는 일을 줄마다 설명한다. */
function jsRules(problem: CodingProblem): IoRules {
  const shape = problem.own ? undefined : problem.pack?.shape ?? shapes[problem.id];
  const input = ["readFileSync(0, 'utf8')로 입력 전체를 읽고 split('\\n')으로 줄마다 나눕니다. lines[0]이 첫 줄입니다."];
  if (!shape) input.push("읽은 값은 글자입니다. 숫자 하나는 Number(lines[0]), 한 줄의 여러 숫자는 lines[0].split(' ').map(Number)로 바꿉니다.");
  else {
    if (shape.text ?? shape.texts) input.push('글자는 lines의 한 줄을 그대로 씁니다. trim()은 줄 끝에 남은 공백을 뺍니다.');
    if (shape.head.length || shape.parts.length) input.push(shape.head.length > 1 || shape.parts.length ? "숫자는 split(' ')으로 나눈 뒤 map(Number)로 바꿉니다. 바꾸지 않고 더하면 글자가 이어 붙습니다." : '숫자 하나는 Number()로 바꿉니다. 바꾸지 않고 더하면 글자가 이어 붙습니다.');
    if (shape.parts.some(part => part.cols !== undefined)) input.push('여러 줄은 slice로 필요한 줄만 잘라 읽습니다. 줄 수가 0이면 빈 배열이 됩니다.');
  }
  const output = !shape ? ['답은 console.log()로 출력합니다. 질문을 보여 주는 prompt의 안내 문구도 출력에 포함됩니다.']
    : [shape.output === 'one' ? '답 하나를 console.log()로 출력합니다.'
      : shape.output === 'line' ? "여러 값은 console.log(a, b)처럼 쓰면 공백 하나로 구분됩니다. 배열은 join(' ')으로 이어서 출력합니다."
        : "답을 배열에 모아 join('\\n')으로 한 번에 출력하거나, 답마다 console.log()를 부릅니다.",
    '배열을 그대로 출력하면 [ 1, 2 ]처럼 괄호와 쉼표가 함께 나옵니다.'];
  if (problem.output.includes('−1')) output.push('−1은 키보드의 빼기 기호로 -1이라고 씁니다.');
  output.push('줄 끝의 공백과 출력 앞뒤의 빈 줄은 채점에서 무시합니다.' + (shape ? ' 그 밖의 공백과 줄바꿈은 같아야 합니다.' : ''));
  return { input, output };
}

export function ioRules(problem: CodingProblem, lang: Language): IoRules {
  if (lang === 'javascript') return jsRules(problem);
  if (problem.own) return lang === 'python' ? {
    input: ['input()은 한 줄을 문자열로 읽습니다. 숫자 하나는 int(input())으로 바꿉니다.', '한 줄의 여러 숫자는 map(int, input().split())으로 읽습니다.'],
    output: ['답은 print()로 출력합니다. input("N: ")의 안내 문구도 출력에 포함됩니다.', '줄 끝의 공백과 출력 앞뒤의 빈 줄은 채점에서 무시합니다.'],
  } : {
    input: ['scanf의 %d는 앞에 있는 공백과 줄바꿈을 건너뛰고 정수 하나를 읽습니다. 변수 앞에 &를 붙입니다.', '큰 배열은 main 밖에 둡니다.'],
    output: ['답은 printf()로 출력하고 끝에 \\n을 붙입니다. 입력을 안내하는 printf도 출력에 포함됩니다.', '줄 끝의 공백과 출력 앞뒤의 빈 줄은 채점에서 무시합니다.'],
  };
  const shape = problem.pack?.shape ?? shapes[problem.id], { head, parts, output } = shape;
  const str = shape.text ?? shape.texts?.[0];
  const python = lang === 'python';
  const repeated = parts.some(p => p.cols !== undefined);
  const input: string[] = [];
  if (str) {
    input.push(python ? 'input()은 한 줄을 문자열로 읽고 줄 끝의 줄바꿈을 뺍니다.'
      : `문자열 끝에 \\0이 붙으므로 최대 길이 ${str.max.toLocaleString('en-US')}보다 한 칸 큰 배열에 읽습니다.`);
    if (head.length) input.push(python ? '다음 줄의 숫자는 int()로 바꿉니다.' : '숫자는 scanf의 %d로 읽고 변수 앞에 &를 붙입니다.');
  } else if (python) {
    input.push(head.length === 1 ? 'input()은 문자열을 돌려줍니다. 숫자 하나는 int(input())으로 바꿉니다.'
      : '한 줄의 여러 숫자는 input().split()으로 나눈 뒤 map(int, ...)으로 바꿉니다.');
  } else {
    input.push('scanf의 %d는 앞에 있는 공백과 줄바꿈을 건너뛰고 정수 하나를 읽습니다. 변수 앞에 &를 붙입니다.');
  }
  if (python && head.length === 1 && parts.some(p => p.cols === undefined)) {
    input.push('다음 줄의 숫자들은 input().split()으로 나누어 리스트에 담습니다.');
  }
  if (repeated) {
    input.push(python ? '여러 줄은 줄 수만큼 input()을 부릅니다. 줄 수가 0이면 더 읽지 않습니다.'
      : '여러 줄은 줄 수만큼 반복해 읽습니다. 줄 수가 0이면 반복하지 않습니다.');
  }
  if (!python && parts.length) {
    input.push('배열은 제약 조건의 최대 크기로 main 밖에 둡니다. 큰 배열을 main 안에 두면 스택 공간이 모자랄 수 있습니다.');
  }

  const result: string[] = [];
  if (output === 'one') {
    result.push(python ? '답 하나를 print()로 출력합니다.' : '답을 printf()로 출력하고 끝에 \\n을 붙입니다.');
  } else if (output === 'line') {
    result.push(python ? '여러 값은 print(a, b)처럼 쓰면 공백 하나로 구분됩니다. 리스트는 print(*리스트)로 펼칩니다.'
      : '여러 값은 공백 하나로 구분해 한 줄에 출력합니다. 두 번째 값부터 앞에 공백을 붙이면 됩니다.');
  } else {
    result.push(python ? '답마다 print()를 한 번씩 불러 줄을 나눕니다.' : '답마다 끝에 \\n을 붙여 줄을 나눕니다.');
  }
  result.push(python ? '답만 출력하세요. input("N: ")의 안내 문구도 출력에 포함됩니다.'
    : '답만 출력하세요. 입력을 안내하는 printf도 출력에 포함됩니다.');
  if (problem.output.includes('−1')) result.push('−1은 키보드의 빼기 기호로 -1이라고 씁니다.');
  result.push('줄 끝의 공백과 출력 앞뒤의 빈 줄은 채점에서 무시합니다. 그 밖의 공백과 줄바꿈은 같아야 합니다.');
  return { input, output: result };
}

export const solutionName = (id: string, lang: Language) => id + extensionOf(lang);

/** CS-101.py, CS-101.js와 CS-101_다른풀이.py를 같은 문제의 풀이로 본다. 별도 기록을 저장하지 않는다. */
export function problemOfFile(name: string, own: readonly CodingProblem[] = []): { problem: CodingProblem; language: Language } | undefined {
  const match = /^(CS-\d{3}|[A-Z]{2}-\d{4})(?:_.*)?\.(?:py|c|js)$/.exec(name);
  const problem = match && [...problemBank, ...loadedProblems(), ...own].find(p => p.id === match[1]);
  return problem ? { problem, language: languageOf(name)! } : undefined;
}

/** 이어서 풀 파일. 현재 프로젝트, 최근 수정 순으로 고르며 이름이 정확히 같은 파일만 찾는다. */
export function findSolution(files: readonly FileNode[], activeProjectId: string, id: string, lang: Language) {
  return findNamed(files, activeProjectId, solutionName(id, lang));
}

export function findNamed(files: readonly FileNode[], activeProjectId: string, name: string) {
  return files.filter(f => f.type === 'file' && f.name === name).sort((a, b) =>
    Number(b.projectId === activeProjectId) - Number(a.projectId === activeProjectId) || b.updatedAt - a.updatedAt)[0];
}

/** 맨 위에 있는 같은 이름의 폴더. 현재 프로젝트를 먼저 본다. */
export function findFolder(files: readonly FileNode[], activeProjectId: string, name: string) {
  return files.filter(f => f.type === 'folder' && f.parentId === null && f.name === name).sort((a, b) =>
    Number(b.projectId === activeProjectId) - Number(a.projectId === activeProjectId) || b.updatedAt - a.updatedAt)[0];
}

export const sampleCases = (problem: CodingProblem): TestCase[] => problem.samples.map((sample, i) => ({
  id: `${problem.id}-${i + 1}`, name: `예시 ${i + 1}`, input: sample.input, expectedOutput: sample.output,
}));
