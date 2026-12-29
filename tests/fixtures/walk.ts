import { expect } from 'vitest';
import type { WalkStep } from '../../src/learning/cs/walk';

export const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
/** 물음마다 답이 하나 있고, 고를 것이 겹치지 않고, 알려 주는 말이 온전한지 본다. */
export function sound(steps: readonly WalkStep[], name: string) {
  expect(steps.length, name).toBeGreaterThan(1);
  for (const step of steps) {
    expect(step.options[step.right], `${name} · ${step.ask}`).toBeDefined(); expect(new Set(step.options.map(option => option.label)).size, `${name} · ${step.ask}`).toBe(step.options.length);
    for (const text of [step.now, step.ask, step.told, ...step.options.flatMap((option, i) => [option.label, option.note ?? '-', step.why(i)])]) { expect(text, name).toBeTruthy(); expect(text, name).not.toMatch(/undefined|NaN|Infinity|null|\$\{/); }
  }
}
