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

function drawSquat(canvas: HTMLCanvasElement, depth: number, charged = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(canvas.width / 320, 0, 0, canvas.height / 156, 0, 0);
  ctx.clearRect(0, 0, 320, 156);
  const hip = { x: 152 - depth * 24, y: 94 + depth * 23 };
  const shoulder = { x: 156 + depth * 7, y: hip.y - 44 + depth * 8 };
  const head = { x: shoulder.x + 4, y: shoulder.y - 17 };
  const line = (points: [number, number][], color: string | CanvasGradient, width: number) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  const circle = (x: number, y: number, radius: number, color: string | CanvasGradient) => {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  };
  const shade = (x1: number, y1: number, x2: number, y2: number, light: string, dark: string) => {
    const fill = ctx.createLinearGradient(x1, y1, x2, y2);
    fill.addColorStop(0, light); fill.addColorStop(1, dark);
    return fill;
  };
  ctx.fillStyle = '#0b153d';
  ctx.beginPath(); ctx.ellipse(156, 143, 76, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = charged ? '#63f5ca' : '#536fde';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(77, 140); ctx.lineTo(243, 140); ctx.stroke();
  if (charged) {
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      circle(157 + Math.cos(angle) * 92, 83 + Math.sin(angle) * 46, i % 2 ? 2 : 3, '#8dffe1');
    }
  }
  const farKnee: [number, number] = [148 + depth * 18, 108 + depth * 5];
  const nearKnee: [number, number] = [167 + depth * 20, 109 + depth * 5];
  const skin = shade(151, shoulder.y, 199, shoulder.y + 34, '#ffe2c5', '#c87668');
  const jersey = shade(shoulder.x - 18, shoulder.y - 8, hip.x + 25, hip.y, '#9cbdff', '#3d5ce0');
  line([farKnee, [139, 132]], '#cc826f', 10);
  line([nearKnee, [158, 132]], skin, 12);
  line([[hip.x - 4, hip.y], farKnee], '#222b5c', 17);
  line([[hip.x + 8, hip.y + 1], nearKnee], shade(hip.x, hip.y, nearKnee[0], nearKnee[1], '#4b5899', '#1e2a64'), 20);
  line([[131, 137], [147, 137]], '#8497d6', 10);
  line([[151, 137], [171, 137]], '#f1f5ff', 11);
  line([[151, 141], [172, 141]], '#a5b8ec', 2);
  line([[hip.x + 3, hip.y - 9], [shoulder.x, shoulder.y + 3]], jersey, 32);
  line([[hip.x - 8, hip.y - 7], [shoulder.x - 11, shoulder.y + 10]], '#a8caff', 2);
  line([[shoulder.x - 10, shoulder.y], [shoulder.x - 24, shoulder.y + 15], [shoulder.x - 31, shoulder.y + 4]], '#ce8a73', 10);
  line([[shoulder.x + 11, shoulder.y], [shoulder.x + 30, shoulder.y + 16], [shoulder.x + 37, shoulder.y + 3]], skin, 12);
  line([[shoulder.x - 61, shoulder.y + 3], [shoulder.x + 65, shoulder.y + 3]], '#c8d7ff', 4);
  for (const offset of [-52, 56]) {
    line([[shoulder.x + offset, shoulder.y - 8], [shoulder.x + offset, shoulder.y + 15]], '#91a8ff', 12);
    line([[shoulder.x + offset, shoulder.y - 6], [shoulder.x + offset, shoulder.y + 12]], '#536ad4', 6);
  }
  circle(shoulder.x - 30, shoulder.y + 3, 5, '#eaa489');
  circle(shoulder.x + 37, shoulder.y + 3, 5, '#ffc5a1');
  circle(head.x, head.y, 20, '#282748');
  circle(head.x + 2, head.y + 4, 17, shade(head.x, head.y - 12, head.x + 14, head.y + 19, '#ffe2be', '#e59a83'));
  circle(head.x - 14, head.y + 6, 5, '#eba68c');
  line([[head.x - 14, head.y - 2], [head.x - 8, head.y - 8], [head.x + 3, head.y - 8], [head.x + 13, head.y - 13]], shade(head.x, head.y - 18, head.x, head.y, '#665177', '#24213e'), 12);
  circle(head.x - 2, head.y + 4, 2.2, '#2a233b');
  circle(head.x + 10, head.y + 3, 2.2, '#2a233b');
  line([[head.x + 3, head.y + 12], [head.x + 6, head.y + 13], [head.x + 10, head.y + 10]], '#974e55', 1.7);
}

export function SquatGame({ available, endAt }: { available: boolean; endAt: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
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
    if (!canPlay && attempt.current) finish(available ? 'Descanso pausado' : 'Descanso encerrado');
    if (canvas.current && !attempt.current) drawSquat(canvas.current, 0);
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
      if (canvas.current) drawSquat(canvas.current, reducedMotion ? (onTarget ? 1 : 0) : depth, onTarget);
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
  const caption = !canPlay ? (available ? 'Inicie ou retome o descanso' : 'Conclua outra série para jogar') : view.status === 'playing'
    ? 'Toque quando o marcador entrar no verde' : view.status === 'over' ? 'Tentar de novo' : 'Toque para jogar';

  return <section className="squat-game" aria-label="Mini jogo Ponto de virada">
    <header><span><Crosshair size={17} /> Ponto de virada</span><b aria-label={`${view.score} pontos`}><Zap size={14} /> {view.score}</b></header>
    <button ref={arena} type="button" className="squat-arena" disabled={!canPlay} onClick={tap} onKeyDown={event => { if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault(); }} aria-label={caption}>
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
