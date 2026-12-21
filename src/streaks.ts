import type { AppState, RoutinePlan, Session, Workout } from './types';
import { holidayName } from './holidays';

export const streakPeople: RoutinePlan[] = ['original', 'sheet', 'ivan'];
export const defaultTrainingDays: Record<RoutinePlan, number[]> = { original: [1, 2, 3, 4, 5], sheet: [1, 2, 3, 4, 5], ivan: [1, 2, 3, 5, 6] };
export const validPerson = (value: unknown): value is RoutinePlan => streakPeople.includes(value as RoutinePlan);
export function streakDate(timestamp = Date.now()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(timestamp);
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)!.value).join('-');
}
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export const dateWeekday = (date: string) => new Date(date + 'T12:00:00Z').getUTCDay();
export function shiftDate(date: string, offset: number): string {
  const value = new Date(date + 'T12:00:00Z'); value.setUTCDate(value.getUTCDate() + offset); return value.toISOString().slice(0, 10);
}
export interface StreakDay { person: RoutinePlan; date: string }
export interface CloudSnapshot { version: 1; today: string; dates: StreakDay[]; trainingDays: Record<RoutinePlan, number[]> }
export interface CompletionEvent extends StreakDay { id: string; completed: boolean }
export function sessionEvent(session: Session): CompletionEvent | null {
  // Records created before profiles existed belong to the original Bruno plan.
  const person = session.person ?? 'original';
  if (!validPerson(person) || session.finishedAt === undefined) return null;
  const done = session.exercises.flatMap(log => log.done);
  return { id: session.id, person, date: streakDate(session.finishedAt), completed: done.some(Boolean) };
}
export const eventSignature = (event: CompletionEvent) => `${event.person}|${event.date}|${event.completed}`;
export function completionEvents(state: AppState): CompletionEvent[] {
  const today = streakDate();
  return state.history.map(sessionEvent).filter((event): event is CompletionEvent => !!event && event.date >= '2020-01-01' && event.date <= today);
}
export function streakSummary(dates: string[], trainingDays: number[], today = streakDate()) {
  const completed = new Set(dates.filter(date => isDate(date) && date <= today));
  const required = new Set(trainingDays);
  const first = [...completed].sort()[0];
  let current = 0, best = 0;
  // Rest days and national holidays preserve the count; only training increments it.
  if (first) for (let date = first; date <= today; date = shiftDate(date, 1)) {
    if (completed.has(date)) current++;
    else if (date !== today && required.has(dateWeekday(date)) && !holidayName(date)) current = 0;
    best = Math.max(best, current);
  }
  return { current, best, completedToday: completed.has(today), restToday: !required.has(dateWeekday(today)) || !!holidayName(today), totalDays: completed.size };
}
export function isSnapshot(value: unknown): value is CloudSnapshot {
  if (!value || typeof value !== 'object') return false;
  const data = value as CloudSnapshot;
  return data.version === 1 && isDate(data.today) && Array.isArray(data.dates) && data.dates.length <= 20000 && data.dates.every(day => day && validPerson(day.person) && isDate(day.date)) && !!data.trainingDays && streakPeople.every(person => Array.isArray(data.trainingDays[person]) && data.trainingDays[person].length > 0 && data.trainingDays[person].length <= 7 && data.trainingDays[person].every(day => Number.isInteger(day) && day >= 0 && day <= 6));
}

// A single shared sequence: any member's completion covers the calendar date.
// Shared weekends are protected even when a member's personal plan includes
// Saturday. Extra weekend training still counts, but never becomes obligatory.
export function sharedStreak(days: StreakDay[], schedules: Record<RoutinePlan, number[]>, today = streakDate()) {
  const dates = [...new Set(days.map(day => day.date))];
  const trainingDays = [...new Set(streakPeople.flatMap(person => schedules[person]))].filter(day => day !== 0 && day !== 6);
  const peopleToday = streakPeople.filter(person => days.some(day => day.person === person && day.date === today));
  return { ...streakSummary(dates, trainingDays, today), dates, trainingDays, peopleToday, today };
}

export const scheduledTrainingDays = (workouts: Workout[]) => [...new Set(workouts.flatMap(workout => workout.day === null || workout.optional ? [] : [workout.day]))].sort();

/** Reconcile acknowledged completions against the server: local receipts alone do not prove a cloud date still exists. */
export function pendingCompletionEvents(events:CompletionEvent[], acknowledgements:Record<string,string>, snapshot:CloudSnapshot) {
  return events.filter(event=>acknowledgements[event.id]!==eventSignature(event) || (event.completed && !snapshot.dates.some(day=>day.person===event.person && day.date===event.date)));
}
