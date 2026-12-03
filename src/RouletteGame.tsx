import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Coins, History, RotateCw } from 'lucide-react';
import { AvatarArt } from './AvatarArt';
import type { AvatarConfig, RouletteHistoryEntry } from './avatars';
import { rouletteBetLabel, rouletteBets, rouletteColor, rouletteQuote, rouletteStakes, rouletteWheel, type RoulettePick, type RouletteResult, type RouletteStake } from './roulette';
import './roulette.css';

const step = 360 / rouletteWheel.length;
const colors = { green: '#238565', red: '#bc3b50', black: '#2b2c49' };
const rotorPaint = `conic-gradient(from ${-step / 2}deg, ${rouletteWheel.map((n, i) =>
  `${colors[rouletteColor(n)]} ${i * step}deg ${(i + 1) * step}deg`).join(', ')})`;
const normalize = (angle: number) => ((angle % 360) + 360) % 360;
const rotate = (angle: number) => `rotate(${angle}deg)`;
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const boardNumbers = [3, 2, 1].flatMap(start => Array.from({ length: 12 }, (_, i) => start + i * 3));
const pocketColorLabel = { red: 'vermelho', black: 'preto', green: 'verde' };

function RouletteBoard({ pockets, landed }: { pockets: readonly number[]; landed?: number }) {
  return <section className="roulette-board-panel" aria-label="Tabuleiro da roleta">
    <div className="roulette-board">
      {[0, ...boardNumbers].map(number => <span key={number} data-color={rouletteColor(number)}
        data-winning={pockets.includes(number) || undefined} data-landed={landed === number || undefined}>
        {number}<span className="sr-only"> {pocketColorLabel[rouletteColor(number)]}{pockets.includes(number) ? ', na aposta' : ''}{landed === number ? ', sorteado' : ''}</span>
      </span>)}
    </div>
    <p><i />{pockets.length} {pockets.length === 1 ? 'casa premiada' : 'casas premiadas'}</p>
  </section>;
}

function RouletteHistory({ entries }: { entries: readonly RouletteHistoryEntry[] }) {
  if (!entries.length) return <p className="roulette-history-empty">Os próximos giros vão aparecer aqui.</p>;
  return <ol className="roulette-history">{entries.map((entry, index) => <li key={`${entry.at}:${index}`}>
    <span className="roulette-history-pocket" data-color={rouletteColor(entry.number)} aria-label={`Saiu ${entry.number} ${pocketColorLabel[rouletteColor(entry.number)]}`}>{entry.number}</span>
    <div><strong>{entry.bet}</strong><time dateTime={new Date(entry.at).toISOString()}>{dateFormat.format(entry.at)}</time></div>
    <div className="roulette-history-coins"><strong>{entry.payout ? `Retorno: ${entry.payout}` : 'Perdeu'}</strong><small>Aposta: {entry.stake} {entry.stake === 1 ? 'moeda' : 'moedas'}</small></div>
  </li>)}</ol>;
}

