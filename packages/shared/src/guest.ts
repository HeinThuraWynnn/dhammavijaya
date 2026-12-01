import type { PracticeState } from './models.ts';

export function transferGuestDay(guest: PracticeState, account: PracticeState, day: string) {
  const sessions = guest.history.filter(row => row.localDay === day);
  const entries = (guest.merit ?? []).filter(row => row.day === day);
  const historyIds = new Set(account.history.map(row => row.id));
  const meritIds = new Set(account.merit?.map(row => row.id));
  return {
    guest: { ...guest, history: guest.history.filter(row => row.localDay !== day),
      merit: (guest.merit ?? []).filter(row => row.day !== day) },
    account: { ...account,
      history: [...account.history, ...sessions.filter(row => !historyIds.has(row.id))].sort((a, b) => b.startedAt - a.startedAt),
      merit: [...(account.merit ?? []), ...entries.filter(row => !meritIds.has(row.id))] },
  };
}
