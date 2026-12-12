import { useId, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Check, Coins, Image, Target, Trophy, Zap } from 'lucide-react';
import { AvatarArt } from './AvatarArt';
import type { AvatarConfig } from './avatars';
import { MuscleIcon } from './components';
import { muscleLabels } from './catalog';
import { muscleColors, muscleOrder } from './trainingStats';
import { planLabels } from './routinePlans';
import { weeklyReview, weekStart, shiftWeek } from './weeklyReviewStats';
import type { AppState, Session } from './types';
import { WeeklyCardDialog } from './WeeklyCardDialog';
import './weeklyReview.css';
import './weekComparison.css';

type Review = ReturnType<typeof weeklyReview>;

function WeekComparison({ state, now, review, weeks, date }: { state: AppState; now: number; review: Review; weeks: number[]; date: (value: number) => string }) {
  const [chosen, setChosen] = useState<number>();
  const id = useId();
  const options = weeks.filter(week => week !== review.start);
  if (!options.length) return <p className="review-empty">A comparação ficará disponível quando houver outra semana no histórico.</p>;
  const baseline = chosen !== undefined && options.includes(chosen)
    ? chosen : options.find(week => week < review.start) ?? options[0];
  const other = weeklyReview(state, baseline, now);
  const range = (start: number, end: number) => `${date(start)} – ${date(end - 1)} de ${new Date(start).getFullYear()}`;

  function values(before: number, after: number) {
    const difference = after - before;
    return <><td>{before}</td><td>{after}</td><td>{difference > 0 ? '+' : ''}{difference}</td></>;
  }

  return <div className="week-comparison">
    <label htmlFor={id}>Comparar com</label>
    <select id={id} value={baseline} onChange={event => setChosen(Number(event.target.value))}>
      {options.map(week => <option key={week} value={week}>{range(week, shiftWeek(week, 1))}</option>)}
    </select>
    <p>Comparação com {range(review.start, review.end)}.{[review.start, other.start].includes(weekStart(now)) && ' A semana atual ainda está em andamento.'}</p>
    <table><thead><tr><th scope="col">Registro</th><th scope="col">Referência</th><th scope="col">Em foco</th><th scope="col">Dif.</th></tr></thead><tbody>
      <tr><th scope="row">Dias de treino</th>{values(other.days, review.days)}</tr>
      <tr><th scope="row">Treinos</th>{values(other.sessions.length, review.sessions.length)}</tr>
      <tr><th scope="row">Séries</th>{values(other.sets, review.sets)}</tr>
    </tbody></table>
    <h3>Séries por grupo muscular</h3>
    {muscleOrder.filter(group => review.volume[group].completedSets || other.volume[group].completedSets).map(group => {
      const before = other.volume[group], after = review.volume[group];
      const exercises = new Map(before.exercises.map(exercise => [exercise.id, exercise.name]));
      for (const exercise of after.exercises) exercises.set(exercise.id, exercise.name);
      return <details key={group} className="review-muscle"><summary>
        <MuscleIcon muscle={group} size={20} /><span>{muscleLabels[group]}</span>
        <strong>{before.completedSets} → {after.completedSets}</strong><ChevronRight size={16} />
      </summary><ul>{[...exercises].map(([exerciseId, name]) => {
        const count = (volume: typeof before) => volume.exercises.find(exercise => exercise.id === exerciseId)?.completedSets ?? 0;
        return <li key={exerciseId}><span>{name}</span><b>{count(before)} → {count(after)}</b></li>;
      })}</ul></details>;
    })}
  </div>;
}

