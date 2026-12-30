import type { AlgoStep } from '../types/learning';
import { josa } from './cs/josa';

/* 0/1 배낭을 푸는 한정 분기 */
export interface Goods { name: string; weight: number; value: number }
export interface BoundNode { id: number; parent?: number; /** 담았으면 1, 담지 않았으면 0 */ took?: 0 | 1; level: number; weight: number; value: number; bound: number; /** 기다리는 중, 펼침, 버림, 담을 수 없음 */ now: 'wait' | 'open' | 'cut' | 'over' }
export interface BoundState { goods: Goods[]; cap: number; nodes: BoundNode[]; /** 다음에 꺼낼 차례 */ queue: number[]; active?: number; best: number; bestId?: number }
export function boundInput(raw: string): { cap: number; goods: Goods[] } | undefined {
  const match = /^\s*cap\s+(\d{1,3})\s*\|\s*(.+)$/i.exec(raw); if (!match || Number(match[1]) < 1) return;
  const goods: Goods[] = [];
  for (const part of match[2].trim().split(/\s*,\s*/)) { const item = /^(\d{1,3})\s*:\s*(\d{1,3})$/.exec(part); if (!item || Number(item[1]) < 1 || Number(item[2]) < 1) return; goods.push({ name: '가나다라'[goods.length], weight: Number(item[1]), value: Number(item[2]) }); }
  return goods.length >= 2 && goods.length <= 4 ? { cap: Number(match[1]), goods } : undefined;
}
export const boundHint = 'cap 용량 | 무게:값을 쉼표로 나누어 입력하세요. 물건은 2~4개이고 용량, 무게와 값은 1부터 999까지입니다.';
export const defaultBound = 'cap 10 | 6:36, 5:25, 5:20';
/** 남은 물건을 쪼개어 담을 수 있다고 볼 때의 값. 소수점 아래는 버린다. */
export function boundOf(goods: readonly Goods[], cap: number, level: number, weight: number, value: number): number {
  let room = cap - weight; for (const item of goods.slice(level)) { if (item.weight > room) return value + Math.floor(room * item.value / item.weight); room -= item.weight; value += item.value; } return value;
}
export function boundSteps(raw: string): AlgoStep[] {
  const { cap, goods: given } = boundInput(raw) ?? boundInput(defaultBound)!, goods = [...given].sort((a, b) => b.value * a.weight - a.value * b.weight), nodes: BoundNode[] = [], steps: AlgoStep[] = [];
  let queue: number[] = [], best = 0, bestId: number | undefined;
  const add = (description: string, active?: number) => steps.push({ stepNumber: steps.length, description, state: { goods, cap, nodes: nodes.map(node => ({ ...node })), queue: [...queue], active, best, bestId } });
  const wait = (node: BoundNode) => { queue.push(node.id); queue.sort((a, b) => nodes[b].bound - nodes[a].bound || a - b); };
  const make = (part: Omit<BoundNode, 'id' | 'now' | 'bound'>, now: BoundNode['now'] = 'wait') => { const node: BoundNode = { ...part, id: nodes.length, now, bound: now === 'over' ? 0 : boundOf(goods, cap, part.level, part.weight, part.value) }; nodes.push(node); return node; };
  add(`한정 분기 시작. 배낭에 ${cap}까지 담습니다. 무게에 견준 값이 큰 것부터 ${goods.map(item => `${item.name}(${item.weight}:${item.value})`).join(', ')}의 차례로 봅니다.`);
  const root = make({ level: 0, weight: 0, value: 0 }); bestId = root.id; wait(root);
  add(`뿌리를 만듭니다. 물건을 쪼개어 담을 수 있다고 보면 ${root.bound}까지입니다. 이 값이 한계입니다. 어떻게 담아도 이보다 클 수 없습니다.`, 0);
  while (queue.length) {
    const node = nodes[queue[0]];
    if (node.bound <= best) { for (const id of queue) nodes[id].now = 'cut'; const left = queue.length; queue = []; add(`가장 큰 한계가 ${node.bound}이고 지금까지의 답은 ${best}입니다. 더 좋아질 수 없으므로 기다리던 ${left}개를 모두 버립니다.`); break; }
    queue = queue.slice(1); node.now = 'open'; const item = goods[node.level];
    add(`기다리는 노드 가운데 한계가 가장 큰 것(${node.bound})을 꺼내 펼칩니다. 이번에는 ${item.name}를 담을지 정합니다.`, node.id);
    const weight = node.weight + item.weight, value = node.value + item.value;
    if (weight > cap) { const over = make({ parent: node.id, took: 1, level: node.level + 1, weight, value }, 'over'); add(`${item.name}를 담으면 무게가 ${josa(String(weight), '이라', '라')} 넘칩니다. 이 갈래는 버립니다.`, over.id); }
    else {
      const inside = make({ parent: node.id, took: 1, level: node.level + 1, weight, value }), better = value > best; if (better) { best = value; bestId = inside.id; }
      const keep = inside.bound > best; if (keep) wait(inside); else inside.now = 'cut';
      add(`${item.name}를 담습니다. 무게 ${weight}, 값 ${value}, 한계 ${inside.bound}. ${better ? `답을 ${josa(String(best), '으로', '로')} 고칩니다.` : ''}${keep ? '' : ' 한계가 답보다 크지 않아 더 펼치지 않습니다.'}`.trim(), inside.id);
    }
    const outside = make({ parent: node.id, took: 0, level: node.level + 1, weight: node.weight, value: node.value }), hope = outside.bound > best; if (hope) wait(outside); else outside.now = 'cut';
    add(`${item.name}를 담지 않습니다. 값은 ${outside.value} 그대로이고 한계는 ${outside.bound}입니다. ${hope ? '아직 가능성이 있어 기다리게 합니다.' : `지금까지의 답 ${best}보다 커질 수 없어 버립니다.`}`, outside.id);
  }
  const chosen: string[] = []; for (let node = nodes[bestId!]; node.parent !== undefined; node = nodes[node.parent]) if (node.took) chosen.unshift(goods[node.level - 1].name);
  add(`한정 분기 완료! ${chosen.length ? `${chosen.join(', ')}를 담아` : '담을 수 있는 것이 없어'} 값은 ${best}입니다. 노드는 ${nodes.length}개만 만들었습니다. 모든 경우를 만들면 ${2 ** (goods.length + 1) - 1}개입니다.`, bestId);
  return steps;
}
