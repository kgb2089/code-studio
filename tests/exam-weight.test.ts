// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ScopeNote } from '../src/components/ExamScope';
import { SidebarLearning, type SidebarStudy } from '../src/components/SidebarLearning';
import { askedTo, byWeight, examScopes, isAsked, kindOf, recentFrom, scopeOf, weightAt, weightOf, yearsOf } from '../src/learning/examScope';

const all = Object.entries(examScopes), text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim();
const mount = async (node: React.ReactNode) => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); const host = document.createElement('div'); document.body.append(host); const root = createRoot(host); await act(async () => root.render(node)); return host; };

it('나온 학년도의 수에 최근 3년을 한 번 더 센다', () => {
  expect(recentFrom).toBe(2025); expect(weightAt([], 2027)).toBe(0); expect(weightAt([2018], 2027)).toBe(1); expect(weightAt([2027], 2027)).toBe(1); expect(weightAt([2018, 2027], 2027)).toBe(2); expect(weightAt([2018, 2019, 2020], 2027)).toBe(2); expect(weightAt([2018, 2026, 2027], 2027)).toBe(3); expect(weightAt([2018, 2019, 2020, 2021, 2022], 2027)).toBe(3); expect(weightAt([2024, 2024], 2024)).toBe(1); expect(weightAt([2025], 2024)).toBe(0);
  for (const [id, scope] of all) expect(weightOf(scope) > 0, id).toBe(kindOf(scope) === 'asked'); expect(weightOf(scopeOf('DB-08')!)).toBe(3); expect(weightOf(scopeOf('DB-07')!)).toBe(2); expect(weightOf(scopeOf('SE-06')!)).toBe(2);
});
it('지난 기출로 다음 해를 짚어 보면 높음이 가장 자주 맞는다', () => {
  const hits = [[0, 0], [0, 0], [0, 0], [0, 0]]; for (let year = 2022; year <= askedTo; year++) for (const [id, scope] of all) if (scope.element && !/^(SE|DM|IE|PL|SP|PY|C)-/.test(id)) { const years = yearsOf(scope), row = hits[weightAt(years, year - 1)]; row[1]++; if (years.includes(year)) row[0]++; }
  expect(hits.map(([hit, count]) => Math.round(hit / count * 100))).toEqual([16, 20, 19, 34]);
});
it('중요한 것부터 놓고 같으면 배우는 차례를 지킨다', () => {
  const sorted = byWeight(all.map(([id]) => ({ id }))).map(({ id }) => id), weights = sorted.map(id => weightOf(scopeOf(id)!)); expect(weights).toEqual([...weights].sort((a, b) => b - a)); const ids = all.map(([id]) => id); for (const weight of [3, 2, 1, 0]) { const group = sorted.filter((_, i) => weights[i] === weight); expect(group).toEqual(ids.filter(id => group.includes(id))); } expect(byWeight([{ id: '없음' }, { id: 'DB-08' }])[0].id).toBe('DB-08');
});
it('설명에 중요도와 매긴 까닭을 보인다', async () => {
  const note = await mount(React.createElement(ScopeNote, { topicId: 'CA-08' })); expect(text(note)).toContain('중요도 · ★★★ 높음 · 10년 가운데 5번, 최근 3년에 2번'); expect(text(note.querySelector('details'))).toContain('이 앱이 매긴 어림입니다.'); expect(text(await mount(React.createElement(ScopeNote, { topicId: 'DB-02' })))).toContain('★☆☆ 낮음'); expect(text(await mount(React.createElement(ScopeNote, { topicId: 'algo-bfs' })))).not.toContain('중요도');
});
it('기출만 남기면 중요한 주제부터 보인다', async () => {
  const study: SidebarStudy = { field: 'cs', current: { cs: 'NW-01' }, showTheory: true, open() {} }, host = await mount(React.createElement(SidebarLearning, { study })), names = () => [...host.querySelectorAll('[data-help=topic-list] button')].map(text);
  expect(names()[0]).toContain('계층 모델'); await act(async () => host.querySelector<HTMLElement>('[data-help=topic-asked]')!.click()); expect(names().slice(0, 2).map(name => name.replace(/기출.*/, ''))).toEqual(['TCP 연결', '신호와 전송']); expect(text(host)).toContain('중요도(★)가 높은 주제부터 보입니다.'); expect(names()).toHaveLength(9); expect(isAsked('NW-01')).toBe(false);
});
