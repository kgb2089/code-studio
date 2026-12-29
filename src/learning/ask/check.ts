import { languageName } from '../../engines/languages';
import { normalizeOutput } from '../../grading/grading';
import type { ExecutionResult, Language } from '../../types/ide';
import type { RunSnippets } from '../exam/grade';
import { ALL_LEARNING_TOPICS } from '../index';
import { keyOf } from '../own/exchange';
import { cleanFields, issuesOf, limits, testName, type OwnFields, type OwnProblem } from '../own/records';
import { levels, type Level } from '../problemBank';

/** 이보다 적으면 우연히 통과하는 풀이를 가려내기 어렵다. */
export const leastTests = 3;

export interface Clue { input: string; first?: string; second?: string; stated?: string; error?: string }
export interface Asked {
  title: string;
  /** 받을 수 있을 때만 있다. */
  fields?: OwnFields;
  reason?: string;
  /** 까닭을 보여 주는 입력과 결과 */
  clue?: Clue;
  /** 이미 있는 문제의 번호 */
  same?: string;
}

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** 글, 숫자나 줄의 목록을 글로 읽는다. */
const text = (x: unknown): string => typeof x === 'string' ? x : typeof x === 'number' && Number.isFinite(x) ? String(x) : Array.isArray(x) && x.every(line => typeof line === 'string' || typeof line === 'number') ? x.join('\n') : '';
const squeeze = (x: string) => x.replace(/\s+/g, '').toLowerCase();

const names: Record<string, Language> = { python: 'python', python3: 'python', py: 'python', c: 'c', c17: 'c', javascript: 'javascript', js: 'javascript', node: 'javascript' };
export const languageFrom = (name: unknown, fallback: Language): Language => typeof name === 'string' && Object.hasOwn(names, name.toLowerCase()) ? names[name.toLowerCase()] : fallback;
function topicFrom(raw: unknown, asked: readonly string[]): string | undefined {
  // 요청한 뒤 창을 다시 열면 고른 주제가 달라져 있을 수 있어 답에 적힌 것을 먼저 믿는다.
  const name = squeeze(text(raw)), only = asked.length === 1 ? asked[0] : undefined;
  // ‘원형 큐’에는 ‘큐’도 들어 있으므로 이름이 긴 것을 고른다.
  return name ? ALL_LEARNING_TOPICS.filter(topic => name === topic.id || name.includes(squeeze(topic.title)) || name.includes(squeeze(topic.englishTitle))).sort((a, b) => b.title.length - a.title.length)[0]?.id ?? only : only;
}

