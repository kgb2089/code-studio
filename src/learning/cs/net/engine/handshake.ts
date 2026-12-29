import { between, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

export type Scene = 'open' | 'lost' | 'close';
export interface Start { x: number; y: number; size: number }
/** 두 컴퓨터 사이에 오간 한 줄. ask는 이 줄에서 맞힐 번호다. */
export interface Message { from: 0 | 1; name: string; seq?: number; ack?: number; size?: number; lost?: boolean; ask?: 'seq' | 'ack' }
export const firstStart: Start = { x: 1000, y: 5000, size: 200 };
export const randomStart = (random: Random): Start => ({ x: between(random, 1, 40) * 100, y: between(random, 50, 90) * 100, size: between(random, 1, 5) * 100 });
export function talk({ x, y, size }: Start, scene: Scene): Message[] {
  if (scene === 'open') return [
    { from: 0, name: 'SYN', seq: x }, { from: 1, name: 'SYN+ACK', seq: y, ack: x + 1, ask: 'ack' }, { from: 0, name: 'ACK', seq: x + 1, ack: y + 1, ask: 'ack' },
    { from: 0, name: '자료', seq: x + 1, size, ask: 'seq' }, { from: 1, name: 'ACK', ack: x + 1 + size, ask: 'ack' }, { from: 0, name: '자료', seq: x + 1 + size, size, ask: 'seq' }, { from: 1, name: 'ACK', ack: x + 1 + size * 2, ask: 'ack' }];
  const s = x + 1;
  if (scene === 'lost') return [
    { from: 0, name: '자료', seq: s, size }, { from: 1, name: 'ACK', ack: s + size, ask: 'ack' }, { from: 0, name: '자료', seq: s + size, size, lost: true }, { from: 0, name: '자료', seq: s + size * 2, size },
    { from: 1, name: 'ACK', ack: s + size, ask: 'ack' }, { from: 0, name: '다시 보낸 자료', seq: s + size, size, ask: 'seq' }, { from: 1, name: 'ACK', ack: s + size * 3, ask: 'ack' }];
  return [{ from: 0, name: 'FIN', seq: s }, { from: 1, name: 'ACK', ack: s + 1, ask: 'ack' }, { from: 1, name: 'FIN', seq: y }, { from: 0, name: 'ACK', ack: y + 1, ask: 'ack' }];
}
const why = (scene: Scene, message: Message) => message.ask === 'seq' ? scene === 'lost' ? '받는 쪽이 되풀이해 바란 번호를 보세요.' : '앞에서 보낸 것의 바로 다음 번호입니다. SYN도 번호를 하나 씁니다.' : scene === 'lost' ? '빠짐없이 이어서 받은 곳까지만 확인합니다. 그다음 번호를 고르세요.' : '마지막으로 받은 번호의 다음 번호입니다. SYN과 FIN도 번호를 하나 씁니다.';
/** 그림에는 묻는 줄까지 보여 준다. shown[i]는 i번째 물음에서 보이는 줄의 수다. */
export function talkSteps(start: Start, scene: Scene): { steps: WalkStep[]; shown: number[]; messages: Message[] } {
  const messages = talk(start, scene), { size } = start, steps: WalkStep[] = [], shown: number[] = [], side = ['클라이언트', '서버'];
  messages.forEach((message, i) => {
    if (!message.ask) return;
    const right = message[message.ask]!, now = `${side[message.from]} → ${side[1 - message.from]} · ${message.name}`, last = messages.slice(0, i).filter(item => item.from !== message.from).at(-1), given = message.ask === 'ack' ? last?.seq : messages.slice(0, i).filter(item => item.from === message.from).at(-1)?.seq;
    const told = message.ask === 'seq' ? scene === 'lost' ? `사라진 ${right}번부터 다시 보냅니다.` : `${right}번부터 ${right + size - 1}번까지 ${size}바이트를 보냅니다.`
      : scene !== 'lost' ? `${right - 1}번까지 받았으므로 ${right}번을 바랍니다.` : i === 1 ? `${right - 1}번까지 받았습니다.` : i === 4 ? `뒤의 자료를 받았지만 ${right}번이 비어 있어 같은 번호를 되풀이합니다.` : '비었던 곳이 채워져 받아 둔 것까지 한 번에 확인합니다.';
    steps.push({ now, ask: message.ask === 'seq' ? '순서 번호는?' : '확인 번호는?', ...numbered(right, [given ?? right - 1, right + size, right - 1, right + 1, right - size]), told, why: () => why(scene, message) }); shown.push(i + 1);
  });
  if (scene === 'close') { steps.push({ now: '마지막 ACK를 보낸 뒤', ask: '클라이언트는 무엇을 할까요?', ...listed('잠시 기다린다', [['바로 닫는다', 'CLOSED'], ['잠시 기다린다', 'TIME_WAIT'], ['FIN을 다시 보낸다', 'FIN_WAIT']]), told: 'ACK가 사라져 서버가 FIN을 다시 보내면 답할 수 있게 기다립니다.', why: pick => pick ? 'FIN은 이미 보냈고 확인도 받았습니다.' : '이 ACK가 사라졌다면 서버는 FIN을 다시 보냅니다.' }); shown.push(messages.length); }
  return { steps, shown, messages };
}
