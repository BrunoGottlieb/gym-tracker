import { describe, expect, it } from 'vitest';
import { copyPreset, exerciseLibrary, searchExercises } from './exerciseLibrary';
import { createInitialState, initialWorkouts } from './data';
import { createBackup, createSession, parseBackup } from './domain';
import { LAST_IMAGE_INDEX } from './catalog';

describe('predefined exercise catalog', () => {
  it('contains complete, distinct presets in Portuguese alphabetical order', () => {
    expect(exerciseLibrary.map(e => e.name)).toEqual(exerciseLibrary.map(e => e.name).sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })));
    expect(new Set(exerciseLibrary.map(e => e.id)).size).toBe(exerciseLibrary.length);
    for (const exercise of exerciseLibrary) {
      expect(exercise.name.length).toBeGreaterThan(0);
      expect(exercise.sets).toBe(3);
      if (exercise.id !== 'standing-reverse-cable-wrist-curl') expect(exercise.muscle).not.toBe('other');
      expect(exercise.image).toBeLessThanOrEqual(LAST_IMAGE_INDEX);
      expect(exercise.target.length).toBeGreaterThan(0);
      expect(exercise.rest).toBeGreaterThanOrEqual(15);
    }
    expect(exerciseLibrary.filter(e => e.image >= 37 && e.image <= 57)).toHaveLength(22);
  });
  it('searches aliases, accents, multiple words and muscle names', () => {
    expect(searchExercises('BULGARO').map(e => e.id)).toEqual(['bulgarian-split-squat']);
    expect(searchExercises('banco extensor').map(e => e.id)).toEqual(['leg-extension']);
    expect(searchExercises('pectoral fly').map(e => e.id)).toEqual(['pec-deck']);
    expect(searchExercises('scott maquina').map(e => e.id)).toEqual(['machine-preacher-curl']);
    expect(searchExercises('abdomen').every(e => e.muscle === 'abs')).toBe(true);
    expect(searchExercises('zzzzzz')).toEqual([]);
  });
  it('does not change the routine or mutate presets when a selection is edited', () => {
    const original = structuredClone(initialWorkouts);
    const selected = searchExercises('bulgaro')[0];
    const copy = copyPreset(selected);
    copy.name = 'Personalizado';
    expect(selected.name).toBe('Agachamento búlgaro');
    expect(copy).not.toHaveProperty('aliases');
    expect(createInitialState().workouts).toEqual(original);
    expect(createInitialState().workouts.map(w => w.exercises.length)).toEqual([7, 6, 7, 6, 7, 2]);
  });
  it('keeps loads distinct for new variants and accepts them in backups', () => {
    const state = createInitialState();
    const variant = copyPreset(searchExercises('scott maquina')[0]);
    state.workouts[0].exercises[0] = variant;
    state.workouts[0].exercises.push(copyPreset(searchExercises('reta polia')[0]));
    state.weights['preacher-curl'] = 30;
    state.weights['machine-preacher-curl'] = 15;
    expect(createSession(state.workouts[0], state.weights).exercises[0].weight).toBe(15);
    expect(parseBackup(createBackup(state))).toEqual(state);
  });
  it('offers the new shoulder and abdominal exercises without placing them in an existing routine', () => {
    const ids = ['barbell-shoulder-press', 'rope-front-raise', 'machine-lateral-raise', 'decline-reverse-crunch', 'standing-cable-oblique'];
    const state = createInitialState();
    for (const id of ids) {
      const preset = exerciseLibrary.find(exercise => exercise.id === id);
      expect(preset).toBeDefined();
      expect(initialWorkouts.flatMap(workout => workout.exercises).some(exercise => exercise.id === id)).toBe(false);
      state.workouts[0].exercises.push(copyPreset(preset!));
    }
    expect(parseBackup(createBackup(state)).workouts[0].exercises.slice(-5).map(exercise => exercise.id)).toEqual(ids);
  });
  it('offers the new exercises without changing existing workouts and keeps them valid in backups', () => {
    const ids = ['reverse-cable-curl', 'standing-reverse-cable-wrist-curl', 'decline-machine-chest-press'];
    const state = createInitialState();
    for (const id of ids) {
      const exercise = exerciseLibrary.find(item => item.id === id);
      expect(exercise).toBeDefined();
      expect(initialWorkouts.flatMap(workout => workout.exercises).some(item => item.id === id)).toBe(false);
      state.workouts[0].exercises.push(copyPreset(exercise!));
    }
    expect(parseBackup(createBackup(state)).workouts[0].exercises.slice(-3).map(exercise => exercise.id)).toEqual(ids);
  });
});
