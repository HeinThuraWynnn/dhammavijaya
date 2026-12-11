import type { LotusFlower, LotusRecord, LotusSeed, PracticeState, SeedDates } from './models.ts';
import { localDay } from './practice.ts';
import { currentMeritRound, reconcileMeritRounds } from './meritRounds.ts';

export const seedKeys: readonly LotusSeed[] = ['sila', 'panna', 'saddha', 'viriya', 'sati', 'samadhi'];

function ordinal(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date) / 86400000;
}

export function lotusRecord(
  state: Pick<PracticeState, 'history' | 'merit'> & Partial<Pick<PracticeState, 'meritRounds' | 'meritActivities'>>,
  now = Date.now(),
): LotusRecord {
  // Use the same distinct-category rounds as the Journal count. This also
  // upgrades legacy merit and completed timer records before deriving flowers.
  const normalized = reconcileMeritRounds({
    active: null,
    history: state.history,
    merit: state.merit,
    meritRounds: state.meritRounds,
    meritActivities: state.meritActivities,
  });
  const completed = (normalized.meritRounds ?? []).filter(round => round.completedAt)
    .sort((a, b) => a.startedAt - b.startedAt || a.id.localeCompare(b.id));
  const completedDays = [...new Set(completed.map(round => round.day))].sort((a, b) => ordinal(a) - ordinal(b));
  const streakAtDay = new Map<string, number>();
  let previous = -Infinity;
  let streak = 0;
  let best = 0;
  for (const day of completedDays) {
    const index = ordinal(day);
    streak = index === previous + 1 ? streak + 1 : 1;
    streakAtDay.set(day, streak);
    best = Math.max(best, streak);
    previous = index;
  }
  const flowers: LotusFlower[] = completed.map(round => ({
    day: round.day,
    large: true,
    origins: Object.fromEntries(seedKeys.map(seed => [seed, round.day])) as SeedDates,
    streak: streakAtDay.get(round.day) ?? 1,
  }));
  const today = localDay(now);
  const current = currentMeritRound(normalized, now);
  const pending: SeedDates = {};
  if (!current.round?.completedAt) {
    for (const category of current.filled) pending[category] = today;
  }
  const todaySeeds = new Set<LotusSeed>(current.filled);
  const lastCompleted = completedDays.at(-1);
  const currentStreak = lastCompleted && ordinal(lastCompleted) >= ordinal(today) - 1
    ? streakAtDay.get(lastCompleted) ?? 0 : 0;
  return { flowers, pending, today: todaySeeds, best, streak: currentStreak };
}
