import { exerciseLibrary, copyPreset } from './exerciseLibrary';
import { initialWorkouts } from './data';
import type { AppState, Exercise, RoutinePlan, Workout } from './types';
import { machineAbCrunch } from './abdominalExercises';
import { APP_DEMO } from './appSandbox';
import { createDemoWorkouts } from './demoState';

export const planLabels: Record<RoutinePlan, string> = APP_DEMO
  ? { original: 'Visitante', sheet: 'Alex', ivan: 'Sam' }
  : { original: 'Bruno', sheet: 'Nick', ivan: 'Ivan' };
const pyramid = '12–10–8–6';
const drop = '10 + drop set';
function exercise(id: string, sets: number, target: string, instructions?: string): Exercise {
  const preset = exerciseLibrary.find(e => e.id === id);
  if (!preset) throw new Error(`Exercício ausente: ${id}`);
  return { ...copyPreset(preset), sets, target, rest: 45, ...(instructions ? { instructions } : {}) };
}
const bisetTriceps = 'Bi-set: tríceps corda + tríceps na polia com barra, em sequência.';
const bisetBiceps = 'Bi-set: rosca direta na polia + rosca corda, em sequência.';
const bisetLegs = 'Bi-set: passada + agachamento isométrico, em sequência.';
const bisetAbs = 'Bi-set: abdominal oblíquo unilateral + prancha lateral, em sequência.';
const trisetAbs = 'Tri-set: supra com anilha + supra com pernas a 90° + prancha frontal, em sequência.';
const maximum = 'MAX: máximo de repetições conforme a orientação da ficha.';

const nickTricepsPair = 'Bi-set: tríceps corda + tríceps na polia com barra, em sequência.';
const nickCurlPair = 'Bi-set: rosca direta com barra + rosca corda, em sequência.';
const nickAbsPair = 'Bi-set: abdominal infra + abdominal supra com pernas a 90°, em sequência.';
export function nickABExercises(): { a: Exercise[]; b: Exercise[] } {
  const e = (id: string, rest = 60, instructions?: string): Exercise => ({
    ...exercise(id, 3, '6–9', instructions), rest,
  });
  return {
    a: [
      e('incline-dumbbell', 45), e('bench-press', 45), e('articulated-chest-press', 45),
      e('shoulder-press'), e('lateral-raise'),
      e('rope-pushdown', 45, nickTricepsPair), e('bar-pushdown', 45, nickTricepsPair),
      { ...e('decline-situp'), target: 'MAX' },
    ],
    b: [
      e('lat-pulldown', 45), e('triangle-pulldown'), e('chest-supported-row', 45),
      e('unilateral-row'), e('face-pull'),
      e('straight-bar-cable-curl', 45, nickCurlPair), e('rope-curl', 45, nickCurlPair),
      { ...e('infra-crunch', 60, nickAbsPair), target: 'MAX' },
      { ...e('legs-up-crunch', 60, nickAbsPair), target: 'MAX' },
    ],
  };
}

export function nickCDEExercises(): { c: Exercise[]; d: Exercise[]; e: Exercise[] } {
  const e = (id: string, rest = 60, instructions?: string): Exercise => ({ ...exercise(id, 3, '6–9', instructions), rest });
  const max = (id: string, rest: number, instructions?: string): Exercise => ({ ...e(id, rest, instructions), target: 'MAX' });
  const absPair = 'Bi-set: abdominal infra + abdominal supra com pernas a 90°, em sequência.';
  return {
    c: [
      e('leg-extension', 45), e('leg-press', 45), e('sumo-deadlift', 45),
      e('leg-curl', 45), e('bulgarian-split-squat', 45), e('standing-calf-raise'),
      max('decline-situp', 60),
    ],
    d: [
      e('incline-dumbbell'), e('pec-deck'), e('crossover'),
      e('front-raise', 45), e('lateral-raise', 45), e('cable-reverse-fly'),
      max('infra-crunch', 60, absPair), max('legs-up-crunch', 60, absPair),
    ],
    e: [
      e('dumbbell-overhead-triceps'), max('bench-dips', 60), e('bar-pushdown'),
      e('machine-preacher-curl'), e('ez-bar-curl'), e('rope-curl'), max('decline-situp', 45),
    ],
  };
}

