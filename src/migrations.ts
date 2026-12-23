import { getMuscle } from './catalog';
import { avatarWallet } from './avatars';
import { machineAbCrunch } from './abdominalExercises';
import { createIvanOptionalWorkout, nickABExercises, nickCDEExercises, createSheetWorkouts } from './routinePlans';
import { APP_DEMO } from './appSandbox';
import { brunoAssessmentSeeds, completeDecemberBrunoAssessment } from './assessments';
import type { AppState, Exercise, ExerciseLog } from './types';
import { articulatedChestPress, declineSitup, militarySitup, parallelBarDips, horizontalLegPress, leverSquat, preacherCurl, initialWorkouts, optionalHomeWorkout, hipAbduction, ropeCurl, machineShoulderPress } from './data';

const replacements: Record<string, { previous: string[]; patch: Partial<Exercise> }> = {
  'incline-machine': { previous: ['Supino inclinado na máquina'], patch: { name: 'Supino inclinado com barra', image: 30 } },
  pullup: { previous: ['Barra fixa pronada'], patch: { id: 'lat-pulldown', name: 'Puxada alta (pulley)', image: 26, target: '8–12' } },
  'chest-supported-row': { previous: ['Remada articulada com apoio para peito'], patch: { name: 'Remada Hammer com apoio para peito', image: 31 } },
  'supported-row': { previous: ['Remada com apoio para peito', 'Remada Hammer com apoio para peito'], patch: { id: 'chest-supported-row', name: 'Remada Hammer com apoio para peito', image: 31 } },
  'hammer-curl': { previous: ['Rosca martelo com halteres'], patch: { id: 'rope-curl', name: 'Rosca corda no crossover', image: 32 } },
  'lat-pulldown': { previous: ['Puxada alta na polia'], patch: { name: 'Puxada alta (pulley)' } },
};

