import { describe, expect, it } from 'vitest';
import { avatarEquipment, avatarWallet, buyAvatarOutfit, defaultAvatars, outfitCart, ownsEquipment, profileAvatar, walletBalance } from './avatars';
import { createInitialState } from './data';
import { addSessionSet, beginWorkout, createBackup, editHistorySession, finishSession, parseBackup, validateState } from './domain';
import { profileBackup, restoreProfile, canReplaceEmptyCloudSeed } from './CloudBackup';
import { personalXP, sessionCoinXP, sessionXP, workoutResult, XP_FRESH_START } from './gamification';
import { migrateState } from './migrations';
import { sharedAvatarPayload } from './useSharedAvatars';
import type { AppState } from './types';

const now = XP_FRESH_START + 100000;
function finish(state = createInitialState(), sets = 3) {
  let next = beginWorkout(state, state.workouts[0], undefined, now);
  next.active!.exercises.forEach(e => delete e.xpBoost);
  if (sets > 3) next = addSessionSet(next, next.active!.exercises[0].exerciseId);
  next.active!.exercises[0].done.fill(true);
  return { before: next, after: finishSession(next, now + 60000) };
}
function funded() {
  const state = createInitialState();
  state.avatarWallets!.original = { awards: { earned: 500 }, purchases: {}, gifts: [] };
  return state;
}

