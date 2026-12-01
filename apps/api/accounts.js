const sessionAge = 7 * 24 * 60 * 60;
const sessionName = '__Host-dhamma-session';
const authHeaders = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
const token = () => crypto.randomUUID() + crypto.randomUUID();
const tokenPattern = /^[0-9a-f-]{72}$/;

function cookie(request, name, pattern = tokenPattern) {
  for (const piece of (request.headers.get('Cookie') ?? '').split(';')) {
    const [key, value] = piece.trim().split('=');
    if (key === name && pattern.test(value ?? '')) return value;
  }
}

function setCookie(headers, name, value, maxAge) {
  headers.append('Set-Cookie', `${name}=${value}; Max-Age=${maxAge}; Path=/; Secure; HttpOnly; SameSite=Lax`);
}

async function digest(value) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

function redirect(location, cookies = []) {
  const headers = new Headers({ ...authHeaders, Location: location });
  for (const [name, value, maxAge] of cookies) setCookie(headers, name, value, maxAge);
  return new Response(null, { status: 303, headers });
}

function json(data, status = 200) {
  return Response.json(data, { status, headers: authHeaders });
}

const challengePattern = /^[0-9a-f]{64}$/;

function bearer(request) {
  const value = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  return tokenPattern.test(value ?? '') ? value : undefined;
}

async function issueSession(env, accountId, previous, adminEmail = null) {
  const session = token();
  const updates = [env.DB.prepare('DELETE FROM account_sessions WHERE expires_at <= ?').bind(Date.now())];
  if (previous) updates.push(env.DB.prepare('DELETE FROM account_sessions WHERE token_hash = ?').bind(await digest(previous)));
  updates.push(env.DB.prepare('INSERT INTO account_sessions (token_hash, account_id, expires_at, admin_email) VALUES (?, ?, ?, ?)')
    .bind(await digest(session), accountId, Date.now() + sessionAge * 1000, adminEmail));
  await env.DB.batch(updates);
  return session;
}

export async function sessionAdminEmail(request, env) {
  const session = cookie(request, sessionName);
  const configuredEmail = env.ADMIN_GOOGLE_EMAIL?.trim().toLowerCase();
  if (!session || !configuredEmail) return null;
  const row = await env.DB.prepare('SELECT admin_email FROM account_sessions WHERE token_hash=? AND expires_at>? AND LOWER(admin_email)=?')
    .bind(await digest(session), Date.now(), configuredEmail).first();
  return row?.admin_email;
}

export async function clearAdminSession(request, env) {
  const session = cookie(request, sessionName);
  if (session) await env.DB.prepare('DELETE FROM account_sessions WHERE token_hash = ?').bind(await digest(session)).run();
  return `${sessionName}=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Lax`;
}

async function currentAccount(request, env) {
  const session = bearer(request) ?? cookie(request, sessionName);
  if (!session) return null;
  return env.DB.prepare(`SELECT accounts.id, accounts.display_name FROM account_sessions
    JOIN accounts ON accounts.id = account_sessions.account_id
    WHERE token_hash = ? AND expires_at > ?`).bind(await digest(session), Date.now()).first();
}

