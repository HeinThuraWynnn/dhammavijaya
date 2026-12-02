import assert from 'node:assert/strict';
import test from 'node:test';
import { lotusRecord } from '../src/lotus.ts';

test('carries seeds over missed days and upgrades a single flower on the same date', () => {
  const day = '2026-12-3';
  const merit = [{day:'2026-12-1',activity:'precepts'}, {day,activity:'offering'}, {day,activity:'reading'}];
  const history = [{localDay:day, startedAt:0, endedAt:600000, samatha:true}];
  const calculate = () => lotusRecord({merit,history},new Date(2026,11,3).getTime());
  assert.equal(calculate().flowers[0].large,false);
  assert.equal(calculate().streak,1);
  merit.push({day,activity:'precepts'});
  assert.equal(calculate().flowers.length,1);
  assert.equal(calculate().flowers[0].large,true);
  assert.equal(calculate().flowers[0].origins.sila,day);
  history[0].endedAt--;
  assert.equal(calculate().flowers.length,0);
});

test('ten-minute sitting and walking sessions both earn mindfulness and concentration seeds', () => {
  const day = '2026-12-3';
  for (const kind of ['sitting', 'walking']) {
    const history = [{ id: kind, kind, localDay: day, startedAt: 0, endedAt: 600000, completed: true }];
    const record = lotusRecord({ history, merit: [] }, new Date(2026, 11, 3).getTime());
    assert.deepEqual([...record.today], ['viriya', 'sati', 'samadhi']);
  }
});
