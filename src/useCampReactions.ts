import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_DEMO, APP_SANDBOX, cloudFetch } from './appSandbox';
import { database } from './storage';
import { validPerson } from './streaks';
import { STREAK_GROUP_KEY } from './streakConfig';
import { STREAK_API } from './useCloudStreaks';
import type { RoutinePlan } from './types';

export const campReactions = { fire: { emoji: '🔥', label: 'Fogo' }, fist: { emoji: '👊', label: 'Toque de punhos' } } as const;
type Reaction = keyof typeof campReactions;
type Entry = { sender: RoutinePlan; recipient: RoutinePlan; reaction: Reaction };
const endpoint = new URL('reactions', STREAK_API).href;
const headers = { Authorization: `Bearer ${STREAK_GROUP_KEY}` };

function validEntry(value: unknown): value is Entry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<Entry>;
  return validPerson(entry.sender) && validPerson(entry.recipient) &&
    (entry.reaction === 'fire' || entry.reaction === 'fist');
}

export function useCampReactions(date: string, sender: RoutinePlan) {
  const [snapshot, setSnapshot] = useState<{ date: string; reactions: Entry[] }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const writing = useRef(false);
  const sequence = useRef(0);
  const reactions = snapshot?.date === date ? snapshot.reactions : [];

  const refresh = useCallback(async () => {
    if (APP_DEMO) {
      const saved = (await database.sync.get('demo-camp-reactions').catch(() => undefined))?.value as typeof snapshot;
      if (saved?.date === date) setSnapshot(saved);
      return;
    }
    if (APP_SANDBOX || writing.current) return;
    const request = ++sequence.current;
    try {
      const response = await cloudFetch(endpoint, { headers, cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (request === sequence.current && data.date === date && Array.isArray(data.reactions) && data.reactions.every(validEntry)) {
        setSnapshot(data);
        setError('');
      }
    } catch {
      if (request === sequence.current) setError('Reações indisponíveis no momento.');
    }
  }, [date]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 15000);
    window.addEventListener('online', refresh);
    return () => {
      sequence.current++;
      window.clearInterval(timer);
      window.removeEventListener('online', refresh);
    };
  }, [refresh]);

  async function react(recipient: RoutinePlan, choice: Reaction) {
    if (recipient === sender || writing.current) return;
    const reaction = reactions.find(entry => entry.sender === sender && entry.recipient === recipient)?.reaction === choice ? null : choice;
    const next = reactions.filter(entry => entry.sender !== sender || entry.recipient !== recipient);
    if (reaction) next.push({ sender, recipient, reaction });
    if (APP_SANDBOX) {
      const value = { date, reactions: next };
      setSnapshot(value);
      if (APP_DEMO) await database.sync.put({ id: 'demo-camp-reactions', value }).catch(() => {});
      return;
    }
    sequence.current++;
    writing.current = true;
    setPending(true);
    setError('');
    try {
      const response = await cloudFetch(endpoint, {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, sender, recipient, reaction }), signal: AbortSignal.timeout(10000),
      });
      if (response.status === 409) throw new Error('Atualize o acampamento e tente novamente quando o treino estiver sincronizado.');
      if (!response.ok) throw new Error('Não foi possível enviar a reação. Tente novamente.');
      setSnapshot({ date, reactions: next });
    } catch (error) {
      setError(error instanceof Error && error.name === 'Error' ? error.message : 'Não foi possível enviar a reação. Tente novamente.');
    } finally {
      writing.current = false;
      setPending(false);
    }
  }
  return { reactions, pending, error, refresh, react };
}
