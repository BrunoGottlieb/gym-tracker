import { avatarWallet, walletBalance } from './avatars';
import type { AppState } from './types';

export const rouletteWheel = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26] as const;
export const rouletteBets = [
  [{ id: 'red', label: 'Vermelho' }, { id: 'black', label: 'Preto' }, { id: 'zero', label: 'Zero' }],
  [{ id: 'low', label: '1–18' }, { id: 'high', label: '19–36' }],
] as const;
export const rouletteStakes = [1, 2, 4, 8, 16] as const;
export type RoulettePick = typeof rouletteBets[number][number]['id'];
export type RouletteStake = typeof rouletteStakes[number];
export const rouletteBetLabel = (picks: readonly RoulettePick[]) => rouletteBets.flatMap(group =>
  group.filter(option => picks.includes(option.id)).map(option => option.label)).join(' + ');
export const rouletteColor = (number: number) => number === 0 ? 'green' : rouletteWheel.indexOf(number as typeof rouletteWheel[number]) % 2 === 1 ? 'red' : 'black';
const matches: Record<RoulettePick, (n: number) => boolean> = {
  red: n => rouletteColor(n) === 'red', black: n => rouletteColor(n) === 'black',
  zero: n => n === 0,
  low: n => n >= 1 && n <= 18, high: n => n >= 19,
};

export function rouletteQuote(picks: readonly RoulettePick[]) {
  if (!picks.length || rouletteBets.some(group => picks.filter(pick => group.some(option => option.id === pick)).length > 1) ||
    picks.some(pick => !Object.hasOwn(matches, pick))) return { pockets: [], multiplier: 0 };
  const pockets = rouletteWheel.filter(n => picks.every(pick => matches[pick](n)));
  return { pockets, multiplier: pockets.length ? Math.floor(36 / pockets.length) : 0 };
}

export interface RouletteResult { number: number; stake: RouletteStake; payout: number; balance: number }

export function settleRoulette(state: AppState, picks: readonly RoulettePick[], stake: RouletteStake, draw = drawPocket) {
  const person = state.selectedPlan ?? 'original';
  const wallet = avatarWallet(state, person), balance = walletBalance(wallet);
  const { pockets, multiplier } = rouletteQuote(picks);
  if (!rouletteStakes.includes(stake) || balance < stake || !multiplier) return null;
  const number = draw();
  if (!Number.isInteger(number) || number < 0 || number > 36) return null;
  const payout = pockets.some(n => n === number) ? stake * multiplier : 0;
  const rouletteNet = (wallet.rouletteNet ?? 0) + payout - stake;
  if (Math.abs(rouletteNet) > 100_000_000) return null;
  const result: RouletteResult = { number, stake, payout, balance: balance + payout - stake };
  const entry = { at: Date.now(), bet: rouletteBetLabel(picks), number, stake, payout };
  const rouletteHistory = [entry, ...(wallet.rouletteHistory ?? [])];
  return { result, state: { ...state, avatarWallets: { ...state.avatarWallets, [person]: { ...wallet, rouletteNet, rouletteHistory } } } };
}

function drawPocket() {
  const sample = new Uint32Array(1);
  const limit = Math.floor(2 ** 32 / rouletteWheel.length) * rouletteWheel.length;
  do { crypto.getRandomValues(sample); } while (sample[0] >= limit);
  return sample[0] % rouletteWheel.length;
}
