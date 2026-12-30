import { josa } from '../../josa';
import { shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 게임 트리. value가 있으면 단말 노드이다. */
export interface Play { name: string; value?: number; kids: readonly Play[] }
/** 한 층의 자식의 수를 위에서부터 적고 단말의 값을 왼쪽부터 준다. 이름은 층마다 왼쪽부터 붙인다. */
export function plant(widths: readonly number[], values: readonly number[]): Play {
  let level: Play[] = values.map((value, i) => ({ name: `L${i + 1}`, value, kids: [] }));
  let first = widths.slice(0, -1).reduce(({ sum, count }, width) => ({ sum: sum + count * width, count: count * width }), { sum: 1, count: 1 }).sum;
  for (const width of [...widths].reverse()) { const above: Play[] = []; for (let i = 0; i < level.length; i += width) above.push({ name: '', kids: level.slice(i, i + width) }); first -= above.length; level = above.map((each, i) => ({ ...each, name: String.fromCharCode(65 + first + i) })); }
  return level[0];
}
export const minimax = ({ value, kids }: Play, max = true): number => value ?? (max ? Math.max : Math.min)(...kids.map(kid => minimax(kid, !max)));
export const leavesOf = (play: Play): Play[] => play.kids.length ? play.kids.flatMap(leavesOf) : [play];
export interface Look { /** 값이 정해지고 있는 노드 */ node: Play; max: boolean; /** 방금 본 자식 */ kid: Play; value: number; alpha: number; beta: number; /** 아직 보지 않은 자식 */ left: readonly Play[]; cut: boolean }
/** 알파베타 가지치기. 자식을 하나 볼 때마다 적는다. */
export function alphaBeta(root: Play): { value: number; looks: Look[]; skipped: Play[] } {
  const looks: Look[] = [], skipped: Play[] = [];
  const run = (node: Play, max: boolean, alpha: number, beta: number): number => {
    if (node.value !== undefined) return node.value;
    let value = max ? -Infinity : Infinity;
    for (const [i, kid] of node.kids.entries()) {
      const got = run(kid, !max, alpha, beta), left = node.kids.slice(i + 1); value = (max ? Math.max : Math.min)(value, got);
      const cut = (max ? value >= beta : value <= alpha) && left.length > 0;
      looks.push({ node, max, kid, value, alpha, beta, left, cut });
      if (cut) { skipped.push(...left); break; }
      if (max) alpha = Math.max(alpha, value); else beta = Math.min(beta, value);
    }
    return value;
  };
  return { value: run(root, true, -Infinity, Infinity), looks, skipped };
}
export const kindName = (max: boolean) => max ? 'MAX' : 'MIN';
const kindIs = (max: boolean) => max ? 'MAX는' : 'MIN은';
const inner = (play: Play, max = true): { node: Play; max: boolean }[] => play.kids.length ? [...play.kids.flatMap(kid => inner(kid, !max)), { node: play, max }] : [];
export function minimaxSteps(root: Play): WalkStep[] {
  return inner(root).map(({ node, max }) => { const values = node.kids.map(kid => minimax(kid, !max)), right = minimax(node, max), sum = values.reduce((a, b) => a + b, 0);
    return { now: `${node.name} · ${kindName(max)}`, ask: `자식의 값이 ${values.join(', ')}일 때 ${node.name}의 값은?`, ...numbered(right, [...values, sum]), told: `${kindIs(max)} 가장 ${max ? '큰' : '작은'} ${josa(String(right), '을', '를')} 고릅니다.`, why: () => max ? 'MAX는 나입니다. 나에게 가장 좋은, 큰 값을 고릅니다.' : 'MIN은 상대입니다. 상대는 나에게 가장 나쁜, 작은 값을 고릅니다.' }; });
}
export interface AskAt { step: WalkStep; /** 이 물음 앞까지 본 것의 수 */ seen: number; /** 이 노드의 값을 묻고 있다. */ asking?: Play }
export function pruneAsks(root: Play): AskAt[] {
  const { looks, value: result } = alphaBeta(root), asks: AskAt[] = [];
  looks.forEach(({ node, max, value, alpha, beta, left, cut }, i) => {
    const bar = max ? beta : alpha, word = max ? '베타' : '알파', done = !left.length, seen = i + 1;
    if (done) { const values = [...new Set(node.kids.map(kid => looks.find(look => look.node === node && look.kid === kid)!).map(look => look.value))], tops = node.kids.map(kid => kid.value ?? [...looks].reverse().find(look => look.node === kid)!.value);
      asks.push({ seen, asking: node, step: { now: `${node.name} · ${kindName(max)}`, ask: `${node.name}의 자식을 모두 보았습니다. ${node.name}의 값은?`, ...numbered(value, [...tops, ...values, value + 1, value + 2]), told: node === root ? `${result}입니다. 미니맥스로 모두 보아도 같은 값입니다.` : `${value}입니다. ${max ? '큰' : '작은'} 값을 고릅니다.`, why: () => `${kindIs(max)} 가장 ${max ? '큰' : '작은'} 값을 고릅니다.` } }); return; }
    // 견줄 값이 아직 없으면 자를 수 없으므로 묻지 않는다.
    if (!Number.isFinite(bar)) return;
    asks.push({ seen, step: { now: `${node.name} · ${kindName(max)}, ${word} ${bar}`, ask: `${node.name}의 값은 지금 ${value}입니다. ${left.map(kid => kid.value === undefined ? kid.name : '남은 단말').filter((each, k, all) => all.indexOf(each) === k).join(', ')}도 볼까요?`, ...listed(cut ? '자른다' : '본다', [['본다', '아직 달라질 수 있다'], ['자른다', '볼 필요가 없다']]),
      told: cut ? `${josa(node.name, '은', '는')} 앞으로 ${value} ${max ? '이상' : '이하'}만 됩니다. ${word} ${bar}보다 ${max ? '작아질' : '커질'} 수 없어 잘라도 됩니다. ${word} 가지치기입니다.` : `${josa(String(value), '은', '는')} ${word} ${bar}보다 ${max ? '작으므로' : '크므로'} 아직 고를 만합니다.`,
      why: () => cut ? `더 보아도 ${node.name}의 값은 ${value} ${max ? '이상' : '이하'}입니다. 위에서 이미 ${josa(String(bar), '을', '를')} 가지고 있습니다.` : `${node.name}의 값이 ${word} ${bar}보다 ${max ? '작아서' : '커서'} 위에서 고를 수 있습니다. 끝까지 보아야 합니다.` } });
  });
  return asks;
}
const numbers = Array.from({ length: 19 }, (_, i) => i + 1), draw = (widths: readonly number[], random: Random) => plant(widths, shuffled(numbers, random).slice(0, widths.reduce((a, b) => a * b, 1)));
export const flat = [3, 3], tall = [2, 2, 2];
export const goodFlat = (root: Play) => { const { looks } = alphaBeta(root), cuts = looks.filter(look => look.cut); return cuts.length > 0 && cuts.some(look => look.left.length === 1) && pruneAsks(root).length > 5; };
export const goodTall = (root: Play) => { const cuts = alphaBeta(root).looks.filter(look => look.cut); return cuts.some(look => look.max) && cuts.some(look => !look.max); };
const until = (widths: readonly number[], good: (root: Play) => boolean) => (random: Random): Play => { for (;;) { const root = draw(widths, random); if (good(root)) return root; } };
export const firstFlat = plant(flat, [6, 9, 12, 8, 4, 15, 11, 7, 10]), firstTall = plant(tall, [5, 8, 9, 3, 6, 2, 14, 11]);
export const randomFlat = until(flat, goodFlat), randomTall = until(tall, goodTall), randomPlain = (random: Random) => draw(tall, random);
export const firstPlain = plant(tall, [4, 11, 7, 5, 13, 1, 6, 9]);
