import { problemId, type Mistake, type Notebook, type Problem } from './review';
import { variables } from './fibUpdatePrediction';

export const concepts = {
  value: ['메모리 · 저장된 값', '대입이 끝난 뒤 각 이름이나 포인터로 읽을 값을 따로 적어 보세요.'],
  reference: ['메모리 · 같은 대상인지 구별', '값이 같아도 대상은 다를 수 있어요. 각 변수가 가리키는 곳을 선으로 연결해 보세요.'],
  argument: ['팩토리얼 · 진입 인자', '첫 호출부터 기저 조건까지 n이 어떻게 줄어드는지 적어 보세요.'],
  result: ['팩토리얼 · 반환값', '기저 조건에서 출발해 호출을 거슬러 올라가며 곱해 보세요.'],
  parent: ['피보나치 · 부모 호출', '새 호출이 시작될 때 어느 호출에서 기다리고 있는지 번호를 표시하세요.'],
  order: ['피보나치 · 복귀 순번', '왼쪽과 오른쪽 호출이 모두 끝난 뒤 부모 호출에 복귀 순번을 매겨 보세요.'],
  total: ['피보나치 · 임시 합 total', '변수를 바꾸기 전의 prev와 curr를 먼저 더해 보세요.'],
  prev: ['피보나치 · 갱신 후 prev', '갱신 직전의 curr가 다음 단계에서 어디로 옮겨지는지 따라가 보세요.'],
  curr: ['피보나치 · 갱신 후 curr', '미리 계산해 둔 합이 어느 변수에 들어가는지 확인하세요.'],
  choice: ['배낭 · 물건 선택', '남은 용량을 확인한 뒤 담을 때와 담지 않을 때의 가치를 비교하세요. 동점이면 담지 않습니다.'],
};
type Concept = keyof typeof concepts;

// 40단계가 저장하는 답의 순서를 따른다. 문구나 언어에 의존하지 않는다.
function conceptAt(problem: Problem, index: number, length: number): Concept {
  switch (problem.kind) {
    case 'memory': return index === length - 1 ? 'reference' : 'value';
    case 'factorial': return index % 2 ? 'result' : 'argument';
    case 'fib': return index % 2 ? 'order' : 'parent';
    case 'update': return variables[index];
    case 'bag': return 'choice';
  }
}

function missedConcepts(note: Mistake) {
  const found = new Set<Concept>();
  note.missed.forEach((missed, i) => {
    if (missed) found.add(conceptAt(note.problem, i, note.missed.length));
  });
  return [...found];
}

export function reviewPlan(book: Notebook) {
  // readNotebook과 gradeNote가 문제 ID의 유일성을 보장한다.
  const open = book.entries.filter(note => !note.solvedAt).map(note => ({
    note, id: problemId(note.problem), missed: missedConcepts(note),
  }));
  const counts = new Map<Concept, number>();
  for (const { missed } of open) {
    // 한 문제의 여러 칸, 누적 오답 횟수는 반복 개념의 근거를 늘리지 않는다.
    for (const key of missed) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const frequency = (key: Concept) => counts.get(key)!;
  const repeated = [...counts].filter(([, n]) => n >= 2)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b));

  // 한 문제가 여러 개념에 걸칠 수 있다. 먼저 개념별로 한 문제씩, 남는 자리는
  // 같은 우선순위로 채운다. 같은 문제를 두 번 추천하지 않는다.
  const ranked = open.flatMap(item => item.missed.map(focus => ({
    ...item, focus, problems: frequency(focus),
  }))).sort((a, b) => b.problems - a.problems || b.note.count - a.note.count ||
    b.note.wrongAt - a.note.wrongAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const picks: typeof ranked = [];
  const covered = new Set<Concept>();
  const selected = new Set<string>();
  for (const diversify of [true, false]) {
    for (const item of ranked) {
      if (picks.length === 3) break;
      if (selected.has(item.id) || (diversify && covered.has(item.focus))) continue;
      picks.push(item);
      covered.add(item.focus);
      selected.add(item.id);
    }
  }
  return { open: open.length, repeated, picks };
}