export function RouletteGame({ avatar, balance, history, onSpin, onClose }: {
  avatar: AvatarConfig; balance: number; history: readonly RouletteHistoryEntry[]; onClose: () => void;
  onSpin: (picks: RoulettePick[], stake: RouletteStake) => RouletteResult | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const wheel = useRef<HTMLDivElement>(null), orbit = useRef<HTMLDivElement>(null), ball = useRef<HTMLSpanElement>(null);
  const angles = useRef({ wheel: 0, ball: 0 });
  const animations = useRef<Animation[]>([]);
  const busy = useRef(false);
  const [picks, setPicks] = useState<(RoulettePick | null)[]>([null, null]);
  const [stake, setStake] = useState<RouletteStake>(1);
  const [spinning, setSpinning] = useState(false);
  const [pendingBalance, setPendingBalance] = useState(0);
  const [result, setResult] = useState<RouletteResult | null>(null);
  const [error, setError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const selected = picks.filter(pick => pick !== null);
  const { multiplier, pockets } = rouletteQuote(selected);
  const showBoard = spinning || result !== null;

  function selectPick(index: number, option: RoulettePick) {
    setError('');
    setPicks(previous => {
      const next = previous.map((pick, i) => i === index ? (pick === option ? null : option) : pick);
      if (option === 'zero') next[1] = null;
      if (index === 1 && next[1] && next[0] === 'zero') next[0] = null;
      return next;
    });
  }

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

  const close = () => { if (!busy.current) { if (historyOpen) setHistoryOpen(false); else onClose(); } };
  return <dialog ref={dialog} className="roulette-screen" aria-labelledby="roulette-title" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="roulette-content">
      <header className="roulette-header">
        <div className="roulette-nav">
          <button className="icon-button" type="button" onClick={close} disabled={spinning} aria-label={historyOpen ? 'Voltar à roleta' : 'Voltar ao perfil'}><ArrowLeft size={22} /></button>
          {!historyOpen && <button className="icon-button" type="button" onClick={() => setHistoryOpen(true)} disabled={spinning} aria-label="Histórico da roleta"><History size={20} /></button>}
        </div>
        <h2 id="roulette-title">{historyOpen ? 'Histórico' : 'Roleta'}</h2>
        <span className="coin-balance"><Coins size={16} /><b>{spinning ? pendingBalance : balance} moedas</b></span>
      </header>
      {historyOpen && <RouletteHistory entries={history} />}
      <div hidden={historyOpen}>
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
      {showBoard ? <RouletteBoard pockets={pockets} landed={result?.number} /> : <>
      <div className="roulette-bets">
        {rouletteBets.map((group, index) => <div className="roulette-bet-row" key={group[0].id} role="group" aria-label={index === 0 ? 'Cor ou zero' : 'Faixa de números'}>
          {group.map(option => <button key={option.id} type="button" data-pick={option.id} aria-pressed={picks[index] === option.id} onClick={() => selectPick(index, option.id)}>{option.label}{picks[index] === option.id && <Check size={15} aria-hidden="true" />}</button>)}
        </div>)}
      </div>
      <div className="roulette-stakes" role="group" aria-label="Valor da aposta">
        {rouletteStakes.map(value => <button key={value} type="button" aria-label={value === 1 ? 'Apostar 1 moeda' : `Apostar ${value} moedas`} aria-pressed={stake === value} onClick={() => { setStake(value); setError(''); }}>{value}</button>)}
      </div>
      </>}
      {result ? <section className="roulette-ticket roulette-result" aria-label="Resultado da aposta" role="status" data-outcome={result.payout ? 'win' : 'loss'}>
        <div className="roulette-result-heading">
          <span className="roulette-history-pocket" data-color={rouletteColor(result.number)}>{result.number}</span>
          <div><h3>{result.payout ? 'Aposta ganha' : 'Aposta perdida'}</h3><p>Saiu {result.number} {pocketColorLabel[rouletteColor(result.number)]}</p></div>
        </div>
        <dl>
          <div><dt>Tua aposta</dt><dd>{rouletteBetLabel(selected)}</dd><small>{result.stake} {result.stake === 1 ? 'moeda' : 'moedas'}</small></div>
          <div><dt>{result.payout ? 'Lucro' : 'Perda'}</dt><dd>{result.payout ? `+${result.payout - result.stake}` : `−${result.stake}`} {Math.abs(result.payout - result.stake) === 1 ? 'moeda' : 'moedas'}</dd><small>{result.payout} de retorno total</small></div>
        </dl>
      </section> : <section className="roulette-ticket">
        <h3>{rouletteBetLabel(selected) || 'Escolha sua aposta'}</h3>
        <dl><div><dt>Aposta</dt><dd>{stake}</dd></div><div><dt>Multiplicador</dt><dd>{multiplier ? `×${multiplier}` : '—'}</dd></div><div><dt>Retorno total</dt><dd>{multiplier ? stake * multiplier : '—'}</dd></div></dl>
        <p role="status">{error || (spinning ? 'A bolinha está girando…' : balance < stake ? 'Saldo insuficiente para esta aposta.' : selected.includes('zero') ? 'A aposta vence se sair 0.' : 'O zero vence apenas a aposta em Zero.')}</p>
      </section>}
      <button type="button" className="primary full-width roulette-spin" disabled={spinning || (!result && (!multiplier || balance < stake))} onClick={() => { if (result) setResult(null); else void spin(); }}><RotateCw size={19} /> {spinning ? 'Girando…' : result ? 'Nova aposta' : `Girar por ${stake} ${stake === 1 ? 'moeda' : 'moedas'}`}</button>
      </div>
    </div>
  </dialog>;
}