/** Upgrade only known seed entries; custom names, stored loads and history remain intact. */
export function migrateLegacyState(original: AppState): AppState {
  const state = structuredClone(original);
  // Correct only Ivan's identifiable provisional default, including saved inactive plans.
  const provisional = 'Meta provisória de 30 segundos, editável nos ajustes da ficha.';
  const confirmed = 'Meta de 60 segundos, editável nos ajustes da ficha.';
  for (const workout of [...(state.selectedPlan === 'ivan' ? state.workouts : []), ...(state.planSnapshots?.ivan ?? [])]) {
    for (const exercise of workout.exercises) if (exercise.id === 'front-plank' && exercise.target === '30' && exercise.instructions === provisional) {
      exercise.target = '60'; exercise.instructions = confirmed;
    }
  }
  if (state.selectedPlan === 'ivan' && state.active) for (const log of state.active.exercises) {
    if (log.exerciseId === 'front-plank' && log.target === '30' && log.instructions === provisional && !log.done.some(Boolean)) {
      log.target = '60'; log.instructions = confirmed;
    }
  }
  const weights = state.weights;
  for (const session of [...state.history].sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt))) {
    for (const log of session.exercises) if (!Object.hasOwn(weights, log.exerciseId) && log.done.some(Boolean) && log.weight > 0) weights[log.exerciseId] = log.weight;
  }
  for (const log of state.active?.exercises ?? []) if (!Object.hasOwn(weights, log.exerciseId) && log.weight > 0) weights[log.exerciseId] = log.weight;
  if ((state.routineRevision ?? 0) < 3) {
    if (!Object.hasOwn(weights, 'chest-supported-row') && Object.hasOwn(weights, 'supported-row')) weights['chest-supported-row'] = weights['supported-row'];
    for (const workout of state.workouts) {
      if (workout.id === 'b' && workout.image === 6) workout.image = 26;
      workout.exercises = workout.exercises.map(exercise => {
        const update = replacements[exercise.id];
        if (!update?.previous.includes(exercise.name)) return exercise;
        const newId = update.patch.id ?? exercise.id;
        if (newId !== exercise.id && workout.exercises.some(e => e.id === newId)) return exercise;
        return { ...exercise, ...update.patch, muscle: getMuscle({ id: newId }) };
      });
    }
    if (state.active) {
      state.active.exercises = state.active.exercises.map(log => {
        const update = replacements[log.exerciseId];
        if (!update?.previous.includes(log.name)) return log;
        // A completed series belongs to its original exercise. Keep that snapshot.
        if (update.patch.id && log.done.some(Boolean)) return log;
        const newId = update.patch.id ?? log.exerciseId;
        if (newId !== log.exerciseId && state.active!.exercises.some(e => e.exerciseId === newId)) return log;
        return { ...log, exerciseId: newId, name: update.patch.name ?? log.name, image: update.patch.image ?? log.image, target: update.patch.target ?? log.target, weight: newId === log.exerciseId ? log.weight : weights[newId] ?? 0, muscle: getMuscle({ id: newId }) } as ExerciseLog;
      });
    }
    state.routineRevision = 3;
  }
  for (const workout of state.workouts) for (const exercise of workout.exercises) exercise.muscle = getMuscle(exercise);
  state.exerciseNotes ??= {};
  if (state.exerciseNotes['supported-row'] && !state.exerciseNotes['chest-supported-row']) state.exerciseNotes['chest-supported-row'] = state.exerciseNotes['supported-row'];
  if ((state.routineRevision ?? 0) < 5) {
    // Normalize the current plan only. Finished-session snapshots retain their original series.
    for (const workout of state.workouts) for (const exercise of workout.exercises) exercise.sets = 3;
    if (state.active) for (const log of state.active.exercises) log.done = Array.from({ length: 3 }, (_, i) => log.done[i] ?? false);
    const chestWorkout = state.workouts.find(w => w.exercises.some(e => e.id === 'bench-press'));
    if (chestWorkout && !chestWorkout.exercises.some(e => e.id === articulatedChestPress.id)) {
      const incline = chestWorkout.exercises.findIndex(e => e.id === 'incline-machine');
      const index = (incline >= 0 ? incline : chestWorkout.exercises.findIndex(e => e.id === 'bench-press')) + 1;
      chestWorkout.exercises.splice(index, 0, { ...articulatedChestPress });
      if (state.active?.workoutId === chestWorkout.id && !state.active.exercises.some(e => e.exerciseId === articulatedChestPress.id)) {
        state.active.exercises.splice(Math.min(index, state.active.exercises.length), 0, {
          exerciseId: articulatedChestPress.id, name: articulatedChestPress.name, image: articulatedChestPress.image,
          target: articulatedChestPress.target, kind: articulatedChestPress.kind, muscle: 'chest',
          weight: weights[articulatedChestPress.id] ?? 0, done: [false, false, false],
        });
      }
    }
    state.routineRevision = 5;
  }
  if ((state.routineRevision ?? 0) < 6) {
    const legWorkout = state.workouts.find(w => w.exercises.some(e => e.id === 'leg-press'));
    if (legWorkout) {
      legWorkout.exercises = legWorkout.exercises.filter(e => !['romanian-deadlift', 'hanging-knee-raise'].includes(e.id));
      for (const exercise of [declineSitup, militarySitup]) if (!legWorkout.exercises.some(e => e.id === exercise.id)) legWorkout.exercises.push({ ...exercise });
      if (state.active?.workoutId === legWorkout.id) {
        state.active.exercises = state.active.exercises.filter(e => !['romanian-deadlift', 'hanging-knee-raise'].includes(e.exerciseId) || e.done.some(Boolean));
        for (const exercise of [declineSitup, militarySitup]) {
          if (!state.active.exercises.some(e => e.exerciseId === exercise.id)) state.active.exercises.push({ exerciseId: exercise.id, name: exercise.name, image: exercise.image, target: exercise.target, kind: exercise.kind, muscle: 'abs', weight: weights[exercise.id] ?? 0, done: [false, false, false] });
        }
      }
    }
    state.routineRevision = 6;
  }
  if ((state.routineRevision ?? 0) < 7) {
    const workout = state.workouts.find(w => w.id === 'd');
    if (workout) {
      workout.exercises = workout.exercises.filter(e => e.id !== 'shoulder-press');
      if (!workout.exercises.some(e => e.id === parallelBarDips.id)) workout.exercises.unshift({ ...parallelBarDips });
      if (workout.image === 18) workout.image = 36;
      if (state.active?.workoutId === workout.id) {
        state.active.exercises = state.active.exercises.filter(e => e.exerciseId !== 'shoulder-press' || e.done.some(Boolean));
        if (!state.active.exercises.some(e => e.exerciseId === parallelBarDips.id)) state.active.exercises.unshift({ exerciseId: parallelBarDips.id, name: parallelBarDips.name, image: parallelBarDips.image, target: parallelBarDips.target, kind: parallelBarDips.kind, muscle: 'triceps', weight: weights[parallelBarDips.id] ?? 0, done: [false, false, false] });
      }
    }
    state.routineRevision = 7;
  }
  if ((state.routineRevision ?? 0) < 8) {
    const workout = state.workouts.find(w => w.id === 'e');
    if (workout) {
      if (workout.name === 'Costas, bíceps + calistenia') workout.name = 'Costas + bíceps';
      if (workout.image === 24) workout.image = 31;
      workout.exercises = workout.exercises.filter(e => !['front-lever', 'l-sit'].includes(e.id));
      const source = state.workouts.find(w => w.id === 'b');
      const additions = ['cable-row', 'straight-arm-pulldown'].flatMap(id => { const exercise = source?.exercises.find(e => e.id === id); return exercise ? [{ ...exercise, sets: 3 }] : []; });
      for (const exercise of additions) if (!workout.exercises.some(e => e.id === exercise.id)) {
        const firstBiceps = workout.exercises.findIndex(e => getMuscle(e) === 'biceps');
        workout.exercises.splice(firstBiceps < 0 ? workout.exercises.length : firstBiceps, 0, exercise);
      }
      if (state.active?.workoutId === workout.id) {
        if (state.active.workoutName === 'Costas, bíceps + calistenia') state.active.workoutName = workout.name;
        state.active.exercises = state.active.exercises.filter(e => !['front-lever', 'l-sit'].includes(e.exerciseId) || e.done.some(Boolean));
        for (const exercise of additions) if (!state.active.exercises.some(e => e.exerciseId === exercise.id)) {
          const index = state.active.exercises.findIndex(e => getMuscle(e) === 'biceps');
          state.active.exercises.splice(index < 0 ? state.active.exercises.length : index, 0, { exerciseId: exercise.id, name: exercise.name, image: exercise.image, target: exercise.target, kind: exercise.kind, muscle: getMuscle(exercise), weight: weights[exercise.id] ?? 0, done: [false, false, false] });
        }
      }
    }
    state.routineRevision = 8;
  }
  if ((state.routineRevision ?? 0) < 9) {
    const friday = state.workouts.find(w => w.id === 'e');
    if (friday) friday.image = 36;
    const thursday = state.workouts.find(w => w.id === 'd');
    function groupTriceps<T>(entries: T[], id: (entry: T) => string): T[] {
      const dips = entries.find(e => id(e) === 'parallel-bar-dips');
      if (!dips || !entries.some(e => id(e) === 'bar-pushdown')) return entries;
      const result = entries.filter(e => id(e) !== 'parallel-bar-dips');
      result.splice(result.findIndex(e => id(e) === 'bar-pushdown'), 0, dips);
      return result;
    }
    if (thursday) thursday.exercises = groupTriceps(thursday.exercises, e => e.id);
    if (state.active?.workoutId === 'd') state.active.exercises = groupTriceps(state.active.exercises, e => e.exerciseId);
    state.routineRevision = 9;
  }
  if ((state.routineRevision ?? 0) < 10) {
    for (const workout of state.workouts) for (const exercise of workout.exercises) {
      if (exercise.id === 'overhead-extension' && exercise.name === 'Tríceps acima da cabeça na polia') exercise.name = 'Tríceps francês na polia';
    }
    if (state.active) for (const log of state.active.exercises) {
      if (log.exerciseId === 'overhead-extension' && log.name === 'Tríceps acima da cabeça na polia') log.name = 'Tríceps francês na polia';
    }
    const workout = state.workouts.find(w => w.id === 'a');
    if (workout?.exercises.some(e => e.id === articulatedChestPress.id)) {
      workout.exercises = workout.exercises.filter(e => e.id !== articulatedChestPress.id);
      if (!workout.exercises.some(e => e.id === parallelBarDips.id)) {
        const firstTriceps = workout.exercises.findIndex(e => getMuscle(e) === 'triceps');
        workout.exercises.splice(firstTriceps < 0 ? workout.exercises.length : firstTriceps, 0, { ...parallelBarDips });
      }
      if (state.active?.workoutId === workout.id) {
        state.active.exercises = state.active.exercises.filter(e => e.exerciseId !== articulatedChestPress.id || e.done.some(Boolean));
        if (!state.active.exercises.some(e => e.exerciseId === parallelBarDips.id)) {
          const firstTriceps = state.active.exercises.findIndex(e => getMuscle(e) === 'triceps');
          state.active.exercises.splice(firstTriceps < 0 ? state.active.exercises.length : firstTriceps, 0, {
            exerciseId: parallelBarDips.id, name: parallelBarDips.name, image: parallelBarDips.image,
            target: parallelBarDips.target, kind: parallelBarDips.kind, muscle: 'triceps',
            weight: weights[parallelBarDips.id] ?? 0, done: [false, false, false],
          });
        }
      }
    }
    state.routineRevision = 10;
  }
  if ((state.routineRevision ?? 0) < 11) state.routineRevision = 11;
  if ((state.routineRevision ?? 0) < 12) state.routineRevision = 12;
  // Apply the requested Bruno-only replacements without rewriting session snapshots.
  if (state.brunoPlanRevision !== 1) {
  for (const workout of [...((state.selectedPlan ?? 'original') === 'original' ? state.workouts : []), ...(state.planSnapshots?.original ?? [])]) {
    if (workout.id !== 'c' || workout.day !== 3) continue;
    const replacements = new Map([['decline-situp', horizontalLegPress], ['military-situp', leverSquat]]);
    const hadAbdominals = workout.exercises.some(e => replacements.has(e.id));
    workout.exercises = workout.exercises.flatMap(e => {
      const replacement = replacements.get(e.id);
      if (!replacement) return [e];
      return workout.exercises.some(current => current.id === replacement.id) ? [] : [{ ...replacement }];
    });
    if (hadAbdominals && workout.name === 'Pernas + abdômen') workout.name = 'Pernas';
  }
  }
  if (state.brunoFridayRevision !== 1) {
    for (const workout of [...((state.selectedPlan ?? 'original') === 'original' ? state.workouts : []), ...(state.planSnapshots?.original ?? [])]) {
      if (workout.id !== 'e' || workout.day !== 5) continue;
      workout.exercises = workout.exercises.flatMap(exercise => {
        if (exercise.id !== 'incline-curl') return [exercise];
        return workout.exercises.some(current => current.id === preacherCurl.id) ? [] : [{ ...preacherCurl }];
      });
      if (workout.exercises.some(exercise => exercise.id === preacherCurl.id)) workout.image = preacherCurl.image;
    }
    state.brunoFridayRevision = 1;
  }
  const [firstBrunoAssessment, secondBrunoAssessment, thirdBrunoAssessment] = brunoAssessmentSeeds;
  state.assessments ??= firstBrunoAssessment ? [structuredClone(firstBrunoAssessment)] : [];
  if (state.secondAssessmentRevision !== 1) {
    if (secondBrunoAssessment && !state.assessments.some(a=>a.id===secondBrunoAssessment.id || a.person==='original' && a.date===secondBrunoAssessment.date)) state.assessments.push(structuredClone(secondBrunoAssessment));
    state.secondAssessmentRevision = 1;
  }
  if (state.thirdAssessmentRevision !== 1) {
    if (thirdBrunoAssessment && !state.assessments.some(assessment => assessment.id === thirdBrunoAssessment.id || (assessment.person === thirdBrunoAssessment.person && assessment.date === thirdBrunoAssessment.date))) {
      state.assessments.push(structuredClone(thirdBrunoAssessment));
    }
    state.thirdAssessmentRevision = 1;
  }
  if (state.decemberAssessmentEstimatesRevision !== 1) {
    if (thirdBrunoAssessment) state.assessments = state.assessments.map(assessment =>
      assessment.id === thirdBrunoAssessment.id && assessment.person === 'original' && assessment.date === thirdBrunoAssessment.date
        ? completeDecemberBrunoAssessment(assessment) : assessment);
    state.decemberAssessmentEstimatesRevision = 1;
  }
  return state;
}

