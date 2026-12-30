import type { StudyLanguage as Language } from '../../types/ide';

/** 이론에서 말하는 늘어나는 모양 */
export interface Growth { id: string; label: string; of(n: number): number; about: string }
const growth = (id: string, label: string, about: string, of: Growth['of']): Growth => ({ id, label, about, of });
const factorial = (n: number): number => n < 2 ? 1 : n * factorial(n - 1);
export const growths = {
  one: growth('one', '1', 'N이 커져도 거의 그대로입니다.', () => 1),
  log: growth('log', 'log n', 'N이 두 배가 될 때마다 조금씩, 같은 만큼 늘어납니다.', n => Math.log2(n)),
  line: growth('line', 'n', 'N이 두 배가 되면 횟수도 두 배가 됩니다.', n => n),
  nlog: growth('nlog', 'n log n', 'N이 두 배가 되면 두 배보다 조금 더 늘어납니다.', n => n * Math.log2(n)),
  square: growth('square', 'n²', 'N이 두 배가 되면 네 배가 됩니다.', n => n * n),
  cube: growth('cube', 'n³', 'N이 두 배가 되면 여덟 배가 됩니다.', n => n ** 3),
  fib: growth('fib', '1.618ⁿ', 'N이 하나 늘 때마다 약 1.6배가 됩니다.', n => ((1 + Math.sqrt(5)) / 2) ** n),
  double: growth('double', '2ⁿ', 'N이 하나 늘 때마다 두 배가 됩니다.', n => 2 ** n),
  subsets: growth('subsets', 'n·2ⁿ', 'N이 하나 늘 때마다 두 배보다 조금 더 늘어납니다.', n => n * 2 ** n),
  paths: growth('paths', '4ⁿ', 'N이 하나 늘 때마다 네 배에 가까워집니다.', n => 4 ** n),
  factorial: growth('factorial', 'n!', 'N이 하나 늘 때마다 그 N만큼 곱해집니다.', factorial),
} as const;
export type GrowthId = keyof typeof growths;

export interface Metric { id: string; label: string; what: string }
export interface Variant {
  id: string;
  label: string;
  note: string;
  /** 세는 것마다의 이론. 간단한 식이 없으면 비운다. */
  growth: readonly (GrowthId | undefined)[];
}
export interface Efficiency {
  topicId: string;
  title: string;
  /** N이 무엇인지 */
  size: string;
  sizes: readonly number[];
  metrics: readonly Metric[];
  /** 최대 넷. 색은 이 순서로 고정한다. */
  variants: readonly Variant[];
  /** 그래프를 보고 알아 둘 점 */
  lesson: readonly string[];
  /** 같은 입력으로 견줄 수 있는 주제끼리 같은 이름을 쓴다. */
  group?: string;
  /** 세는 것마다의 횟수 */
  count(variant: string, n: number): number[];
  code(lang: Language): string;
}

/** 크기를 키우며 같은 일을 되풀이하는 프로그램. 본문은 run(입력, n)을 정의한다. */
export function program(lang: Language, { variants, sizes, metrics }: Pick<Efficiency, 'variants' | 'sizes' | 'metrics'>, body: string, start: readonly number[], include = ''): string {
  const names = metrics.map(metric => metric.id), about = `출력 순서 · 입력, N, ${metrics.map(metric => metric.label).join(', ')}`;
  if (lang === 'python') return `# ${about}
${names.join(', ')} = ${names.map(() => 0).join(', ')}


${body.trim()}


for kind in (${variants.map(({ id }) => `"${id}"`).join(', ')}):
    for n in (${sizes.join(', ')}):
        ${names.join(', ')} = ${start.join(', ')}
        run(kind, n)
        print(kind, n, ${names.join(', ')})
`;
  return `#include <stdio.h>
${include}
// ${about}
int ${names.join(', ')};
enum { ${variants.map(({ id }) => id.toUpperCase()).join(', ')} };

${body.trim()}

int main(void) {
    const char *names[] = {${variants.map(({ id }) => `"${id}"`).join(', ')}};
    int sizes[] = {${sizes.join(', ')}};
    for (int kind = 0; kind < ${variants.length}; kind++) {
        for (int i = 0; i < ${sizes.length}; i++) {
${names.map((name, i) => `            ${name} = ${start[i]};`).join('\n')}
            run(kind, sizes[i]);
            printf("%s %d ${names.map(() => '%d').join(' ')}\\n", names[kind], sizes[i], ${names.join(', ')});
        }
    }
    return 0;
}
`;
}
/** 프로그램이 출력해야 하는 줄 */
export const expectedLines = (item: Efficiency) =>
  item.variants.flatMap(({ id }) => item.sizes.map(n => [id, n, ...item.count(id, n)].join(' ')));

/** 세 언어에서 같은 순서를 만드는 난수 */
export function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  let seed = n;
  for (let i = n - 1; i > 0; i--) {
    seed = seed * 16807 % 2147483647;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const spaceMetric: Metric = { id: 'space', label: '추가 공간', what: '입력 말고 더 쓴 칸이 가장 많았을 때의 수입니다. 겹쳐 불린 함수도 하나를 한 칸으로 셉니다. 변수 몇 개만 쓰면 N과 상관없이 1로 적습니다.' };
