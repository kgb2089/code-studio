import { describe, expect, it } from 'vitest';
import { findHelp, foundKey } from '../src/help/find';
import { helpZones } from '../src/help/topics';
import { tourOf, tours, type TourState } from '../src/help/tours';

const idle: TourState = { code: '', result: null, trace: null, steps: 0, step: 0, running: false, waiting: false, tab: 'output', stops: 0, line: 1, taps: 0 };
const step = (id: Parameters<typeof tourOf>[0], title: string) => tourOf(id).steps.find(each => each.title === title)!;

describe('따라 하기의 내용', () => {
  it('가리키는 단추가 화면 설명에 있다', () => {
    for (const tour of tours) { expect(tour.steps.length, tour.id).toBeGreaterThanOrEqual(5); for (const { at, zone } of tour.steps) expect(helpZones.find(each => each.id === zone)!.items.map(item => item.id), `${tour.id} ${at}`).toContain(at); }
  });
  it('짧고, 해 보는 단계가 셋 이상 있다', () => {
    for (const tour of tours) { expect(tour.steps.filter(each => each.done).length, tour.id).toBeGreaterThanOrEqual(3); for (const { title, text, write, done } of tour.steps) { expect(title.length, title).toBeLessThanOrEqual(14); expect(text.length, title).toBeLessThanOrEqual(90); expect(text, title).toMatch(/[.]$/); if (write) expect(done, title).toBeDefined(); } }
  });
  it('사용법 찾기에서도 나온다', () => { expect(findHelp('따라 하기').slice(0, 4).map(foundKey).sort()).toEqual(tours.map(tour => 'tour:' + tour.id).sort()); expect(findHelp('튜토리얼').map(foundKey)).toContain('tour:run'); });
});
describe('해냈는지 판단하기', () => {
  it('이름을 바꾸고 따옴표를 지키면 코드를 고친 것이다', () => {
    const { code } = tourOf('run'), { done } = step('run', '코드 고치기'), from = { ...idle, code: code! };
    expect(done!(from, from)).toBe(false); expect(done!({ ...from, code: code!.replace('민지', '수아') }, from)).toBe(true); expect(done!({ ...from, code: code!.replace("민지'", '수아') }, from)).toBe(false); expect(done!({ ...from, code: code!.replace("'민지'", '"수아"') }, from)).toBe(true);
    expect(step('run', '일부러 틀려 보기').done!({ ...from, code: code!.replace("민지'", '민지') }, from)).toBe(true); expect(step('run', '바로잡기').done!(from, from)).toBe(true);
  });
  it('이 단계에서 새로 실행한 결과만 센다', () => {
    const { done } = step('run', '실행하기'), old = { ok: true }, from = { ...idle, result: old };
    expect(done!(from, from)).toBe(false); expect(done!({ ...from, result: { ok: true } }, from)).toBe(true); expect(done!({ ...from, result: { ok: true }, running: true }, from)).toBe(false); expect(done!({ ...from, result: { ok: false } }, from)).toBe(false); expect(step('run', '다시 실행하기').done!({ ...from, result: { ok: false } }, from)).toBe(true);
  });
  it('추적은 새 기록, 넘기기는 움직인 단계로 본다', () => {
    const first = step('trace', '실행 추적하기').done!, trace = {}; expect(first({ ...idle, trace, steps: 9 }, idle)).toBe(true); expect(first({ ...idle, trace, steps: 0 }, idle)).toBe(false); expect(first({ ...idle, trace, steps: 9 }, { ...idle, trace })).toBe(false);
    const move = step('trace', '한 단계씩 넘기기').done!; expect(move({ ...idle, step: 2 }, idle)).toBe(false); expect(move({ ...idle, step: 3 }, idle)).toBe(true); expect(move({ ...idle, taps: 3 }, idle)).toBe(true);
    const end = step('trace', '끝으로 가기').done!; expect(end({ ...idle, steps: 9, step: 8 }, idle)).toBe(true); expect(end({ ...idle, steps: 9, step: 7 }, idle)).toBe(false); expect(end(idle, idle)).toBe(false);
  });
  it('학습 모드가 이미 열려 있으면 직접 눌러야 넘어간다', () => {
    const { done } = step('learn', '학습 모드 열기'), open = { ...idle, mode: 'learning' as const }; expect(done!(open, open)).toBe(false); expect(done!({ ...open, taps: 1 }, open)).toBe(true); expect(done!(open, { ...idle, mode: 'trace' })).toBe(true);
  });
});
