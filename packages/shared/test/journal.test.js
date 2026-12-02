import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lotusRecord } from '../src/lotus.ts';
import { finish, reconcile, remainingSeconds } from '../src/practice.ts';
import {
  MERIT_SESSION_MIN_MS,
  groupSessionsByDay,
  parseLocalDay,
  sessionDurationMs,
  sessionMeritSeeds,
  sessionProgress,
  todayTotalMs,
} from '../src/journal.ts';

test('timer completion and duplicate completion prevention reconcile exactly once', () => {
  const active = { id: 's-complete', startedAt: 10_000, deadline: 610_000, kind: 'sitting', samatha: false, localDay: '2026-12-1' };
  const initial = { active, history: [] };

  const first = reconcile(initial, 625_000);
  assert.equal(first.active, null);
  assert.equal(first.history.length, 1);
  assert.equal(first.history[0].id, 's-complete');
  assert.equal(first.history[0].endedAt, 610_000);
  assert.equal(first.history[0].completed, true);

  // Repeated reconciliation or late finish must never create a duplicate record.
  const second = reconcile(first, 700_000);
  assert.equal(second, first);
  assert.equal(finish(first, 700_000), first);
  assert.equal(second.history.length, 1);
});

test('interrupted-session recovery restores remaining time before deadline and finalizes after', () => {
  const active = { id: 's-recover', startedAt: 100_000, deadline: 1_000_000, kind: 'walking', localDay: '2026-12-1' };
  const initial = { active, history: [] };

  const resumedEarly = reconcile(initial, 550_200);
  assert.equal(resumedEarly, initial);
  assert.equal(remainingSeconds(resumedEarly.active, 550_200), 450);
  assert.equal(sessionProgress(resumedEarly.active, 550_000), 0.5);

  const resumedLate = reconcile(initial, 1_500_000);
  assert.equal(resumedLate.active, null);
  assert.equal(resumedLate.history.length, 1);
  assert.equal(resumedLate.history[0].endedAt, 1_000_000);
  assert.equal(resumedLate.history[0].completed, true);
});

test('stop confirmation contract preserves active state when cancelled and saves once when confirmed', () => {
  const active = { id: 's-stop', startedAt: 5_000, deadline: 905_000, kind: 'sitting', samatha: true, localDay: '2026-12-1' };
  const state = { active, history: [] };

  // Cancelling stop does not invoke finish; active session remains intact.
  assert.equal(reconcile(state, 125_000), state);

  // Confirming stop invokes finish once with completed: false.
  const stopped = finish(state, 125_000);
  assert.equal(stopped.active, null);
  assert.equal(stopped.history.length, 1);
  assert.equal(stopped.history[0].completed, false);
  assert.equal(sessionDurationMs(stopped.history[0]), 120_000);
  assert.equal(finish(stopped, 130_000), stopped);
});

test('journal groups sessions by localDay newest-first with accurate daily totals', () => {
  const history = [
    { id: '1', kind: 'sitting', samatha: true, localDay: '2026-12-1', startedAt: 1_000, endedAt: 901_000, completed: true },
    { id: '2', kind: 'walking', localDay: '2026-11-30', startedAt: 2_000, endedAt: 302_000, completed: false },
    { id: '3', kind: 'walking', localDay: '2026-12-1', startedAt: 50_000, endedAt: 650_000, completed: true },
    { id: '4', kind: 'sitting', localDay: '2026-12-9', startedAt: 5_000, endedAt: 65_000, completed: false },
  ];

  const groups = groupSessionsByDay(history);
  assert.deepEqual(groups.map((g) => g.day), ['2026-12-9', '2026-12-1', '2026-11-30']);
  assert.equal(groups[0].totalMs, 60_000);
  assert.equal(groups[1].totalMs, 1_500_000);
  assert.deepEqual(groups[1].sessions.map((s) => s.id), ['3', '1']);
  assert.equal(groups[2].totalMs, 300_000);
  assert.equal(todayTotalMs(history, '2026-12-1'), 1_500_000);
  assert.equal(groupSessionsByDay([]).length, 0);

  const parsed = parseLocalDay('2026-12-9');
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 11);
  assert.equal(parsed.getDate(), 9);
});

test('ten-minute sitting and walking sessions earn all practice seeds', () => {
  const day = '2026-12-1';
  const now = new Date(2026, 11, 1, 12, 0).getTime();

  const under = { id: 'u', kind: 'sitting', samatha: true, localDay: day, startedAt: 0, endedAt: MERIT_SESSION_MIN_MS - 1, completed: false };
  assert.deepEqual(sessionMeritSeeds(under), []);
  assert.equal(lotusRecord({ history: [under], merit: [] }, now).today.size, 0);

  const exactSitting = { id: 's', kind: 'sitting', samatha: false, localDay: day, startedAt: 0, endedAt: MERIT_SESSION_MIN_MS, completed: true };
  assert.deepEqual(sessionMeritSeeds(exactSitting), ['viriya', 'sati', 'samadhi']);
  assert.deepEqual([...lotusRecord({ history: [exactSitting], merit: [] }, now).today], ['viriya', 'sati', 'samadhi']);

  const exactWalking = { id: 'w', kind: 'walking', localDay: day, startedAt: 0, endedAt: MERIT_SESSION_MIN_MS, completed: true };
  assert.deepEqual(sessionMeritSeeds(exactWalking), ['viriya', 'sati', 'samadhi']);
  assert.deepEqual([...lotusRecord({ history: [exactWalking], merit: [] }, now).today], ['viriya', 'sati', 'samadhi']);
});
