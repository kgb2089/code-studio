/** 은행원 알고리즘. 차례가 하나뿐인지 알 수 있게 안전한 차례를 모두 찾는다. */
export function safeOrders(free: readonly number[], held: readonly (readonly number[])[], need: readonly (readonly number[])[]): number[][] {
  const found: number[][] = [];
  const visit = (left: number[], now: readonly number[], done: number[]) => {
    if (!left.length) { found.push(done); return; }
    for (const who of left) if (need[who].every((want, i) => want <= now[i])) visit(left.filter(each => each !== who), now.map((value, i) => value + held[who][i]), [...done, who]);
  };
  visit(held.map((_, i) => i), free, []);
  return found;
}