/** 주석과 띄어쓰기만 다른 코드는 같은 풀이다. */
const bare = (code: string, language: Language) => (language === 'python' ? code.replace(/#.*$/gm, '') : code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).replace(/[\s;]+/g, '');
const modules = new Set('__future__ abc array bisect cmath collections copy dataclasses decimal enum fractions functools heapq itertools math operator re statistics string sys textwrap typing'.split(' '));
/** 저절로 실행하는 코드이므로 문제 풀이에 필요 없는 것은 실행하기 전에 거른다. C17과 JavaScript 엔진에는 밖으로 나가는 길이 없다. */
function unsafe(code: string, language: Language): string | undefined {
  if (language !== 'python') return;
  const lines = code.replace(/#.*$/gm, '');
  for (const [, from, list] of lines.matchAll(/(?:^|[;:])[ \t]*(?:from[ \t]+([\w.]+)[ \t]+import|import[ \t]+([^\n;]+))/gm))
    for (const name of from ? [from] : list.split(',')) { const top = name.trim().split(/[\s.]/)[0]; if (!modules.has(top)) return top; }
  return /\b(eval|exec|compile|open|__import__|__builtins__|__loader__|__globals__|__subclasses__)\b(?=\s*[([.])|\bsys\s*\.\s*modules\b/.exec(lines)?.[0];
}

const troubleOf = (result: ExecutionResult) => result.terminatedReason === 'compile_error' ? '컴파일하지 못했습니다' : result.terminatedReason === 'timeout' ? '시간 제한을 넘었습니다' : result.ok ? '출력이 너무 깁니다' : '실행하다가 오류가 났습니다';
const block = (value: string) => value.replace(/[ \t]+$/gm, '').replace(/\n+$/, '');

/** 문제 하나를 읽고 풀이 둘을 모든 입력으로 실행한다. 사용자가 멈췄거나 시작하지 못했으면 undefined다. */
export async function checkAsked(raw: Record<string, unknown>, language: Language, topicIds: readonly string[], level: Level, mine: readonly OwnProblem[], run: RunSnippets): Promise<Asked | undefined> {
  const title = text(raw.title).replace(/\s+/g, ' ').trim().slice(0, limits.title) || '제목 없는 문제', no = (reason: string, clue?: Clue): Asked => ({ title, reason, ...(clue ? { clue } : {}) });
  const statement = text(raw.statement), answers = [text(raw.answer), text(raw.check)], list = (x: unknown) => Array.isArray(x) ? x.filter(object) : [];
  if (!statement.trim()) return no('지문이 없습니다.');
  if (!answers.every(code => code.trim())) return no('풀이가 두 개 있어야 합니다.');
  if (bare(answers[0], language) === bare(answers[1], language)) return no('두 풀이가 같은 코드입니다. 서로 다른 방법으로 풀어야 답을 견줄 수 있습니다.');
  for (const code of answers) { const found = unsafe(code, language); if (found) return no(`풀이에 쓸 수 없는 것이 있습니다 (${found}).`); }
  const samples = list(raw.samples).slice(0, limits.samples).map(test => ({ input: block(text(test.input)), stated: block(text(test.output)) })), seen = new Set<string>();
  const shown = samples.filter(({ input }) => !seen.has(input) && seen.add(input));
  if (!shown.length) return no('예시가 없습니다.');
  const hidden = list(raw.tests ?? raw.hidden).map(test => ({ label: text(test.label).slice(0, limits.label), input: block(text(test.input)) })).filter(({ input }) => !seen.has(input) && seen.add(input)).slice(0, limits.hidden);
  if (hidden.length < leastTests) return no(`숨겨진 테스트가 ${hidden.length}개입니다. 서로 다른 입력이 ${leastTests}개 이상 있어야 합니다.`);
  const inputs = [...shown, ...hidden].map(({ input }) => input), nameOf = (i: number) => testName(i, shown.length), outputs: string[][] = [];
  if (inputs.some(input => input.length > limits.test)) return no('입력이 너무 깁니다.');

  for (const [n, code] of answers.entries()) {
    const order = n ? '두 번째' : '첫 번째', bad = (result: ExecutionResult) => !result.ok || !!result.stdoutTruncated || result.stdout.length > limits.test;
    const results = await run(language, inputs.map(stdin => ({ code, stdin })), bad);
    if (!results) return;
    const at = results.findIndex(bad);
    if (at >= 0) return no(`${order} 풀이가 ${nameOf(at)}에서 ${troubleOf(results[at])}.`, { input: inputs[at], error: (results[at].stderr || results[at].compileOutput || '').trim().slice(0, 1500) });
    if (results.length < inputs.length) return;
    const silent = results.findIndex(result => !result.stdout.trim());
    if (silent >= 0) return no(`${order} 풀이가 ${nameOf(silent)}에서 아무것도 출력하지 않았습니다.`, { input: inputs[silent] });
    outputs.push(results.map(result => result.stdout.trimEnd()));
  }
  const [first, second] = outputs, apart = first.findIndex((output, i) => normalizeOutput(output) !== normalizeOutput(second[i]));
  if (apart >= 0) return no(`두 풀이의 답이 ${nameOf(apart)}에서 다릅니다.`, { input: inputs[apart], first: first[apart], second: second[apart] });
  const wrong = shown.findIndex(({ stated }, i) => stated.trim() && normalizeOutput(stated) !== normalizeOutput(first[i]));
  if (wrong >= 0) return no(`${nameOf(wrong)}에 적힌 답이 실행한 결과와 다릅니다.`, { input: inputs[wrong], first: first[wrong], stated: shown[wrong].stated });
  if (new Set(first.map(normalizeOutput)).size === 1) return no('모든 테스트의 답이 같습니다. 답 하나만 출력하는 코드도 통과합니다.');

  const fields = cleanFields({
    title, level: levels.find(each => each === text(raw.level).trim()) ?? level, topicId: topicFrom(raw.topic, topicIds), statement, input: text(raw.input), output: text(raw.output), hint: text(raw.hint), from: 'ai',
    samples: shown.map(({ input }, i) => ({ input, output: first[i] })), hidden: hidden.map(({ label, input }, i) => ({ label, input, output: first[shown.length + i] })), answers: { [language]: answers[0] },
  }), issue = issuesOf(fields)[0], key = keyOf(fields), same = mine.find(problem => keyOf(problem) === key)?.id;
  return issue ? no(issue.message) : { title, fields, ...(same ? { same } : {}) };
}

const quote = (name: string, value: string | undefined) => value === undefined || value === '' ? [] : [`${name}:`, '```', value.length > 600 ? value.slice(0, 600) + '…' : value, '```'];
/** 받지 못한 문제를 고쳐 달라고 할 글 */
export function repairText(failed: readonly Asked[], language: Language): string {
  return ['방금 준 문제를 학습 앱에서 실행해 보니 아래 문제를 받을 수 없었습니다. 원인을 찾아 고친 뒤, 고친 문제만 앞에서와 같은 JSON 형식으로 다시 주세요. 지문, 예시와 두 풀이가 서로 맞는지 다시 확인하고, 두 풀이는 서로 다른 방법으로 짜 주세요.', `풀이 언어는 ${languageName(language)}입니다.`,
    ...failed.flatMap(({ title, reason, clue }, i) => ['', `## ${i + 1}. ${title}`, reason ?? '', ...(clue ? [...quote('입력', clue.input), ...quote('예시에 적힌 답', clue.stated), ...quote(clue.stated ? '실행한 결과' : '첫 번째 풀이의 답', clue.first), ...quote('두 번째 풀이의 답', clue.second), ...quote('오류', clue.error)] : [])])].join('\n') + '\n';
}
