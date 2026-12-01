import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchTeachings } from '../src/catalog.ts';

const item = {
  title: 'Sīla', topics: ['သီလ'], excerpt: 'စိတ်ပျံ့လွင့်ခြင်း',
  status: 'published', review: 'approved', permission: 'approved', sourceUrl: 'https://example.org/',
};

test('finds Burmese phrases and normalized Pali across fields', () => {
  assert.deepEqual(searchTeachings([item], 'SI\u0304LA သီလ'), [item]);
  assert.deepEqual(searchTeachings([item], 'စိတ်ပျံ့လွင့်'), [item]);
  assert.deepEqual(searchTeachings([item], 'သတိ'), []);
});

test('omits unpublished, unreviewed, or uncleared candidates', () => {
  assert.deepEqual(searchTeachings([
    { ...item, status: 'draft' }, { ...item, review: 'pending' },
    { ...item, permission: 'pending' }, { ...item, sourceUrl: 'javascript:alert(1)' }, item,
  ], ''), [item]);
});
