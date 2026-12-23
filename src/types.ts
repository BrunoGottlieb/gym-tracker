export type MuscleGroup = 'chest' | 'back' | 'biceps' | 'triceps' | 'shoulders' | 'legs' | 'abs' | 'other';
export type RoutinePlan = 'original' | 'sheet' | 'ivan';
export type HoldSide = 'left' | 'right';
export interface Exercise {
  id: string;
  name: string;
  sets: number;
  target: string;
  kind: 'reps' | 'seconds';
  image: number;
  rest: number;
  muscle?: MuscleGroup;
  instructions?: string;
}
export interface Workout {
  optional?: boolean;
  id: string;
  name: string;
  day: number | null;
  image: number;
  exercises: Exercise[];
}
export interface ExerciseLog {
  exerciseId: string;
  name: string;
  image: number;
  target: string;
  kind: 'reps' | 'seconds';
  weight: number;
  done: boolean[];
  xpBoost?: true;
  plannedSets?: number;
  plannedMuscle?: MuscleGroup;
  seconds?: (number | null)[];
  secondsBySide?: Record<HoldSide, (number | null)[]>;
  holdStartedAt?: number;
  holdSide?: HoldSide;
  extra?: true;
  swappedFrom?: string;
  muscle?: MuscleGroup;
  instructions?: string;
}
export interface Session {
  xpRules?: 2;
  id: string;
  workoutId: string;
  workoutName: string;
  person?: RoutinePlan;
  startedAt: number;
  finishedAt?: number;
  exercises: ExerciseLog[];
}
export interface RestTimer {
  duration: number;
  remaining: number;
  endAt: number | null;
  exercise: string;
  started: boolean;
}
export interface Preferences {
  weeklyGoals?: Partial<Record<RoutinePlan, number>>;
  exerciseOrder?: Partial<Record<RoutinePlan, 'plan' | 'completion'>>;
  rewardAuras?: Partial<Record<RoutinePlan, import('./gamification').RewardAura>>;
  profileTitles?: Partial<Record<RoutinePlan, import('./profileTitles').ProfileTitleId | null>>;
  savedOutfits?: Partial<Record<RoutinePlan, import('./savedOutfits').SavedOutfit[]>>;
  haptics?: boolean;
  celebrationTheme?: import('./celebrationThemes').CelebrationTheme;
  autoRest: boolean;
  sound: boolean;
  restDuration: number;
}
export interface AppState {
  nickCDERevision?: 1;
  nickABRevision?: 1;
  ivanMachineAbsRevision?: 1;
  ivanOptionalWorkoutRevision?: 1;
  avatarChangedAt?: Partial<Record<RoutinePlan, number>>;
  avatarWallets?: Partial<Record<RoutinePlan, import('./avatars').AvatarWallet>>;
  avatars?: Partial<Record<RoutinePlan, import('./avatars').AvatarConfig>>;
  assessments?: import('./assessments').BodyAssessment[];
  secondAssessmentRevision?: 1;
  thirdAssessmentRevision?: 1;
  decemberAssessmentEstimatesRevision?: 1;
  version: 1;
  selectedPlan?: RoutinePlan;
  planSnapshots?: Partial<Record<RoutinePlan, Workout[]>>;
  workouts: Workout[];
  weights: Record<string, number>;
  active: Session | null;
  history: Session[];
  timer: RestTimer;
  preferences: Preferences;
  routineRevision?: number;
  brunoFridayRevision?: 1;
  brunoPlanRevision?: 1;
  brunoHomeRevision?: 1;
  brunoSeriesRevision?: 1;
  brunoAdditionsRevision?: 1;
  brunoPlankRevision?: 1;
  brunoShoulderPressRevision?: 1;
  exerciseNotes?: Record<string, string>;
}