/** A transcription of the supplied sheet, not a migration of the original routine. */
export function createSheetWorkouts(): Workout[] {
  return [
    { id: 'a', name: 'Peito + tríceps', day: 1, image: 21, exercises: nickABExercises().a },
    { id: 'b', name: 'Costas + bíceps', day: 2, image: 26, exercises: nickABExercises().b },
    { id: 'c', name: 'Pernas + abdômen', day: 3, image: 12, exercises: nickCDEExercises().c },
    { id: 'd', name: 'Peito + ombros', day: 4, image: 21, exercises: nickCDEExercises().d },
    { id: 'e', name: 'Bíceps + tríceps + abdômen', day: 5, image: 38, exercises: nickCDEExercises().e },
  ];
}

const ivanExercise = (id: string, sets: number, instructions?: string): Exercise => ({ ...exercise(id, sets, '12', instructions), rest: 90 });

export function createIvanOptionalWorkout(): Workout {
  return {
    id: 'alternative', name: 'Corpo inteiro · Alternativo', day: null, optional: true, image: 1,
    exercises: [
      ivanExercise('machine-chest-press', 3), ivanExercise('lateral-raise', 5),
      ivanExercise('alternating-curl', 2), ivanExercise('lat-pulldown', 3),
      ivanExercise('cable-row', 3), ivanExercise('leg-press', 3),
      ivanExercise('leg-curl', 3), ivanExercise('hip-thrust', 3),
    ],
  };
}

export function createIvanWorkouts(): Workout[] {
  const entry = ivanExercise;
  const plank = (): Exercise => ({ ...entry('front-plank', 3, 'Meta de 60 segundos, editável nos ajustes da ficha.'), target: '60', kind: 'seconds' });
  const flexor = (): Exercise => entry('leg-curl', 3, 'Alternativa: stiff (3 séries de 12). Escolha um dos dois; substitua pelo catálogo na edição do treino.');
  return [
    { id: 'a', name: 'Push · Peito, ombros + tríceps', day: 1, image: 1, exercises: [
      entry('machine-chest-press', 4), entry('pec-deck', 3), entry('shoulder-press', 3), entry('lateral-raise', 5), entry('machine-triceps', 4),
    ] },
    { id: 'b', name: 'Pull · Costas, bíceps + ombros', day: 2, image: 31, exercises: [
      entry('lat-pulldown', 4), entry('machine-row', 3), entry('reverse-fly', 4), entry('alternating-curl', 3), entry('hammer-curl', 2), entry('cable-lateral-raise', 3),
    ] },
    { id: 'c', name: 'Legs · Pernas + abdômen', day: 3, image: 12, exercises: [
      entry('leg-press', 4), entry('calf-raise', 3), entry('hip-thrust', 3), flexor(), plank(), { ...machineAbCrunch, sets: 4 }, entry('roman-chair-extension', 2),
    ] },
    { id: 'd', name: 'Upper · Superior completo', day: 5, image: 30, exercises: [
      entry('incline-machine', 3), entry('lat-pulldown', 3), entry('cable-row', 3), entry('lateral-raise', 3), entry('cable-lateral-raise', 3), entry('alternating-curl', 3), entry('bar-pushdown', 3),
    ] },
    { id: 'e', name: 'Lower · Pernas + abdômen', day: 6, image: 63, exercises: [
      entry('deadlift', 3), entry('smith-squat', 3), entry('calf-raise', 3), flexor(), entry('hip-abduction', 3), plank(), entry('roman-chair-extension', 3),
    ] },
    createIvanOptionalWorkout(),
  ];
}

export function selectRoutinePlan(state: AppState, plan: RoutinePlan): AppState {
  const current = state.selectedPlan ?? 'original';
  if (current === plan || state.active) return state;
  const snapshots = { ...state.planSnapshots, [current]: structuredClone(state.workouts) };
  const workouts = structuredClone(snapshots[plan] ?? (APP_DEMO ? createDemoWorkouts(plan) : plan === 'ivan' ? createIvanWorkouts() : plan === 'sheet' ? createSheetWorkouts() : initialWorkouts));
  return { ...state, selectedPlan: plan, planSnapshots: snapshots, workouts,
    timer: { ...state.timer, endAt: null, started: false, remaining: state.timer.duration } };
}
