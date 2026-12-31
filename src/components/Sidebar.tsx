import { extensionOf, fileExtensionText, isNewName, isSupportedName, newExtensions, shownLanguage } from '../engines/languages';
import { moveTargets, nameError, nameTaken } from '../storage/projectPaths';
import {
  Archive,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  History,
  PenLine,
  Download,
  Edit3,
  FileCode2,
  FilePlus,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  FolderTree,
  MoveRight,
  Settings2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FileNode, Language, Project, SidebarTab } from '../types/ide';
import type { DialogRequest } from './DialogModal';
import { SidebarLearning, type SidebarStudy } from './SidebarLearning';

interface SidebarProps {
  tab: SidebarTab;
  language: Language;
  projects: Project[];
  activeProjectId: string;
  files: FileNode[];
  activeFileId: string | null;
  recentFileIds: string[];
  study: SidebarStudy;
  onChangeTab: (tab: SidebarTab) => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string) => void;
  onRenameProject: (projectId: string, newName: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectFile: (fileId: string) => void;
  onCreateNode: (type: 'file' | 'folder', name: string, parentId: string | null) => void;
  onRenameNode: (nodeId: string, newName: string) => void;
  onMoveNode: (nodeId: string, targetParentId: string | null) => void;
  onDeleteNode: (nodeId: string) => void;
  onImportFiles: (fileList: FileList, parentId: string | null) => void;
  onExportFile: (file: FileNode) => void;
  onExportProjectZip: (projectId: string) => void;
  onImportProjectZip: (file: File) => void;
  onOpenDialog: (dialog: DialogRequest) => void;
  onOpenHistory: () => void;
  onWriteCode: () => void;
}

const wide = 'flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]';
const small = 'flex min-h-11 min-w-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]';

