import { canonicalExerciseId, getMuscle } from './catalog';
import { exerciseXP, levelProgress, personalXP } from './gamification';
import { holidayName } from './holidays';
import { dateWeekday, shiftDate } from './streaks';
import type { AppState, MuscleGroup, RoutinePlan, Session } from './types';

const muscleGroups = ['chest', 'back', 'biceps', 'triceps', 'shoulders', 'legs', 'abs'] as const;
type MajorMuscle = typeof muscleGroups[number];
type Metric = MajorMuscle | 'workouts' | 'days' | 'sets' | 'fullWorkouts' | 'extraSets' | 'boostSets' |
  'addedExercises' | 'swaps' | 'variety' | 'hold' | 'sideHolds' | 'balancedWorkouts' | 'busyWeeks' |
  'weekRun' | 'early' | 'late' | 'weekend' | 'holiday' | 'level';
export const titleCategories = ['Constância', 'Volume', 'Grupos musculares', 'Jeito de treinar'] as const;
type Category = typeof titleCategories[number];

export const profileTitles = [
  ['first-step', 'Primeiro Passo', 'Constância', 'workouts', 1, 'Finalize um treino com pelo menos uma série feita.'],
  ['back-again', 'De Volta ao Jogo', 'Constância', 'days', 3, 'Treine em 3 dias diferentes.'],
  ['habit', 'Criando o Hábito', 'Constância', 'days', 10, 'Treine em 10 dias diferentes.'],
  ['iron-rhythm', 'Ritmo de Ferro', 'Constância', 'days', 30, 'Treine em 30 dias diferentes.'],
  ['steady', 'Firme no Ritmo', 'Constância', 'days', 60, 'Treine em 60 dias diferentes.'],
  ['century', 'Centenário', 'Constância', 'days', 100, 'Treine em 100 dias diferentes.'],
  ['marathon', 'Maratonista da Academia', 'Constância', 'workouts', 150, 'Finalize 150 treinos com séries feitas.'],
  ['full-week', 'Semana de Peso', 'Constância', 'busyWeeks', 1, 'Treine em 5 dias diferentes numa mesma semana.'],
  ['iron-agenda', 'Agenda de Aço', 'Constância', 'busyWeeks', 5, 'Registre 5 semanas com pelo menos 5 dias de treino cada.'],
  ['flame-keeper', 'Guardião da Chama', 'Constância', 'weekRun', 4, 'Treine pelo menos uma vez por semana durante 4 semanas seguidas.'],
  ['unbroken', 'Ritmo Inabalável', 'Constância', 'weekRun', 12, 'Treine pelo menos uma vez por semana durante 12 semanas seguidas.'],
  ['new-level', 'Em Ascensão', 'Constância', 'level', 5, 'Alcance o nível 5.'],
  ['veteran', 'Veterano da Academia', 'Constância', 'level', 20, 'Alcance o nível 20.'],
  ['hundred-sets', 'Cem Séries Depois', 'Volume', 'sets', 100, 'Registre 100 séries concluídas.'],
  ['series-builder', 'Construtor de Séries', 'Volume', 'sets', 500, 'Registre 500 séries concluídas.'],
  ['thousand-sets', 'Mil Séries Depois', 'Volume', 'sets', 1000, 'Registre 1.000 séries concluídas.'],
  ['iron-engine', 'Motor de Aço', 'Volume', 'sets', 2500, 'Registre 2.500 séries concluídas.'],
  ['full-sheet', 'Ficha Completa', 'Volume', 'fullWorkouts', 1, 'Finalize um treino cumprindo todas as séries planejadas por exercício.'],
  ['completionist', 'Do Início ao Fim', 'Volume', 'fullWorkouts', 25, 'Finalize 25 treinos com todas as séries planejadas por exercício.'],
  ['one-more', 'Só Mais Uma', 'Volume', 'extraSets', 1, 'Registre uma série além do previsto para o exercício.'],
  ['extra-mile', 'Além da Ficha', 'Volume', 'extraSets', 30, 'Registre 30 séries além do previsto para os exercícios.'],
  ['extra-reserve', 'Reserva de Energia', 'Volume', 'extraSets', 100, 'Registre 100 séries além do previsto para os exercícios.'],
  ['spark', 'Centelha', 'Volume', 'boostSets', 10, 'Conclua 10 séries em exercícios com XP Boost.'],
  ['electric', 'Carga Elétrica', 'Volume', 'boostSets', 75, 'Conclua 75 séries em exercícios com XP Boost.'],
  ['chest', 'Peito de Aço', 'Grupos musculares', 'chest', 100, 'Conclua 100 séries cujo grupo principal é peito.'],
  ['back', 'Asas de Ferro', 'Grupos musculares', 'back', 100, 'Conclua 100 séries cujo grupo principal é costas.'],
  ['biceps', 'Braço de Ferro', 'Grupos musculares', 'biceps', 100, 'Conclua 100 séries cujo grupo principal é bíceps.'],
  ['triceps', 'Força na Extensão', 'Grupos musculares', 'triceps', 100, 'Conclua 100 séries cujo grupo principal é tríceps.'],
  ['shoulders', 'Ombros de Atlas', 'Grupos musculares', 'shoulders', 100, 'Conclua 100 séries cujo grupo principal é ombros.'],
  ['legs', 'Base Inabalável', 'Grupos musculares', 'legs', 100, 'Conclua 100 séries cujo grupo principal é pernas.'],
  ['abs', 'Núcleo de Aço', 'Grupos musculares', 'abs', 100, 'Conclua 100 séries cujo grupo principal é abdômen.'],
  ['balanced', 'Versátil', 'Grupos musculares', 'balancedWorkouts', 10, 'Registre 10 treinos com séries feitas em 3 ou mais grupos musculares.'],
  ['explorer', 'Explorador da Ficha', 'Jeito de treinar', 'variety', 15, 'Conclua séries em 15 exercícios diferentes.'],
  ['encyclopedia', 'Enciclopédia da Academia', 'Jeito de treinar', 'variety', 35, 'Conclua séries em 35 exercícios diferentes.'],
  ['improvise', 'Plano B', 'Jeito de treinar', 'swaps', 5, 'Conclua séries em 5 substituições temporárias de exercício.'],
  ['bonus', 'Carta na Manga', 'Jeito de treinar', 'addedExercises', 5, 'Conclua séries em 5 exercícios adicionados temporariamente.'],
  ['statue', 'Estátua', 'Jeito de treinar', 'hold', 45, 'Registre uma sustentação de pelo menos 45 segundos.'],
  ['anchor', 'Âncora', 'Jeito de treinar', 'hold', 90, 'Registre uma sustentação de pelo menos 90 segundos.'],
  ['balance', 'Mestre do Equilíbrio', 'Jeito de treinar', 'sideHolds', 10, 'Conclua 10 séries de sustentação com tempo registrado dos dois lados.'],
  ['early', 'Primeira Luz', 'Jeito de treinar', 'early', 5, 'Comece 5 treinos entre 4h e 7h59, no horário de Brasília.'],
  ['night', 'Coruja da Academia', 'Jeito de treinar', 'late', 5, 'Comece 5 treinos entre 21h e 3h59, no horário de Brasília.'],
  ['weekend', 'Guerreiro de Fim de Semana', 'Jeito de treinar', 'weekend', 5, 'Treine em 5 sábados ou domingos diferentes.'],
  ['holiday', 'Energia de Feriado', 'Jeito de treinar', 'holiday', 1, 'Treine em um feriado marcado no calendário do app.'],
] as const satisfies readonly (readonly [string, string, Category, Metric, number, string])[];

