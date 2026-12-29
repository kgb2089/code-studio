import { josa } from '../../josa';
import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

export type State = '준비' | '실행' | '대기' | '종료';
export type Cause = 'timeout' | 'io' | 'ready' | 'exit';
export interface Happening { cause: Cause; who: number }
export interface Moment { running?: number; ready: number[]; waiting: number[]; ended: number[] }

export const stateOf = (moment: Moment, who: number): State => moment.running === who ? '실행' : moment.ready.includes(who) ? '준비' : moment.waiting.includes(who) ? '대기' : '종료';
/** CPU가 비면 준비 줄의 맨 앞이 쓴다. */
export function happen(old: Moment, { cause, who }: Happening): Moment {
  const next: Moment = { running: old.running, ready: [...old.ready], waiting: old.waiting.filter(each => each !== who), ended: [...old.ended] };
  if (cause === 'ready') next.ready.push(who);
  else { next.running = undefined; (cause === 'timeout' ? next.ready : cause === 'io' ? next.waiting : next.ended).push(who); }
  if (next.running === undefined && next.ready.length) next.running = next.ready.shift();
  return next;
}
export const canHappen = (moment: Moment, { cause, who }: Happening) => cause === 'ready' ? moment.waiting.includes(who) : moment.running === who;

export interface Story { names: string[]; start: Moment; events: Happening[] }
export const firstStory: Story = { names: ['P1', 'P2', 'P3'], start: { running: 0, ready: [1, 2], waiting: [], ended: [] },
  events: [{ cause: 'timeout', who: 0 }, { cause: 'io', who: 1 }, { cause: 'exit', who: 2 }, { cause: 'ready', who: 1 }, { cause: 'io', who: 0 }, { cause: 'exit', who: 1 }, { cause: 'ready', who: 0 }] };
export function randomStory(random: Random): Story {
  const start: Moment = { running: 0, ready: [1, 2], waiting: [], ended: [] }, events: Happening[] = []; let now = start;
  while (events.length < 7) {
    const able: Happening[] = now.waiting.map(who => ({ cause: 'ready', who }));
    if (now.running !== undefined) { const who = now.running; able.push({ cause: 'io', who }); if (now.ready.length) able.push({ cause: 'timeout', who }); if (events.length > 2 && now.ended.length < 1) able.push({ cause: 'exit', who }); }
    const next = able[between(random, 0, able.length - 1)]; events.push(next); now = happen(now, next);
  }
  return { names: ['P1', 'P2', 'P3'], start, events };
}
export const moments = (story: Story) => story.events.reduce((list, event) => [...list, happen(list.at(-1)!, event)], [story.start]);

const saying: Record<Cause, (name: string) => string> = { timeout: name => `${name}의 할당 시간이 끝났습니다.`, io: name => `${josa(name, '이', '가')} 파일 읽기를 요청했습니다.`, ready: name => `${josa(name, '이', '가')} 기다리던 파일 읽기가 끝났습니다.`, exit: name => `${josa(name, '이', '가')} 일을 모두 마쳤습니다.` };
export const tell = (story: Story, { cause, who }: Happening) => saying[cause](story.names[who]);
const states: State[] = ['준비', '실행', '대기', '종료'];
const reasons: Record<Cause, string> = {
  timeout: '할 일이 남았고 기다리는 것도 없습니다. CPU만 받으면 됩니다.', io: '파일을 다 읽을 때까지는 CPU를 주어도 할 일이 없습니다.',
  ready: '이제 실행할 수 있지만 CPU를 쓰려면 줄을 서야 합니다.', exit: '할 일이 남지 않았습니다.',
};
export function stateSteps(story: Story): WalkStep[] {
  const all = moments(story);
  return story.events.map((event, i) => {
    const after = all[i + 1], now = stateOf(after, event.who), name = story.names[event.who], next = after.running;
    // 준비 줄이 비어 있으면 준비가 되자마자 실행한다.
    const quick = now === '실행';
    return { now: `${i + 1}번째 사건 · ${tell(story, event)}`, ask: `${name}의 다음 상태는?`, options: states.map(label => ({ label })), right: states.indexOf(now),
      told: quick ? `${josa(name, '이', '가')} 준비 상태가 되었고, CPU가 비어 있어 바로 실행합니다.`
        : `${name}: ${stateOf(all[i], event.who)} → ${now}.${event.cause !== 'ready' ? next === undefined ? ' 준비 줄이 비어 CPU가 쉽니다.' : ` CPU는 준비 줄의 맨 앞인 ${story.names[next]}에게 갑니다.` : ''}`,
      why: () => quick ? '준비 줄이 비어 있고 CPU도 쉬고 있습니다.' : reasons[event.cause] };
  });
}
