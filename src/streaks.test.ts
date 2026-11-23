import { describe, expect, it } from 'vitest';
import { createInitialState } from './data';
import { beginWorkout, finishSession, validateState } from './domain';
import { pendingCompletionEvents, eventSignature, completionEvents, sessionEvent, streakDate, streakSummary, sharedStreak, isDate, isSnapshot, defaultTrainingDays } from './streaks';

describe('shared streaks', () => {
  it('credits a late save to the edited finish date and preserves the same session ID', () => {
    const startedAt = Date.parse('2026-11-09T18:00:00-03:00');
    const finishedAt = Date.parse('2026-11-09T19:00:00-03:00');
    const state = createInitialState();
    const active = beginWorkout(state, state.workouts[0], { exerciseId: state.workouts[0].exercises[0].id, index: 0 }, startedAt + 60000);
    expect(finishSession(active, startedAt - 1, startedAt)).toBe(active);
    const saved = finishSession(active, finishedAt, startedAt);
    const event = sessionEvent(saved.history[0])!;
    expect(saved.history[0].startedAt).toBe(startedAt);
    expect(event).toEqual({ id: active.active!.id, person: 'original', date: '2026-11-09', completed: true });
    expect(sharedStreak([event], defaultTrainingDays, '2026-11-10')).toMatchObject({ current: 1, peopleToday: [] });
    expect(validateState(saved)).toBe(true);
  });
  it('shares one sequence across alternating people and counts multiple members on a date only once', () => {
    const result=sharedStreak([{person:'original',date:'2026-10-28'},{person:'sheet',date:'2026-10-29'},{person:'ivan',date:'2026-10-30'},{person:'original',date:'2026-10-30'}],defaultTrainingDays,'2026-10-30');
    expect(result.current).toBe(3);
    expect(result.peopleToday).toEqual(['original','ivan']);
  });
  it('protects shared weekends even when Ivan has Saturday in his personal schedule', () => {
    expect(sharedStreak([{person:'original',date:'2026-10-30'}],defaultTrainingDays,'2026-11-01')).toMatchObject({current:1,restToday:true});
    const result=sharedStreak([{person:'ivan',date:'2026-10-31'},{person:'sheet',date:'2026-11-02'}],defaultTrainingDays,'2026-11-02');
    expect(result.current).toBe(2);
    expect(sharedStreak([{person:'ivan',date:'2026-10-31'}],defaultTrainingDays,'2026-11-01')).toMatchObject({current:1,restToday:true});
  });
  it('keeps the November holiday/weekend streak and credits Sunday training without inventing Saturday activity', () => {
    const dates = [{person:'original' as const,date:'2026-11-19'},{person:'sheet' as const,date:'2026-11-20'},{person:'ivan' as const,date:'2026-11-22'}];
    expect(sharedStreak(dates,defaultTrainingDays,'2026-11-22')).toMatchObject({current:3,peopleToday:['ivan'],restToday:true,totalDays:3});
    expect(sharedStreak([dates[0],dates[2]],defaultTrainingDays,'2026-11-22').current).toBe(2);
    expect(sharedStreak(dates,defaultTrainingDays,'2026-11-24')).toMatchObject({current:0,best:3});
    expect(streakSummary(['2026-11-20'],defaultTrainingDays.ivan,'2026-11-22').current).toBe(0);
  });
  it('preserves weekends without adding free training days', () => {
    expect(streakSummary(['2026-10-23', '2026-10-26'], [1,2,3,4,5], '2026-10-26')).toMatchObject({current:2,best:2});
    expect(streakSummary(['2026-10-23'], [1,2,3,4,5], '2026-10-25').current).toBe(1);
  });
  it('keeps today open but resets on a missed past training day', () => {
    expect(streakSummary(['2026-10-23'], [1,2,3,4,5], '2026-10-26').current).toBe(1);
    expect(streakSummary(['2026-10-23'], [1,2,3,4,5], '2026-10-27')).toMatchObject({current:0,best:1});
  });
  it('uses Ivan’s Thursday rest, counts extra rest-day training once and ignores duplicates', () => {
    expect(streakSummary(['2026-10-28','2026-10-30','2026-10-30'], defaultTrainingDays.ivan,'2026-10-30').current).toBe(2);
    expect(streakSummary(['2026-10-28','2026-10-29','2026-10-30'], defaultTrainingDays.ivan,'2026-10-30').current).toBe(3);
  });
  it('uses Brasília dates across the UTC midnight boundary', () => {
    expect(streakDate(Date.parse('2026-10-31T01:00:00Z'))).toBe('2026-10-30');
    expect(streakDate(Date.parse('2026-10-31T03:00:00Z'))).toBe('2026-10-31');
    expect(isDate('2026-02-30')).toBe(false);
  });
  it('tags new sessions and recovers original legacy sessions; partial saved workouts count; empty sessions revoke completion', () => {
    let state = createInitialState();
    state = beginWorkout(state, state.workouts[0]);
    expect(state.active?.person).toBe('original');
    expect(sessionEvent(state.active!)).toBeNull();
    state.active!.exercises.forEach(log=>log.done.fill(true));
    state = finishSession(state);
    expect(completionEvents(state)).toHaveLength(1);
    expect(sessionEvent(state.history[0])?.completed).toBe(true);
    state.history[0].exercises.forEach(log=>log.done.fill(false));
    expect(sessionEvent(state.history[0])?.completed).toBe(false);
    delete state.history[0].person;
    expect(completionEvents(state)).toHaveLength(1);
    expect(completionEvents(state)[0]).toMatchObject({person:'original',completed:false});
    expect(validateState(state)).toBe(true);
  });
  it('rejects malformed cloud schedules and dates', () => {
    const snapshot={version:1,today:'2026-10-31',dates:[{person:'ivan',date:'2026-10-30'}],trainingDays:defaultTrainingDays};
    expect(isSnapshot(snapshot)).toBe(true);
    expect(isSnapshot({...snapshot,dates:[{person:'unknown',date:'2026-10-30'}]})).toBe(false);
    expect(isSnapshot({...snapshot,trainingDays:{...defaultTrainingDays,ivan:[7]}})).toBe(false);
  });
});

