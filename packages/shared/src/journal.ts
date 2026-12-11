import type { ActiveSession, LotusSeed, PracticeSession } from './models.ts';

export const MERIT_SESSION_MIN_MS = 600_000;

export interface JournalDayGroup {
  day: string;
  totalMs: number;
  sessions: PracticeSession[];
}

export function sessionDurationMs(session: Pick<PracticeSession, 'startedAt' | 'endedAt'>): number {
  return Math.max(0, session.endedAt - session.startedAt);
}

export function sessionMeritSeeds(
  session: Pick<PracticeSession, 'startedAt' | 'endedAt' | 'completed' | 'kind'>,
): readonly LotusSeed[] {
  if (!session.completed || sessionDurationMs(session) < MERIT_SESSION_MIN_MS) return [];
  return [session.kind === 'walking' ? 'sati' : 'samadhi'];
}

export function sessionProgress(
  session: Pick<ActiveSession, 'startedAt' | 'deadline'>,
  now: number,
): number {
  const total = session.deadline - session.startedAt;
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, (now - session.startedAt) / total));
}

export function parseLocalDay(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

function dayOrdinal(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

export function groupSessionsByDay(history: readonly PracticeSession[]): JournalDayGroup[] {
  const grouped = new Map<string, JournalDayGroup>();
  for (const session of history) {
    let bucket = grouped.get(session.localDay);
    if (!bucket) {
      bucket = { day: session.localDay, totalMs: 0, sessions: [] };
      grouped.set(session.localDay, bucket);
    }
    bucket.totalMs += sessionDurationMs(session);
    bucket.sessions.push(session);
  }
  const groups = [...grouped.values()];
  groups.sort((a, b) => dayOrdinal(b.day) - dayOrdinal(a.day));
  for (const group of groups) {
    group.sessions.sort((a, b) => b.startedAt - a.startedAt);
  }
  return groups;
}

export function todayTotalMs(history: readonly PracticeSession[], day: string): number {
  let total = 0;
  for (const session of history) {
    if (session.localDay === day) total += sessionDurationMs(session);
  }
  return total;
}
