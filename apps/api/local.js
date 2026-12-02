import { catalogAdmin } from './admin.js';
import { adminCopy, renderLoginScreen, safeUrl } from './admin-ui.js';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { unlink } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bookList, shelfQuery } from './books.js';

const dir = relative => fileURLToPath(new URL(relative, import.meta.url));
const localSessionCookie = 'dv_local_admin_session';
const localSessionPattern = /^[0-9a-f]{64}$/;
const loopbackHostPattern = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const loopbackAddresses = new Set(['::1', '127.0.0.1', '::ffff:127.0.0.1']);
const forwardedHeaders = ['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded'];

const localHtmlHeaders = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src 'self'; frame-src 'self' https://www.youtube-nocookie.com; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
};

function parseEnvValue(contents, key) {
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const normalized = line.startsWith('export ') ? line.slice(7).trim() : line;
    const eq = normalized.indexOf('=');
    if (eq <= 0) continue;
    if (normalized.slice(0, eq).trim() !== key) continue;
    let value = normalized.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
}

export function resolveLocalAdminPassword({ env = process.env, rootDir = dir('../..') } = {}) {
  if (typeof env.LOCAL_ADMIN_PASSWORD === 'string' && env.LOCAL_ADMIN_PASSWORD.trim().length > 0) {
    return env.LOCAL_ADMIN_PASSWORD;
  }
  const candidates = [
    join(rootDir, '.dev.vars'),
    join(rootDir, '.env.local'),
    join(rootDir, '.env'),
    join(rootDir, 'apps/web/.env.local'),
  ];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    const value = parseEnvValue(readFileSync(file, 'utf8'), 'LOCAL_ADMIN_PASSWORD');
    if (typeof value === 'string' && value.trim().length > 0) return value;
  }
  return null;
}

export function isDirectLoopbackRequest(req) {
  const host = req.headers?.host ?? '';
  if (!loopbackHostPattern.test(host)) return false;
  if (!loopbackAddresses.has(req.socket?.remoteAddress)) return false;
  return !forwardedHeaders.some(header => req.headers?.[header] !== undefined);
}

function readCookie(req, name) {
  for (const piece of String(req.headers?.cookie ?? '').split(';')) {
    const eq = piece.indexOf('=');
    if (eq <= 0) continue;
    if (piece.slice(0, eq).trim() === name) {
      const val = piece.slice(eq + 1).trim();
      if (localSessionPattern.test(val)) return val;
    }
  }
  return null;
}

function formatSessionCookie(value, maxAgeSeconds, isSecure) {
  return `${localSessionCookie}=${value}; Max-Age=${maxAgeSeconds}; Path=/admin; HttpOnly; SameSite=Lax${isSecure ? '; Secure' : ''}`;
}

async function readUrlEncodedBody(req, maxBytes = 4096) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) throw new Error('BODY_TOO_LARGE');
    chunks.push(buf);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}
export function openCatalog() {
  mkdirSync(dir('../../.wrangler/local-library/'), {recursive:true});
  const db = new DatabaseSync(dir('../../.wrangler/local-library/books.sqlite'));
  db.exec(readFileSync(dir('./migrations/0001_books.sql'),'utf8'));
  db.exec(readFileSync(dir('./migrations/0002_youtube.sql'),'utf8'));
  if (!db.prepare("SELECT 1 FROM pragma_table_info('books') WHERE name='epub_key'").get()) {
    db.exec(readFileSync(dir('./migrations/0007_book_epub.sql'), 'utf8'));
  }
  if (!db.prepare("SELECT 1 FROM pragma_table_info('books') WHERE name='offline_download_allowed'").get()) {
    db.exec(readFileSync(dir('./migrations/0008_offline_book_metadata.sql'), 'utf8'));
  }
  const insert = db.prepare("INSERT OR IGNORE INTO books(id,collection,number,position,object_key,status) VALUES(?,?,?,?,?,'preview')");
  for (const collection of ['myanmar','english']) {
    const folder = dir('../../content/sources/panditarama-' + collection + '/');
    if (!existsSync(folder)) continue;
    for (const filename of readdirSync(folder).filter(name => /^\d+\.pdf$/.test(name))) {
      const number = filename.slice(0,-4);
      insert.run(collection+'-'+number, collection, number, Number(number),collection+'/'+filename);
    }
  }
  return db;
}

