import type { RoutinePlan } from './types';
import type { StreakDay } from './streaks';

/** Count calendar dates once even when several people or workouts share them. */
export function sharedTrainingDates(days: StreakDay[], person: RoutinePlan, year: number): number {
  const byDate = new Map<string, Set<RoutinePlan>>();
  for (const day of days) {
    if (!day.date.startsWith(`${year}-`)) continue;
    const people = byDate.get(day.date) ?? new Set<RoutinePlan>();
    people.add(day.person); byDate.set(day.date, people);
  }
  return [...byDate.values()].filter(people => people.has(person) && people.size > 1).length;
}
