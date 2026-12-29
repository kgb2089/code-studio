import { fileFormat } from '../own/exchange';
import { placeholder } from './request';

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
export const maxAnswer = 600_000;

/**
 * start의 괄호부터 짝이 맞는 곳까지 읽는다. AI와 메신저가 자주 만드는 흠은 고쳐 읽는다.
 * 글자 안의 줄바꿈, 둥근 따옴표, 맨 끝의 쉼표와 JSON에 없는 \ 표시가 그렇다.
 */
function readAt(text: string, start: number): { value?: unknown; end: number } | 'cut' {
  let out = '', depth = 0, closing = '';
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (closing) {
      if (c === '\\') {
        const next = text[++i];
        if (next === undefined) return 'cut';
        out += next === 'u' && /^[\da-f]{4}$/i.test(text.slice(i + 1, i + 5)) || '"\\/bfnrt'.includes(next) ? c + next : next === "'" || next === '\n' ? next === '\n' ? '\\n' : next : '\\\\' + next;
      } else if (c === closing) { out += '"'; closing = ''; }
      else out += c === '"' ? '\\"' : c === '\n' ? '\\n' : c === '\t' ? '\\t' : c < ' ' ? '' : c;
      continue;
    }
    if (c === '"' || c === '“') { closing = c === '"' ? '"' : '”'; out += '"'; continue; }
    if (c === '}' || c === ']') { out = out.replace(/,\s*$/, '') + c; if (--depth === 0) { try { return { value: JSON.parse(out), end: i + 1 }; } catch { return { end: i + 1 }; } } continue; }
    if (c === '{' || c === '[') depth++;
    out += c;
  }
  return 'cut';
}

export interface Answer { problems: Record<string, unknown>[]; language?: string; /** 글이 중간에서 끊겨 빠진 문제가 있다. */ cut: boolean }
const looksRight = (x: unknown): x is Record<string, unknown> => object(x) && 'title' in x && 'statement' in x;

/** 붙여 넣은 글에서 문제를 찾는다. 앞뒤의 말과 코드 블록 표시는 건너뛴다. 문제가 없으면 까닭을 던진다. */
export function readAnswer(source: string): Answer {
  const text = source.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  if (!text.trim()) throw new Error('AI의 답을 붙여넣으세요.');
  if (text.length > maxAnswer) throw new Error('글이 너무 깁니다. AI의 답만 복사했는지 확인하세요.');
  const problems: Record<string, unknown>[] = [];
  let language: string | undefined, cut = false, broken = false;
  const collect = (value: unknown): boolean => {
    if (Array.isArray(value)) return value.map(collect).some(Boolean);
    if (looksRight(value)) { problems.push(value); return true; }
    if (!object(value) || !Array.isArray(value.problems)) return false;
    if (value.format === fileFormat) throw new Error('다른 사람이 내보낸 문제 파일입니다. 내 문제의 파일에서 받기로 여세요.');
    if (typeof value.language === 'string') language ??= value.language;
    // 형식이 다른 문제도 까닭을 알려 주려고 함께 넘긴다.
    problems.push(...value.problems.map(item => object(item) ? item : {}).filter(item => item.answer !== placeholder));
    return true;
  };
  for (let i = text.search(/[{[]/); i >= 0 && i < text.length;) {
    const read = readAt(text, i);
    if (read !== 'cut' && collect(read.value)) i = read.end;
    else {
      // 바깥이 끊겼거나 깨졌어도 안쪽에 온전한 문제가 있을 수 있다.
      if (/^[{[]\s*["“{]/.test(text.slice(i, i + 200))) { if (read === 'cut') cut = true; else if (read.value === undefined) broken = true; }
      i++;
    }
    const next = text.slice(i).search(/[{[]/); i = next < 0 ? -1 : i + next;
  }
  if (!language) language = /["“]language["”]\s*:\s*["“](\w+)["”]/.exec(text)?.[1];
  if (problems.length) return { problems: problems.slice(0, 20), ...(language ? { language } : {}), cut };
  throw new Error(cut ? '답이 중간에서 끊겼습니다. AI의 답을 끝까지 복사했는지 보고, 끝까지 복사했다면 문제 수를 줄여 다시 요청하세요.'
    : broken ? '문제의 형식이 깨져 읽을 수 없습니다. AI에게 “JSON 형식을 바르게 고쳐 다시 줘”라고 하세요.' : '문제를 찾지 못했습니다. AI의 답을 처음부터 끝까지 복사했는지 확인하세요.');
}