function localFile(key, uploadDir) {
  if (/^uploads\/[a-f0-9-]{36}\.(pdf|epub)$/.test(key)) return uploadDir + '/' + key.slice(8);
  return /^(english|myanmar)\/\d+\.pdf$/.test(key)
    ? dir('../../content/sources/panditarama-' + key) : null;
}

const defaultUploadDir = dir('../../.wrangler/local-library/uploads');
export function localAdmin(db, password, uploadDir = defaultUploadDir, options = {}) {
  const digest = value => createHash('sha256').update(value).digest();
  const digestHex = value => createHash('sha256').update(value).digest('hex');
  const validPassword = typeof password === 'string' && password.trim().length > 0 ? password : null;
  const expected = validPassword ? digest(validPassword) : null;
  const sessionTtlMs = options.sessionTtlMs ?? 8 * 60 * 60 * 1000;
  const rateLimitMax = options.rateLimitMax ?? 5;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 60_000;
  const now = options.now ?? (() => Date.now());
  const sessions = new Map();
  const failedAttempts = new Map();

  const env = {
    DB: {
      prepare(sql) {
        const statement = db.prepare(sql);
        return {
          all: () => ({ results: statement.all() }),
          bind: (...args) => ({ run: () => ({ meta: statement.run(...args) }), first: () => statement.get(...args) }),
        };
      },
    },
    BOOKS: {
      head: key => {
        const path = localFile(key, uploadDir);
        if (!path || !existsSync(path)) return null;
        return { size: statSync(path).size };
      },
      async put(key, body) {
        mkdirSync(uploadDir, { recursive: true });
        const path = localFile(key, uploadDir);
        try {
          await pipeline(Readable.fromWeb(body), createWriteStream(path, { flags: 'wx' }));
        } catch (error) {
          if (error.code !== 'EEXIST') await unlink(path).catch(() => {});
          throw error;
        }
      },
      get(key, getOptions = {}) {
        const path = localFile(key, uploadDir);
        if (!path || !existsSync(path)) return null;
        const size = statSync(path).size;
        const range = getOptions?.range;
        const stream = range
          ? createReadStream(path, { start: range.offset, end: range.offset + range.length - 1 })
          : createReadStream(path);
        const body = Readable.toWeb(stream);
        if (!range) return { body, size };
        return new Response(body);
      },
      delete: key => unlink(localFile(key, uploadDir)),
    },
  };

  function sendHtml(res, status, html, extraHeaders = {}) {
    res.writeHead(status, { ...localHtmlHeaders, ...extraHeaders });
    return res.end(html);
  }

  return async (req, res, next) => {
    const path = req.url?.split('?')[0];
    if (path !== '/admin' && !path?.startsWith('/admin/')) return next();
    res.setHeader('Cache-Control', 'no-store');

    if (!isDirectLoopbackRequest(req)) {
      console.warn({ event: 'admin_login_denied', mode: 'local', reason: 'non_loopback' });
      const t = adminCopy.en;
      return sendHtml(res, 403, renderLoginScreen({
        lang: 'en',
        environment: 'Development (Local)',
        alert: { tone: 'error', message: t.loopbackOnlyError },
        note: t.loopbackOnlyError,
      }));
    }

    const isHttps = Boolean(req.socket?.encrypted);
    const host = req.headers.host;
    const requestOrigin = `${isHttps ? 'https://' : 'http://'}${host}`;
    const url = new URL(requestOrigin + req.url);
    const queryLang = url.searchParams.get('lang') === 'my' ? 'my' : 'en';
    const t = adminCopy[queryLang] ?? adminCopy.en;

    if (!expected) {
      console.warn({ event: 'admin_login_unavailable', mode: 'local', reason: 'missing_password' });
      return sendHtml(res, 503, renderLoginScreen({
        lang: queryLang,
        requestUrl: url.href,
        environment: 'Development (Local)',
        alert: { tone: 'warning', message: t.localConfigUnavailableTitle },
        note: t.localConfigUnavailableBody,
      }));
    }

    if (path === '/admin/login') {
      if (req.method === 'GET') {
        res.writeHead(303, { ...localHtmlHeaders, Location: safeUrl('/admin', queryLang === 'my' ? { lang: 'my' } : {}) });
        return res.end();
      }
      if (req.method !== 'POST') {
        return sendHtml(res, 405, 'Method not allowed.');
      }
      if (req.headers.origin !== requestOrigin) {
        console.warn({ event: 'admin_login_denied', mode: 'local', reason: 'invalid_origin' });
        return sendHtml(res, 403, 'Invalid request origin.');
      }
      let fields;
      try {
        fields = await readUrlEncodedBody(req);
      } catch {
        return sendHtml(res, 413, 'Form too large.');
      }
      const bodyLang = fields.get('lang') === 'my' ? 'my' : queryLang;
      const bt = adminCopy[bodyLang] ?? adminCopy.en;
      const keepLang = bodyLang === 'my' ? { lang: 'my' } : {};
      const loginPageUrl = new URL(safeUrl('/admin', keepLang), requestOrigin).href;
      const clientKey = req.socket?.remoteAddress ?? 'loopback';
      const ts = now();
      const attempt = failedAttempts.get(clientKey);
      if (attempt && attempt.resetAt > ts && attempt.count >= rateLimitMax) {
        const retryAfter = Math.max(1, Math.ceil((attempt.resetAt - ts) / 1000));
        console.warn({ event: 'admin_login_rate_limited', mode: 'local' });
        return sendHtml(res, 429, renderLoginScreen({
          lang: bodyLang,
          requestUrl: loginPageUrl,
          environment: 'Development (Local)',
          showLocalForm: true,
          note: bt.loginBodyLocal,
          alert: { tone: 'error', message: bt.rateLimited },
        }), { 'Retry-After': String(retryAfter) });
      }

      const submitted = fields.get('password') ?? '';
      if (submitted.length === 0) {
        return sendHtml(res, 400, renderLoginScreen({
          lang: bodyLang,
          requestUrl: loginPageUrl,
          environment: 'Development (Local)',
          showLocalForm: true,
          note: bt.loginBodyLocal,
          fieldError: bt.passwordRequired,
        }));
      }

      if (!timingSafeEqual(expected, digest(submitted))) {
        const nextCount = attempt && attempt.resetAt > ts ? attempt.count + 1 : 1;
        const nextReset = attempt && attempt.resetAt > ts ? attempt.resetAt : ts + rateLimitWindowMs;
        failedAttempts.set(clientKey, { count: nextCount, resetAt: nextReset });
        console.warn({ event: 'admin_login_failed', mode: 'local', reason: 'invalid_password' });
        return sendHtml(res, 401, renderLoginScreen({
          lang: bodyLang,
          requestUrl: loginPageUrl,
          environment: 'Development (Local)',
          showLocalForm: true,
          note: bt.loginBodyLocal,
          alert: { tone: 'error', message: bt.invalidPassword },
        }));
      }

      failedAttempts.delete(clientKey);
      const token = randomBytes(32).toString('hex');
      sessions.set(digestHex(token), { expiresAt: ts + sessionTtlMs });
      console.info({ event: 'admin_login_succeeded', mode: 'local' });
      res.writeHead(303, {
        ...localHtmlHeaders,
        Location: safeUrl('/admin', keepLang),
        'Set-Cookie': formatSessionCookie(token, Math.floor(sessionTtlMs / 1000), isHttps),
      });
      return res.end();
    }

    const token = readCookie(req, localSessionCookie);
    const tokenHash = token ? digestHex(token) : null;
    const session = tokenHash ? sessions.get(tokenHash) : null;
    const ts = now();
    const expired = Boolean(session && session.expiresAt <= ts);
    if (expired && tokenHash) {
      sessions.delete(tokenHash);
      console.warn({ event: 'admin_session_expired', mode: 'local' });
    }
    const authenticated = Boolean(session && !expired);

    if (path === '/admin/logout') {
      if (req.method !== 'POST') return sendHtml(res, 405, 'Method not allowed.');
      if (req.headers.origin !== requestOrigin) return sendHtml(res, 403, 'Invalid request origin.');
      if (!authenticated) return sendHtml(res, 401, 'Authentication required.');
      if (tokenHash) sessions.delete(tokenHash);
      console.info({ event: 'admin_logout', mode: 'local' });
      res.writeHead(303, {
        ...localHtmlHeaders,
        Location: safeUrl('/admin', { ...(queryLang === 'my' ? { lang: 'my' } : {}), signed_out: '1' }),
        'Set-Cookie': formatSessionCookie('', 0, isHttps),
      });
      return res.end();
    }

    if (!authenticated) {
      if (req.method === 'GET' && (path === '/admin' || path === '/admin/')) {
        const signedOut = url.searchParams.get('signed_out') === '1';
        return sendHtml(res, 200, renderLoginScreen({
          lang: queryLang,
          requestUrl: url.href,
          environment: 'Development (Local)',
          showLocalForm: true,
          note: t.loginBodyLocal,
          alert: signedOut ? { tone: 'success', message: t.signedOutBanner } : null,
        }));
      }
      console.warn({ event: 'admin_unauthorized_request', mode: 'local', method: req.method, path });
      if (req.method === 'GET' && !/^\/admin\/books\/[^/]+\/pdf$/.test(path)) {
        return sendHtml(res, 401, renderLoginScreen({
          lang: queryLang,
          requestUrl: new URL(safeUrl('/admin', queryLang === 'my' ? { lang: 'my' } : {}), requestOrigin).href,
          environment: 'Development (Local)',
          showLocalForm: true,
          note: t.loginBodyLocal,
          alert: { tone: 'warning', message: t.sessionRequired },
        }));
      }
      return sendHtml(res, 401, 'Authentication required.');
    }

    try {
      const request = new Request(url.href, {
        method: req.method, headers: req.headers,
        ...(req.method === 'POST' && { body: Readable.toWeb(req), duplex: 'half' }),
      });
      const response = await catalogAdmin(request, env, path, 'Local admin', {
        authMode: 'local',
        role: 'Local administrator',
        environment: 'Development (Local)',
        storageBackend: 'Local SQLite & disk uploads',
      });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      next(error);
    }
  };
}

