import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarDays, Check, ChevronRight, CircleCheck, CloudOff, Download, Dumbbell, History, Leaf, LayoutGrid, LoaderCircle, MoreHorizontal, Pause, Pencil, Play, Plus, RotateCcw, Settings, ShieldCheck, Timer, Trash2, TrendingUp, Upload, UserRound, X, ZoomIn, ZoomOut, Zap } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { AppNews, newsPages, seenNews } from './AppNews';
import { recordHold, addSessionExercise, hasRecordedHold, holdSides, holdSideLabels, swapSessionExercise, editHistorySession, toggleSeriesCompletion, addSessionSet, removeSessionSet, MAX_SESSION_SETS, beginWorkout, createSession, finishSession, formatTime, getProgress, getWorkoutGoalProgress, createBackup, parseBackup, timerSeconds } from './domain';
import { loadState, resetSandboxState, saveState } from './storage';
import { APP_DEMO, APP_SANDBOX, DEMO_RANKING_KEY, squatRecordKey } from './appSandbox';
import type { AppState, Exercise, ExerciseLog, HoldSide, MuscleGroup, RoutinePlan, Session, Workout } from './types';
import { canonicalExerciseId, getMuscle, imageNames, muscleLabels, snapshotExercise } from './catalog';
import { planLabels, selectRoutinePlan } from './routinePlans';
import { copyPreset } from './exerciseLibrary';
import { isBiSetDivider } from './exerciseCombinations';
import { BodyAssessments } from './BodyAssessments';
import { HoldRecorder } from './HoldRecorder';
import { SquatGame } from './SquatGame';
import { SquatLeaderboard, SquatRecordNotice } from './SquatLeaderboard';
import { useSquatLeaderboard } from './useSquatLeaderboard';
import { CloudBackupPanel } from './CloudBackup';
import { ExercisePicker } from './ExercisePicker';
import { ExerciseMotion, exerciseMotionId, sharedExerciseMotionId, workoutCoverUrl } from './ExerciseMotion';
import { HistoryEditor } from './HistoryEditor';
import { FinishWorkoutForm } from './FinishWorkoutForm';
import { MuscleBadge } from './components';
import { Progression } from './ProgressionView';
import { loadPoints } from './progression';
import { StreakBadge, StreakSettings } from './StreakPanel';
import { TeamCamp } from './TeamCamp';
import { StreakCelebration } from './StreakCelebration';
import { CelebrationSettings } from './CelebrationSettings';
import { useCloudStreaks } from './useCloudStreaks';
import { WeeklyMuscleSummary, WeeklyMuscleVolumeDetails, WeeklyCompletedChart, WorkoutMuscleSummary, WorkoutSeriesSummary } from './TrainingOverview';
import { DayMarkers, TrainingCalendar } from './TrainingCalendar';
import { streakDate } from './streaks';
import { localDateKey, sessionsOnDate, sessionsThisWeek } from './calendar';
import { holidayName } from './holidays';
import { AvatarArt } from './AvatarArt';
import { WeeklyReview } from './WeeklyReview';
import { AvatarProfile, AvatarTeam } from './AvatarProfile';
import { settleRoulette, type RoulettePick, type RouletteStake } from './roulette';
import { profileAvatar, buyAvatarOutfit, type AvatarConfig } from './avatars';
import { useTeamProfiles } from './useTeamProfiles';
import { selectProfileTitle } from './profileTitles';
import { deleteOutfit, equipSavedOutfit, saveCurrentOutfit } from './savedOutfits';
import { useAvatarSandbox } from './useAvatarSandbox';
import { ProfileGate } from './ProfileGate';
import { YearRecap } from './YearRecap';
import { readSandboxProfile } from './sandboxCloudRead';
import { PinEntry } from './PinEntry';
import { verifyProfilePin } from './profileAccess';
import { exerciseIllustrationUrl } from './motionCatalog';
import { XP_PER_SET, equippedAura, exerciseXP, levelProgress, personalXP, sessionXP, workoutResult, type RewardAura, type WorkoutResult } from './gamification';
import { GamificationDashboard, GamificationSettings, RestDayNote, SessionXP, WorkoutResults, XPFeedback, type XPFeedbackData } from './GamificationPanel';

const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const newsStorageKey = 'gym-tracker.news-seen.v1';
const profileSelectedKey = `gym-tracker.profile-selected.v1${APP_SANDBOX ? '.sandbox' : ''}`;
const imageUrl = (image: number, id?: string) => exerciseIllustrationUrl(id, image);
type View = 'weekly' | 'home' | 'workout' | 'history' | 'settings' | 'progress' | 'profile';
type SetAdjustment = { exerciseId: string; change: 1 | -1 };
const adjustSession = (state: AppState, action: SetAdjustment) => action.change === 1 ? addSessionSet(state, action.exerciseId) : removeSessionSet(state, action.exerciseId);
type DialogState = { type: 'weekly-volume'; muscle: MuscleGroup } | { type: 'workout-result'; result: WorkoutResult } | { type: 'muscle'; muscle: MuscleGroup } | { type: 'streak' } | { type: 'edit-history'; session: Session } | { type: 'plan'; plan: RoutinePlan } | { type: 'extra'; workout: Workout } | { type: 'switch'; workout: Workout; extraExercise?: Exercise; firstSet?: { exerciseId: string; index: number }; setAdjustment?: SetAdjustment } | { type: 'finish' } | { type: 'discard' } | { type: 'timer' } | { type: 'edit'; workout: Workout } | { type: 'import'; data: AppState } | { type: 'detail'; session: Session } | { type: 'day'; date: string } | null;

function Modal({ title, onClose, children, wide = false, className = '' }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => { if (dialog.open) dialog.close(); }; }, []);
  return <dialog ref={ref} className={`modal ${wide ? 'modal-wide' : ''} ${className}`} onCancel={event => { event.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }} aria-label={title}>
    <div className="modal-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Fechar"><X size={21} /></button></div>{children}
  </dialog>;
}

function SandboxProfileImport({ onClose, onLoad }: { onClose: () => void; onLoad: (state: AppState, updatedAt: string | null) => Promise<void> }) {
  const [person, setPerson] = useState<RoutinePlan>('original');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  return <Modal title="Carregar perfil no sandbox" onClose={onClose}><p className="subtle">Carregue uma cópia do backup mais recente para conferir treinos, histórico, avatar e demais dados. A cópia de teste atual será substituída.</p><form onSubmit={event => { event.preventDefault(); if (busy) return; setBusy(true); setFailure(''); void readSandboxProfile(person, pin).then(result => onLoad(result.state, result.updatedAt)).catch(error => setFailure(error instanceof Error ? error.message : 'Não foi possível carregar o perfil.')).finally(() => setBusy(false)); }}>
    <label className="form-field">Perfil<select value={person} onChange={event => { setPerson(event.target.value as RoutinePlan); setPin(''); setFailure(''); }}>{(['original', 'sheet', 'ivan'] as const).map(value => <option key={value} value={value}>{planLabels[value]}</option>)}</select></label>
    <label className="form-field">PIN do perfil<input type="password" inputMode="numeric" autoComplete="off" value={pin} maxLength={4} onChange={event => { setPin(event.target.value.replace(/\D/g, '').slice(0, 4)); setFailure(''); }} /></label>
    {failure && <p className="error-text" role="alert">{failure}</p>}<div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy || pin.length !== 4}>{busy ? 'Carregando…' : 'Carregar cópia'}</button></div>
  </form></Modal>;
}

function ImagePreview({ image, title, motion, note, onNote, onClose }: { image: number; title: string; motion?: string; note?: string; onNote?: (note: string) => void; onClose: () => void }) {
  const [zoom, setZoom] = useState(false);
  return <Modal title={title} onClose={onClose} wide><div className={`image-preview-viewport ${zoom ? 'zoomed' : ''}`}>{motion ? <ExerciseMotion key={motion} id={motion} image={image} title={title} controls /> : <img src={imageUrl(image)} alt={`Ilustração ampliada de ${title}`} />}</div><button className="secondary full-width zoom-control" onClick={() => setZoom(v => !v)}>{zoom ? <ZoomOut size={17} /> : <ZoomIn size={17} />}{zoom ? 'Ajustar à tela' : 'Ampliar mais'}</button>{zoom && <p className="subtle">Role a imagem para ver os detalhes.</p>}{onNote && <label className="form-field exercise-note">Minha regulagem / observação<textarea maxLength={1000} value={note ?? ''} onChange={e => onNote(e.target.value)} placeholder="Ex.: banco na posição 3, pegada neutra…" rows={3} /><span className="subtle">Salva automaticamente para os próximos treinos.</span></label>}</Modal>;
}

