import { avatarWallet, outfitCart, profileAvatar, updateAvatar, validAvatar, type AvatarConfig } from './avatars';
import { equippedProfileTitle, isProfileTitleId, selectProfileTitle, type ProfileTitleId } from './profileTitles';
import type { AppState, RoutinePlan } from './types';

export interface SavedOutfit {
  id: string;
  name: string;
  avatar: AvatarConfig;
  title: ProfileTitleId | null;
}

export const MAX_OUTFITS = 20;
export const MAX_OUTFIT_NAME = 32;

export function validSavedOutfits(value: unknown): value is SavedOutfit[] {
  if (!Array.isArray(value) || value.length > MAX_OUTFITS) return false;
  const seen = new Set<string>();
  return value.every(item => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id || item.id.length > 80 ||
        seen.has(item.id) || typeof item.name !== 'string' || !item.name.trim() || item.name.length > MAX_OUTFIT_NAME ||
        !validAvatar(item.avatar) || (item.title !== null && !isProfileTitleId(item.title))) return false;
    seen.add(item.id);
    return true;
  });
}

const outfitFor = (state: AppState, person: RoutinePlan) => state.preferences.savedOutfits?.[person] ?? [];

function changeOutfits(state: AppState, person: RoutinePlan, outfits: SavedOutfit[]): AppState {
  return { ...state, preferences: { ...state.preferences, savedOutfits: { ...state.preferences.savedOutfits, [person]: outfits } } };
}

export function saveCurrentOutfit(state: AppState, name: string): AppState {
  const person = state.selectedPlan ?? 'original', outfits = outfitFor(state, person);
  const label = name.trim();
  if (!label || label.length > MAX_OUTFIT_NAME || outfits.length >= MAX_OUTFITS) return state;
  const avatar = profileAvatar(state, person);
  const title = equippedProfileTitle(state, person) ?? null;
  return changeOutfits(state, person, [...outfits, { id: crypto.randomUUID(), name: label, avatar, title }]);
}

export function deleteOutfit(state: AppState, id: string): AppState {
  const person = state.selectedPlan ?? 'original', outfits = outfitFor(state, person);
  const remaining = outfits.filter(outfit => outfit.id !== id);
  return remaining.length === outfits.length ? state : changeOutfits(state, person, remaining);
}

export function equipSavedOutfit(state: AppState, id: string): AppState {
  const person = state.selectedPlan ?? 'original';
  const outfit = outfitFor(state, person).find(item => item.id === id);
  if (!outfit || outfitCart(avatarWallet(state, person), outfit.avatar).length) return state;
  const avatar = updateAvatar(state, { face: 'none', facialHair: 'none', background: 'none', ...outfit.avatar });
  if (avatar === state) return state;
  return selectProfileTitle(selectProfileTitle(avatar, null), outfit.title);
}
