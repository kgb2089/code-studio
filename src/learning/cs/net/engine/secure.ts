import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 자리 옮김 암호. 알파벳을 정해진 칸만큼 뒤로 민다. */
export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const slide = (text: string, key: number) => [...text].map(letter => alphabet[(alphabet.indexOf(letter) + key + 26) % 26]).join('');
export interface Secret { key: number; send: string; got: string }
const words = ['NET', 'KEY', 'BIT', 'WEB', 'ZIP', 'TOY', 'BOX', 'SKY', 'CAT', 'DAY'];
export const firstSecret: Secret = { key: 3, send: 'WEB', got: 'KEY' };
export function randomSecret(random: Random): Secret { const [send, got] = shuffled(words, random); return { key: between(random, 2, 7), send, got }; }
export function secretSteps({ key, send, got }: Secret): WalkStep[] {
  const hidden = slide(got, key), ask = (letter: string, by: number, now: string, back: boolean): WalkStep => { const right = slide(letter, by), list = [...new Set([right, slide(letter, -by), slide(letter, by + 1), slide(letter, by - 1)])].sort(), at = alphabet.indexOf(letter), over = at + by > 25 || at + by < 0; return { now, ask: back ? `암호 ${letter}의 원래 글자는?` : `원래 글자 ${letter}의 암호는?`, ...listed(right, list), told: `${letter}에서 ${key}칸 ${back ? '앞으로' : '뒤로'} 가면 ${right}입니다.${over ? ` 끝을 넘으면 ${back ? 'Z' : 'A'}부터 이어 셉니다.` : ''}`, why: () => back ? `암호로 만들 때 뒤로 밀었으니 풀 때는 앞으로 ${key}칸 갑니다.` : `알파벳에서 뒤로 ${key}칸 가세요. Z 다음은 A입니다.` }; };
  return [...[...send].map((letter, i) => ask(letter, key, `암호로 만들기 · ${i + 1}번째 글자`, false)), ...[...hidden].map((letter, i) => ask(letter, -key, `풀기 · 받은 ${hidden}의 ${i + 1}번째 글자`, true)),
    { now: '열쇠', ask: '보낸 쪽과 받은 쪽이 쓴 열쇠는?', ...listed('같다', [['같다', `둘 다 ${key}`], ['다르다', '저마다 하나씩']]), told: '같은 열쇠를 함께 쓰므로 대칭키 암호입니다.', why: () => '한쪽은 뒤로, 한쪽은 앞으로 갔을 뿐 옮긴 칸의 수는 같습니다.' }];
}

/** 아주 작은 수로 해 보는 RSA */
export interface Pair { p: number; q: number; e: number; d: number; m: number }
export const power = (base: number, times: number, mod: number) => { let value = 1; for (let i = 0; i < times; i++) value = value * base % mod; return value; };
export const phi = ({ p, q }: Pick<Pair, 'p' | 'q'>) => (p - 1) * (q - 1);
export const inverse = (e: number, mod: number) => Array.from({ length: mod }, (_, d) => d).find(d => e * d % mod === 1);
const pairs: readonly Omit<Pair, 'm'>[] = [{ p: 3, q: 11, e: 3, d: 7 }, { p: 3, q: 11, e: 7, d: 3 }, { p: 3, q: 17, e: 3, d: 11 }, { p: 2, q: 11, e: 3, d: 7 }, { p: 2, q: 17, e: 3, d: 11 }, { p: 5, q: 11, e: 3, d: 27 }];
export const firstPair: Pair = { p: 3, q: 11, e: 3, d: 7, m: 4 };
export function randomPair(random: Random): Pair { for (;;) { const pair = pairs[between(random, 0, pairs.length - 1)], m = between(random, 2, 6), n = pair.p * pair.q, c = power(m, pair.e, n); if (m ** pair.e > n && c !== m && c > 1) return { ...pair, m }; } }
export function pairSteps(pair: Pair): WalkStep[] {
  const { p, q, e, d, m } = pair, n = p * q, f = phi(pair), c = power(m, e, n), raised = m ** e, comma = (value: number) => value.toLocaleString('en');
  return [{ now: '열쇠 만들기', ask: `소수 ${josa(String(p), '과', '와')} ${q}의 곱 n은?`, ...numbered(n, [f, p + q, n + p]), told: `${p} × ${q} = ${n}입니다. n은 모두에게 알립니다.`, why: () => '두 소수를 곱하세요.' },
    { now: '열쇠 만들기', ask: '(p − 1) × (q − 1)은?', ...numbered(f, [n, f + 2, p * (q - 1), n - 1]), told: `${p - 1} × ${q - 1} = ${f}입니다. p와 q를 모르면 구하기 어렵습니다.`, why: () => '두 소수에서 1씩 뺀 다음 곱하세요.' },
    { now: `공개키 e = ${e}`, ask: `e × d를 ${josa(String(f), '으로', '로')} 나눈 나머지가 1이 되는 d는?`, ...numbered(d, [d + 2, d - 1, e, d + 1, d + 4].filter(each => each === d || e * each % f !== 1)), told: `${e} × ${d} = ${e * d}이고 ${josa(String(f), '으로', '로')} 나누면 1이 남습니다. d는 혼자만 가집니다.`, why: () => `보기마다 ${josa(String(e), '을', '를')} 곱하고 ${josa(String(f), '으로', '로')} 나누어 보세요.` },
    { now: '암호로 만들기', ask: `${josa(String(m), '을', '를')} 보냅니다. ${m}의 ${e}제곱을 ${josa(String(n), '으로', '로')} 나눈 나머지는?`, ...numbered(c, [m * e % n, c + 1, c + 3, c - 2]), told: `${m}의 ${e}제곱은 ${comma(raised)}이고, ${n} × ${josa(comma((raised - c) / n), '을', '를')} 빼면 ${c}입니다.`, why: () => `${m}의 ${e}제곱은 ${comma(raised)}입니다. 나머지를 구하세요.` },
    { now: '풀기', ask: `받은 쪽은 ${josa(String(c), '을', '를')} 몇 제곱해서 나머지를 구하나요?`, ...numbered(d, [e, n, f], '제곱'), told: `개인키 d로 ${d}제곱하면 나머지가 다시 ${josa(String(m), '이', '가')} 됩니다.`, why: () => '공개키로 잠근 것은 짝이 되는 개인키로만 풀립니다.' },
    { now: '열쇠의 주인', ask: '암호로 만들 때 쓴 e와 n은 누구의 것인가요?', ...listed('받는 사람', ['보내는 사람', '받는 사람', '둘이 함께']), told: '받는 사람의 공개키로 잠갔으므로 받는 사람만 풀 수 있습니다.', why: () => '풀 수 있는 사람은 짝이 되는 d를 가진 사람입니다. 누가 풀어야 하나요?' }];
}

