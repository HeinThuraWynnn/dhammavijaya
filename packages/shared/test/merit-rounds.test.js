import assert from 'node:assert/strict';
import test from 'node:test';
import { currentMeritRound, recordMeritPractice, recordQualifyingTimerPractice, reconcileMeritRounds, startMeritRound } from '../src/meritRounds.ts';

const now = new Date(2026, 11, 3, 10).getTime();
const fullRound = () => {
  let state = { active: null, history: [], merit: [] };
  state = startMeritRound(state, now, 'one');
  assert.equal(startMeritRound(state, now + 1, 'one'), state);
  for (const [i, category] of ['sila','saddha','viriya','panna','samadhi','sati'].entries()) {
    state = recordMeritPractice(state, { id: `a${i}`, category, kind: 'reading', recordedAt: now + i, startRoundIfNeeded: false });
  }
  return state;
};

test('rounds count distinct categories and save one completed keepsake', () => {
  let state = { active: null, history: [], merit: [] };
  state = startMeritRound(state, now, 'one');
  state = recordMeritPractice(state, { id: 'r1', category: 'panna', kind: 'reading', recordedAt: now });
  state = recordMeritPractice(state, { id: 'r2', category: 'panna', kind: 'reading', recordedAt: now + 1, startRoundIfNeeded: true });
  assert.equal(currentMeritRound(state, now).count, 1);
  assert.equal(state.meritActivities.length, 2);
  for (const category of ['sila','saddha','viriya','samadhi','sati']) state = recordMeritPractice(state, { id: category, category, kind: 'reading', recordedAt: now + 2 });
  assert.ok(state.meritRounds[0].completedAt);
  assert.equal(currentMeritRound(state, now).count, 6);
  const completed = state;
  state = recordMeritPractice(state, { id: 'retry', category: 'sila', kind: 'precepts', recordedAt: now + 5 });
  assert.equal(state.meritRounds.length, completed.meritRounds.length);
  assert.equal(state.meritRounds[0].completedAt, completed.meritRounds[0].completedAt);
  assert.equal(state.meritActivities.length, completed.meritActivities.length + 1);
});

test('restart keeps completed rounds and partial second round; next local day is fresh', () => {
  let state = fullRound();
  state = startMeritRound(state, now + 100, 'two');
  for (const category of ['sila','panna']) state = recordMeritPractice(state, { id: category, category, kind: 'reading', recordedAt: now + 200 });
  assert.equal(state.meritRounds.length, 2);
  assert.equal(currentMeritRound(state, now).count, 2);
  const tomorrow = new Date(2026, 11, 4, 8).getTime();
  assert.equal(currentMeritRound(state, tomorrow).count, 0);
  assert.equal(state.meritRounds[0].completedAt > 0, true);
});

test('only completed qualifying timer sessions fill their mapped category once', () => {
  const base = { active: null, history: [], meritRounds: [], meritActivities: [] };
  const session = { id: 'timer-one', kind: 'walking', localDay: '2026-12-3', startedAt: now, endedAt: now + 600_000, completed: true };
  const abandoned = recordQualifyingTimerPractice(base, { ...session, completed: false });
  assert.equal(abandoned.meritActivities?.length ?? 0, 0);
  const earned = recordQualifyingTimerPractice(base, session);
  assert.deepEqual([...currentMeritRound(earned, now).filled], ['sati']);
  assert.equal(recordQualifyingTimerPractice(earned, session), earned);
});

test('backfills a full legacy merit day into a completed lotus round', () => {
  const day = '2026-12-11';
  const base = {
    active: null,
    merit: [
      { id: 'sila', day, activity: 'precepts' },
      { id: 'saddha', day, activity: 'offering' },
      { id: 'viriya', day, activity: 'listening' },
      { id: 'panna', day, activity: 'reading' },
    ],
    history: [
      { id: 'sitting', kind: 'sitting', localDay: day, startedAt: now, endedAt: now + 600_000, completed: true },
      { id: 'walking', kind: 'walking', localDay: day, startedAt: now + 700_000, endedAt: now + 1_300_000, completed: true },
    ],
  };
  const repaired = reconcileMeritRounds(base);
  const round = currentMeritRound(repaired, new Date(2026, 11, 11, 13).getTime());
  assert.equal(round.count, 6);
  assert.ok(round.round?.completedAt);
  assert.equal(repaired.meritRounds.filter(item => item.completedAt && item.day === day).length, 1);
  assert.equal(reconcileMeritRounds(repaired), repaired);
});

test('a first merit activity starts its seed round when requested', () => {
  const recorded = recordMeritPractice({ active: null, history: [], merit: [] }, {
    id: 'first', category: 'sila', kind: 'precepts', recordedAt: now, startRoundIfNeeded: true,
  });
  assert.equal(currentMeritRound(recorded, now).count, 1);
});

test('a repeated seed saved before the round completes is not counted in the next round', () => {
  const categories = ['sila', 'saddha', 'viriya', 'panna', 'samadhi', 'sati'];
  const activities = categories.map((category, i) => ({
    id: `seed-${i}`, day: '2026-12-3', recordedAt: now + i * 10, category,
    kind: category === 'sila' ? 'precepts' : 'reading',
  }));
  activities.splice(1, 0, { ...activities[0], id: 'duplicate-sila', recordedAt: now + 15 });
  const repaired = reconcileMeritRounds({ active: null, history: [], merit: [], meritActivities: activities });
  assert.equal(repaired.meritRounds.filter(round => round.completedAt).length, 1);
  assert.equal(repaired.meritActivities.find(item => item.id === 'duplicate-sila')?.roundId, undefined);
});
