import { clearAdminSession, sessionAdminEmail } from './accounts.js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import teachingsCatalog from '../../content/teachings/catalog.json' with { type: 'json' };
import { adminCopy, escapeHtml, renderAdminShell, renderLoginScreen, safeUrl } from './admin-ui.js';
import { renderBookEditor, renderBookList, renderOverview, renderTalkEditor, renderTalkList } from './admin-views.js';

const headers = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src 'self'; frame-src 'self' https://www.youtube-nocookie.com; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
};
const pdfHeaders = {
  'Content-Type': 'application/pdf',
  'Content-Disposition': 'inline',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const jwksCache = new Map();
const collections = ['myanmar', 'english'];
const statuses = ['draft', 'preview', 'published'];
const formats = { video: /^[\w-]{11}$/, playlist: /^[\w-]{10,100}$/, channel: /^UC[\w-]{22}$/ };
const reply = (message, status) => new Response(escapeHtml(message), { status, headers });

function inferEnvironment(url) {
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)) return 'Local Worker';
  if (url.hostname.endsWith('.workers.dev')) return 'Cloudflare Workers';
  return 'Production';
}

function getTeachingsSummary() {
  if (!Array.isArray(teachingsCatalog)) return { count: null, published: 0 };
  const published = teachingsCatalog.filter(
    item => item?.status === 'published' && item?.review === 'approved' && item?.permission === 'approved',
  ).length;
  return { count: teachingsCatalog.length, published };
}

async function adminEmail(request, env) {
  const issuer = env.ADMIN_ACCESS_ISSUER?.trim().replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer ?? '') || !env.ADMIN_ACCESS_AUD) return null;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  try {
    let keys = jwksCache.get(issuer);
    if (!keys) {
      keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));
      jwksCache.set(issuer, keys);
    }
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience: env.ADMIN_ACCESS_AUD, algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub', 'email'],
    });
    if (typeof payload.sub !== 'string' || !payload.sub || typeof payload.email !== 'string') return null;
    const email = payload.email.trim().toLowerCase();
    if (!email.includes('@')) return null;
    const admins = (env.ADMIN_EMAILS ?? '').toLowerCase().split(',').map(value => value.trim()).filter(Boolean);
    if (!admins.includes(email)) {
      console.warn({ event: 'admin_access_denied', mode: 'access', reason: 'email_not_allowlisted' });
      return null;
    }
    return email;
  } catch {
    console.warn({ event: 'admin_access_denied', mode: 'access', reason: 'invalid_jwt' });
    return null;
  }
}

