import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finish, reconcile, remainingSeconds } from '../src/practice.ts';

const active = { id: 'session', startedAt: 1000, deadline: 61000, kind: 'walking', localDay: '2026-12-1' };
const state = { active, history: [] };

test('restores an active countdown from the deadline', () => {
  assert.equal(remainingSeconds(active, 45500), 16);
  assert.equal(reconcile(state, 60999), state);
});

test('expiry saves the scheduled end even on a late return and finalizes once', () => {
  const completed = reconcile(state, 90000);
  assert.equal(completed.active, null);
  assert.equal(completed.history[0].endedAt, 61000);
  assert.equal(completed.history[0].completed, true);
  assert.equal(reconcile(completed, 100000), completed);
});

test('ending early saves elapsed practice', () => {
  const stopped = finish(state, 32000);
  assert.equal(stopped.history[0].endedAt, 32000);
  assert.equal(stopped.history[0].completed, false);
});
