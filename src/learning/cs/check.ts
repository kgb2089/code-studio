import type { CsQuestion, Grid } from './types';

export interface CsVerdict { right: boolean; note: string; /** 빈칸마다 맞았는지 */ marks?: boolean[] }

const plainText = (text: string) => text.normalize('NFKC').trim();
/** 띄어쓰기, 대소문자와 묶음표를 가리지 않는다. */
const loose = (text: string) => plainText(text).toLowerCase().replace(/[\s\-_·.,()]/g, '');
const bare = (text: string) => plainText(text).replace(/\s/g, '').toLowerCase();
/** 수는 값으로, 192.168.0.1 같은 주소는 점까지 견준다. 나머지는 너그럽게 본다. */
function same(mine: string, answer: string) {
  const a = readNumber(mine), b = readNumber(answer);
  if (a !== undefined && b !== undefined) return a === b;
  return /\d\.\d/.test(answer) ? bare(mine) === bare(answer) : loose(answer) === loose(mine) && signed(mine) === signed(answer);
}
const signed = (text: string) => /^[-−–]\s*\d/.test(plainText(text));
export const sameWord = (mine: string, answers: readonly string[]) => !!loose(mine) && answers.some(answer => same(mine, answer));

/** 단위와 쉼표가 붙어 있어도 읽는다. 분수도 쓸 수 있다. */
export function readNumber(text: string, unit = ''): number | undefined {
  let value = plainText(text).replace(/^[−–]\s*/, '-').replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  const tail = plainText(unit).toLowerCase();
  if (tail && value.toLowerCase().endsWith(tail)) value = value.slice(0, -tail.length).trim();
  const parts = /^([+-]?\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?$/.exec(value);
  if (!parts || parts[2] && !Number(parts[2])) return;
  return Number(parts[1]) / Number(parts[2] ?? 1);
}
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));

const blankPattern = /\[\[(\d+)\]\]/;
export const blankAt = (cell: string) => { const found = blankPattern.exec(cell); return found ? Number(found[1]) - 1 : undefined; };
export const blankCount = (grid: Grid) => grid.rows.flat().filter(cell => blankAt(cell) !== undefined).length;
export const answerCount = (question: CsQuestion) => question.form === 'fill' ? question.blanks.length : question.form === 'essay' ? 2 : 1;
/** 서술형의 만점 */
export const fullMarks = (question: CsQuestion) => question.form === 'essay' ? question.marks.reduce((sum, [, points]) => sum + points, 0) : 0;

/** 문제 번호로 섞어 늘 같은 차례가 되게 한다. 답과 같은 차례로 나오지 않는다. */
export function mixOrder(id: string, count: number): number[] {
  let seed = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = (seed >>> 16) % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  return count > 1 && order.every((value, i) => value === i) ? [...order.slice(1), order[0]] : order;
}

/** 고르기와 차례 맞추기의 답은 번호를 쉼표로 이은 글이다. */
export const picked = (answer: string) => answer ? answer.split(',').map(Number) : [];
export const isReady = (question: CsQuestion, answers: readonly string[]) => question.form === 'order' ? picked(answers[0]).length === question.items.length : question.form === 'essay' ? !!answers[0].trim() : answers.every(answer => answer.trim());

export function gradeCs(question: CsQuestion, answers: readonly string[]): CsVerdict {
  const say = (right: boolean, wrong: string, marks?: boolean[]): CsVerdict => ({ right, note: right ? '맞았습니다.' : wrong, ...(marks ? { marks } : {}) });
  switch (question.form) {
    case 'choice': {
      const mine = picked(answers[0]), right = mine.length === question.right.length && question.right.every(at => mine.includes(at));
      return say(right, question.right.length === 1 ? '아직 아닙니다.' : mine.some(at => !question.right.includes(at)) ? '맞지 않는 것이 섞여 있습니다.' : '더 고를 것이 있습니다.');
    }
    case 'number': {
      const mine = readNumber(answers[0], question.unit);
      return say(mine !== undefined && close(mine, question.answer), mine === undefined ? '숫자로 적으세요.' : '아직 아닙니다.');
    }
    case 'word': return say(sameWord(answers[0], question.answers), '아직 아닙니다.');
    case 'order': {
      const mine = picked(answers[0]), at = question.items.findIndex((_, i) => mine[i] !== i);
      return say(at < 0, `${at + 1}번째부터 다릅니다.`);
    }
    case 'fill': {
      const marks = question.blanks.map((list, i) => sameWord(answers[i] ?? '', list)), left = marks.filter(mark => !mark).length;
      return say(!left, `빈칸 ${marks.length}개 가운데 ${left}개가 다릅니다.`, marks);
    }
    // 답은 쓴 글과, 들어 있다고 고른 기준의 번호다.
    case 'essay': {
      const mine = picked(answers[1] ?? ''), got = question.marks.reduce((sum, [, points], i) => sum + (mine.includes(i) ? points : 0), 0), full = fullMarks(question);
      return { right: got === full, note: got === full ? `${full}점 만점입니다.` : `${full}점 가운데 ${got}점입니다.` };
    }
  }
}
/** 해설에 보여 줄 답 */
export function answerText(question: CsQuestion): string {
  switch (question.form) {
    case 'choice': return question.right.map(at => question.options[at]).join('\n');
    case 'number': return question.answer.toLocaleString('en-US', { maximumFractionDigits: 6 }) + question.unit;
    case 'word': return question.answers.slice(0, 2).join(' · ');
    case 'order': return question.items.map((item, i) => `${i + 1}. ${item}`).join('\n');
    case 'fill': return question.blanks.map((list, i) => `${i + 1}번 빈칸: ${list[0]}`).join('\n');
    case 'essay': return question.lines.join('\n');
  }
}
