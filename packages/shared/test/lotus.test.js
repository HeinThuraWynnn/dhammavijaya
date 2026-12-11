import assert from 'node:assert/strict';
import test from 'node:test';
import { lotusRecord } from '../src/lotus.ts';
import { meritLotusCounts, recordMeritPractice, reconcileMeritRounds, startMeritRound } from '../src/meritRounds.ts';

const day = '2026-12-3';
const now = new Date(2026, 11, 3, 18).getTime();
const categories = ['sila', 'saddha', 'viriya', 'panna', 'samadhi', 'sati'];

test('one completed round of six distinct seed categories creates one lotus', () => {
  let state = { active: null, history: [], merit: [], meritRounds: [], meritActivities: [] };
  state = startMeritRound(state, now - 60_000, 'round-one');
  for (const [index, category] of categories.entries()) {
    if (index === 5) assert.equal(meritLotusCounts(state).get(day) ?? 0, 0);
    state = recordMeritPractice(state, {
      id: `seed-${index}`, category, kind: 'reading', day, recordedAt: now - 50_000 + index,
    });
  }

  const record = lotusRecord(state, now);
  assert.equal(record.flowers.length, 1);
  assert.equal(record.flowers[0].day, day);
  assert.deepEqual([...record.today].sort(), [...categories].sort());
});

test('a second full round on the same day adds exactly one more lotus', () => {
  let state = { active: null, history: [], merit: [], meritRounds: [], meritActivities: [] };
  state = startMeritRound(state, now - 120_000, 'round-one');
  for (const [index, category] of categories.entries()) {
    state = recordMeritPractice(state, { id: `first-${index}`, category, kind: 'reading', day, recordedAt: now - 110_000 + index });
  }
  state = startMeritRound(state, now - 60_000, 'round-two');
  for (const [index, category] of categories.entries()) {
    state = recordMeritPractice(state, { id: `second-${index}`, category, kind: 'reading', day, recordedAt: now - 50_000 + index });
  }

  const record = lotusRecord(state, now);
  assert.equal(record.flowers.filter(flower => flower.day === day).length, 2);
  const reloaded = reconcileMeritRounds(JSON.parse(JSON.stringify(state)));
  assert.equal(meritLotusCounts(reloaded).get(day), 2);
});

test('legacy entries and completed timers backfill into the same six-seed lotus', () => {
  const base = {
    active: null,
    merit: [
      { id: 'precepts', day: '2026-12-03', activity: 'precepts' },
      { id: 'offering', day, activity: 'offering' },
      { id: 'listening', day, activity: 'listening' },
      { id: 'reading', day, activity: 'reading' },
    ],
    history: [
      { id: 'sit', kind: 'sitting', localDay: '2026-12-03', startedAt: now - 1_200_000, endedAt: now - 600_000, completed: true },
      { id: 'walk', kind: 'walking', localDay: day, startedAt: now - 600_000, endedAt: now, completed: true },
    ],
  };

  const record = lotusRecord(base, now);
  assert.equal(record.flowers.filter(flower => flower.day === day).length, 1);
  assert.equal(record.today.size, 6);
});

test('a repeat of an already-filled category does not create a flower', () => {
  let state = { active: null, history: [], merit: [], meritRounds: [], meritActivities: [] };
  state = startMeritRound(state, now - 10_000, 'round-one');
  for (const [index, category] of categories.entries()) {
    state = recordMeritPractice(state, { id: `seed-${index}`, category, kind: 'reading', day, recordedAt: now - 9_000 + index });
  }
  state = startMeritRound(state, now, 'round-two');
  state = recordMeritPractice(state, { id: 'duplicate', category: 'sila', kind: 'precepts', day, recordedAt: now + 1 });
  assert.equal(lotusRecord(state, now + 1).flowers.filter(flower => flower.day === day).length, 1);
  assert.equal(lotusRecord(state, now + 1).today.size, 1);
});

test('a saved round retains its assigned day when the last timer passes midnight', () => {
  const completedAt = new Date(2026, 11, 4, 0, 5).getTime();
  const saved = { meritRounds: [{ id: 'late', day: '2026-12-03', startedAt: now, completedAt }] };
  assert.deepEqual([...meritLotusCounts(saved)], [[day, 1]]);
});
