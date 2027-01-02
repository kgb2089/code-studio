import { useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveRestore, FileCode2, X } from 'lucide-react';
import type { importBackupZip } from '../storage/backup';
import type { FileNode } from '../types/ide';
import { HelpButton } from './HelpButton';

type Imported = Awaited<ReturnType<typeof importBackupZip>>;

function fileList(files: FileNode[]) {
  const nodes = new Map(files.map(node => [node.id, node]));
  const groups = new Map<string, { file: FileNode; path: string }[]>();
  for (const file of files) {
    if (file.type === 'folder') continue;
    const parts = [file.name];
    let parent = file.parentId;
    while (parent !== null) {
      const folder = nodes.get(parent);
      if (!folder) break;
      parts.push(folder.name);
      parent = folder.parentId;
    }
    const group = groups.get(file.projectId) ?? [];
    group.push({ file, path: parts.reverse().join('/') });
    groups.set(file.projectId, group);
  }
  return groups;
}

export function RestoreDialog({ imported, previous, onClose, onConfirm, onMerge }: {
  imported: Imported; previous: boolean; onClose(): void; onConfirm(): void; onMerge?(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState<string | null>(null);
  const [query, search] = useState('');
  const groups = useMemo(() => fileList(imported.files), [imported]);
  const all = imported.kind === 'all';
  const projects = all ? imported.projects : [imported.project];
  const count = imported.files.filter(f => f.type === 'file').length;
  const extras = all ? imported.extras : undefined;
  const filter = query.trim().toLowerCase();
  const visible = projects.map(project => {
    const group = groups.get(project.id) ?? [];
    const matches = project.name.toLowerCase().includes(filter);
    return { project, files: matches ? group : group.filter(item => item.path.toLowerCase().includes(filter)), matches };
  }).filter(row => row.matches || row.files.length);

  useEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el.close?.();
  }, []);

  return (
    <dialog data-guide-zone="restore" ref={dialog} aria-labelledby="restore-title" onCancel={onClose}
      className="m-auto w-[min(94vw,32rem)] safe-sheet overflow-auto rounded-2xl bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xl backdrop:bg-black/65">
      <header className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border-subtle)]">
        <ArchiveRestore size={18} className="text-[var(--accent)]" />
        <h2 id="restore-title" className="font-semibold flex-1">{previous ? '복원 전 사본' : all ? '전체 백업 복원' : '폴더 가져오기'}</h2>
        <HelpButton window="restore" />
        <button onClick={onClose} className="p-2" aria-label="미리보기 닫기"><X size={18} /></button>
      </header>
      <div className="p-4 space-y-3 text-xs leading-relaxed">
        <div data-guide="rest-count" className="flex flex-wrap gap-x-3 items-center justify-between">
          <strong className="text-sm">폴더 {projects.length}개 · 파일 {count}개</strong>
          {all && <span className="text-[var(--text-secondary)]">{extras ? 'v2' : 'v1'}
            {imported.exportedAt && ' · ' + new Date(imported.exportedAt).toLocaleString('ko-KR')}</span>}
        </div>
        {all && onMerge && <p className="rounded-lg bg-blue-500/10 text-[var(--text-primary)] p-3 break-keep">
          <strong>다른 기기에서 쓴 것을 더하려면 ‘이 기기에 합치기’를 누르세요.</strong> 이 기기의 파일과 기록을 지우지 않습니다. 아래는 복원할 때 바뀌는 것입니다.
        </p>}
        <p className="text-[var(--text-secondary)] break-keep">
          {extras ? `설정, 표준 입력, 테스트 케이스 ${extras.session.testCases.length}개, 열린 탭과 화면 배치도 복원합니다.`
            : all ? '현재 설정, 표준 입력, 테스트 케이스와 화면 배치는 유지합니다.'
              : '기존 폴더를 유지하고 새 폴더를 추가합니다.'}
        </p>
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.session.learningProgress
            ? '학습 진도도 교체합니다. 백업에 기록된 주제 ' + Object.keys(extras.session.learningProgress.topics).length + '개'
            : '학습 기록이 없는 이전 백업입니다. 현재 학습 진도는 유지합니다.'}
        </p>}
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.session.notebook
            ? '오답 노트를 백업의 ' + extras.session.notebook.entries.length + '문제로 교체합니다.'
            : '오답 노트가 없는 백업이므로 현재 노트를 유지합니다.'}
        </p>}
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.session.dailyLog
            ? '학습 목표와 일별 기록을 백업으로 교체합니다. 활동 기록 ' + Object.keys(extras.session.dailyLog.days).length + '일'
            : '현재 학습 목표와 일별 기록을 유지합니다.'}
        </p>}
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.session.grammar
            ? '문법 학습 기록을 백업의 ' + Object.keys(extras.session.grammar.answers).length + '문제로 교체합니다.'
            : '문법 학습 기록이 없는 백업이므로 현재 기록을 유지합니다.'}
        </p>}
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.session.exams
            ? '모의시험 결과를 백업의 ' + extras.session.exams.results.length + '번으로 교체합니다. 지금 치르는 시험은 그대로 둡니다.'
            : '모의시험 기록이 없는 백업이므로 현재 기록을 유지합니다.'}
        </p>}
        {all && extras?.session.readings && <p className="text-[var(--text-secondary)]">
          {'코드 읽기 시험 결과를 백업의 ' + extras.session.readings.results.length + '번으로 교체합니다. 지금 치르는 시험은 그대로 둡니다.'}
        </p>}
        {all && extras?.session.fixes && <p className="text-[var(--text-secondary)]">
          {'틀린 풀이 고치기 기록을 백업의 ' + Object.keys(extras.session.fixes.items).length + '문제로 교체합니다.'}
        </p>}
        {all && extras?.session.hands && <p className="text-[var(--text-secondary)]">
          {'손으로 추적하기 기록을 백업의 ' + Object.keys(extras.session.hands.items).length + '문제로 교체합니다.'}
        </p>}
        {all && extras?.session.week && <p className="text-[var(--text-secondary)]">
          {'주간 학습 기록을 백업의 ' + Object.keys(extras.session.week.days).length + '일로 교체합니다.'}
        </p>}
        {all && extras?.session.review && <p className="text-[var(--text-secondary)]">
          {'오늘의 복습 기록을 백업의 ' + Object.keys(extras.session.review.cards).length + '문제로 교체합니다.'}
        </p>}
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.session.ownProblems
            ? '내 문제를 백업의 ' + extras.session.ownProblems.problems.length + '문제로 교체합니다. 지금 쓰던 문제는 그대로 둡니다.'
            : '내 문제가 없는 백업이므로 현재 문제를 유지합니다.'}
        </p>}
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.textbooks
            ? '교재를 백업의 ' + extras.textbooks.length + '권으로 교체합니다.'
            : '교재가 없는 백업이므로 현재 교재를 유지합니다.'}
        </p>}
        {all && <p className="text-[var(--text-secondary)]">
          {extras?.databases || extras?.session.sql
            ? 'SQL 실습은 백업의 ' + [extras.session.sql && '문제 기록 ' + Object.keys(extras.session.sql.answers).length + '문제', extras.databases && '데이터베이스 ' + extras.databases.length + '개'].filter(Boolean).join('와 ') + '로 교체합니다.'
            : 'SQL 실습 기록이 없는 백업이므로 현재 기록과 데이터베이스를 유지합니다.'}
        </p>}
        {all && extras?.session.theory && <p className="text-[var(--text-secondary)]">
          {'CS 이론 기록을 백업의 ' + Object.keys(extras.session.theory.answers).length + '문제로 교체합니다.'}
        </p>}
        <input data-guide="rest-search" value={query} onChange={event => search(event.target.value)} aria-label="백업 파일 검색"
          placeholder="폴더 이름 또는 파일 경로 검색" type="search"
          className="w-full rounded-lg bg-[var(--bg-surface)] px-3 py-2.5 border border-[var(--border-strong)]" />
        <div data-guide="rest-files" className="max-h-[32dvh] overflow-auto rounded-xl bg-[var(--bg-root)] divide-y divide-[var(--border-subtle)]">
          {!visible.length && <p className="p-3">일치하는 파일이 없습니다.</p>}
          {visible.map(({ project, files }) => (
            <div key={project.id} className="p-2">
              <h3 className="font-semibold px-1 py-1 break-all">{project.name} · {files.length}개</h3>
              {files.map(({ file, path }) => (
                <div key={file.id}>
                  <button aria-expanded={selected === file.id} onClick={() => select(old => old === file.id ? null : file.id)}
                    className="flex w-full text-left items-center gap-2 p-2 rounded-lg hover:bg-[var(--bg-hover)]">
                    <FileCode2 size={14} className="shrink-0 text-[var(--accent)]" />
                    <span className="flex-1 break-all">{path}</span>
                    <span className="text-[var(--text-secondary)]">{selected === file.id ? '접기' : '미리보기'}</span>
                  </button>
                  {selected === file.id && <pre className="rounded-lg bg-[var(--bg-surface)] p-3 text-xs whitespace-pre-wrap break-all select-text">{file.content.slice(0, 1000) || '(빈 파일)'}{file.content.length > 1000 && '\n… (앞부분만 표시)'}</pre>}
                </div>
              ))}
            </div>
          ))}
        </div>
        {all && <p className="rounded-lg bg-amber-500/10 text-[var(--text-primary)] p-3 break-keep">
          <strong>현재 폴더와 파일을 모두 교체합니다.</strong> 검색은 미리보기에만 적용됩니다.
          현재 작업을 이 기기에 한 번 보관합니다. 이전 자동 사본과 파일별 복구 지점은 사라집니다.
        </p>}
      </div>
      <footer className="sticky bottom-0 flex flex-wrap justify-end gap-2 px-4 pb-4 pt-2 text-sm font-semibold bg-[var(--bg-panel)]">
        <button onClick={onClose} className="px-4 py-2.5 rounded-lg bg-[var(--bg-elevated)]">취소</button>
        {all && onMerge && <button data-guide="rest-merge" onClick={onMerge} className="px-4 py-2.5 rounded-lg text-white bg-blue-600">이 기기에 합치기</button>}
        <button data-guide="rest-do" onClick={onConfirm} className={`px-4 py-2.5 rounded-lg text-white ${all ? 'bg-rose-600' : 'bg-blue-600'}`}>
          {all ? '복원하기' : '폴더 추가'}
        </button>
      </footer>
    </dialog>
  );
}
