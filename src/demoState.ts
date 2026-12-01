import { createInitialState } from './data';
import { createSession } from './domain';
import { copyPreset, exerciseLibrary } from './exerciseLibrary';
import { shiftDate, streakDate, type StreakDay } from './streaks';
import type { AppState, RoutinePlan, Workout } from './types';

const demoWorkouts = [
  { id: 'a', name: 'Peito + tríceps', day: 1, exercises: ['bench-press', 'pec-deck', 'rope-pushdown'] },
  { id: 'b', name: 'Costas + bíceps', day: 3, exercises: ['lat-pulldown', 'cable-row', 'cable-curl'] },
  { id: 'c', name: 'Pernas + abdômen', day: 5, exercises: ['leg-press', 'leg-curl', 'front-plank'] },
  { id: 'd', name: 'Ombros + braços', day: 6, exercises: ['shoulder-press', 'lateral-raise', 'alternating-curl'] },
  { id: 'home', name: 'Em casa', day: 0, optional: true, exercises: ['pushup', 'front-plank', 'military-situp'] },
];

export function createDemoWorkouts(person: RoutinePlan = 'original'): Workout[] {
  const days = person === 'sheet' ? [1, 2, 4, 5, 6] : person === 'ivan' ? [2, 3, 4, 5, 6] : undefined;
  return demoWorkouts.map((workout, index) => {
    const exercises = workout.exercises.map(id => {
      const preset = exerciseLibrary.find(exercise => exercise.id === id);
      if (!preset) throw new Error(`Exercício da demonstração ausente: ${id}`);
      return { ...copyPreset(preset), sets: 3, rest: 60 };
    });
    return { ...workout, day: days?.[index] ?? workout.day, image: exercises[0].image, exercises };
  });
}

export function demoTeamDays(today: string): StreakDay[] {
  return [0, 1, 2, 3, 4].map((offset): StreakDay => ({
    date: shiftDate(today, -offset), person: offset % 2 ? 'ivan' : 'sheet',
  }));
}

export function createDemoState(): AppState {
  const workouts = createDemoWorkouts();
  const today = streakDate();
  const weights = { 'bench-press': 25, 'lat-pulldown': 30, 'leg-press': 60 };
  const history = [1, 3, 5, 7, 10, 14].map((offset, index) => {
    const startedAt = Date.parse(shiftDate(today, -offset) + 'T17:00:00Z');
    const session = createSession(workouts[index % 3], { ...weights, 'bench-press': index < 3 ? 25 : 20 }, startedAt);
    return { ...session, person: 'original' as const, xpRules: 2 as const, finishedAt: startedAt + 35 * 60_000,
      exercises: session.exercises.map(log => ({ ...log, done: log.done.map(() => true), ...(log.kind === 'seconds' ? { seconds: log.done.map(() => 30) } : {}) })) };
  });
  const assessments = [35, 7].map((offset, index) => ({
    id: `demo-assessment-${index + 1}`, person: 'original' as const, date: shiftDate(today, -offset), validUntil: '',
    title: `Avaliação de exemplo #${index + 1}`, location: 'Academia de demonstração', evaluator: '', age: null,
    method: 'Amostra fictícia', values: { weight: index ? 73 : 72, fatPercent: index ? 19 : 20, fatKg: index ? 13.9 : 14.4,
      leanPercent: index ? 81 : 80, leanKg: index ? 59.1 : 57.6, bmi: index ? 23.1 : 22.8, waist: index ? 80 : 82 },
    classifications: { fat: '', bmi: '', bai: '', whr: '' }, references: '', notes: '',
  }));
  const base = createInitialState();
  return {
    ...base,
    workouts,
    history,
    assessments,
    weights,
    timer: { ...base.timer, duration: 60, remaining: 60 },
    preferences: { ...base.preferences, restDuration: 60 },
    avatarWallets: { ...base.avatarWallets, original: { awards: { 'demo-coins': 150 }, purchases: {}, gifts: [] } },
  };
}