export type ProfileTitleId = typeof profileTitles[number][0];
export const isProfileTitleId = (value: unknown): value is ProfileTitleId => profileTitles.some(([id]) => id === value);
export const profileTitleName = (id: ProfileTitleId) => profileTitles.find(title => title[0] === id)?.[1];
const isMajorMuscle = (group: MuscleGroup): group is MajorMuscle => group !== 'other';
const dayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
const hourFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' });

export function profileTitleProgress(history: Session[], person: RoutinePlan) {
  const stats: Record<Metric, number> = {
    chest: 0, back: 0, biceps: 0, triceps: 0, shoulders: 0, legs: 0, abs: 0,
    workouts: 0, days: 0, sets: 0, fullWorkouts: 0, extraSets: 0, boostSets: 0, addedExercises: 0,
    swaps: 0, variety: 0, hold: 0, sideHolds: 0, balancedWorkouts: 0, busyWeeks: 0, weekRun: 0,
    early: 0, late: 0, weekend: 0, holiday: 0, level: levelProgress(personalXP(history, person)).level,
  };
  const days = new Set<string>(), exercises = new Set<string>(), sessions = new Set<string>();
  for (const session of history) {
    if ((session.person ?? 'original') !== person || session.finishedAt === undefined ||
        sessions.has(session.id) || !session.exercises.some(log => log.done.some(Boolean))) continue;
    sessions.add(session.id);
    days.add(dayFormat.format(session.finishedAt));
    const hour = Number(hourFormat.format(session.startedAt));
    if (hour >= 4 && hour < 8) stats.early++;
    if (hour >= 21 || hour < 4) stats.late++;
    const groups = new Set<MuscleGroup>();
    let complete = true;
    for (const log of session.exercises) {
      const { sets, extra } = exerciseXP(log);
      const planned = log.plannedSets ?? (log.extra ? 0 : log.done.length);
      const plannedDone = log.done.slice(0, planned).filter(Boolean).length;
      if (!log.extra && plannedDone < planned) complete = false;
      if (!sets) continue;
      exercises.add(canonicalExerciseId(log.exerciseId));
      const group = getMuscle(log);
      if (isMajorMuscle(group)) {
        stats[group] += sets;
        groups.add(group);
      }
      stats.sets += sets;
      if (!log.extra) stats.extraSets += extra;
      if (log.xpBoost) stats.boostSets += sets;
      if (log.extra) stats.addedExercises++;
      if (log.swappedFrom) stats.swaps++;
      if (log.kind === 'seconds') log.done.forEach((done, index) => {
        if (!done) return;
        const left = log.secondsBySide?.left[index] ?? 0;
        const right = log.secondsBySide?.right[index] ?? 0;
        if (left > 0 && right > 0) stats.sideHolds++;
        stats.hold = Math.max(stats.hold, left, right, log.seconds?.[index] ?? 0);
      });
    }
    if (complete && session.exercises.some(log => !log.extra)) stats.fullWorkouts++;
    if (groups.size >= 3) stats.balancedWorkouts++;
  }
  const weeks = new Map<string, number>();
  for (const day of days) {
    const weekday = dateWeekday(day);
    if (weekday === 0 || weekday === 6) stats.weekend++;
    if (holidayName(day)) stats.holiday++;
    const week = shiftDate(day, -weekday);
    weeks.set(week, (weeks.get(week) ?? 0) + 1);
  }
  let previousWeek = '', run = 0;
  for (const week of [...weeks.keys()].sort()) {
    run = previousWeek && shiftDate(previousWeek, 7) === week ? run + 1 : 1;
    previousWeek = week;
    stats.weekRun = Math.max(stats.weekRun, run);
    if (weeks.get(week)! >= 5) stats.busyWeeks++;
  }
  stats.days = days.size;
  stats.workouts = sessions.size;
  stats.variety = exercises.size;
  return profileTitles.map(([id, name, category, metric, target, description]) => ({
    id, name, category, target, description, count: Math.min(stats[metric], target), unlocked: stats[metric] >= target,
  }));
}

export function equippedProfileTitle(state: AppState, person: RoutinePlan): ProfileTitleId | undefined {
  const id = state.preferences.profileTitles?.[person];
  return id && profileTitleProgress(state.history, person).some(title => title.id === id && title.unlocked) ? id : undefined;
}

export function selectProfileTitle(state: AppState, id: ProfileTitleId | null): AppState {
  const person = state.selectedPlan ?? 'original';
  if (id === (state.preferences.profileTitles?.[person] ?? null)) return state;
  if (id && !profileTitleProgress(state.history, person).some(title => title.id === id && title.unlocked)) return state;
  const changedAt = Math.max(Date.now(), (state.avatarChangedAt?.[person] ?? 0) + 1);
  return { ...state, avatarChangedAt: { ...state.avatarChangedAt, [person]: changedAt }, preferences: { ...state.preferences, profileTitles: { ...state.preferences.profileTitles, [person]: id } } };
}
