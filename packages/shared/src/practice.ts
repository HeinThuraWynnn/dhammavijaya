import type { ActiveSession, PracticeState } from './models.ts';

export function remainingSeconds(session: Pick<ActiveSession, 'deadline'>, now: number) {
  return Math.max(0, Math.ceil((session.deadline - now) / 1000));
}

export function finish(state: PracticeState, now: number) {
  if (!state.active) return state;
  const { deadline, ...session } = state.active;
  const endedAt = Math.max(session.startedAt, Math.min(now, deadline));
  return {
    ...state,
    active: null,
    history: [{ ...session, endedAt, completed: now >= deadline }, ...state.history],
  };
}

export function reconcile(state: PracticeState, now: number) {
  return state.active && now >= state.active.deadline ? finish(state, now) : state;
}

export function localDay(timestamp: number) {
  const date = new Date(timestamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
