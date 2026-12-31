import type { StudyLanguage as Language } from '../../types/ide';
import type { GrammarContent, GrammarTopic } from './types';

const list = (language: Language, prefix: string, rows: [string, string, number?][]): GrammarTopic[] =>
  rows.map(([title, summary, count = 0], i) => ({ id: `${prefix}-${String(i + 1).padStart(2, '0')}`, language, title, summary, count }));

export const grammarTopics: GrammarTopic[] = [
  ...list('python', 'PY', [
    ['변수와 자료형', '값에 이름을 붙이고 숫자, 글자, 참·거짓을 구분합니다.', 10],
    ['입력과 출력', 'input()으로 받고 print()로 원하는 모양을 만듭니다.', 10],
    ['연산자', '나누기와 나머지, 비교와 논리 연산을 씁니다.', 10],
    ['조건문', 'if, elif, else로 경우를 나눕니다.', 10],
    ['반복문', 'for와 while로 같은 일을 되풀이합니다.', 10],
    ['문자열', '글자를 꺼내고 자르고 찾습니다.', 10],
    ['리스트와 튜플', '여러 값을 순서대로 담고 고칩니다.', 10],
    ['딕셔너리와 집합', '이름표로 값을 찾고 겹치지 않게 모읍니다.', 10],
    ['함수와 변수의 범위', '코드를 묶어 이름을 붙이고 값을 주고받습니다.', 10],
    ['컴프리헨션', '한 줄로 새 목록을 만듭니다.', 10],
    ['예외 처리', '오류가 나도 멈추지 않게 합니다.', 10],
    ['클래스', '자료와 기능을 하나로 묶습니다.', 11],
  ]),
  ...list('c', 'C', [
    ['변수와 자료형', '자료형을 정해 값을 담을 자리를 만듭니다.', 10],
    ['printf와 scanf', '형식을 맞춰 출력하고 입력받습니다.', 10],
    ['연산자와 형 변환', '정수와 실수의 계산 차이를 다룹니다.', 10],
    ['조건문', 'if와 switch로 경우를 나눕니다.', 10],
    ['반복문', 'for와 while로 같은 일을 되풀이합니다.', 10],
    ['함수', '코드를 묶어 이름을 붙이고 값을 주고받습니다.', 11],
    ['배열', '같은 자료형의 값을 이어서 담습니다.', 10],
    ['문자열', '끝에 \\0이 붙는 글자 배열을 다룹니다.', 10],
    ['포인터', '값이 놓인 자리의 주소를 다룹니다.', 10],
    ['구조체', '서로 다른 값을 하나로 묶습니다.', 10],
    ['동적 메모리', '실행 중에 필요한 만큼 자리를 빌립니다.', 10],
    ['헤더와 파일 나누기', '큰 프로그램을 여러 파일로 나눕니다.', 11],
    ['비트 연산자', '정수를 비트로 보고 자리마다 켜고 끕니다.', 10],
    ['파일 입출력', '파일에 적고 다시 읽습니다.', 10],
  ]),
];

/** 주제를 열 때만 내용을 불러온다. 앱을 켤 때의 용량을 늘리지 않는다. */
export const grammarLoaders: Record<string, () => Promise<{ default: GrammarContent }>> = {
  'PY-01': () => import('./python/variables'),
  'PY-02': () => import('./python/inputOutput'),
  'PY-03': () => import('./python/operators'),
  'PY-04': () => import('./python/conditions'),
  'PY-05': () => import('./python/loops'),
  'PY-06': () => import('./python/strings'),
  'PY-07': () => import('./python/lists'),
  'PY-08': () => import('./python/dicts'),
  'PY-09': () => import('./python/functions'),
  'PY-10': () => import('./python/comprehensions'),
  'PY-11': () => import('./python/exceptions'),
  'PY-12': () => import('./python/classes'),
  'C-01': () => import('./c/variables'),
  'C-02': () => import('./c/inputOutput'),
  'C-03': () => import('./c/operators'),
  'C-04': () => import('./c/conditions'),
  'C-05': () => import('./c/loops'),
  'C-06': () => import('./c/functions'),
  'C-07': () => import('./c/arrays'),
  'C-08': () => import('./c/strings'),
  'C-09': () => import('./c/pointers'),
  'C-10': () => import('./c/structs'),
  'C-11': () => import('./c/memory'),
  'C-12': () => import('./c/headers'),
  'C-13': () => import('./c/bits'),
  'C-14': () => import('./c/files'),
};

export const topicOf = (id: string) => grammarTopics.find(topic => topic.id === id.slice(0, id.indexOf('-') + 3));
export const languageOf = (id: string): Language => id.startsWith('PY') ? 'python' : 'c';
export const fileOf = (id: string) => id + (languageOf(id) === 'python' ? '.py' : '.c');

/** 두 언어에서 같은 것을 다루는 주제. 위쪽에서 언어를 바꾸면 짝으로 옮겨 간다. */
const partners: readonly (readonly [string, string])[] = [['PY-01', 'C-01'], ['PY-02', 'C-02'], ['PY-03', 'C-03'], ['PY-04', 'C-04'], ['PY-05', 'C-05'], ['PY-06', 'C-08'], ['PY-07', 'C-07'], ['PY-09', 'C-06']];
export const partnerOf = (id: string) => { const pair = partners.find(each => each.includes(id)); return pair && pair[pair[0] === id ? 1 : 0]; };
