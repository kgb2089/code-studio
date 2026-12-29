import { languageName } from '../../engines/languages';
import type { Language } from '../../types/ide';
import type { ExamBook } from '../exam/records';
import { topicOf, weakTopics } from '../exam/records';
import { ALL_LEARNING_TOPICS, getLearningTopicById } from '../index';
import type { OwnProblem } from '../own/records';
import type { Level } from '../problemBank';
import { gaps, idOf, kindOf, type TodayBook } from '../today';

/** AI의 답에 적게 하는 형식의 이름. 사람끼리 주고받는 문제 파일과 다르다. */
export const askFormat = 'code-studio-ai-v1';
export const askCounts = [1, 2, 3, 5] as const;
export const noteLimit = 300;

export interface Ask {
  /** 하나 이상. 여럿이면 문제마다 하나씩 쓴다. */
  topicIds: readonly string[];
  level: Level;
  count: number;
  language: Language;
  /** 더 바라는 것 */
  note: string;
}

const about: Record<Level, string> = {
  입문: '반복문과 조건문만 알아도 풀 수 있습니다. 주제의 기본 동작 한 가지만 묻습니다.',
  기초: '주제의 대표적인 방법을 그대로 써서 풉니다. 놓치기 쉬운 경우가 한두 개 있습니다.',
  중급: '주제의 방법에 생각을 하나 더해야 풉니다. 단순하게 풀면 틀리거나 느려집니다.',
};
const rules: Record<Language, string> = {
  python: 'Python 3의 표준 모듈만 씁니다. 파일, 네트워크, eval, exec은 쓰지 않습니다. 입력은 input()이나 sys.stdin으로 읽습니다.',
  c: 'C17 표준 라이브러리만 쓰고 main 함수 하나로 실행됩니다. 배열의 크기와 정수의 범위를 넘지 않게 합니다. 문자열 안의 \\n은 JSON에서 \\\\n으로 적습니다.',
  javascript: "Node.js처럼 실행합니다. 입력은 require('fs').readFileSync(0, 'utf8')로 한 번에 읽고 console.log로 출력합니다. 다른 모듈은 쓰지 않습니다.",
};
/** 요청문까지 함께 붙여넣어도 본보기를 문제로 읽지 않는다. */
export const placeholder = '첫 번째 풀이의 전체 코드';
const example = (language: Language) => JSON.stringify({
  format: askFormat, language,
  problems: [{
    title: '짧은 제목', topic: '주제 이름', level: '난이도', statement: '무엇이 주어지고 무엇을 구하는지', input: '줄마다 무엇이 오는지와 값의 범위', output: '무엇을 어떤 모양으로 출력하는지',
    samples: [{ input: '5\n3 1 4 1 5', output: '14' }], tests: [{ label: '값이 하나일 때', input: '1\n7' }],
    hint: '답을 알려 주지 않는 한두 문장', answer: placeholder, check: '다른 방법으로 짠 두 번째 풀이의 전체 코드',
  }],
}, null, 2);

/** AI의 대화창에 붙여넣을 글. 사용자의 코드나 기록은 넣지 않는다. */
export function requestText({ topicIds, level, count, language, note }: Ask, known: readonly string[] = []): string {
  const topics = topicIds.flatMap(id => getLearningTopicById(id) ?? []), name = languageName(language), wish = note.trim().slice(0, noteLimit);
  const lines = [
    `코딩 연습 문제 ${count}개를 한국어로 만들어 주세요. 제가 쓰는 학습 앱에서 풀이를 실제로 실행해 검사한 뒤 넣습니다.`, '',
    '## 만들 문제',
    `- 주제: ${topics.map(topic => `${topic.title} (${topic.englishTitle.replace(/\s*\(.*\)/, '')})`).join(', ')}${topics.length > 1 ? '. 문제마다 하나씩 다른 주제를 씁니다.' : ''}`,
    `- 난이도: ${level}. ${about[level]}`,
    `- 풀이 언어: ${name}`,
    ...(wish ? [`- 더 바라는 것: ${wish.replace(/\s+/g, ' ')}`] : []),
    ...(known.length ? [`- 앱에 이미 있는 문제와 겹치지 않게 해 주세요: ${known.join(', ')}`] : []), '',
    '## 지킬 것',
    '- 상황이 있는 새 이야기로 씁니다. 알려진 문제를 옮기지 않습니다. 지문에 풀이 방법을 적지 않습니다.',
    '- 같은 입력에는 답이 하나뿐이어야 합니다. 답이 여럿일 수 있으면 어느 것을 출력할지 지문에 적습니다. 소수점이 있는 수, 난수와 날짜는 쓰지 않습니다.',
    '- 표준 입력으로 읽고 표준 출력으로 답만 출력합니다. 입력이 없는 문제는 만들지 않습니다.',
    '- samples에는 예시 1~2개를 입력과 출력까지 적습니다. 직접 따라가 보고 맞는지 확인하세요.',
    '- tests에는 서로 다른 입력 8개를 적습니다. 가장 작은 값, 같은 값, 끝에 답이 있는 경우처럼 틀리기 쉬운 경우를 넣고 label에 어떤 경우인지 적습니다. 출력은 적지 않습니다. 앱이 실행해서 채웁니다.',
    '- 모든 입력은 지문의 범위와 형식을 지키고 500자를 넘지 않습니다.',
    `- answer와 check는 같은 문제를 **서로 다른 방법**으로 푼 ${name} 코드입니다. answer는 배울 만한 풀이로, check는 모든 경우를 해 보는 것처럼 단순하고 확실한 방법으로 짭니다. 앱은 두 결과가 모두 같을 때만 문제를 받습니다.`,
    `- ${rules[language]}`,
    '- 풀이에는 처음 배우는 사람을 위한 한국어 주석을 조금만 답니다.', '',
    '## 답하는 형식',
    '아래 모양의 JSON 하나만 코드 블록에 담아 주세요. 앞뒤에 설명을 붙이지 말고, 코드의 줄바꿈은 \\n으로 적습니다.', '',
    '```json', example(language), '```',
  ];
  return lines.join('\n') + '\n';
}

/** 모의시험과 오늘의 복습에서 틀린 채로 남은 주제. 많이 틀린 것부터 준다. */
export function weakTopicIds(exams?: ExamBook, review?: TodayBook, own: readonly OwnProblem[] = []): string[] {
  const missed = new Map<string, number>(), add = (id: string | undefined, by: number) => { if (id && getLearningTopicById(id)) missed.set(id, (missed.get(id) ?? 0) + by); };
  for (const score of weakTopics(exams?.results ?? [])) add(score.topicId, score.missed);
  for (const [key, card] of Object.entries(review?.cards ?? {})) if (kindOf(key) === 'bank' && card.wrong && card.step < gaps.bank.length) {
    const id = idOf(key); add(own.find(problem => problem.id === id)?.topicId ?? topicOf(id), 1);
  }
  return [...missed].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
/** 서로 다른 주제를 고른다. */
export function mixTopics(count: number, random: () => number = Math.random): string[] {
  const left = ALL_LEARNING_TOPICS.map(topic => topic.id), picked: string[] = [];
  while (picked.length < count && left.length) picked.push(...left.splice(Math.floor(random() * left.length), 1));
  return picked;
}
