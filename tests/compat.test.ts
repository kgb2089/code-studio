import 'fake-indexeddb/auto';
import { readdirSync, readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import * as api from '../src/storage/db';
import { importBackupZip, parseWorkspace, serializeBackup, type FullBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { TestCase, WorkspaceSession } from '../src/types/ide';

/**
 * 배포했던 앱을 실제로 열어 편집하고 전체 백업으로 내려받은 파일이다. 손으로 고치거나 다시 만들지 않는다.
 * 저장 형식을 바꾸면 이 파일들이 먼저 실패해야 한다.
 */
const versions = [['first', []], ['stage43', []], ['stage60', ['grammar']], ['stage81', ['grammar', 'exams']], ['stage84', ['grammar', 'exams', 'ownProblems']], ['stage87', ['grammar', 'exams', 'ownProblems', 'sql']]] as const;
const bytes = (name: string) => readFileSync(new URL(`./fixtures/backups/${name}.zip`, import.meta.url));
const raw = async (name: string) => JSON.parse(await (await JSZip.loadAsync(bytes(name))).file('code-studio-workspace.json')!.async('string'));
const load = async (name: string) => await importBackupZip(new File([bytes(name)], name + '.zip')) as FullBackup;
const layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };

describe.each(versions)('배포했던 앱의 백업 · %s', (name, parts) => {
  it('파일, 설정과 학습 기록을 하나도 잃지 않고 읽는다', async () => {
    const source = await raw(name), { projects, files, extras } = await load(name);
    expect(projects).toEqual(source.projects); expect(files).toEqual(source.files); expect(files.find(file => file.name === '합계.py')!.content).toContain('한글 😀'); expect(files.find(file => file.name === 'empty.py')!.content).toBe(''); expect(files.some(file => file.type === 'folder' && file.name === '자료 구조')).toBe(true);
    if (name === 'first') { expect(source.format).toBe('code-studio-all-v1'); expect(extras).toBeUndefined(); return; }
    expect(extras!.settings).toEqual(source.settings); expect(extras!.layout).toEqual(source.layout); expect(extras!.session).toEqual(source.session); expect(Object.keys(extras!.session.learningProgress!.topics)).toHaveLength(28); expect(extras!.session.notebook!.entries).toHaveLength(1);
    for (const part of ['grammar', 'exams', 'ownProblems', 'sql'] as const) expect(part in extras!.session, part).toBe((parts as readonly string[]).includes(part));
    expect(extras!.textbooks).toEqual(source.textbooks); expect(extras!.databases).toEqual(source.databases);
  });
  it('저장한 뒤 다시 읽고 다시 백업해도 같다', async () => {
    const { projects, files, extras } = await load(name), session = (extras?.session ?? createInitialData().session) as WorkspaceSession & { testCases: TestCase[] }, settings = extras?.settings ?? DEFAULT_SETTINGS;
    await api.replaceWorkspaceInDB(projects, files, settings, session, extras?.layout ?? layout, undefined, extras?.textbooks, extras?.databases); const state = await api.loadWorkspaceState();
    const sort = <T extends { id: string }>(list: readonly T[]) => [...list].sort((a, b) => a.id < b.id ? -1 : 1); expect(sort(state.files)).toEqual(sort(files)); expect(state.session).toEqual(session); expect(state.settings).toEqual(settings); if (extras?.textbooks) expect(await api.loadBooks()).toEqual(extras.textbooks); if (extras?.databases) expect(sort(await api.loadBases())).toEqual(sort(extras.databases));
    if (!extras) return; const again = parseWorkspace(serializeBackup(state.projects, state.files, { ...extras, session: { ...state.session, testCases: state.session.testCases ?? [] } })); expect(again.extras!.session).toEqual(extras.session); expect(again.extras!.textbooks).toEqual(extras.textbooks); expect(again.extras!.databases).toEqual(extras.databases);
  });
});

it('확인하는 백업은 여섯 개이고, 바꾸지 않는다', async () => {
  expect(readdirSync(new URL('./fixtures/backups/', import.meta.url)).sort()).toEqual(versions.map(([name]) => name + '.zip').sort());
  // 백업마다 그 버전에서 손으로 고친 흔적이 있다.
  for (const [name] of versions) expect((await raw(name)).files.some((file: { content?: string }) => / edit$/.test(file.content?.trimEnd() ?? '')), name).toBe(true);
});