export async function accounts(request, env, url) {
  const path = url.pathname;
  const provider = path.split('/')[4] === 'google' ? 'google' : 'facebook';
  const google = provider === 'google';
  const version = env.FACEBOOK_GRAPH_VERSION;
  const trustedOrigin = url.origin === env.FACEBOOK_AUTH_ORIGIN;
  const facebookEnabled = Boolean(trustedOrigin && env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET && /^v\d+\.\d+$/.test(version ?? ''));
  const googleEnabled = Boolean(trustedOrigin && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const configured = google ? googleEnabled : facebookEnabled;
  const appId = google ? env.GOOGLE_CLIENT_ID : env.FACEBOOK_APP_ID;
  const secret = google ? env.GOOGLE_CLIENT_SECRET : env.FACEBOOK_APP_SECRET;
  const stateName = `__Host-${provider}-state`;
  const challengeName = `__Host-${provider}-mobile`;
  const mobileReturn = `org.dhammavijaya.mobile://auth/${provider}`;

  if (path === '/api/v1/auth/session' && request.method === 'GET') {
    return json({ account: await currentAccount(request, env), facebookEnabled, googleEnabled });
  }
  if (path === '/api/v1/auth/logout' && request.method === 'POST') {
    if (!bearer(request) && request.headers.get('Origin') !== url.origin) return json({ error: 'Invalid origin' }, 403);
    const session = bearer(request) ?? cookie(request, sessionName);
    if (session) await env.DB.prepare('DELETE FROM account_sessions WHERE token_hash = ?').bind(await digest(session)).run();
    if (bearer(request)) return json({ signedOut: true });
    return redirect('/', [[sessionName, '', 0]]);
  }
  const start = '/api/v1/auth/' + provider;
  const callback = start + '/callback';
  if (path === start + '/mobile/exchange') {
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (!configured) return json({ error: 'Login is unavailable' }, 503);
    const code = request.headers.get('X-Login-Code');
    const verifier = request.headers.get('X-Login-Verifier');
    if (!tokenPattern.test(code ?? '') || !challengePattern.test(verifier ?? '')) {
      return json({ error: 'Invalid login details' }, 400);
    }
    const account = await env.DB.prepare(`DELETE FROM mobile_login_codes
      WHERE code_hash = ? AND challenge = ? AND expires_at > ? RETURNING account_id, new_account`)
      .bind(await digest(code), await digest(verifier), Date.now()).first();
    if (!account) return json({ error: 'Login code invalid or expired' }, 401);
    return json({ token: await issueSession(env, account.account_id), newAccount: account.new_account === 1 });
  }
  if (path !== start && path !== callback) return json({ error: 'Not found' }, 404);
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  if (!configured) return json({ error: 'Login is unavailable' }, 503);
  const redirectUri = url.origin + callback;

  if (path === start) {
    const challenge = url.searchParams.get('mobile_challenge');
    if (challenge !== null && !challengePattern.test(challenge)) return json({ error: 'Invalid challenge' }, 400);
    const adminLogin = google && challenge === null && url.searchParams.get('admin') === '1';
    const state = token();
    const authorize = new URL(google ? 'https://accounts.google.com/o/oauth2/v2/auth' : `https://www.facebook.com/${version}/dialog/oauth`);
    authorize.search = new URLSearchParams({ client_id: appId, redirect_uri: redirectUri, state, response_type: 'code', scope: adminLogin ? 'openid profile email' : google ? 'openid profile' : 'public_profile' }).toString();
    if (adminLogin) authorize.searchParams.set('prompt', 'select_account');
    return redirect(authorize.href, [['__Host-admin-state', adminLogin ? state : '', adminLogin ? 600 : 0], [stateName, state, 600], [challengeName, challenge ?? '', challenge ? 600 : 0]]);
  }

  const challenge = cookie(request, challengeName, challengePattern);
  const clearState = [['__Host-admin-state', '', 0], [stateName, '', 0], [challengeName, '', 0]];
  const state = cookie(request, stateName);
  const adminLogin = Boolean(google && state && cookie(request, '__Host-admin-state') === state);
  const errorReturn = result => challenge ? mobileReturn + '?result=' + result :
    (adminLogin ? '/admin' : '/') + '?login=' + result;
  const code = url.searchParams.get('code');
  if (!state || state !== url.searchParams.get('state') || !code || code.length > 4096) {
    return redirect(errorReturn('cancelled'), clearState);
  }
  let stage = 'exchange';
  try {
    const params = new URLSearchParams({ client_id: appId, client_secret: secret, redirect_uri: redirectUri, code });
    if (google) params.set('grant_type', 'authorization_code');
    const exchangeResponse = google
      ? await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString(), redirect: 'manual' })
      : await fetch(`https://graph.facebook.com/${version}/oauth/access_token?${params}`, { redirect: 'manual' });
    if (!exchangeResponse.ok) {
      if (google) {
        const failure = await exchangeResponse.json().catch(() => null);
        if (['invalid_client', 'invalid_grant', 'invalid_request', 'redirect_uri_mismatch'].includes(failure?.error)) stage = failure.error;
      }
      throw new Error('Token exchange failed');
    }
    const { access_token: accessToken } = await exchangeResponse.json();
    if (typeof accessToken !== 'string' || !accessToken) throw new Error('Token missing');
    stage = 'profile';
    const profile = await fetch(google ? 'https://openidconnect.googleapis.com/v1/userinfo' : `https://graph.facebook.com/${version}/me?fields=id,name`, {
      headers: { Authorization: `Bearer ${accessToken}` }, redirect: 'manual',
    });
    if (!profile.ok) throw new Error('Profile lookup failed');
    const identity = await profile.json();
    const id = google ? identity.sub : identity.id;
    const name = identity.name || (google ? 'Google user' : '');
    if (typeof id !== 'string' || !(google ? /^[A-Za-z0-9_-]{1,255}$/ : /^\d{1,40}$/).test(id) || typeof name !== 'string' || !name.trim() || name.length > 300) {
      throw new Error('Invalid account identity');
    }
    // Existing Facebook subjects are numeric. Namespace Google subjects in the legacy unique column.
    stage = 'account';
    const candidateId = crypto.randomUUID();
    const account = await env.DB.prepare(`INSERT INTO accounts (id, facebook_id, display_name) VALUES (?, ?, ?)
      ON CONFLICT(facebook_id) DO UPDATE SET display_name=excluded.display_name RETURNING id`)
      .bind(candidateId, google ? `google:${id}` : id, name).first();
    if (challenge) {
      const mobileCode = token();
      await env.DB.batch([
        env.DB.prepare('DELETE FROM mobile_login_codes WHERE expires_at <= ?').bind(Date.now()),
        env.DB.prepare('INSERT INTO mobile_login_codes (code_hash, challenge, account_id, expires_at, new_account) VALUES (?, ?, ?, ?, ?)')
          .bind(await digest(mobileCode), challenge, account.id, Date.now() + 60_000, Number(candidateId === account.id)),
      ]);
      return redirect(mobileReturn + '?code=' + mobileCode, clearState);
    }
    stage = 'session';
    const configuredAdminEmail = env.ADMIN_GOOGLE_EMAIL?.trim().toLowerCase();
    const verifiedOwner = Boolean(
      adminLogin &&
      configuredAdminEmail &&
      identity.email_verified === true &&
      typeof identity.email === 'string' &&
      identity.email.toLowerCase() === configuredAdminEmail
    );
    if (adminLogin) {
      console.info({ event: verifiedOwner ? 'admin_login_succeeded' : 'admin_login_denied', mode: 'google' });
    }
    const session = await issueSession(env, account.id, cookie(request, sessionName), verifiedOwner ? configuredAdminEmail : null);
    return redirect(adminLogin ? (verifiedOwner ? '/admin' : '/admin?denied=1') : '/', [...clearState, [sessionName, session, sessionAge]]);
  } catch {
    console.warn({ event: 'login_failed', provider, stage });
    return redirect(errorReturn('failed') + (adminLogin ? '&step=' + stage : ''), clearState);
  }
}
