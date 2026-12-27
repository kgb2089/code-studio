/** 여러 파일로 된 코드는 파일마다 이 줄로 시작하는 글 하나로 적는다. 답 확인과 줄 번호가 한 파일일 때와 같은 방법으로 움직인다. */
const mark = /^\/\/ ── ([\w.-]+\.[ch]) ──$/;

export interface SourceFile { name: string; code: string }

export const joinFiles = (files: readonly SourceFile[]) => files.map(({ name, code }) => `// ── ${name} ──\n${code.replace(/\n+$/, '')}`).join('\n');

/** 한 파일이면 undefined다. */
export function splitFiles(text: string): SourceFile[] | undefined {
  if (!mark.test(text.split('\n', 1)[0])) return undefined;
  const files: SourceFile[] = [];
  for (const line of text.split('\n')) {
    const name = mark.exec(line)?.[1];
    if (name) files.push({ name, code: '' }); else files.at(-1)!.code += line + '\n';
  }
  return files;
}
/** 실행할 이름과 내용. main.c에서 시작한다. */
export function snippetFiles(text: string, filename: string): { filename: string; code: string; files: Record<string, string> } {
  const files = splitFiles(text);
  if (!files) return { filename, code: text, files: { [filename]: text } };
  const start = files.find(file => file.name === 'main.c') ?? files[0];
  return { filename: start.name, code: start.code, files: Object.fromEntries(files.map(file => [file.name, file.code])) };
}

export interface ListedLine { text: string; /** 글 전체에서 센 번호. 답을 적을 때 쓴다. */ at: number; /** 그 파일에서 센 번호. 0이면 파일 이름을 적은 줄이다. */ line: number; file?: string }
export function listLines(text: string): ListedLine[] {
  let file: string | undefined, line = 0;
  return text.split('\n').map((each, i) => {
    const name = mark.exec(each)?.[1];
    if (name) { file = name; line = 0; return { text: name, at: i + 1, line: 0, file }; }
    return { text: each, at: i + 1, line: ++line, file };
  });
}
/** 화면에 적을 줄 이름 */
export function lineName(text: string, at: number): string {
  const found = listLines(text)[at - 1];
  return found?.file ? `${found.file}의 ${found.line}번째 줄` : `${at}번째 줄`;
}
