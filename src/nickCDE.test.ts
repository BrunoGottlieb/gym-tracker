import { describe, expect, it } from 'vitest';
import { createInitialState } from './data';
import { createSession } from './domain';
import { migrateState } from './migrations';
import { createSheetWorkouts, selectRoutinePlan } from './routinePlans';

describe('Nick C, D and E update', () => {
  it('updates saved Nick workouts without changing other profiles or recorded sessions', () => {
    const nick = selectRoutinePlan(createInitialState(), 'sheet');
    nick.workouts[2].exercises = [];
    nick.weights['leg-press'] = 80;
    nick.history = [{ ...createSession(nick.workouts[0], nick.weights, 1000), finishedAt: 2000 }];
    const state = selectRoutinePlan(nick, 'original');
    delete state.nickCDERevision;
    const next = migrateState(state);
    expect(next.workouts).toEqual(state.workouts);
    expect(next.history).toEqual(state.history);
    expect(next.weights).toEqual(state.weights);
    expect(next.planSnapshots?.sheet?.slice(2)).toEqual(createSheetWorkouts().slice(2));
    expect(migrateState(next)).toEqual(next);
  });
});
