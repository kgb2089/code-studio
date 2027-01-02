import { extensionOf, fileExtensionText, languageOf } from '../engines/languages';
import { readDaily } from '../learning/daily';
import { readExams, restoreExams } from '../learning/exam/records';
import { readGrammar } from '../learning/grammar/records';
import { emptyReading, readReading, restoreReading } from '../learning/reading/records';
import { emptyFixes, readFixes } from '../learning/fix/records';
import { emptyHands, readHands } from '../learning/hand/records';
import { emptyWeek, readWeek } from '../learning/week/log';
import { emptyToday, readToday } from '../learning/today';
import { readOwn, restoreOwn } from '../learning/own/records';
import { readNotebook } from '../learning/review';
import { findFolder, findNamed } from '../learning/problemSolve';
import type { SourceFile } from '../learning/grammar/listing';
import { readProgress } from '../learning/progress';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { AppSettings, FileNode, Language, LayoutState, Project, TestCase } from '../types/ide';
import { syncThemeColor } from '../utils/pwa';
import { moveTargets, nameTaken } from './projectPaths';
import { fitLayout } from './backupState';
import { exportAllProjectsAsZip, importBackupZip, importLooseFiles, parseWorkspace, serializeBackup } from './backup';
import { fileKey, projectKey } from './saveKeys';
import { useSaveStatus } from './useSaveStatus';
import { MAX_RECOVERY_LENGTH, recoveryFilename, validPoint, type RecoveryPoint } from './recovery';
import { useFileSaves } from './useFileSaves';
import { useHistory } from './useHistory';
import type { FileState } from './history/records';
import {
  deleteFileNodes,
  deleteProjectFromDB,
  loadBases,
  loadBooks,
  loadWorkspaceSnapshotSync,
  loadWorkspaceState,
  readBeforeRestore,
  replaceWorkspaceInDB,
  saveFileNode,
  saveFileNodes,
  saveLayout,
  saveProject,
  saveProjectFiles,
  saveRecoveryPoint,
  retryChanges,
  saveSession,
  saveSettings,
  saveWorkspaceSnapshotSync,
  writeAutoSnapshot,
  compactSnapshot,
} from './db';
import { createInitialData, DEFAULT_SETTINGS } from './defaults';
import type { Choice } from './merge/files';
import type { SqlBase } from '../sql/records';
import type { Textbook } from '../textbook/records';

