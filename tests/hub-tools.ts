import { act } from 'react';
import { hubNames, hubOf, type HubId } from '../src/learning/hub';

/** 앱 전체를 그리는 검사에서 학습 화면의 단추를 사용자처럼 차례로 누른다. */
const press = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
const named = (host: ParentNode, box: string, name: string) => [...host.querySelectorAll(`${box} button`)].find(el => el.textContent!.startsWith(name));
/** 문제 풀기나 기록에서 창을 하나 연다. */
export async function openFromHub(host: ParentNode, id: HubId) {
  // SQL 실습은 이론의 첫 화면에 있다.
  if (id === 'sql') { await openField(host, 'CS 이론'); for (let i = 0; i < 200 && !host.querySelector('[data-guide="cs-home"], [data-guide="cs-sql"]'); i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); await press(host.querySelector('[data-guide="cs-home"]') ?? host.querySelector('[data-guide="cs-sql"]')); if (!host.querySelector('[data-guide-zone="sql"]')) await press(host.querySelector('[data-guide="cs-sql"]')); return; }
  if (!host.querySelector('[data-help="learn-hub"]')) await press(host.querySelector('[data-help="learn"]'));
  await press(named(host, '[data-help="learn-hub"]', hubNames[hubOf(id)]));
  await press(host.querySelector(`[data-help="learn-${id}"]`));
}
/** 왼쪽 목록에서 주제를 하나 연다. 보던 주제이면 그 자리에서 이어진다. */
export async function openTopic(host: ParentNode, field: '자료구조·알고리즘' | '문법', name: string) {
  await press(named(host, '[data-help="topic-field"]', field)); await press(named(host, '[data-help="topic-list"]', name));
}
/** 분야를 고르고 진도와 다시 풀 문제가 있는 목록을 연다. 이론은 위쪽 단추로 간다. */
export async function openField(host: ParentNode, name: '문법' | 'CS 이론') {
  if (name === 'CS 이론') { await press(named(host, '[data-help="space"]', '이론')); return; }
  await press(named(host, '[data-help="space"]', '코딩'));
  if (!host.querySelector('[data-help="topic-field"]')) await press(host.querySelector('[data-help="learn-list"]') ?? host.querySelector('[data-help="learn"]'));
  if (!host.querySelector('[data-help="topic-field"]')) await press(host.querySelector('[data-help="learn-list"]'));
  await press(named(host, '[data-help="topic-field"]', name)); await press(host.querySelector('[data-help="topic-home"]'));
}
export const jumpPart = (host: ParentNode, id: string) => press(host.querySelector(`[data-part="${id}"]`));
