import { describe, expect, it } from 'vitest';
import { createInitialState } from './data';
import { createSession } from './domain';
import { migrateState } from './migrations';
import { createSheetWorkouts, selectRoutinePlan } from './routinePlans';

describe('Nick A and B update', () => {
  it('updates only Nick, preserving history, loads and an active session', () => {
    const state = selectRoutinePlan(createInitialState(), 'sheet');
    delete state.nickABRevision;
    state.workouts[0].exercises[0].sets = 4;
    state.weights['bench-press'] = 40;
    state.active = createSession(state.workouts[0], state.weights, 1000);
    state.active.exercises[0].done[0] = true;
    state.history = [{ ...createSession(state.workouts[1], state.weights, 1000), finishedAt: 2000 }];
    const before = structuredClone(state);
    const next = migrateState(state);
    expect(next.workouts.slice(0, 2)).toEqual(createSheetWorkouts().slice(0, 2));
    expect(next.active).toEqual(before.active);
    expect(next.history).toEqual(before.history);
    expect(next.weights).toEqual(before.weights);
    expect(next.planSnapshots?.original).toEqual(before.planSnapshots?.original);
    expect(migrateState(next)).toEqual(next);
  });
  it('updates the saved inactive Nick plan without changing the selected plan', () => {
    const nick = selectRoutinePlan(createInitialState(), 'sheet');
    const state = selectRoutinePlan(nick, 'original');
    delete state.nickABRevision;
    const next = migrateState(state);
    expect(next.workouts).toEqual(state.workouts);
    expect(next.planSnapshots?.sheet?.slice(0, 2)).toEqual(createSheetWorkouts().slice(0, 2));
  });
});
