import css from './page.css?raw';
import { blockNode, headingsOf, toHtml, type Node } from './page';
import { createBook, limits, readBook, type Textbook } from './records';

export const bookFormat = 'code-studio-textbook-v1';
export const maxBookFile = limits.book * 3;
const dataId = 'code-studio-textbook';

/** 어디서나 읽고 인쇄할 수 있는 HTML 하나로 만든다. 프로그램은 넣지 않고, 다시 받을 때 쓸 자료만 글로 담는다. */
export function bookFile(book: Textbook): { name: string; text: string } {
  const headings = headingsOf(book), page: Node = { tag: 'main', cls: 'bk-page', children: [
    { tag: 'h1', children: [book.title] },
    ...(headings.length > 2 ? [{ tag: 'section', cls: 'bk-toc', children: [{ tag: 'strong', children: ['차례'] }, { tag: 'ol', children: headings.map((text): Node => ({ tag: 'li', children: [text] })) }] }] : []),
    ...book.blocks.map(blockNode)] };
  // </script>가 들어 있어도 자료가 끊기지 않게 <를 바꾸어 적는다.
  const data = JSON.stringify({ format: bookFormat, book: { title: book.title, blocks: book.blocks } }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const title = toHtml(book.title), name = book.title.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').slice(0, 40) || '이름없음';
  return { name: `교재_${name}.html`, text: `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>${title}</title>
<style>
body { margin: 0; background: white; font-family: -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif; }
main { max-width: 800px; margin: 0 auto; padding: 32px 18px 60px; }
@page { margin: 14mm; }
@media print { main { max-width: none; padding: 0; } }
${css}</style>
</head>
<body>
${toHtml(page)}
<script type="application/json" id="${dataId}">${data}</script>
</body>
</html>
` };
}

/** 내보낸 파일에서 자료만 꺼내 검사한다. HTML은 화면에 넣지 않는다. */
export function readBookFile(source: string, now = Date.now()): Textbook {
  const start = source.lastIndexOf(`<script type="application/json" id="${dataId}">`), end = source.indexOf('</script>', start);
  if (start < 0 || end < 0) throw new Error('Code Studio에서 내보낸 교재 파일이 아닙니다.');
  let data: { format?: unknown; book?: { title?: unknown; blocks?: unknown } } | null;
  try { data = JSON.parse(source.slice(source.indexOf('>', start) + 1, end)); } catch { throw new Error('내용을 읽을 수 없습니다. 받는 중에 잘렸을 수 있습니다.'); }
  if (data?.format !== bookFormat) throw new Error(typeof data?.format === 'string' && data.format.startsWith('code-studio-textbook-') ? '더 새로운 앱에서 만든 교재입니다. 앱을 업데이트한 뒤 다시 여세요.' : 'Code Studio에서 내보낸 교재 파일이 아닙니다.');
  const fresh = createBook('받은 교재', now), book = readBook({ ...fresh, title: data.book?.title, blocks: data.book?.blocks }, true);
  if (!book) throw new Error('교재의 내용이 손상되어 받을 수 없습니다.');
  return book;
}