async function save(request, env, path, email) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply('Invalid request origin.', 403);
  const type = request.headers.get('Content-Type')?.split(';')[0];
  const upload = path === '/admin/books' && ['application/pdf', 'application/epub+zip'].includes(type);
  if (!upload && type !== 'application/x-www-form-urlencoded') {
    return reply('Unsupported form encoding.', 415);
  }
  if (!request.body) return reply('Form required.', 400);
  let fields;
  if (upload) {
    const length = Number(request.headers.get('Content-Length'));
    if (!Number.isSafeInteger(length) || length < 5) return reply('A non-empty book file is required.', 400);
    if (length > 150 * 1024 * 1024) return reply('Maximum file size is 150 MiB.', 413);
    fields = new URL(request.url).searchParams;
  } else {
    const reader = request.body.pipeThrough(new TextDecoderStream()).getReader();
    let body = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      body += value;
      if (body.length > 8192) {
        await reader.cancel();
        return reply('Form too large.', 413);
      }
    }
    fields = new URLSearchParams(body);
    if (path === '/admin/books' && fields.get('file')) return reply('Enable JavaScript to upload a book file.', 400);
  }
  const read = name => fields.get(name)?.trim() ?? '';
  const id = read('id') || (path === '/admin/books' && read('operation') === 'add' ? crypto.randomUUID() : '');
  const title = read('title');
  const status = read('status');
  const rawPosition = read('position');
  const position = Number(rawPosition);
  if (!/^[\w-]{1,100}$/.test(id) || title.length > 300 || !statuses.includes(status) ||
      !/^-?\d+$/.test(rawPosition) || !Number.isSafeInteger(position)) return reply('Invalid record fields.', 400);

  const operation = read('operation');
  if (!['add', 'edit'].includes(operation)) return reply('Reload the admin page and try again.', 400);
  let statement;
  let uploadedKey;
  let replacedKey;
  if (path === '/admin/books') {
    const collection = read('collection');
    const number = read('number');
    if (!collections.includes(collection) || !/^\d{1,10}$/.test(number)) return reply('Invalid collection or number.', 400);
    const previous = operation === 'edit' && await env.DB.prepare('SELECT object_key, epub_key FROM books WHERE id=?').bind(id).first();
    if (operation === 'edit' && !previous) return reply('Record no longer exists.', 404);
    const epub = type === 'application/epub+zip';
    let pdfKey = read('object_key') || previous?.object_key;
    let epubKey = previous?.epub_key ?? null;
    if (read('object_key') && (!/^[\w./-]{1,300}\.pdf$/i.test(pdfKey) ||
        pdfKey.split('/').some(part => !part || part === '.' || part === '..') ||
        (pdfKey.startsWith('uploads/') && pdfKey !== previous?.object_key))) return reply('Invalid PDF object key.', 400);
    if ((!upload || epub) && !pdfKey) return reply('Choose a PDF for the new book.', 400);
    if (status === 'published' && (!upload || epub) && !(await env.BOOKS.head(pdfKey))) return reply('Upload a PDF before publishing.', 409);
    if (upload) {
      uploadedKey = 'uploads/' + crypto.randomUUID() + (epub ? '.epub' : '.pdf');
      await env.BOOKS.put(uploadedKey, request.body, { httpMetadata: { contentType: type } });
      const prefix = await env.BOOKS.get(uploadedKey, { range: { offset: 0, length: 64 } });
      const signature = await prefix.text();
      if (epub ? !(signature.startsWith('PK\x03\x04') && signature.includes('mimetypeapplication/epub+zip')) : !signature.startsWith('%PDF-')) {
        await env.BOOKS.delete(uploadedKey);
        return reply('File contents do not match the selected format.', 400);
      }
      replacedKey = epub ? epubKey : previous?.object_key;
      if (epub) epubKey = uploadedKey;
      else pdfKey = uploadedKey;
    }
    const values = [collection, number, title, position, pdfKey, epubKey, status, id];
    statement = operation === 'add'
      ? env.DB.prepare('INSERT INTO books (collection, number, title, position, object_key, epub_key, status, id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(...values)
      : env.DB.prepare('UPDATE books SET collection=?, number=?, title=?, position=?, object_key=?, epub_key=?, status=? WHERE id=? AND object_key=? AND epub_key IS ?').bind(...values, previous.object_key, previous.epub_key);
  } else {
    const kind = read('kind');
    const source = read('youtube_id');
    if (!Object.hasOwn(formats, kind) || !formats[kind].test(source) || !title) return reply('Invalid YouTube source.', 400);
    statement = operation === 'add'
      ? env.DB.prepare('INSERT INTO youtube_sources (kind, youtube_id, title, position, status, id) VALUES (?, ?, ?, ?, ?, ?)')
      : env.DB.prepare('UPDATE youtube_sources SET kind=?, youtube_id=?, title=?, position=?, status=? WHERE id=?');
    statement = statement.bind(kind, source, title, position, status, id);
  }
  try {
    const result = await statement.run();
    if (!result.meta.changes) {
      if (uploadedKey) await env.BOOKS.delete(uploadedKey);
      return path === '/admin/books'
        ? reply('Record changed. Reload and try again.', 409)
        : reply('Record no longer exists.', 404);
    }
  } catch (error) {
    if (String(error).includes('UNIQUE constraint failed')) {
      if (uploadedKey) await env.BOOKS.delete(uploadedKey);
      return reply('An entry already uses this ID, source or book number.', 409);
    }
    throw error;
  }
  if (/^uploads\/[a-f0-9-]{36}\.(pdf|epub)$/.test(replacedKey)) {
    try {
      await env.BOOKS.delete(replacedKey);
    } catch (error) {
      console.error('Unable to remove replaced book file', replacedKey, error);
    }
  }
  console.info({ event: 'admin_catalog_saved', admin: email, catalog: path, id, status });
  const savedLocation = safeUrl(
    `${path === '/admin/books' ? '/admin/books' : '/admin/talks'}/${encodeURIComponent(id)}`,
    { saved: '1', lang: read('return_lang') === 'my' ? 'my' : undefined },
  );
  if (upload) return new Response(null, { status: 204, headers: { ...headers, 'X-Saved-Location': savedLocation } });
  return new Response(null, { status: 303, headers: { ...headers, Location: savedLocation } });
}

