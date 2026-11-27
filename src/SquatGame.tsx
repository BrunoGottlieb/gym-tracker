import { useEffect, useRef, useState } from 'react';
import { Crosshair, Zap } from 'lucide-react';
import { APP_SANDBOX } from './appSandbox';
import './squatGame.css';

const roundLimit = 60_000;
const halfWindow = (score: number) => Math.max(.024, .073 - score * .004);
const descentTime = (score: number) => Math.max(555, 1250 - score * 57);

function nextTarget(previous?: number) {
  const start = .50;
  const span = .40;
  return previous === undefined
    ? start + Math.random() * span
    : start + (previous - start + .12 + Math.random() * .16) % span;
}

type Attempt = { started: number; phaseAt: number; score: number; rising: boolean; target: number };
type View = { status: 'ready' | 'playing' | 'over'; score: number; message: string };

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

export function SquatGame({ available, endAt }: { available: boolean; endAt: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sprite = useRef<HTMLImageElement>(null);
  const [artStatus, setArtStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const marker = useRef<HTMLSpanElement>(null);
  const arena = useRef<HTMLButtonElement>(null);
  const attempt = useRef<Attempt | null>(null);
  const deadline = useRef(endAt);
  deadline.current = endAt;
  const [view, setView] = useState<View>({ status: 'ready', score: 0, message: '' });
  const [target, setTarget] = useState(() => nextTarget());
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
      const elapsed = now - current.phaseAt;
      if (current.rising && elapsed >= 330) {
        current.rising = false;
        current.phaseAt = now;
        current.target = nextTarget(current.target);
        setTarget(current.target);
        arena.current?.removeAttribute('data-hit');
      }
      const progress = current.rising ? current.target : Math.max(0, (now - current.phaseAt) / descentTime(current.score));
      if (!current.rising && progress > current.target + halfWindow(current.score)) { finish('Passou do ponto!'); return; }
      const onTarget = !current.rising && Math.abs(progress - current.target) <= halfWindow(current.score);
      const depth = current.rising ? Math.max(0, 1 - elapsed / 300) : Math.min(1, progress / current.target);
      if (canvas.current) drawSquat(canvas.current, sprite.current, reducedMotion ? (onTarget ? 1 : 0) : depth, onTarget);
      if (marker.current) marker.current.style.left = `${Math.min(1, progress) * 100}%`;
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
      attempt.current = { started: now, phaseAt: now, score: 0, rising: false, target: firstTarget };
      setTarget(firstTarget);
      if (marker.current) marker.current.style.left = '0%';
      if (canvas.current) drawSquat(canvas.current, sprite.current, 0);
      arena.current?.removeAttribute('data-hit');
      setView({ status: 'playing', score: 0, message: '' });
      return;
    }
    if (now - current.started >= roundLimit) { finish('Um minuto de jogo'); return; }
    if (current.rising) return;
    const progress = (now - current.phaseAt) / descentTime(current.score);
    if (Math.abs(progress - current.target) > halfWindow(current.score)) {
      finish(progress < current.target ? 'Foi cedo!' : 'Passou do ponto!');
      return;
    }
    current.score++;
    current.rising = true;
    current.phaseAt = now;
    arena.current?.setAttribute('data-hit', String(current.score));
    setView({ status: 'playing', score: current.score, message: '' });
  }

  const windowSize = halfWindow(view.score);
  const caption = artStatus === 'failed' ? 'Reabra o descanso para carregar o jogo' : artStatus === 'loading' ? 'Carregando personagem…' : !canPlay ? (available ? 'Inicie ou retome o descanso' : 'Conclua outra série para jogar') : view.status === 'playing'
    ? 'Toque quando o marcador entrar no verde' : view.status === 'over' ? 'Tentar de novo' : 'Toque para jogar';

  return <section className="squat-game" aria-label="Mini jogo Ponto de virada">
    <header><span><Crosshair size={17} /> Ponto de virada</span><b aria-label={`${view.score} pontos`}><Zap size={14} /> {view.score}</b></header>
    <button ref={arena} type="button" className="squat-arena" disabled={!canPlay || artStatus !== 'ready'} onClick={tap} onKeyDown={event => { if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault(); }} aria-label={caption}>
      <canvas ref={canvas} width="640" height="312" aria-hidden="true" />
      <span className="squat-meter" aria-hidden="true">
        <span className="squat-target" style={{ left: `${(target - windowSize) * 100}%`, width: `${windowSize * 200}%` }} />
        <span ref={marker} className="squat-marker" />
      </span>
      <span className="squat-caption">{caption}</span>
      <span className="squat-hit" aria-hidden="true">+1</span>
    </button>
    <p className="squat-message" aria-live="polite">{view.message || (view.status === 'ready' ? 'Acerte o ponto mais baixo para subir. Cada acerto vale 1.' : '')}</p>
  </section>;
}
