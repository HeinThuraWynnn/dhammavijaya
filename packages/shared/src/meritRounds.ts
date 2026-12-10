import type { MeritActivity, MeritCategory, MeritPractice, MeritRound, PracticeSession, PracticeState } from './models.ts';
import { localDay } from './practice.ts';

export const meritCategories: readonly MeritCategory[] = ['sila', 'saddha', 'viriya', 'panna', 'samadhi', 'sati'];
export function burmeseNumber(value: number) {
  return String(value).replace(/[0-9]/g, digit => '၀၁၂၃၄၅၆၇၈၉'[Number(digit)]);
}
export const meritActions: Record<MeritCategory, { kind: MeritPractice['kind']; label: string }> = {
  sila: { kind: 'precepts', label: 'သီလယူရန်' },
  saddha: { kind: 'offering', label: 'အလှူပြုခဲ့ကြောင်း မှတ်ရန်' },
  viriya: { kind: 'listening', label: 'တရားနာရန်' },
  panna: { kind: 'reading', label: 'တရားစာဖတ်ရန်' },
  samadhi: { kind: 'sitting', label: 'တရားထိုင်ရန်' },
  sati: { kind: 'walking', label: 'စင်္ကြံလျှောက်ရန်' },
};

const legacyCategories: Partial<Record<MeritActivity, MeritCategory>> = {
  precepts: 'sila', offering: 'saddha', listening: 'viriya', reading: 'panna', sitting: 'samadhi', samatha: 'samadhi',
};
const dayTimestamp = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12).getTime();
};
const dayOrdinal = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
};

/** Backfill round IDs for merit records saved before round tracking was enabled. */
export function reconcileMeritRounds(state: PracticeState): PracticeState {
  const activities = (state.meritActivities ?? []).map(item => ({ ...item }));
  const knownIds = new Set(activities.map(item => item.id));
  let legacyOrder = 0;
  for (const entry of state.merit ?? []) {
    const category = legacyCategories[entry.activity];
    if (!category || knownIds.has(entry.id)) continue;
    activities.push({ id: entry.id, day: entry.day, recordedAt: dayTimestamp(entry.day) + legacyOrder++, category, kind: entry.activity === 'samatha' ? 'sitting' : entry.activity, detail: entry.detail, note: entry.note });
    knownIds.add(entry.id);
  }
  for (const session of state.history) {
    const id = `timer-${session.id}`;
    if (!session.completed || session.endedAt - session.startedAt < 600_000 || knownIds.has(id)) continue;
    activities.push({ id, day: session.localDay, recordedAt: session.endedAt, category: session.kind === 'sitting' ? 'samadhi' : 'sati', kind: session.kind });
    knownIds.add(id);
  }

  const rounds = (state.meritRounds ?? []).map(round => ({ ...round }));
  let changed = activities.length !== (state.meritActivities?.length ?? 0);
  const categorySet = (roundId: string) => new Set(activities.filter(item => item.roundId === roundId).map(item => item.category));
  for (const round of rounds) {
    if (!round.completedAt && categorySet(round.id).size === meritCategories.length) {
      const completedAt = Math.max(...activities.filter(item => item.roundId === round.id).map(item => item.recordedAt));
      round.completedAt = completedAt;
      changed = true;
    }
  }

  const unassigned = activities.filter(item => !item.roundId).sort((a, b) => dayOrdinal(a.day) - dayOrdinal(b.day) || a.recordedAt - b.recordedAt || a.id.localeCompare(b.id));
  let serial = 0;
  for (const activity of unassigned) {
    let current = rounds.filter(round => round.day === activity.day).sort((a, b) => a.startedAt - b.startedAt).at(-1);
    if (current?.completedAt && activity.recordedAt <= current.completedAt) continue;
    if (!current || current.completedAt) {
      let id = `round-migrated-${activity.day}-${activity.recordedAt}-${serial++}`;
      while (rounds.some(round => round.id === id)) id = `round-migrated-${activity.day}-${activity.recordedAt}-${serial++}`;
      current = { id, day: activity.day, startedAt: activity.recordedAt };
      rounds.push(current);
      changed = true;
    }
    const filled = categorySet(current.id);
    if (filled.has(activity.category)) continue;
    activity.roundId = current.id;
    filled.add(activity.category);
    changed = true;
    if (filled.size === meritCategories.length) current.completedAt = activity.recordedAt;
  }
  return changed ? { ...state, meritRounds: rounds, meritActivities: activities } : state;
}

export function currentMeritRound(state: Pick<PracticeState, 'meritRounds' | 'meritActivities'>, now = Date.now()) {
  const day = localDay(now);
  const rounds = (state.meritRounds ?? []).filter(round => round.day === day).sort((a, b) => a.startedAt - b.startedAt);
  const round = rounds.at(-1);
  const activities = round ? (state.meritActivities ?? []).filter(item => item.roundId === round.id) : [];
  const filled = new Set(activities.map(item => item.category));
  return { day, rounds, round, activities, filled, count: filled.size, remaining: meritCategories.filter(category => !filled.has(category)) };
}

export function startMeritRound(state: PracticeState, now = Date.now(), id = `round-${now}`): PracticeState {
  if ((state.meritRounds ?? []).some(round => round.id === id)) return state;
  const current = currentMeritRound(state, now);
  if (current.round && current.count < meritCategories.length) return state;
  return { ...state, meritRounds: [...(state.meritRounds ?? []), { id, day: current.day, startedAt: now }] };
}

export function recordQualifyingTimerPractice(state: PracticeState, session: PracticeSession): PracticeState {
  if (!session.completed || session.endedAt - session.startedAt < 600_000) return state;
  return recordMeritPractice(state, {
    id: `timer-${session.id}`, category: session.kind === 'sitting' ? 'samadhi' : 'sati', kind: session.kind,
    day: session.localDay, recordedAt: session.endedAt, startRoundIfNeeded: true,
  });
}

export function recordMeritPractice(state: PracticeState, input: Omit<MeritPractice, 'day' | 'recordedAt' | 'roundId'> & { day?: string; recordedAt?: number; startRoundIfNeeded?: boolean }): PracticeState {
  const timestamp = input.recordedAt ?? Date.now();
  const day = input.day ?? localDay(timestamp);
  const rounds = state.meritRounds ?? [];
  const activities = state.meritActivities ?? [];
  const duplicateId = activities.some(item => item.id === input.id);
  if (duplicateId) return state;
  let round = rounds.filter(item => item.day === day).sort((a, b) => a.startedAt - b.startedAt).at(-1);
  if (round?.completedAt) round = undefined;
  const alreadyFilled = Boolean(round && activities.some(item => item.roundId === round!.id && item.category === input.category));
  if (input.startRoundIfNeeded && !round) {
    round = { id: `round-${timestamp}-${input.id}`, day, startedAt: timestamp };
  }
  const activity: MeritPractice = { id: input.id, day, recordedAt: timestamp, category: input.category, kind: input.kind, detail: input.detail, note: input.note, roundId: alreadyFilled ? undefined : round?.id };
  const nextActivities = [...activities, activity];
  const nextRounds = round && !rounds.some(item => item.id === round!.id) ? [...rounds, round] : rounds;
  const filled = new Set(nextActivities.filter(item => item.roundId === round?.id).map(item => item.category));
  const completedAt = filled.size === meritCategories.length ? round?.completedAt ?? timestamp : undefined;
  return { ...state, meritRounds: nextRounds.map(item => item.id === round?.id && completedAt ? { ...item, completedAt } : item), meritActivities: nextActivities };
}
