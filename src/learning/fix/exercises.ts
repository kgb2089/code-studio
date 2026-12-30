import type { Language } from '../../types/ide';
import type { Level } from '../problemBank';

/*
 * 틀린 풀이. 예시 풀이의 한 곳을 바꾸어 만들므로 문제, 예시와 숨겨진 테스트는 문제은행의 것을 그대로 쓴다.
 * 바꾼 풀이는 예시를 모두 통과하고, 숨겨진 테스트에서는 하나 이상 틀려야 한다. tests/fix-exercises.test.ts가 세 언어로 확인한다.
 */
export const mistakes = ['처음과 끝', '같은 값', '빠진 경우', '잘못된 기준', '값 바꾸기', '일의 순서', '처음 값'] as const;
export type Mistake = typeof mistakes[number];
/** 예시 풀이의 앞쪽 글을 뒤쪽 글로 바꾼다. 뒤쪽이 비어 있으면 그 줄을 지운다. */
export type Edit = readonly [right: string, wrong: string];
export interface FixExercise {
  /** 문제은행의 문제 번호. 한 문제에 틀린 풀이는 하나다. */
  id: string;
  topicId: string;
  level: Level;
  title: string;
  mistake: Mistake;
  /** 어떤 입력을 만들어 볼지 알려 주는 말 */
  look: string;
  /** 맨 앞이 틀린 까닭이다. 화면에서는 자리를 섞는다. */
  causes: readonly [string, string, string];
  why: string;
  edits: Readonly<Record<Language, readonly Edit[]>>;
}
const code = String.raw;

