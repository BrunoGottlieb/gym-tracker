import { expect, it } from 'vitest';
import { buyAvatarOutfit, profileAvatar, avatarWallet, walletBalance } from './avatars';
import { profileBackup, restoreProfile, canReplaceEmptyCloudSeed } from './CloudBackup';
import { createInitialState } from './data';
import { deleteOutfit, equipSavedOutfit, saveCurrentOutfit } from './savedOutfits';

it('equips an owned outfit as a complete snapshot without charging again', () => {
  const state = createInitialState();
  state.avatarWallets!.original = { awards: { earned: 100 }, purchases: {}, gifts: [] };
  const bought = buyAvatarOutfit(state, { background: 'pico-ao-amanhecer', hair: 'long' });
  const saved = saveCurrentOutfit(bought, '  Amanhecer ');
  const outfit = saved.preferences.savedOutfits!.original![0];
  expect(outfit.name).toBe('Amanhecer');
  const changed = buyAvatarOutfit(saved, { background: 'none', hair: 'short', face: 'scar' });
  const equipped = equipSavedOutfit(changed, outfit.id);
  expect(profileAvatar(equipped)).toMatchObject({ background: 'pico-ao-amanhecer', hair: 'long', face: 'none' });
  expect(walletBalance(avatarWallet(equipped))).toBe(walletBalance(avatarWallet(changed)));
  const revoked = { ...equipped, avatarWallets: state.avatarWallets };
  expect(equipSavedOutfit(revoked, outfit.id)).toBe(revoked);
});

it('backs up only the current profile outfits and restores explicit deletions', () => {
  const empty = createInitialState();
  let saved = saveCurrentOutfit(empty, 'Bruno');
  const first = saved.preferences.savedOutfits!.original![0];
  saved = { ...saveCurrentOutfit({ ...saved, selectedPlan: 'sheet' }, 'Nick'), selectedPlan: 'original' };
  const payload = profileBackup(saved);
  expect(Object.keys(JSON.parse(payload).data.preferences.savedOutfits)).toEqual(['original']);
  expect(canReplaceEmptyCloudSeed(profileBackup(empty), payload)).toBe(true);
  const restored = restoreProfile(saved, profileBackup(deleteOutfit(saved, first.id)));
  expect(restored.preferences.savedOutfits?.original).toEqual([]);
  expect(restored.preferences.savedOutfits?.sheet?.[0].name).toBe('Nick');
});