export function localBooksApi(server) {
  const db = openCatalog();
  const password = resolveLocalAdminPassword();
  console.info(password
    ? '[local-admin] Content Studio local authentication enabled on loopback (/admin).'
    : '[local-admin] Content Studio disabled: set LOCAL_ADMIN_PASSWORD in .dev.vars.');
  server.middlewares.use(localAdmin(db, password));
  server.httpServer?.once('close', () => db.close());
  server.middlewares.use((req,res,next) => {
    const path = req.url?.split('?')[0];
    if (path !== '/api/v1/youtube' && !path?.startsWith('/api/v1/books')) return next();
    res.setHeader('Cache-Control','no-store');
    if (!['GET','HEAD'].includes(req.method)) { res.statusCode=405; return res.end(); }
    if (path === '/api/v1/youtube') {
      res.setHeader('Content-Type','application/json');
      return res.end(JSON.stringify(db.prepare("SELECT id,kind,youtube_id,title FROM youtube_sources WHERE status IN ('preview','published') ORDER BY position,id").all()));
    }
    if (path === '/api/v1/books') {
      res.setHeader('Content-Type','application/json');
      return res.end(JSON.stringify(bookList(db.prepare(shelfQuery("'published','preview'")).all())));
    }
    const match = path.match(/^\/api\/v1\/books\/([\w-]+)\/pdf$/);
    const row = match && db.prepare("SELECT object_key FROM books WHERE id=? AND status IN ('published','preview')").get(match[1]);
    const file = row && localFile(row.object_key, defaultUploadDir);
    if (!file || !existsSync(file)) { res.statusCode=404; return res.end(); }
    res.setHeader('Content-Type','application/pdf');
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(file);
    res.once('close', () => stream.destroy());
    stream.on('error', () => res.destroy()).pipe(res);
  });
}
