import { format, inspect as real } from 'node:util';
import { describe, expect, it } from 'vitest';
import { formatLog, inspect, quoted, width } from '../src/engines/js/inspect';

class Foo { a = 1; #hidden = 2; read() { return this.#hidden; } }
class Bar extends Foo { get z() { return 1; } }
const words = ['a', 'hello', "it's", '한글', 'x-y', 'longer words here', 'multi\nline', '', 'z\t', '가나다라마바사아자차', 'he said "hi"', 'both \' and "'];

describe('console.log가 값을 보여 주는 모양', () => {
  it('배열, 객체, Map, Set, 클래스와 순환 참조를 섞은 3,000개가 Node.js와 같다', () => {
    let seed = 11; const pick = (size: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % size; }, word = () => words[pick(words.length)], many = <T,>(size: number, make: () => T) => Array.from({ length: pick(size) }, make);
    const make = (depth: number): unknown => {
      switch (pick(depth > 4 ? 8 : 21)) {
        case 0: return pick(1000); case 1: return -pick(10); case 2: return pick(100) / 7; case 3: case 4: return word(); case 5: return [true, false, null, undefined, NaN, -0, Infinity][pick(7)]; case 6: return BigInt(pick(99)); case 7: return Symbol('s');
        case 8: case 9: return many(12, () => make(depth + 1)); case 10: return many(130, () => pick(1000)); case 11: case 12: return Object.fromEntries(many(7, () => [word(), make(depth + 1)])); case 13: return new Map(many(5, () => [make(depth + 1), make(depth + 1)])); case 14: return new Set(many(9, () => make(depth + 1)));
        case 15: return Object.assign(new Foo(), { b: make(depth + 1) }); case 16: return new Bar(); case 17: return [function foo() {}, () => 1, class A {}, class B extends Foo {}, async () => {}, function* g() {}][pick(6)]; case 18: return [new Date(0), /ab+/gi, new Uint8Array(pick(9)), Object.create(null)][pick(4)];
        case 19: { const list: unknown[] = [1, , 3]; list.length = pick(6); return list; } default: { const loop: Record<string, unknown> = { n: 1 }; loop.self = loop; loop.list = [loop, make(depth + 1)]; return loop; }
      }
    };
    for (let i = 0; i < 3000; i++) { const value = make(0); expect(inspect(value)).toBe(real(value)); }
  });
  it('%d, %s 같은 자리를 Node.js처럼 채운다', () => {
    for (const args of [['%d %s', 1, 'a'], ['%s', { a: 1 }], ['%i|%f', 3.9, '2.5'], ['100%', 1], ['%j', { a: 1 }], ['a', 'b', 1, [1]], ['%s', [1, 2]], ['%s', null], ['%o', { a: 1 }], ['%d', '3x'], ['%%', 1], ['%s'], [1, '%s', 2], ['%s', 12n], ['%s', new Date(0)], ['%c색', 'color:red']]) expect(formatLog(args), String(args[0])).toBe(format(...args));
  });
  it('따옴표를 고르고 한글의 폭을 두 칸으로 센다', () => { expect(quoted("it's")).toBe('"it\'s"'); expect(quoted('a\n')).toBe("'a\\n'"); expect(width('가a')).toBe(3); expect(inspect(new Foo())).toBe('Foo { a: 1 }'); expect(inspect({ a: { b: { c: {} } } })).toBe('{ a: { b: { c: {} } } }'); });
});
