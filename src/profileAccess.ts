import { APP_SANDBOX, cloudFetch } from './appSandbox';
import { STREAK_GROUP_KEY } from './streakConfig';
import type { RoutinePlan } from './types';

const endpoint = 'https://gym-tracker-streaks-brunogottlieb.darthgottlieb.chatgpt.site/api/profile-pin';

export async function verifyProfilePin(person: RoutinePlan, pin: string): Promise<boolean> {
  if (!/^\d{4}$/.test(pin)) return false;
  // Sandbox preview exercises the complete screen without contacting production.
  if (APP_SANDBOX) return true;
  const response = await cloudFetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${STREAK_GROUP_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ person, pin }),
    cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Não foi possível validar o PIN agora. Tente novamente.');
  const data = await response.json() as { valid?: boolean };
  return data.valid === true;
}
