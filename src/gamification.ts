import { canonicalExerciseId } from './catalog';
import { localDateKey, sessionsThisWeek } from './calendar';
import type { AppState, ExerciseLog, RoutinePlan, Session } from './types';

export const XP_PER_SET = 10;
export const EXTRA_SET_BONUS = 5;
export const WORKOUT_XP = 50;
export const LEVEL_XP = 500;
// Bruno and Nick requested a fresh start. A shared cutoff keeps every device and
// restored backup consistent without deleting, editing or re-uploading history.
export const XP_FRESH_START = Date.parse('2026-11-13T10:41:06Z');
export const xpStartAt = (person: RoutinePlan) => person === 'original' || person === 'sheet' ? XP_FRESH_START : 0;
export const auraRewards = [
  { id: 'blue', name: 'Brilho azul', level: 1, color: '#91B3FF' },
  { id: 'amber', name: 'Brilho âmbar', level: 2, color: '#FFC26B' },
  { id: 'violet', name: 'Brilho violeta', level: 3, color: '#CE9EFF' },
  { id: 'mint', name: 'Brilho menta', level: 5, color: '#86EBC6' },
  { id: 'gold', name: 'Brilho dourado', level: 10, color: '#FFDA61' },
  { id: 'rose', name: 'Brilho rosa', level: 12, color: '#FFA4CE' },
  { id: 'ocean', name: 'Brilho oceano', level: 15, color: '#6EE7F5' },
  { id: 'crimson', name: 'Brilho rubi', level: 20, color: '#FF8792' },
  { id: 'olive', name: 'Brilho oliva', level: 25, color: '#B6C66B' },
  { id: 'onyx', name: 'Brilho ônix', level: 30, color: '#24262C' },
] as const;
export type RewardAura = typeof auraRewards[number]['id'];

export function exerciseXP(log: ExerciseLog) {
  const sets = log.done.filter(Boolean).length;
  // Older records have no reliable snapshot of the planned routine.
  const extra = log.done.filter((done, index) => done && index >= (log.plannedSets ?? log.done.length)).length;
  return { sets, extra, xp: sets * (XP_PER_SET + (log.xpBoost ? 5 : 0)) + extra * EXTRA_SET_BONUS };
}
export function sessionXP(session: Session, finalized = session.finishedAt !== undefined) {
  const entries = session.exercises.map(exerciseXP);
  const sets = entries.reduce((sum, e) => sum + e.sets, 0);
  const extra = entries.reduce((sum, e) => sum + e.extra, 0);
  return { sets, extra, xp: entries.reduce((sum, e) => sum + e.xp, 0) + (finalized && sets && session.xpRules !== 2 ? WORKOUT_XP : 0) };
}
export function personalXP(history: Session[], person: RoutinePlan) {
  const seen = new Set<string>();
  return history.reduce((sum, session) => {
    if (seen.has(session.id) || session.finishedAt === undefined || session.finishedAt < xpStartAt(person) || (session.person ?? 'original') !== person) return sum;
    seen.add(session.id);
    return sum + sessionXP(session).xp;
  }, 0);
}
export function levelProgress(xp: number) {
  return { level: Math.floor(xp / LEVEL_XP) + 1, current: xp % LEVEL_XP, remaining: LEVEL_XP - xp % LEVEL_XP };
}
export function weeklyGoal(state: AppState, now = Date.now()) {
  const person = state.selectedPlan ?? 'original';
  const target = state.preferences.weeklyGoals?.[person] ?? Math.max(1, new Set(state.workouts.filter(w => !w.optional).map(w => w.day)).size);
  const days = new Set(sessionsThisWeek(state.history, now, person).map(s => localDateKey(s.finishedAt!)));
  return { target, done: days.size, reached: days.size >= target };
}
export function equippedAura(state: AppState) {
  const person = state.selectedPlan ?? 'original';
  const level = levelProgress(personalXP(state.history, person)).level;
  return auraRewards.find(reward => reward.id === state.preferences.rewardAuras?.[person] && reward.level <= level) ?? auraRewards[0];
}

export interface PersonalRecord { name: string; value: number; previous: number; unit: 'kg' | 's'; assistance: boolean }
function longestHold(log: ExerciseLog) {
  return Math.max(0, ...log.done.flatMap((done, i) => {
    if (!done) return [];
    if (log.secondsBySide) {
      const left = log.secondsBySide.left[i], right = log.secondsBySide.right[i];
      if (left != null && right != null) return [Math.min(left, right)];
    }
    return log.seconds?.[i] ?? [];
  }));
}
export function personalRecords(session: Session, history: Session[]): PersonalRecord[] {
  const prior = history.filter(s => s.id !== session.id && s.finishedAt !== undefined && s.finishedAt <= (session.finishedAt ?? Infinity) && (s.person ?? 'original') === (session.person ?? 'original'));
  return session.exercises.flatMap(log => {
    if (!log.done.some(Boolean)) return [];
    const id = canonicalExerciseId(log.exerciseId);
    const logs = prior.flatMap(s => s.exercises.filter(e => canonicalExerciseId(e.exerciseId) === id && e.kind === log.kind && e.done.some(Boolean)));
    if (!logs.length) return [];
    const assistance = id === 'assisted-pullup';
    const value = log.kind === 'seconds' ? longestHold(log) : log.weight;
    const previous = log.kind === 'seconds' ? Math.max(...logs.map(longestHold)) : assistance ? Math.min(...logs.map(e => e.weight)) : Math.max(...logs.map(e => e.weight));
    if (log.kind === 'seconds' && !previous) return [];
    return (assistance ? value < previous : value > previous) ? [{ name: log.name, value, previous, unit: log.kind === 'seconds' ? 's' as const : 'kg' as const, assistance }] : [];
  });
}

export interface WorkoutResult {
  session: Session;
  xp: ReturnType<typeof sessionXP>;
  coins: number;
  xpBefore: number;
  xpAfter: number;
  levelBefore: number;
  levelAfter: number;
  records: PersonalRecord[];
  goalReached: boolean;
}
export function workoutResult(before: AppState, after: AppState, session: Session, now = Date.now()): WorkoutResult {
  const person = session.person ?? 'original';
  const xpBefore = personalXP(before.history, person), xpAfter = personalXP(after.history, person);
  return {
    xpBefore, xpAfter,
    coins: after.avatarWallets?.[person]?.awards[session.id] !== undefined && !Object.hasOwn(before.avatarWallets?.[person]?.awards ?? {}, session.id) && !before.history.some(s => s.id === session.id) ? after.avatarWallets[person]!.awards[session.id] : 0,
    session, xp: { ...sessionXP(session), xp: Math.max(0, xpAfter - xpBefore) },
    levelBefore: levelProgress(xpBefore).level,
    levelAfter: levelProgress(xpAfter).level,
    records: personalRecords(session, before.history),
    goalReached: !weeklyGoal(before, now).reached && weeklyGoal(after, now).reached,
  };
}

// Preserve the original coin payout independently of XP Boost.
export function sessionCoinXP(session: Session) {
  const { sets, extra } = sessionXP(session);
  return sets * XP_PER_SET + extra * EXTRA_SET_BONUS + (sets ? WORKOUT_XP : 0);
}
