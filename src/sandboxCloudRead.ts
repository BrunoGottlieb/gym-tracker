import { APP_DEMO, APP_SANDBOX } from './appSandbox';
import { STREAK_GROUP_KEY } from './streakConfig';
import { parseBackup } from './domain';
import { isSnapshot } from './streaks';
import type { RoutinePlan } from './types';

const origin = 'https://gym-tracker-streaks-brunogottlieb.darthgottlieb.chatgpt.site';
const headers = { Authorization: `Bearer ${STREAK_GROUP_KEY}` };
function checkSandbox() { if (!APP_SANDBOX || APP_DEMO) throw new Error('Disponível apenas no sandbox do computador.'); }
async function response(url: string, options: RequestInit = {}) {
  const result = await fetch(url, { ...options, credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000) });
  if (!result.ok) throw new Error('Não foi possível consultar a nuvem. Verifique sua conexão e tente novamente.');
  return result.json();
}
export async function readSandboxProfile(person: RoutinePlan, pin: string) {
  checkSandbox();
  if (!/^\d{4}$/.test(pin)) throw new Error('Digite um PIN de quatro números.');
  const verified = await response(`${origin}/api/profile-pin`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ person, pin }) });
  if (verified.valid !== true) throw new Error('PIN incorreto. Tente novamente.');
  const result = await response(`${origin}/api/backups?person=${encodeURIComponent(person)}`, { method: 'GET', headers });
  if (!result.revision || typeof result.payload !== 'string') throw new Error('Este perfil ainda não possui backup na nuvem.');
  const state = parseBackup(result.payload);
  if ((state.selectedPlan ?? 'original') !== person) throw new Error('O backup recebido pertence a outro perfil.');
  return { state, updatedAt: typeof result.updatedAt === 'string' ? result.updatedAt : null };
}
export async function readSandboxTeamDates() {
  checkSandbox();
  const data = await response(`${origin}/api/streaks`, { method: 'GET', headers });
  if (!isSnapshot(data)) throw new Error('Não foi possível ler os dados da equipe.');
  return data;
}
export async function readSandboxAvatars() {
  checkSandbox();
  return response(`${origin}/api/avatars`, { method: 'GET', headers });
}
