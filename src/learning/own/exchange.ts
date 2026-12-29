import { cleanFields, fieldsOf, issuesOf, limits, readFields, type OwnFields, type OwnProblem } from './records';

/** 문제 파일의 형식. 프로젝트 백업과 섞이지 않게 이름을 따로 둔다. */
export const fileFormat = 'code-studio-problems-v1';
export const maxFileSize = 4_000_000;

export function problemFile(problems: readonly OwnProblem[], withAnswers: boolean): { name: string; text: string } {
  const list = problems.map(problem => { const { answers, ...rest } = fieldsOf(problem); return withAnswers ? { ...rest, answers } : rest; });
  // 파일 앱과 메신저가 바꾸지 않는 글자만 쓴다.
  const title = problems.length === 1 ? problems[0].title.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').slice(0, 40) || problems[0].id : `${problems.length}개`;
  return { name: `내문제_${title}.json`, text: JSON.stringify({ format: fileFormat, problems: list }, null, 2) + '\n' };
}

export interface Received {
  title: string;
  /** 넣을 수 있을 때만 있다. */
  fields?: OwnFields;
  reason?: string;
  /** 이미 내 문제에 있는 문제의 번호 */
  same?: string;
}
/** 제목, 지문과 테스트가 같으면 같은 문제다. */
export const keyOf = ({ title, statement, samples, hidden }: OwnFields) => JSON.stringify([title, statement, samples, hidden.map(({ input, output }) => [input, output])]);

/** 받은 파일을 읽어 문제마다 넣을 수 있는지 알려 준다. 문제 파일이 아니면 까닭을 던진다. */
export function readProblemFile(source: string, mine: readonly OwnProblem[]): Received[] {
  let data: { format?: unknown; problems?: unknown } | null;
  try { data = JSON.parse(source.replace(/^\ufeff/, '')); } catch { throw new Error('내용을 읽을 수 없습니다. 받는 중에 잘렸거나 문제 파일이 아닙니다.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.format !== 'string' || !data.format.startsWith('code-studio-')) throw new Error('Code Studio의 문제 파일이 아닙니다.');
  if (data.format !== fileFormat) throw new Error(data.format.startsWith('code-studio-problems-') ? '더 새로운 앱에서 만든 문제 파일입니다. 앱을 업데이트한 뒤 다시 여세요.' : '백업 파일입니다. 설정의 백업에서 여세요.');
  if (!Array.isArray(data.problems) || !data.problems.length) throw new Error('파일에 문제가 없습니다.');
  if (data.problems.length > limits.problems) throw new Error(`한 파일에서 ${limits.problems}개까지 받을 수 있습니다.`);
  const known = new Map(mine.map(problem => [keyOf(problem), problem.id])), here = new Set<string>();
  return data.problems.map((raw: unknown, i): Received => {
    const read = readFields(raw), fallback = `${i + 1}번째 문제`;
    if (!read) return { title: fallback, reason: '빠졌거나 형식이 다른 항목이 있습니다.' };
    const fields = cleanFields(read), title = fields.title.slice(0, limits.title) || fallback, issue = issuesOf(fields)[0];
    if (issue) return { title, reason: issue.message };
    const key = keyOf(fields), same = known.get(key);
    if (here.has(key)) return { title, reason: '이 파일에 같은 문제가 또 있습니다.' };
    here.add(key);
    return { title, fields, ...(same ? { same } : {}) };
  });
}
