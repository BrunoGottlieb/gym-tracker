import { articulatedChestPress, declineSitup, machineShoulderPress, militarySitup, initialWorkouts, legacyWorkouts } from './data';
import { canonicalExerciseId, muscleLabels } from './catalog';
import type { Exercise, MuscleGroup } from './types';
import { machineAbCrunch, abWheelRollout } from './abdominalExercises';

export interface ExercisePreset extends Exercise { aliases?: string[] }
const preset = (id: string, name: string, image: number, muscle: MuscleGroup, aliases: string[] = [], target = '8–12', kind: Exercise['kind'] = 'reps'): ExercisePreset =>
  ({ id, name, image, muscle, aliases, target, kind, sets: 3, rest: 90 });
const additions: ExercisePreset[] = [
  preset('reverse-cable-curl', 'Rosca direta pronada na polia', 76, 'biceps', ['Rosca com pegada pronada no cabo']),
  preset('standing-reverse-cable-wrist-curl', 'Flexão de punho pronada na polia em pé', 77, 'other', ['Antebraço', 'Flexão de punho na polia']),
  preset('decline-machine-chest-press', 'Supino declinado articulado', 78, 'chest'),
  preset('barbell-shoulder-press', 'Desenvolvimento com barra', 71, 'shoulders', ['Desenvolvimento militar com barra']),
  preset('rope-front-raise', 'Elevação frontal com corda na polia', 72, 'shoulders'),
  preset('machine-lateral-raise', 'Elevação lateral na máquina', 73, 'shoulders'),
  preset('decline-reverse-crunch', 'Abdominal infra no banco declinado', 74, 'abs', [], '10–15'),
  preset('standing-cable-oblique', 'Abdominal oblíquo em pé na polia', 75, 'abs', ['Inclinação lateral na polia'], '10–15 cada lado'),
  { ...machineAbCrunch, aliases: ['Crunch na máquina', 'Abdominal sentado na máquina'] },
  { ...abWheelRollout, aliases: ['Roda abdominal', 'Ab wheel', 'Rollout'] },
  preset('sumo-deadlift', 'Levantamento terra sumô', 62, 'legs'),
  preset('standing-calf-raise', 'Panturrilha vertical na máquina', 16, 'legs'),
  preset('cable-reverse-fly', 'Crucifixo inverso no crossover', 20, 'shoulders'),
  preset('ez-bar-curl', 'Rosca direta com barra W', 57, 'biceps'),
  preset('dumbbell-overhead-triceps', 'Tríceps francês com halter', 4, 'triceps'),
  preset('bench-dips', 'Tríceps no banco', 36, 'triceps'),
  preset('triangle-pulldown', 'Puxada com triângulo', 26, 'back', ['Puxada neutra na polia']),
  preset('unilateral-row', 'Remada unilateral com halter', 27, 'back', ['Remada unilateral']),
  preset('infra-crunch', 'Abdominal infra', 17, 'abs', ['Elevação de pernas no solo']),
  preset('incline-curl', 'Rosca inclinada com halteres', 28, 'biceps'),
  { ...declineSitup }, { ...militarySitup },
  preset('machine-chest-press', 'Supino na máquina', 1, 'chest'),
  preset('machine-row', 'Remada na máquina', 8, 'back'),
  { ...machineShoulderPress },
  preset('hammer-curl', 'Rosca martelo com halteres', 11, 'biceps'),
  preset('romanian-deadlift', 'Stiff', 15, 'legs'),
  preset('machine-triceps', 'Tríceps na máquina', 58, 'triceps'),
  preset('cable-lateral-raise', 'Elevação lateral unilateral na polia', 59, 'shoulders'),
  preset('hip-thrust', 'Elevação pélvica com barra', 60, 'legs'),
  preset('roman-chair-extension', 'Extensão lombar no banco romano', 61, 'back'),
  preset('deadlift', 'Levantamento terra com barra', 62, 'legs'),
  preset('smith-squat', 'Agachamento no Smith', 63, 'legs'),
  preset('hip-abduction', 'Cadeira abdutora', 64, 'legs'),
  { ...articulatedChestPress },
  preset('pullup', 'Barra fixa', 6, 'back', ['Puxada na barra fixa'], '6–10'),
  preset('bent-over-row', 'Remada curvada com barra', 37, 'back'),
  preset('machine-preacher-curl', 'Rosca Scott na máquina', 38, 'biceps', ['Rosca Scott no aparelho']),
  preset('alternating-curl', 'Rosca alternada com halteres', 39, 'biceps'),
  preset('linear-hack-squat', 'Hack linear', 40, 'legs', ['Agachamento hack']),
  preset('walking-lunge', 'Passada (walking lunges)', 41, 'legs', ['Avanço', 'Walking lunges'], '10 cada lado'),
  preset('wall-sit', 'Agachamento isométrico', 42, 'legs', ['Wall sit'], '30–45', 'seconds'),
  preset('leg-press-calf-raise', 'Panturrilha no leg press 45°', 43, 'legs', [], '12–20'),
  preset('bulgarian-split-squat', 'Agachamento búlgaro', 44, 'legs', [], '8–12 cada lado'),
  preset('pushup', 'Flexão de braços', 45, 'chest', ['Apoio', 'Push-up'], '8–15'),
  preset('vertical-chest-press', 'Supino vertical no aparelho', 46, 'chest'),
  preset('dumbbell-shoulder-press', 'Desenvolvimento com halteres', 47, 'shoulders'),
  preset('front-raise', 'Elevação frontal com halteres', 48, 'shoulders', [], '10–15'),
  preset('hanging-leg-raise', 'Elevação de pernas na barra fixa', 49, 'abs', ['Abdominal elevação de perna na barra fixa'], '10–15'),
  preset('oblique-crunch', 'Abdominal oblíquo unilateral', 50, 'abs', [], '10–15 cada lado'),
  preset('side-plank', 'Prancha lateral', 51, 'abs', [], '20–40', 'seconds'),
  preset('weighted-crunch', 'Abdominal supra com anilha', 52, 'abs', [], '10–15'),
  preset('legs-up-crunch', 'Abdominal supra com pernas a 90°', 53, 'abs', [], '10–15'),
  preset('front-plank', 'Prancha frontal', 54, 'abs', ['Plank'], '30–45', 'seconds'),
  preset('cable-crunch', 'Abdominal supra no cabo', 55, 'abs', ['Abdominal na polia'], '10–15'),
  preset('lying-leg-curl', 'Mesa flexora (banco flexor)', 56, 'legs', ['Flexora deitada'], '10–15'),
  preset('straight-bar-cable-curl', 'Rosca direta com barra reta na polia', 57, 'biceps', ['Rosca direta com barra reta no crossover', 'Cross over']),
];
const aliases: Record<string, string[]> = {
  'pec-deck': ['Pectoral fly', 'Voador', 'Peck deck'],
  'lat-pulldown': ['Pulley frente', 'Puxada na frente'],
  'chest-supported-row': ['Remada articulada Hammer'],
  'machine-row': ['Remada no aparelho'],
  'leg-extension': ['Banco extensor'],
  'bar-pushdown': ['Tríceps pulley', 'Tríceps crossover'],
  'overhead-extension': ['Tríceps francês com corda', 'Tríceps acima da cabeça'],
};
const byId = new Map<string, ExercisePreset>();
for (const exercise of [...legacyWorkouts.flatMap(workout => workout.exercises), ...initialWorkouts.flatMap(workout => workout.exercises), ...additions]) {
  const id = canonicalExerciseId(exercise.id);
  byId.set(id, { ...exercise, id, sets: 3, aliases: [...(aliases[id] ?? []), ...((exercise as ExercisePreset).aliases ?? [])] });
}
export const exerciseLibrary = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
export function searchExercises(query: string): ExercisePreset[] {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return exerciseLibrary.filter(exercise => {
    const text = normalize([exercise.name, muscleLabels[exercise.muscle ?? 'other'], ...(exercise.aliases ?? [])].join(' '));
    return terms.every(term => text.includes(term));
  });
}
/** Copy only workout fields so a selection never modifies the shared catalog. */
export function copyPreset(preset: ExercisePreset): Exercise {
  const { id, name, image, muscle, target, kind, sets, rest } = preset;
  return { id, name, image, muscle, target, kind, sets, rest };
}
