import type { StudyLanguage as Language } from '../types/ide';

export function sharingCode(initial: number, first: number, last: number) {
  return {
    python: `a = [${initial}]
b = a
b[0] = ${first}
b = [${last}]
print(a[0], b[0])
del a
del b
`,
    c: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = calloc(1, sizeof(int));
    if (!a) return 1;
    *a = ${initial};
    int *b = a;
    *b = ${first};
    b = calloc(1, sizeof(int));
    if (!b) { free(a); return 1; }
    *b = ${last};
    printf("%d %d\\n", *a, *b);
    free(a);
    a = NULL;
    free(b);
    b = NULL;
    return 0;
}
`,
  };
}

export const memoryExamples = [
  {
    id: 'share',
    title: '공유와 재대입',
    question: 'b를 통해 12를 쓴 다음 b에 새 대상을 연결합니다. a에 남은 값은 얼마일까요?',
    ...sharingCode(10, 12, 20),
    answer: '12와 20이 출력됩니다. 처음에는 둘이 같은 대상을 가리킵니다. b에 새 대상을 연결해도 a는 처음 대상을 가리킵니다. Python의 del은 이름을 지우고 C17의 free는 할당의 수명을 끝냅니다.',
  },
  {
    id: 'return',
    title: '함수가 끝난 뒤',
    question: 'make의 지역 이름 box가 사라진 뒤에도 42를 읽을 수 있는 이유는 무엇일까요?',
    python: `def make():
    box = {"value": 42}
    return box

saved = make()
print(saved["value"])
del saved
`,
    c: `#include <stdio.h>
#include <stdlib.h>

int *make(void) {
    int *box = calloc(1, sizeof(int));
    if (box) {
        *box = 42;
    }
    return box;
}

int main(void) {
    int *saved = make();
    if (!saved) return 1;
    printf("%d\\n", *saved);
    free(saved);
    saved = NULL;
    return 0;
}
`,
    answer: 'Python에서는 saved가 반환된 딕셔너리를 참조합니다. C17에서는 지역 포인터 box의 수명이 끝나도 동적 할당은 free까지 유지됩니다. 호출 전후에 객체 ID 또는 할당 번호가 같은지 확인하세요.',
  },
];

// 이전 실습을 편집한 경우에도 원본 파일을 교체하지 않는다.
export function memoryFilename(id: string, lang: Language, names: string[]) {
  const stem = 'memory-' + id;
  const ext = lang === 'python' ? '.py' : '.c';
  const used = new Set(names);
  let i = 1;
  while (used.has(stem + (i === 1 ? '' : '-' + i) + ext)) ++i;
  return stem + (i === 1 ? '' : '-' + i) + ext;
}
