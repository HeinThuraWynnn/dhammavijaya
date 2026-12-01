import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdtempSync, rmSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { isDirectLoopbackRequest, localAdmin, resolveLocalAdminPassword } from '../local.js';
import { admin } from '../admin.js';
import worker from '../worker.js';

function createMockDb(db) {
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        all: () => ({ results: statement.all() }),
        bind: (...args) => ({
          run: () => ({ meta: statement.run(...args) }),
          first: () => statement.get(...args),
        }),
      };
    },
  };
}

function setupMemoryDb(t, migrations = ['0001_books.sql', '0002_youtube.sql', '0007_book_epub.sql']) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const file of migrations) {
    db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
  return db;
}

function extractCookie(setCookieHeader, name) {
  if (!setCookieHeader) return '';
  const match = String(setCookieHeader).match(new RegExp(`${name}=([^;]+)`));
  return match ? `${name}=${match[1]}` : '';
}

function invokeMiddleware(handler, { method = 'GET', url = '/admin', headers = {}, remoteAddress = '127.0.0.1', body = '' } = {}) {
  return new Promise((resolve, reject) => {
    const req = Readable.from(body ? [Buffer.from(body)] : []);
    req.method = method;
    req.url = url;
    req.headers = headers;
    req.socket = { remoteAddress, encrypted: false };
    let statusCode = 200;
    const responseHeaders = {};
    const chunks = [];
    const res = {
      setHeader(name, value) {
        responseHeaders[name.toLowerCase()] = value;
      },
      writeHead(code, hdrs = {}) {
        statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) responseHeaders[k.toLowerCase()] = v;
      },
      end(data = '') {
        if (data) chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(String(data)));
        resolve({
          status: statusCode,
          headers: responseHeaders,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      },
    };
    Promise.resolve(handler(req, res, () => resolve({ status: 404, headers: responseHeaders, body: 'next' }))).catch(reject);
  });
}

