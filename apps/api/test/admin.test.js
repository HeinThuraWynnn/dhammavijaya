import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { localAdmin } from '../local.js';
import { admin } from '../admin.js';

test('local admin forms control catalog records', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const file of ['0001_books.sql', '0002_youtube.sql']) {
    db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
  const server = createServer((req, res) => localAdmin(db, 'test-password')(req, res, assert.fail));
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const headers = { authorization: 'Basic ' + Buffer.from('admin:test-password').toString('base64'), origin };
  const post = (path, fields, requestHeaders = headers) => fetch(origin + '/admin/' + path, {
    method: 'POST', headers: requestHeaders, body: new URLSearchParams(fields), redirect: 'manual',
  });
  assert.equal((await fetch(origin + '/admin')).status, 401);
  const screen = await fetch(origin + '/admin', { headers });
  assert.equal(screen.status, 200);
  assert.match(await screen.text(), /action="\/admin\/books"/);
  const book = { operation: 'add', id: 'book', position: '4', status: 'published',
    collection: 'english', number: '01', title: 'Original', object_key: 'english/01.pdf' };
  assert.equal((await post('books', book)).status, 303);
  assert.equal((await post('books', { ...book, title: 'Duplicate' })).status, 409);
  assert.equal(db.prepare('SELECT title FROM books').get().title, 'Original');
  assert.equal((await post('books', { ...book, operation: 'edit', object_key: 'english/999999.pdf' })).status, 409);
  assert.equal((await post('books', { ...book, operation: 'edit', status: 'draft', position: '2' })).status, 303);
  const updated = db.prepare('SELECT status, position FROM books').get();
  assert.equal(updated.status, 'draft');
  assert.equal(updated.position, 2);
  const talk = { operation: 'add', id: 'talk', title: 'Talk', position: '1',
    kind: 'video', youtube_id: 'nqydWRzfpIo', status: 'draft' };
  assert.equal((await post('youtube', talk, { ...headers, origin: 'https://example.org' })).status, 403);
  assert.equal((await post('youtube', talk)).status, 303);
  assert.equal((await post('youtube', { ...talk, operation: 'edit', status: 'published' })).status, 303);
  assert.equal(db.prepare("SELECT status FROM youtube_sources WHERE id='talk'").get().status, 'published');
  assert.equal((await admin(new Request('https://example.org/admin', { headers }), {}, '/admin')).status, 403);
});