export const fixExercises: readonly FixExercise[] = [
  {
    id: 'CS-101', topicId: 'ds-array', level: '입문', title: '옥상 정원의 첫 서리', mistake: '처음과 끝',
    look: '첫날에 답이 있는 기록을 만들어 실행해 보세요.',
    causes: ['첫날을 살펴보지 않는다', '영하인 날을 찾은 뒤에도 멈추지 않는다', '0도를 영하로 센다'],
    why: '반복을 둘째 날부터 시작해 첫날의 기온을 한 번도 보지 않았습니다. 첫날부터 영하인 기록에서 틀립니다.',
    edits: {
      python: [[code`enumerate(temps, 1)`, code`enumerate(temps[1:], 2)`]],
      c: [[code`for (int i = 0; i < n; i++) {
        if (temps[i] < 0) {`, code`for (int i = 1; i < n; i++) {
        if (temps[i] < 0) {`]],
      javascript: [[code`let i = 0; i < n`, code`let i = 1; i < n`]],
    },
  },
  {
    id: 'DS-0105', topicId: 'ds-array', level: '기초', title: '한 번 사고 한 번 팔기', mistake: '처음과 끝',
    look: '가장 비싼 날이 맨 뒤에 오게 해 보세요.',
    causes: ['마지막 날에 파는 경우를 빠뜨린다', '산 날보다 앞의 날에도 판다', '같은 날에 사고판 이익을 센다'],
    why: '반복이 마지막 날 바로 앞에서 끝나 마지막 날의 가격을 보지 않습니다. 마지막 날에 팔아야 이익이 가장 큰 입력에서 틀립니다.',
    edits: {
      python: [[code`for price in a:`, code`for price in a[:-1]:`]],
      c: [[code`for (int i = 1; i < n; i++) {`, code`for (int i = 1; i < n - 1; i++) {`]],
      javascript: [[code`for (const price of a) {`, code`for (const price of a.slice(0, -1)) {`]],
    },
  },
  {
    id: 'CS-202', topicId: 'ds-string', level: '기초', title: '탐사선의 짧은 전문', mistake: '처음과 끝',
    look: '맨 뒤의 문자가 바로 앞 문자와 다른 입력을 만들어 보세요.',
    causes: ['마지막에 하나만 붙은 문자를 빠뜨린다', '한 번만 나온 문자에 1을 붙이지 않는다', '떨어져서 다시 나온 문자를 하나로 합친다'],
    why: '구간의 시작이 마지막 문자이면 반복이 끝납니다. 마지막 구간이 두 글자 이상일 때는 시작이 더 앞에 있어 드러나지 않습니다.',
    edits: {
      python: [[code`while start < len(s):`, code`while start < len(s) - 1:`]],
      c: [[code`while (s[start] != '\0') {`, code`while (s[start] != '\0' && s[start + 1] != '\0') {`]],
      javascript: [[code`while (start < s.length) {`, code`while (start < s.length - 1) {`]],
    },
  },
  {
    id: 'DS-0206', topicId: 'ds-string', level: '중급', title: '겹치지 않는 색실', mistake: '값 바꾸기',
    look: '토막의 시작보다 앞에 있던 색이 뒤에서 다시 나오게 해 보세요.',
    causes: ['토막의 시작이 뒤로 갔다가 다시 앞으로 돌아온다', '색이 겹쳤을 때 시작을 옮기지 않는다', '마지막 토막의 길이를 재지 않는다'],
    why: '이미 토막에서 빠진 색을 만났는데도 그 자리로 시작을 되돌립니다. abba처럼 안쪽이 먼저 겹친 뒤 바깥쪽이 겹치면 토막을 실제보다 길게 셉니다. 겹친 자리가 지금 토막 안일 때만 옮겨야 합니다.',
    edits: {
      python: [[code`    if last.get(color, -1) >= start:  # 지금 토막 안에서 겹쳤다`, code`    if color in last:  # 앞에서 나온 색이다`]],
      c: [[code`        if (last[color] >= start) {  // 지금 토막 안에서 겹쳤다`, code`        if (last[color] >= 0) {  // 앞에서 나온 색이다`]],
      javascript: [[code`  if (seen >= start) start = seen + 1; // 지금 토막 안에서 겹쳤다`, code`  if (seen >= 0) start = seen + 1; // 앞에서 나온 색이다`]],
    },
  },
  {
    id: 'DS-0305', topicId: 'ds-linked-list', level: '기초', title: '두 줄 서기를 한 줄로', mistake: '빠진 경우',
    look: '앞줄이 먼저 끝나는 두 줄을 넣어 보세요.',
    causes: ['뒷줄이 남았을 때 잇지 않는다', '번호가 같은 사람을 하나만 남긴다', '앞줄과 뒷줄의 순서를 바꾸어 견준다'],
    why: '한 줄이 끝나면 남은 줄을 이어야 합니다. 앞줄이 남은 경우만 이어서, 앞줄이 먼저 끝나면 뒷줄에 남은 사람이 모두 사라집니다.',
    edits: {
      python: [[code`end.next = first or second  # 남은 줄을 통째로 잇는다`, code`end.next = first  # 남은 줄을 통째로 잇는다`]],
      c: [[code`end->next = first != NULL ? first : second;  // 남은 줄을 통째로 잇는다`, code`end->next = first;  // 남은 줄을 통째로 잇는다`]],
      javascript: [[code`end.next = first ?? second; // 남은 줄을 통째로 잇는다`, code`end.next = first; // 남은 줄을 통째로 잇는다`]],
    },
  },
  {
    id: 'DS-0306', topicId: 'ds-linked-list', level: '기초', title: '메아리 지우기', mistake: '처음과 끝',
    look: '맨 뒤의 두 값을 같게 해 보세요.',
    causes: ['맨 뒤에 있는 메아리를 살펴보지 않는다', '떨어져서 다시 나온 값도 지운다', '셋 이상 이어진 값을 하나만 지운다'],
    why: '다음 노드의 다음까지 있어야 반복하므로 마지막 두 값을 견주지 않고 끝납니다. 맨 뒤가 메아리인 입력에서 하나가 남습니다.',
    edits: {
      python: [[code`while node.next:`, code`while node.next and node.next.next:`]],
      c: [[code`while (node->next != NULL) {`, code`while (node->next != NULL && node->next->next != NULL) {`]],
      javascript: [[code`while (node.next) {`, code`while (node.next && node.next.next) {`]],
    },
  },
  {
    id: 'DS-0402', topicId: 'ds-doubly-linked-list', level: '입문', title: '책장 앞의 사다리', mistake: '잘못된 기준',
    look: '가운데에서 끝을 훌쩍 넘는 이동을 해 보세요.',
    causes: ['끝을 넘는 이동을 통째로 없던 일로 한다', '왼쪽과 오른쪽을 바꾸어 움직인다', '끝에 닿은 뒤의 이동을 모두 건너뛴다'],
    why: '끝에 닿으면 그 자리에서 멈추어야 하는데, 이동하기 전 자리로 되돌아갑니다. 예시에서는 이미 끝에 있어서 두 가지가 같은 자리입니다.',
    edits: {
      python: [[code`    for _ in range(abs(move)):`, code`    before = now
    for _ in range(abs(move)):`], [code`            break  # 끝에 닿았다`, code`            now = before  # 끝에 닿았다
            break`]],
      c: [[code`        for (int step = 0; step < abs(moves[i]); step++) {`, code`        struct Node *before = now;
        for (int step = 0; step < abs(moves[i]); step++) {`], [code`                break;  // 끝에 닿았다`, code`                now = before;  // 끝에 닿았다
                break;`]],
      javascript: [[code`  for (let i = 0; i < Math.abs(move); i++) {`, code`  const before = now;
  for (let i = 0; i < Math.abs(move); i++) {`], [code`    if (beside === head || beside === tail) break; // 끝에 닿았다`, code`    if (beside === head || beside === tail) {
      now = before; // 끝에 닿았다
      break;
    }`]],
    },
  },
  {
    id: 'DS-0404', topicId: 'ds-doubly-linked-list', level: '기초', title: '되짚어 가는 산책로', mistake: '값 바꾸기',
    look: '뒤로 간 다음 새 정자로 가고, 바로 앞으로 가 보세요.',
    causes: ['새로 간 뒤에도 앞으로 가기 기록이 남아 있다', '뒤로 갈 때 한 칸을 더 간다', '갈 수 있는 곳보다 멀리 가면 움직이지 않는다'],
    why: '뒤로 간 다음 새 정자로 가면 앞쪽 기록은 버려야 합니다. 옛 기록을 그대로 이어 두어서, 앞으로 가면 이미 버린 정자가 나옵니다.',
    edits: {
      python: [[code`        link(now, Node(value))  # 앞쪽 기록은 떨어져 나간다`, code`        page = Node(value)
        page.next = now.next
        link(now, page)`]],
      c: [[code`            history[now] = value;
            last = now;  // 앞쪽 기록은 버린다`, code`            last++;
            for (int j = last; j > now; j--) {
                history[j] = history[j - 1];
            }
            history[now] = value;`]],
      javascript: [[code`    now.next = page; // 앞쪽 기록은 떨어져 나간다`, code`    page.next = now.next;
    now.next = page;`]],
    },
  },
  {
    id: 'DS-1404', topicId: 'ds-list-application', level: '기초', title: '두 식을 하나로 더하기', mistake: '빠진 경우',
    look: '두 식의 계수가 서로 지워지는 항을 넣어 보세요.',
    causes: ['합이 0이 된 항도 적는다', '한 식이 끝난 뒤에 남은 항을 버린다', '지수가 같은 항을 따로 적는다'],
    why: '지수가 같은 두 항의 계수를 더하면 0이 될 수 있습니다. 0인 항은 없는 항이므로 적지 말아야 하는데, 더한 결과를 살펴보지 않고 모두 적었습니다.',
    edits: {
      python: [[code`    if coef != 0:
        result.append((coef, exp))`, code`    result.append((coef, exp))`]],
      c: [[code`        if (coef != 0) {
            printf("%d %d\n", coef, exp);
            count++;
        }
    }`, code`        printf("%d %d\n", coef, exp);
        count++;
    }`]],
      javascript: [[code`  if (coef !== 0) result.push(`, code`  result.push(`]],
    },
  },
  {
    id: 'DS-1407', topicId: 'ds-list-application', level: '기초', title: '사람이 읽는 식으로', mistake: '빠진 경우',
    look: '계수가 1인 상수항이 있는 식을 넣어 보세요.',
    causes: ['상수항이 1일 때도 1을 적지 않는다', '지수가 1인 항에 ^1을 붙인다', '맨 앞에도 더하기를 붙인다'],
    why: 'x 앞에 있는 1은 적지 않지만, 상수항 1은 적어야 합니다. 지수를 보지 않고 계수가 1이면 모두 빼서 아무것도 남지 않습니다.',
    edits: {
      python: [[code`abs(coef) == 1 and exp > 0 else`, code`abs(coef) == 1 else`]],
      c: [[code`if (abs(coef) != 1 || exp == 0) {`, code`if (abs(coef) != 1) {`]],
      javascript: [[code`Math.abs(coef) === 1 && exp > 0 ?`, code`Math.abs(coef) === 1 ?`]],
    },
  },
  {
    id: 'DS-0503', topicId: 'ds-stack', level: '기초', title: '처음으로 어긋난 단추', mistake: '빠진 경우',
    look: '열기만 하고 닫지 않은 단추를 남겨 보세요.',
    causes: ['마치지 않은 단추가 남은 경우를 확인하지 않는다', '닫는 단추로 시작하면 멈추지 않는다', '모양이 달라도 맞는 것으로 본다'],
    why: '끝까지 읽은 뒤에도 스택에 단추가 남아 있으면 어긋난 것입니다. 읽는 동안만 확인해서 0을 출력합니다.',
    edits: {
      python: [[code`if answer == 0 and stack:
    answer = len(s) + 1`, '']],
      c: [[code`    if (answer == 0 && count > 0) {
        answer = i + 1;  // 끝까지 갔는데 남아 있다
    }`, '']],
      javascript: [[code`if (answer === 0 && stack.length > 0) answer = s.length + 1;`, '']],
    },
  },
  {
    id: 'DS-0506', topicId: 'ds-stack', level: '중급', title: '건물 벽의 큰 현수막', mistake: '빠진 경우',
    look: '높이가 모두 같은 건물을 놓아 보세요.',
    causes: ['왼쪽으로 더 넓힐 수 있는 폭을 세지 않는다', '오른쪽 끝의 건물을 살펴보지 않는다', '높이가 0인 건물에서 멈춘다'],
    why: '꺼낸 건물보다 왼쪽에 있는, 이미 꺼낸 높은 건물까지 현수막을 넓힐 수 있습니다. 꺼낸 건물의 자리를 왼쪽 끝으로 삼아 폭이 좁아집니다. 스택에 남은 맨 위 건물의 바로 다음부터가 왼쪽 끝입니다.',
    edits: {
      python: [[code`        tall = a[stack.pop()]
        left = stack[-1] + 1 if stack else 0`, code`        left = stack.pop()
        tall = a[left]`]],
      c: [[code`            int tall = a[stack[--count]];
            int left = count > 0 ? stack[count - 1] + 1 : 0;`, code`            int left = stack[--count];
            int tall = a[left];`]],
      javascript: [[code`    const tall = a[stack.pop()];
    const left = stack.length > 0 ? stack.at(-1) + 1 : 0;`, code`    const left = stack.pop();
    const tall = a[left];`]],
    },
  },
  {
    id: 'CS-104', topicId: 'ds-queue', level: '입문', title: '첫 배가 떠난 뒤', mistake: '처음과 끝',
    look: '배에 타지 못한 사람이 딱 한 명인 줄을 만들어 보세요.',
    causes: ['한 명만 남은 경우를 빈 줄로 본다', '배에 한 명을 더 태운다', '줄이 빈 경우에 0을 출력하지 않는다'],
    why: '승객 수가 정원보다 하나만 많아도 맨 앞에 한 명이 남습니다. 조건이 한 칸 엄격해서 이때 0을 출력합니다.',
    edits: {
      python: [[code`if k < n:`, code`if k < n - 1:`]],
      c: [[code`if (k < n) {`, code`if (k < n - 1) {`]],
      javascript: [[code`k < n ? people[k]`, code`k < n - 1 ? people[k]`]],
    },
  },
  {
    id: 'DS-0605', topicId: 'ds-queue', level: '기초', title: '앞차가 비켜야 나가는 주차장', mistake: '값 바꾸기',
    look: '맨 앞차가 아주 늦게 나가고, 그 뒤의 차들이 점점 늦어지게 해 보세요.',
    causes: ['무리의 맨 앞차가 아니라 바로 앞차와 견준다', '같은 날 준비된 차를 다른 무리로 나눈다', '마지막 무리를 적지 않는다'],
    why: '뒤차가 나가는 날은 무리의 맨 앞차가 정합니다. 차마다 기준을 바꾸어서, 맨 앞차보다 먼저 준비된 차도 새 무리로 나눕니다. 새 무리를 시작할 때만 기준을 바꾸어야 합니다.',
    edits: {
      python: [[code`        groups.append(1)
        lead = day`, code`        groups.append(1)
    lead = day`]],
      c: [[code`            lead = a[i];
        }`, code`        }
        lead = a[i];`]],
      javascript: [[code`    lead = day;
  }`, code`  }
  lead = day;`]],
    },
  },
  {
    id: 'DS-0701', topicId: 'ds-circular-queue', level: '입문', title: '둥근 의자의 다음 자리', mistake: '같은 값',
    look: '다음 사람이 앉을 의자가 정확히 0번이 되게 해 보세요.',
    causes: ['번호가 의자 수와 같아질 때 0번으로 돌리지 않는다', '맨 뒷사람의 의자를 한 칸 뒤로 센다', '두 바퀴 넘게 도는 경우를 놓친다'],
    why: '마지막 번호는 K − 1이므로 K가 되면 0번으로 돌아가야 합니다. K보다 클 때만 빼서, 꼭 K가 될 때 없는 의자 번호를 출력합니다.',
    edits: {
      python: [[code`(f + c) % k)`, code`f + c - k if f + c > k else f + c)`]],
      c: [[code`(f + c) % k);`, code`f + c > k ? f + c - k : f + c);`]],
      javascript: [[code`(f + c) % k);`, code`f + c > k ? f + c - k : f + c);`]],
    },
  },
  {
    id: 'DS-0706', topicId: 'ds-circular-queue', level: '기초', title: '최근 K번의 심박수 합', mistake: '값 바꾸기',
    look: '재지 못한 신호를 가운데에 넣어 보세요.',
    causes: ['재지 못한 신호도 개수에 넣는다', '재지 못한 신호를 0으로 더한다', 'K개가 되기 전에는 합을 보여 주지 않는다'],
    why: '재지 못했을 때는 개수를 그대로 두어야 합니다. 개수를 늘리면 다음 값이 한 칸 건너뛴 자리에 들어가고, 빠져야 할 값이 남습니다.',
    edits: {
      python: [[code`        recent[slot] = value
        measured += 1`, code`        recent[slot] = value
    measured += 1`]],
      c: [[code`            recent[slot] = a[i];
            measured++;
        }`, code`            recent[slot] = a[i];
        }
        measured++;`]],
      javascript: [[code`    recent[slot] = value;
    measured++;
  }`, code`    recent[slot] = value;
  }
  measured++;`]],
    },
  },
  {
    id: 'DS-0803', topicId: 'ds-deque', level: '입문', title: '카드 더미의 양 끝', mistake: '빠진 경우',
    look: '카드를 모두 버려 보세요.',
    causes: ['카드가 하나도 남지 않은 경우를 다루지 않는다', '카드가 한 장일 때 뒤로 옮기지 않는다', '카드가 없을 때도 명령을 실행한다'],
    why: '남은 카드가 없으면 0을 출력해야 합니다. 빈 줄만 출력해서 틀립니다.',
    edits: {
      python: [[code`print(*cards if cards else [0])`, code`print(*cards)`]],
      c: [[code`    if (front == back) {
        printf("0");
    }`, '']],
      javascript: [[code`console.log(cards.length > 0 ? cards.join(' ') : 0);`, code`console.log(cards.join(' '));`]],
    },
  },
  {
    id: 'DS-0806', topicId: 'ds-deque', level: '기초', title: '양 끝부터 사라지는 구슬', mistake: '처음과 끝',
    look: '색이 모두 같은 구슬을 놓아 보세요.',
    causes: ['모두 사라져야 할 때 구슬 하나가 남는다', '양 끝의 색이 달라도 지운다', '한쪽 끝에서 이어진 구슬을 하나만 지운다'],
    why: '가운데까지 같은 색이면 남은 구슬이 0개가 될 때까지 지워야 합니다. 구슬이 두 개 이상일 때만 지워서 마지막 하나가 남습니다.',
    edits: {
      python: [[code`    while beads and beads[0] == color:`, code`    while len(beads) > 1 and beads[0] == color:`], [code`    while beads and beads[-1] == color:`, code`    while len(beads) > 1 and beads[-1] == color:`]],
      c: [[code`        while (left <= right && s[left] == color) {`, code`        while (left < right && s[left] == color) {`], [code`        while (left <= right && s[right] == color) {`, code`        while (left < right && s[right] == color) {`]],
      javascript: [[code`  while (front <= back && s[front] === color) front++;`, code`  while (front < back && s[front] === color) front++;`], [code`  while (front <= back && s[back] === color) back--;`, code`  while (front < back && s[back] === color) back--;`]],
    },
  },
  {
    id: 'DS-0904', topicId: 'ds-hash-table', level: '기초', title: '가장 많이 불린 신청곡', mistake: '같은 값',
    look: '횟수가 같은 곡 가운데 번호가 큰 곡을 먼저 신청해 보세요.',
    causes: ['횟수가 같을 때 번호가 작은 곡을 고르지 않는다', '마지막에 신청한 곡을 세지 않는다', '번호가 가장 큰 곡부터 센다'],
    why: '신청된 횟수만 견주어서, 횟수가 같으면 먼저 만난 곡이 그대로 남습니다. 횟수가 같으면 번호까지 견주어야 합니다.',
    edits: {
      python: [[code`best = min(count, key=lambda song: (-count[song], song))`, code`best = max(count, key=lambda song: count[song])`]],
      c: [[code`        if (count[slot] > count[best] || (count[slot] == count[best] && keys[slot] < keys[best])) {`, code`        if (count[slot] > count[best]) {`]],
      javascript: [[code`  if (gap > 0 || (gap === 0 && song < best)) best = song;`, code`  if (gap > 0) best = song;`]],
    },
  },
  {
    id: 'DS-0908', topicId: 'ds-hash-table', level: '중급', title: '합이 딱 맞는 구간', mistake: '일의 순서',
    look: 'K를 0으로 해 보세요.',
    causes: ['지금까지의 합을 먼저 적은 뒤에 찾는다', '하루짜리 구간을 세지 않는다', '합이 음수가 되면 처음부터 다시 센다'],
    why: '찾는 합이 0이면 방금 적은 자기 자신과 짝이 됩니다. 날이 하나도 없는 구간까지 세므로 답이 커집니다. 먼저 찾고 나서 적어야 합니다.',
    edits: {
      python: [[code`    answer += count.get(total - k, 0)
    count[total] = count.get(total, 0) + 1`, code`    count[total] = count.get(total, 0) + 1
    answer += count.get(total - k, 0)`]],
      c: [[code`        answer += count[find(total - k)];
        int slot = find(total);
        keys[slot] = total;
        count[slot]++;`, code`        int slot = find(total);
        keys[slot] = total;
        count[slot]++;
        answer += count[find(total - k)];`]],
      javascript: [[code`  answer += count.get(total - k) ?? 0;
  count.set(total, (count.get(total) ?? 0) + 1);`, code`  count.set(total, (count.get(total) ?? 0) + 1);
  answer += count.get(total - k) ?? 0;`]],
    },
  },
  {
    id: 'DS-1003', topicId: 'ds-heap', level: '입문', title: '규칙이 깨진 첫 칸', mistake: '잘못된 기준',
    look: '규칙은 지키지만 바로 앞 칸보다 작은 값이 있는 힙을 넣어 보세요.',
    causes: ['바로 위 칸이 아니라 바로 앞 칸과 견준다', '두 번째 칸을 살펴보지 않는다', '값이 같은 칸도 어긴 것으로 본다'],
    why: '힙은 정렬된 배열이 아닙니다. i번 칸의 위는 i를 2로 나눈 칸이고, 바로 앞 칸보다는 작아도 됩니다.',
    edits: {
      python: [[code`    if a[i - 1] < a[i // 2 - 1]:  # 배열은 0번부터 센다`, code`    if a[i - 1] < a[i - 2]:  # 배열은 0번부터 센다`]],
      c: [[code`        if (a[i - 1] < a[i / 2 - 1]) {  // 배열은 0번부터 센다`, code`        if (a[i - 1] < a[i - 2]) {  // 배열은 0번부터 센다`]],
      javascript: [[code`  if (a[i - 1] < a[Math.floor(i / 2) - 1]) { // 배열은 0번부터 센다`, code`  if (a[i - 1] < a[i - 2]) { // 배열은 0번부터 센다`]],
    },
  },
  {
    id: 'DS-1007', topicId: 'ds-heap', level: '기초', title: '밧줄을 하나로 잇기', mistake: '잘못된 기준',
    look: '길이가 같은 밧줄 네 개를 이어 보세요.',
    causes: ['이은 밧줄에만 계속 이어 붙인다', '마지막 밧줄을 잇지 않는다', '긴 밧줄부터 잇는다'],
    why: '이은 밧줄이 남은 것보다 길어지면 다른 두 개를 먼저 잇는 편이 낫습니다. 이은 밧줄도 힙에 다시 넣고, 매번 가장 짧은 두 개를 골라야 합니다.',
    edits: {
      python: [[code`while len(a) > 1:
    joined = heapq.heappop(a) + heapq.heappop(a)
    total += joined
    heapq.heappush(a, joined)  # 이은 밧줄도 다시 후보가 된다`, code`joined = heapq.heappop(a)
while a:
    joined += heapq.heappop(a)
    total += joined`]],
      c: [[code`    while (size > 1) {
        int first = pop(), second = pop();
        total += first + second;
        push(first + second);  // 이은 밧줄도 다시 후보가 된다
    }`, code`    long long joined = pop();
    while (size > 0) {
        joined += pop();
        total += joined;
    }`]],
      javascript: [[code`while (ropes.size > 1) {
  const joined = ropes.pop() + ropes.pop();
  total += joined;
  ropes.push(joined); // 이은 밧줄도 다시 후보가 된다
}`, code`let joined = ropes.pop();
while (ropes.size > 0) {
  joined += ropes.pop();
  total += joined;
}`]],
    },
  },
  {
    id: 'DS-1102', topicId: 'ds-binary-tree', level: '입문', title: '가장 깊은 동굴 방', mistake: '잘못된 기준',
    look: '왼쪽은 짧고 오른쪽은 긴 동굴을 만들어 보세요.',
    causes: ['왼쪽 길이 있으면 오른쪽을 보지 않는다', '1번 방을 층으로 세지 않는다', '길이 하나뿐인 방에서 멈춘다'],
    why: '왼쪽 방이 있다고 왼쪽이 더 깊은 것은 아닙니다. 두 쪽의 깊이를 모두 구해 더 큰 것을 골라야 합니다.',
    edits: {
      python: [[code`    return 1 + max(depth(left), depth(right))`, code`    return 1 + (depth(left) if left else depth(right))`]],
      c: [[code`    return 1 + (left > right ? left : right);`, code`    return 1 + (left > 0 ? left : right);`]],
      javascript: [[code`  return 1 + Math.max(depth(left), depth(right));`, code`  return 1 + (left ? depth(left) : depth(right));`]],
    },
  },
  {
    id: 'DS-1108', topicId: 'ds-binary-tree', level: '중급', title: '가장 먼 두 전망대', mistake: '값 바꾸기',
    look: '1번의 한쪽 아래에 길고 큰 갈래 두 개를 만들어 보세요.',
    causes: ['1번을 지나는 길만 답으로 남는다', '길의 수 대신 전망대의 수를 센다', '한쪽 갈래의 길이만 잰다'],
    why: '가장 먼 두 곳을 잇는 길은 1번을 지나지 않을 수 있습니다. 지금까지의 최댓값과 견주지 않고 덮어써서, 마지막에 계산한 1번의 값만 남습니다.',
    edits: {
      python: [[code`    longest[0] = max(longest[0], left + right)`, code`    longest[0] = left + right`]],
      c: [[code`    if (left + right > longest) {
        longest = left + right;
    }`, code`    longest = left + right;`]],
      javascript: [[code`  longest = Math.max(longest, left + right);`, code`  longest = left + right;`]],
    },
  },
  {
    id: 'DS-1201', topicId: 'ds-bst', level: '입문', title: '숫자 이정표 따라가기', mistake: '빠진 경우',
    look: '자식이 있는 값을 찾아 보세요.',
    causes: ['X를 만나도 멈추지 않고 더 내려간다', '없는 값을 찾으면 끝나지 않는다', '찾는 값이 작을 때 오른쪽으로 간다'],
    why: 'X를 만나면 거기서 멈추어야 합니다. 멈추는 줄이 없어서 X의 오른쪽 아래에 있는 값까지 출력합니다. 예시의 X에는 아래에 아무것도 없어 드러나지 않습니다.',
    edits: {
      python: [[code`    if a[at] == x:
        break`, '']],
      c: [[code`        if (a[at] == x) {
            break;
        }`, '']],
      javascript: [[code`  if (a[at] === x) break;`, '']],
    },
  },
  {
    id: 'DS-1205', topicId: 'ds-bst', level: '기초', title: '딱 맞거나 가장 가까운 치수', mistake: '같은 값',
    look: '가게에 있는 치수를 그대로 물어보세요.',
    causes: ['딱 맞는 치수를 작은 쪽의 답으로 보지 않는다', '알맞은 치수가 없을 때 0을 출력하지 않는다', '큰 쪽에서 가장 큰 치수를 고른다'],
    why: 'X 이하인 치수에는 X도 들어갑니다. 같은 경우를 빼서, 딱 맞는 치수가 있어도 더 작은 치수를 알려 줍니다.',
    edits: {
      python: [[code`        if a[at] <= x:`, code`        if a[at] < x:`]],
      c: [[code`            if (a[at] <= x) {`, code`            if (a[at] < x) {`]],
      javascript: [[code`    if (a[at] <= x) below = a[at];`, code`    if (a[at] < x) below = a[at];`]],
    },
  },
  {
    id: 'DS-1303', topicId: 'ds-graph', level: '기초', title: '모두가 믿는 마을 촌장', mistake: '빠진 경우',
    look: '모두에게 믿음을 받으면서 누군가를 믿는 사람을 넣어 보세요.',
    causes: ['촌장이 아무도 믿지 않는지 확인하지 않는다', '자기 자신도 믿는 사람으로 센다', '믿는 사람과 받는 사람을 바꾸어 센다'],
    why: '촌장의 조건은 두 가지입니다. 모두가 믿는 것만 확인하고, 자기는 아무도 믿지 않는다는 조건을 빠뜨렸습니다.',
    edits: {
      python: [[code`    if trusted[person] == n - 1 and trusts[person] == 0:`, code`    if trusted[person] == n - 1:`]],
      c: [[code`        if (trusted[i] == n - 1 && trusts[i] == 0) {`, code`        if (trusted[i] == n - 1) {`]],
      javascript: [[code`  if (trusted[person] === n - 1 && trusts[person] === 0) chief = person;`, code`  if (trusted[person] === n - 1) chief = person;`]],
    },
  },
  {
    id: 'DS-1307', topicId: 'ds-graph', level: '중급', title: '먼저 할 일이 있는 목록', mistake: '잘못된 기준',
    look: '할 수 있는 일과 서로 먼저여야 하는 일을 섞어 보세요.',
    causes: ['일부만 할 수 있어도 순서를 출력한다', '먼저 할 일이 없는 일을 빠뜨린다', '번호가 큰 일부터 한다'],
    why: '서로 먼저여야 하는 일은 끝내 할 수 없습니다. 하나라도 했으면 출력해서, 일부만 할 수 있는 목록에서 0 대신 도막 난 순서를 보여 줍니다. 한 일의 수가 N과 같은지 견주어야 합니다.',
    edits: {
      python: [[code`print(*order if len(order) == n else [0])`, code`print(*order if order else [0])`]],
      c: [[code`    if (count < n) {`, code`    if (count == 0) {`], [code`    for (int i = 0; count == n && i < n; i++) {`, code`    for (int i = 0; i < count; i++) {`]],
      javascript: [[code`console.log(order.length === n ? order.join(' ') : 0);`, code`console.log(order.length > 0 ? order.join(' ') : 0);`]],
    },
  },
  {
    id: 'AL-0102', topicId: 'algo-linear-search', level: '입문', title: '신기록이 나온 날', mistake: '같은 값',
    look: '최고 기록과 같은 횟수를 한 번 더 넣어 보세요.',
    causes: ['최고 기록과 같은 날도 신기록으로 센다', '첫날을 신기록으로 세지 않는다', '바로 앞날과만 견준다'],
    why: '신기록은 그때까지의 모든 기록보다 많아야 합니다. 같은 경우도 세어서 수와 날짜가 모두 달라집니다.',
    edits: {
      python: [[code`    if jumps > best:`, code`    if jumps >= best:`]],
      c: [[code`        if (a[i] > best) {`, code`        if (a[i] >= best) {`]],
      javascript: [[code`  if (a[i] > best) {`, code`  if (a[i] >= best) {`]],
    },
  },
  {
    id: 'AL-0104', topicId: 'algo-linear-search', level: '기초', title: '가장 오래 이어진 오르막', mistake: '처음과 끝',
    look: '오르막이 맨 끝까지 이어지게 해 보세요.',
    causes: ['마지막까지 이어진 오르막을 답과 견주지 않는다', '높이가 같은 곳도 오르막으로 센다', '길이가 같으면 뒤의 구간을 고른다'],
    why: '오르막이 끊길 때만 가장 긴 것과 견줍니다. 마지막 구간은 끊기지 않고 끝나므로 견줄 기회가 없습니다.',
    edits: {
      python: [[code`    length = length + 1 if a[i] > a[i - 1] else 1
    if length > best:
        best, start = length, i - length + 2`, code`    if a[i] > a[i - 1]:
        length += 1
    else:
        if length > best:
            best, start = length, i - length + 1
        length = 1`]],
      c: [[code`        length = a[i] > a[i - 1] ? length + 1 : 1;
        if (length > best) {
            best = length;
            start = i - length + 2;
        }`, code`        if (a[i] > a[i - 1]) {
            length++;
            continue;
        }
        if (length > best) {
            best = length;
            start = i - length + 1;
        }
        length = 1;`]],
      javascript: [[code`  length = a[i] > a[i - 1] ? length + 1 : 1;
  if (length > best) {
    best = length;
    start = i - length + 2;
  }`, code`  if (a[i] > a[i - 1]) {
    length++;
    continue;
  }
  if (length > best) {
    best = length;
    start = i - length + 1;
  }
  length = 1;`]],
    },
  },
  {
    id: 'AL-0202', topicId: 'algo-binary-search', level: '입문', title: '처음으로 넉넉한 상자', mistake: '같은 값',
    look: '물건과 크기가 같은 상자를 넣어 보세요.',
    causes: ['크기가 딱 맞는 상자를 건너뛴다', '번호를 0부터 센다', '상자가 없을 때 마지막 상자를 고른다'],
    why: '크기가 같아도 들어가므로 같은 상자의 첫 자리를 찾아야 합니다. 물건보다 큰 첫 자리를 찾아서, 딱 맞는 상자를 모두 지나칩니다.',
    edits: {
      python: [[code`from bisect import bisect_left`, code`from bisect import bisect_right`], [code`    at = bisect_left(a, size)  # size 이상인 첫 자리`, code`    at = bisect_right(a, size)`]],
      c: [[code`            if (a[middle] >= asks[i]) {`, code`            if (a[middle] > asks[i]) {`]],
      javascript: [[code`  let low = 0, high = n; // size 이상인 첫 자리`, code`  let low = 0, high = n;`], [code`    if (a[middle] >= size) high = middle;`, code`    if (a[middle] > size) high = middle;`]],
    },
  },
  {
    id: 'AL-0205', topicId: 'algo-binary-search', level: '기초', title: '같은 길이로 자르는 리본', mistake: '잘못된 기준',
    look: '필요한 것보다 조각이 많이 나오는 길이를 떠올려 보세요.',
    causes: ['조각이 정확히 K개일 때만 된다고 본다', '자투리를 이어 붙인다', '가장 짧은 리본보다 길게 자르지 않는다'],
    why: 'K개 이상이면 됩니다. 조각이 더 많이 나오는 길이를 안 된다고 보아서, 더 짧은 쪽만 찾다가 틀린 길이나 0을 출력합니다.',
    edits: {
      python: [[code`    if sum(length // size for length in a) >= k:`, code`    if sum(length // size for length in a) == k:`]],
      c: [[code`        if (pieces >= k) {`, code`        if (pieces == k) {`]],
      javascript: [[code`  if (pieces >= k) fits = size;`, code`  if (pieces === k) fits = size;`]],
    },
  },
  {
    id: 'AL-0303', topicId: 'algo-bubble-sort', level: '입문', title: '몇 바퀴 만에 멈출까', mistake: '처음과 끝',
    look: '작은 값을 맨 뒤에 놓아 보세요.',
    causes: ['맨 뒤의 두 값을 견주지 않는다', '바꾸지 않은 마지막 바퀴를 세지 않는다', '같은 값도 서로 바꾼다'],
    why: '이웃한 쌍은 N − 1개입니다. 한 쌍을 덜 견주어서 맨 뒤의 값이 제자리를 찾지 못하고 바퀴 수도 달라집니다.',
    edits: {
      python: [[code`    for i in range(n - 1):`, code`    for i in range(n - 2):`]],
      c: [[code`        for (int i = 0; i + 1 < n; i++) {`, code`        for (int i = 0; i + 2 < n; i++) {`]],
      javascript: [[code`  for (let i = 0; i < n - 1; i++) {`, code`  for (let i = 0; i < n - 2; i++) {`]],
    },
  },
  {
    id: 'AL-0308', topicId: 'algo-bubble-sort', level: '중급', title: '이웃만 K번 바꾸어 앞을 작게', mistake: '값 바꾸기',
    look: '첫 자리를 정하는 데 횟수를 모두 쓰게 해 보세요.',
    causes: ['바꾼 횟수를 남은 횟수에서 빼지 않는다', '닿지 않는 값까지 데려온다고 본다', '같은 값이면 뒤의 것을 고른다'],
    why: '작은 값을 앞으로 데려오려면 지나온 칸 수만큼 바꿉니다. 그만큼 빼지 않아서 자리마다 K번을 새로 쓰는 셈이 됩니다.',
    edits: {
      python: [[code`    a.insert(i, a.pop(i + at))
    left -= at`, code`    a.insert(i, a.pop(i + at))`]],
      c: [[code`        left -= at - i;`, '']],
      javascript: [[code`  left -= at - i;`, '']],
    },
  },
  {
    id: 'AL-0402', topicId: 'algo-selection-sort', level: '입문', title: '정말로 바꾼 것은 몇 번일까', mistake: '같은 값',
    look: '가장 작은 값을 여러 개 넣어 보세요.',
    causes: ['가장 작은 값이 여럿이면 가장 뒤의 것을 고른다', '이미 제자리에 있어도 바꾼 것으로 센다', '마지막 자리를 정하지 않는다'],
    why: '값이 같으면 앞의 것을 골라야 합니다. 뒤의 것을 고르면 제자리에 있는 값도 같은 값과 바꾸게 되어 횟수가 늘어납니다.',
    edits: {
      python: [[code`    small = min(range(i, n), key=lambda j: a[j])`, code`    small = min(range(n - 1, i - 1, -1), key=lambda j: a[j])`]],
      c: [[code`            if (a[j] < a[small]) {`, code`            if (a[j] <= a[small]) {`]],
      javascript: [[code`    if (a[j] < a[small]) small = j;`, code`    if (a[j] <= a[small]) small = j;`]],
    },
  },
  {
    id: 'AL-0405', topicId: 'algo-selection-sort', level: '기초', title: '양 끝을 함께 정하기', mistake: '일의 순서',
    look: '가장 큰 값을 맨 앞에 놓아 보세요.',
    causes: ['앞자리를 바꾸기 전에 가장 큰 값의 자리를 찾아 둔다', '구간의 마지막 자리를 살펴보지 않는다', '앞자리와 뒷자리를 서로 바꾸어 정한다'],
    why: '가장 큰 값이 맨 앞에 있었다면 앞자리를 바꿀 때 다른 곳으로 옮겨 갑니다. 옛 자리를 그대로 써서 엉뚱한 값을 맨 뒤로 보냅니다. 앞자리를 바꾼 다음에 찾아야 합니다.',
    edits: {
      python: [[code`    a[left], a[small] = a[small], a[left]
    left += 1
    if left > right:
        break
    large = max(range(left, right + 1), key=lambda i: a[i])`, code`    large = max(range(left, right + 1), key=lambda i: a[i])
    a[left], a[small] = a[small], a[left]
    left += 1`]],
      c: [[code`        swap(left++, small);
        if (left > right) {
            break;
        }
        int large = left;  // 바꾼 다음에 다시 찾는다
        for (int i = left; i <= right; i++) {
            if (a[i] > a[large]) {
                large = i;
            }
        }`, code`        int large = left;
        for (int i = left; i <= right; i++) {
            if (a[i] > a[large]) {
                large = i;
            }
        }
        swap(left++, small);`]],
      javascript: [[code`  [a[left], a[small]] = [a[small], a[left]];
  left++;
  let large = left;
  for (let i = left; i <= right; i++) {
    if (a[i] > a[large]) large = i;
  }`, code`  let large = left;
  for (let i = left; i <= right; i++) {
    if (a[i] > a[large]) large = i;
  }
  [a[left], a[small]] = [a[small], a[left]];
  left++;`]],
    },
  },
  {
    id: 'AL-0504', topicId: 'algo-insertion-sort', level: '기초', title: '들어온 순간의 등수', mistake: '같은 값',
    look: '기록이 같은 선수를 넣어 보세요.',
    causes: ['기록이 같은 선수보다 뒤의 등수를 준다', '나중에 들어온 선수까지 센다', '기록이 클수록 등수를 높게 준다'],
    why: '등수는 기록이 작은 선수의 수에 1을 더한 것이므로 기록이 같으면 등수도 같습니다. 같은 기록의 뒤에 끼우면서 같은 선수까지 세었습니다.',
    edits: {
      python: [[code`from bisect import bisect_left`, code`from bisect import bisect_right`], [code`    at = bisect_left(line, record)  # 같은 기록의 맨 앞자리`, code`    at = bisect_right(line, record)`]],
      c: [[code`        while (at > 0 && line[at - 1] >= a[i]) {  // 같은 기록의 맨 앞에 끼운다`, code`        while (at > 0 && line[at - 1] > a[i]) {`]],
      javascript: [[code`// value 이상이 처음 나오는 자리`, code`// value가 들어갈 자리`], [code`    if (values[middle] >= value) high = middle;`, code`    if (values[middle] > value) high = middle;`], [code`  const at = lowerBound(line, record); // 같은 기록의 맨 앞자리`, code`  const at = lowerBound(line, record);`]],
    },
  },
  {
    id: 'AL-0506', topicId: 'algo-insertion-sort', level: '기초', title: '연습실 예약 받기', mistake: '빠진 경우',
    look: '이미 받은 예약보다 먼저 시작해 그 안까지 이어지는 신청을 해 보세요.',
    causes: ['바로 뒤에 있는 예약과 겹치는지 보지 않는다', '맞닿은 예약도 겹친다고 본다', '거절한 신청의 시간도 더한다'],
    why: '새 예약은 앞의 예약과 뒤의 예약 모두와 겹치지 않아야 합니다. 앞의 것만 확인해서, 뒤의 예약을 침범하는 신청도 받습니다.',
    edits: {
      python: [[code`    if at < len(taken) and taken[at][0] < end:
        continue`, '']],
      c: [[code`        if ((at > 0 && taken[at - 1][1] > start) || (at < count && taken[at][0] < end)) {`, code`        if (at > 0 && taken[at - 1][1] > start) {`]],
      javascript: [[code`  if (at < taken.length && taken[at][0] < end) continue;`, '']],
    },
  },
  {
    id: 'AL-0606', topicId: 'algo-merge-sort', level: '기초', title: '순서가 어긋난 쌍 세기', mistake: '같은 값',
    look: '같은 값을 두 번 넣어 보세요.',
    causes: ['같은 값끼리도 어긋난 쌍으로 센다', '이웃한 쌍만 센다', '마지막 값을 견주지 않는다'],
    why: '앞의 값이 더 클 때만 어긋난 쌍입니다. 합칠 때 같은 값을 앞쪽에서 먼저 옮기지 않아서 남은 값으로 세었습니다.',
    edits: {
      python: [[code`            while i < len(left) and left[i] <= value:`, code`            while i < len(left) and left[i] < value:`]],
      c: [[code`        if (j >= end || (i < middle && a[i] <= a[j])) {`, code`        if (j >= end || (i < middle && a[i] < a[j])) {`]],
      javascript: [[code`    while (i < left.length && left[i] <= value) line.push(left[i++]);`, code`    while (i < left.length && left[i] < value) line.push(left[i++]);`]],
    },
  },
  {
    id: 'CS-305', topicId: 'algo-merge-sort', level: '중급', title: '야간 관측소의 가동 시간', mistake: '잘못된 기준',
    look: '긴 구간 하나 안에 짧은 구간을 여러 개 넣어 보세요.',
    causes: ['시작 시각이 아니라 종료 시각으로 정렬한다', '끝과 시작이 맞닿으면 한 번 더 센다', '똑같은 구간을 두 번 센다'],
    why: '일찍 끝나는 것부터 보면, 먼저 시작한 긴 구간을 나중에 만납니다. 그때는 앞부분을 이미 센 것으로 보고 빼서 빈틈의 시간이 사라집니다. 시작 시각 순서로 보아야 합니다.',
    edits: {
      python: [[code`spans.sort()`, code`spans.sort(key=lambda span: span[1])`]],
      c: [[code`// 시작 시각이 이른 구간부터 놓는다`, code`// 구간을 놓는 순서`], [code`    return x[0] - y[0];`, code`    return x[1] - y[1];`]],
      javascript: [[code`spans.sort((a, b) => a[0] - b[0]);`, code`spans.sort((a, b) => a[1] - b[1]);`]],
    },
  },
  {
    id: 'AL-0701', topicId: 'algo-quick-sort', level: '입문', title: '기준 앞과 뒤로 줄 나누기', mistake: '같은 값',
    look: '맨 앞의 값과 같은 값을 뒤에 하나 더 넣어 보세요.',
    causes: ['기준과 같은 값을 하나만 남긴다', '기준보다 큰 값의 순서를 뒤집는다', '기준을 맨 뒤로 보낸다'],
    why: '기준과 같은 값은 여럿일 수 있습니다. 기준 하나만 적어서 나머지 같은 값이 사라집니다.',
    edits: {
      python: [[code`same = [value for value in a if value == pivot]`, code`same = [pivot]`]],
      c: [[code`            if ((a[i] > pivot) - (a[i] < pivot) == group) {`, code`            if (group == 0 ? i == 0 : (a[i] > pivot) - (a[i] < pivot) == group) {`]],
      javascript: [[code`const same = a.filter(value => value === pivot);`, code`const same = [pivot];`]],
    },
  },
  {
    id: 'AL-0707', topicId: 'algo-quick-sort', level: '기초', title: '세 가지 색 공 정리', mistake: '잘못된 기준',
    look: '세 색이 돌아가며 어긋난 줄을 넣어 보세요.',
    causes: ['셋이 돌아가며 어긋난 것을 한 번에 고친다고 센다', '두 색이 서로 바뀐 것을 두 번으로 센다', '3번 색을 살펴보지 않는다'],
    why: '공 셋이 서로 자리를 물고 있으면 한 번 바꿀 때 하나만 제자리로 가고, 마지막에 둘이 함께 맞습니다. 그래서 셋마다 두 번이 필요합니다.',
    edits: {
      python: [[code`print(swaps + left // 3 * 2)`, code`print(swaps + left // 3)`]],
      c: [[code`    printf("%d\n", swaps + left / 3 * 2);`, code`    printf("%d\n", swaps + left / 3);`]],
      javascript: [[code`console.log(swaps + (left / 3) * 2); // 남은 것은 셋씩 돌아가며 어긋나 있다`, code`console.log(swaps + left / 3); // 남은 것은 셋씩 돌아가며 어긋나 있다`]],
    },
  },
  {
    id: 'AL-0802', topicId: 'algo-heap-sort', level: '입문', title: '맨 위 한 칸만 정리하기', mistake: '빠진 경우',
    look: '오른쪽 아래 값이 왼쪽보다 크게 해 보세요.',
    causes: ['오른쪽 아래 값과 견주지 않는다', '두 아래 값이 같으면 오른쪽을 고른다', '한 번만 내려 보내고 멈춘다'],
    why: '두 아래 칸 가운데 더 큰 값과 바꾸어야 합니다. 언제나 왼쪽과 바꾸어서, 오른쪽이 더 크면 위의 값이 아래보다 작아집니다.',
    edits: {
      python: [[code`        if child < size and heap[child + 1] > heap[child]:
            child += 1`, '']],
      c: [[code`        if (child < size && heap[child + 1] > heap[child]) {
            child++;
        }`, '']],
      javascript: [[code`    let child = at * 2;
    if (child < size && heap[child + 1] > heap[child]) child++;`, code`    const child = at * 2;`]],
    },
  },
  {
    id: 'AL-0806', topicId: 'algo-heap-sort', level: '기초', title: '힙 정렬이 바꾼 횟수', mistake: '일의 순서',
    look: '값을 일곱 개쯤 넣고, 큰 값을 맨 아래에 두어 보세요.',
    causes: ['힙을 만들 때 위 칸부터 내려 보낸다', '1번 칸과 마지막 칸을 바꾼 것을 세지 않는다', '힙에 두 칸이 남았을 때 멈춘다'],
    why: '내려 보내기는 아래가 이미 힙일 때만 바르게 끝납니다. 위에서부터 하면 아래에서 올라온 큰 값이 한 칸만 올라가고 멈춥니다. 아래 칸이 있는 마지막 칸부터 거꾸로 가야 합니다.',
    edits: {
      python: [[code`for at in range(n // 2, 0, -1):`, code`for at in range(1, n // 2 + 1):`]],
      c: [[code`    for (int at = n / 2; at >= 1; at--) {`, code`    for (int at = 1; at <= n / 2; at++) {`]],
      javascript: [[code`for (let at = Math.floor(n / 2); at > 0; at--) total += sift(heap, at, n);`, code`for (let at = 1; at <= Math.floor(n / 2); at++) total += sift(heap, at, n);`]],
    },
  },
  {
    id: 'AL-1602', topicId: 'algo-shell-sort', level: '입문', title: '나와 한 무리인 자리', mistake: '처음과 끝',
    look: '자리 번호가 간격으로 나누어떨어지게 해 보세요.',
    causes: ['나머지가 0일 때 0번 자리를 적는다', '자기 왼쪽의 자리를 적지 않는다', '마지막 자리 N을 빠뜨린다'],
    why: '자리는 1번부터 셉니다. 나머지를 그대로 맨 앞자리로 쓰면 간격으로 나누어떨어지는 자리에서 없는 0번이 나옵니다. 1을 빼고 나머지를 구한 뒤 다시 1을 더해야 합니다.',
    edits: {
      python: [[code`first = (p - 1) % k + 1 `, code`first = p % k `]],
      c: [[code`int first = (p - 1) % k + 1;`, code`int first = p % k;`]],
      javascript: [[code`const first = (p - 1) % k + 1;`, code`const first = p % k;`]],
    },
  },
  {
    id: 'AL-1607', topicId: 'algo-shell-sort', level: '기초', title: '세 배씩 커지는 간격', mistake: '빠진 경우',
    look: '이미 정렬된 값을 넣어 보세요.',
    causes: ['밀지 않고 멈춘 비교를 세지 않는다', '값의 수와 같은 간격도 쓴다', '간격 1을 하지 않고 끝낸다'],
    why: '왼쪽 값이 크지 않다는 것도 견주어 보아야 압니다. 세는 줄이 멈추는 줄보다 뒤에 있어서 민 횟수만 셉니다. 견주기 바로 앞에서 세어야 합니다.',
    edits: {
      python: [[code`            count += 1  # 견줄 때마다 센다
            if a[at - gap] <= value:
                break`, code`            if a[at - gap] <= value:
                break
            count += 1`]],
      c: [[code`                count++;  // 견줄 때마다 센다
                if (a[at - gap] <= value) {
                    break;
                }`, code`                if (a[at - gap] <= value) {
                    break;
                }
                count++;`]],
      javascript: [[code`      count++; // 견줄 때마다 센다
      if (a[at - gap] <= value) break;`, code`      if (a[at - gap] <= value) break;
      count++;`]],
    },
  },
  {
    id: 'AL-1705', topicId: 'algo-radix-sort', level: '기초', title: 'D번째 자리까지 맞춘 줄', mistake: '일의 순서',
    look: '십의 자리가 같은 값을 두 개 넣어 보세요.',
    causes: ['통에서 나중에 넣은 값부터 꺼낸다', '자리가 없는 짧은 값을 맨 뒤에 놓는다', '바퀴마다 처음 줄에서 다시 시작한다'],
    why: '같은 통의 값은 먼저 넣은 것이 먼저 나와야 앞 바퀴에서 맞춘 순서가 남습니다. 거꾸로 꺼내서 자리를 옮길 때마다 순서가 뒤집힙니다.',
    edits: {
      python: [[code`for value in bucket]`, code`for value in reversed(bucket)]`]],
      c: [[code`    for (int i = 0; i < n; i++) {
        temp[`, code`    for (int i = n - 1; i >= 0; i--) {
        temp[`]],
      javascript: [[code`  return buckets.flat();`, code`  return buckets.flatMap(bucket => bucket.reverse());`]],
    },
  },
  {
    id: 'AL-1707', topicId: 'algo-radix-sort', level: '기초', title: '점수대마다 몇 명', mistake: '처음과 끝',
    look: '점수가 꼭 L점인 사람을 넣어 보세요.',
    causes: ['점수가 L점인 사람을 빠뜨린다', '점수가 R점인 사람을 빠뜨린다', '점수가 같은 사람을 한 명으로 센다'],
    why: 'L점인 사람까지 센 수를 빼면 L점인 사람도 함께 사라집니다. L점보다 낮은 사람의 수만 빼야 합니다.',
    edits: {
      python: [[code`- below[low])`, code`- below[low + 1])`]],
      c: [[code`- below[asks[i][0]]);`, code`- below[asks[i][0] + 1]);`]],
      javascript: [[code`- below[low])`, code`- below[low + 1])`]],
    },
  },
  {
    id: 'AL-0906', topicId: 'algo-recursion', level: '기초', title: '접힌 글의 펼친 길이', mistake: '빠진 경우',
    look: '0번 되풀이하는 부분을 넣어 보세요.',
    causes: ['숫자 0을 글자로 본다', '겹친 괄호의 안쪽만 펼친다', '괄호 뒤에 있는 글자를 세지 않는다'],
    why: '0도 되풀이하는 횟수입니다. 1부터 9까지만 숫자로 보아서 0과 여는 괄호를 글자로 세고, 닫는 괄호에서 셈이 어긋납니다.',
    edits: {
      python: [[code`        if letter.isdigit():`, code`        if letter in "123456789":`]],
      c: [[code`        if (s[at] >= '0' && s[at] <= '9') {`, code`        if (s[at] > '0' && s[at] <= '9') {`]],
      javascript: [[code`    if (letter >= '0' && letter <= '9') {`, code`    if (letter > '0' && letter <= '9') {`]],
    },
  },
  {
    id: 'AL-0907', topicId: 'algo-recursion', level: '기초', title: '더하거나 빼서 만들기', mistake: '잘못된 기준',
    look: '중간에 K를 넘었다가 빼서 돌아오는 수를 넣어 보세요.',
    causes: ['합이 K를 넘으면 더 살펴보지 않는다', '첫 수 앞에는 더하기만 붙인다', '모든 수를 쓰지 않아도 센다'],
    why: '뒤에서 빼면 다시 작아질 수 있습니다. 더하기만 있을 때 쓰는 줄이기 방법을 그대로 써서, 넘었다가 돌아오는 방법을 놓칩니다.',
    edits: {
      python: [[code`def ways(at, total):`, code`def ways(at, total):
    if total > k:
        return 0`]],
      c: [[code`int ways(int at, int total) {`, code`int ways(int at, int total) {
    if (total > goal) {
        return 0;
    }`]],
      javascript: [[code`function ways(at, total) {`, code`function ways(at, total) {
  if (total > k) return 0;`]],
    },
  },
  {
    id: 'AL-1003', topicId: 'algo-dfs', level: '입문', title: '한 칸에 부은 물감', mistake: '잘못된 기준',
    look: '비스듬히만 닿은 같은 색 칸을 만들어 보세요.',
    causes: ['비스듬히 닿은 칸으로도 번진다', '부은 칸을 세지 않는다', '그림의 가장자리 칸을 빠뜨린다'],
    why: '물감은 위, 아래, 왼쪽, 오른쪽으로만 번집니다. 둘레의 여덟 칸을 모두 보아서 모서리만 닿은 칸까지 셉니다.',
    edits: {
      python: [[code`    for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):`, code`    for i, j in ((i, j) for i in (row - 1, row, row + 1) for j in (col - 1, col, col + 1)):`]],
      c: [[code`    const int move[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};`, code`    const int move[8][2] = {{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}};`], [code`        for (int d = 0; d < 4; d++) {`, code`        for (int d = 0; d < 8; d++) {`]],
      javascript: [[code`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];`, code`const around = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];`]],
    },
  },
  {
    id: 'AL-1008', topicId: 'algo-dfs', level: '중급', title: '맞선 사람끼리 다른 팀', mistake: '빠진 경우',
    look: '서로 이어지지 않은 무리를 둘 만들어 보세요.',
    causes: ['1번과 이어지지 않은 사람에게 팀을 주지 않는다', '이어진 두 사람을 같은 팀으로 나눈다', '셋이 서로 나쁜 사이인 경우를 나눌 수 있다고 본다'],
    why: '1번에서 시작해 이어진 사람만 찾아갑니다. 다른 무리의 사람은 팀이 정해지지 않은 채 0으로 남습니다. 아직 팀이 없는 사람마다 다시 시작해야 합니다.',
    edits: {
      python: [[code`possible = all(choose(person, 1) for person in range(1, n + 1) if team[person] == 0)`, code`possible = choose(1, 1)`]],
      c: [[code`    int possible = 1;
    people = n;
    for (int i = 1; i <= n && possible; i++) {
        if (team[i] == 0) {
            possible = choose(i, 1);
        }
    }`, code`    people = n;
    int possible = choose(1, 1);`]],
      javascript: [[code`let possible = true;
for (let person = 1; person <= n && possible; person++) {
  if (team[person] === 0) possible = choose(person, 1);
}`, code`const possible = choose(1, 1);`]],
    },
  },
  {
    id: 'AL-1104', topicId: 'algo-bfs', level: '기초', title: '돌담 사이로 가장 빨리', mistake: '빠진 경우',
    look: '위나 왼쪽으로 돌아가야만 하는 돌담을 쌓아 보세요.',
    causes: ['오른쪽과 아래로만 움직인다', '돌담이 있는 칸도 지나간다', '출발한 칸도 한 번으로 센다'],
    why: '도착할 곳이 오른쪽 아래라고 해서 그쪽으로만 가면 되는 것은 아닙니다. 돌담 때문에 위나 왼쪽으로 돌아가야 할 때 길이 없다고 답합니다.',
    edits: {
      python: [[code`    for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):`, code`    for i, j in ((row + 1, col), (row, col + 1)):`]],
      c: [[code`    const int step[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};`, code`    const int step[2][2] = {{1, 0}, {0, 1}};`], [code`        for (int d = 0; d < 4; d++) {`, code`        for (int d = 0; d < 2; d++) {`]],
      javascript: [[code`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];`, code`const around = [[1, 0], [0, 1]];`]],
    },
  },
  {
    id: 'AL-1105', topicId: 'algo-bfs', level: '기초', title: '여러 곳에서 번지는 이끼', mistake: '잘못된 기준',
    look: '이끼가 난 칸을 두 곳에 놓아 보세요.',
    causes: ['첫 번째 이끼에서만 번진다', '쇠판 위로도 번진다', '처음부터 빈칸이 없으면 하루로 센다'],
    why: '이끼는 여러 곳에서 한꺼번에 번집니다. 모든 이끼를 처음부터 큐에 넣어야 하는데 하나만 넣어서 날이 더 오래 걸리거나 닿지 않는 칸이 남습니다.',
    edits: {
      python: [[code`queue = deque((i, j, 0) for i in range(r) for j in range(c) if land[i][j] == 1)`, code`queue = deque([(i, j, 0) for i in range(r) for j in range(c) if land[i][j] == 1][:1])`]],
      c: [[code`        if (land[i / c][i % c] == 1) {`, code`        if (land[i / c][i % c] == 1 && back == 0) {`]],
      javascript: [[code`    if (land[i][j] === 1) queue.push([i, j, 0]);`, code`    if (land[i][j] === 1 && queue.length === 0) queue.push([i, j, 0]);`]],
    },
  },
  {
    id: 'AL-1203', topicId: 'algo-dijkstra', level: '입문', title: '다녀오는 데 걸리는 시간', mistake: '잘못된 기준',
    look: '돌아오는 길이 가는 길보다 오래 걸리게 해 보세요.',
    causes: ['돌아오는 시간이 가는 시간과 같다고 본다', '가게가 바로 집이면 갈 수 없다고 본다', '길이 여럿일 때 마지막에 적힌 길만 쓴다'],
    why: '모두 일방통행이므로 온 길로 돌아갈 수 없습니다. 가는 시간을 두 배로 하지 말고 가게에서 집까지를 따로 구해야 합니다.',
    edits: {
      python: [[code`total = shortest(1)[x] + shortest(x)[1]`, code`total = shortest(1)[x] * 2`]],
      c: [[code`    shortest(n, x, far);
    total += far[1];`, code`    total *= 2;`]],
      javascript: [[code`const total = shortest(near, 1)[x] + shortest(near, x)[1];`, code`const total = shortest(near, 1)[x] * 2;`]],
    },
  },
  {
    id: 'CS-307', topicId: 'algo-dijkstra', level: '중급', title: '경보가 늦게 도착하는 곳', mistake: '잘못된 기준',
    look: '번호가 가장 큰 중계소가 일찍 경보를 받게 해 보세요.',
    causes: ['마지막 번호의 중계소가 가장 늦게 받는다고 본다', '경보를 받지 못한 곳이 있어도 시각을 출력한다', '회선을 양쪽으로 쓴다'],
    why: '번호와 받는 순서는 상관이 없습니다. N번의 시각이 아니라 모든 중계소의 시각 가운데 가장 늦은 것을 골라야 합니다.',
    edits: {
      python: [[code`print(max(arrival.values()) if len(arrival) == n else -1)`, code`print(arrival[n] if len(arrival) == n else -1)`]],
      c: [[code`    printf("%d\n", last == FAR ? -1 : last);`, code`    printf("%d\n", last == FAR ? -1 : arrival[n]);`]],
      javascript: [[code`console.log(arrival.size === n ? last : -1);`, code`console.log(arrival.size === n ? arrival.get(n) : -1);`]],
    },
  },
  {
    id: 'AL-1303', topicId: 'algo-dp', level: '기초', title: '가장 기분 좋은 며칠', mistake: '처음 값',
    look: '모든 날을 음수로 해 보세요.',
    causes: ['하루도 고르지 않은 0을 답으로 남긴다', '0점인 날에서 구간을 끊는다', '마지막 날을 살펴보지 않는다'],
    why: '적어도 하루는 골라야 합니다. 답을 0에서 시작하고 합이 음수이면 0으로 되돌려서, 모두 음수인 날에도 0을 출력합니다. 첫날의 점수에서 시작해야 합니다.',
    edits: {
      python: [[code`best = ending = a[0]
for score in a[1:]:
    ending = max(ending + score, score)  # 이어 가거나 새로 시작한다`, code`best = ending = 0
for score in a:
    ending = max(ending + score, 0)  # 이어 가거나 새로 시작한다`]],
      c: [[code`    int best = a[0], ending = a[0];
    for (int i = 1; i < n; i++) {
        ending = ending > 0 ? ending + a[i] : a[i];  // 이어 가거나 새로 시작한다`, code`    int best = 0, ending = 0;
    for (int i = 0; i < n; i++) {
        ending = ending + a[i] > 0 ? ending + a[i] : 0;  // 이어 가거나 새로 시작한다`]],
      javascript: [[code`let ending = a[0], best = a[0];
for (let i = 1; i < n; i++) {
  ending = Math.max(ending + a[i], a[i]); // 이어 가거나 새로 시작한다`, code`let ending = 0, best = 0;
for (let i = 0; i < n; i++) {
  ending = Math.max(ending + a[i], 0); // 이어 가거나 새로 시작한다`]],
    },
  },
  {
    id: 'AL-1304', topicId: 'algo-dp', level: '기초', title: '배낭에 넣을 물건 고르기', mistake: '일의 순서',
    look: '가볍고 값어치가 큰 물건 하나와 넉넉한 배낭을 준비해 보세요.',
    causes: ['같은 물건을 여러 번 넣는다', '한도에 딱 맞는 물건을 넣지 못한다', '무거운 물건부터 넣는다'],
    why: '작은 한도부터 고치면 이미 그 물건을 넣은 값을 다시 씁니다. 물건이 하나씩뿐이면 큰 한도부터 고쳐야 아직 넣지 않은 값을 봅니다.',
    edits: {
      python: [[code`    for limit in range(k, weight - 1, -1):  # 큰 한도부터 고친다`, code`    for limit in range(weight, k + 1):`]],
      c: [[code`        for (int limit = k; limit >= weight; limit--) {  // 큰 한도부터 고친다`, code`        for (int limit = weight; limit <= k; limit++) {`]],
      javascript: [[code`  for (let limit = k; limit >= weight; limit--) { // 큰 한도부터 고친다`, code`  for (let limit = weight; limit <= k; limit++) {`]],
    },
  },
  {
    id: 'AL-1804', topicId: 'algo-floyd-warshall', level: '기초', title: '어디서 어디로 가든', mistake: '일의 순서',
    look: '번호가 큰 섬을 먼저 거친 다음 작은 섬을 거치는 뱃길을 만들어 보세요.',
    causes: ['거쳐 갈 섬을 가장 안쪽 반복문에 두었다', '자기 자신까지의 시간을 0으로 두지 않는다', '갈 수 없는 칸을 출력할 때 바꾸지 않는다'],
    why: '거쳐 갈 섬이 바뀔 때마다 모든 짝을 다시 보아야 합니다. 짝마다 한 번만 보고 넘어가면, 아직 구하지 못한 길이 있을 때 그 짝을 다시 고칠 기회가 없습니다.',
    edits: {
      python: [[code`def shorten(dist, n):  # 거쳐 갈 곳 k가 가장 바깥이다
    for k in range(1, n + 1):
        for i in range(1, n + 1):
            if dist[i][k] == INF:
                continue
            for j in range(1, n + 1):`, code`def shorten(dist, n):
    for i in range(1, n + 1):
        for j in range(1, n + 1):
            for k in range(1, n + 1):`]],
      c: [[code`void shorten(int n) {  // 거쳐 갈 곳 k가 가장 바깥이다
    for (int k = 1; k <= n; k++) {
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= n; j++) {`, code`void shorten(int n) {
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++) {
            for (int k = 1; k <= n; k++) {`]],
      javascript: [[code`function shorten(dist, n) { // 거쳐 갈 곳 k가 가장 바깥이다
  for (let k = 1; k <= n; k++)
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= n; j++)`, code`function shorten(dist, n) {
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= n; j++)
      for (let k = 1; k <= n; k++)`]],
    },
  },
  {
    id: 'AL-1808', topicId: 'algo-floyd-warshall', level: '중급', title: '새 다리가 놓이면', mistake: '빠진 경우',
    look: '다리의 두 끝 가운데 번호가 큰 쪽을 먼저 적어 보세요.',
    causes: ['다리를 한쪽 방향으로만 건넌다', '거리가 같아진 짝도 센다', '같은 짝을 두 번 센다'],
    why: '다리는 양쪽으로 다닙니다. A로 들어가 B로 나오는 길만 보아서, B로 들어가 A로 나와야 가까워지는 짝을 놓칩니다. 두 방향을 모두 견주어야 합니다.',
    edits: {
      python: [[code`crossed = l + min(dist[i][a] + dist[b][j], dist[i][b] + dist[a][j])`, code`crossed = l + dist[i][a] + dist[b][j]`]],
      c: [[code`int one = dist[i][a] + l + dist[b][j], other = dist[i][b] + l + dist[a][j];`, code`int crossed = dist[i][a] + l + dist[b][j];`], [code`if (one < dist[i][j] || other < dist[i][j]) {`, code`if (crossed < dist[i][j]) {`]],
      javascript: [[code`const crossed = l + Math.min(dist[i][a] + dist[b][j], dist[i][b] + dist[a][j]);`, code`const crossed = l + dist[i][a] + dist[b][j];`]],
    },
  },
  {
    id: 'AL-1404', topicId: 'algo-greedy', level: '기초', title: '강당에 공연 많이 올리기', mistake: '잘못된 기준',
    look: '가장 먼저 시작해 아주 늦게 끝나는 공연을 넣어 보세요.',
    causes: ['일찍 시작하는 공연부터 고른다', '끝나자마자 시작하는 공연을 올리지 않는다', '첫 공연을 세지 않는다'],
    why: '먼저 시작해도 늦게 끝나면 다른 공연을 모두 막습니다. 일찍 끝나는 공연부터 골라야 남는 시간이 가장 깁니다.',
    edits: {
      python: [[code`spans.sort(key=lambda span: span[1])  # 일찍 끝나는 순서`, code`spans.sort(key=lambda span: span[0])`]],
      c: [[code`    return ((const int *)left)[1] - ((const int *)right)[1];`, code`    return ((const int *)left)[0] - ((const int *)right)[0];`], [code`int by_end(const void *left, const void *right) {`, code`int by_time(const void *left, const void *right) {`], [code`    qsort(spans, n, sizeof spans[0], by_end);  // 일찍 끝나는 순서`, code`    qsort(spans, n, sizeof spans[0], by_time);`]],
      javascript: [[code`spans.sort((x, y) => x[1] - y[1]); // 일찍 끝나는 순서`, code`spans.sort((x, y) => x[0] - y[0]);`]],
    },
  },
  {
    id: 'AL-1405', topicId: 'algo-greedy', level: '기초', title: '둘씩 곱해 점수 키우기', mistake: '빠진 경우',
    look: '1이 적힌 카드를 넣어 보세요.',
    causes: ['1도 다른 카드와 묶어 곱한다', '음수끼리 묶지 않는다', '짝이 없는 카드를 더하지 않는다'],
    why: '1은 곱하는 것보다 더하는 편이 언제나 낫습니다. 2 × 1은 2이지만 2 + 1은 3입니다. 1은 묶지 말고 따로 더해야 합니다.',
    edits: {
      python: [[code`big = sorted((v for v in a if v > 1), reverse=True)`, code`big = sorted((v for v in a if v > 0), reverse=True)`], [code`total = a.count(1)`, code`total = 0`]],
      c: [[code`    while (high > low && a[high - 1] > 1) {  // 2 이상은 큰 것끼리`, code`    while (high > low && a[high - 1] > 0) {  // 양수는 큰 것끼리`]],
      javascript: [[code`const big = a.filter(value => value > 1).sort((x, y) => y - x);`, code`const big = a.filter(value => value > 0).sort((x, y) => y - x);`], [code`let total = a.filter(value => value === 1).length;`, code`let total = 0;`]],
    },
  },
  {
    id: 'AL-1904', topicId: 'algo-huffman', level: '기초', title: '편지를 줄이면 몇 비트', mistake: '빠진 경우',
    look: '한 가지 글자로만 된 편지를 넣어 보세요.',
    causes: ['글자가 한 가지뿐일 때 0비트라고 한다', '마지막에 합친 값을 더하지 않는다', '한 번만 나온 글자를 세지 않는다'],
    why: '글자가 한 가지면 합칠 것이 없어 되풀이가 한 번도 돌지 않습니다. 그래도 글자마다 한 비트는 있어야 하므로 편지의 길이가 답입니다.',
    edits: {
      python: [[code`bits = len(s) if len(heap) == 1 else 0`, code`bits = 0`]],
      c: [[code`    if (kinds == 1) {
        bits = count[0];
    }
    while (kinds > 1) {`, code`    while (kinds > 1) {`]],
      javascript: [[code`let bits = trees.length === 1 ? s.length : 0;`, code`let bits = 0;`]],
    },
  },
  {
    id: 'AL-1906', topicId: 'algo-huffman', level: '기초', title: '이 길이로 코드를 만들 수 있을까', mistake: '잘못된 기준',
    look: '길이가 모두 2인 글자를 넷 넣어 보세요.',
    causes: ['자리가 꼭 맞게 차면 안 된다고 한다', '길이가 같은 글자를 하나만 센다', '가장 긴 코드의 자리를 세지 않는다'],
    why: '코드가 전체 자리를 남김없이 써도 서로 앞부분이 겹치지 않습니다. 합이 전체와 같을 때도 만들 수 있으므로 작거나 같은지 보아야 합니다.',
    edits: {
      python: [[code`if used <= 2 ** 30 else`, code`if used < 2 ** 30 else`]],
      c: [[code`used <= 1LL << 30`, code`used < 1LL << 30`]],
      javascript: [[code`used <= 2 ** 30 ?`, code`used < 2 ** 30 ?`]],
    },
  },
  {
    id: 'AL-1503', topicId: 'algo-backtracking', level: '입문', title: '저울 한도에 가장 가깝게', mistake: '같은 값',
    look: '돌 하나의 무게를 한도와 똑같이 해 보세요.',
    causes: ['한도에 딱 맞게 올리지 못한다', '마지막 돌을 살펴보지 않는다', '돌을 하나는 꼭 올린다'],
    why: 'K를 넘지 않으면 되므로 정확히 K여도 올릴 수 있습니다. 작을 때만 올려서 딱 맞는 답을 놓칩니다.',
    edits: {
      python: [[code`    if total + a[i] <= k:`, code`    if total + a[i] < k:`]],
      c: [[code`    if (total + a[i] <= k) {`, code`    if (total + a[i] < k) {`]],
      javascript: [[code`  return total + a[i] <= k ? Math.max(skip, load(i + 1, total + a[i])) : skip;`, code`  return total + a[i] < k ? Math.max(skip, load(i + 1, total + a[i])) : skip;`]],
    },
  },
  {
    id: 'AL-1507', topicId: 'algo-backtracking', level: '기초', title: '실력이 비슷한 두 편', mistake: '빠진 경우',
    look: '힘이 아주 센 한 사람과 약한 여러 사람을 넣어 보세요.',
    causes: ['두 편의 인원을 맞추지 않는다', '첫 번째 사람을 언제나 뺀다', '차이가 음수이면 버린다'],
    why: '인원이 똑같아야 하는데 힘만 맞추었습니다. 센 사람 하나를 여러 명과 겨루게 해서 차이가 실제보다 작게 나옵니다. 편마다 사람이 절반을 넘지 않는지 확인해야 합니다.',
    edits: {
      python: [[code`    best = 10**9
    if count < half:
        best = split(i + 1, count + 1, gap + a[i])
    if i - count < half:
        best = min(best, split(i + 1, count, gap - a[i]))
    return best`, code`    best = split(i + 1, count + 1, gap + a[i])
    best = min(best, split(i + 1, count, gap - a[i]))
    return best`]],
      c: [[code`    if (count < n / 2) {
        best = split(n, i + 1, count + 1, gap + a[i]);
    }
    if (i - count < n / 2) {
        int other = split(n, i + 1, count, gap - a[i]);
        best = other < best ? other : best;
    }`, code`    best = split(n, i + 1, count + 1, gap + a[i]);
    int other = split(n, i + 1, count, gap - a[i]);
    best = other < best ? other : best;`]],
      javascript: [[code`  let best = Infinity;
  if (count < half) best = split(i + 1, count + 1, gap + a[i]);
  if (i - count < half) best = Math.min(best, split(i + 1, count, gap - a[i]));
  return best;`, code`  const best = split(i + 1, count + 1, gap + a[i]);
  return Math.min(best, split(i + 1, count, gap - a[i]));`]],
    },
  },
  {
    id: 'AL-2004', topicId: 'algo-branch-and-bound', level: '기초', title: '갈래 중간에서 구한 한계', mistake: '같은 값',
    look: '담은 물건의 무게가 한도와 꼭 같게 해 보세요.',
    causes: ['담은 무게가 한도와 같아도 넘었다고 본다', '담지 않기로 한 물건을 다시 넣는다', '소수점 아래를 너무 일찍 버린다'],
    why: '무게의 합은 K를 넘지만 않으면 되므로 K와 같아도 됩니다. 같을 때도 넘었다고 보아 쓸 수 있는 갈래를 버렸습니다.',
    edits: {
      python: [[code`if weight > k:`, code`if weight >= k:`]],
      c: [[code`weight > k ? -1`, code`weight >= k ? -1`]],
      javascript: [[code`weight > k ? -1`, code`weight >= k ? -1`]],
    },
  },
  {
    id: 'AL-2009', topicId: 'algo-branch-and-bound', level: '중급', title: '표를 만들 수 없는 배낭', mistake: '잘못된 기준',
    look: '가볍지만 값이 아주 작은 물건을 넣어 보세요.',
    causes: ['가벼운 물건부터 놓고 한계를 구한다', '담지 않는 갈래로 내려가지 않는다', '한도에 꼭 맞는 물건을 담지 않는다'],
    why: '한계는 무게에 견준 값이 큰 것부터 담아야 맞습니다. 가벼운 것부터 담으면 한계가 실제보다 작게 나와 답이 있는 갈래를 버릴 수 있습니다.',
    edits: {
      python: [[code`items.sort(key=lambda item: -item[1] / item[0])
`, code`items.sort(key=lambda item: item[0])
`]],
      c: [[code`while (at > 0 && (long long)items[i][1] * goods[at - 1][0] > (long long)goods[at - 1][1] * items[i][0]) {`, code`while (at > 0 && items[i][0] < goods[at - 1][0]) {`]],
      javascript: [[code`items.sort((x, y) => y[1] / y[0] - x[1] / x[0]);`, code`items.sort((x, y) => x[0] - y[0]);`]],
    },
  },
];
