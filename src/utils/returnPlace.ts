import type { CsView } from '../components/CsDialog';

const key = 'code-studio-return';
/** 새 버전으로 바꾸려고 앱을 다시 여는 동안만 보던 이론을 적어 둔다. 평소에는 늘 코딩에서 시작한다. */
export function leavePlace(view: CsView | undefined) { try { if (view) sessionStorage.setItem(key, JSON.stringify(view)); } catch { /* 돌아올 자리만 잃는다. */ } }
/** 적어 둔 자리를 한 번만 꺼낸다. */
export function takePlace(): CsView | undefined {
  try {
    const text = sessionStorage.getItem(key); if (!text) return;
    sessionStorage.removeItem(key);
    const view = JSON.parse(text) as Partial<CsView> | null; if (!view || typeof view !== 'object') return;
    const word = (value: unknown) => typeof value === 'string' ? value : undefined;
    return { subjectId: word(view.subjectId), topicId: word(view.topicId), questionId: word(view.questionId), seen: word(view.seen), again: view.again === true, sort: view.sort === 'weight' ? 'weight' : 'order', tab: view.tab === 'try' || view.tab === 'ask' ? view.tab : 'read' };
  } catch { return; }
}