test('resolveLocalAdminPassword loads .dev.vars and respects explicit env precedence', t => {
  const dir = mkdtempSync(join(tmpdir(), 'dv-env-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  assert.equal(resolveLocalAdminPassword({ env: {}, rootDir: dir }), null);

  writeFileSync(join(dir, '.dev.vars'), '# comment\nLOCAL_ADMIN_PASSWORD="file-secret-123"\n', 'utf8');
  assert.equal(resolveLocalAdminPassword({ env: {}, rootDir: dir }), 'file-secret-123');
  assert.equal(resolveLocalAdminPassword({ env: { LOCAL_ADMIN_PASSWORD: 'shell-override' }, rootDir: dir }), 'shell-override');

  writeFileSync(join(dir, '.dev.vars'), 'LOCAL_ADMIN_PASSWORD=   \n', 'utf8');
  assert.equal(resolveLocalAdminPassword({ env: {}, rootDir: dir }), null);
});

test('local admin enforces loopback, rejects forwarded headers, and separates missing config from bad password', async t => {
  const db = setupMemoryDb(t);

  // Missing password on loopback returns 503 setup message without password form
  const unconfigured = localAdmin(db, null);
  const missingRes = await invokeMiddleware(unconfigured, {
    url: '/admin',
    headers: { host: '127.0.0.1:5173' },
  });
  assert.equal(missingRes.status, 503);
  assert.match(missingRes.body, /Local setup required/);
  assert.doesNotMatch(missingRes.body, /name="password"/);

  // Non-loopback host, non-loopback IP, and forwarded headers are rejected with 403
  const configured = localAdmin(db, 's3cur3-l0cal-pass');
  const badHost = await invokeMiddleware(configured, {
    url: '/admin',
    headers: { host: '192.168.1.45:5173' },
  });
  assert.equal(badHost.status, 403);
  assert.doesNotMatch(badHost.body, /LOCAL_ADMIN_PASSWORD/);
  assert.doesNotMatch(badHost.body, /s3cur3-l0cal-pass/);

  const badRemote = await invokeMiddleware(configured, {
    url: '/admin',
    headers: { host: 'localhost:5173' },
    remoteAddress: '10.0.0.5',
  });
  assert.equal(badRemote.status, 403);

  for (const headerName of ['x-forwarded-for', 'x-forwarded-host', 'forwarded', 'x-real-ip']) {
    const spoofed = await invokeMiddleware(configured, {
      url: '/admin',
      headers: { host: 'localhost:5173', [headerName]: '127.0.0.1' },
    });
    assert.equal(spoofed.status, 403, `Expected ${headerName} to be rejected`);
  }

  assert.equal(isDirectLoopbackRequest({ headers: { host: 'localhost:5173' }, socket: { remoteAddress: '::1' } }), true);
  assert.equal(isDirectLoopbackRequest({ headers: { host: '127.0.0.1:5173' }, socket: { remoteAddress: '::ffff:127.0.0.1' } }), true);
});

test('local admin session expiration, rate limiting, and secret leakage prevention', async t => {
  const db = setupMemoryDb(t);
  let clock = 1_000_000;
  const secret = 'local-secret-value-991';
  const handler = localAdmin(db, secret, undefined, {
    sessionTtlMs: 30_000,
    rateLimitMax: 2,
    rateLimitWindowMs: 60_000,
    now: () => clock,
  });
  const origin = 'http://localhost:5173';
  const baseHeaders = { host: 'localhost:5173', origin, 'content-type': 'application/x-www-form-urlencoded' };

  // Empty password returns 400 validation error
  const emptyRes = await invokeMiddleware(handler, {
    method: 'POST', url: '/admin/login', headers: baseHeaders, body: 'password=',
  });
  assert.equal(emptyRes.status, 400);
  assert.match(emptyRes.body, /Please enter the administrator password/);

  // Wrong password returns 401 and never leaks expected secret
  const bad1 = await invokeMiddleware(handler, {
    method: 'POST', url: '/admin/login', headers: baseHeaders, body: 'password=wrong-one',
  });
  assert.equal(bad1.status, 401);
  assert.match(bad1.body, /Incorrect password/);
  assert.doesNotMatch(bad1.body, new RegExp(secret));

  const bad2 = await invokeMiddleware(handler, {
    method: 'POST', url: '/admin/login', headers: baseHeaders, body: 'password=wrong-two',
  });
  assert.equal(bad2.status, 401);

  // Third failure triggers rate limit 429
  const limited = await invokeMiddleware(handler, {
    method: 'POST', url: '/admin/login', headers: baseHeaders, body: `password=${secret}`,
  });
  assert.equal(limited.status, 429);
  assert.match(limited.body, /Too many failed sign-in attempts/);

  // After rate limit window passes, valid login issues HttpOnly cookie
  clock += 61_000;
  const okLogin = await invokeMiddleware(handler, {
    method: 'POST', url: '/admin/login', headers: baseHeaders, body: `password=${secret}`,
  });
  assert.equal(okLogin.status, 303);
  const setCookie = okLogin.headers['set-cookie'];
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  assert.match(setCookie, /Path=\/admin/);
  const cookieHeader = extractCookie(setCookie, 'dv_local_admin_session');
  assert.ok(cookieHeader);

  // Authenticated request works before expiration
  const authed = await invokeMiddleware(handler, {
    url: '/admin', headers: { host: 'localhost:5173', cookie: cookieHeader },
  });
  assert.equal(authed.status, 200);
  assert.match(authed.body, /Content overview/);
  assert.doesNotMatch(authed.body, new RegExp(secret));

  // Advance clock past TTL -> session rejected with 401 on subroute
  clock += 31_000;
  const expiredRes = await invokeMiddleware(handler, {
    url: '/admin/books', headers: { host: 'localhost:5173', cookie: cookieHeader },
  });
  assert.equal(expiredRes.status, 401);
});

test('local admin forms control catalog records over 127.0.0.1 and localhost', async t => {
  const db = setupMemoryDb(t);
  const uploadDir = mkdtempSync(join(tmpdir(), 'book-files-'));
  t.after(() => rmSync(uploadDir, { recursive: true, force: true }));
  const password = 'test-password-123';
  const handler = localAdmin(db, password, uploadDir);
  const server = createServer((req, res) => handler(req, res, assert.fail));
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const port = server.address().port;
  const origin127 = `http://127.0.0.1:${port}`;
  const originLocalhost = `http://localhost:${port}`;

  // Login page renders cleanly on both 127.0.0.1 and localhost (no Basic Auth prompt)
  const loginPage127 = await fetch(origin127 + '/admin');
  assert.equal(loginPage127.status, 200);
  assert.equal(loginPage127.headers.get('www-authenticate'), null);
  const loginHtml = await loginPage127.text();
  assert.match(loginHtml, /Administrator sign-in/);
  assert.match(loginHtml, /type="password"/);
  assert.match(loginHtml, /data-password-toggle/);

  const loginPageMm = await fetch(originLocalhost + '/admin?lang=my');
  assert.equal(loginPageMm.status, 200);
  assert.match(await loginPageMm.text(), /စီမံခန့်ခွဲသူ ဝင်ရောက်ရန်/);

  // Unauthorized admin API and subroute requests are rejected with 401
  assert.equal((await fetch(origin127 + '/admin/books')).status, 401);
  assert.equal((await fetch(origin127 + '/admin/books/book/pdf')).status, 401);
  assert.equal((await fetch(origin127 + '/admin/books', {
    method: 'POST',
    headers: { origin: origin127, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ operation: 'add' }),
  })).status, 401);

  // Wrong password rejected with 401
  const wrongLogin = await fetch(origin127 + '/admin/login', {
    method: 'POST',
    headers: { origin: origin127, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ password: 'wrong' }),
  });
  assert.equal(wrongLogin.status, 401);
  assert.match(await wrongLogin.text(), /Incorrect password/);

  // Sign in via POST /admin/login
  const loginRes = await fetch(origin127 + '/admin/login', {
    method: 'POST',
    headers: { origin: origin127, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ password }),
    redirect: 'manual',
  });
  assert.equal(loginRes.status, 303);
  const cookieHeader = extractCookie(loginRes.headers.get('set-cookie'), 'dv_local_admin_session');
  assert.ok(cookieHeader);

  const headers = { cookie: cookieHeader, origin: origin127 };
  const post = (path, fields, requestHeaders = headers) => fetch(origin127 + '/admin/' + path, {
    method: 'POST', headers: requestHeaders, body: new URLSearchParams(fields), redirect: 'manual',
  });

  const screen = await fetch(origin127 + '/admin', { headers });
  assert.equal(screen.status, 200);
  const overviewHtml = await screen.text();
  assert.match(overviewHtml, /Dhamma Vijaya/);
  assert.match(overviewHtml, /CONTENT STUDIO/);
  assert.match(overviewHtml, /Content overview/);
  assert.match(overviewHtml, /Development \(Local\)/);

  const bookEditorScreen = await fetch(origin127 + '/admin/books/new', { headers });
  assert.equal(bookEditorScreen.status, 200);
  assert.match(await bookEditorScreen.text(), /action="\/admin\/books"/);

  const book = { operation: 'add', id: 'book', position: '4', status: 'published',
    collection: 'english', number: '01', title: 'Original <script>', object_key: 'english/01.pdf' };
  assert.equal((await post('books', book)).status, 303);
  assert.equal((await post('books', { ...book, title: 'Duplicate' })).status, 409);
  assert.equal(db.prepare('SELECT title FROM books').get().title, 'Original <script>');

  const booksList = await fetch(origin127 + '/admin/books?collection=english', { headers });
  assert.equal(booksList.status, 200);
  const booksListHtml = await booksList.text();
  assert.match(booksListHtml, /Original &lt;script&gt;/);
  assert.doesNotMatch(booksListHtml, /<script>alert/);

  assert.equal((await post('books', { ...book, operation: 'edit', object_key: 'english/999999.pdf' })).status, 409);
  assert.equal((await post('books', { ...book, operation: 'edit', status: 'draft', position: '2', title: 'Original' })).status, 303);
  const updated = db.prepare('SELECT status, position FROM books').get();
  assert.equal(updated.status, 'draft');
  assert.equal(updated.position, 2);

  const upload = (fields, type, body) => fetch(origin127 + '/admin/books?' + new URLSearchParams(fields), {
    method: 'POST', headers: { ...headers, 'Content-Type': type }, body,
  });
  const entry = { ...book, title: 'Uploaded Book', number: '02', id: 'uploaded' };
  delete entry.object_key;
  const uploadRes = await upload(entry, 'application/pdf', '%PDF-1.7 original');
  assert.equal(uploadRes.status, 204);
  assert.equal(uploadRes.headers.get('X-Saved-Location'), '/admin/books/uploaded?saved=1');
  const lookup = () => db.prepare("SELECT * FROM books WHERE id='uploaded'").get();
  const firstPdf = lookup().object_key;
  assert.equal((await upload(entry, 'application/pdf', '%PDF-1.7 duplicate')).status, 409);
  entry.operation = 'edit';
  assert.equal((await upload(entry, 'application/pdf', 'invalid')).status, 400);
  assert.equal(lookup().object_key, firstPdf);
  assert.equal((await upload(entry, 'application/epub+zip', 'PK\x03\x04' + '\0'.repeat(26) + 'mimetypeapplication/epub+zip')).status, 204);
  const epubKey = lookup().epub_key;
  assert.ok(epubKey.endsWith('.epub'));
  assert.equal(lookup().object_key, firstPdf);
  assert.equal((await upload(entry, 'application/pdf', '%PDF-1.7 revised')).status, 204);
  assert.notEqual(lookup().object_key, firstPdf);
  assert.equal(lookup().epub_key, epubKey);
  assert.deepEqual(readdirSync(uploadDir).sort(), [epubKey.slice(8), lookup().object_key.slice(8)].sort());

  // Admin PDF preview works even for draft/published books and verifies storage in editor
  await post('books', { ...entry, status: 'draft', position: '1' });
  const editUploaded = await fetch(origin127 + '/admin/books/uploaded', { headers });
  assert.equal(editUploaded.status, 200);
  assert.match(await editUploaded.text(), /PDF verified in storage/);
  const previewPdf = await fetch(origin127 + '/admin/books/uploaded/pdf', { headers });
  assert.equal(previewPdf.status, 200);
  assert.equal(previewPdf.headers.get('content-type'), 'application/pdf');
  assert.equal(await previewPdf.text(), '%PDF-1.7 revised');

  const talk = { operation: 'add', id: 'talk', title: 'Talk', position: '1',
    kind: 'video', youtube_id: 'nqydWRzfpIo', status: 'draft' };
  assert.equal((await post('youtube', talk, { ...headers, origin: 'https://example.org' })).status, 403);
  assert.equal((await post('youtube', talk)).status, 303);
  assert.equal((await post('youtube', { ...talk, operation: 'edit', status: 'published' })).status, 303);
  assert.equal(db.prepare("SELECT status FROM youtube_sources WHERE id='talk'").get().status, 'published');

  const talksList = await fetch(origin127 + '/admin/talks?lang=my', { headers });
  assert.equal(talksList.status, 200);
  const talksHtml = await talksList.text();
  assert.match(talksHtml, /<html lang="my">/);
  assert.match(talksHtml, /တရားတော်များ/);

  const talkEditor = await fetch(origin127 + '/admin/talks/talk', { headers });
  assert.equal(talkEditor.status, 200);
  assert.match(await talkEditor.text(), /youtube\.com\/watch\?v=nqydWRzfpIo/);

  // Logout invalidates session cookie and subsequent requests fail
  const logoutRes = await fetch(origin127 + '/admin/logout', {
    method: 'POST', headers, redirect: 'manual',
  });
  assert.equal(logoutRes.status, 303);
  assert.match(logoutRes.headers.get('location'), /signed_out=1/);
  assert.equal((await fetch(origin127 + '/admin/books', { headers })).status, 401);
});

