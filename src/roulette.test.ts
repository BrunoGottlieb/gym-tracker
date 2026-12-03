import { describe, expect, it } from 'vitest';
import { avatarWallet, walletBalance } from './avatars';
import { createInitialState } from './data';
import { createBackup, parseBackup } from './domain';
import { rouletteColor, rouletteQuote, rouletteWheel, settleRoulette } from './roulette';

describe('roulette', () => {
  it('uses unique European pockets and prices combos by their actual intersection', () => {
    expect(new Set(rouletteWheel).size).toBe(37);
    expect(rouletteColor(0)).toBe('green');
    expect(rouletteColor(32)).toBe('red');
    expect(rouletteColor(15)).toBe('black');
    expect(rouletteQuote(['red']).multiplier).toBe(2);
    expect(rouletteQuote(['red', 'even']).multiplier).toBe(4);
    expect(rouletteQuote(['black', 'even'])).toMatchObject({ multiplier: 3 });
    expect(rouletteQuote(['black', 'even']).pockets).toHaveLength(10);
    expect(rouletteQuote(['black', 'odd'])).toMatchObject({ multiplier: 4 });
    expect(rouletteQuote(['black', 'odd']).pockets).toHaveLength(8);
    expect(rouletteQuote(['red', 'black']).multiplier).toBe(0);
    expect(rouletteQuote(['even']).pockets).not.toContain(0);
  });

  it('settles against the current wallet, persists the net, and rejects unaffordable bets', () => {
    const state = createInitialState();
    state.avatarWallets!.original = { awards: { fixture: 4 }, purchases: {}, gifts: [] };
    const win = settleRoulette(state, ['red', 'even'], 2, () => 32)!;
    expect(win.result).toEqual({ number: 32, stake: 2, payout: 8, balance: 10 });
    const loss = settleRoulette(win.state, ['red', 'even'], 4, () => 0)!;
    expect(loss.result.payout).toBe(0);
    expect(walletBalance(avatarWallet(parseBackup(createBackup(loss.state))))).toBe(6);
    expect(walletBalance(avatarWallet(loss.state, 'sheet'))).toBe(0);
    expect(settleRoulette(createInitialState(), ['red'], 1, () => { throw new Error('unexpected roll'); })).toBeNull();
  });

  it('accepts the higher stakes when the wallet has enough coins', () => {
    const state = createInitialState();
    state.avatarWallets!.original = { awards: { fixture: 16 }, purchases: {}, gifts: [] };
    const loss = settleRoulette(state, ['black'], 8, () => 0)!;
    expect(loss.result.balance).toBe(8);
    expect(settleRoulette(loss.state, ['black'], 16)).toBeNull();
    expect(settleRoulette(state, ['black'], 16, () => 15)?.result.payout).toBe(32);
  });
});
