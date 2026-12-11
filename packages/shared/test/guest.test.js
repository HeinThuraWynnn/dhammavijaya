import test from 'node:test';
import assert from 'node:assert/strict';
import { transferGuestDay } from '../src/guest.ts';
import { lotusRecord } from '../src/lotus.ts';

test('moves only today’s finished guest records, preserving both accounts and earned merit across retries', () => {
  const day = '2026-12-1';
  const session = { id: 'today', kind: 'sitting', localDay: day, startedAt: 0, endedAt: 600000, completed: true };
  const entry = { id: 'reading', day, activity: 'reading', note: 'reflection' };
  const guest = { active: { id: 'running' }, history: [session, { ...session, id: 'older', localDay: '2026-11-30' }],
    merit: [entry, { ...entry, id: 'old', day: '2026-11-30' }] };
  const account = { active: null, history: [{ ...session, id: 'existing' }], merit: [entry] };
  const result = transferGuestDay(guest, account, day);
  assert.deepEqual(result.guest.history.map(row => row.id), ['older']);
  assert.deepEqual(result.guest.merit.map(row => row.id), ['old']);
  assert.deepEqual(result.guest.active, guest.active);
  assert.deepEqual(result.account.history.map(row => row.id), ['existing', 'today']);
  assert.deepEqual(result.account.merit, [entry]);
  assert.deepEqual(transferGuestDay(guest, result.account, day), result);
  assert.ok(lotusRecord(result.account, new Date(2026, 11, 1, 12).getTime()).pending.samadhi);
});

test('transfers the saved guest lotus and its activities exactly once', () => {
  const day = '2026-12-11';
  const previousDay = '2026-12-10';
  const recordedAt = new Date(2026, 11, 11, 12).getTime();
  const guest = {
    active: null, history: [],
    meritRounds: [
      { id: 'old-round', day: previousDay, startedAt: recordedAt - 86_400_000 },
      { id: 'completed-guest', day, startedAt: recordedAt, completedAt: recordedAt + 5 },
    ],
    meritActivities: [{ id: 'guest-note', day, roundId: 'completed-guest', recordedAt, kind: 'reading', category: 'panna', note: 'reflection' }],
  };
  const account = { active: null, history: [] };
  const result = transferGuestDay(guest, account, day);
  assert.equal(result.account.meritRounds[0].id, 'completed-guest');
  assert.equal(result.account.meritActivities[0].note, 'reflection');
  assert.deepEqual(result.guest.meritRounds.map(row => row.id), ['old-round']);
  assert.equal(result.guest.meritActivities.length, 0);
  assert.deepEqual(transferGuestDay(guest, result.account, day), result);
});
