/** Existing two-frame demonstrations, shared by every profile and workout. */
export const animatedExercises: Record<string, number> = {
  'reverse-cable-curl': 76, 'standing-reverse-cable-wrist-curl': 77, 'decline-machine-chest-press': 78,
  'horizontal-leg-press': 65, 'straight-arm-pulldown': 9,
  'incline-curl': 28, 'romanian-deadlift': 15,
  'machine-ab-crunch': 69, 'ab-wheel-rollout': 70,
  'bench-press': 0, 'incline-dumbbell': 21, 'pec-deck': 2, 'parallel-bar-dips': 36,
  'rope-pushdown': 3, 'bar-pushdown': 23, 'front-plank': 54,
  'assisted-pullup': 68, 'chest-supported-row': 31, 'machine-row': 8, 'preacher-curl': 10,
  'rope-curl': 32, 'face-pull': 67, 'lever-squat': 66, 'leg-press': 12,
  'leg-extension': 13, 'leg-curl': 14, 'lying-leg-curl': 56, 'hip-abduction': 64,
  'calf-raise': 16, 'military-situp': 35, 'cable-curl': 29, 'cable-lateral-raise': 59,
  'shoulder-press': 18, 'tuck-front-lever': 24, 'hanging-leg-raise': 49,
  'decline-situp': 34, 'cable-row': 7, pushup: 45, 'incline-machine': 30,
  'vertical-chest-press': 46, crossover: 22, 'dumbbell-shoulder-press': 47,
  'front-raise': 48, 'lateral-raise': 19,
  'lat-pulldown': 26, 'alternating-curl': 39, 'reverse-fly': 20,
  'hammer-curl': 11, 'machine-triceps': 58,
  'smith-squat': 63, 'hip-thrust': 60, 'roman-chair-extension': 61,
  deadlift: 62, 'machine-preacher-curl': 38,
  'bent-over-row': 37, 'linear-hack-squat': 40, 'walking-lunge': 41,
  'articulated-chest-press': 33, 'overhead-extension': 4, pullup: 6,
  'wall-sit': 42, 'leg-press-calf-raise': 43, 'bulgarian-split-squat': 44,
  'oblique-crunch': 50, 'side-plank': 51, 'weighted-crunch': 52,
  'legs-up-crunch': 53, 'cable-crunch': 55,
  'triangle-pulldown': 26, 'unilateral-row': 27, 'infra-crunch': 17,
  'sumo-deadlift': 62, 'standing-calf-raise': 16,
  'cable-reverse-fly': 20, 'dumbbell-overhead-triceps': 4, 'bench-dips': 36, 'ez-bar-curl': 57,
  'barbell-shoulder-press': 71, 'rope-front-raise': 72, 'machine-lateral-raise': 73,
  'decline-reverse-crunch': 74, 'standing-cable-oblique': 75,
};
// Earlier catalog names depict the same movement. Preserve their distinct saved
// identities, loads and selected image numbers while reusing the demonstration.
const aliases: Record<string, { image: number; animation: string }> = {
  'supported-row': { image: 31, animation: 'chest-supported-row' },
  'machine-chest-press': { image: 1, animation: 'vertical-chest-press' },
  'straight-bar-cable-curl': { image: 57, animation: 'cable-curl' },
};
export function sharedExerciseMotionId(id: string | undefined, image: number) {
  if (!id) return undefined;
  if (animatedExercises[id] === image) return id;
  return aliases[id]?.image === image ? aliases[id].animation : undefined;
}
export function exerciseMotionId(_plan: string | undefined, _workout: string, id: string, image: number) {
  return sharedExerciseMotionId(id, image);
}
// These variants await their own illustrations. Remove an ID when its artwork is ready.
const pendingIllustrations = new Set<string>();
export function exerciseIllustrationUrl(id: string | undefined, image: number) {
  if (id && pendingIllustrations.has(id)) return `${import.meta.env.BASE_URL}images/under-construction.svg`;

  const animation = sharedExerciseMotionId(id, image);
  return `${import.meta.env.BASE_URL}images/${animation ? `motion/${animation}-1` : `exercise-${image}`}.webp`;
}
const croppedCovers = new Set(['linear-hack-squat', 'bench-press', 'assisted-pullup', 'lever-squat', 'incline-dumbbell', 'preacher-curl', 'tuck-front-lever', 'dumbbell-shoulder-press']);
export function workoutCoverUrl(_plan: string | undefined, _workout: string, image: number) {
  const animation = Object.keys(animatedExercises).find(id => !['triangle-pulldown', 'unilateral-row', 'infra-crunch', 'sumo-deadlift', 'standing-calf-raise', 'cable-reverse-fly', 'dumbbell-overhead-triceps', 'bench-dips', 'ez-bar-curl'].includes(id) && animatedExercises[id] === image)
    ?? Object.values(aliases).find(entry => entry.image === image)?.animation;
  return `${import.meta.env.BASE_URL}images/${animation ? croppedCovers.has(animation) ? `motion/covers/${animation}` : `motion/${animation}-1` : `exercise-${image}`}.webp`;
}