it('counts partial finalized workouts, but never an unfinished or empty session',()=>{
 let s=createInitialState();s=beginWorkout(s,s.workouts[0]);s.active!.exercises[0].done[0]=true;
 expect(sessionEvent(s.active!)).toBeNull();s=finishSession(s);expect(sessionEvent(s.history[0])?.completed).toBe(true);
 s.history[0].exercises[0].done[0]=false;expect(sessionEvent(s.history[0])?.completed).toBe(false);
});
it('resends a completed date missing from the cloud even if locally acknowledged',()=>{
 const event={id:'already-sent',person:'original' as const,date:'2026-11-05',completed:true};
 const snapshot={version:1 as const,today:'2026-11-05',dates:[],trainingDays:defaultTrainingDays};
 const ack={[event.id]:eventSignature(event)};
 expect(pendingCompletionEvents([event],ack,snapshot)).toEqual([event]);
 expect(pendingCompletionEvents([event],ack,{...snapshot,dates:[{person:'original',date:event.date}]})).toEqual([]);
 expect(pendingCompletionEvents([event],ack,{...snapshot,dates:[{person:'sheet',date:event.date}]})).toEqual([event]);
});

it('recovers pre-profile Bruno sessions without attributing them to the selected Nick or Ivan profile',()=>{
 let s=createInitialState();s=beginWorkout(s,s.workouts[0]);s.active!.exercises[0].done[0]=true;s=finishSession(s);delete s.history[0].person;s.selectedPlan='sheet';expect(completionEvents(s)[0]).toMatchObject({person:'original',completed:true});
});
