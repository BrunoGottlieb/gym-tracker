import { useEffect, useRef, useState } from 'react';
import { Crosshair, Zap } from 'lucide-react';
import './squatGame.css';

const roundLimit = 60_000;
const target = .83;
const halfWindow = (score: number) => Math.max(.037, .07 - score * .003);
const descentTime = (score: number) => Math.max(610, 1170 - score * 54);

type Attempt = { started: number; phaseAt: number; score: number; rising: boolean };
type View = { status: 'ready' | 'playing' | 'over'; score: number; message: string };

function drawSquat(canvas: HTMLCanvasElement, depth: number, charged = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 320, 156);
  const hip = { x: 152 - depth * 21, y: 91 + depth * 29 };
  const shoulder = { x: 156 + depth * 7, y: hip.y - 44 + depth * 8 };
  const head = { x: shoulder.x + 4, y: shoulder.y - 17 };
  const line = (points: [number, number][], color: string, width: number) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  const circle = (x: number, y: number, radius: number, color: string) => {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  };
  ctx.fillStyle = '#0e215a';
  ctx.beginPath(); ctx.ellipse(156, 143, 79, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = charged ? '#63f5ca' : '#536fde';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(77, 140); ctx.lineTo(243, 140); ctx.stroke();
  if (charged) {
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      circle(157 + Math.cos(angle) * 92, 83 + Math.sin(angle) * 46, i % 2 ? 2 : 3, '#8dffe1');
    }
  }
  line([[hip.x, hip.y], [146 + depth * 15, 109 + depth * 14], [138, 133]], '#243c8a', 15);
  line([[hip.x + 9, hip.y], [162 + depth * 20, 111 + depth * 9], [157, 133]], '#344caf', 17);
  line([[132, 137], [147, 137]], '#a7aff7', 8);
  line([[152, 138], [170, 138]], '#fff', 8);
  line([[hip.x + 5, hip.y - 5], [shoulder.x, shoulder.y]], '#778bff', 31);
  line([[shoulder.x - 10, shoulder.y], [shoulder.x - 25, shoulder.y + 18], [shoulder.x - 32, shoulder.y + 4]], '#dc927d', 9);
  line([[shoulder.x + 10, shoulder.y], [shoulder.x + 33, shoulder.y + 15], [shoulder.x + 37, shoulder.y + 2]], '#f4b39a', 10);
  line([[shoulder.x - 60, shoulder.y + 3], [shoulder.x + 65, shoulder.y + 3]], '#c8d7ff', 4);
  for (const offset of [-52, 56]) {
    line([[shoulder.x + offset, shoulder.y - 8], [shoulder.x + offset, shoulder.y + 15]], '#91a8ff', 12);
    line([[shoulder.x + offset, shoulder.y - 6], [shoulder.x + offset, shoulder.y + 12]], '#536ad4', 6);
  }
  circle(head.x, head.y, 19, '#28366f');
  circle(head.x + 2, head.y + 4, 16, '#ffc4a5');
  circle(head.x - 3, head.y + 4, 2, '#232f58');
  circle(head.x + 9, head.y + 3, 2, '#232f58');
  line([[head.x + 1, head.y + 11], [head.x + 5, head.y + 11]], '#974e55', 1.5);
  circle(head.x - 10, head.y - 9, 7, '#28366f');
}

export function SquatGame({ available, endAt }: { available: boolean; endAt: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const arena = useRef<HTMLButtonElement>(null);
  const attempt = useRef<Attempt | null>(null);
  const deadline = useRef(endAt);
  deadline.current = endAt;
  const [view, setView] = useState<View>({ status: 'ready', score: 0, message: '' });
  const canPlay = available && endAt !== null;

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
      if (deadline.current === null || Date.now() >= deadline.current) { finish('Descanso encerrado'); return; }
      if (now - current.started >= roundLimit) { finish('Um minuto de jogo'); return; }
      const elapsed = now - current.phaseAt;
      if (current.rising && elapsed >= 330) {
        current.rising = false;
        current.phaseAt = now;
        arena.current?.removeAttribute('data-hit');
      }
      const progress = current.rising ? target : Math.max(0, (now - current.phaseAt) / descentTime(current.score));
      if (!current.rising && progress > target + halfWindow(current.score)) { finish('Passou do ponto!'); return; }
      const onTarget = !current.rising && Math.abs(progress - target) <= halfWindow(current.score);
      const depth = current.rising ? Math.max(0, 1 - elapsed / 300) : Math.min(1, progress / target);
      if (canvas.current) drawSquat(canvas.current, reducedMotion ? (onTarget ? 1 : 0) : depth, onTarget);
      if (marker.current) marker.current.style.left = `${Math.min(1, progress) * 100}%`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [canPlay, view.status]);

  function tap() {
    if (!canPlay || endAt === null || Date.now() >= endAt) return;
    const now = performance.now();
    const current = attempt.current;
    if (!current) {
      attempt.current = { started: now, phaseAt: now, score: 0, rising: false };
      arena.current?.removeAttribute('data-hit');
      setView({ status: 'playing', score: 0, message: '' });
      return;
    }
    if (now - current.started >= roundLimit) { finish('Um minuto de jogo'); return; }
    if (current.rising) return;
    const progress = (now - current.phaseAt) / descentTime(current.score);
    if (Math.abs(progress - target) > halfWindow(current.score)) {
      finish(progress < target ? 'Foi cedo!' : 'Passou do ponto!');
      return;
    }
    current.score++;
    current.rising = true;
    current.phaseAt = now;
    arena.current?.setAttribute('data-hit', String(current.score));
    setView({ status: 'playing', score: current.score, message: '' });
  }

  const windowSize = halfWindow(view.score);
  const caption = !available ? 'Conclua outra série para jogar' : !canPlay ? 'Inicie ou retome o descanso' : view.status === 'playing'
    ? 'Toque quando o marcador entrar no verde' : view.status === 'over' ? 'Tentar de novo' : 'Toque para jogar';

  return <section className="squat-game" aria-label="Mini jogo Ponto de virada">
    <header><span><Crosshair size={17} /> Ponto de virada</span><b aria-label={`${view.score} pontos`}><Zap size={14} /> {view.score}</b></header>
    <button ref={arena} type="button" className="squat-arena" disabled={!canPlay} onClick={tap} onKeyDown={event => { if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault(); }} aria-label={caption}>
      <canvas ref={canvas} width="320" height="156" aria-hidden="true" />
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
