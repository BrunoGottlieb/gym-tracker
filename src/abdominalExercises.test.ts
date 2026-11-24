import { describe, expect, it } from 'vitest';
import { createInitialState } from './data';
import { createSession, createBackup, parseBackup } from './domain';
import { copyPreset, searchExercises } from './exerciseLibrary';
import { createIvanWorkouts, createSheetWorkouts, selectRoutinePlan } from './routinePlans';
import { migrateState } from './migrations';

describe('new abdominal exercises and Ivan Legs update', () => {
  it('keeps three-series catalog defaults and places the four-series machine only in Ivan Legs', () => {
    for (const query of ['crunch maquina', 'ab wheel']) {
      const preset = searchExercises(query)[0];
      expect(preset).toMatchObject({ sets: 3, target: '8–12', kind: 'reps', muscle: 'abs' });
      const copy = copyPreset(preset); copy.sets = 4;
      expect(preset.sets).toBe(3);
    }
    const ivan = createIvanWorkouts();
    expect(ivan[2].exercises.find(e => e.id === 'machine-ab-crunch')).toMatchObject({ sets: 4, target: '8–12' });
    expect(ivan.filter(w => w.exercises.some(e => e.id === 'machine-ab-crunch')).map(w => w.id)).toEqual(['c']);
    expect([...ivan, ...createSheetWorkouts(), ...createInitialState().workouts].some(w => w.exercises.some(e => e.id === 'ab-wheel-rollout'))).toBe(false);
    expect([...createSheetWorkouts(), ...createInitialState().workouts].some(w => w.exercises.some(e => e.id === 'machine-ab-crunch'))).toBe(false);
  });
  it('migrates a saved Ivan plan once without touching Lower, historical records, active sessions or other profiles', () => {
    const state = selectRoutinePlan(createInitialState(), 'ivan');
    delete state.ivanMachineAbsRevision;
    state.workouts[2].exercises = state.workouts[2].exercises.filter(e => e.id !== 'machine-ab-crunch');
    state.workouts[2].name = 'Legs personalizado';
    state.active = createSession(state.workouts[2], {});
    state.history = [{ ...structuredClone(state.active), id: 'old-legs', finishedAt: state.active.startedAt + 60000 }];
    state.weights = { 'leg-press': 100 };
    const before = structuredClone(state), migrated = migrateState(state);
    expect(migrated.workouts[2].exercises.filter(e => e.id === 'machine-ab-crunch')).toHaveLength(1);
    expect(migrated.workouts[2].name).toBe('Legs personalizado');
    expect(migrated.workouts[4]).toEqual(before.workouts[4]);
    expect(migrated.history).toEqual(before.history);
    expect(migrated.active).toEqual(before.active);
    expect(migrated.weights).toEqual(before.weights);
    expect(migrated.planSnapshots).toEqual(before.planSnapshots);
    expect(migrateState(migrated)).toEqual(migrated);
    expect(parseBackup(createBackup(migrated))).toEqual(migrated);
    migrated.workouts[2].exercises = migrated.workouts[2].exercises.filter(e => e.id !== 'machine-ab-crunch');
    expect(migrateState(migrated).workouts[2].exercises.some(e => e.id === 'machine-ab-crunch')).toBe(false);
  });
  it('upgrades the saved Ivan snapshot while Bruno is selected, without adding duplicates or resetting customized sets', () => {
    const state = createInitialState(); delete state.ivanMachineAbsRevision;
    state.planSnapshots = { ivan: createIvanWorkouts() };
    state.planSnapshots.ivan![2].exercises.find(e => e.id === 'machine-ab-crunch')!.sets = 5;
    const migrated = migrateState(state);
    expect(migrated.workouts).toEqual(state.workouts);
    expect(migrated.planSnapshots!.ivan![2].exercises.filter(e => e.id === 'machine-ab-crunch')).toHaveLength(1);
    expect(migrated.planSnapshots!.ivan![2].exercises.find(e => e.id === 'machine-ab-crunch')!.sets).toBe(5);
  });
});