function ExerciseRow({ exercise, log, motion, previous, onWeight, onToggle, onAddSet, onRemoveSet, onRest, onPreview, onProgress, onSwap, onHoldStart, onHoldSave }: { exercise: Exercise; log: ExerciseLog; onSwap: () => void; onHoldStart: (side?: HoldSide) => void; onHoldSave: (index: number, seconds: number, side?: HoldSide) => void; motion?: string; previous?: ExerciseLog; onWeight: (weight: number) => void; onToggle: (index: number) => void; onAddSet: () => void; onRemoveSet: () => void; onRest: () => void; onPreview: () => void; onProgress: () => void }) {
  const [draft, setDraft] = useState(String(log.weight));
  const seriesRef = useRef<HTMLDivElement>(null);
  const previousCount = useRef(log.done.length);
  useEffect(() => { if (log.done.length > previousCount.current) seriesRef.current?.scrollTo({ left: seriesRef.current.scrollWidth, behavior: 'smooth' }); previousCount.current = log.done.length; }, [log.done.length]);
  useEffect(() => { setDraft(String(log.weight)); }, [log.weight]);
  const complete = log.done.every(Boolean);
  const earnedXP = exerciseXP(log);
  const bonusXP = earnedXP.xp - earnedXP.sets * XP_PER_SET;
  function changeWeight(value: string) {
    setDraft(value);
    const parsed = Number(value.replace(',', '.'));
    if (value.trim() && Number.isFinite(parsed) && parsed >= 0 && parsed <= 5000) onWeight(parsed);
  }
  return <article className={`exercise-row ${complete ? 'exercise-complete' : ''} ${log.xpBoost ? 'exercise-xp-boost' : ''} ${log.kind === 'seconds' ? 'has-hold' : ''}`}>
    <button className="exercise-image-button" onClick={onPreview} aria-label={`Ampliar imagem de ${log.name}`}>{motion ? <ExerciseMotion key={motion} id={motion} image={log.image} title={log.name} /> : <img className="exercise-image" src={imageUrl(log.image, log.exerciseId)} alt={`Ilustração de ${log.name}`} />}<span><ZoomIn size={13} /></span></button>
    <div className="exercise-content">
      <div className="exercise-title-row"><h2>{log.name}</h2>{log.xpBoost && <span className="xp-boost-label" title="+5 XP por série, inclusive nas extras"><Zap size={14} fill="currentColor" />XP Boost</span>}{complete && <CircleCheck size={17} className="completion-mark" aria-label="Exercício concluído" />}</div>
      <p className="exercise-target">{log.target} {log.kind === 'seconds' ? 'segundos de sustentação' : 'repetições'}</p>
      <MuscleBadge muscle={getMuscle(exercise)} />
      {log.instructions && <p className="exercise-instructions">{log.instructions}</p>}
      <div className="exercise-controls">
        <label className="weight-label">{log.exerciseId === 'assisted-pullup' ? 'Assistência' : ['tuck-front-lever', 'hanging-leg-raise', 'parallel-bar-dips', 'front-lever', 'l-sit', 'pullup'].includes(log.exerciseId) ? 'Carga extra' : 'Carga'}<span className="weight-input"><input inputMode="decimal" type="text" value={draft} onChange={e => changeWeight(e.target.value)} onBlur={() => setDraft(String(log.weight))} aria-label={`Carga de ${log.name}`} /><span>kg</span></span></label>
        <div className="set-control"><span className="field-caption">Séries</span><div className="series-line"><div className="set-buttons" ref={seriesRef} tabIndex={0} aria-label={`Séries de ${log.name}`}>{log.done.map((done, i) => <button key={i} className={`set-button ${done ? 'is-done' : ''}`} aria-label={`${done ? 'Desmarcar' : 'Concluir'} série ${i + 1} de ${log.name}`} aria-pressed={done} title={`${i >= (log.plannedSets ?? log.done.length) ? "Série extra · " : ""}${10 + (log.xpBoost ? 5 : 0) + (i >= (log.plannedSets ?? log.done.length) ? 5 : 0)} XP ao concluir`} data-extra={i >= (log.plannedSets ?? log.done.length) || undefined} disabled={!!log.holdStartedAt} onClick={() => onToggle(i)}><span>{i + 1}</span>{done && <Check size={13} strokeWidth={2.5} />}</button>)}</div></div><div className="series-actions"><button className="remove-set-button" onClick={onRemoveSet} disabled={log.done.length <= 1 || log.done.every(Boolean) || !!log.holdStartedAt} aria-label={`Remover série de ${log.name}`} title={log.done.every(Boolean) ? "Desmarque uma série antes de removê-la" : "Remover a última série não concluída deste treino"}>−1</button><button className="add-set-button" onClick={onAddSet} disabled={log.done.length >= MAX_SESSION_SETS} aria-label={`Adicionar série de ${log.name}`} title="Adicionar uma série neste treino">+1</button></div></div>
      </div>
      {bonusXP > 0 && <span className="extra-xp-badge">+{bonusXP} XP de bônus{log.xpBoost ? '' : ' nas extras'}</span>}
      <button className="text-button swap-exercise" onClick={onSwap} disabled={log.done.some(Boolean) || !!log.holdStartedAt || hasRecordedHold(log)}>Trocar só hoje</button>{log.extra && <span className="session-extra-badge">Extra desta sessão</span>}{log.swappedFrom && <p className="subtle">Hoje no lugar de {log.swappedFrom}</p>}<div className="exercise-foot"><span>{previous ? `Última carga: ${previous.weight.toLocaleString('pt-BR')} kg` : 'Primeiro registro'}</span><button onClick={onRest} aria-label={`Descansar após ${log.name}`}><Timer size={13} /> {exercise.rest} s</button><button className="exercise-progress-link" onClick={onProgress} aria-label={`Ver evolução de ${log.name}`}><TrendingUp size={13} />Ver evolução</button></div>
    </div>
    <HoldRecorder log={log} onStart={onHoldStart} onSave={onHoldSave} />
  </article>;
}