test('worker admin rejects local passwords, enforces Access JWTs, and prevents direct API bypass', async t => {
  const db = setupMemoryDb(t, ['0001_books.sql', '0002_youtube.sql', '0003_accounts.sql', '0005_admin_session.sql', '0007_book_epub.sql']);
  const origin = 'https://dhammavijaya.dhammavijaya.workers.dev';
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const publicJwk = await exportJWK(publicKey);
  publicJwk.kid = 'access-test-key';
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';

  const issuer = 'https://dv-test-access.cloudflareaccess.com';
  const aud = 'aud-test-tag-123';

  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url) === `${issuer}/cdn-cgi/access/certs`) {
      return Response.json({ keys: [publicJwk] });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });

  const env = {
    LOCAL_ADMIN_PASSWORD: 'should-never-work-in-production',
    ADMIN_ACCESS_ISSUER: issuer,
    ADMIN_ACCESS_AUD: aud,
    ADMIN_EMAILS: 'admin@dhammavijaya.org',
    DB: createMockDb(db),
    BOOKS: { head: () => null, get: () => null },
    ASSETS: { fetch: () => new Response('public asset', { status: 200 }) },
  };

  // Production Worker rejects local password login and never exposes password form or env names
  const localAttempt = await worker.fetch(new Request(origin + '/admin/login', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'password=should-never-work-in-production',
  }), env);
  assert.equal(localAttempt.status, 403);
  const localAttemptBody = await localAttempt.text();
  assert.doesNotMatch(localAttemptBody, /LOCAL_ADMIN_PASSWORD/);
  assert.doesNotMatch(localAttemptBody, /\.dev\.vars/);

  // Missing Access JWT rejected (prevents direct API/frontend bypass)
  assert.equal((await worker.fetch(new Request(origin + '/admin'), env)).status, 403);
  assert.equal((await worker.fetch(new Request(origin + '/admin/books', {
    method: 'POST', headers: { Origin: origin },
  }), env)).status, 403);

  // Non-allowlisted Access identity rejected
  const unauthorizedJwt = await new SignJWT({ email: 'intruder@example.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'access-test-key' })
    .setIssuer(issuer)
    .setAudience(aud)
    .setSubject('user-intruder')
    .setExpirationTime('5m')
    .sign(privateKey);
  assert.equal((await worker.fetch(new Request(origin + '/admin', {
    headers: { 'Cf-Access-Jwt-Assertion': unauthorizedJwt },
  }), env)).status, 403);

  // Wrong audience rejected
  const wrongAudJwt = await new SignJWT({ email: 'admin@dhammavijaya.org' })
    .setProtectedHeader({ alg: 'RS256', kid: 'access-test-key' })
    .setIssuer(issuer)
    .setAudience('wrong-aud')
    .setSubject('user-admin')
    .setExpirationTime('5m')
    .sign(privateKey);
  assert.equal((await worker.fetch(new Request(origin + '/admin', {
    headers: { 'Cf-Access-Jwt-Assertion': wrongAudJwt },
  }), env)).status, 403);

  // Expired JWT rejected
  const expiredJwt = await new SignJWT({ email: 'admin@dhammavijaya.org' })
    .setProtectedHeader({ alg: 'RS256', kid: 'access-test-key' })
    .setIssuer(issuer)
    .setAudience(aud)
    .setSubject('user-admin')
    .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
    .sign(privateKey);
  assert.equal((await worker.fetch(new Request(origin + '/admin', {
    headers: { 'Cf-Access-Jwt-Assertion': expiredJwt },
  }), env)).status, 403);

  // Valid allowlisted Access JWT succeeds
  const validJwt = await new SignJWT({ email: 'Admin@DhammaVijaya.org' })
    .setProtectedHeader({ alg: 'RS256', kid: 'access-test-key' })
    .setIssuer(issuer)
    .setAudience(aud)
    .setSubject('user-admin')
    .setExpirationTime('5m')
    .sign(privateKey);
  const okAccess = await worker.fetch(new Request(origin + '/admin', {
    headers: { 'Cf-Access-Jwt-Assertion': validJwt },
  }), env);
  assert.equal(okAccess.status, 200);
  const accessHtml = await okAccess.text();
  assert.match(accessHtml, /admin@dhammavijaya\.org/);
  assert.match(accessHtml, /Access administrator/);
});

