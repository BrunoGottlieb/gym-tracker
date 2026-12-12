import { describe, expect, it } from 'vitest';
import { profileBackup, restoreProfile } from './CloudBackup';
import { createInitialState } from './data';
import { beginWorkout, validateState } from './domain';
import { equippedProfileTitle, profileTitleProgress, selectProfileTitle } from './profileTitles';
import type { RoutinePlan, Session } from './types';
import { mergeSharedAvatars } from './useSharedAvatars';
import { profileFromBackup, teamMembers } from './useTeamProfiles';

function finished(id: string, date: string, person?: RoutinePlan): Session {
  const state = createInitialState();
  const startedAt = Date.parse(date);
  const workout = beginWorkout(state, state.workouts[0], undefined, startedAt).active!;
  return {
    ...workout, id, person, startedAt, finishedAt: startedAt + 60_000,
    exercises: [{ ...workout.exercises[0], xpBoost: undefined, plannedSets: 3, done: [true, true, true] }],
  };
}

describe('profile titles', () => {
  it('counts each completed session once, while calendar goals count distinct days and weeks', () => {
    const first = finished('a', '2026-10-04T08:00:00Z');
    const sameDay = finished('b', '2026-10-04T09:00:00Z');
    const secondWeek = finished('c', '2026-10-11T08:00:00Z');
    const thirdWeek = finished('d', '2026-10-18T08:00:00Z');
    const fourthWeek = finished('e', '2026-10-25T08:00:00Z');
    const withoutSets = { ...finished('empty', '2026-10-19T08:00:00Z'), exercises: [] };
    const other = finished('other', '2026-10-19T08:00:00Z', 'sheet');
    const active = { ...finished('active', '2026-10-19T08:00:00Z'), finishedAt: undefined };
    const titles = profileTitleProgress([first, first, sameDay, secondWeek, thirdWeek, fourthWeek, withoutSets, other, active], 'original');
    const byId = Object.fromEntries(titles.map(title => [title.id, title]));
    expect(byId.habit.count).toBe(4);
    expect(byId['hundred-sets'].count).toBe(15);
    expect(byId['flame-keeper'].unlocked).toBe(true);
    expect(byId.early.unlocked).toBe(true);
  });

  it('uses completed sets for exercise variety, boost, extra work and recorded holds', () => {
    const session = finished('a', '2026-12-01T12:00:00Z');
    const log = session.exercises[0];
    session.exercises = [
      { ...log, exerciseId: 'supported-row', muscle: 'back', done: [true, false, true, true], xpBoost: true },
      { ...log, exerciseId: 'chest-supported-row', muscle: 'back', extra: true, done: [true] },
      { ...log, exerciseId: 'plank', muscle: 'abs', kind: 'seconds', done: [true, false, false], secondsBySide: { left: [45, 100, null], right: [41, null, null] } },
    ];
    const byId = Object.fromEntries(profileTitleProgress([session], 'original').map(title => [title.id, title]));
    expect(byId['full-sheet'].unlocked).toBe(false);
    expect(byId['one-more'].unlocked).toBe(true);
    expect(byId.spark.count).toBe(3);
    expect(byId.back.count).toBe(4);
    expect(byId.explorer.count).toBe(2);
    expect(byId.statue.unlocked).toBe(true);
    expect(byId.anchor.unlocked).toBe(false);
    expect(byId.balance.count).toBe(1);
  });

  it('only equips earned titles, scopes backups by profile and preserves a removed title across devices', () => {
    let state = createInitialState();
    expect(selectProfileTitle(state, 'first-step')).toBe(state);
    state.history = [finished('a', '2026-12-01T12:00:00Z')];
    state.preferences.profileTitles = { sheet: 'iron-rhythm' };
    state = selectProfileTitle(state, 'first-step');
    const payload = profileBackup(state);
    expect(JSON.parse(payload).data.preferences.profileTitles).toEqual({ original: 'first-step' });
    const backup = profileFromBackup(payload, 'original');
    expect(backup.title).toBe('first-step');
    const merged = mergeSharedAvatars([backup], [{ person: backup.person, xp: backup.xp, avatar: backup.avatar, changedAt: 0 }]);
    expect(teamMembers({ ...createInitialState(), selectedPlan: 'sheet' }, merged)[0].title).toBe('first-step');
    expect(equippedProfileTitle({ ...state, history: [] }, 'original')).toBeUndefined();
    const cleared = selectProfileTitle(state, null);
    expect(restoreProfile(state, profileBackup(cleared)).preferences.profileTitles).toEqual({ original: null, sheet: 'iron-rhythm' });
    expect(profileFromBackup(profileBackup(cleared), 'original').title).toBeUndefined();
    expect(validateState({ ...state, preferences: { ...state.preferences, profileTitles: { original: 'missing' } } })).toBe(false);
  });
});
