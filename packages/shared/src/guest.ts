import type { PracticeState } from './models.ts';

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]) {
  const ids = new Set(existing.map(row => row.id));
  return [...existing, ...incoming.filter(row => !ids.has(row.id))];
}

export function transferGuestDay(guest: PracticeState, account: PracticeState, day: string) {
  const sessions = guest.history.filter(row => row.localDay === day);
  const entries = (guest.merit ?? []).filter(row => row.day === day);
  const historyIds = new Set(account.history.map(row => row.id));
  const meritIds = new Set(account.merit?.map(row => row.id));
  const rounds = guest.meritRounds ?? [];
  const activities = guest.meritActivities ?? [];
  return {
    guest: { ...guest, history: guest.history.filter(row => row.localDay !== day),
      merit: (guest.merit ?? []).filter(row => row.day !== day),
      ...(guest.meritRounds && { meritRounds: rounds.filter(row => row.day !== day) }),
      ...(guest.meritActivities && { meritActivities: activities.filter(row => row.day !== day) }) },
    account: { ...account,
      history: [...account.history, ...sessions.filter(row => !historyIds.has(row.id))].sort((a, b) => b.startedAt - a.startedAt),
      merit: [...(account.merit ?? []), ...entries.filter(row => !meritIds.has(row.id))],
      ...((guest.meritRounds || account.meritRounds) && { meritRounds: mergeById(account.meritRounds ?? [], rounds.filter(row => row.day === day)) }),
      ...((guest.meritActivities || account.meritActivities) && { meritActivities: mergeById(account.meritActivities ?? [], activities.filter(row => row.day === day)) }) },
  };
}
