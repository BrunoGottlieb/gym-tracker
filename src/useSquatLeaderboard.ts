import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_DEMO, APP_SANDBOX, cloudFetch, DEMO_RANKING_KEY } from './appSandbox';
import { dateWeekday, isDate, shiftDate, streakDate, validPerson } from './streaks';
import { STREAK_GROUP_KEY } from './streakConfig';
import { STREAK_API } from './useCloudStreaks';
import type { RoutinePlan } from './types';

export const rankingPeriods = ['daily', 'weekly', 'allTime'] as const;
export type RankingPeriod = typeof rankingPeriods[number];
type Score = { person: RoutinePlan; score: number };
type Entry = Score & { date: string };
type RecordNotice = Entry & { id: number };
type Boards = Record<RankingPeriod, Score[]>;
type Snapshot = { date: string; rankings: Boards; notices: RecordNotice[] };

const endpoint = new URL('squat-leaderboard', STREAK_API).href;
const auth = { Authorization: `Bearer ${STREAK_GROUP_KEY}` };
const queueKey = 'gym-tracker.squat-ranking-pending.v1';
const sandboxKey = APP_DEMO ? DEMO_RANKING_KEY : 'gym-tracker.squat-ranking-sandbox.v1';

function readQueue(key = queueKey): Entry[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(rows) ? rows.filter(row => row && validPerson(row.person) && isDate(row.date) && Number.isInteger(row.score) && row.score > 0 && row.score <= 512) : [];
  } catch { return []; }
}

function writeQueue(rows: Entry[], key = queueKey) {
  try { localStorage.setItem(key, JSON.stringify(rows)); } catch { /* The active queue stays in memory. */ }
}

function mergeQueue(a: Entry[], b: Entry[]) {
  const merged = new Map<string, Entry>();
  for (const entry of [...a, ...b]) {
    const key = `${entry.person}:${entry.date}`;
    if ((merged.get(key)?.score ?? 0) < entry.score) merged.set(key, entry);
  }
  return [...merged.values()];
}

function sandboxRankings(entries: Entry[], date: string): Boards {
  const sunday = shiftDate(date, -dateWeekday(date));
  const rank = (from: string) => {
    const scores = new Map<RoutinePlan, number>();
    for (const entry of entries) if (entry.date >= from && entry.date <= date) {
      scores.set(entry.person, Math.max(scores.get(entry.person) ?? 0, entry.score));
    }
    return [...scores].map(([person, score]) => ({ person, score })).sort((a, b) => b.score - a.score);
  };
  return { daily: rank(date), weekly: rank(sunday), allTime: rank('') };
}

function seenNotice(person: RoutinePlan) {
  try { return Number(localStorage.getItem(`gym-tracker.squat-notice.v1:${person}`)) || 0; } catch { return 0; }
}

export function useSquatLeaderboard(person: RoutinePlan, ready: boolean) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [testEntries, setTestEntries] = useState<Entry[]>(() => APP_SANDBOX ? readQueue(sandboxKey) : []);
  const [offline, setOffline] = useState(false);
  const [pending, setPending] = useState(false);
  const [dismissed, setDismissed] = useState<{ person: RoutinePlan; id: number }>();
  const queue = useRef<Entry[]>([]);
  const syncTimer = useRef<number | undefined>(undefined);
  const busy = useRef(false);
  const refresh = useCallback(async () => {
    if (!ready || APP_SANDBOX || busy.current) return;
    busy.current = true;
    try {
      const cutoff = shiftDate(streakDate(), -30);
      queue.current = mergeQueue(queue.current, readQueue()).filter(entry => entry.date >= cutoff);
      writeQueue(queue.current);
      if (queue.current.length) {
        // The endpoint accepts one bounded batch, so a reconnect sends the best
        // score for each queued profile and day without replaying every tap.
        const batch = queue.current.slice(0, 20);
        const response = await cloudFetch(endpoint, {
          method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
          body: JSON.stringify({ scores: batch }), signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error();
        const sent = new Map(batch.map(entry => [`${entry.person}:${entry.date}`, entry.score]));
        queue.current = mergeQueue(queue.current, readQueue()).filter(entry => entry.score > (sent.get(`${entry.person}:${entry.date}`) ?? 0));
        writeQueue(queue.current);
        setPending(queue.current.length > 0);
      }
      const response = await cloudFetch(endpoint, { headers: auth, cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const data = await response.json() as Snapshot;
      if (!isDate(data.date) || !rankingPeriods.every(period => Array.isArray(data.rankings?.[period])) || !Array.isArray(data.notices)) throw new Error();
      setSnapshot(data);
      setOffline(false);
    } catch {
      setOffline(true);
      setPending(queue.current.length > 0);
    } finally { busy.current = false; }
  }, [ready]);

  useEffect(() => {
    if (APP_SANDBOX) writeQueue(testEntries, sandboxKey);
  }, [testEntries]);

  useEffect(() => {
    if (!ready || APP_SANDBOX) return;
    const foreground = () => { if (!document.hidden) void refresh(); };
    foreground();
    const timer = window.setInterval(foreground, 15000);
    window.addEventListener('online', foreground);
    document.addEventListener('visibilitychange', foreground);
    return () => {
      clearInterval(timer);
      clearTimeout(syncTimer.current);
      window.removeEventListener('online', foreground);
      document.removeEventListener('visibilitychange', foreground);
    };
  }, [ready, refresh]);

  function recordScore(score: number) {
    const entry = { person, date: streakDate(), score };
    if (APP_SANDBOX) {
      setTestEntries(rows => mergeQueue(rows, [entry]));
      return;
    }
    queue.current = mergeQueue(mergeQueue(queue.current, readQueue()), [entry]);
    writeQueue(queue.current);
    setPending(true);
    if (syncTimer.current === undefined) syncTimer.current = window.setTimeout(() => {
      syncTimer.current = undefined;
      void refresh();
    }, 2200);
  }

  const seen = Math.max(seenNotice(person), dismissed?.person === person ? dismissed.id : 0);
  const unread = snapshot?.notices.filter(event => event.person !== person && event.id > seen) ?? [];
  const notice = unread.at(-1);
  function dismissNotice() {
    if (!notice) return;
    setDismissed({ person, id: notice.id });
    try { localStorage.setItem(`gym-tracker.squat-notice.v1:${person}`, String(notice.id)); } catch { /* Keep dismissal for this app session. */ }
  }
  return {
    rankings: APP_SANDBOX ? sandboxRankings(
      APP_DEMO ? [...testEntries, { person: 'sheet', date: streakDate(), score: 4 }, { person: 'ivan', date: streakDate(), score: 2 }] : testEntries,
      streakDate(),
    ) : snapshot?.rankings,
    offline, pending, notice, unreadCount: unread.length, dismissNotice, refresh, recordScore,
  };
}