export function useWorkspace(showToast: (message: string | null) => void) {
  const { status: saveStatus, monitor } = useSaveStatus();
  const bootSnapshot = useMemo(() => loadWorkspaceSnapshotSync(), []);
  const initialData = useMemo(() => bootSnapshot ?? createInitialData(), [bootSnapshot]);
  const [hydrated, setHydrated] = useState(false);
  const [projects, setProjects] = useState<Project[]>(initialData.projects);
  const [files, setFiles] = useState<FileNode[]>(initialData.files);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialData.session.activeProjectId);
  const [activeFileId, setActiveFileId] = useState<string | null>(initialData.session.activeFileId);
  const [openFileIds, setOpenFileIds] = useState<string[]>(initialData.session.openFileIds);
  const [recentFileIds, setRecentFileIds] = useState<string[]>(initialData.session.recentFileIds);
  const [language, setLanguage] = useState<Language>(initialData.session.language);
  const [dailyLog, setDailyLog] = useState(() => readDaily(initialData.session.dailyLog));
  const [notebook, setNotebook] = useState(() => readNotebook(initialData.session.notebook));
  const [grammar, setGrammar] = useState(() => readGrammar(initialData.session.grammar));
  const [sql, setSql] = useState(() => readGrammar(initialData.session.sql, false, 'sql'));
  const [theory, setTheory] = useState(() => readGrammar(initialData.session.theory, false, 'cs'));
  const [exams, setExams] = useState(() => readExams(initialData.session.exams));
  const [readings, setReadings] = useState(() => readReading(initialData.session.readings));
  const [review, setReview] = useState(() => readToday(initialData.session.review));
  const [fixes, setFixes] = useState(() => readFixes(initialData.session.fixes));
  const [hands, setHands] = useState(() => readHands(initialData.session.hands));
  const [week, setWeek] = useState(() => readWeek(initialData.session.week));
  const [ownProblems, setOwnProblems] = useState(() => readOwn(initialData.session.ownProblems));
  const [learningProgress, setLearningProgress] = useState(() => readProgress(initialData.session.learningProgress));
  const [selectedTopicId, setSelectedTopicId] = useState(learningProgress.lastTopicId ?? 'algo-bubble-sort');
  const [stdin, setStdin] = useState(initialData.session.stdin);
  const [settings, setSettings] = useState<AppSettings>(bootSnapshot?.settings ?? DEFAULT_SETTINGS);

  const [sidebarOpen, setSidebarOpen] = useState(() => bootSnapshot?.layout?.sidebarOpen ?? window.innerWidth >= 960);
  const [sidebarWidth, setSidebarWidth] = useState(() => bootSnapshot?.layout?.sidebarWidth ?? 245);
  const [rightPanelOpen, setRightPanelOpen] = useState(() => bootSnapshot?.layout?.rightPanelOpen ?? window.innerWidth >= 900);
  const [rightPanelWidth, setRightPanelWidth] = useState(
    () => bootSnapshot?.layout?.rightPanelWidth ?? Math.min(460, Math.max(320, Math.round(window.innerWidth * 0.4)))
  );
  const [portraitVizHeight, setPortraitVizHeight] = useState(
    () => bootSnapshot?.layout?.portraitVizHeight ?? Math.max(240, Math.round(window.innerHeight * 0.44))
  );
  const [bottomCollapsed, setBottomCollapsed] = useState(() => bootSnapshot?.layout?.bottomCollapsed ?? false);
  const [bottomHeight, setBottomHeight] = useState(() => bootSnapshot?.layout?.bottomHeight ?? 195);
  const [resizingAxis, setResizingAxis] = useState<'sidebar' | 'right' | 'bottom' | 'portraitViz' | null>(null);
  const applyLayout = useCallback((value: LayoutState) => {
    setSidebarWidth(value.sidebarWidth);
    setRightPanelWidth(value.rightPanelWidth);
    setBottomHeight(value.bottomHeight);
    setPortraitVizHeight(value.portraitVizHeight);
    setSidebarOpen(value.sidebarOpen);
    setRightPanelOpen(value.rightPanelOpen);
    setBottomCollapsed(value.bottomCollapsed);
  }, []);
  const [restoring, setRestoring] = useState(false);
  const restoreLock = useRef(false);
  const workspaceEpoch = useRef(0);
  // 복원 전 패널에서 늦게 전달한 자동 재생 위치는 새 작업 공간에 섞지 않는다.
  const epoch = workspaceEpoch.current;
  const updateDaily = useCallback((change: Parameters<typeof setDailyLog>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setDailyLog(change);
  }, [epoch]);
  const updateNotebook = useCallback((change: Parameters<typeof setNotebook>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setNotebook(change);
  }, [epoch]);
  const updateGrammar = useCallback((change: Parameters<typeof setGrammar>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setGrammar(change);
  }, [epoch]);
  const updateSql = useCallback((change: Parameters<typeof setSql>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setSql(change);
  }, [epoch]);
  const updateTheory = useCallback((change: Parameters<typeof setTheory>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setTheory(change);
  }, [epoch]);
  const updateExams = useCallback((change: Parameters<typeof setExams>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setExams(change);
  }, [epoch]);
  const updateReadings = useCallback((change: Parameters<typeof setReadings>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setReadings(change);
  }, [epoch]);
  const updateReview = useCallback((change: Parameters<typeof setReview>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setReview(change);
  }, [epoch]);
  const updateFixes = useCallback((change: Parameters<typeof setFixes>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setFixes(change);
  }, [epoch]);
  const updateHands = useCallback((change: Parameters<typeof setHands>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setHands(change);
  }, [epoch]);
  const updateWeek = useCallback((change: Parameters<typeof setWeek>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setWeek(change);
  }, [epoch]);
  const updateOwn = useCallback((change: Parameters<typeof setOwnProblems>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setOwnProblems(change);
  }, [epoch]);
  const updateProgress = useCallback((change: Parameters<typeof setLearningProgress>[0]) => {
    if (epoch === workspaceEpoch.current && !restoreLock.current) setLearningProgress(change);
  }, [epoch]);
  const skipInitialSnapshot = useRef(false);
  const [testCases, setTestCases] = useState<TestCase[]>(
    () =>
      Array.isArray(bootSnapshot?.session?.testCases)
        ? bootSnapshot.session.testCases
        : [{ id: 'tc-default-1', name: '테스트 #1', input: '', expectedOutput: '' }]
  );
  const filesRef = useRef<FileNode[]>(files);
  const projectsRef = useRef<Project[]>(projects);
  filesRef.current = files;
  projectsRef.current = projects;

  const {
    schedule, discardPending, discardProject, pause, clear, flushPendingSave, writePendingFiles,
  } = useFileSaves(filesRef, restoreLock, monitor);

  const { capture: captureVersion } = useHistory({ ready: hydrated && !restoring, epoch, files, projects, restoreLock });

  // IndexedDB 초기 로드 및 스플래시 숨김 (실패 시에도 반드시 화면 표시)
  useEffect(() => {
    let mounted = true;
    const hideSplash = () => {
      const splash = document.getElementById('app-splash');
      if (splash) {
        splash.classList.add('hidden');
        window.setTimeout(() => splash.remove(), 350);
      }
    };

    loadWorkspaceState()
      .then((data) => {
        if (!mounted) return;
        setProjects(data.projects);
        setFiles(data.files);
        setSettings(data.settings);
        setActiveProjectId(data.session.activeProjectId);
        setActiveFileId(data.session.activeFileId);
        setOpenFileIds(data.session.openFileIds);
        setRecentFileIds(data.session.recentFileIds);
        setLanguage(data.session.language);
        setStdin(data.session.stdin);
        setDailyLog(readDaily(data.session.dailyLog));
        setNotebook(readNotebook(data.session.notebook));
        setGrammar(readGrammar(data.session.grammar));
        setSql(readGrammar(data.session.sql, false, 'sql'));
        setTheory(readGrammar(data.session.theory, false, 'cs'));
        setExams(readExams(data.session.exams));
        setReadings(readReading(data.session.readings));
        setReview(readToday(data.session.review));
        setFixes(readFixes(data.session.fixes));
        setHands(readHands(data.session.hands));
        setWeek(readWeek(data.session.week));
        setOwnProblems(readOwn(data.session.ownProblems));
        const progress = readProgress(data.session.learningProgress);
        setLearningProgress(progress);
        setSelectedTopicId(progress.lastTopicId ?? 'algo-bubble-sort');
        if (Array.isArray(data.session.testCases)) {
          setTestCases(data.session.testCases);
        }
        if (data.layout) applyLayout(data.layout);
        syncThemeColor(data.settings.theme);
        skipInitialSnapshot.current = !!data.readFailed;
        if (data.readFailed || data.syncFailed) monitor.reset({ localStorage: !data.storageFallback, indexedDB: false }, false);
        setHydrated(true);
        if (data.readFailed && !data.storageFallback) {
          showToast('주의 · IndexedDB를 읽지 못했습니다. 이전 사본일 수 있으니 편집 전에 ZIP으로 보관하고 다시 열어 주세요.');
        }
        if (data.storageFallback) {
          showToast('임시 메모리 모드로 열렸습니다 (개인정보 보호 모드 등에서는 저장이 제한됩니다).');
        }
      })
      .catch((err) => {
        console.error('[App] 초기화 오류:', err);
        if (mounted) setHydrated(true);
      })
      .finally(() => {
        hideSplash();
      });

    return () => {
      mounted = false;
    };
  }, [showToast, monitor, applyLayout]);

  // 테마 동기화
  useEffect(() => {
    syncThemeColor(settings.theme);
  }, [settings.theme]);

  // 파일 내용만 바뀌면 세션과 배치의 참조를 유지해야 큰 사본의 편집 기록을 사용할 수 있다.
  const session = useMemo(() => ({
    activeProjectId, activeFileId, openFileIds, recentFileIds, language, stdin, testCases, learningProgress, dailyLog, notebook,
    ...(grammar ? { grammar } : {}), ...(sql ? { sql } : {}), ...(theory ? { theory } : {}), ...(exams ? { exams } : {}), ...(ownProblems ? { ownProblems } : {}), ...(review ? { review } : {}), ...(readings ? { readings } : {}), ...(fixes ? { fixes } : {}), ...(hands ? { hands } : {}), ...(week ? { week } : {}),
  }), [activeProjectId, activeFileId, openFileIds, recentFileIds, language, stdin, testCases, learningProgress, dailyLog, notebook, grammar, sql, theory, exams, ownProblems, review, readings, fixes, hands, week]);
  const layout = useMemo(() => ({
    sidebarWidth, rightPanelWidth, bottomHeight, portraitVizHeight, sidebarOpen, rightPanelOpen, bottomCollapsed,
  }), [sidebarWidth, rightPanelWidth, bottomHeight, portraitVizHeight, sidebarOpen, rightPanelOpen, bottomCollapsed]);

  useEffect(() => {
    if (!hydrated || restoreLock.current) return;
    void monitor.track(['session'], saveSession(session));
  }, [hydrated, session, monitor]);

  useEffect(() => {
    if (!hydrated || restoreLock.current || resizingAxis !== null) return;
    const timer = window.setTimeout(() => {
      if (!restoreLock.current) void monitor.track(['layout'], saveLayout(layout));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [hydrated, resizingAxis, layout, monitor]);

  const lastEdit = useRef<FileNode | undefined>(undefined);
  const snapshot = useMemo(() => ({
    projects, settings, session, layout, files,
  }), [projects, settings, session, layout, files]);

  useEffect(() => {
    if (!hydrated || restoreLock.current || resizingAxis !== null) return;
    // DB를 읽지 못한 상태에서 부팅만으로 이전 사본의 시각을 갱신하지 않는다.
    if (skipInitialSnapshot.current) {
      skipInitialSnapshot.current = false;
      return;
    }
    const edited = lastEdit.current;
    lastEdit.current = undefined;
    const result = writeAutoSnapshot(snapshot, edited);
    monitor.snapshot(result.saved);
    if (result.compact) {
      const timer = window.setTimeout(compactSnapshot, 350);
      return () => window.clearTimeout(timer);
    }
  }, [hydrated, resizingAxis, snapshot, monitor]);

  // 파생 데이터
  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) || null,
    [files, activeFileId]
  );

  const openFiles = useMemo(() => {
    const map = new Map(files.map((f) => [f.id, f]));
    return openFileIds.map((id) => map.get(id)).filter((f): f is FileNode => Boolean(f));
  }, [files, openFileIds]);

  const manualRequest = useRef(0);
  const currentSnapshot = useRef(snapshot);
  currentSnapshot.current = snapshot;
  const handleSave = useCallback(async () => {
    if (!hydrated || restoreLock.current) return;
    const request = ++manualRequest.current;
    const retry = !activeFile || monitor.needsRetry(fileKey(activeFile.id));
    const local = saveWorkspaceSnapshotSync(snapshot);
    monitor.snapshot(local);
    showToast(null);
    let indexed: boolean;
    if (retry) {
      const keys = new Set(monitor.unresolved());
      if (activeFile) keys.add(fileKey(activeFile.id));
      keys.add('session');
      keys.add('settings');
      keys.add('layout');
      const ids = [...keys];
      clear();
      indexed = await monitor.track(ids, retryChanges(snapshot,
        ids.filter(key => key.startsWith('file:')).map(key => key.slice(5)),
        ids.filter(key => key.startsWith('project:')).map(key => key.slice(8))));
    } else {
      indexed = await writePendingFiles(activeFile);
    }
    if (request !== manualRequest.current || restoreLock.current || currentSnapshot.current !== snapshot) return;
    const label = activeFile?.name ?? '작업 공간';
    if (local && indexed && !monitor.hasFailures()) showToast(`${label} 저장 완료`);
    else if (local || indexed) {
      showToast(`주의 · ${label} 변경을 ${local ? 'localStorage' : 'IndexedDB'}에만 저장했습니다. ZIP으로 백업하세요.`);
    } else {
      showToast(`저장 실패 · ${label} 편집을 유지했습니다. 닫기 전에 파일을 내보내거나 다시 저장하세요.`);
    }
  }, [hydrated, activeFile, snapshot, writePendingFiles, showToast, monitor, clear]);

  // 언어가 없는 텍스트 파일을 열면 쓰던 언어를 그대로 둔다.
  const followLanguage = useCallback((name: string) => { const found = languageOf(name); if (found) setLanguage(found); }, []);

  // 파일 선택 시 탭 열기 및 언어 자동 맞춤
  const selectFile = useCallback(
    (fileId: string) => {
      const target = files.find((f) => f.id === fileId);
      if (!target || target.type !== 'file') return false;
      setActiveProjectId(target.projectId);
      setActiveFileId(target.id);
      setOpenFileIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      setRecentFileIds((prev) => [target.id, ...prev.filter((id) => id !== target.id)].slice(0, 10));
      followLanguage(target.name);
      return true;
    },
    [files]
  );

  const handleCloseTab = useCallback(
    (fileId: string) => {
      setOpenFileIds((prev) => {
        const next = prev.filter((id) => id !== fileId);
        if (activeFileId === fileId) {
          setActiveFileId(next.length > 0 ? next[next.length - 1] : null);
        }
        return next;
      });
    },
    [activeFileId]
  );

  // 첫 편집 전 사본은 본문 쓰기가 끝난 뒤에만 보관한다. 기존 지점은 자동으로 교체하지 않는다.
  const originals = useRef(new Map<string, FileNode>());
  const attempted = useRef(new Set<string>());
  const remember = useCallback((node: FileNode, next: string) => {
    if (attempted.current.has(node.id) || originals.current.has(node.id) || node.content === next) return;
    if (node.content && node.content.length <= MAX_RECOVERY_LENGTH) originals.current.set(node.id, node);
  }, []);

  // 열린 복구 창이 새 지점을 조회하기 전에 쓰기를 요청한다.
  useLayoutEffect(() => {
    if (!originals.current.size || restoreLock.current) return;
    const unresolved = new Set(monitor.unresolved());
    for (const [id, original] of originals.current) {
      if (!files.some(f => f.id === id)) originals.current.delete(id);
      else if (!unresolved.has(fileKey(id)) && !saveStatus.blocked) {
        originals.current.delete(id);
        attempted.current.add(id);
        void saveRecoveryPoint(original, 'auto');
      }
    }
  }, [files, saveStatus, monitor]);

  const recoverCopy = useCallback(async (point: RecoveryPoint) => {
    if (!activeFile || !validPoint(point, activeFile) || restoreLock.current || !hydrated) return false;
    const epoch = workspaceEpoch.current;
    const now = Date.now();
    const copy: FileNode = {
      ...activeFile, id: `file_${now}_${Math.random().toString(36).slice(2, 9)}`,
      name: recoveryFilename(activeFile, filesRef.current), content: point.content,
      createdAt: now, updatedAt: now, isExample: false,
    };
    setFiles(prev => [...prev, copy]);
    setActiveProjectId(copy.projectId);
    setActiveFileId(copy.id);
    setOpenFileIds(prev => [...prev, copy.id]);
    setRecentFileIds(prev => [copy.id, ...prev].slice(0, 10));
    followLanguage(copy.name);
    await monitor.track([fileKey(copy.id)], saveFileNode(copy));
    return epoch === workspaceEpoch.current && !restoreLock.current;
  }, [activeFile, hydrated, monitor]);

  // 코드 편집 및 IndexedDB + localStorage 자동 저장
  const changeContent = useCallback(
    (fileId: string, newContent: string) => {
      if (restoreLock.current) return false;
      const now = Date.now();
      const current = filesRef.current.find((f) => f.id === fileId);
      if (!current) return false;
      remember(current, newContent);
      const updatedNode = { ...current, content: newContent, updatedAt: now };
      lastEdit.current = updatedNode;
      setFiles((prev) => prev.map((f) => f.id === fileId ? updatedNode : f));
      schedule(updatedNode, settings.autoSave);
      return true;
    },
    [settings.autoSave, schedule, remember]
  );

  // 언어 전환 시 해당 언어의 프로젝트 파일 자동 선택 (또는 새 파일 안내)
  const handleSelectLanguage = useCallback(
    (lang: Language) => {
      setLanguage(lang);
      const ext = extensionOf(lang);
      if (activeFile && activeFile.name.endsWith(ext)) return;
      const candidate = files.find(
        (f) => f.projectId === activeProjectId && f.type === 'file' && f.name.endsWith(ext)
      );
      if (candidate) {
        setActiveFileId(candidate.id);
        setOpenFileIds((prev) => (prev.includes(candidate.id) ? prev : [...prev, candidate.id]));
      }
    },
    [activeFile, files, activeProjectId]
  );

  // 파일 / 폴더 CRUD
  const handleCreateNode = useCallback(
    async (type: 'file' | 'folder', name: string, parentId: string | null) => {
      const now = Date.now();
      const node: FileNode = {
        id: `node_${now}_${Math.random().toString(36).slice(2, 7)}`,
        projectId: activeProjectId,
        parentId,
        name,
        type,
        content: '',
        createdAt: now,
        updatedAt: now,
      };
      setFiles((prev) => [...prev, node]);
      const epoch = workspaceEpoch.current;
      await monitor.track([fileKey(node.id)], saveFileNode(node));
      if (restoreLock.current || epoch !== workspaceEpoch.current) return;
      if (type === 'file') {
        setActiveFileId(node.id);
        setOpenFileIds((prev) => [...prev, node.id]);
        followLanguage(name);
      }
    },
    [activeProjectId, monitor]
  );

  const handleRenameNode = useCallback(async (nodeId: string, newName: string) => {
    const current = filesRef.current.find((f) => f.id === nodeId);
    if (!current) return;
    discardPending(nodeId);
    const target: FileNode = { ...current, name: newName, updatedAt: Date.now() };
    setFiles((prev) => prev.map((f) => (f.id === nodeId ? target : f)));
    await monitor.track([fileKey(target.id)], saveFileNode(target));
  }, [discardPending, monitor]);

  const handleMoveNode = useCallback(async (nodeId: string, targetParentId: string | null) => {
    const current = filesRef.current.find((f) => f.id === nodeId);
    if (!current) return;
    if (targetParentId !== null && !moveTargets(current, filesRef.current).some(f => f.id === targetParentId)) {
      showToast('이 폴더로 이동할 수 없습니다. 같은 폴더 안에서 고르세요.');
      return;
    }
    if (nameTaken(filesRef.current, current.projectId, targetParentId, current.name, nodeId)) {
      showToast('같은 위치에 같은 이름이 있습니다. 먼저 이름을 변경하세요.');
      return;
    }
    discardPending(nodeId);
    const target: FileNode = { ...current, parentId: targetParentId, updatedAt: Date.now() };
    setFiles((prev) => prev.map((f) => (f.id === nodeId ? target : f)));
    await monitor.track([fileKey(target.id)], saveFileNode(target));
  }, [discardPending, monitor, showToast]);

  const handleDeleteNode = useCallback(
    async (nodeId: string) => {
      // 하위 노드까지 모두 수집
      const toDelete = new Set<string>([nodeId]);
      let added = true;
      while (added) {
        added = false;
        for (const f of files) {
          if (f.parentId && toDelete.has(f.parentId) && !toDelete.has(f.id)) {
            toDelete.add(f.id);
            added = true;
          }
        }
      }
      const ids = Array.from(toDelete);
      ids.forEach(discardPending);
      setFiles((prev) => prev.filter((f) => !toDelete.has(f.id)));
      setOpenFileIds((prev) => prev.filter((id) => !toDelete.has(id)));
      if (activeFileId && toDelete.has(activeFileId)) {
        setActiveFileId(null);
      }
      await monitor.track(ids.map(fileKey), deleteFileNodes(ids));
    },
    [files, activeFileId, discardPending, monitor]
  );

  // 프로젝트 CRUD
  const createProject = useCallback(async (name: string) => {
    const now = Date.now();
    const proj: Project = {
      id: `proj_${now}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      isExample: false,
      createdAt: now,
      updatedAt: now,
    };
    const starter: FileNode = {
      id: `file_${now}_py`,
      projectId: proj.id,
      parentId: null,
      name: 'main.py',
      type: 'file',
      content: '',
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [...prev, proj]);
    setFiles((prev) => [...prev, starter]);
    setActiveProjectId(proj.id);
    setActiveFileId(starter.id);
    setOpenFileIds([starter.id]);
    await monitor.track([projectKey(proj.id), fileKey(starter.id)], saveProjectFiles(proj, [starter]));
  }, [monitor]);

  const handleRenameProject = useCallback(async (projectId: string, newName: string) => {
    const current = projectsRef.current.find((p) => p.id === projectId);
    if (!current) return;
    const updated: Project = { ...current, name: newName, updatedAt: Date.now() };
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
    await monitor.track([projectKey(updated.id)], saveProject(updated));
  }, [monitor]);

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      const remaining = projects.filter((p) => p.id !== projectId);
      if (remaining.length === 0) return;
      discardProject(projectId);
      setProjects(remaining);
      setFiles((prev) => prev.filter((f) => f.projectId !== projectId));
      if (activeProjectId === projectId) {
        const nextProj = remaining[0];
        setActiveProjectId(nextProj.id);
        const nextFile = files.find((f) => f.projectId === nextProj.id && f.type === 'file');
        setActiveFileId(nextFile?.id || null);
        setOpenFileIds(nextFile ? [nextFile.id] : []);
      }
      const ids = files.filter(f => f.projectId === projectId).map(f => f.id);
      await monitor.track([projectKey(projectId), ...ids.map(fileKey)], deleteProjectFromDB(projectId, ids));
    },
    [projects, activeProjectId, files, discardProject, monitor]
  );

  /** 따라 하기에서만 쓰는 프로젝트. 하던 파일과 열린 탭을 기억해 두었다가 되돌린다. */
  const practice = useRef<{ projectId: string; fileId: string; before: { projectId: string; fileId: string | null; open: string[]; recent: string[]; language: Language } }>(undefined);
  const beginPractice = useCallback(async (projectName: string, fileName: string, lang: Language, code: string) => {
    if (restoreLock.current || !hydrated || practice.current) return;
    const now = Date.now(), tail = Math.random().toString(36).slice(2, 8), names = new Set(projectsRef.current.map(project => project.name));
    let name = projectName;
    for (let i = 2; names.has(name); i++) name = `${projectName} ${i}`;
    const project: Project = { id: `proj_${now}_${tail}`, name, isExample: false, createdAt: now, updatedAt: now };
    const file: FileNode = { id: `file_${now}_${tail}`, projectId: project.id, parentId: null, name: fileName, type: 'file', content: code, createdAt: now, updatedAt: now };
    practice.current = { projectId: project.id, fileId: file.id, before: { projectId: activeProjectId, fileId: activeFileId, open: openFileIds, recent: recentFileIds, language } };
    setProjects(prev => [...prev, project]);
    setFiles(prev => [...prev, file]);
    setActiveProjectId(project.id);
    setActiveFileId(file.id);
    setOpenFileIds([file.id]);
    setLanguage(lang);
    await monitor.track([projectKey(project.id), fileKey(file.id)], saveProjectFiles(project, [file]));
    return file.id;
  }, [hydrated, activeProjectId, activeFileId, openFileIds, recentFileIds, language, monitor]);
  const endPractice = useCallback(async (keep: boolean) => {
    const used = practice.current;
    practice.current = undefined;
    // 따라 하는 사이에 복원하거나 프로젝트를 지웠으면 되돌릴 것이 없다.
    if (keep || !used || restoreLock.current || !projectsRef.current.some(project => project.id === used.projectId)) return;
    const { projectId, before } = used, rest = projectsRef.current.filter(project => project.id !== projectId);
    if (!rest.length) return;
    const left = filesRef.current.filter(file => file.projectId !== projectId), here = new Set(left.map(file => file.id)), home = rest.some(project => project.id === before.projectId) ? before.projectId : rest[0].id;
    const active = before.fileId && here.has(before.fileId) ? before.fileId : left.find(file => file.projectId === home && file.type === 'file')?.id ?? null, open = before.open.filter(id => here.has(id));
    const gone = filesRef.current.filter(file => file.projectId === projectId).map(file => file.id);
    discardProject(projectId);
    setProjects(rest);
    setFiles(left);
    setActiveProjectId(home);
    setActiveFileId(active);
    setOpenFileIds(open.length || !active ? open : [active]);
    setRecentFileIds(before.recent.filter(id => here.has(id)));
    setLanguage(before.language);
    await monitor.track([projectKey(projectId), ...gone.map(fileKey)], deleteProjectFromDB(projectId, gone));
  }, [discardProject, monitor]);

  // 일반 파일 가져오기
  const handleImportFiles = useCallback(
    async (fileList: FileList, parentId: string | null) => {
      const epoch = workspaceEpoch.current;
      const nodes = await importLooseFiles(fileList, activeProjectId, parentId);
      if (restoreLock.current || epoch !== workspaceEpoch.current) return;
      if (nodes.length === 0) {
        showToast(`지원 형식(${fileExtensionText}) 파일이 없습니다.`);
        return;
      }
      setFiles((prev) => [...prev, ...nodes]);
      const saved = await monitor.track(nodes.map(f => fileKey(f.id)), saveFileNodes(nodes));
      if (restoreLock.current || epoch !== workspaceEpoch.current) return;
      setActiveFileId(nodes[0].id);
      setOpenFileIds((prev) => [...prev, nodes[0].id]);
      showToast(saved ? `${nodes.length}개 파일을 가져왔습니다.` : '주의 · 파일을 열었지만 IndexedDB에 저장하지 못했습니다.');
    },
    [activeProjectId, showToast, monitor]
  );

  const exportBackup = useCallback(() => {
    const state = currentSnapshot.current;
    return exportAllProjectsAsZip(state.projects, state.files, state, loadBooks, loadBases);
  }, []);

  type Snapshot = typeof snapshot;
  /** 작업 공간을 통째로 바꾼다. 바꾸기 전의 작업은 복원 전 사본으로 남긴다. */
  const replaceWith = useCallback(async (current: Snapshot, next: Pick<Snapshot, 'projects' | 'files' | 'session' | 'settings' | 'layout'> & { textbooks?: readonly Textbook[]; databases?: readonly SqlBase[] }, what: '복원' | '합치기', done: string) => {
    const { session, textbooks, databases } = next;
    restoreLock.current = true;
    setRestoring(true);
    pause();
    try {
      // 아직 없던 기록은 비어 있었다고 적는다. 그래야 되돌릴 때 합쳐 들어온 기록이 남지 않는다.
      const blank = { grammar: { version: 1 as const, read: {}, answers: {} }, sql: { version: 1 as const, read: {}, answers: {} }, theory: { version: 1 as const, read: {}, answers: {} }, exams: { version: 1 as const, count: 0, results: [] }, ownProblems: { version: 1 as const, count: 0, problems: [] }, review: emptyToday, readings: emptyReading, fixes: emptyFixes, hands: emptyHands, week: emptyWeek };
      const old = Object.fromEntries(Object.entries(current.session).filter(([, value]) => value !== undefined)) as Snapshot['session'];
      const previous = serializeBackup(current.projects, current.files, what === '합치기' ? { ...current, session: { ...blank, ...old } } : current);
      const apart: [books?: typeof textbooks, bases?: typeof databases] = databases ? [textbooks, databases] : textbooks ? [textbooks] : [];
      const result = await replaceWorkspaceInDB(next.projects, next.files,
        next.settings, next.session, next.layout, previous, ...apart);
      if (!result.localStorage && !result.indexedDB) {
        showToast(what + ' 실패 · 사본과 새 작업을 저장하지 못해 기존 작업을 유지했습니다. 저장 공간과 권한을 확인하세요.');
        return;
      }
      clear();
      originals.current.clear();
      attempted.current.clear();
      monitor.reset(result);
      workspaceEpoch.current += 1;
      setProjects(next.projects);
      setFiles(next.files);
      setActiveProjectId(session.activeProjectId);
      setActiveFileId(session.activeFileId);
      setOpenFileIds(session.openFileIds);
      setRecentFileIds(session.recentFileIds);
      setLanguage(session.language);
      setSettings(next.settings);
      setStdin(session.stdin);
      setDailyLog(session.dailyLog);
      setNotebook(session.notebook);
      setGrammar(session.grammar);
      setSql(session.sql);
      setTheory(session.theory);
      setExams(session.exams);
      setReadings(session.readings);
      setReview(session.review);
      setFixes(session.fixes);
      setHands(session.hands);
      setWeek(session.week);
      setOwnProblems(session.ownProblems);
      setLearningProgress(session.learningProgress);
      setSelectedTopicId(session.learningProgress.lastTopicId ?? 'algo-bubble-sort');
      setTestCases(session.testCases);
      applyLayout(next.layout);
      if (result.localStorage && result.indexedDB) {
        showToast(done);
      } else {
        const saved = result.localStorage ? 'localStorage' : 'IndexedDB';
        showToast(`주의 · ${saved}에만 ${what === '복원' ? '복원했습니다' : '합쳤습니다'}. ${!result.indexedDB && apart.length ? [textbooks && '교재', databases && 'SQL 실습 자료'].filter(Boolean).join('와 ') + `는 ${what === '복원' ? '복원' : '저장'}하지 못했습니다. ` : ''}원본 ZIP을 보관하고 저장 공간을 확인하세요.`);
      }
      return true;
    } catch (error) {
      showToast(what + ' 실패 · 기존 작업을 유지했습니다. ' + (error instanceof Error ? error.message : '다시 시도하세요.'));
    } finally {
      restoreLock.current = false;
      setRestoring(false);
      flushPendingSave();
    }
  }, [showToast, monitor, applyLayout, pause, clear, flushPendingSave]);

  // 확인 전에는 읽기만 한다. 자동 사본도 ZIP과 동일한 파서로 검사한다.
  const prepareImport = useCallback(async (file?: File) => {
    if (!hydrated || restoreLock.current) return;
    const epoch = workspaceEpoch.current;
    const readPrevious = async () => {
      const raw = await readBeforeRestore();
      if (!raw) throw new Error('아직 복원 전 사본이 없습니다.');
      const backup = parseWorkspace(raw);
      if (!backup.extras) throw new Error('복원 전 사본의 형식이 올바르지 않습니다.');
      return backup;
    };
    const imported = file ? await importBackupZip(file) : await readPrevious();
    if (restoreLock.current || epoch !== workspaceEpoch.current) return;
    if (imported.kind === 'all') {
      const fileCount = imported.files.filter(f => f.type === 'file').length;
      const restore = async () => {
        if (restoreLock.current || epoch !== workspaceEpoch.current) return;
        // 파일을 고른 시점 이후의 입력과 아직 타이머가 남은 편집까지 포함한다.
        const current = currentSnapshot.current;
        const firstProj = imported.projects.find(p => !p.isExample) || imported.projects[0];
        const firstFile = imported.files.find(f => f.projectId === firstProj.id && f.type === 'file');
        const nextLang: Language = languageOf(firstFile?.name ?? '') ?? 'python';
        const restoredSession = imported.extras?.session ?? {
          activeProjectId: firstProj.id,
          activeFileId: firstFile?.id ?? null,
          openFileIds: firstFile ? [firstFile.id] : [],
          recentFileIds: firstFile ? [firstFile.id] : [],
          language: nextLang,
          stdin: current.session.stdin,
          testCases: current.session.testCases,
        };
        const learningProgress = imported.extras?.session.learningProgress ?? current.session.learningProgress;
        const notebook = imported.extras?.session.notebook ?? current.session.notebook;
        const dailyLog = imported.extras?.session.dailyLog ?? current.session.dailyLog;
        // 문법 기록이 없는 백업은 이전 버전에서 만들었거나 문법을 풀지 않은 것이다. 지금 기록을 지우지 않는다.
        const grammar = imported.extras?.session.grammar ?? current.session.grammar;
        const sql = imported.extras?.session.sql ?? current.session.sql;
        const theory = imported.extras?.session.theory ?? current.session.theory;
        const review = imported.extras?.session.review ?? current.session.review;
        const fixes = imported.extras?.session.fixes ?? current.session.fixes;
        const hands = imported.extras?.session.hands ?? current.session.hands;
        const week = imported.extras?.session.week ?? current.session.week;
        const readings = restoreReading(imported.extras?.session.readings, current.session.readings);
        const exams = restoreExams(imported.extras?.session.exams, current.session.exams);
        const ownProblems = restoreOwn(imported.extras?.session.ownProblems, current.session.ownProblems);
        const nextSession = { ...restoredSession, learningProgress, notebook, dailyLog, ...(grammar ? { grammar } : {}), ...(sql ? { sql } : {}), ...(theory ? { theory } : {}), ...(exams ? { exams } : {}), ...(ownProblems ? { ownProblems } : {}), ...(review ? { review } : {}), ...(readings ? { readings } : {}), ...(fixes ? { fixes } : {}), ...(hands ? { hands } : {}), ...(week ? { week } : {}) };
        const nextSettings = imported.extras?.settings ?? current.settings;
        const nextLayout = imported.extras
          ? fitLayout(imported.extras.layout, window.innerWidth, window.innerHeight) : current.layout;
        const { textbooks, databases } = imported.extras ?? {};
        return replaceWith(current, { projects: imported.projects, files: imported.files, session: nextSession, settings: nextSettings, layout: nextLayout, textbooks, databases }, '복원', `전체 백업 복원 완료! (폴더 ${imported.projects.length}개, 파일 ${fileCount}개)`);
      };
      /** 이 기기의 작업에 백업을 더한 결과. 저장하지 않는다. */
      const mine = async () => { const [textbooks, databases] = await Promise.all([loadBooks(), loadBases()]); return { textbooks, databases }; };
      const theirs = { projects: imported.projects, files: imported.files, session: imported.extras?.session, textbooks: imported.extras?.textbooks ?? [], databases: imported.extras?.databases ?? [] };
      const planMerge = async () => {
        const [{ mergeWorkspace }, apart] = await Promise.all([import('./merge/plan'), mine()]), now = Date.now();
        return (choices?: Readonly<Record<string, Choice>>) => { const { projects, files, session } = currentSnapshot.current; return mergeWorkspace({ projects, files, session, ...apart }, theirs, choices, now); };
      };
      const merge = async (choices: Readonly<Record<string, Choice>>) => {
        if (restoreLock.current || epoch !== workspaceEpoch.current) return;
        let plan: Awaited<ReturnType<typeof planMerge>>;
        try { plan = await planMerge(); } catch { showToast('합치기 실패 · 이 기기의 교재와 SQL 자료를 읽지 못해 그대로 두었습니다. 다시 시도하세요.'); return; }
        if (restoreLock.current || epoch !== workspaceEpoch.current) return;
        const current = currentSnapshot.current, merged = plan(choices);
        const ok = await replaceWith(current, { projects: merged.projects, files: merged.files, session: { ...current.session, ...merged.session, testCases: merged.session.testCases ?? [] }, settings: current.settings, layout: current.layout, textbooks: merged.textbooks, databases: merged.databases },
          '합치기', '백업을 합쳤습니다. 합치기 전으로 돌아가려면 설정에서 ‘복원 전 사본 열기’를 누르세요.');
        if (!ok) return;
        // 고르지 않은 내용도 변경 이력에서 찾을 수 있게 한다. 남기지 못해도 합친 결과는 그대로다.
        for (const id of new Set([...merged.dropped.keys(), ...merged.touched])) {
          const lost = new Map(merged.dropped.get(id)?.map(file => [file.id, file.content]));
          if (lost.size) await captureVersion(id, 'restore', '합칠 때 고르지 않은 백업 내용', current.files.map(file => lost.has(file.id) ? { ...file, content: lost.get(file.id)! } : file));
          await captureVersion(id, 'restore', '백업을 합치기 전', current.files);
        }
        return true;
      };
      return { imported, restore, previous: !file, planMerge, merge };
    }

    const { project, files: importedFiles } = imported;
    const restore = async () => {
      if (restoreLock.current || epoch !== workspaceEpoch.current) return;
      setProjects((prev) => [...prev, project]);
      setFiles((prev) => [...prev, ...importedFiles]);
      setActiveProjectId(project.id);
      const first = importedFiles.find((f) => f.type === 'file') || null;
      setActiveFileId(first?.id || null);
      setOpenFileIds(first ? [first.id] : []);
      const saved = await monitor.track([projectKey(project.id), ...importedFiles.map(f => fileKey(f.id))],
        saveProjectFiles(project, importedFiles));
      if (restoreLock.current || epoch !== workspaceEpoch.current) return;
      showToast(saved ? `"${project.name}" (${importedFiles.length}개 항목) 복원 완료!`
        : '주의 · 폴더를 열었지만 IndexedDB에 저장하지 못했습니다.');
      return true;
    };
    return { imported, restore, previous: false };
  }, [hydrated, showToast, replaceWith, captureVersion]);

  const saveLearningFile = useCallback(
    async (code: string, lang: Language, filename: string) => {
      const userProj = projects.find((p) => !p.isExample) || projects[0];
      if (!userProj) return;
      const now = Date.now();
      const existing = files.find(
        (f) => f.projectId === userProj.id && f.parentId === null && f.name === filename
      );

      let targetFile: FileNode;
      if (existing) {
        remember(existing, code);
        discardPending(existing.id);
        targetFile = { ...existing, content: code, updatedAt: now };
        setFiles((prev) => prev.map((f) => (f.id === existing.id ? targetFile : f)));
      } else {
        targetFile = {
          id: `file_${now}_${Math.random().toString(36).slice(2, 7)}`,
          projectId: userProj.id,
          parentId: null,
          name: filename,
          type: 'file',
          content: code,
          isExample: false,
          createdAt: now,
          updatedAt: now,
        };
        setFiles((prev) => [...prev, targetFile]);
      }

      const epoch = workspaceEpoch.current;
      await monitor.track([fileKey(targetFile.id)], saveFileNode(targetFile));
      if (restoreLock.current || epoch !== workspaceEpoch.current) return;
      setActiveProjectId(userProj.id);
      setActiveFileId(targetFile.id);
      setOpenFileIds((prev) => (prev.includes(targetFile.id) ? prev : [...prev, targetFile.id]));
      setLanguage(lang);
      return true;
    },
    [projects, files, discardPending, monitor, remember]
  );

  // 풀이 파일은 덮어쓰지 않는다. 이미 있으면 그대로 열고 없을 때만 시작 코드로 만든다.
  const openSolution = useCallback(async (name: string, lang: Language, code: string): Promise<'opened' | 'created' | undefined> => {
    if (restoreLock.current || !hydrated) return;
    const existing = findNamed(filesRef.current, activeProjectId, name);
    if (existing) return selectFile(existing.id) ? 'opened' : undefined;
    const project = projects.find(p => !p.isExample) || projects[0];
    if (!project) return;
    if (nameTaken(filesRef.current, project.id, null, name)) {
      showToast(`주의 · ${name}과 이름이 같은 폴더가 있습니다. 폴더 이름을 바꾼 뒤 다시 시도하세요.`);
      return;
    }
    const now = Date.now();
    const node: FileNode = {
      id: `file_${now}_${Math.random().toString(36).slice(2, 9)}`, projectId: project.id, parentId: null,
      name, type: 'file', content: code, createdAt: now, updatedAt: now,
    };
    // 다시 그리기 전에 같은 문제를 또 열어도 방금 만든 파일을 찾는다.
    filesRef.current = [...filesRef.current, node];
    setFiles(prev => [...prev, node]);
    setActiveProjectId(project.id);
    setActiveFileId(node.id);
    setOpenFileIds(prev => [...prev, node.id]);
    setRecentFileIds(prev => [node.id, ...prev].slice(0, 10));
    setLanguage(lang);
    const epoch = workspaceEpoch.current;
    await monitor.track([fileKey(node.id)], saveFileNode(node));
    return restoreLock.current || epoch !== workspaceEpoch.current ? undefined : 'created';
  }, [activeProjectId, projects, hydrated, monitor, selectFile, showToast]);

  /** 여러 파일을 맨 위의 폴더 하나에 넣고 open을 연다. replace가 아니면 이미 있는 폴더는 그대로 연다. */
  const openFolder = useCallback(async (name: string, sources: readonly SourceFile[], open: string, replace: boolean): Promise<'opened' | 'created' | undefined> => {
    if (restoreLock.current || !hydrated) return;
    const old = findFolder(filesRef.current, activeProjectId, name);
    const project = projects.find(p => old ? p.id === old.projectId : !p.isExample) || projects[0];
    if (!project) return;
    const inside = (file: string) => old && filesRef.current.find(f => f.parentId === old.id && f.name === file);
    if (old && !replace) {
      const target = inside(open) ?? filesRef.current.find(f => f.parentId === old.id && f.type === 'file');
      if (!target) showToast(`주의 · ${name} 폴더가 비어 있습니다. 폴더를 지우고 다시 여세요.`);
      return target && selectFile(target.id) ? 'opened' : undefined;
    }
    if (!old && nameTaken(filesRef.current, project.id, null, name)) {
      showToast(`주의 · ${name}과 이름이 같은 파일이 있습니다. 파일 이름을 바꾼 뒤 다시 시도하세요.`);
      return;
    }
    const now = Date.now(), id = () => `file_${now}_${Math.random().toString(36).slice(2, 9)}`;
    const base = { projectId: project.id, content: '', createdAt: now, updatedAt: now };
    const folder: FileNode = old ?? { ...base, id: id(), parentId: null, name, type: 'folder' };
    const nodes = sources.map((source): FileNode => {
      const before = inside(source.name);
      if (before?.type !== 'file') return { ...base, id: id(), parentId: folder.id, name: source.name, type: 'file', content: source.code };
      remember(before, source.code); discardPending(before.id);
      return { ...before, content: source.code, updatedAt: now };
    });
    const changed = old ? nodes : [folder, ...nodes], ids = new Set(changed.map(node => node.id));
    const merge = (list: FileNode[]) => [...list.map(node => changed.find(next => next.id === node.id) ?? node), ...changed.filter(next => !list.some(node => node.id === next.id))];
    filesRef.current = merge(filesRef.current);
    setFiles(merge);
    const target = nodes.find(node => node.name === open) ?? nodes[0];
    setActiveProjectId(project.id);
    setActiveFileId(target.id);
    setOpenFileIds(prev => prev.includes(target.id) ? prev : [...prev, target.id]);
    setRecentFileIds(prev => [target.id, ...prev.filter(each => each !== target.id)].slice(0, 10));
    setLanguage('c');
    const epoch = workspaceEpoch.current;
    await monitor.track([...ids].map(each => fileKey(each)), saveFileNodes(changed));
    return restoreLock.current || epoch !== workspaceEpoch.current ? undefined : old ? 'opened' : 'created';
  }, [activeProjectId, projects, hydrated, monitor, selectFile, showToast, remember, discardPending]);

  /** 이전 버전의 파일을 원래 자리에 되돌린다. 지운 파일이면 폴더까지 다시 만든다. */
  const restoreFile = useCallback(async (projectId: string, { id, path, content }: FileState): Promise<'changed' | 'created' | undefined> => {
    if (restoreLock.current || !hydrated || !projectsRef.current.some(project => project.id === projectId)) return;
    const list = filesRef.current.filter(file => file.projectId === projectId), parts = path.split('/'), name = parts.pop()!, now = Date.now();
    const newId = () => `file_${now}_${Math.random().toString(36).slice(2, 9)}`, base = { projectId, content: '', createdAt: now, updatedAt: now };
    let target = list.find(file => file.id === id && file.type === 'file');
    const created: FileNode[] = [];
    let parentId: string | null = null;
    if (!target) for (const folder of parts) {
      const found: FileNode | undefined = [...list, ...created].find(file => file.parentId === parentId && file.name === folder);
      if (found && found.type !== 'folder') return;
      const node: FileNode = found ?? { ...base, id: newId(), parentId, name: folder, type: 'folder' };
      if (!found) created.push(node);
      parentId = node.id;
    }
    const there = target ?? list.find(file => file.parentId === parentId && file.name === name);
    if (there && there.type !== 'file') return;
    target = there;
    if (target) { remember(target, content); discardPending(target.id); }
    const node: FileNode = target ? { ...target, content, updatedAt: now } : { ...base, id: newId(), parentId, name, type: 'file', content };
    const changed = [...created, node];
    const merge = (all: FileNode[]) => [...all.map(file => file.id === node.id ? node : file), ...changed.filter(file => !all.some(other => other.id === file.id))];
    filesRef.current = merge(filesRef.current);
    setFiles(merge);
    setActiveProjectId(projectId);
    setActiveFileId(node.id);
    setOpenFileIds(prev => prev.includes(node.id) ? prev : [...prev, node.id]);
    setRecentFileIds(prev => [node.id, ...prev.filter(each => each !== node.id)].slice(0, 10));
    followLanguage(name);
    await monitor.track(changed.map(file => fileKey(file.id)), saveFileNodes(changed));
    return target ? 'changed' : 'created';
  }, [hydrated, monitor, remember, discardPending]);

  /** 이전 버전을 통째로 새 프로젝트로 연다. 지금 프로젝트는 바뀌지 않는다. */
  const openVersion = useCallback(async (name: string, state: readonly FileState[]) => {
    if (restoreLock.current || !hydrated) return false;
    const now = Date.now(), tag = () => Math.random().toString(36).slice(2, 9);
    const project: Project = { id: `proj_${now}_${tag()}`, name, isExample: false, createdAt: now, updatedAt: now };
    const folders = new Map<string, string>(), nodes: FileNode[] = [], base = { projectId: project.id, createdAt: now, updatedAt: now };
    for (const { path, content } of state) {
      const parts = path.split('/'), file = parts.pop()!;
      let parentId: string | null = null, at = '';
      for (const part of parts) {
        at += part + '/';
        if (!folders.has(at)) { const id = `file_${now}_${tag()}`; folders.set(at, id); nodes.push({ ...base, id, parentId, name: part, type: 'folder', content: '' }); }
        parentId = folders.get(at)!;
      }
      nodes.push({ ...base, id: `file_${now}_${tag()}`, parentId, name: file, type: 'file', content });
    }
    const first = nodes.find(node => node.type === 'file' && /^main\./.test(node.name)) ?? nodes.find(node => node.type === 'file');
    setProjects(prev => [...prev, project]);
    setFiles(prev => [...prev, ...nodes]);
    setActiveProjectId(project.id);
    setActiveFileId(first?.id ?? null);
    setOpenFileIds(first ? [first.id] : []);
    await monitor.track([projectKey(project.id), ...nodes.map(node => fileKey(node.id))], saveProjectFiles(project, nodes));
    return !restoreLock.current;
  }, [hydrated, monitor]);

  const settingsChanged = useRef(false);
  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    settingsChanged.current = true;
    setSettings(prev => ({ ...prev, ...patch }));
  }, []);
  useEffect(() => {
    if (!settingsChanged.current || !hydrated || restoreLock.current) return;
    settingsChanged.current = false;
    void monitor.track(['settings'], saveSettings(settings));
  }, [settings, hydrated, monitor]);

  return {
    dailyLog, setDailyLog: updateDaily, notebook, setNotebook: updateNotebook, grammar, setGrammar: updateGrammar, sql, setSql: updateSql, theory, setTheory: updateTheory, exams, setExams: updateExams, review, setReview: updateReview, readings, setReadings: updateReadings, fixes, setFixes: updateFixes, hands, setHands: updateHands, week, setWeek: updateWeek, ownProblems, setOwnProblems: updateOwn, learningProgress, setLearningProgress: updateProgress, selectedTopicId, setSelectedTopicId,
    recoverCopy, captureVersion, restoreFile, openVersion, saveStatus, hydrated, restoring, restoreLock, editorKey: workspaceEpoch.current, projects, files, activeProjectId, setActiveProjectId,
    activeFile, activeFileId, openFiles, recentFileIds, language, setLanguage, settings,
    stdin, setStdin, testCases, setTestCases, selectFile, changeContent, createProject, beginPractice, endPractice,
    exportBackup, prepareImport, saveLearningFile, openSolution, openFolder, handleSave, handleUpdateSettings, handleCloseTab,
    handleSelectLanguage, handleCreateNode, handleRenameNode, handleMoveNode, handleDeleteNode,
    handleRenameProject, handleDeleteProject, handleImportFiles,
    layout: {
      sidebarOpen, setSidebarOpen, sidebarWidth, setSidebarWidth, rightPanelOpen, setRightPanelOpen,
      rightPanelWidth, setRightPanelWidth, portraitVizHeight, setPortraitVizHeight,
      bottomCollapsed, setBottomCollapsed, bottomHeight, setBottomHeight, resizingAxis, setResizingAxis,
    },
  };
}