export async function admin(request, env, path) {
  if (env.LOCAL_ADMIN_PASSWORD) {
    console.warn({ event: 'admin_local_password_ignored_in_worker' });
  }
  let email = await adminEmail(request, env);
  let authMode = email ? 'access' : null;
  const url = new URL(request.url);
  const lang = url.searchParams.get('lang') === 'my' ? 'my' : 'en';
  const configuredAdminEmail = env.ADMIN_GOOGLE_EMAIL?.trim().toLowerCase();

  if (!env.ADMIN_ACCESS_ISSUER && !env.ADMIN_ACCESS_AUD && configuredAdminEmail &&
      url.origin === env.FACEBOOK_AUTH_ORIGIN) {
    email = await sessionAdminEmail(request, env);
    if (email) authMode = 'google';
    if (!email && request.method === 'GET' && (path === '/admin' || path === '/admin/')) {
      const query = url.searchParams;
      const denied = query.has('denied');
      const step = query.get('step');
      const known = ['invalid_client', 'invalid_grant', 'invalid_request', 'redirect_uri_mismatch', 'exchange', 'profile', 'account', 'session'];
      let alert = null;
      if (denied) {
        alert = { tone: 'error', message: 'This Google account does not have catalog access.' };
      } else if (query.get('login') === 'failed') {
        alert = { tone: 'error', message: `Google sign-in failed (${known.includes(step) ? step : 'callback'}). Start a new sign-in below.` };
      } else if (query.get('login') === 'cancelled') {
        alert = { tone: 'warning', message: 'Google sign-in was cancelled.' };
      } else if (query.get('signed_out') === '1') {
        alert = { tone: 'success', message: (adminCopy[lang] ?? adminCopy.en).signedOutBanner };
      }
      const html = renderLoginScreen({
        lang,
        requestUrl: request.url,
        alert,
        showGoogle: true,
        environment: inferEnvironment(url),
      });
      return new Response(html, { status: denied ? 403 : 200, headers });
    }
  }
  if (!email) {
    console.warn({ event: 'admin_access_denied', path, method: request.method });
    return reply('Admin access required.', 403);
  }

  return catalogAdmin(request, env, path, email, {
    authMode,
    role: authMode === 'access' ? 'Access administrator' : 'Owner account',
    environment: inferEnvironment(url),
    storageBackend: 'Cloudflare D1 + R2',
  });
}

