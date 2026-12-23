import type { ExerciseLog } from './types';

/** Only join consecutive exercises from the same prescribed bi-set. */
export function isBiSetDivider(current: ExerciseLog, next: ExerciseLog | undefined, plan: ExerciseLog[]) {
  if (!next || !current.instructions || !next.instructions) return false;
  const instruction = current.instructions.trim();
  if (!/^bi[\s-]*set\s*:/i.test(instruction) || instruction !== next.instructions.trim()) return false;
  const index = plan.findIndex(exercise => exercise.exerciseId === current.exerciseId);
  return index >= 0 && plan[index + 1]?.exerciseId === next.exerciseId;
}