function WorkoutEditor({ workout, onSave, onClose, flexibleSets = false, minimumSets = 1 }: { minimumSets?: number; flexibleSets?: boolean; workout: Workout; onSave: (workout: Workout) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Workout>(() => structuredClone(workout));
  const [error, setError] = useState('');
  const [pickerTarget, setPickerTarget] = useState<number | 'add' | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (pickerTarget !== null) pickerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, [pickerTarget]);
  function updateExercise(index: number, patch: Partial<Exercise>) { setDraft(v => ({ ...v, exercises: v.exercises.map((e, i) => i === index ? { ...e, ...patch } : e) })); }
  function move(index: number, direction: number) { setPickerTarget(null); setDraft(v => { const exercises = [...v.exercises]; [exercises[index], exercises[index + direction]] = [exercises[index + direction], exercises[index]]; return { ...v, exercises }; }); }
  return <Modal title="Editar treino" onClose={onClose} wide><form onSubmit={e => { e.preventDefault(); if (!draft.name.trim() || draft.exercises.some(ex => !ex.name.trim() || !ex.target.trim())) { setError('Preencha o nome do treino, os exercícios e as metas.'); return; } onSave({ ...draft, name: draft.name.trim(), exercises: draft.exercises.map(ex => ({ ...ex, sets: flexibleSets ? Math.max(minimumSets, ex.sets) : 3, name: ex.name.trim(), target: ex.target.trim() })) }); }}>
    <div className="form-grid"><label className="form-field">Nome do treino<input maxLength={100} required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label><label className="form-field">Dia da semana<select value={draft.day ?? ''} onChange={e => setDraft({ ...draft, day: e.target.value === '' ? null : Number(e.target.value) })}>{draft.optional && <option value="">Qualquer dia</option>}{days.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label></div>
    <label className="toggle-row"><span><strong>Treino opcional</strong><small>{draft.day === null ? 'Escolha um dia da semana para torná-lo fixo.' : 'Não adiciona um dia obrigatório à sequência.'}</small></span><input type="checkbox" checked={!!draft.optional} disabled={draft.day === null} onChange={e => setDraft({ ...draft, optional: e.target.checked })} /></label>
    <p className="subtle editor-note">A ordem abaixo será a ordem do seu treino.</p>
    <div ref={pickerRef}>{pickerTarget !== null && <ExercisePicker key={pickerTarget} exercises={draft.exercises} replacing={pickerTarget === 'add' ? null : pickerTarget} onClose={() => setPickerTarget(null)} onSelect={preset => {
      const exercise = copyPreset(preset);
      setDraft(value => ({ ...value, exercises: pickerTarget === 'add' ? [...value.exercises, exercise] : value.exercises.map((current, index) => index === pickerTarget ? exercise : current) }));
      setPickerTarget(null);
    }} />}</div>
    {draft.exercises.map((ex, index) => <fieldset className="editor-exercise" key={ex.id}>
      <legend>Exercício {index + 1}</legend>
      <div className="editor-main"><img src={imageUrl(ex.image, ex.id)} alt="" /><label className="form-field">Nome<input required maxLength={140} value={ex.name} onChange={e => updateExercise(index, { name: e.target.value })} /></label></div>
      <button type="button" className="text-button choose-preset" onClick={() => setPickerTarget(index)}>Escolher exercício do catálogo</button>
      <div className="form-grid three-columns"><label className="form-field">Séries<input type="number" required min={minimumSets} max={12} readOnly={!flexibleSets} value={flexibleSets ? ex.sets : 3} onChange={e => updateExercise(index, { sets: Math.max(minimumSets, Math.min(12, +e.target.value || minimumSets)) })} title={flexibleSets ? "Séries planejadas para este exercício." : "Três séries iniciais. Use +1 durante o treino para adicionar séries extras."} /></label><label className="form-field">Meta<input required maxLength={30} value={ex.target} onChange={e => updateExercise(index, { target: e.target.value })} /></label><label className="form-field">Tipo<select value={ex.kind} onChange={e => updateExercise(index, { kind: e.target.value as Exercise['kind'] })}><option value="reps">Repetições</option><option value="seconds">Segundos</option></select></label></div>
      <div className="form-grid"><label className="form-field">Descanso (segundos)<input type="number" required min={15} max={600} step={1} value={ex.rest} onChange={e => updateExercise(index, { rest: Math.max(15, Math.min(600, +e.target.value || 15)) })} /></label><label className="form-field">Grupo muscular principal<select value={getMuscle(ex)} onChange={e => updateExercise(index, { muscle: e.target.value as MuscleGroup })}>{Object.entries(muscleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div><label className="form-field editor-image-picker">Ilustração<select value={ex.image} onChange={e => updateExercise(index, { image: +e.target.value })}>{Object.entries(imageNames).sort(([, a], [, b]) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })).map(([image, name]) => <option value={image} key={image}>{name}</option>)}</select></label>
      {flexibleSets && <label className="form-field">Orientações da ficha<textarea rows={2} maxLength={1000} value={ex.instructions ?? ''} onChange={e => updateExercise(index, { instructions: e.target.value })} /></label>}
      <div className="editor-actions"><button type="button" className="icon-button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Mover ${ex.name} para cima`}><ArrowUp size={17} /></button><button type="button" className="icon-button" onClick={() => move(index, 1)} disabled={index === draft.exercises.length - 1} aria-label={`Mover ${ex.name} para baixo`}><ArrowDown size={17} /></button><button type="button" className="text-button danger" disabled={draft.exercises.length === 1} onClick={() => { setPickerTarget(null); setDraft({ ...draft, exercises: draft.exercises.filter((_, i) => i !== index) }); }}><Trash2 size={15} />Remover</button></div>
    </fieldset>)}
    <button type="button" className="secondary full-width" disabled={draft.exercises.length >= 100} onClick={() => setPickerTarget('add')}><Plus size={17} />Adicionar exercício</button>
    <button type="button" className="text-button custom-exercise" disabled={draft.exercises.length >= 100} onClick={() => { setPickerTarget(null); setDraft({ ...draft, exercises: [...draft.exercises, { id: crypto.randomUUID(), name: '', sets: 3, target: '8–12', kind: 'reps', rest: 90, image: 5, muscle: 'other' }] }); }}>Criar exercício personalizado</button>
    {error && <p className="error-text" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancelar</button><button type="submit" className="primary">Salvar alterações</button></div>
  </form></Modal>;
}

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const stateRef = useRef<AppState | null>(null);
  const cloudStreak = useCloudStreaks(state);
  const savedTeam = useTeamProfiles(state);
  const avatarSandbox = useAvatarSandbox(state);
  const team = { ...savedTeam, members: savedTeam.members.map(member => member.current && avatarSandbox.avatar ? { ...member, avatar: avatarSandbox.avatar } : member) };
  const [streakPreview, setStreakPreview] = useState(0);
  const [selfCompletion, setSelfCompletion] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [xpFeedback, setXPFeedback] = useState<XPFeedbackData | null>(null);
  const feedbackSerial = useRef(0);
  const finishLock = useRef(false);
  const queue = useRef(Promise.resolve());
  const revision = useRef(0);
  const [view, setView] = useState<View>('home');
  const [viewedWorkoutId, setViewedWorkoutId] = useState<string | null>(null);
  const [progressTab,setProgressTab] = useState<'loads'|'body'>('loads');
  const [progressExercise, setProgressExercise] = useState('bench-press');
  const [preview, setPreview] = useState<{ image: number; title: string; exerciseId?: string; motion?: string } | null>(null);
  const [swapTarget,setSwapTarget] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [firstLaunch, setFirstLaunch] = useState(() => {
    if (APP_DEMO) return false;
    try { return localStorage.getItem(profileSelectedKey) !== '1'; } catch { return true; }
  });
  const [profileGatePreview, setProfileGatePreview] = useState(false);
  const [sandboxImportOpen, setSandboxImportOpen] = useState(false);
  const [yearRecapOpen, setYearRecapOpen] = useState(false);
  const [planPin, setPlanPin] = useState('');
  const [planPinError, setPlanPinError] = useState('');
  const [planPinBusy, setPlanPinBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [now, setNow] = useState(Date.now());
  const [installPrompt, setInstallPrompt] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const timerEnd = useRef<number | null>(null);
  const [showSquatRanking, setShowSquatRanking] = useState(false);
  const squatLeaderboard = useSquatLeaderboard(state?.selectedPlan ?? 'original', !!state);
  function openSquatRanking() {
    setShowSquatRanking(true);
    void squatLeaderboard.refresh();
  }
  const [squatRest, setSquatRest] = useState({ round: 0, earnedAt: 0, available: false });
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  const [unreadNews] = useState(() => {
    if (APP_SANDBOX || APP_DEMO) return [];
    const seen = new Set(seenNews(newsStorageKey));
    return newsPages.filter(page => !seen.has(page.id));
  });
  const [newsClosed, setNewsClosed] = useState(false);
  const [newsPreview, setNewsPreview] = useState(false);
  const markNewsSeen = useCallback((id: string) => {
    if (APP_SANDBOX || APP_DEMO) return;
    try { localStorage.setItem(newsStorageKey, JSON.stringify([...new Set([...seenNews(newsStorageKey), id])])); }
    catch { /* The panel can still be read if storage is unavailable. */ }
  }, []);
  const showNews = newsPreview || (!newsClosed && unreadNews.length > 0 && !needRefresh && !dialog && !preview);

  useEffect(() => { let mounted = true; loadState().then(value => { if (!mounted) return; stateRef.current = value; setState(value); }).catch(() => { if (mounted) setLoadError('Não foi possível abrir os dados do aparelho. Verifique se o armazenamento do navegador está disponível. Seus dados não foram apagados.'); }); return () => { mounted = false; }; }, []);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); const visibility = () => setNow(Date.now()); document.addEventListener('visibilitychange', visibility); return () => { clearInterval(id); document.removeEventListener('visibilitychange', visibility); }; }, []);
  useEffect(() => { const status = () => setOnline(navigator.onLine); const install = (e: Event) => { e.preventDefault(); setInstallPrompt(e as Event & { prompt: () => Promise<void> }); }; window.addEventListener('online', status); window.addEventListener('offline', status); window.addEventListener('beforeinstallprompt', install); return () => { window.removeEventListener('online', status); window.removeEventListener('offline', status); window.removeEventListener('beforeinstallprompt', install); }; }, []);
  useEffect(() => { if (!notice) return; const id = setTimeout(() => setNotice(''), 4500); return () => clearTimeout(id); }, [notice]);

  useEffect(() => { if (!xpFeedback) return; const id = setTimeout(() => setXPFeedback(null), 2300); return () => clearTimeout(id); }, [xpFeedback]);

  const commit = useCallback((transform: (current: AppState) => AppState, promptCompletion = false) => {
    if (!stateRef.current) return;
    const before = stateRef.current;
    const previous = before.active;
    const next = transform(before);
    stateRef.current = next;
    setState(next);
    const sameSession = !!next.active && previous?.id === next.active.id;
    const changedAt = Date.now();
    const completedSet = promptCompletion && next.active &&
      getProgress(next.active).done > (sameSession && previous ? getProgress(previous).done : 0);
    if (completedSet) {
      setSquatRest(game => ({ round: game.round + 1, earnedAt: changedAt, available: true }));
    } else if (!sameSession || before.timer !== next.timer) {
      setSquatRest(game => {
        const expired = before.timer.endAt !== null && before.timer.endAt > game.earnedAt && before.timer.endAt <= changedAt;
        const stopped = before.timer.started && !next.timer.started && timerSeconds(before.timer, changedAt) > 0;
        return game.available && (!sameSession || expired || stopped) ? { ...game, available: false } : game;
      });
    }
    if (promptCompletion && next.active) {
      const previousSession = previous?.id === next.active.id ? previous : null;
      const previousXP = previousSession ? sessionXP(previousSession, false).xp : 0;
      const earned = sessionXP(next.active, false).xp - previousXP;
      if (earned > 0) {
        const extra = sessionXP(next.active, false).extra - (previousSession ? sessionXP(previousSession, false).extra : 0);
        const exerciseComplete = next.active.exercises.some(log => log.done.every(Boolean) && !previousSession?.exercises.find(old => old.exerciseId === log.exerciseId)?.done.every(Boolean));
        setXPFeedback({ key: ++feedbackSerial.current, xp: earned, extra, exerciseComplete });
        if (next.preferences.haptics !== false) { try { navigator.vibrate?.(extra > 0 ? [25, 40, 25] : 18); } catch { /* Optional browser support. */ } }
      }
      const progress = getProgress(next.active);
      const wasComplete = previous?.id === next.active.id && getProgress(previous).done === getProgress(previous).total;
      if (!wasComplete && progress.total > 0 && progress.done === progress.total) setDialog({ type: 'finish' });
    }
    setSaving(true);
    const currentRevision = ++revision.current;
    queue.current = queue.current.catch(() => {}).then(() => saveState(next)).then(() => { if (currentRevision === revision.current) { setSaving(false); setError(''); } }).catch(() => { setSaving(false); setError('Não foi possível salvar. Mantenha o app aberto e exporte um backup para proteger seus registros.'); });
  }, []);

  async function enterProfile(plan: RoutinePlan, pin: string) {
    const valid = await verifyProfilePin(plan, pin);
    if (!valid) return false;
    if (stateRef.current && (stateRef.current.selectedPlan ?? 'original') !== plan) {
      commit(current => selectRoutinePlan(current, plan));
      setViewedWorkoutId(null);
      navigate('home');
      setNotice(`Ficha selecionada: ${planLabels[plan]}.`);
    }
    try { localStorage.setItem(profileSelectedKey, '1'); } catch { /* This device can still continue for this session. */ }
    setFirstLaunch(false);
    setProfileGatePreview(false);
    return true;
  }

  async function confirmPlanSwitch(plan: RoutinePlan) {
    if (planPin.length !== 4 || planPinBusy) return;
    setPlanPinBusy(true); setPlanPinError('');
    try {
      if (await verifyProfilePin(plan, planPin)) {
        commit(current => selectRoutinePlan(current, plan));
        setViewedWorkoutId(null); navigate('home'); setDialog(null);
        setNotice(`Ficha selecionada: ${planLabels[plan]}.`);
      } else { setPlanPinError('PIN incorreto. Confira os quatro números e tente de novo.'); setPlanPin(''); }
    } catch (caught) { setPlanPinError(caught instanceof Error ? caught.message : 'Não foi possível validar o PIN.'); }
    finally { setPlanPinBusy(false); }
  }

  const remaining = state ? timerSeconds(state.timer, now) : 90;
  useEffect(() => {
    if (!state?.timer.endAt || remaining > 0 || timerEnd.current === state.timer.endAt) return;
    timerEnd.current = state.timer.endAt;
    try { navigator.vibrate?.(180); } catch { /* Vibration is optional and may be unsupported or blocked. */ }
    if (state.preferences.sound) {
      try { const audio = new AudioContext(); const oscillator = audio.createOscillator(); const gain = audio.createGain(); oscillator.connect(gain); gain.connect(audio.destination); gain.gain.setValueAtTime(0.12, audio.currentTime); oscillator.frequency.value = 660; oscillator.start(); oscillator.stop(audio.currentTime + 0.35); oscillator.onended = () => { void audio.close(); }; } catch { /* Audio is optional and may be blocked by the browser. */ }
    }
    setNotice('Descanso concluído. Bora para a próxima série!');
    commit(s => ({ ...s, timer: { ...s.timer, remaining: 0, endAt: null } }));
  }, [remaining, state?.timer.endAt, state?.preferences.sound, commit]);

  async function saveFinishedWorkout(startedAt: number, finishedAt: number) {
    const session = stateRef.current?.active;
    if (!session || finishLock.current) return;
    finishLock.current = true; setFinishing(true);
    try {
      const date = streakDate(finishedAt);
      const latest = date === streakDate() ? await cloudStreak.checkToday() : null;
      if (stateRef.current?.active?.id !== session.id) return;
      const today = streakDate();
      const first = date === today && !!latest && latest.today === today && !latest.dates.some(day => day.date === today) && !cloudStreak.localEvents.some(event => event.completed && event.date === today);
      const before = stateRef.current!;
      const after = finishSession(before, finishedAt, startedAt);
      const saved = after.history.find(record => record.id === session.id);
      if (!saved || after.active) return;
      const result = workoutResult(before, after, saved);
      commit(() => after);
      if (first) setSelfCompletion(session.id);
      navigate('history');
      setXPFeedback(null);
      setDialog({ type: 'workout-result', result });
      setNotice(`Treino registrado em ${new Date(finishedAt).toLocaleDateString('pt-BR')}.`);
    } finally { finishLock.current = false; setFinishing(false); }
  }

  function setWeeklyGoal(goal: number) { commit(s => ({ ...s, preferences: { ...s.preferences, weeklyGoals: { ...s.preferences.weeklyGoals, [s.selectedPlan ?? 'original']: goal } } })); }
  function equipReward(aura: RewardAura) { if (avatarSandbox.enabled) { avatarSandbox.changeAura(aura); return; } commit(s => ({ ...s, preferences: { ...s.preferences, rewardAuras: { ...s.preferences.rewardAuras, [s.selectedPlan ?? 'original']: aura } } })); }
  function openProfile() { navigate('profile'); }
  async function restartDemo() {
    if (!window.confirm('Recomeçar a demonstração e apagar seus registros de teste deste navegador?')) return;
    try {
      await queue.current;
      await resetSandboxState();
      try {
        localStorage.removeItem(DEMO_RANKING_KEY);
        for (const profile of ['original', 'sheet', 'ivan']) localStorage.removeItem(squatRecordKey(profile));
      } catch { /* The demo workout database has already been reset. */ }
      window.location.reload();
    } catch {
      setError('Não foi possível recomeçar a demonstração. Tente novamente.');
    }
  }
  function changeSavedOutfit(action: (s: AppState) => AppState) {
    const current = stateRef.current;
    if (!current) return false;
    const next = action(current);
    if (next === current) return false;
    commit(() => next);
    return true;
  }

  function customizeAvatar(patch: Partial<AvatarConfig>, maxCost: number) {
    if (avatarSandbox.enabled) { avatarSandbox.change(patch); return true; }
    const current = stateRef.current;
    if (!current) return false;
    const next = buyAvatarOutfit(current, patch, { maxCost });
    if (next === current) return false;
    commit(() => next);
    return true;
  }
  function spinRoulette(picks: RoulettePick[], stake: RouletteStake) {
    const current = stateRef.current;
    if (!current) return null;
    const spin = settleRoulette(current, picks, stake);
    if (!spin) return null;
    commit(() => spin.state);
    return spin.result;
  }
  function navigate(next: View) { setView(next); setDialog(null); window.scrollTo({ top: 0, behavior: 'instant' }); }
  function openProgress(exerciseId: string) { setProgressTab('loads'); setProgressExercise(canonicalExerciseId(exerciseId)); navigate('progress'); }
  function openWorkout(workout: Workout) {
    setViewedWorkoutId(workout.id);
    navigate('workout');
  }
  function returnToActive() {
    const workout = stateRef.current?.workouts.find(w => w.id === stateRef.current?.active?.workoutId);
    if (workout) openWorkout(workout);
  }
  function startWorkout(workout: Workout, firstSet?: { exerciseId: string; index: number }, setAdjustment?: SetAdjustment) {
    if (stateRef.current?.active && stateRef.current.active.workoutId !== workout.id) { setDialog({ type: 'switch', workout, firstSet, setAdjustment }); return; }
    setViewedWorkoutId(workout.id);
    navigate('workout');
    commit(s => { const next = beginWorkout(s, workout, firstSet); return setAdjustment ? adjustSession(next, setAdjustment) : next; }, true);
  }
  function startRest(duration: number, exercise = '') {
    timerEnd.current = null;
    commit(s => ({ ...s, timer: { duration, remaining: duration, endAt: Date.now() + duration * 1000, started: true, exercise } }));
    setNow(Date.now());
  }
  function pauseOrResume() {
    if (!state) return;
    if (!state.timer.started || !remaining) { startRest(state.timer.duration, state.timer.exercise); return; }
    commit(s => ({ ...s, timer: { ...s.timer, remaining: timerSeconds(s.timer), endAt: s.timer.endAt ? null : Date.now() + timerSeconds(s.timer) * 1000 } }));
    setNow(Date.now());
  }
  function stopRest() { commit(s => ({ ...s, timer: { ...s.timer, started: false, endAt: null, remaining: s.timer.duration } })); }
  function changeWeight(exerciseId: string, weight: number) { const id = canonicalExerciseId(exerciseId); commit(s => ({ ...s, weights: { ...s.weights, [id]: weight }, active: s.active?.workoutId === viewedWorkoutId ? { ...s.active, exercises: s.active.exercises.map(e => canonicalExerciseId(e.exerciseId) === id ? { ...e, weight } : e) } : s.active })); }
  function toggleSet(exercise: Exercise, index: number) {
    const workout = stateRef.current?.workouts.find(w => w.id === viewedWorkoutId);
    if (!workout) return;
    if (stateRef.current?.active?.workoutId !== workout.id) { startWorkout(workout, { exerciseId: exercise.id, index }); return; }
    commit(s => {
      if (!s.active) return s;
      const wasDone = s.active.exercises.find(e => e.exerciseId === exercise.id)!.done[index];
      const active = { ...s.active, exercises: s.active.exercises.map(e => e.exerciseId === exercise.id ? { ...e, done: toggleSeriesCompletion(e.done, index) } : e) };
      return { ...s, active, timer: !wasDone && s.preferences.autoRest ? { duration: exercise.rest, remaining: exercise.rest, endAt: Date.now() + exercise.rest * 1000, exercise: exercise.name, started: true } : s.timer };
    }, true);
  }
  function adjustSet(exerciseId: string, change: 1 | -1) {
    const workout = stateRef.current?.workouts.find(w => w.id === viewedWorkoutId);
    if (!workout) return;
    if (stateRef.current?.active?.workoutId !== workout.id) { startWorkout(workout, undefined, { exerciseId, change }); return; }
    commit(s => adjustSession(s, { exerciseId, change }), true);
  }
  function exportBackup() {
    if (!state) return;
    const url = URL.createObjectURL(new Blob([createBackup(state)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `gym-tracker-${APP_SANDBOX ? 'sandbox-' : ''}${new Date().toISOString().slice(0, 10)}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setNotice('Backup exportado. Guarde o arquivo em um lugar seguro.');
  }
  async function importBackup(file: File) {
    try { if (file.size > 20 * 1024 * 1024) throw new Error('O arquivo é muito grande. Escolha um backup de até 20 MB.'); setDialog({ type: 'import', data: parseBackup(await file.text()) }); } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível importar este arquivo.'); }
  }

  const themeId = state ? (avatarSandbox.aura ?? equippedAura(state)).id : 'blue';
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>('.app-shell');
    const color = shell ? getComputedStyle(shell).getPropertyValue('--green').trim() : '#4161f3';
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta && color) meta.content = color;
    const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (manifest) {
      const file = themeId === 'blue' ? 'manifest.webmanifest' : `theme-manifest-${themeId}.webmanifest`;
      const url = new URL(file, new URL(import.meta.env.BASE_URL, location.origin));
      if (manifest.href !== url.href) manifest.href = url.href;
    }
  }, [themeId, !!state]);

  if (!state) return <main className="loading-screen"><Dumbbell size={38} /><h1>gym tracker.</h1>{loadError ? <><p role="alert">{loadError}</p><button className="primary" onClick={() => location.reload()}>Tentar novamente</button><label className="secondary">Restaurar backup<input type="file" accept=".json,application/json" hidden onChange={async e => { const file = e.target.files?.[0]; if (!file) return; try { const value = parseBackup(await file.text()); if (!confirm('Restaurar este backup e substituir os dados locais?')) return; await saveState(value); location.reload(); } catch (error) { setLoadError(error instanceof Error ? error.message : 'Falha ao restaurar backup.'); } }} /></label></> : <><LoaderCircle className="spin" size={22} /><p>Abrindo seus treinos…</p></>}</main>;

  const activeAura = avatarSandbox.aura ?? equippedAura(state);
  const daySessions = dialog?.type === 'day' ? sessionsOnDate(state.history, dialog.date) : [];
  const detailProgress = dialog?.type === 'detail' ? getWorkoutGoalProgress(dialog.session) : null;
  const active = state.active;
  const person = state.selectedPlan ?? 'original';
  const avatarLevel = levelProgress(personalXP(state.history, person)).level;
  const selectedWorkout = state.workouts.find(w => w.id === viewedWorkoutId);
  const viewingActive = !!active && selectedWorkout?.id === active.workoutId;
  const displayedSession = viewingActive ? active : selectedWorkout ? createSession(selectedWorkout, state.weights) : null;
  const displayedProgress = displayedSession ? getWorkoutGoalProgress(displayedSession) : { done: 0, total: 0, filled: 0 };
  const exerciseOrder = state.preferences.exerciseOrder?.[person] ?? 'plan';
  const displayedExercises = displayedSession?.exercises ?? [];
  const orderedExercises = exerciseOrder === 'completion'
    ? [...displayedExercises].sort((a, b) => Number(a.done.every(Boolean)) - Number(b.done.every(Boolean)))
    : displayedExercises;
  const progress = active ? getWorkoutGoalProgress(active) : { done: 0, total: 0, filled: 0 };
  const date = new Date(now);
  const day = date.getDay();
  const weeklyPlan = state.workouts.filter(workout => workout.day !== null);
  const workoutToday = weeklyPlan.find(workout => workout.day === day && !workout.optional) ?? weeklyPlan.find(workout => workout.day === day);
  const weeklyRecords = sessionsThisWeek(state.history, now, state.selectedPlan ?? 'original');
  const completedWorkoutIds = new Set(weeklyRecords.filter(session => {
    const { done, total } = getProgress(session);
    return done === total;
  }).map(session => session.workoutId));
  const recordedWorkoutIds = new Set(weeklyRecords.map(session => session.workoutId));
  const weeklyCards = weeklyPlan.filter(workout => recordedWorkoutIds.has(workout.id)).length;
  const isRunning = state.timer.endAt !== null && remaining > 0;
  const isFinished = state.timer.started && remaining === 0;

  const restPanel = (full = false) => <section className={`rest-panel ${full ? 'rest-panel-full' : ''} ${isFinished ? 'rest-finished' : ''}`} aria-label="Temporizador de descanso">
    <div className="rest-main"><div className="rest-label"><Timer size={full ? 25 : 22} /><div><span>{isFinished ? 'Próxima série!' : 'Descanso'}{state.timer.started && !isRunning && !isFinished ? ' · pausado' : ''}</span>{full && state.timer.exercise && <p>{state.timer.exercise}</p>}</div></div><strong className="rest-clock" role="timer" aria-label={`${remaining} segundos restantes`}>{formatTime(remaining)}</strong><button className={isRunning ? 'timer-pause' : 'primary compact'} onClick={pauseOrResume} aria-label={isRunning ? 'Pausar descanso' : 'Iniciar descanso'}>{isRunning ? <Pause size={18} /> : <Play size={15} fill="currentColor" />}<span>{isRunning ? 'Pausar' : state.timer.started && remaining ? 'Retomar' : 'Iniciar'}</span></button></div>
    {(state.timer.started || full) && <div className="rest-options"><div className="rest-presets">{[60, 90, 120, 180].map(duration => <button key={duration} className={state.timer.duration === duration ? 'selected' : ''} onClick={() => { commit(s => ({ ...s, preferences: { ...s.preferences, restDuration: duration }, timer: { ...s.timer, duration, remaining: duration, endAt: isRunning ? Date.now() + duration * 1000 : null, started: isRunning } })); }}>{duration} s</button>)}</div><div className="rest-extra"><button onClick={() => commit(s => { const seconds = Math.min(3600, timerSeconds(s.timer) + 30); return { ...s, timer: { ...s.timer, remaining: seconds, endAt: s.timer.endAt ? Date.now() + seconds * 1000 : null } }; })}>+ 30 s</button><button onClick={() => startRest(state.timer.duration, state.timer.exercise)} aria-label="Reiniciar descanso"><RotateCcw size={14} /></button><button onClick={stopRest}>Encerrar</button></div></div>}
    {!full && <button className="rest-expand" onClick={() => setDialog({ type: 'timer' })} aria-label="Configurar descanso"><MoreHorizontal size={18} /></button>}
  </section>;

  if (!APP_DEMO && (firstLaunch || profileGatePreview)) return <ProfileGate state={state} members={team.members} sandbox={APP_SANDBOX} onChoose={enterProfile} onVisitor={() => { location.assign(`${import.meta.env.BASE_URL}demo/`); }} />;

  return <div className="app-shell" data-aura-theme={activeAura.id}>
    <header className="app-header"><div className="brand-group"><button className="brand" onClick={() => navigate('home')} aria-label="Gym Tracker, início"><Dumbbell size={29} strokeWidth={2.5} /><span>gym tracker<span className="brand-dot">.</span></span></button><StreakBadge cloud={cloudStreak} onClick={() => setDialog({ type: 'streak' })} /></div><div className="header-actions"><span className={`save-status ${error ? 'save-error' : ''}`} title={error || (APP_DEMO ? 'Testes salvos neste navegador' : APP_SANDBOX ? 'Dados de teste isolados neste PC' : 'Dados armazenados neste aparelho')}>{saving ? <LoaderCircle size={14} className="spin" /> : online ? <ShieldCheck size={14} /> : <CloudOff size={14} />}<span>{error ? 'Falha ao salvar' : saving ? 'Salvando…' : APP_DEMO ? 'Teste local' : APP_SANDBOX ? 'Sandbox local' : online ? 'Salvo no aparelho' : 'Modo offline'}</span></span><button className="header-avatar" onClick={() => openProfile()} aria-label={`Abrir perfil de ${planLabels[person]}, nível ${avatarLevel}`}><AvatarArt avatar={avatarSandbox.avatar ?? profileAvatar(state)} portrait /><b>{avatarLevel}</b></button><button className={`icon-button ${view === 'settings' ? 'selected' : ''}`} onClick={() => navigate('settings')} aria-label="Abrir ajustes"><Settings size={21} /></button></div></header>
    {error && <div className="alert error" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Fechar aviso"><X size={17} /></button></div>}
    {APP_DEMO && <aside className="app-sandbox-banner" aria-label="Modo demonstração"><div><strong>Modo demonstração</strong><span>Treine como visitante. Suas alterações ficam neste navegador.</span></div><button type="button" className="text-button" onClick={() => void restartDemo()}>Recomeçar</button></aside>}
    {APP_SANDBOX && !APP_DEMO && <aside className="app-sandbox-banner" aria-label="Sandbox neste PC"><div><strong>Sandbox neste PC</strong><span>Alterações ficam no teste. É possível consultar cópias da nuvem.</span></div><button className="text-button" onClick={async () => { try { await queue.current; const next = await resetSandboxState(); stateRef.current = next; setState(next); setViewedWorkoutId(null); navigate('home'); setNotice('Testes reiniciados a partir de uma cópia dos dados locais reais.'); } catch { setError('Não foi possível reiniciar os testes. Os dados reais foram preservados.'); } }}>Reiniciar testes</button></aside>}
    {needRefresh && <div className="alert app-update-alert" role="status"><span>Uma atualização está pronta. Seu treino está salvo.</span><button type="button" onClick={async () => { try { await queue.current; if (stateRef.current) await saveState(stateRef.current); await updateServiceWorker(true); } catch { setError('Salve seus dados ou exporte um backup antes de atualizar.'); } }}>Atualizar app</button></div>}
    <main className={`main-content ${view === 'workout' ? 'workout-content' : ''}`}>
      {!dialog && !showSquatRanking && <SquatRecordNotice leaderboard={squatLeaderboard} onOpen={openSquatRanking} />}
      {active && !(view === 'workout' && viewingActive) && <button className="resume-banner ongoing-workout-banner" onClick={returnToActive} aria-label={`Retornar ao treino em andamento: ${active.workoutName}`}><span className="resume-icon"><Play size={18} fill="currentColor" /></span><span><strong>Treino em andamento</strong><span>{active.workoutName} · {progress.done}/{progress.total} séries</span><span className="resume-action">Retornar ao treino</span></span><ArrowRight size={20} /></button>}
      {view === 'home' && <>
        <div className="page-heading"><div><span className="eyebrow">NO TEU RITMO</span><h1>Vamos treinar<span className="accent">?</span></h1><p className="subtitle capitalize">{date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><button className="recap-entry" onClick={() => setYearRecapOpen(true)}><span>✦</span><strong>Retrospectiva</strong><small>{date.getFullYear()}</small></button></div>
        <section className="week-summary" aria-label="Resumo da semana"><div className="week-heading"><div><h2>Tua semana</h2><p className="week-total">{weeklyRecords.length} treino{weeklyRecords.length !== 1 ? 's' : ''} registrado{weeklyRecords.length !== 1 ? 's' : ''}</p></div><button className="week-calendar" aria-label="Calendário" onClick={() => navigate('history')}><CalendarDays size={20} /></button></div>
        <div className="week-strip" aria-label="Sua semana">{Array.from({ length: 7 }, (_, i) => { const current = new Date(date); const offset = day; current.setDate(date.getDate() - offset + i); const weekday = current.getDay(), key = localDateKey(current); const today = key === localDateKey(date); const holiday = holidayName(key); const records = sessionsOnDate(state.history, key); const label = `${days[weekday]}, ${current.getDate()}${today ? ', hoje' : ''}${holiday ? ', ' + holiday : ''}${records.length ? ': ' + records.map(s => s.workoutName).join('; ') : ', sem treino registrado'}`; return <button key={i} data-date={key} className={`week-day ${today ? 'today' : ''} ${records.length ? 'trained' : ''} ${holiday ? 'holiday' : ''}`} aria-label={label} title={label} onClick={() => setDialog({ type: 'day', date: key })}><span>{['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'][weekday]}</span><strong>{current.getDate()}</strong>{records.length ? <DayMarkers sessions={records} /> : <span className="week-marker"><span /></span>}</button>; })}</div>
        </section>
        <GamificationDashboard state={state} avatar={avatarSandbox.avatar ?? profileAvatar(state)} now={now} onGoal={setWeeklyGoal} onProfile={() => openProfile()} />
        {(!workoutToday || workoutToday.optional || holidayName(localDateKey(now))) && <RestDayNote flameProtected={cloudStreak.group.restToday} />}
        <button className="weekly-review-link" onClick={() => navigate('weekly')}><TrendingUp size={17} />Ver resumo semanal<ChevronRight size={16} /></button>
        <div className="section-heading"><h2>Seus treinos</h2><span>{weeklyCards ? `${weeklyCards} de ${weeklyPlan.length} feitos nesta semana` : workoutToday ? (workoutToday.optional ? `Opcional hoje: ${workoutToday.name}` : `Sugestão de hoje: ${workoutToday.id.toUpperCase()}`) : 'Você escolhe a ordem'}</span></div>
        <div className="workout-grid">{state.workouts.map(workout => {
          const coverUrl = workoutCoverUrl(state.selectedPlan, workout.id, workout.image);
          const inProgress = active?.workoutId === workout.id;
          const completed = completedWorkoutIds.has(workout.id);
          const partial = !completed && recordedWorkoutIds.has(workout.id);
          const duplicateName = state.workouts.some(other => other.id !== workout.id && other.name === workout.name);
          const statusId = `workout-status-${workout.id}`;
          return <button
            className={`workout-tile ${inProgress ? 'workout-in-progress' : completed ? 'workout-done' : partial ? 'workout-partial' : ''}`}
            key={workout.id} data-workout={workout.id} onClick={() => openWorkout(workout)}
            aria-describedby={inProgress || completed || partial ? statusId : undefined}
            aria-label={`Abrir treino ${workout.name}${duplicateName ? ` (${workout.id.toUpperCase()})` : ''}`}>
            <div className={`workout-cover ${coverUrl.includes('/motion/') ? 'motion-cover' : ''}`}>
              <img src={coverUrl} alt={`Ilustração do treino ${workout.name}`} fetchPriority={workout.day === day ? 'high' : 'auto'} />
              {inProgress ? <span id={statusId} className="today-badge ongoing-badge"><Play size={10} fill="currentColor" />Em andamento</span>
                : completed ? <span id={statusId} className="completed-badge"><Check size={11} />Feito na semana</span>
                : partial ? <span id={statusId} className="completed-badge partial-badge">Parcial na semana</span>
                : (workout.day === day || workout.day === null) && <span className="today-badge">{workout.optional ? 'Opcional' : 'Sugerido'}</span>}
              <span className="cover-arrow"><ArrowRight size={18} /></span>
            </div>
            <div className="workout-caption">
              <span className="workout-letter">{workout.id.length === 1 ? workout.id.toUpperCase() : <Dumbbell size={15} />}</span>
              <div><h3>{workout.name}</h3><p>{workout.day === null ? 'Qualquer dia' : days[workout.day]} <span>·</span> {workout.optional && workout.day !== null && <>Opcional <span>·</span> </>}{workout.exercises.length} exercícios</p></div>
              <ArrowRight size={17} />
            </div>
            {inProgress && <div className="tile-progress"><span>{progress.done}/{progress.total} séries</span><div role="progressbar" aria-label={`Progresso de ${workout.name}`} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.filled} aria-valuetext={`${progress.done} de ${progress.total} séries`}><i style={{ width: `${progress.total ? progress.filled / progress.total * 100 : 0}%` }} /></div></div>}
          </button>;
        })}</div>
        <AvatarTeam team={team} onOpenProfile={openProfile} compact />
        <WeeklyMuscleSummary onSelectVolume={muscle => setDialog({ type: 'weekly-volume', muscle })} workouts={state.workouts} history={state.history} person={person} now={now} onSelect={muscle => setDialog({ type: 'muscle', muscle })} />
        <div className="home-footer"><Leaf size={16} /><p>{workoutToday ? 'Seu ritmo. Uma série de cada vez.' : 'O descanso também faz parte. Seus treinos continuam por aqui.'}</p></div>
      </>}
      {view === 'workout' && displayedSession && selectedWorkout && <>
        <div className="workout-topline"><button className="back-link" onClick={() => navigate('home')}><ArrowLeft size={17} />Meus treinos</button><span className="workout-badge">{selectedWorkout.optional ? (selectedWorkout.id === 'home' ? 'OPCIONAL · EM CASA' : 'TREINO OPCIONAL') : `TREINO ${selectedWorkout.id.toUpperCase()}`}</span></div>
        <div className="page-heading workout-heading"><div><h1>{displayedSession.workoutName}</h1><p className="subtitle">{displayedSession.exercises.length} exercícios <span>·</span> {displayedProgress.total} séries <span>·</span> {viewingActive && active ? `${Math.max(0, Math.floor((now - active.startedAt) / 60000))} min` : 'Visualização do treino'}</p></div>{viewingActive && <button className="icon-button" onClick={() => setDialog({ type: 'discard' })} aria-label="Descartar treino em andamento"><Trash2 size={19} /></button>}</div>
        <WorkoutMuscleSummary exercises={displayedSession.exercises} />
        {viewingActive && <SessionXP session={displayedSession} />}
        {selectedWorkout.optional && <p className="optional-workout-note">{selectedWorkout.day === null ? 'Use este treino no lugar da ficha do dia. A sessão conta para a meta semanal e para a chama.' : 'Treino opcional. A sessão conta para a chama.'}</p>}
        <label className="workout-exercise-order">Ordenar por
          <select aria-label="Ordenar exercícios" value={exerciseOrder} onChange={event => {
            const order = event.currentTarget.value === 'completion' ? 'completion' : 'plan';
            commit(s => ({ ...s, preferences: { ...s.preferences, exerciseOrder: { ...s.preferences.exerciseOrder, [person]: order } } }));
          }}>
            <option value="plan">Ficha</option>
            <option value="completion">Conclusão</option>
          </select>
        </label>
        <div className="progress-caption"><span>{displayedProgress.done >= displayedProgress.total ? 'Meta de séries atingida!' : 'Seu progresso'}</span><span>{displayedProgress.done} de {displayedProgress.total} séries</span></div><div className="progress-track" role="progressbar" aria-label="Progresso do treino" aria-valuenow={displayedProgress.filled} aria-valuetext={`${displayedProgress.done} de ${displayedProgress.total} séries`} aria-valuemin={0} aria-valuemax={displayedProgress.total}><div style={{ width: `${displayedProgress.total ? displayedProgress.filled / displayedProgress.total * 100 : 0}%` }} /></div>
        {displayedSession.exercises.some(log => !log.swappedFrom && !log.extra && !selectedWorkout.exercises.some(e => e.id === log.exerciseId)) && <p className="subtle legacy-session-note">Exercícios já realizados nesta sessão continuam registrados. A rotina atualizada será usada no próximo treino.</p>}
        <div className="exercise-list">{orderedExercises.map((log, index) => { const exercise = selectedWorkout.exercises.find(e => e.id === log.exerciseId) ?? snapshotExercise(log); const latestId = loadPoints(state, log.exerciseId).at(-1)?.sessionId; const previous = state.history.find(s => s.id === latestId)?.exercises.find(e => canonicalExerciseId(e.exerciseId) === canonicalExerciseId(log.exerciseId)); const motion = exerciseMotionId(state.selectedPlan, selectedWorkout.id, log.exerciseId, log.image); return <Fragment key={log.exerciseId}><ExerciseRow onSwap={() => {
 if(stateRef.current?.active && !viewingActive){setNotice('Retorne ao treino em andamento para trocar um exercício.');return;}
 if(!stateRef.current?.active)commit(s=>beginWorkout(s,selectedWorkout));
 setSwapTarget(log.exerciseId);
}} onHoldStart={side => {if(stateRef.current?.active && !viewingActive){setNotice('Retorne ao treino em andamento.');return;} commit(s=>{const next=s.active?s:beginWorkout(s,selectedWorkout);return {...next,active:next.active?{...next.active,exercises:next.active.exercises.map(e=>e.exerciseId===log.exerciseId?{...e,holdStartedAt:Date.now(),holdSide:side}:e)}:null};});}} onHoldSave={(index,seconds,side)=>{if(stateRef.current?.active && !viewingActive){setNotice('Retorne ao treino em andamento.');return;}commit(s=>recordHold(s.active?s:beginWorkout(s,selectedWorkout),log.exerciseId,index,seconds,exercise.rest,Date.now(),side),true);}} motion={motion} exercise={exercise} log={log} previous={previous} onWeight={weight => changeWeight(log.exerciseId, weight)} onToggle={index => toggleSet(exercise, index)} onAddSet={() => adjustSet(log.exerciseId, 1)} onRemoveSet={() => adjustSet(log.exerciseId, -1)} onRest={() => startRest(exercise.rest, exercise.name)} onPreview={() => setPreview({ image: log.image, title: log.name, exerciseId: log.exerciseId, motion })} onProgress={() => openProgress(log.exerciseId)} />{isBiSetDivider(log, orderedExercises[index + 1], displayedExercises) && <div className="bi-set-divider"><span>BI-SET</span></div>}</Fragment>; })}</div>
        <button className="secondary session-extra-button" disabled={displayedSession.exercises.length >= 100} onClick={() => setDialog({ type: 'extra', workout: selectedWorkout })}><Plus size={17} />Adicionar exercício só hoje</button>
        {viewingActive && restPanel()}
        {viewingActive ? <button className="primary finish-button" disabled={!displayedProgress.done} onClick={() => setDialog({ type: 'finish' })}><Check size={18} />Finalizar treino</button> : <button className="primary finish-button" onClick={() => startWorkout(selectedWorkout)}><Play size={18} />Iniciar treino</button>}
        <WorkoutSeriesSummary session={displayedSession} workout={selectedWorkout} />
        <p className="workout-hint">{displayedProgress.done ? 'Pode sair e voltar. Seu treino fica salvo.' : 'Toque no número de uma série para marcar como concluída.'}</p>
      </>}
      {view === 'workout' && !selectedWorkout && <div className="empty-state"><Dumbbell size={42} /><h1>Qual vai ser o treino?</h1><p>Escolha um treino para começar.</p><button className="primary" onClick={() => navigate('home')}>Ver meus treinos</button></div>}
      {view === 'progress' && <><div className="evolution-tabs" role="group" aria-label="Tipo de evolução"><button aria-pressed={progressTab==='loads'} onClick={()=>setProgressTab('loads')}>Cargas</button><button aria-pressed={progressTab==='body'} onClick={()=>setProgressTab('body')}>Avaliações</button></div>{progressTab==='body' ? <BodyAssessments state={state} onChange={assessments=>commit(s=>({...s,assessments}))}/> : <Progression state={state} exerciseId={progressExercise} onSelect={setProgressExercise} onPreview={(image, title, exerciseId) => setPreview({ image, title, exerciseId })} onOpenSession={id => { const session = state.history.find(s => s.id === id); if (session) setDialog({ type: 'detail', session }); }} />}</>}
      {view === 'weekly' && <WeeklyReview key={person} state={state} avatar={team.members.find(member => member.current)?.avatar ?? profileAvatar(state)} now={now} onBack={() => navigate('home')} onSession={session => setDialog({ type: 'detail', session })} />}
      {view === 'history' && <>
        <button className="weekly-review-link" onClick={() => navigate('weekly')}><TrendingUp size={17} />Ver resumo semanal<ChevronRight size={16} /></button>
        <div className="page-heading"><div><span className="eyebrow">UM PASSO DE CADA VEZ</span><h1>Seu histórico<span className="accent">.</span></h1><p className="subtitle">Cada treino conta. Aqui ficam os seus.</p></div><History className="heading-decoration" size={38} strokeWidth={1.4} /></div>
        <TrainingCalendar history={state.history} now={now} onDate={date => setDialog({ type: 'day', date })} />
        <WeeklyCompletedChart history={state.history} workouts={state.workouts} person={state.selectedPlan ?? 'original'} />
        {state.history.length ? <><div className="history-summary"><span><strong>{state.history.length}</strong> {state.history.length === 1 ? 'treino registrado' : 'treinos registrados'}</span><span><strong>{state.history.reduce((n, s) => n + getProgress(s).done, 0)}</strong> séries concluídas</span></div><div className="history-list">{state.history.map(s => <button className="history-row" key={s.id} onClick={() => setDialog({ type: 'detail', session: s })}><span className="history-date"><strong>{new Date(s.finishedAt!).getDate()}</strong><span>{new Date(s.finishedAt!).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span></span><span className="history-copy"><strong>{s.workoutName}</strong><span>{getProgress(s).done}/{getProgress(s).total} séries <span>·</span> {Math.max(1, Math.round((s.finishedAt! - s.startedAt) / 60000))} min</span></span><ChevronRight size={19} /></button>)}</div></> : <div className="empty-state"><div className="empty-illustration"><History size={38} strokeWidth={1.4} /></div><h2>O primeiro é só o começo.</h2><p>Finalize um treino e acompanhe por aqui<br />as cargas e séries que você registrou.</p><button className="primary" onClick={() => navigate('home')}>Escolher um treino<ArrowRight size={17} /></button></div>}
      </>}
      {view === 'profile' && <AvatarProfile state={state} team={team} onChange={customizeAvatar} onRouletteSpin={spinRoulette} onSelectTitle={id => commit(s => selectProfileTitle(s, id))} onSaveOutfit={name => changeSavedOutfit(s => saveCurrentOutfit(s, name))} onEquipOutfit={id => { const equipped = changeSavedOutfit(s => equipSavedOutfit(s, id)); if (equipped) avatarSandbox.reset(); return equipped; }} onDeleteOutfit={id => changeSavedOutfit(s => deleteOutfit(s, id))} sandbox={avatarSandbox.enabled} sandboxAvailable={avatarSandbox.available} onSandbox={avatarSandbox.toggle} onResetSandbox={avatarSandbox.reset} />}
      {view === 'settings' && <>
        <div className="page-heading"><div><span className="eyebrow">DO SEU JEITO</span><h1>Ajustes<span className="accent">.</span></h1><p className="subtitle">O essencial para deixar o treino com a sua cara.</p></div></div>
        <section className="settings-section routine-plan-section"><h2><LayoutGrid size={19} />Escolher ficha de treino</h2><p className="subtle">Cada perfil pede seu PIN quando for aberto neste aparelho. As cargas e o histórico continuam guardados aqui.</p><div className="routine-plan-options">{(['original', 'sheet', 'ivan'] as const).map(plan => <button key={plan} className={`routine-plan-option ${(state.selectedPlan ?? 'original') === plan ? 'selected' : ''}`} aria-pressed={(state.selectedPlan ?? 'original') === plan} disabled={!!active || (state.selectedPlan ?? 'original') === plan} onClick={() => { setPlanPin(''); setPlanPinError(''); setDialog({ type: 'plan', plan }); }}><span><strong>{planLabels[plan]}</strong><small>{APP_DEMO ? 'Ficha fictícia para experimentar.' : plan === 'original' ? 'Sua configuração atual, preservada.' : plan === 'sheet' ? 'Ficha da foto · treinos A, B, C, D e E.' : 'Push, Pull, Legs, Upper e Lower · descanso quinta e domingo.'}</small></span>{(state.selectedPlan ?? 'original') === plan ? <CircleCheck size={21} /> : <ArrowRight size={20} />}</button>)}</div>{active && <p className="subtle">Finalize ou descarte o treino em andamento antes de trocar de ficha.</p>}{!APP_DEMO && <><p className="subtle">Na ficha Ivan, as séries seguem a lista enviada; descanso de 90 s e tempo da prancha são metas editáveis.</p><p className="subtle">Na ficha Nick, séries, metas e combinações seguem a foto. Os dias da semana são sugestões editáveis.</p></>}{APP_SANDBOX && <button className="secondary full-width profile-gate-preview-button" disabled={!!active} onClick={() => setProfileGatePreview(true)}><UserRound size={17} />Prévia da tela de entrada</button>}</section>
        <section className="settings-section"><h2><Timer size={19} />Descanso</h2><label className="toggle-row"><span><strong>Iniciar ao concluir uma série</strong><small>O cronômetro começa com um toque na série.</small></span><input type="checkbox" role="switch" checked={state.preferences.autoRest} onChange={e => commit(s => ({ ...s, preferences: { ...s.preferences, autoRest: e.target.checked } }))} /></label><label className="toggle-row"><span><strong>Aviso sonoro</strong><small>Um toque curto quando o descanso terminar.</small></span><input type="checkbox" role="switch" checked={state.preferences.sound} onChange={e => commit(s => ({ ...s, preferences: { ...s.preferences, sound: e.target.checked } }))} /></label><p className="subtle">O som depende das permissões do navegador. A contagem é retomada ao reabrir o app.</p></section>
        <section className="settings-section"><h2><Dumbbell size={19} />Meus treinos</h2><p className="subtle">Edite nomes, dias, exercícios, séries e metas.</p>{state.workouts.map(w => <div className="settings-workout" key={w.id}><span className="settings-letter">{w.id.length === 1 ? w.id.toUpperCase() : <Dumbbell size={15} />}</span><span><strong>{w.name}</strong><small>{w.day === null ? 'Qualquer dia' : days[w.day]} · {w.exercises.length} exercícios</small></span><button className="icon-button" aria-label={`Editar ${w.name}`} disabled={active?.workoutId === w.id} title={active?.workoutId === w.id ? 'Finalize ou descarte o treino antes de editar.' : 'Editar treino'} onClick={() => setDialog({ type: 'edit', workout: w })}><Pencil size={17} /></button></div>)}{active && <p className="subtle">Finalize ou descarte o treino em andamento para editar sua estrutura.</p>}</section>
        <GamificationSettings sandbox={avatarSandbox.enabled} previewAura={avatarSandbox.aura?.id} state={state} onGoal={setWeeklyGoal} onAura={equipReward} onHaptics={haptics => commit(s => ({ ...s, preferences: { ...s.preferences, haptics } }))} />
        {APP_SANDBOX && !APP_DEMO && <><section className="settings-section"><h2><Download size={19} />Perfil real no sandbox</h2><p className="subtle">Carregue uma cópia do backup de qualquer perfil usando o PIN. As alterações feitas aqui ficam somente no sandbox.</p><button className="secondary" disabled={!!active} onClick={() => setSandboxImportOpen(true)}>Carregar perfil da nuvem</button>{active && <p className="subtle">Finalize ou descarte o treino em andamento antes de carregar outra cópia.</p>}</section><section className="settings-section"><h2>Novidades do app</h2><button className="secondary" type="button" onClick={() => setNewsPreview(true)}>Simular painel de novidades</button></section></>}
        <CelebrationSettings theme={state.preferences.celebrationTheme} onChange={celebrationTheme => commit(current => ({ ...current, preferences: { ...current.preferences, celebrationTheme } }))} onPreview={() => setStreakPreview(value => value + 1)} />
        <StreakSettings key={cloudStreak.code} cloud={cloudStreak} onPreview={() => setStreakPreview(value => value + 1)} />
        <div id="cloud-backup-anchor" /><section className="settings-section"><h2><ShieldCheck size={19} />Seus dados</h2><p className="subtle">Tudo fica salvo neste aparelho, sem cadastro. Limpar os dados do navegador ou trocar de endereço do app pode remover o acesso aos registros. Exporte backups regularmente.</p><div className="backup-actions"><button className="secondary" onClick={exportBackup}><Download size={17} />Exportar backup</button><button className="secondary" onClick={() => importRef.current?.click()}><Upload size={17} />Importar backup</button></div><p className="subtle">A importação substitui os dados atuais após sua confirmação.</p><button className="text-button" onClick={async () => { try { const granted = await navigator.storage?.persist?.(); setNotice(granted ? 'O navegador concedeu proteção extra ao armazenamento.' : 'O navegador decide automaticamente a proteção dos dados. Mantenha seus backups.'); } catch { setNotice('A proteção depende do navegador. Mantenha seus backups.'); } }}><ShieldCheck size={15} />Solicitar proteção do armazenamento</button></section>
        <section className="settings-section"><h2><Download size={19} />Instalar no celular</h2>{installPrompt ? <button className="primary" onClick={async () => { try { await installPrompt.prompt(); setInstallPrompt(null); } catch { setNotice('Use o menu do navegador para instalar o aplicativo.'); } }}>Instalar Gym Tracker</button> : <p className="subtle">No Chrome do Android, abra o menu ⋮ e escolha “Instalar aplicativo” ou “Adicionar à tela inicial”. Depois do primeiro carregamento, o app também funciona offline.</p>}</section>
        <p className="version-label">Gym Tracker · v1.1 · Feito para o seu ritmo.</p>
      </>}
    </main>
    <nav className="bottom-nav" aria-label="Navegação principal"><button className={view === 'home' || view === 'workout' ? 'active' : ''} onClick={() => navigate('home')}><LayoutGrid size={21} /><span>Treinos</span></button><button className={view === 'progress' ? 'active' : ''} onClick={() => navigate('progress')}><TrendingUp size={21} /><span>Evolução</span></button><button className={dialog?.type === 'timer' ? 'active' : ''} onClick={() => setDialog({ type: 'timer' })}><Timer size={22} /><span>{isRunning ? formatTime(remaining) : 'Descanso'}</span>{isRunning && <span className="nav-dot" />}</button><button className={view === 'history' || view === 'weekly' ? 'active' : ''} onClick={() => navigate('history')}><History size={21} /><span>Histórico</span></button><button className={`profile-nav ${view === 'profile' ? 'active' : ''}`} onClick={() => openProfile()}><UserRound size={21} /><span>Perfil</span></button></nav>
    {xpFeedback && dialog?.type !== 'finish' && <XPFeedback feedback={xpFeedback} />}
    {notice && <div className="toast" role="status"><CircleCheck size={18} /><span>{notice}</span></div>}
    <input ref={importRef} type="file" accept=".json,application/json" hidden aria-label="Selecionar arquivo de backup" onChange={e => { const file = e.target.files?.[0]; if (file) void importBackup(file); e.target.value = ''; }} />
    {sandboxImportOpen && <SandboxProfileImport onClose={() => setSandboxImportOpen(false)} onLoad={async (copy, updatedAt) => { commit(() => copy); setViewedWorkoutId(null); setSandboxImportOpen(false); navigate('home'); try { await cloudStreak.readSandboxSnapshot(); setNotice(`Cópia de ${planLabels[copy.selectedPlan ?? 'original']} carregada${updatedAt ? ` · backup de ${new Date(updatedAt).toLocaleDateString('pt-BR')}` : ''}.`); } catch { setNotice('Perfil carregado. Dados da equipe indisponíveis no momento.'); } }} />}
    {dialog?.type === 'muscle' && <Modal title={`${muscleLabels[dialog.muscle]} na sua semana`} onClose={() => setDialog(null)}><div className="muscle-exercise-list">{weeklyPlan.filter(workout => workout.exercises.some(exercise => getMuscle(exercise) === dialog.muscle)).map(workout => <section key={workout.id}><h3>{workout.day === null ? 'Qualquer dia' : days[workout.day]} · {workout.name}</h3>{workout.exercises.filter(exercise => getMuscle(exercise) === dialog.muscle).map(exercise => <button key={exercise.id} onClick={() => openWorkout(workout)} aria-label={`Ver ${exercise.name} em ${workout.day === null ? "qualquer dia" : days[workout.day]}`}><img src={imageUrl(exercise.image, exercise.id)} alt="" /><span><strong>{exercise.name}</strong><small>{exercise.sets} séries · {exercise.target}{exercise.kind === 'seconds' ? ' s' : ' repetições'}</small></span><ChevronRight size={16} /></button>)}</section>)}{!weeklyPlan.some(workout => workout.exercises.some(exercise => getMuscle(exercise) === dialog.muscle)) && <p className="subtle">Nenhum exercício deste grupo na ficha atual.</p>}</div><p className="subtle">Grupo muscular principal de cada exercício.</p></Modal>}
    {dialog?.type === 'streak' && <Modal title="Nosso acampamento." className="camp-modal" onClose={() => setDialog(null)}><TeamCamp cloud={cloudStreak} team={team} state={state} /></Modal>}
    {dialog?.type === 'plan' && <PinEntry name={planLabels[dialog.plan]} value={planPin} onChange={value => { setPlanPin(value); setPlanPinError(''); }} onSubmit={() => void confirmPlanSwitch(dialog.plan)} onBack={() => { setDialog(null); setPlanPin(''); setPlanPinError(''); }} busy={planPinBusy} error={planPinError} sandbox={APP_SANDBOX} />}
    {dialog?.type === 'timer' && <Modal title="Um respiro entre as séries" onClose={() => setDialog(null)}>{restPanel(true)}
      <SquatGame key={`${person}:${squatRest.round}`} person={person} available={squatRest.available} endAt={isRunning ? state.timer.endAt : null}
        onOpenRanking={openSquatRanking} onScore={squatLeaderboard.recordScore} />
      {!showSquatRanking && <SquatRecordNotice leaderboard={squatLeaderboard} onOpen={openSquatRanking} />}
      <label className="toggle-row"><span><strong>Começar automaticamente</strong><small>Ao marcar uma série como concluída.</small></span><input role="switch" type="checkbox" checked={state.preferences.autoRest} onChange={e => commit(s => ({ ...s, preferences: { ...s.preferences, autoRest: e.target.checked } }))} /></label></Modal>}
    {dialog?.type === 'weekly-volume' && <Modal className="weekly-volume-modal" title={`${muscleLabels[dialog.muscle]} nesta semana`} onClose={() => setDialog(null)}><WeeklyMuscleVolumeDetails workouts={state.workouts} history={state.history} person={person} now={now} muscle={dialog.muscle} /></Modal>}
    {dialog?.type === 'workout-result' && <Modal title="Treino registrado!" className="result-modal" onClose={() => setDialog(null)}><WorkoutResults key={dialog.result.session.id} result={dialog.result} avatar={avatarSandbox.avatar ?? profileAvatar(state)} equipped={activeAura.id} onEquip={equipReward} onClose={() => setDialog(null)} /></Modal>}
    {dialog?.type === 'finish' && active && <Modal title={progress.done === progress.total ? 'Treino completo. Mandou bem!' : 'Finalizar treino?'} onClose={() => { if (!finishing) setDialog(null); }}>
      {xpFeedback && <XPFeedback feedback={xpFeedback} inline />}
      <FinishWorkoutForm key={active.id} session={active} saving={finishing} onCancel={() => setDialog(null)} onSave={(start, end) => { void saveFinishedWorkout(start, end); }} />
    </Modal>}
    {showSquatRanking && <Modal title="Ranking" onClose={() => setShowSquatRanking(false)}>
      <SquatLeaderboard person={person} leaderboard={squatLeaderboard} members={team.members} />
    </Modal>}
    {dialog?.type === 'discard' && <Modal title="Descartar este treino?" onClose={() => setDialog(null)}><p className="subtle">As séries marcadas nesta sessão serão descartadas. Suas cargas continuarão salvas para o próximo treino.</p><div className="modal-actions"><button className="secondary" disabled={finishing} onClick={() => setDialog(null)}>Continuar treino</button><button className="danger-button" onClick={() => { commit(s => ({ ...s, active: null, timer: { ...s.timer, started: false, endAt: null, remaining: s.timer.duration } })); navigate('home'); }}>Descartar sessão</button></div></Modal>}
    {dialog?.type === 'switch' && <Modal title="Você já começou um treino" onClose={() => setDialog(null)}><p className="subtle">Seu treino “{active?.workoutName}” está em andamento. Você pode consultar “{dialog.workout.name}” sem interromper o treino atual. Para iniciar este outro treino, finalize o atual ou confirme a troca. As séries não finalizadas do treino atual serão descartadas; as cargas continuam salvas.</p><div className="modal-actions"><button className="secondary" onClick={returnToActive}>Continuar o atual</button><button className="danger-button" onClick={() => { const { workout, firstSet, setAdjustment, extraExercise } = dialog; setViewedWorkoutId(workout.id); navigate('workout'); commit(s => { const next = beginWorkout(s, workout, firstSet); if (extraExercise) return addSessionExercise(next, workout, extraExercise); return setAdjustment ? adjustSession(next, setAdjustment) : next; }, true); }}>Descartar e trocar</button></div></Modal>}
    {dialog?.type === 'edit' && <WorkoutEditor minimumSets={(state.selectedPlan ?? 'original') === 'original' ? 3 : 1} flexibleSets={true} workout={dialog.workout} onClose={() => setDialog(null)} onSave={workout => { commit(s => ({ ...s, workouts: s.workouts.map(w => w.id === workout.id ? workout : w) })); setDialog(null); setNotice('Treino atualizado.'); }} />}
    {dialog?.type === 'day' && <Modal title={new Date(`${dialog.date}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} onClose={() => setDialog(null)}>{holidayName(dialog.date) && <p className="holiday-notice">{holidayName(dialog.date)} · Feriado, a chama está protegida.</p>}{daySessions.length ? daySessions.map(s => { const { done, total } = getWorkoutGoalProgress(s); return <button className="day-session" key={s.id} onClick={() => setDialog({ type: 'detail', session: s })}><span><strong>{s.workoutName}</strong><small>{new Date(s.finishedAt!).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {done} séries feitas · {total} previstas</small></span><ChevronRight size={17} /></button>; }) : <div className="calendar-empty"><CalendarDays size={32} /><p>Nenhum treino registrado neste dia.</p></div>}</Modal>}
    {dialog?.type === 'import' && <Modal title="Restaurar este backup?" onClose={() => setDialog(null)}><p className="subtle">O arquivo contém {dialog.data.workouts.length} treinos e {dialog.data.history.length} sessões de histórico. Ele substituirá todos os registros deste aparelho, incluindo o treino em andamento.</p><button className="text-button" onClick={exportBackup}><Download size={16} />Exportar os dados atuais antes</button><div className="modal-actions"><button className="secondary" onClick={() => setDialog(null)}>Cancelar</button><button className="primary" onClick={() => { const data = dialog.data; commit(() => data); setViewedWorkoutId(null); navigate('home'); setNotice('Backup restaurado.'); }}>Substituir e restaurar</button></div></Modal>}
    {dialog?.type === 'edit-history' && <Modal title="Editar treino realizado" onClose={() => setDialog({ type: 'detail', session: dialog.session })} wide><HistoryEditor session={dialog.session} onClose={() => setDialog({ type: 'detail', session: dialog.session })} onSave={session => { commit(current => editHistorySession(current, session)); setDialog({ type: 'detail', session }); setNotice('Registro atualizado.'); }} /></Modal>}
    {dialog?.type === 'detail' && detailProgress && <Modal title={dialog.session.workoutName} onClose={() => setDialog(null)}><p className="subtle capitalize">{new Date(dialog.session.finishedAt!).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {Math.max(1, Math.round((dialog.session.finishedAt! - dialog.session.startedAt) / 60000))} min</p><p className="session-set-summary"><strong>{detailProgress.done} séries feitas</strong><span>{detailProgress.total} previstas na ficha</span></p><button className="secondary full-width history-edit-button" onClick={() => setDialog({ type: 'edit-history', session: dialog.session })}><Pencil size={17} />Editar este treino</button><div className="session-detail">{dialog.session.exercises.map(e => <div className="detail-exercise" key={e.exerciseId}><button className="detail-image-button" aria-label={`Ampliar imagem de ${e.name}`} onClick={() => setPreview({ image: e.image, title: e.name, exerciseId: e.exerciseId })}><img src={imageUrl(e.image, e.exerciseId)} alt="" /><ZoomIn size={12} /></button><div><strong>{e.name}</strong><MuscleBadge muscle={getMuscle(e)} /><p>{e.seconds?.some(v=>v!==null) && <span>Sustentação{e.secondsBySide ? " sem lado registrado" : ""}: {e.seconds.map(v=>v===null?"—":`${v} s`).join(" · ")}<br/></span>}{e.secondsBySide && holdSides.map(side => <span key={side}>{holdSideLabels[side]}: {e.secondsBySide![side].map(v => v == null ? "—" : `${v} s`).join(" · ")}<br/></span>)}{e.weight.toLocaleString('pt-BR')} kg · Meta: {e.target} {e.kind === 'seconds' ? 's' : 'reps'}</p><span>{e.done.filter(Boolean).length}/{e.done.length} séries concluídas</span><button className="text-button" onClick={() => openProgress(e.exerciseId)}><TrendingUp size={13} />Ver evolução</button></div></div>)}</div></Modal>}
    {(!APP_SANDBOX || APP_DEMO) && <CloudBackupPanel state={state} visible={view === 'settings'} onRestore={data=>{commit(()=>data);setViewedWorkoutId(null);setNotice(APP_DEMO ? 'Backup de teste restaurado.' : 'Backup da nuvem restaurado.');}} />}
    {dialog?.type === 'extra' && <Modal title="Exercício extra" onClose={() => setDialog(null)} wide>
      <p className="subtle">Adicione um exercício a esta sessão. Ele vai para o histórico com o treino.</p>
      <ExercisePicker suggest exercises={state.active?.workoutId === dialog.workout.id ? state.active.exercises.map(snapshotExercise) : dialog.workout.exercises} replacing={null} onClose={() => setDialog(null)} onSelect={preset => {
        const workout = dialog.workout;
        const extraExercise = copyPreset(preset);
        const current = stateRef.current?.active;
        if (current && current.workoutId !== workout.id) {
          setDialog({ type: 'switch', workout, extraExercise });
          return;
        }
        commit(s => addSessionExercise(s, workout, extraExercise));
        setDialog(null);
        setNotice('Exercício adicionado só para hoje.');
      }} />
    </Modal>}
    {swapTarget && state.active && <Modal title="Trocar só neste treino" onClose={()=>setSwapTarget(null)} wide><p className="subtle">A ficha original será mantida. Escolha o substituto; sua carga salva será preenchida.</p><ExercisePicker exercises={state.active.exercises.map(snapshotExercise)} replacing={state.active.exercises.findIndex(e=>e.exerciseId===swapTarget)} onClose={()=>setSwapTarget(null)} onSelect={preset=>{commit(s=>swapSessionExercise(s,swapTarget,copyPreset(preset)));setSwapTarget(null);setNotice('Exercício trocado só para hoje.');}} /></Modal>}
    <StreakCelebration aura={activeAura.color} theme={state.preferences.celebrationTheme} cloud={cloudStreak} person={state.selectedPlan ?? 'original'} blocked={!!dialog || !!preview || showNews || yearRecapOpen} previewRequest={streakPreview} selfCompletion={selfCompletion} />
    {yearRecapOpen && <YearRecap state={state} cloud={cloudStreak} onClose={() => setYearRecapOpen(false)} />}
    {showNews && <AppNews pages={newsPreview ? newsPages : unreadNews} onSeen={markNewsSeen} onClose={() => { setNewsPreview(false); setNewsClosed(true); }} />}
    {preview && <ImagePreview image={preview.image} title={preview.title} motion={preview.motion ?? sharedExerciseMotionId(preview.exerciseId, preview.image)} onClose={() => setPreview(null)} note={preview.exerciseId ? state.exerciseNotes?.[canonicalExerciseId(preview.exerciseId)] : undefined} onNote={preview.exerciseId ? note => commit(s => ({ ...s, exerciseNotes: { ...s.exerciseNotes, [canonicalExerciseId(preview.exerciseId!)]: note } })) : undefined} />}
  </div>;
}