test('worker admin login, owner authorization, ordinary-user denial, direct subroute rejection, and logout', async t => {
  const db = setupMemoryDb(t, ['0001_books.sql', '0002_youtube.sql', '0003_accounts.sql', '0005_admin_session.sql', '0007_book_epub.sql']);
  const origin = 'https://studio.example.test';
  const env = {
    LOCAL_ADMIN_PASSWORD: 'ignored-in-google-mode',
    ADMIN_GOOGLE_EMAIL: 'Owner@Example.Test',
    FACEBOOK_AUTH_ORIGIN: origin,
    DB: createMockDb(db),
    BOOKS: {
      head: () => null,
      get: () => null,
    },
  };

  // Unauthenticated GET /admin renders styled login screen without password form or secret leakage
  const loginRes = await admin(new Request(origin + '/admin'), env, '/admin');
  assert.equal(loginRes.status, 200);
  const loginHtml = await loginRes.text();
  assert.match(loginHtml, /Sign in with Google/);
  assert.match(loginHtml, /Dhamma Vijaya/);
  assert.doesNotMatch(loginHtml, /action="\/admin\/login"/);
  assert.doesNotMatch(loginHtml, /LOCAL_ADMIN_PASSWORD/);

  // Direct unauthenticated subroutes/API endpoints return 403
  assert.equal((await admin(new Request(origin + '/admin/books'), env, '/admin/books')).status, 403);
  assert.equal((await admin(new Request(origin + '/admin/books/1/pdf'), env, '/admin/books/1/pdf')).status, 403);

  // Denied query param returns 403
  const deniedRes = await admin(new Request(origin + '/admin?denied=1'), env, '/admin');
  assert.equal(deniedRes.status, 403);
  assert.match(await deniedRes.text(), /does not have catalog access/);

  // Ordinary non-admin session is denied access
  db.prepare('INSERT INTO accounts (id, facebook_id, display_name) VALUES (?, ?, ?)').run('u1', 'google:1', 'Ordinary User');
  const ordinaryToken = 'a'.repeat(36) + 'b'.repeat(36);
  const ordinaryHash = createHash('sha256').update(ordinaryToken).digest('hex');
  db.prepare('INSERT INTO account_sessions (token_hash, account_id, expires_at, admin_email) VALUES (?, ?, ?, ?)')
    .run(ordinaryHash, 'u1', Date.now() + 60_000, null);
  const ordinaryRes = await admin(new Request(origin + '/admin/books', {
    method: 'POST',
    headers: { Cookie: `__Host-dhamma-session=${ordinaryToken}`, Origin: origin },
  }), env, '/admin/books');
  assert.equal(ordinaryRes.status, 403);

  // Expired owner session is denied
  const expiredToken = 'e'.repeat(36) + 'f'.repeat(36);
  const expiredHash = createHash('sha256').update(expiredToken).digest('hex');
  db.prepare('INSERT INTO account_sessions (token_hash, account_id, expires_at, admin_email) VALUES (?, ?, ?, ?)')
    .run(expiredHash, 'u1', Date.now() - 1000, 'owner@example.test');
  assert.equal((await admin(new Request(origin + '/admin/books', {
    headers: { Cookie: `__Host-dhamma-session=${expiredToken}` },
  }), env, '/admin/books')).status, 403);

  // Authorized owner session (case-normalized) succeeds and logout clears session
  const ownerToken = 'c'.repeat(36) + 'd'.repeat(36);
  const ownerHash = createHash('sha256').update(ownerToken).digest('hex');
  db.prepare('INSERT INTO account_sessions (token_hash, account_id, expires_at, admin_email) VALUES (?, ?, ?, ?)')
    .run(ownerHash, 'u1', Date.now() + 60_000, 'owner@example.test');
  const authedOverview = await admin(new Request(origin + '/admin', {
    headers: { Cookie: `__Host-dhamma-session=${ownerToken}` },
  }), env, '/admin');
  assert.equal(authedOverview.status, 200);
  const authedHtml = await authedOverview.text();
  assert.match(authedHtml, /owner@example\.test/);
  assert.match(authedHtml, /Owner account/);

  const logoutRes = await admin(new Request(origin + '/admin/logout', {
    method: 'POST',
    headers: { Cookie: `__Host-dhamma-session=${ownerToken}`, Origin: origin },
  }), env, '/admin/logout');
  assert.equal(logoutRes.status, 303);
  assert.match(logoutRes.headers.get('Location'), /signed_out=1/);
  assert.equal(db.prepare('SELECT count(*) as c FROM account_sessions WHERE token_hash=?').get(ownerHash).c, 0);
});
