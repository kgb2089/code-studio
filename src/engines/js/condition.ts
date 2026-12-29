import type { ConditionNode } from '../breakCondition';

/** 계산하지 못한 까닭. 다른 언어의 조건과 같은 이름을 쓴다. */
export class ConditionFailure extends Error {}
export const unable = (reason: string): never => { throw new ConditionFailure(reason); };

/** 변수와 객체를 읽는 방법. 실행 중에는 진짜 값을, 기록을 찾을 때는 적어 둔 값을 읽는다. */
export interface ConditionReader {
  name(name: string): unknown;
  field(of: object, key: string): unknown;
  has(of: object, key: string): boolean;
  same(a: object, b: object): boolean;
}
const isObject = (value: unknown): value is object => (typeof value === 'object' && value !== null) || typeof value === 'function';

/** 해석한 조건을 JavaScript의 뜻대로 계산한다. 함수를 부르지 않고 값을 읽기만 한다. */
export function evaluateCondition(node: ConditionNode, reader: ConditionReader): unknown {
  const run = (each: ConditionNode): unknown => evaluateCondition(each, reader);
  /** 객체를 숫자나 글로 바꾸면 사용자의 함수가 불릴 수 있다. */
  const plain = (value: unknown): any => isObject(value) || typeof value === 'symbol' ? unable('type') : value;
  const read = (of: unknown, key: unknown): unknown => {
    if (of === null || of === undefined) return unable('key');
    const name = String(plain(key));
    if (typeof of === 'string') return name === 'length' ? of.length : /^(?:0|[1-9]\d*)$/.test(name) ? of[Number(name)] : unable('missing');
    return isObject(of) ? reader.field(of, name) : undefined;
  };
  switch (node.type) {
    case 'number': return Number(node.text);
    case 'text': return node.text;
    case 'constant': return node.code === 'undefined' ? undefined : node.value;
    case 'name': return reader.name(node.name);
    case 'group': return run(node.of);
    case 'not': return !run(node.of);
    case 'sign': { const value = plain(run(node.of)); return node.op === '-' ? -value : node.op === '~' ? ~value : typeof value === 'bigint' ? unable('type') : +value; }
    case 'logic': { let value: unknown; for (const part of node.parts) { value = run(part); if (!value === (node.op === 'and')) return value; } return value; }
    case 'index': return read(run(node.of), run(node.at));
    case 'field': return read(run(node.of), node.name);
    case 'compare': {
      const left = run(node.left), right = run(node.right), { op } = node;
      if (op === 'in') return isObject(right) ? reader.has(right, String(plain(left))) : unable('type');
      if (/^[=!]==?$/.test(op)) {
        const same = isObject(left) && isObject(right) ? reader.same(left, right) : op.length === 3 ? left === right : isObject(left) || isObject(right) ? (left ?? right) == null ? false : unable('type') : left == right;
        return same === (op[0] === '=');
      }
      const a = plain(left), b = plain(right);
      return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b;
    }
    case 'math': {
      const a = plain(run(node.left)), b = plain(run(node.right));
      if ((typeof a === 'bigint') !== (typeof b === 'bigint') && !(node.op === '+' && (typeof a === 'string' || typeof b === 'string'))) return unable('type');
      if (typeof b === 'bigint' && !b && /[/%]/.test(node.op)) return unable('zero');
      switch (node.op) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '%': return a % b;
        case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; default: return a >> b;
      }
    }
    default: return unable('other');
  }
}