export async function catalogAdmin(request, env, path, email, meta = {}) {
  const url = new URL(request.url);
  const lang = url.searchParams.get('lang') === 'my' ? 'my' : 'en';
  const t = adminCopy[lang] ?? adminCopy.en;
  const keepLang = lang === 'my' ? { lang: 'my' } : {};
  const authMode = meta.authMode ?? 'local';
  const environment = meta.environment ?? inferEnvironment(url);
  const role = meta.role ?? 'Administrator';
  const storageBackend = meta.storageBackend ?? 'Local catalog';

  if (request.method === 'POST' && path === '/admin/logout') {
    if (request.headers.get('Origin') !== url.origin) return reply('Invalid request origin.', 403);
    if (authMode === 'google') {
      const clearCookie = await clearAdminSession(request, env);
      const outHeaders = new Headers({ ...headers, Location: safeUrl('/admin', { ...keepLang, signed_out: '1' }) });
      outHeaders.append('Set-Cookie', clearCookie);
      return new Response(null, { status: 303, headers: outHeaders });
    }
    if (authMode === 'access') {
      return new Response(null, { status: 303, headers: { ...headers, Location: '/cdn-cgi/access/logout' } });
    }
    return new Response(null, { status: 303, headers: { ...headers, Location: safeUrl('/admin', { ...keepLang, signed_out: '1' }) } });
  }

  if (request.method === 'POST' && ['/admin/books', '/admin/youtube'].includes(path)) {
    return save(request, env, path, email);
  }

  const pdfMatch = path.match(/^\/admin\/books\/([\w-]+)\/pdf$/);
  if (pdfMatch) {
    if (!['GET', 'HEAD'].includes(request.method)) return reply('Method not allowed.', 405);
    const book = await env.DB.prepare('SELECT object_key FROM books WHERE id=?').bind(pdfMatch[1]).first();
    if (!book) return reply('Book not found.', 404);
    const object = request.method === 'HEAD'
      ? await env.BOOKS.head(book.object_key)
      : await env.BOOKS.get(book.object_key);
    if (!object) return reply('PDF not found in storage.', 404);
    const out = new Headers(pdfHeaders);
    if (object.size !== undefined) out.set('Content-Length', String(object.size));
    return new Response(request.method === 'HEAD' ? null : (object.body ?? null), { status: 200, headers: out });
  }

  if (!['GET'].includes(request.method)) return reply('Method not allowed.', 405);

  const savedBanner = url.searchParams.get('saved') === '1' ? { tone: 'success', message: t.savedBanner } : null;
  const shellOpts = { lang, requestUrl: request.url, email, role, environment, canLogout: true, banner: savedBanner };

  if (path === '/admin' || path === '/admin/') {
    const [books, talks] = await Promise.all([
      env.DB.prepare('SELECT * FROM books ORDER BY collection, position, id').all(),
      env.DB.prepare('SELECT * FROM youtube_sources ORDER BY position, id').all(),
    ]);
    const teachings = getTeachingsSummary();
    const content = renderOverview({
      lang,
      books: books.results,
      talks: talks.results,
      teachingsCount: teachings.count,
      publishedTeachings: teachings.published,
      query: url.searchParams,
      environment,
      role,
      storageBackend,
    });
    return new Response(renderAdminShell({
      ...shellOpts,
      pageTitle: t.overviewTitle,
      activeNav: 'overview',
      breadcrumbs: [{ label: t.breadcrumbWorkspace, href: safeUrl('/admin', keepLang) }, { label: t.navOverview }],
      content,
    }), { headers });
  }

  if (path === '/admin/books' || path === '/admin/books/') {
    const books = await env.DB.prepare('SELECT * FROM books ORDER BY collection, position, id').all();
    return new Response(renderAdminShell({
      ...shellOpts,
      pageTitle: t.booksTitle,
      activeNav: 'books',
      breadcrumbs: [{ label: t.breadcrumbContent, href: safeUrl('/admin', keepLang) }, { label: t.navBooks }],
      content: renderBookList({ lang, books: books.results, query: url.searchParams }),
    }), { headers });
  }

  if (path === '/admin/books/new') {
    return new Response(renderAdminShell({
      ...shellOpts,
      pageTitle: t.newBookTitle,
      activeNav: 'books',
      breadcrumbs: [
        { label: t.breadcrumbContent, href: safeUrl('/admin', keepLang) },
        { label: t.navBooks, href: safeUrl('/admin/books', keepLang) },
        { label: t.newBookTitle },
      ],
      content: renderBookEditor({ lang }),
    }), { headers });
  }

  const bookEditMatch = path.match(/^\/admin\/books\/([\w-]+)$/);
  if (bookEditMatch) {
    const book = await env.DB.prepare('SELECT * FROM books WHERE id=?').bind(bookEditMatch[1]).first();
    if (!book) return reply('Book record not found.', 404);
    const pdfExists = Boolean(await env.BOOKS.head(book.object_key));
    const crumbLabel = book.title?.trim() || `#${book.number}`;
    return new Response(renderAdminShell({
      ...shellOpts,
      pageTitle: crumbLabel,
      activeNav: 'books',
      breadcrumbs: [
        { label: t.breadcrumbContent, href: safeUrl('/admin', keepLang) },
        { label: t.navBooks, href: safeUrl('/admin/books', keepLang) },
        { label: crumbLabel },
      ],
      content: renderBookEditor({ lang, book, pdfExists }),
    }), { headers });
  }

  if (path === '/admin/talks' || path === '/admin/talks/') {
    const talks = await env.DB.prepare('SELECT * FROM youtube_sources ORDER BY position, id').all();
    return new Response(renderAdminShell({
      ...shellOpts,
      pageTitle: t.talksTitle,
      activeNav: 'talks',
      breadcrumbs: [{ label: t.breadcrumbContent, href: safeUrl('/admin', keepLang) }, { label: t.navTalks }],
      content: renderTalkList({ lang, talks: talks.results, query: url.searchParams }),
    }), { headers });
  }

  if (path === '/admin/talks/new') {
    return new Response(renderAdminShell({
      ...shellOpts,
      pageTitle: t.newTalkTitle,
      activeNav: 'talks',
      breadcrumbs: [
        { label: t.breadcrumbContent, href: safeUrl('/admin', keepLang) },
        { label: t.navTalks, href: safeUrl('/admin/talks', keepLang) },
        { label: t.newTalkTitle },
      ],
      content: renderTalkEditor({ lang }),
    }), { headers });
  }

  const talkEditMatch = path.match(/^\/admin\/talks\/([\w-]+)$/);
  if (talkEditMatch) {
    const talk = await env.DB.prepare('SELECT * FROM youtube_sources WHERE id=?').bind(talkEditMatch[1]).first();
    if (!talk) return reply('Talk source not found.', 404);
    return new Response(renderAdminShell({
      ...shellOpts,
      pageTitle: talk.title,
      activeNav: 'talks',
      breadcrumbs: [
        { label: t.breadcrumbContent, href: safeUrl('/admin', keepLang) },
        { label: t.navTalks, href: safeUrl('/admin/talks', keepLang) },
        { label: talk.title },
      ],
      content: renderTalkEditor({ lang, talk }),
    }), { headers });
  }

  return reply('Not found.', 404);
}
