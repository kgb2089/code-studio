import type { WalkStep } from '../../walk';
import { bitsOf, floatOf, minus } from './number';

const near = (right: string, others: string[]) => { const list = [right]; for (const each of others) if (!list.includes(each) && list.length < 3) list.push(each); return list.sort(); };
export function floatSteps(values: readonly number[]): WalkStep[] {
  return values.flatMap((value): WalkStep[] => {
    const { sign, power, field, fraction, binary } = floatOf(value), now = `바꿀 수 · ${minus(value)}`, one = `1.${fraction}`;
    const forms = near(`${one} × 2^${minus(power)}`, [`${one} × 2^${minus(-power)}`, `0.1${fraction} × 2^${minus(power)}`, `${one} × 2^${minus(power + 1)}`]), fields = near(String(field), [String(127 - power), String(power + 128), String(Math.abs(power))]), tails = near(fraction.padEnd(5, '0').slice(0, 5) + '…', [('1' + fraction).padEnd(5, '0').slice(0, 5) + '…', fraction.padStart(5, '0').slice(0, 5) + '…', '00000…']);
    return [
      { now, ask: '부호 비트는?', options: [{ label: '0', note: '0 또는 양수' }, { label: '1', note: '음수' }], right: sign, told: `${value < 0 ? '음수' : '양수'}이므로 부호 비트는 ${sign}입니다.`, why: () => '음수면 1, 아니면 0입니다.' },
      { now: `${now} · 2진수로 ${binary}`, ask: '점을 옮겨 1.xxx꼴로 적으면?', options: forms.map(label => ({ label })), right: forms.indexOf(`${one} × 2^${minus(power)}`), told: `점을 ${power < 0 ? '오른쪽' : '왼쪽'}으로 ${Math.abs(power)}칸 옮겼으므로 지수는 ${minus(power)}입니다.`, why: () => `${binary}에서 처음 나오는 1 바로 뒤로 점을 옮기세요. 왼쪽으로 옮기면 지수가 커지고 오른쪽으로 옮기면 작아집니다.` },
      { now, ask: '지수 자리에 적는 값은?', options: fields.map(label => ({ label })), right: fields.indexOf(String(field)), told: `${minus(power)} + 127 = ${field}이고, 비트로는 ${bitsOf(field)}입니다.`, why: () => '지수에 바이어스 127을 더해 적습니다. 그래야 음수 지수도 부호 없이 적을 수 있습니다.' },
      { now, ask: '가수 자리의 앞 다섯 비트는?', options: tails.map(label => ({ label })), right: tails.indexOf(fraction.padEnd(5, '0').slice(0, 5) + '…'), told: `점 뒤의 ${fraction}만 적고 나머지는 0으로 채웁니다. 맨 앞의 1은 늘 있으므로 적지 않습니다.`, why: () => `${one}에서 점 앞의 1은 적지 않습니다.` },
    ];
  });
}
