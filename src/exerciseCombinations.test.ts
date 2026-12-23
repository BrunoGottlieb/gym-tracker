import { describe, expect, it } from 'vitest';
import { isBiSetDivider } from './exerciseCombinations';
import type { ExerciseLog } from './types';

const log = (exerciseId: string, instructions?: string) => ({ exerciseId, instructions } as ExerciseLog);
describe('bi-set divider', () => {
  const pair = 'Bi-set: corda + barra, em sequência.';
  const a = log('a', pair), b = log('b', pair), c = log('c'), d = log('d', 'Tri-set: outros');
  it('marks only the gap between matching consecutive members', () => {
    expect(isBiSetDivider(a, b, [a, b, c])).toBe(true);
    expect(isBiSetDivider(b, c, [a, b, c])).toBe(false);
    expect(isBiSetDivider(a, undefined, [a])).toBe(false);
    expect(isBiSetDivider(c, d, [c, d])).toBe(false);
  });
  it('does not connect separated or reordered exercises', () => {
    expect(isBiSetDivider(a, b, [a, c, b])).toBe(false);
    expect(isBiSetDivider(b, a, [a, b])).toBe(false);
  });
});
