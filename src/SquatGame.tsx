import { useEffect, useRef, useState } from 'react';
import { Crosshair, Trophy, Zap } from 'lucide-react';
import { APP_SANDBOX } from './appSandbox';
import type { RoutinePlan } from './types';
import './squatGame.css';

const roundLimit = 60_000;
const halfWindow = (score: number) => Math.max(.024, .073 - score * .004);
const traverseTime = (score: number) => Math.max(555, 1250 - score * 57);

function nextTarget(previous?: number) {
  const start = .50;
  const span = .40;
  return previous === undefined
    ? start + Math.random() * span
    : start + (previous - start + .16 + Math.random() * .08) % span;
}

type Attempt = {
  started: number;
  frameAt: number;
  distance: number;
  visiblePosition: number;
  score: number;
  level: number;
  target: number;
  feedbackAt: number;
};
type View = { status: 'ready' | 'playing' | 'over'; score: number; message: string };

function markerPosition(distance: number) {
  return 1 - Math.abs(1 - distance % 2);
}

function isOnTarget(attempt: Attempt) {
  return Math.abs(attempt.visiblePosition - attempt.target) <= halfWindow(attempt.level);
}

const spriteUrl = `${import.meta.env.BASE_URL}images/squat-arcade.webp`;
const frameSize = 192;
const frameCount = 6;