/** 디지털 서명. 누구의 어떤 열쇠를 쓰는지 맞힌다. */
export interface Letter { from: string; to: string; changed: boolean }
export const firstLetter: Letter = { from: '민지', to: '준호', changed: false };
export function randomLetter(random: Random): Letter { const [from, to] = shuffled(['민지', '준호', '서연', '현우', '유나'], random); return { from, to, changed: random() < 0.5 }; }
export function letterSteps({ from, to, changed }: Letter): WalkStep[] {
  const keys: [string, string][] = [[`${from}의 공개키`, '공개'], [`${from}의 개인키`, '비밀'], [`${to}의 공개키`, '공개'], [`${to}의 개인키`, '비밀']], key = (i: number) => listed(keys[i][0], keys);
  return [{ now: '비밀로 보내기', ask: `${to}만 읽게 하려면 무엇으로 잠그나요?`, ...key(2), told: `짝이 되는 개인키를 ${josa(to, '이', '가')} 혼자 가지고 있기 때문입니다.`, why: pick => pick === 3 ? `${to}의 개인키는 ${to}만 압니다. ${from}에게는 없습니다.` : pick === 1 ? '그렇게 잠그면 공개키로 누구나 풀 수 있습니다.' : `그러면 ${from}만 풀 수 있습니다.` },
    { now: '비밀로 보내기', ask: `받은 ${josa(to, '이', '가')} 여는 열쇠는?`, ...key(3), told: '공개키로 잠근 것은 짝이 되는 개인키로만 열립니다.', why: () => '잠근 열쇠와 짝이 되는 열쇠를 고르세요.' },
    { now: '서명하기', ask: '긴 문서를 짧은 값으로 줄이는 것은?', ...listed('해시 함수', ['대칭키', '해시 함수', '인증서']), told: '글자 하나만 달라져도 전혀 다른 값이 나오고, 거꾸로 되돌릴 수 없습니다.', why: () => '문서의 지문처럼 쓰는 값입니다. 되돌릴 필요가 없습니다.' },
    { now: '서명하기', ask: `${josa(from, '이', '가')} 썼다는 것을 보이려면 그 값을 무엇으로 잠그나요?`, ...key(1), told: `${from}만 가진 열쇠라서 다른 사람은 만들 수 없습니다. 이것이 서명입니다.`, why: () => `${from} 말고는 쓸 수 없는 열쇠여야 합니다.` },
    { now: '서명 확인하기', ask: `${josa(to, '이', '가')} 서명을 여는 열쇠는?`, ...key(0), told: `열리면 ${from}의 개인키로 잠근 것이 맞습니다.`, why: () => `서명은 ${from}의 개인키로 잠갔습니다. 짝을 찾으세요.` },
    { now: '서명 확인하기', ask: `받은 문서의 해시값이 서명 속의 값과 ${changed ? '다릅니다' : '같습니다'}. 무엇을 알 수 있나요?`, ...listed(changed ? '문서가 바뀌었다' : '바뀌지 않았다', [['바뀌지 않았다', '무결성'], ['문서가 바뀌었다', '무결성이 깨짐'], ['아무도 못 읽었다', '기밀성']]), told: changed ? '가는 길에 누군가 고쳤거나 오류가 났습니다. 믿으면 안 됩니다.' : `문서가 그대로이고 ${josa(from, '이', '가')} 쓴 것이 맞습니다.`, why: pick => pick === 2 ? '서명은 내용을 감추지 않습니다. 감추려면 따로 잠가야 합니다.' : '글자 하나만 달라도 해시값이 달라집니다.' },
    { now: '열쇠 믿기', ask: `그 공개키가 정말 ${from}의 것인지 알려 주는 것은?`, ...listed('인증서', ['인증서', '해시값', '개인키']), told: '믿을 만한 인증 기관이 이름과 공개키를 묶어 서명한 것입니다.', why: () => '제삼자가 이름과 공개키를 묶어 보증해 준 것이 있어야 합니다.' }];
}