export function Sidebar({
  tab,
  language,
  projects,
  activeProjectId,
  files,
  activeFileId,
  recentFileIds,
  study,
  onChangeTab,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onSelectFile,
  onCreateNode,
  onRenameNode,
  onMoveNode,
  onDeleteNode,
  onImportFiles,
  onExportFile,
  onExportProjectZip,
  onImportProjectZip,
  onOpenDialog,
  onOpenHistory,
  onWriteCode,
}: SidebarProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['folder-ex-py', 'folder-ex-c']));
  const [selection, setSelectedFolderId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  const projectFiles = useMemo(
    () => files.filter((f) => f.projectId === activeProjectId),
    [files, activeProjectId]
  );

  // 삭제한 폴더나 다른 프로젝트의 것을 새 파일의 부모로 전달하지 않는다.
  const selectedFolderId = selection && projectFiles.some(f => f.id === selection && f.type === 'folder')
    ? selection : null;
  const activeProject = projects.find((p) => p.id === activeProjectId), selectedFolder = projectFiles.find(file => file.id === selectedFolderId);
  // 폴더는 하나만 펼친다. 다른 폴더를 누르면 앞의 것은 접히고, 열어 둔 파일은 바뀌지 않는다.
  const [folded, setFolded] = useState(false), [managing, setManaging] = useState(false);
  useEffect(() => { setFolded(false); setManaging(false); }, [activeProjectId]);
  const openProject = (id: string, open: boolean) => { if (id === activeProjectId) setFolded(open); else onSelectProject(id); };

  const recentFiles = useMemo(() => {
    const byId = new Map(files.map((f) => [f.id, f]));
    return recentFileIds
      .map((id) => byId.get(id))
      .filter((f): f is FileNode => Boolean(f && f.type === 'file'))
      .slice(0, 5);
  }, [files, recentFileIds]);

  const toggleFolder = (id: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePromptCreate = (type: 'file' | 'folder') => {
    const ext = extensionOf(shownLanguage(language)).slice(1);
    const filename = (raw: string) => type === 'file' && !raw.includes('.') ? `${raw}.${ext}` : raw;
    onOpenDialog({
      kind: 'prompt',
      title: type === 'file' ? '새 파일 만들기' : '새 폴더 만들기',
      message:
        type === 'file'
          ? `파일 이름을 입력하세요. 확장자를 생략하면 .${ext}가 자동으로 붙습니다. (${fileExtensionText})`
          : '새 폴더 이름을 입력하세요.',
      placeholder: type === 'file' ? `예: solution.${ext}` : '예: week1',
      initialValue: '',
      confirmLabel: '만들기',
      validate: (raw) => {
        const error = nameError(raw);
        if (error) return error;
        if (type === 'file' && raw.includes('.') && !isNewName(raw)) {
          return `지원되는 확장자는 ${fileExtensionText} 입니다.`;
        }
        return nameTaken(projectFiles, activeProjectId, selectedFolderId, filename(raw))
          ? '같은 위치에 같은 이름이 있습니다.' : null;
      },
      onConfirm: (raw) => {
        onCreateNode(type, filename(raw), selectedFolderId);
        if (selectedFolderId) {
          setExpandedFolders((prev) => new Set(prev).add(selectedFolderId));
        }
      },
    });
  };

  const handlePromptRename = (node: FileNode) => {
    onOpenDialog({
      kind: 'prompt',
      title: '이름 변경',
      message: `"${node.name}"의 새 이름을 입력하세요.`,
      initialValue: node.name,
      confirmLabel: '변경',
      validate: (raw) => {
        const error = nameError(raw);
        if (error) return error;
        if (node.type === 'file' && !isNewName(raw) && !(/\.js$/i.test(node.name) && isSupportedName(raw))) {
          return `지원되는 확장자는 ${fileExtensionText} 입니다.`;
        }
        return nameTaken(projectFiles, activeProjectId, node.parentId, raw, node.id)
          ? '같은 위치에 같은 이름이 있습니다.' : null;
      },
      onConfirm: (next) => {
        if (next !== node.name) onRenameNode(node.id, next);
      },
    });
  };

  const handlePromptMove = (node: FileNode) => {
    const options: Array<{ id: string | null; label: string }> = [
      { id: null, label: `${activeProject?.name ?? '폴더'} (맨 바깥)` },
      ...moveTargets(node, projectFiles)
        .map((f) => ({ id: f.id, label: f.name })),
    ];
    onOpenDialog({
      kind: 'select',
      title: '위치 이동',
      message: `"${node.name}"을(를) 이동할 폴더를 선택하세요.`,
      options,
      onSelect: (targetId) => {
        onMoveNode(node.id, targetId);
        if (targetId) setExpandedFolders((prev) => new Set(prev).add(targetId));
      },
    });
  };

  const renderTree = (parentId: string | null, depth = 0) => {
    const children = projectFiles
      .filter((f) => f.parentId === parentId)
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

    return children.map((node) => {
      const isFolder = node.type === 'folder';
      const isExpanded = expandedFolders.has(node.id);
      const isActive = node.id === activeFileId;
      const isSelectedFolder = isFolder && selectedFolderId === node.id;

      return (
        <div key={node.id}>
          <div data-help="file-row"
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            onClick={() => {
              if (isFolder) {
                toggleFolder(node.id);
                setSelectedFolderId((prev) => (prev === node.id ? null : node.id));
              } else {
                onSelectFile(node.id);
              }
            }}
            className={`group flex items-center justify-between pr-1.5 py-1.5 text-xs rounded-md cursor-pointer transition-colors ${
              isActive
                ? 'bg-sky-500/20 text-sky-300 font-semibold'
                : isSelectedFolder
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {isFolder ? (
                <>
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {isExpanded ? (
                    <FolderOpen className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  ) : (
                    <Folder className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  )}
                </>
              ) : node.name.endsWith('.py') ? (
                <FileCode2 className="w-3.5 h-3.5 shrink-0 text-sky-400 ml-3" />
              ) : node.name.endsWith('.c') || node.name.endsWith('.h') ? (
                <FileCode2 className="w-3.5 h-3.5 shrink-0 text-emerald-400 ml-3" />
              ) : node.name.endsWith('.js') ? (
                <FileCode2 className="w-3.5 h-3.5 shrink-0 text-amber-500 ml-3" />
              ) : (
                <FileText className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)] ml-3" />
              )}
              <span className="truncate">{node.name}</span>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {!isFolder && (
                <button
                  type="button"
                  title="파일 내보내기"
                  onClick={(e) => {
                    e.stopPropagation();
                    onExportFile(node);
                  }}
                  className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Download className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                title="폴더 이동"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePromptMove(node);
                }}
                className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <MoveRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="이름 변경"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePromptRename(node);
                }}
                className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Edit3 className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="삭제"
                aria-label={`${node.name} 삭제`}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDialog({
                    kind: 'confirm',
                    title: '파일/폴더 삭제',
                    message: `"${node.name}"을(를) 삭제하시겠습니까?`,
                    confirmLabel: '삭제',
                    danger: true,
                    onConfirm: () => onDeleteNode(node.id),
                  });
                }}
                className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          {isFolder && isExpanded && renderTree(node.id, depth + 1)}
        </div>
      );
    });
  };

  return (
    <aside className="ide-chrome flex flex-col h-full min-h-0 bg-[var(--bg-panel)] border-r border-[var(--border-subtle)] select-none">
      {/* 숨겨진 파일/ZIP 입력 */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={newExtensions.join(',')}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportFiles(e.target.files, selectedFolderId);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={zipInputRef}
        type="file"
        accept=".zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onImportProjectZip(f);
            e.target.value = '';
          }
        }}
      />

      {/* 배울 것과 내가 쓴 것 */}
      <div data-help="side-tabs" className="grid grid-cols-2 border-b border-[var(--border-subtle)] bg-[var(--bg-root)] p-1 gap-1 shrink-0">
        {([['learning', '배우기', BookOpen], ['explorer', '내 파일', FolderTree]] as const).map(([id, name, Icon]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => onChangeTab(id)}
          className={`flex min-h-11 items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold transition-colors ${tab === id ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
          <Icon className="w-4 h-4" aria-hidden /><span>{name}</span></button>)}
      </div>

      {/* 1. 내 파일. 폴더(저장 형식의 이름은 project)를 모두 늘어놓고 하나만 펼친다. */}
      {tab === 'explorer' && (
        <div className="flex flex-col flex-1 min-h-0">
          <div className="scroll-pane flex-1 p-1.5 space-y-1">
            {projects.map(project => {
              const open = project.id === activeProjectId && !folded, count = files.filter(file => file.projectId === project.id && file.type === 'file').length;
              return <section key={project.id} aria-label={`${project.name} 폴더`} className={`rounded-lg border ${open ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]' : 'border-transparent'}`}>
                <button data-help="project-card" type="button" aria-expanded={open} onClick={() => openProject(project.id, open)} className="flex min-h-11 w-full items-center gap-1.5 rounded-lg px-1.5 text-left text-[13px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]">
                  {open ? <ChevronDown className="w-4 h-4 shrink-0" aria-hidden /> : <ChevronRight className="w-4 h-4 shrink-0" aria-hidden />}
                  {open ? <FolderOpen className="w-4 h-4 shrink-0 text-amber-400" aria-hidden /> : <Folder className="w-4 h-4 shrink-0 text-amber-400" aria-hidden />}
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                  {project.isExample && <span className="shrink-0 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-400">예제</span>}
                  <span className="shrink-0 text-[11px] font-normal text-[var(--text-secondary)]">{count}개</span></button>
                {open && <div className="space-y-0.5 px-1 pb-1">
                  {renderTree(null, 0)}
                  {!projectFiles.length && <p className="px-2 py-3 text-xs text-[var(--text-secondary)]">아직 파일이 없습니다. 새 파일을 만들거나 기기에서 가져오세요.</p>}
                  {selectedFolder && <p className="px-2 pt-1 text-[11px] text-[var(--text-secondary)]">새 파일은 ‘{selectedFolder.name}’ 안에 만듭니다.</p>}
                  <div data-help="file-new" className="grid grid-cols-2 gap-1 pt-1">
                    <button type="button" className={small} onClick={() => handlePromptCreate('file')}><FilePlus className="w-4 h-4 shrink-0 text-sky-400" aria-hidden />새 파일</button>
                    <button type="button" className={small} onClick={() => fileInputRef.current?.click()}><Upload className="w-4 h-4 shrink-0 text-emerald-400" aria-hidden />가져오기</button></div>
                  <button data-help="project-manage" type="button" aria-expanded={managing} className={`${small} w-full`} onClick={() => setManaging(!managing)}><Settings2 className="w-4 h-4 shrink-0" aria-hidden />폴더 관리{managing ? <ChevronDown className="ml-auto w-4 h-4 shrink-0" aria-hidden /> : <ChevronRight className="ml-auto w-4 h-4 shrink-0" aria-hidden />}</button>
                  {managing && <div className="grid grid-cols-2 gap-1">
                    <button data-help="project-change" type="button" className={small} onClick={() => onOpenDialog({ kind: 'prompt', title: '폴더 이름 바꾸기', initialValue: project.name, confirmLabel: '바꾸기', onConfirm: next => { if (next !== project.name) onRenameProject(project.id, next); } })}><Edit3 className="w-4 h-4 shrink-0" aria-hidden />이름 바꾸기</button>
                    <button data-help="project-change" type="button" className={small} onClick={() => onExportProjectZip(project.id)}><Download className="w-4 h-4 shrink-0" aria-hidden />ZIP 받기</button>
                    <button data-help="file-add" type="button" className={small} onClick={() => handlePromptCreate('folder')}><FolderPlus className="w-4 h-4 shrink-0" aria-hidden />안에 폴더</button>
                    <button data-help="project-change" type="button" disabled={projects.length < 2} className={`${small} text-rose-400 disabled:opacity-40`} onClick={() => onOpenDialog({ kind: 'confirm', title: '폴더 지우기', message: `"${project.name}" 폴더와 그 안의 모든 파일을 지우시겠습니까?`, confirmLabel: '지우기', danger: true, onConfirm: () => onDeleteProject(project.id) })}><Trash2 className="w-4 h-4 shrink-0" aria-hidden />지우기</button>
                    <p className="col-span-2 px-1 py-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">C 파일 여러 개를 함께 실행하려면 같은 폴더에 두세요.</p></div>}
                </div>}</section>;
            })}
            <div data-help="project-new" className="grid grid-cols-2 gap-1 pt-1">
              <button type="button" className={wide} onClick={() => onOpenDialog({ kind: 'prompt', title: '새 폴더 만들기', message: '과목이나 과제별로 나누어 담습니다. 함께 실행할 C 파일은 같은 폴더에 두세요.', placeholder: '예: 알고리즘 연습', initialValue: '', confirmLabel: '만들기', onConfirm: name => { setFolded(false); onCreateProject(name); } })}><FolderPlus className="w-4 h-4 shrink-0 text-amber-400" aria-hidden />새 폴더</button>
              <button type="button" className={wide} onClick={() => zipInputRef.current?.click()}><Archive className="w-4 h-4 shrink-0" aria-hidden />ZIP 열기</button></div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-2 border-t border-[var(--border-subtle)] bg-[var(--bg-root)]/60 shrink-0">
            <button data-help="file-keep" type="button" onClick={onOpenHistory} className={wide}><History className="w-4 h-4 shrink-0 text-violet-400" aria-hidden />변경 이력</button>
            <button data-help="file-write" type="button" onClick={onWriteCode} className={wide}><PenLine className="w-4 h-4 shrink-0 text-rose-400" aria-hidden />코드에 필기</button>
          </div>

          {/* 최근 작업 파일 */}
          {recentFiles.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] p-2 shrink-0 bg-[var(--bg-root)]/40">
              <div data-help="file-recent" className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                <Clock className="w-3 h-3" />
                <span>최근 작업 파일</span>
              </div>
              <div className="space-y-0.5">
                {recentFiles.map((rf) => (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => onSelectFile(rf.id)}
                    className={`w-full flex min-h-8 items-center gap-1.5 px-2 py-1 rounded text-xs text-left truncate transition-colors ${
                      rf.id === activeFileId
                        ? 'bg-[var(--bg-elevated)] text-[var(--accent)] font-medium'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <FileCode2 className="w-3 h-3 shrink-0 opacity-70" />
                    <span className="truncate">{rf.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. 배우기 */}
      {tab === 'learning' && <SidebarLearning study={study} />}
    </aside>
  );
}
