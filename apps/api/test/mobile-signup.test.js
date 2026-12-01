import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { accounts } from '../accounts.js';

test('mobile exchange identifies only the first sign-in as a new account', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const file of ['0003_accounts.sql', '0004_mobile_login.sql', '0005_admin_session.sql', '0006_mobile_signup.sql']) {
    db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
  const origin = 'https://example.test';
  const env = { FACEBOOK_AUTH_ORIGIN: origin, GOOGLE_CLIENT_ID: 'test', GOOGLE_CLIENT_SECRET: 'test',
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        return { bind: (...args) => ({ first: () => stmt.get(...args), run: () => stmt.run(...args) }) };
      },
      batch: statements => statements.map(statement => statement.run()),
    },
  };
  t.mock.method(globalThis, 'fetch', async url => Response.json(String(url).endsWith('/token')
    ? { access_token: 'test' } : { sub: '123', name: 'Tester' }));
  const verifier = 'a'.repeat(64);
  const challenge = createHash('sha256').update(verifier).digest('hex');
  for (const expected of [true, false]) {
    const state = crypto.randomUUID() + crypto.randomUUID();
    const callback = new URL('/api/v1/auth/google/callback?code=test&state=' + state, origin);
    const result = await accounts(new Request(callback, { headers: {
      Cookie: `__Host-google-state=${state}; __Host-google-mobile=${challenge}`,
    } }), env, callback);
    const code = new URL(result.headers.get('Location')).searchParams.get('code');
    assert.ok(code);
    const exchange = new URL('/api/v1/auth/google/mobile/exchange', origin);
    const request = new Request(exchange, { method: 'POST', headers: { 'X-Login-Code': code, 'X-Login-Verifier': verifier } });
    const response = await accounts(request, env, exchange);
    assert.equal((await response.json()).newAccount, expected);
    assert.equal((await accounts(request, env, exchange)).status, 401);
  }
});