it('claims the Christmas hat only in December and keeps it after the offer in São Paulo', () => {
  const november = Date.parse('2026-12-01T02:59:59Z');
  const december = november + 1000;
  const january = Date.parse('2027-01-01T03:00:00Z');
  const state = funded();
  const draft = { ...defaultAvatars.original, head: 'santa-hat' as const };
  expect(outfitCart(avatarWallet(state), draft, november)[0].price).toBe(60);
  expect(outfitCart(avatarWallet(state), draft, december)[0].price).toBe(0);
  expect(outfitCart(avatarWallet(state), draft, january - 1)[0].price).toBe(0);
  expect(outfitCart(avatarWallet(state), draft, january)[0].price).toBe(60);
  expect(buyAvatarOutfit(state, draft, { now: january, maxCost: 0 })).toBe(state);
  const claimed = buyAvatarOutfit(state, draft, { now: december, maxCost: 0 });
  const restored = parseBackup(createBackup(claimed));
  expect(walletBalance(avatarWallet(restored))).toBe(500);
  expect(avatarWallet(restored).purchases['head:santa-hat']).toBe(0);
  expect(outfitCart(avatarWallet(restored), draft, january)).toEqual([]);
  expect(profileAvatar(restored).head).toBe('santa-hat');
  const paid = buyAvatarOutfit(state, draft, { now: january, maxCost: 60 });
  expect(walletBalance(avatarWallet(paid))).toBe(440);
});
describe('avatar coin shop', () => {
  it('charges once for a background, includes it in a mixed outfit and restores it with ownership', () => {
    const state = funded();
    const draft = { ...defaultAvatars.original, background: 'pico-ao-amanhecer', extra: 'watch' } as const;
    const cart = outfitCart(avatarWallet(state), draft, now);
    expect(cart.map(item => item.key)).toEqual(['extra:watch', 'background:pico-ao-amanhecer']);
    expect(buyAvatarOutfit(state, draft, { now, maxCost: 114 })).toBe(state);
    const purchased = buyAvatarOutfit(state, draft, { now, maxCost: 115 });
    expect(walletBalance(avatarWallet(purchased))).toBe(385);
    expect(profileAvatar(purchased)).toMatchObject({ background: draft.background, extra: draft.extra });
    const restored = restoreProfile(state, profileBackup(purchased));
    expect(profileAvatar(restored).background).toBe(draft.background);
    expect(sharedAvatarPayload(restored)?.avatar).not.toHaveProperty('background');
    const reset = buyAvatarOutfit(restored, { background: 'none' }, { now, maxCost: 0 });
    expect(profileAvatar(reset).background).toBe('none');
    const reused = buyAvatarOutfit(reset, { background: draft.background }, { now, maxCost: 0 });
    expect(profileAvatar(reused).background).toBe(draft.background);
    expect(walletBalance(avatarWallet(reused))).toBe(385);
  });

  it('makes the blue cap the cheapest head item and orders face prices as requested', () => {
    const heads = [...avatarEquipment.head].filter(item => item.price > 0).sort((a, b) => a.price - b.price);
    expect(heads[0].id).toBe('cap');
    expect(heads[1].price).toBeGreaterThan(heads[0].price);
    const originalFaces = ['scar', 'earrings', 'eyepatch', 'monocle', 'star-glasses', 'sunglasses', 'deal-with-it'];
    expect([...avatarEquipment.face].filter(item => originalFaces.includes(item.id)).sort((a, b) => a.price - b.price).map(item => item.id)).toEqual(originalFaces);
  });
  it('keeps historical purchase costs and ownership intact after a catalog discount', () => {
    const state = funded();
    state.avatarWallets!.original!.purchases['head:headphones'] = 100;
    const next = buyAvatarOutfit(state, { head: 'headphones' });
    expect(walletBalance(avatarWallet(next))).toBe(400);
    expect(next.avatarWallets!.original!.purchases['head:headphones']).toBe(100);
    expect(profileAvatar(next).head).toBe('headphones');
  });
  it('awards coins only on finishing, includes extra-set XP, and never spends level XP', () => {
    const { before, after } = finish(undefined, 4);
    expect(walletBalance(avatarWallet(before))).toBe(0);
    expect(sessionXP(after.history[0]).xp).toBe(45);
    expect(walletBalance(avatarWallet(after))).toBe(9);
    expect(workoutResult(before, after, after.history[0]).coins).toBe(9);
    const paid = buyAvatarOutfit(after, { head: 'headband' });
    expect(walletBalance(avatarWallet(paid))).toBe(5);
    expect(personalXP(paid.history, 'original')).toBe(45);
    expect(finishSession(after)).toBe(after);
    const replay = finishSession({ ...after, active: before.active }, now + 60000);
    expect(walletBalance(avatarWallet(replay))).toBe(9);
  });
  it('purchases the full outfit atomically at level one and charges only newly owned items', () => {
    const initial = funded();
    const outfit = { head: 'headphones' as const, face: 'star-glasses' as const, shirt: 'skull-tee' as const, hair: 'long' as const };
    const cart = outfitCart(avatarWallet(initial), { ...defaultAvatars.original, ...outfit });
    expect(cart.reduce((a, item) => a + item.price, 0)).toBe(185);
    const next = buyAvatarOutfit(initial, outfit);
    expect(walletBalance(avatarWallet(next))).toBe(315);
    expect(profileAvatar(next)).toMatchObject(outfit);
    expect(personalXP(next.history, 'original')).toBe(0);
    expect(walletBalance(avatarWallet(buyAvatarOutfit(next, outfit)))).toBe(315);
    const removed = buyAvatarOutfit(next, { head: 'none', shirt: 'blue' });
    expect(walletBalance(avatarWallet(buyAvatarOutfit(removed, outfit)))).toBe(315);
    expect(initial.avatars).toBeUndefined();
  });
  it('rejects an unaffordable outfit without partially buying or changing free choices', () => {
    const state = finish().after;
    expect(buyAvatarOutfit(state, { hair: 'long', head: 'crown', extra: 'wristbands' })).toBe(state);
    expect(buyAvatarOutfit(state, { hair: 'bogus' } as never)).toBe(state);
    expect(buyAvatarOutfit(state, { person: 'sheet' } as never)).toBe(state);
    expect(buyAvatarOutfit(state, { head: 'headband' })).not.toBe(state);
  });
  it('keeps all hair, colors, skin and starter tops free, with the reduced price cap', () => {
    const state = buyAvatarOutfit(createInitialState(), { hair: 'afro', hairColor: 'red', skin: 'deep', shirt: 'mint' });
    expect(walletBalance(avatarWallet(state))).toBe(0);
    expect(profileAvatar(state)).toMatchObject({ hair: 'afro', skin: 'deep', shirt: 'mint' });
    const prices = Object.values(avatarEquipment).flatMap(items => items.map(item => item.price));
    expect(Math.max(...prices)).toBe(175);
    expect(Math.min(...prices.filter(n => n > 0))).toBe(3);
    const complete = beginWorkout(createInitialState(), createInitialState().workouts[0], undefined, now);
    complete.active!.exercises.forEach(e => e.done.fill(true));
    expect(Math.ceil(175 / Math.floor(sessionCoinXP(complete.active!) / 10))).toBe(7);
  });
  it('does not reclaim spent coins or award more when a historical workout changes or is deleted', () => {
    const { after } = finish();
    const paid = buyAvatarOutfit(after, { head: 'headband' });
    const edited = structuredClone(paid.history[0]); edited.exercises[0].done = [true, false, false];
    const next = editHistorySession(paid, edited);
    expect(walletBalance(avatarWallet(next))).toBe(4);
    expect(walletBalance(avatarWallet({ ...next, history: [] }))).toBe(4);
    expect(profileAvatar({ ...next, history: [] }).head).toBe('headband');
  });
  it('credits each legacy workout once, respects the XP reset, and preserves an already equipped legacy outfit', () => {
    const legacy = funded(); delete legacy.avatarWallets;
    const { after } = finish(legacy);
    const old: AppState = { ...after, avatarWallets: undefined, avatars: { original: { ...defaultAvatars.original, head: 'headband' } } };
    old.history.push({ ...structuredClone(old.history[0]), id: 'old-date', finishedAt: XP_FRESH_START - 1, startedAt: XP_FRESH_START - 60000 });
    const migrated = migrateState(old);
    expect(walletBalance(avatarWallet(migrated))).toBe(8);
    expect(profileAvatar(migrated).head).toBe('headband');
    expect(ownsEquipment(avatarWallet(migrated), 'head', 'headband')).toBe(true);
    expect(migrateState(migrated)).toEqual(migrated);
    expect(walletBalance(avatarWallet(migrateState({ ...migrated, history: [] })))).toBe(8);
  });
  it('keeps each profile wallet isolated and round-trips purchases and earnings through local/cloud backups', () => {
    const initial = funded();
    initial.avatarWallets!.sheet = { awards: { nick: 15 }, purchases: {}, gifts: [] };
    const paid = buyAvatarOutfit(initial, { head: 'crown' });
    expect(paid.avatarWallets!.sheet).toEqual(initial.avatarWallets!.sheet);
    expect(parseBackup(createBackup(paid))).toEqual(paid);
    const payload = profileBackup(paid);
    expect(Object.keys(JSON.parse(payload).data.avatarWallets)).toEqual(['original']);
    const restored = restoreProfile(initial, payload);
    expect(restored.avatarWallets!.original).toEqual(paid.avatarWallets!.original);
    expect(restored.avatarWallets!.sheet).toEqual(initial.avatarWallets!.sheet);
    expect(profileAvatar(restored).head).toBe('crown');
    expect(canReplaceEmptyCloudSeed(payload, profileBackup(initial))).toBe(false);
  });
  it('validates wallets and rejects negative balances or malformed purchases without damaging training data', () => {
    const state = funded();
    for (const wallet of [null, { awards: {}, purchases: {}, gifts: ['head:fake'] }, { awards: { a: -1 }, purchases: {}, gifts: [] }, { awards: { a: 1 }, purchases: { 'head:crown': 260 }, gifts: [] }, { awards: { a: 500 }, purchases: { 'head:fake': 2 }, gifts: [] }]) expect(validateState({ ...state, avatarWallets: { original: wallet } })).toBe(false);
    expect(validateState(buyAvatarOutfit(state, { head: 'crown' }))).toBe(true);
  });
});