/** Apply Bruno's explicitly requested new plan once, without rewriting recorded sessions. */
export function migrateState(original: AppState): AppState {
  const state = migrateLegacyState(original);
  if (state.brunoPlanRevision !== 1) {
    if ((state.selectedPlan ?? 'original') === 'original') state.workouts = structuredClone(initialWorkouts);
    if (state.planSnapshots?.original) state.planSnapshots.original = structuredClone(initialWorkouts);
    state.brunoPlanRevision = 1;
  }
  if (state.brunoHomeRevision !== 1) {
    const plans = [...((state.selectedPlan ?? 'original') === 'original' ? [state.workouts] : []), ...(state.planSnapshots?.original ? [state.planSnapshots.original] : [])];
    for (const plan of plans) if (!plan.some(workout => workout.id === optionalHomeWorkout.id)) plan.push(structuredClone(optionalHomeWorkout));
    state.brunoHomeRevision = 1;
  }
  if (state.brunoSeriesRevision !== 1) {
    for (const plan of [...((state.selectedPlan ?? 'original') === 'original' ? [state.workouts] : []), ...(state.planSnapshots?.original ? [state.planSnapshots.original] : [])]) {
      for (const workout of plan) {
        workout.exercises = workout.exercises.map(exercise => {
          const next = { ...exercise, sets: Math.max(3, exercise.sets) };
          if (next.id === 'incline-machine') {
            next.id = 'incline-dumbbell'; next.name = 'Supino inclinado com halteres'; next.image = 21;
          }
          return next;
        }).filter((exercise, index, entries) => entries.findIndex(e => e.id === exercise.id) === index);
        if (workout.image === 30) workout.image = 21;
      }
    }
    state.brunoSeriesRevision = 1;
  }
  if (state.brunoAdditionsRevision !== 1) {
    for (const plan of [...((state.selectedPlan ?? 'original') === 'original' ? [state.workouts] : []), ...(state.planSnapshots?.original ? [state.planSnapshots.original] : [])]) {
      for (const [workoutId, exercise, beforeId] of [['c', hipAbduction, 'calf-raise'], ['d', declineSitup, 'front-plank'], ['e', ropeCurl, 'cable-lateral-raise']] as const) {
        const workout = plan.find(w => w.id === workoutId);
        if (!workout || workout.exercises.some(e => e.id === exercise.id)) continue;
        const index = workout.exercises.findIndex(e => e.id === beforeId);
        workout.exercises.splice(index < 0 ? workout.exercises.length : index, 0, structuredClone(exercise));
      }
    }
    state.brunoAdditionsRevision = 1;
  }
  if (state.brunoPlankRevision !== 1) {
    for (const plan of [...((state.selectedPlan ?? 'original') === 'original' ? [state.workouts] : []), ...(state.planSnapshots?.original ? [state.planSnapshots.original] : [])]) {
      const monday=plan.find(w=>w.id==='a'), thursday=plan.find(w=>w.id==='d');
      const plank=thursday?.exercises.find(e=>e.id==='front-plank');
      if(monday && thursday && plank){
        if(!monday.exercises.some(e=>e.id==='front-plank'))monday.exercises.push(structuredClone(plank));
        thursday.exercises=thursday.exercises.filter(e=>e.id!=='front-plank');
      }
    }
    state.brunoPlankRevision=1;
  }
  if (state.brunoShoulderPressRevision !== 1) {
    const brunoPlans = [
      ...((state.selectedPlan ?? 'original') === 'original' ? [state.workouts] : []),
      ...(state.planSnapshots?.original ? [state.planSnapshots.original] : []),
    ];
    for (const plan of brunoPlans) {
      const friday = plan.find(workout => workout.id === 'e');
      const lateral = friday?.exercises.findIndex(exercise => exercise.id === 'cable-lateral-raise') ?? -1;
      if (!friday || lateral < 0) continue;
      if (friday.exercises.some(exercise => exercise.id === machineShoulderPress.id)) {
        friday.exercises.splice(lateral, 1);
      } else {
        const { sets, rest } = friday.exercises[lateral];
        friday.exercises[lateral] = { ...machineShoulderPress, sets, rest };
      }
    }
    state.brunoShoulderPressRevision = 1;
  }
  if (state.ivanMachineAbsRevision !== 1) {
    const plans = [...(state.selectedPlan === 'ivan' ? [state.workouts] : []), ...(state.planSnapshots?.ivan ? [state.planSnapshots.ivan] : [])];
    for (const plan of plans) {
      const legs = plan.find(workout => workout.id === 'c');
      if (!legs || legs.exercises.some(exercise => exercise.id === machineAbCrunch.id)) continue;
      const before = legs.exercises.findIndex(exercise => exercise.id === 'roman-chair-extension');
      legs.exercises.splice(before < 0 ? legs.exercises.length : before, 0, { ...machineAbCrunch, sets: 4 });
    }
    state.ivanMachineAbsRevision = 1;
  }
  if (state.ivanOptionalWorkoutRevision !== 1) {
    if (!APP_DEMO) {
      const plans = [state.selectedPlan === 'ivan' ? state.workouts : undefined, state.planSnapshots?.ivan];
      const alternative = createIvanOptionalWorkout();
      for (const workouts of plans) {
        if (workouts && !workouts.some(workout => workout.id === alternative.id)) workouts.push(structuredClone(alternative));
      }
    }
    state.ivanOptionalWorkoutRevision = 1;
  }
  if (state.nickABRevision !== 1) {
    const plans = [...(state.selectedPlan === 'sheet' ? [state.workouts] : []), ...(state.planSnapshots?.sheet ? [state.planSnapshots.sheet] : [])];
    const updated = nickABExercises();
    for (const plan of plans) for (const id of ['a', 'b'] as const) {
      const workout = plan.find(w => w.id === id);
      if (!workout) continue;
      workout.exercises = structuredClone(updated[id]);
      workout.image = id === 'a' ? 21 : 26;
    }
    state.nickABRevision = 1;
  }
  if (state.nickCDERevision !== 1) {
    const plans = [...(state.selectedPlan === 'sheet' ? [state.workouts] : []), ...(state.planSnapshots?.sheet ? [state.planSnapshots.sheet] : [])];
    const updated = nickCDEExercises();
    for (const plan of plans) for (const id of ['c', 'd', 'e'] as const) {
      const workout = plan.find(w => w.id === id);
      if (!workout) continue;
      const seed = createSheetWorkouts().find(w => w.id === id)!;
      workout.exercises = structuredClone(updated[id]);
      workout.image = seed.image;
      if (['Pernas', 'Peito + ombros', 'Abdômen'].includes(workout.name)) workout.name = seed.name;
    }
    state.nickCDERevision = 1;
  }
  state.avatarWallets = Object.fromEntries((['original', 'sheet', 'ivan'] as const).map(person => [person, avatarWallet(state, person)]));
  return state;
}
