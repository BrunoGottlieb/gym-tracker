import { createInitialState } from './data';
import { copyPreset, exerciseLibrary } from './exerciseLibrary';
import type { Workout } from './types';

const demoWorkouts = [
  { id: 'a', name: 'Peito + tríceps', day: 1, exercises: ['bench-press', 'pec-deck', 'rope-pushdown'] },
  { id: 'b', name: 'Costas + bíceps', day: 3, exercises: ['lat-pulldown', 'cable-row', 'cable-curl'] },
  { id: 'c', name: 'Pernas + abdômen', day: 5, exercises: ['leg-press', 'leg-curl', 'front-plank'] },
];

export function createDemoState() {
  const workouts: Workout[] = demoWorkouts.map(workout => {
    const exercises = workout.exercises.map(id => {
      const preset = exerciseLibrary.find(exercise => exercise.id === id);
      if (!preset) throw new Error(`Exercício da demonstração ausente: ${id}`);
      return { ...copyPreset(preset), sets: 3, rest: 60 };
    });
    return { ...workout, image: exercises[0].image, exercises };
  });
  const base = createInitialState();
  return {
    ...base,
    workouts,
    assessments: [],
    weights: { 'bench-press': 25, 'lat-pulldown': 30, 'leg-press': 60 },
    timer: { ...base.timer, duration: 60, remaining: 60 },
    preferences: { ...base.preferences, restDuration: 60 },
    avatarWallets: { ...base.avatarWallets, original: { awards: { 'demo-coins': 150 }, purchases: {}, gifts: [] } },
  };
}
