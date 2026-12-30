import { josa } from '../../josa';
import type { Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 부모 P가 자식을 만든 뒤 둘 다 끝날 때까지. 부모가 먼저 끝나면 init이 남은 자식을 맡는다. */
export const kids = ['A', 'B', 'C'] as const;
export type Kid = typeof kids[number];
export type Fate = 'alive' | 'zombie' | 'orphan' | 'gone';
export type Deed = Kid | 'wait' | 'end';
export interface Family { parent: 'run' | 'blocked' | 'ended'; fates: Record<Kid, Fate>; /** 끝났지만 아직 거두지 않은 자식. 끝난 차례대로 */ left: Kid[] }
export const startFamily = (): Family => ({ parent: 'run', fates: { A: 'alive', B: 'alive', C: 'alive' }, left: [] });
const living = ({ fates }: Family) => kids.filter(kid => fates[kid] === 'alive' || fates[kid] === 'orphan');

export function act(family: Family, deed: Deed): Family {
  const fates = { ...family.fates }, left = [...family.left]; let { parent } = family;
  if (deed === 'wait') { const kid = left.shift(); if (kid) fates[kid] = 'gone'; else parent = 'blocked'; }
  else if (deed === 'end') { parent = 'ended'; for (const kid of kids) fates[kid] = fates[kid] === 'alive' ? 'orphan' : 'gone'; left.length = 0; }
  else if (parent === 'run') { fates[deed] = 'zombie'; left.push(deed); }
  else { fates[deed] = 'gone'; if (parent === 'blocked') parent = 'run'; }
  return { parent, fates, left };
}
export function can(family: Family, deed: Deed): boolean {
  if (deed === 'wait') return family.parent === 'run' && (family.left.length > 0 || living(family).length > 0);
  if (deed === 'end') return family.parent === 'run';
  return living(family).includes(deed);
}
export const firstDeeds: readonly Deed[] = ['A', 'wait', 'wait', 'B', 'end', 'C'];
/** 부모도 자식도 모두 끝날 때까지 이어지고, 좀비와 고아가 한 번씩은 나온다. */
export function randomDeeds(random: Random): Deed[] {
  for (;;) {
    let family = startFamily(); const deeds: Deed[] = [], met = new Set<Fate>();
    while (family.parent !== 'ended' || living(family).length) {
      const able = ([...kids, 'wait', 'end'] as Deed[]).filter(deed => can(family, deed) && (deed !== 'end' || deeds.length > 1)); if (!able.length) break;
      const deed = able[Math.floor(random() * able.length)]; family = act(family, deed); deeds.push(deed); for (const kid of kids) met.add(family.fates[kid]);
    }
    if (family.parent === 'ended' && deeds.length >= 5 && deeds.length <= 7 && met.has('zombie') && met.has('orphan') && deeds.join() !== firstDeeds.join()) return deeds;
  }
}
export const families = (deeds: readonly Deed[]) => deeds.reduce<Family[]>((all, deed) => [...all, act(all.at(-1)!, deed)], [startFamily()]);
export const tellDeed = (deed: Deed) => deed === 'wait' ? '부모가 wait를 불렀습니다' : deed === 'end' ? '부모가 끝났습니다' : `자식 ${josa(deed, '이', '가')} 끝났습니다`;

const fateNames = { zombie: '좀비', gone: '사라짐', orphan: '고아', alive: '실행 중' } as const;
const fateList = [['좀비', '표에 자리가 남음'], ['사라짐', '표에서 지워짐'], ['고아', '부모 없이 실행'], ['실행 중', '부모가 있음']] as const;
export function familySteps(deeds: readonly Deed[]): WalkStep[] {
  const all = families(deeds);
  return deeds.map((deed, i) => {
    const before = all[i], after = all[i + 1], now = `${i + 1}번째 · ${tellDeed(deed)}`;
    if (deed === 'wait') { const got = before.left[0]; return { now, ask: '부모는 이제 어떻게 되나요?', ...listed(got ? '바로 이어서 실행' : '대기', [['바로 이어서 실행', '거둘 자식이 있음'], ['대기', '끝난 자식이 없음'], ['좀비', '끝났지만 남음'], ['종료', '사라짐']]),
      told: got ? `먼저 끝나 있던 ${josa(got, '을', '를')} 거두고 이어서 실행합니다. ${josa(got, '은', '는')} 표에서 사라집니다.` : '끝난 자식이 아직 없어 하나가 끝날 때까지 기다립니다.',
      why: () => got ? `${josa(got, '이', '가')} 이미 끝나 좀비로 남아 있습니다. 기다릴 까닭이 있을까요?` : '아직 거둘 자식이 없습니다. wait는 자식이 끝날 때까지 돌아오지 않습니다.' }; }
    if (deed === 'end') { const kid = living(before)[0] ?? before.left[0], fate = after.fates[kid]; return { now, ask: `남아 있던 자식 ${josa(kid, '은', '는')} 이제?`, ...listed(fateNames[fate], fateList),
      told: fate === 'orphan' ? `${josa(kid, '은', '는')} 계속 실행되지만 부모가 없습니다. 고아가 되어 init이 새 부모가 됩니다.` : `init이 좀비였던 ${josa(kid, '을', '를')} 거두어 사라집니다.`,
      why: () => fate === 'orphan' ? `${josa(kid, '은', '는')} 아직 끝나지 않았습니다. 먼저 끝난 것은 부모입니다.` : `${josa(kid, '은', '는')} 이미 끝나 있었습니다. 새 부모인 init이 바로 거둡니다.` }; }
    const fate = after.fates[deed]; return { now, ask: `자식 ${josa(deed, '은', '는')} 이제?`, ...listed(fateNames[fate], fateList),
      told: fate === 'zombie' ? `부모가 아직 wait를 부르지 않아 ${josa(deed, '은', '는')} 좀비로 남습니다.` : before.parent === 'blocked' ? `기다리던 부모가 바로 거두어 ${josa(deed, '은', '는')} 사라지고, 부모는 다시 실행합니다.` : `init이 거두어 ${josa(deed, '은', '는')} 사라집니다.`,
      why: () => fate === 'zombie' ? '부모는 살아 있지만 아직 이 자식의 종료를 확인하지 않았습니다.' : before.parent === 'blocked' ? '부모가 wait에서 자식이 끝나기를 기다리고 있었습니다.' : '부모가 먼저 끝나 init이 맡고 있던 자식입니다. init은 늘 거둡니다.' };
  });
}
