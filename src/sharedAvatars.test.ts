import { describe, expect, it } from 'vitest';
import { mergeSharedAvatars, sharedAvatarPayload, validSharedAvatar } from './useSharedAvatars';
import { buyAvatarOutfit, defaultAvatars } from './avatars';
import { createInitialState } from './data';
import { profileBackup, restoreProfile } from './CloudBackup';
import { validateState } from './domain';

describe('independent shared avatars', () => {
  it('does not upload an implicit default and marks only a saved current profile edit', () => {
    const state = createInitialState();
    expect(sharedAvatarPayload(state)).toBeNull();
    const edited = buyAvatarOutfit(state, { hair: 'long' });
    expect(sharedAvatarPayload(edited)).toMatchObject({ person: 'original', avatar: { hair: 'long' }, changedAt: edited.avatarChangedAt!.original, xp: 0 });
    expect(edited.avatarChangedAt!.original).toBeGreaterThan(0);
    expect(validateState(edited)).toBe(true);
    expect(validateState({ ...edited, avatarChangedAt: { fake: 1 } })).toBe(false);
    const legacy = { ...edited, avatarChangedAt: undefined };
    expect(sharedAvatarPayload(legacy)?.changedAt).toBe(0);
  });
  it('uses the latest direct appearance instead of an old whole-backup avatar', () => {
    const old = { person: 'sheet' as const, avatar: defaultAvatars.sheet, xp: 0, updatedAt: '2026-11-12T12:00:00Z' };
    const current = { ...old, changedAt: 1, xp: 800, avatar: { ...old.avatar, hair: 'long' as const }, updatedAt: '2026-11-13T12:00:00Z' };
    expect(mergeSharedAvatars([old], [current])).toEqual([current]);
    const delayedBackup = mergeSharedAvatars([{ ...old, xp: 900, updatedAt: '2026-11-14T12:00:00Z' }], [current])[0];
    expect(delayedBackup.avatar).toEqual(current.avatar);
    expect(delayedBackup.xp).toBe(900);
    expect(validSharedAvatar(current)).toBe(true);
    expect(validSharedAvatar({ ...current, changedAt: -1 })).toBe(false);
  });
  it('backs up edit timestamps per profile and restores them without replacing the other person', () => {
    const state = buyAvatarOutfit(createInitialState(), { hair: 'long' });
    state.avatarChangedAt!.sheet = 10;
    const payload = profileBackup(state);
    expect(Object.keys(JSON.parse(payload).data.avatarChangedAt)).toEqual(['original']);
    const local = createInitialState(); local.avatarChangedAt = { sheet: 20 };
    expect(restoreProfile(local, payload).avatarChangedAt).toEqual({ original: state.avatarChangedAt!.original, sheet: 20 });
  });
  it('shares the backed-up background for each profile and preserves the direct wearable layers', () => {
    const avatar = { ...defaultAvatars.sheet, head: 'visor' as const };
    const direct = { person: 'sheet' as const, avatar, xp: 800, changedAt: 1, updatedAt: '2026-12-12T12:00:00Z' };
    const backup = { person: direct.person, avatar: { ...defaultAvatars.sheet, background: 'pico-ao-amanhecer' as const }, xp: 700, updatedAt: '2026-12-12T11:00:00Z' };
    const unrelated = { ...backup, person: 'ivan' as const, avatar: { ...defaultAvatars.ivan, background: 'vale-nevado' as const } };
    const merged = mergeSharedAvatars([backup, unrelated], [direct]);
    expect(merged.find(member => member.person === 'sheet')?.avatar).toEqual({ ...avatar, background: 'pico-ao-amanhecer' });
    expect(merged.find(member => member.person === 'ivan')?.avatar).toEqual(unrelated.avatar);
    const cleared = { ...backup, avatar: { ...backup.avatar, background: 'none' as const } };
    expect(mergeSharedAvatars([cleared], [direct])[0].avatar).toEqual({ ...avatar, background: 'none' });
  });
  it('uses the live title and background even when a backup still has the old choices', () => {
    const backup = { person: 'sheet', avatar: { ...defaultAvatars.sheet, background: 'vale-nevado' }, xp: 10, title: 'first-step' } as const;
    const live = { ...backup, changedAt: 10, title: 'iron-rhythm', avatar: { ...backup.avatar, background: 'pico-ao-amanhecer' } } as const;
    expect(mergeSharedAvatars([], [live])[0]).toMatchObject({ title: 'iron-rhythm', avatar: { background: 'pico-ao-amanhecer' } });
    expect(mergeSharedAvatars([backup], [live])[0]).toMatchObject({ title: 'iron-rhythm', avatar: { background: 'pico-ao-amanhecer' } });
    const cleared = { ...live, title: null, avatar: { ...live.avatar, background: 'none' } } as const;
    expect(mergeSharedAvatars([backup], [cleared])[0]).not.toHaveProperty('title');
    expect(mergeSharedAvatars([backup], [cleared])[0].avatar.background).toBe('none');
  });
});
