import { joinFiles } from '../listing';

/** 역슬래시를 C 코드에 적는 그대로 쓴다. */
export const raw = String.raw;

/** main 안의 코드만 적어 실행할 수 있는 전체 코드를 만든다. before가 없으면 body의 첫 줄은 4번째 줄이다. */
export function program(body: string, before = '', includes: readonly string[] = ['stdio.h']): string {
  const inner = body.split('\n').map(line => line && '    ' + line).join('\n');
  return `${includes.map(name => `#include <${name}>`).join('\n')}\n\n${before && before + '\n\n'}int main(void) {\n${inner}\n    return 0;\n}`;
}
/** 여러 파일로 된 코드. 이름은 main.c부터 적는다. */
export const sources = (files: Record<string, string>) => joinFiles(Object.entries(files).map(([name, code]) => ({ name, code })));
/** 풀이 파일에 처음 적어 두는 코드 */
export const starter = (id: string, title: string, body: string, before = '', includes?: readonly string[]) => `// ${id} · ${title}\n${program(body, before, includes)}\n`;
