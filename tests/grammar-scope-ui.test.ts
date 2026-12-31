// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ScopeNote, ScopeTag } from '../src/components/ExamScope';
import { examScopes, isAsked, scopeOf, weightOf } from '../src/learning/examScope';
import { grammarTopics } from '../src/learning/grammar/topics';

const text = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim();
const show = async (node: React.ReactNode) => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); const host = document.createElement('div'), root = createRoot(host); await act(async () => root.render(node)); return text(host); };
it('Python은 출제된 뒤의 해로 세고 바탕 주제를 따로 적는다', async () => {
  for (const { id, language } of grammarTopics) for (const { year } of scopeOf(id)!.asked) if (language === 'python') expect(year).toBeGreaterThanOrEqual(2025);
  expect(await show(React.createElement(ScopeNote, { topicId: 'PY-09' }))).toContain('Python이 나온 3년 가운데 2번, 최근 3년에 2번'); expect(await show(React.createElement(ScopeNote, { topicId: 'C-06' }))).toContain('★★★ 높음 · 10년 가운데 7번');
  const basic = await show(React.createElement(ScopeNote, { topicId: 'PY-01' })); expect(basic).toContain('임용 바탕'); expect(basic).not.toContain('시간이 남을 때'); expect(await show(React.createElement(ScopeTag, { topicId: 'PY-02' }))).toBe('바탕'); expect(await show(React.createElement(ScopeTag, { topicId: 'C-14' }))).toBe('범위');
});
it('문법 26주제에 모두 표시가 있고 C는 해마다 나왔다', () => {
  expect(grammarTopics.every(({ id }) => examScopes[id])).toBe(true); const years = new Set(grammarTopics.filter(topic => topic.language === 'c').flatMap(({ id }) => scopeOf(id)!.asked.map(({ year }) => year))); expect([...years].sort()).toEqual(Array.from({ length: 10 }, (_, i) => 2018 + i));
  expect(grammarTopics.filter(({ id }) => weightOf(scopeOf(id)!) === 3).map(({ title }) => title)).toEqual(['연산자와 형 변환', '함수', '배열', '문자열', '구조체']); expect(grammarTopics.filter(({ id }) => isAsked(id))).toHaveLength(21);
});
