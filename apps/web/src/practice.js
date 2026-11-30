export function remainingSeconds(session, now) {
  return Math.max(0, Math.ceil((session.deadline - now) / 1000));
}

export function finish(state, now) {
  if (!state.active) return state;
  const { deadline, ...session } = state.active;
  const endedAt = Math.max(session.startedAt, Math.min(now, deadline));
  return {
    ...state,
    active: null,
    history: [{ ...session, endedAt, completed: now >= deadline }, ...state.history],
  };
}

export function reconcile(state, now) {
  return state.active && now >= state.active.deadline ? finish(state, now) : state;
}

export function localDay(timestamp) {
  const date = new Date(timestamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
