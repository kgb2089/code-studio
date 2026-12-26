// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GrammarPanel, firstGrammarView } from '../src/components/GrammarPanel';
import { GrammarQuestion, type Draft, type GrammarTools } from '../src/components/GrammarQuestion';
import { grammarLoaders } from '../src/learning/grammar/topics';
import type { ExecutionResult } from '../src/types/ide';

let root: Root, host: HTMLElement;
const run = vi.fn<GrammarTools['run']>(), copy = vi.fn();
const tools: GrammarTools = { busy: false, run, copy, openFile: async () => true, findFile: () => undefined };
const ok = (stdout: string): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1 });
const press = (name: string) => act(async () => { const el = [...host.querySelectorAll('button')].find(item => item.textContent?.trim() === name); if (!el) throw new Error(name + ' 없음'); el.click(); });
const type = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true }));
});
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); run.mockReset(); copy.mockReset(); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

async function show(id: string) {
  const question = (await grammarLoaders[id.slice(0, -2)]()).default.questions.find(item => item.id === id)!, record = vi.fn();
  function Screen() { const [draft, setDraft] = React.useState<Draft>(); return React.createElement(GrammarQuestion, { question, draft, setDraft, record, tools }); }
  await act(async () => root.render(React.createElement(Screen))); return record;
}
const shown = () => [...host.querySelectorAll('pre')].map(el => el.textContent);

describe('입력이 있는 문제', () => {
  it('읽을 코드와 함께 입력을 보여 주고, 확인 실행에 그 입력을 넣는다', async () => {
    const record = await show('PY-0201'); expect(host.textContent).toContain('입력10\n20'); expect(shown()).toContain('10\n20');
    await type(host.querySelector('textarea')!, '10 20\n1020'); await press('확인하기'); expect(record).toHaveBeenCalledWith(true);
    run.mockResolvedValueOnce([ok('10 20\n1020\n')]); await press('실제로 실행해 보기');
    expect(run.mock.calls[0][1]).toEqual([expect.objectContaining({ stdin: '10\n20\n' })]); expect(host.textContent).toContain('실행한 결과'); expect(host.textContent).not.toContain('적힌 결과와 다릅니다');
  });
  it('빈칸에 다른 답을 적으면 처음 입력과 바꾼 입력으로 차례로 실행한다', async () => {
    const record = await show('PY-0204'); expect(host.textContent).toContain('입력3 5바라는 출력8');
    await type(host.querySelector('[aria-label="빈칸 1"]')!, 'lambda s: int(s)'); await type(host.querySelector('[aria-label="빈칸 2"]')!, 'split()');
    run.mockImplementationOnce(async (_, list, until) => { const results = [ok('8\n'), ok('7\n')]; results.forEach((result, i) => until?.(result, i)); expect(list.map(item => item.stdin)).toEqual(['3 5\n', '10 -4\n']); return results; });
    await press('확인하기'); expect(record).toHaveBeenCalledWith(false); expect(host.querySelector('[role=status]')!.textContent).toContain('바라는 결과가 나오지 않습니다');
  });
  it('틀린 곳 찾기에서도 입력과 오류를 함께 보여 주고 고치기 전과 후를 같은 입력으로 실행한다', async () => {
    const record = await show('PY-0206'); expect(host.textContent).toContain('입력사과 배지금 나는 오류ValueError');
    await act(async () => host.querySelectorAll<HTMLElement>('[role=radio]')[0].click()); await press('확인하기'); expect(record).toHaveBeenCalledWith(true);
    run.mockResolvedValueOnce([ok('')]); await press('실제로 실행해 보기'); expect(run.mock.calls[0][1].map(item => item.stdin)).toEqual(['사과 배\n', '사과 배\n']);
  });
  it('입력이 없는 문제에는 입력 칸을 보이지 않는다', async () => { await show('PY-0202'); expect([...host.querySelectorAll('article div')].some(el => el.firstChild?.textContent === '입력')).toBe(false); });
  it('설명의 예제도 적힌 입력으로 실행한다', async () => {
    function Screen() { const [view, setView] = React.useState({ ...firstGrammarView, language: 'python' as const, topicId: 'PY-02' as string | undefined });
      return React.createElement(GrammarPanel, { view, setView: setView as never, drafts: {}, setDraft: vi.fn(), editorLanguage: 'python', tools, isFullscreen: false, onToggleFullscreen: vi.fn() } as never); }
    await act(async () => root.render(React.createElement(Screen))); await act(async () => { await grammarLoaders['PY-02'](); });
    expect(host.textContent).toContain('입력민지\n15'); run.mockResolvedValueOnce([ok('민지\n16\n')]); await press('실제로 실행해 보기');
    expect(run.mock.calls[0][1][0]).toMatchObject({ stdin: '민지\n15\n' }); expect(host.textContent).toContain('실행한 결과');
  });
});