export function WeeklyReview({ state, avatar, now, onBack, onSession }: { state: AppState; avatar: AvatarConfig; now: number; onBack: () => void; onSession: (session: Session) => void }) {
  const [selected, setSelected] = useState(() => weekStart(now));
  const [comparing, setComparing] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const person = state.selectedPlan ?? 'original';
  const review = weeklyReview(state, selected, now);
  const current = selected === weekStart(now);
  const earliest = Math.min(weekStart(now), ...state.history.filter(s => (s.person ?? 'original') === person && s.finishedAt !== undefined).map(s => weekStart(s.finishedAt!)));
  const date = (value: number) => new Date(value).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
  const cardDate = (value: number) => new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const maxSets = Math.max(1, ...muscleOrder.map(group => review.volume[group].completedSets));
  const weeks = [...new Set([weekStart(now), shiftWeek(review.start, -1), ...state.history.flatMap(session =>
    (session.person ?? 'original') === person && session.finishedAt !== undefined && session.finishedAt <= now
      ? [weekStart(session.finishedAt)] : [],
  )])].filter(week => week >= earliest).sort((a, b) => b - a);
  return <div className="weekly-review">
    <button className="back-link" onClick={onBack}><ArrowLeft size={17} />Voltar</button>
    <div className="page-heading"><div><span className="eyebrow">SEU RITMO EM NÚMEROS</span><h1>Resumo semanal<span className="accent">.</span></h1></div></div>
    <div className="review-week-picker"><button className="icon-button" disabled={selected <= earliest} aria-label="Semana anterior" onClick={() => setSelected(shiftWeek(selected, -1))}><ChevronLeft size={20} /></button><div aria-live="polite"><strong>{date(selected)} — {date(review.end - 1)}</strong><span>{current ? 'Esta semana' : new Date(selected).getFullYear()} · domingo a sábado</span></div><button className="icon-button" disabled={current} aria-label="Próxima semana" onClick={() => setSelected(shiftWeek(selected, 1))}><ChevronRight size={20} /></button></div>
    <section className="review-hero"><div><span className="review-person">A SEMANA DE {planLabels[person].toLocaleUpperCase('pt-BR')}</span><h2>{review.days >= review.target ? 'Meta conquistada!' : review.days ? 'Cada treino conta.' : 'Uma nova semana.'}</h2><p>{review.days ? `${review.days} ${review.days === 1 ? 'dia de movimento' : 'dias de movimento'}. Um passo de cada vez.` : 'Seus treinos finalizados vão aparecer aqui.'}</p><div className="review-rewards"><span><Zap size={16} />{review.xp} XP</span><span><Coins size={16} />{review.coins} moedas</span></div></div><div className="review-avatar"><AvatarArt avatar={avatar} waistUp /></div></section>
    <section className="review-goal"><div><span><Target size={17} />Meta semanal</span><strong>{review.days} / {review.target} dias</strong></div><div className="game-meter" role="progressbar" aria-label="Meta da semana" aria-valuemin={0} aria-valuemax={review.target} aria-valuenow={Math.min(review.days, review.target)}><span style={{ width: `${Math.min(100, review.days / review.target * 100)}%` }} /></div><div className="review-days">{review.calendar.map(day => <div key={day.key} className={day.sessions.length ? 'trained' : ''} aria-label={`${day.label}: ${day.sessions.length ? `${day.sets} séries feitas` : 'sem treino registrado'}`}><span>{day.label}</span><b>{day.sessions.length ? <Check size={16} /> : day.number}</b></div>)}</div></section>
    <div className="review-numbers"><div><strong>{review.sessions.length}</strong><span>treinos</span></div><div><strong>{review.sets}</strong><span>séries feitas</span></div><div><strong>{review.minutes}</strong><span>min de treino</span></div></div>
    <section className="review-section">
      <button className="secondary full-width" type="button" onClick={() => setCardOpen(true)}><Image size={17} /> Gerar cartão da semana</button>
      {cardOpen && <WeeklyCardDialog avatar={avatar} name={planLabels[person]} date={`${cardDate(review.start)} — ${cardDate(review.end - 1)}`} review={review} onClose={() => setCardOpen(false)} />}
      <button className="secondary full-width weekly-card-button" aria-expanded={comparing} onClick={() => setComparing(value => !value)}>{comparing ? 'Fechar comparação' : 'Comparar semanas'}</button>
      {comparing && <WeekComparison state={state} now={now} review={review} weeks={weeks} date={date} />}
    </section>
    <section className="review-section"><h2>O que você movimentou</h2><p>Séries concluídas por grupo muscular. Toque para ver os exercícios.</p>{!review.sets && <div className="review-empty">Nenhuma série registrada nesta semana.</div>}{muscleOrder.filter(group => review.volume[group].completedSets > 0).map(group => <details className="review-muscle" key={group}><summary><span className="review-muscle-icon" style={{ color: muscleColors[group] }}><MuscleIcon muscle={group} size={23} /></span><span className="review-muscle-copy"><span>{muscleLabels[group]}<b>{review.volume[group].completedSets} séries</b></span><i><i style={{ width: `${review.volume[group].completedSets / maxSets * 100}%`, background: muscleColors[group] }} /></i></span><ChevronRight size={16} /></summary><ul>{review.volume[group].exercises.filter(e => e.completedSets > 0).map(exercise => <li key={exercise.id}><span>{exercise.name}</span><b>{exercise.completedSets}</b></li>)}</ul></details>)}</section>
    {!!review.records.length && <section className="review-section review-records"><h2><Trophy size={19} />Novas marcas</h2>{review.records.map(record => <div key={`${record.name}-${record.unit}`}><span>{record.name}</span><strong>{record.value} {record.unit}</strong></div>)}</section>}
    <section className="review-section"><h2>Seus treinos da semana</h2>{review.sessions.length ? review.sessions.map(session => <button className="review-session" key={session.id} onClick={() => onSession(session)}><span className="review-session-date">{new Date(session.finishedAt!).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}<b>{new Date(session.finishedAt!).getDate()}</b></span><span><strong>{session.workoutName}</strong><small>{session.exercises.reduce((n, e) => n + e.done.filter(Boolean).length, 0)} séries concluídas</small></span><ChevronRight size={17} /></button>) : <p className="review-empty">Ainda não há treinos finalizados.</p>}</section>
    <p className="review-footnote">Somente o histórico de {planLabels[person]}. Meta atual: {review.target} dias por semana. Moedas mostram os ganhos dos treinos, antes das compras.</p>
  </div>;
}

