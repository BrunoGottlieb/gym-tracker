import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Coins, RotateCw } from 'lucide-react';
import { AvatarArt } from './AvatarArt';
import type { AvatarConfig } from './avatars';
import { rouletteBets, rouletteColor, rouletteQuote, rouletteStakes, rouletteWheel, type RoulettePick, type RouletteResult, type RouletteStake } from './roulette';
import './roulette.css';

const step = 360 / rouletteWheel.length;
const colors = { green: '#238565', red: '#bc3b50', black: '#2b2c49' };
const rotorPaint = `conic-gradient(from ${-step / 2}deg, ${rouletteWheel.map((n, i) =>
  `${colors[rouletteColor(n)]} ${i * step}deg ${(i + 1) * step}deg`).join(', ')})`;
const normalize = (angle: number) => ((angle % 360) + 360) % 360;
const rotate = (angle: number) => `rotate(${angle}deg)`;

export function RouletteGame({ avatar, balance, onSpin, onClose }: {
  avatar: AvatarConfig; balance: number; onClose: () => void;
  onSpin: (picks: RoulettePick[], stake: RouletteStake) => RouletteResult | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const wheel = useRef<HTMLDivElement>(null), orbit = useRef<HTMLDivElement>(null), ball = useRef<HTMLSpanElement>(null);
  const angles = useRef({ wheel: 0, ball: 0 });
  const animations = useRef<Animation[]>([]);
  const busy = useRef(false);
  const [picks, setPicks] = useState<(RoulettePick | null)[]>([null, null, null]);
  const [stake, setStake] = useState<RouletteStake>(1);
  const [spinning, setSpinning] = useState(false);
  const [pendingBalance, setPendingBalance] = useState(0);
  const [result, setResult] = useState<RouletteResult | null>(null);
  const [error, setError] = useState('');
  const selected = picks.filter(pick => pick !== null);
  const { multiplier } = rouletteQuote(selected);
  const labels = rouletteBets.flatMap(group => group.filter(option => selected.includes(option.id)).map(option => option.label));

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      animations.current.forEach(animation => animation.cancel());
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);

  async function spin() {
    if (busy.current || !multiplier || balance < stake || !wheel.current || !orbit.current || !ball.current) return;
    const next = onSpin(selected, stake);
    if (!next) { setError('Confira seu saldo e tente novamente.'); return; }
    busy.current = true;
    setError('');
    setResult(null);
    setPendingBalance(balance - stake);
    setSpinning(true);
    const finalBall = 42;
    const pocketIndex = rouletteWheel.findIndex(n => n === next.number);
    const finalWheel = normalize(finalBall - pocketIndex * step);
    const from = angles.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 350 : 11500;
    const wheelEnd = from.wheel + 360 * 4 + normalize(finalWheel - from.wheel);
    const ballEnd = from.ball - 360 * 8 - normalize(from.ball - finalBall);
    wheel.current.style.transform = rotate(finalWheel);
    orbit.current.style.transform = rotate(finalBall);
    ball.current.style.top = '20%';
    angles.current = { wheel: finalWheel, ball: finalBall };
    animations.current = reduced ? [orbit.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration })] : [
      wheel.current.animate([{ transform: rotate(from.wheel) }, { transform: rotate(wheelEnd) }], { duration, easing: 'cubic-bezier(.13,.62,.24,1)' }),
      orbit.current.animate([{ transform: rotate(from.ball) }, { transform: rotate(ballEnd) }], { duration, easing: 'cubic-bezier(.12,.77,.27,1)' }),
      ball.current.animate([{ top: '4%' }, { top: '4%', offset: .7 }, { top: '22%', offset: .88 }, { top: '20%' }], { duration }),
    ];
    try { await Promise.all(animations.current.map(animation => animation.finished)); }
    catch { return; }
    busy.current = false;
    setSpinning(false);
    setResult(next);
  }

  const close = () => { if (!busy.current) onClose(); };
  return <dialog ref={dialog} className="roulette-screen" aria-labelledby="roulette-title" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="roulette-content">
      <header className="roulette-header">
        <button className="icon-button" type="button" onClick={close} disabled={spinning} aria-label="Voltar ao perfil"><ArrowLeft size={22} /></button>
        <h2 id="roulette-title">Roleta</h2>
        <span className="coin-balance"><Coins size={16} /><b>{spinning ? pendingBalance : balance} moedas</b></span>
      </header>
      <div className="roulette-stage" aria-hidden="true">
        <AvatarArt avatar={avatar} className="roulette-avatar" />
        <div className="roulette-wheel">
          <div ref={wheel} className="roulette-rotor" style={{ backgroundImage: rotorPaint }}>
            {rouletteWheel.map((number, i) => {
              const rad = i * step * Math.PI / 180;
              return <span key={number} className="roulette-number" style={{ left: `${50 + Math.sin(rad) * 43}%`, top: `${50 - Math.cos(rad) * 43}%`, transform: `translate(-50%,-50%) rotate(${i * step}deg)` }}>{number}</span>;
            })}
            <div className="roulette-hub" />
          </div>
          <div ref={orbit} className="roulette-orbit"><span ref={ball} className="roulette-ball" /></div>
        </div>
      </div>
      <div className="roulette-bets">
        {rouletteBets.map((group, index) => <div className="roulette-bet-row" key={group[0].id} role="group" aria-label={['Cor', 'Paridade', 'Faixa de números'][index]}>
          {group.map(option => <button key={option.id} type="button" data-pick={option.id} aria-pressed={picks[index] === option.id} disabled={spinning} onClick={() => { setPicks(picks.map((pick, i) => i === index ? (pick === option.id ? null : option.id) : pick)); setResult(null); }}>{option.label}{picks[index] === option.id && <Check size={15} aria-hidden="true" />}</button>)}
        </div>)}
      </div>
      <div className="roulette-stakes" role="group" aria-label="Valor da aposta">
        {rouletteStakes.map(value => <button key={value} type="button" aria-label={value === 1 ? 'Apostar 1 moeda' : `Apostar ${value} moedas`} aria-pressed={stake === value} disabled={spinning} onClick={() => { setStake(value); setResult(null); }}>{value}</button>)}
      </div>
      <section className="roulette-ticket">
        <h3>{labels.join(' + ') || 'Escolha sua aposta'}</h3>
        <dl><div><dt>Aposta</dt><dd>{stake}</dd></div><div><dt>Multiplicador</dt><dd>{multiplier ? `×${multiplier}` : '—'}</dd></div><div><dt>Retorno total</dt><dd>{multiplier ? stake * multiplier : '—'}</dd></div></dl>
        <p role="status">{error || (spinning ? 'A bolinha está girando…' : result ? `Saiu ${result.number}${result.number ? rouletteColor(result.number) === 'red' ? ' vermelho' : ' preto' : ' verde'} · ${result.payout ? `Retorno de ${result.payout} moedas` : 'Aposta perdida'}` : balance < stake ? 'Saldo insuficiente para esta aposta.' : 'Todas as escolhas precisam acertar. O zero perde.')}</p>
      </section>
      <button type="button" className="primary full-width roulette-spin" disabled={spinning || !multiplier || balance < stake} onClick={() => void spin()}><RotateCw size={19} /> {spinning ? 'Girando…' : `Girar por ${stake} ${stake === 1 ? 'moeda' : 'moedas'}`}</button>
    </div>
  </dialog>;
}
