import type { StudyLanguage as Language } from '../types/ide';
import type { AlgoStep } from '../types/learning';

export function recursionInput(raw: string) {
  const match = /^(?:(fib|factorial|fact)\s+)?([0-7])$/i.exec(raw.trim());
  if (!match) return null;
  return { fib: match[1]?.toLowerCase() === 'fib', n: Number(match[2]) };
}

export const recursionHint = '0~7 사이 정수를 입력하세요. 예를 들어 4는 팩토리얼, fib 4는 피보나치입니다.';

export function fibDefinition(lang: Language) {
  return lang === 'python' ? `def fib(n):
    if n <= 1:
        return n
    # 첫 번째 결과를 저장한 뒤 두 번째 가지로 내려갑니다.
    left = fib(n - 1)
    right = fib(n - 2)
    return left + right` : `int fib(int n) {
    if (n <= 1) return n;
    // 두 호출의 실행 순서를 명시합니다.
    int left = fib(n - 1);
    int right = fib(n - 2);
    return left + right;
}`;
}

export function recursionCode(raw: string, lang: Language) {
  const input = recursionInput(raw);
  if (!input) return '';
  const { fib, n } = input;
  if (fib) return lang === 'python' ? `${fibDefinition(lang)}

print("최종 결과:", fib(${n}))
` : `#include <stdio.h>

${fibDefinition(lang)}

int main(void) {
    printf("최종 결과: %d\\n", fib(${n}));
    return 0;
}
`;
  return lang === 'python' ? `def factorial(n):
    print(f"호출: factorial({n})")
    if n <= 1:
        print(f"종료 조건 도달: factorial({n}) = 1")
        return 1
    res = n * factorial(n - 1)
    print(f"반환: factorial({n}) = {res}")
    return res

print("최종 결과:", factorial(${n}))
` : `#include <stdio.h>

int factorial(int n) {
    printf("호출: factorial(%d)\\n", n);
    if (n <= 1) return 1;
    int res = n * factorial(n - 1);
    printf("반환: factorial(%d) = %d\\n", n, res);
    return res;
}

int main(void) {
    printf("최종 결과: %d\\n", factorial(${n}));
    return 0;
}
`;
}

export interface DemoFrame {
  id: number;
  label: string;
  status: 'calling' | 'base' | 'returning';
  left?: number;
  right?: number;
  result?: number;
}

export function genRecursionSteps(raw: string): AlgoStep[] {
  const input = recursionInput(raw);
  if (!input) return [{ stepNumber: 0, description: recursionHint, state: { invalid: true } }];
  const { fib, n } = input;
  const name = fib ? 'fib' : 'factorial';
  const stack: DemoFrame[] = [];
  const steps: AlgoStep[] = [];
  const returned: number[] = [];
  let calls = 0;
  function emit(description: string, finalResult?: number) {
    steps.push({ stepNumber: steps.length, description,
      state: { frames: stack.map(f => ({...f})), calls, returned: [...returned], finalResult } });
  }
  function visit(k: number): number {
    const frame: DemoFrame = {
      id: ++calls, label: `${name}(${k})`, status: k <= 1 ? 'base' : 'calling',
    };
    stack.push(frame);
    const here = `#${frame.id} ${frame.label}`;
    let result: number;
    if (k <= 1) {
      result = fib ? k : 1;
      emit(`${here} · 기저 조건 n ≤ 1을 만족합니다. 더 호출하지 않고 ${fib ? 'n' : '1'}을 반환합니다.`);
    } else {
      emit(`${here} · n = ${k}을 기억한 채 ${name}(${k - 1})을 먼저 호출합니다.`);
      const sub = visit(k - 1);
      if (fib) {
        frame.left = sub;
        emit(`${here} · left = ${sub}을 보관하고 두 번째 가지 fib(${k - 2})를 호출합니다.`);
        frame.right = visit(k - 2);
        result = sub + frame.right;
      } else {
        result = k * sub;
      }
    }
    frame.status = 'returning';
    frame.result = result;
    returned.push(frame.id);
    const expression = k <= 1 ? '' : fib ? `${frame.left} + ${frame.right} = ` : `${k} × ${result / k} = `;
    emit(`${here} · ${expression}${result} 반환${stack.length > 1 ? ' → #' + stack.at(-2)!.id : ''}`);
    stack.pop();
    return result;
  }
  const result = visit(n);
  emit(`${name}(${n}) = ${result} · ${calls}번의 호출이 모두 반환되어 스택이 비었습니다.`, result);
  return steps;
}
