import { describe, expect, it } from 'vitest';
import { entries, entryOf, findHelp, firstTasks, foundKey, lessons, mainNeeds, tasks, windowNeeds, wordsOf } from '../src/help/find';
import { helpZones } from '../src/help/topics';
import { helpWindows } from '../src/help/windows';

const keys = (query: string, count = 4) => findHelp(query).slice(0, count).map(foundKey);

describe('찾을 수 있는 설명', () => {
  it('화면과 창의 모든 설명에 위치가 있다', () => {
    expect(entries).toHaveLength([...helpZones, ...helpWindows].reduce((sum, zone) => sum + zone.items.length, 0)); expect(new Set(entries.map(entry => entry.key)).size).toBe(entries.length);
    for (const { key, place, need } of entries) { expect(place.length, key).toBeGreaterThan(0); if (need) expect(need, key).toMatch(/[.]$/); }
    expect(entryOf('settings/set-font')).toMatchObject({ place: ['위쪽 막대', '설정'], at: { window: 'settings' } }); expect(entryOf('case-add')).toMatchObject({ at: { zone: 'result', result: 'tests' } }); expect(entryOf('project-new')!.place).toEqual(['왼쪽 목록', '내 파일']); expect(entryOf('grammar-list')!.at).toEqual({ zone: 'right', right: 'grammar' });
  });
  it('나오는 때를 적은 단추가 실제로 있다', () => {
    const main = helpZones.flatMap(zone => zone.items.map(item => item.id)); for (const id of mainNeeds.keys()) expect(main, id).toContain(id);
    for (const window of helpWindows) for (const id of windowNeeds[window.id]?.keys() ?? []) expect(window.items.map(item => item.id), `${window.id}/${id}`).toContain(id);
  });
  it('하고 싶은 일마다 순서와 갈 곳이 있다', () => {
    expect(new Set(tasks.map(task => task.id)).size).toBe(tasks.length); expect(firstTasks.every(Boolean)).toBe(true);
    for (const task of tasks) { expect(entryOf(task.to), task.id).toBeDefined(); expect(task.steps.length, task.id).toBeGreaterThanOrEqual(2); expect(task.steps.length, task.id).toBeLessThanOrEqual(3); for (const step of task.steps) { expect(step, task.id).toMatch(/([.]|\.py)$/); expect(step.length, step).toBeLessThanOrEqual(70); } }
  });
});

describe('찾기', () => {
  it.each([
    ['글자 크게', 'task:font'], ['글씨가 작아요', 'task:font'], ['폰트', 'settings/set-font'], ['백업', 'settings/set-backup'], ['백업하고 싶어요', 'task:move'], ['아이패드에서 맥으로 옮기기', 'task:move'], ['지운 파일 복구', 'task:lost'], ['되돌리기', 'task:undo'],
    ['다크모드', 'task:theme'], ['다크 모드', 'task:theme'], ['인터넷 없이', 'task:offline'], ['에러', 'task:error'], ['디버깅', 'task:wrong'], ['무한루프', 'task:slow'], ['힌트', 'task:hint'], ['오답노트', 'learn-notes'], ['복습', 'learn-today'], ['모의고사', 'task:exam'],
    ['인쇄', 'task:note'], ['펜슬', 'task:pencil'], ['SQL', 'task:sql'], ['numpy', 'task:package'], ['그래프 그리기', 'task:package'], ['input', 'task:input'], ['파일 이름 바꾸기', 'task:rename'], ['친구에게 보내기', 'task:share'], ['시간 제한', 'settings/set-time'], ['들여쓰기', 'edit-format'],
    ['전체 화면', 'view'], ['업데이트', 'task:update'], ['단축키', 'run'], ['진도 초기화', 'learn-progress'], ['포인터', 'lesson:C-09'], ['힙 정렬', 'lesson:algo-heap-sort'],
  ])('%s', (query, key) => { expect(keys(query)).toContain(key); });
  it('조사와 묻는 말을 빼고, 쓰는 중인 낱자를 무시한다', () => {
    expect(wordsOf('파일은 어떻게 지우나요?')).toEqual(['파일은', '지우나요']); expect(wordsOf('어떻게 해요')).toEqual([]); expect(findHelp('  ')).toEqual([]); expect(findHelp('ㅂ')).toEqual([]); expect(keys('백업ㅎ')).toEqual(keys('백업'));
    expect(keys('글자를 한꺼번에 바꾸기', 1)).toEqual(['edit-find']);
  });
  it('모든 낱말이 맞는 것을 먼저 내고, 없으면 가장 많이 맞는 것을 낸다', () => {
    expect(keys('시험 시간 화성')[0]).toBeDefined(); expect(findHelp('쿠키레시피')).toEqual([]); expect(findHelp('파일').length).toBeLessThanOrEqual(24); for (const lesson of lessons) expect(keys(lesson.title, 6), lesson.title).toContain('lesson:' + lesson.id);
  });
});