function drawSquat(canvas: HTMLCanvasElement, sprite: HTMLImageElement | null, depth: number, charged = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(canvas.width / 320, 0, 0, canvas.height / 156, 0, 0);
  ctx.clearRect(0, 0, 320, 156);
  ctx.fillStyle = '#0b153d';
  ctx.beginPath();
  ctx.ellipse(160, 143, 72, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = charged ? '#63f5ca' : '#6078dc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 140);
  ctx.lineTo(240, 140);
  ctx.stroke();
  if (charged) {
    ctx.fillStyle = '#8dffe1';
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      ctx.beginPath();
      ctx.arc(160 + Math.cos(angle) * 91, 78 + Math.sin(angle) * 50, i % 2 ? 1.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (sprite?.naturalWidth) {
    const frame = Math.round(depth * (frameCount - 1));
    ctx.drawImage(sprite, frame * frameSize, 0, frameSize, frameSize, 82, -7, 156, 156);
  }
}

function savedRecord(key: string) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch { return 0; }
}

export function SquatGame({ available, endAt, person, onOpenRanking, onScore }: {
  available: boolean; endAt: number | null; person: RoutinePlan; onOpenRanking: () => void; onScore: (score: number) => void;
}) {
  const recordKey = `gym-tracker.squat-record.v1:${APP_SANDBOX ? 'sandbox' : 'live'}:${person}`;
  const [record, setRecord] = useState(() => savedRecord(recordKey));
  const canvas = useRef<HTMLCanvasElement>(null);
  const sprite = useRef<HTMLImageElement>(null);
  const [artStatus, setArtStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const marker = useRef<HTMLSpanElement>(null);

  const attempt = useRef<Attempt | null>(null);
  const deadline = useRef(endAt);
  deadline.current = endAt;
  const [view, setView] = useState<View>({ status: 'ready', score: 0, message: '' });
  const [target, setTarget] = useState(() => nextTarget());
  const [level, setLevel] = useState(0);
  const [feedback, setFeedback] = useState<{ at: number; hit: boolean }>();
  const canPlay = APP_SANDBOX || (available && endAt !== null);
  const restExpired = () => !APP_SANDBOX && (deadline.current === null || Date.now() >= deadline.current);

  function finish(message: string) {
    const score = attempt.current?.score ?? 0;
    attempt.current = null;
    setView({ status: 'over', score, message });
  }

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      sprite.current = image;
      setArtStatus('ready');
      if (canvas.current) drawSquat(canvas.current, image, 0);
    };
    image.onerror = () => setArtStatus('failed');
    image.src = spriteUrl;
    return () => { image.onload = null; image.onerror = null; };
  }, []);

  useEffect(() => {
    if (!canPlay && attempt.current) finish(available ? 'Descanso pausado' : 'Descanso encerrado');
    if (canvas.current && !attempt.current) drawSquat(canvas.current, sprite.current, 0);
  }, [canPlay, available]);

  useEffect(() => {
    if (!canPlay || view.status !== 'playing') return;
    let frame = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = (now: number) => {
      const current = attempt.current;
      if (!current) return;
      if (restExpired()) { finish('Descanso encerrado'); return; }
      if (now - current.started >= roundLimit) { finish('Um minuto de jogo'); return; }
      // Keep each step shorter than the band so it remains hittable on slow displays.
      const maxStep = halfWindow(current.level) * 1.5;
      const step = Math.min(maxStep, Math.max(0, now - current.frameAt) / traverseTime(current.level));
      current.frameAt = now;
      current.distance = (current.distance + step) % 2;
      const progress = markerPosition(current.distance);
      current.visiblePosition = progress;
      const onTarget = isOnTarget(current);
      const sinceFeedback = now - current.feedbackAt;
      const depth = sinceFeedback < 300 ? Math.max(0, 1 - sinceFeedback / 300) : Math.min(1, progress / current.target);
      if (canvas.current) drawSquat(canvas.current, sprite.current, reducedMotion ? (onTarget ? 1 : 0) : depth, onTarget);
      if (marker.current) {
        marker.current.style.left = `${progress * 100}%`;
        marker.current.toggleAttribute('data-on-target', onTarget);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [canPlay, view.status]);

  function tap() {
    if (!canPlay || restExpired()) return;
    const now = performance.now();
    const current = attempt.current;
    if (!current) {
      const firstTarget = nextTarget(target);
      attempt.current = { started: now, frameAt: now, distance: 0, visiblePosition: 0, score: 0, level: 0, target: firstTarget, feedbackAt: -Infinity };
      setTarget(firstTarget);
      setLevel(0);
      setFeedback(undefined);
      if (marker.current) {
        marker.current.style.left = '0%';
        marker.current.removeAttribute('data-on-target');
      }
      if (canvas.current) drawSquat(canvas.current, sprite.current, 0);
      setView({ status: 'playing', score: 0, message: '' });
      return;
    }
    if (now - current.started >= roundLimit) { finish('Um minuto de jogo'); return; }
    // Judge the same marker position that was drawn, even if input arrives
    // before the next animation frame has been delivered.
    const hit = isOnTarget(current);
    const previousScore = current.score;
    current.score = hit ? current.score + 1 : 0;
    if (!hit && current.level !== 0) {
      current.level = 0;
      setLevel(0);
    }
    if (hit) {
      if (current.score > record) {
        const best = Math.max(current.score, savedRecord(recordKey));
        setRecord(best);
        try { localStorage.setItem(recordKey, String(best)); } catch { /* Keep the record visible in this view. */ }
      }
      if (current.score > current.level) {
        current.level = current.score;
        setLevel(current.level);
        onScore(current.score);
      }
      current.target = nextTarget(current.target);
      setTarget(current.target);
      current.feedbackAt = now;
      marker.current?.removeAttribute('data-on-target');
    }
    if (hit || previousScore > 0) setFeedback({ at: now, hit });
    setView({ status: 'playing', score: current.score, message: hit ? '' : previousScore ? 'Fora da faixa! Placar zerado.' : 'Fora da faixa!' });
  }

  const windowSize = halfWindow(level);
  const caption = artStatus === 'failed' ? 'Reabra o descanso para carregar o jogo' : artStatus === 'loading' ? 'Carregando personagem…' : !canPlay ? (available ? 'Inicie ou retome o descanso' : 'Conclua outra série para jogar') : view.status === 'playing'
    ? 'Toque quando o marcador entrar no verde' : view.status === 'over' ? 'Tentar de novo' : 'Toque para jogar';

  return <section className="squat-game" aria-label="Mini jogo Ponto de virada">
    <header>
      <span><Crosshair size={17} /> Ponto de virada</span>
      <div className="squat-scores">
        <b aria-label={`${view.score} pontos`}><Zap size={14} aria-hidden="true" /> {view.score}</b>
        <b className="squat-record" aria-label={`Recorde pessoal: ${record}`}><Trophy size={14} aria-hidden="true" /> Recorde {record}</b>
      </div>
    </header>
    <button type="button" className="squat-arena" disabled={!canPlay || artStatus !== 'ready'}
      onPointerDown={event => { if (event.isPrimary && event.button === 0) tap(); }}
      onClick={event => { if (event.detail === 0) tap(); }}
      onKeyDown={event => { if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault(); }} aria-label={caption}>
      <canvas ref={canvas} width="640" height="312" aria-hidden="true" />
      <span className="squat-meter" aria-hidden="true">
        <span className="squat-target" style={{ left: `${(target - windowSize) * 100}%`, width: `${windowSize * 200}%` }} />
        <span ref={marker} className="squat-marker" />
      </span>
      <span className="squat-caption">{caption}</span>
      {feedback && <span key={feedback.at} className={`squat-hit ${feedback.hit ? '' : 'squat-miss'}`} aria-hidden="true">{feedback.hit ? '+1' : '0'}</span>}
    </button>
    <p className="squat-message" aria-live="polite">{view.message || (view.status === 'ready' ? 'Acerte o ponto mais baixo para subir. Cada acerto vale 1.' : '')}</p>
    <button type="button" className="squat-ranking-link" onClick={onOpenRanking}>Ver ranking</button>
  </section>;
}
