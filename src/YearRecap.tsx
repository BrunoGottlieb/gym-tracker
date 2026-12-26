import { useState, type TouchEvent } from 'react';
import { CalendarDays, Dumbbell, Layers, Sparkles, X } from 'lucide-react';
import { localDateKey } from './calendar';
import { canonicalExerciseId, getMuscle, muscleLabels } from './catalog';
import type { AppState } from './types';
import './yearRecap.css';

const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function weekStart(time: number) {
  const date = new Date(time); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() - date.getDay()); return localDateKey(date.getTime());
}
export function YearRecap({ state, onClose }: { state: AppState; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const [touch, setTouch] = useState<number | null>(null);
  const year = new Date().getFullYear();
  const person = state.selectedPlan ?? 'original';
  const sessions = state.history.filter(s => s.finishedAt !== undefined && new Date(s.finishedAt).getFullYear() === year && (s.person ?? 'original') === person);
  const days = new Set(sessions.map(s => localDateKey(s.finishedAt!))).size;
  const sets = sessions.reduce((sum, s) => sum + s.exercises.reduce((n, e) => n + e.done.filter(Boolean).length, 0), 0);
  const minutes = sessions.reduce((sum, s) => sum + Math.max(0, Math.round((s.finishedAt! - s.startedAt) / 60000)), 0);
  const counts = months.map((_, i) => sessions.filter(s => new Date(s.finishedAt!).getMonth() === i).length);
  const max = Math.max(1, ...counts), best = counts.indexOf(Math.max(...counts));
  const weeks = [...new Set(sessions.map(s => weekStart(s.finishedAt!)))].sort();
  let longest = 0, run = 0, previous = 0;
  for (const week of weeks) { const current = new Date(`${week}T12:00:00`).getTime(); run = previous && Math.round((current - previous) / 86400000) === 7 ? run + 1 : 1; longest = Math.max(longest, run); previous = current; }
  const exercises = new Map<string, { name: string; sets: number; loads: number[] }>();
  const muscleSets: Record<string, number> = {};
  const workouts = new Map<string, { name: string; count: number }>();
  for (const session of [...sessions].sort((a, b) => a.finishedAt! - b.finishedAt!)) {
    const workout = workouts.get(session.workoutId) ?? { name: session.workoutName, count: 0 }; workout.count++; workouts.set(session.workoutId, workout);
    for (const exercise of session.exercises) {
      const completed = exercise.done.filter(Boolean).length; if (!completed) continue;
      const id = canonicalExerciseId(exercise.exerciseId);
      const entry = exercises.get(id) ?? { name: exercise.name, sets: 0, loads: [] };
      entry.sets += completed; if (exercise.kind === 'reps' && exercise.weight > 0) entry.loads.push(exercise.weight); exercises.set(id, entry);
      const muscle = getMuscle(exercise); muscleSets[muscle] = (muscleSets[muscle] ?? 0) + completed;
    }
  }
  const favoriteExercise = [...exercises.values()].sort((a, b) => b.sets - a.sets)[0];
  const favoriteWorkout = [...workouts.values()].sort((a, b) => b.count - a.count)[0];
  const favoriteMuscle = Object.entries(muscleSets).sort((a, b) => b[1] - a[1])[0];
  const improvements = [...exercises.values()].filter(e => e.loads.length >= 2 && e.loads.at(-1)! > e.loads[0]).map(e => ({ name: e.name, first: e.loads[0], last: e.loads.at(-1)!, gain: e.loads.at(-1)! - e.loads[0] })).sort((a, b) => b.gain - a.gain).slice(0, 3);
  const slide = (direction: number) => setPage(current => Math.max(0, Math.min(5, current + direction)));
  const swipeEnd = (event: TouchEvent) => { if (touch !== null) { const delta = event.changedTouches[0].clientX - touch; if (Math.abs(delta) > 60) slide(delta < 0 ? 1 : -1); } setTouch(null); };
  return <div className="year-recap" role="dialog" aria-modal="true" aria-label={`Retrospectiva ${year}`} tabIndex={0} onKeyDown={event => { if (event.key === 'ArrowRight') slide(1); if (event.key === 'ArrowLeft') slide(-1); if (event.key === 'Escape') onClose(); }} onTouchStart={e => setTouch(e.touches[0].clientX)} onTouchEnd={swipeEnd} onMouseDown={event => setTouch(event.clientX)} onMouseUp={event => { if (touch !== null && Math.abs(event.clientX - touch) > 60) slide(event.clientX < touch ? 1 : -1); setTouch(null); }}>
    <div className="recap-top"><span><Sparkles size={17} /> gym tracker.</span><button onClick={onClose} aria-label="Fechar retrospectiva"><X size={22} /></button></div>
    <div className="recap-viewport"><div className="recap-track" style={{ transform: `translateX(-${page * 100}%)` }}>{Array.from({ length: 6 }, (_, index) => <div className="recap-scroll" key={index} aria-hidden={page !== index}><div className="recap-content">
      <div className="recap-kicker">✦ RETROSPECTIVA {year} ✦</div>
      {index === 0 && <><h1>Seu ano em<br />movimento<span>.</span></h1><p className="recap-subtitle">Cada treino contou uma história.</p><div className="recap-hero"><div className="recap-hero-art"><img src={`${import.meta.env.BASE_URL}recap/athlete.png`} alt="" /></div><div className="recap-stat-stack"><div><Dumbbell /><strong>{sessions.length}</strong><span>treinos</span></div><div><CalendarDays /><strong>{days}</strong><span>dias ativos</span></div><div><Layers /><strong>{sets.toLocaleString('pt-BR')}</strong><span>séries</span></div></div></div><p className="recap-note">{minutes > 0 ? `${Math.floor(minutes / 60)}h ${minutes % 60}min de treino registrado` : 'Sua jornada começa com o primeiro treino.'}</p></>}
      {index === 1 && <><h1>Um mês de<br />cada vez<span>.</span></h1><p className="recap-subtitle">Sua jornada ao longo de {year}.</p><div className="recap-chart-card"><div className="recap-card-heading"><span>SEUS TREINOS</span><strong>{sessions.length} no ano</strong></div><div className="recap-chart">{counts.map((count, i) => <div key={months[i]}><span className="recap-bar-value">{count || ''}</span><span className="recap-bar-track"><i style={{ height: `${Math.max(count ? 8 : 2, count / max * 100)}%` }} /></span><span>{months[i]}</span></div>)}</div></div><div className="recap-highlight"><span>✦</span><div><small>SEU MÊS MAIS ATIVO</small><strong>{sessions.length ? `${months[best].toUpperCase()} · ${counts[best]} treino${counts[best] === 1 ? '' : 's'}` : 'Ainda não há treinos neste ano'}</strong></div></div><div className="recap-mini-art"><img src={`${import.meta.env.BASE_URL}recap/champion.png`} alt="" /></div></>}
      {index === 2 && <><h1>A força da<br />constância<span>.</span></h1><p className="recap-subtitle">Cada volta à academia fez diferença.</p><div className="recap-consistency"><div className="recap-orbit">🔥</div><strong>{longest}</strong><span>semana{longest === 1 ? '' : 's'} seguida{longest === 1 ? '' : 's'}</span><p>Sua maior sequência com pelo menos um treino por semana.</p></div><div className="recap-pair"><div><strong>{weeks.length}</strong><span>semanas com treino</span></div><div><strong>{days}</strong><span>dias ativos</span></div></div><p className="recap-note">{sessions.length ? 'Um passo de cada vez. Você fez acontecer.' : 'Seu primeiro treino já começa essa história.'}</p></>}
      {index === 3 && <><h1>Cada série<br />contou<span>.</span></h1><p className="recap-subtitle">Pequenos esforços, uma grande jornada.</p><div className="recap-consistency"><div className="recap-orbit"><Layers size={34} /></div><strong>{sets.toLocaleString('pt-BR')}</strong><span>séries concluídas</span><p>Uma de cada vez, você construiu tudo isso.</p></div><div className="recap-pair"><div><strong>{exercises.size}</strong><span>exercícios diferentes</span></div><div><strong>{sessions.length ? (sets / sessions.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '0'}</strong><span>séries por treino</span></div></div><div className="recap-mini-art recap-art-left"><img src={`${import.meta.env.BASE_URL}recap/athlete.png`} alt="" /></div></>}
      {index === 4 && <><h1>Seus<br />favoritos<span>.</span></h1><p className="recap-subtitle">As escolhas que marcaram seu ano.</p><div className="recap-favorites"><div><span>🏋️</span><section><small>EXERCÍCIO MAIS FEITO</small><strong>{favoriteExercise?.name ?? 'Ainda sem registros'}</strong><em>{favoriteExercise ? `${favoriteExercise.sets} séries` : 'Comece pelo primeiro treino'}</em></section></div><div><span>✨</span><section><small>TREINO MAIS FREQUENTE</small><strong>{favoriteWorkout?.name ?? 'Ainda sem registros'}</strong><em>{favoriteWorkout ? `${favoriteWorkout.count} treinos` : 'Seu favorito aparecerá aqui'}</em></section></div><div><span>💪</span><section><small>GRUPO MAIS TREINADO</small><strong>{favoriteMuscle ? muscleLabels[favoriteMuscle[0] as keyof typeof muscleLabels] : 'Ainda sem registros'}</strong><em>{favoriteMuscle ? `${favoriteMuscle[1]} séries` : 'Cada série conta'}</em></section></div></div><div className="recap-mini-art"><img src={`${import.meta.env.BASE_URL}recap/champion.png`} alt="" /></div></>}
      {index === 5 && <><h1>Olha só até<br />onde chegou<span>.</span></h1><p className="recap-subtitle">Sua evolução de cargas neste ano.</p><div className="recap-progress-list">{improvements.length ? improvements.map(item => <div key={item.name}><small>{item.name}</small><strong>{item.first.toLocaleString('pt-BR')} <span>→</span> {item.last.toLocaleString('pt-BR')} kg</strong><em>+{item.gain.toLocaleString('pt-BR')} kg</em></div>) : <div><strong>Sua evolução começa aqui</strong><small>Registre cargas em mais de um treino para acompanhar seu progresso.</small></div>}</div><p className="recap-note">Primeira e última carga registradas em {year}, entre exercícios com aumento.</p><div className="recap-mini-art recap-art-left"><img src={`${import.meta.env.BASE_URL}recap/athlete.png`} alt="" /></div></>}
      <p className="recap-data-note">Com base nos treinos de {year} disponíveis neste aparelho.</p>
    </div></div>)}</div></div><div className="recap-footer"><div className="recap-dots" aria-label={`Tela ${page + 1} de 6`}>{[0, 1, 2, 3, 4, 5].map(i => <span key={i} aria-current={page === i ? 'step' : undefined} />)}</div><p className="recap-swipe-hint">{page === 5 ? 'Deslize para rever as telas' : 'Deslize para o lado para continuar'} <span aria-hidden="true">↔</span></p></div>
  </div>;
}
