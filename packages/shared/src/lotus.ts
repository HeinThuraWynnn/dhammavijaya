import type { LotusFlower, LotusRecord, LotusSeed, MeritActivity, PracticeState, SeedDates } from './models.ts';
import { localDay } from './practice.ts';

export const seedKeys: readonly LotusSeed[] = ['sila', 'panna', 'saddha', 'viriya', 'sati', 'samadhi'];
const activitySeeds: Record<MeritActivity, LotusSeed[]> = {
  precepts: ['sila'], reading: ['panna', 'viriya'], offering: ['saddha'],
  listening: ['viriya'], sitting: ['viriya'], samatha: ['viriya', 'sati', 'samadhi'],
};

function ordinal(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date) / 86400000;
}

export function lotusRecord(state: Pick<PracticeState, 'history' | 'merit'>, now = Date.now()): LotusRecord {
  const days = new Map<string, Set<LotusSeed>>();
  function record(day: string, activity: MeritActivity) {
    const seeds = days.get(day) ?? new Set<LotusSeed>();
    for (const seed of activitySeeds[activity]) seeds.add(seed);
    days.set(day, seeds);
  }
  for (const entry of state.merit ?? []) record(entry.day, entry.activity);
  for (const session of state.history) {
    if (session.endedAt - session.startedAt >= 600000) {
      record(session.localDay, session.samatha ? 'samatha' : 'sitting');
    }
  }
  const flowers: LotusFlower[] = [];
  let pending: SeedDates = {};
  let previous = -Infinity;
  let streak = 0;
  let best = 0;
  for (const day of [...days.keys()].sort((a, b) => ordinal(a) - ordinal(b))) {
    const index = ordinal(day);
    streak = index === previous + 1 ? streak + 1 : 1;
    best = Math.max(best, streak);
    previous = index;
    const daily = days.get(day)!;
    for (const seed of daily) pending[seed] ??= day;
    if (Object.keys(pending).length === seedKeys.length) {
      const large = daily.size === seedKeys.length;
      const origins = large ? Object.fromEntries(seedKeys.map(seed => [seed, day])) : pending;
      flowers.push({ day, large, origins, streak });
      pending = {};
    }
  }
  const today = localDay(now);
  return { flowers, pending, today: days.get(today) ?? new Set<LotusSeed>(), best,
    streak: previous >= ordinal(today) - 1 ? streak : 0 };
}
