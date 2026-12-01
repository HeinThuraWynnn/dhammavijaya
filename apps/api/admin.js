import { sessionAdminEmail } from './accounts.js';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const headers = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
};
const collections = ['myanmar', 'english'];
const statuses = ['draft', 'preview', 'published'];
const formats = { video: /^[\w-]{11}$/, playlist: /^[\w-]{10,100}$/, channel: /^UC[\w-]{22}$/ };
const reply = (message, status) => new Response(escape(message), { status, headers });

async function adminEmail(request, env) {
  const issuer = env.ADMIN_ACCESS_ISSUER;
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer ?? '') || !env.ADMIN_ACCESS_AUD) return null;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  try {
    const keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience: env.ADMIN_ACCESS_AUD, algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub', 'email'],
    });
    if (typeof payload.email !== 'string') return null;
    const email = payload.email.toLowerCase();
    const admins = (env.ADMIN_EMAILS ?? '').toLowerCase().split(',').map(value => value.trim());
    return admins.includes(email) ? email : null;
  } catch {
    return null;
  }
}

function input(label, name, value = '', type = 'text', required = true) {
  return `<label>${label}<input name="${name}" type="${type}" value="${escape(value)}" ${required ? 'required' : ''}></label>`;
}

function select(label, name, choices, value) {
  return `<label>${label}<select name="${name}">${choices.map(choice =>
    `<option${choice === value ? ' selected' : ''}>${escape(choice)}</option>`).join('')}</select></label>`;
}

function form(kind, row = {}) {
  const id = row.id ? `<input type="hidden" name="id" value="${escape(row.id)}">` : (kind === 'books' ? '' : input('Record ID', 'id'));
  const fields = kind === 'books'
    ? select('Collection', 'collection', collections, row.collection) + input('Number', 'number', row.number) +
       `<label>${row.id ? 'Add or replace PDF / EPUB' : 'PDF file'}<input type="file" name="file" accept="${row.id ? '.pdf,.epub' : '.pdf'}" ${row.id ? '' : 'required'}></label>
      ${row.id ? '<small>Files: PDF' + (row.epub_key ? ', EPUB' : '') + '</small>' : ''}<output role="status"></output>`
    : select('Source type', 'kind', Object.keys(formats), row.kind) + input('YouTube ID', 'youtube_id', row.youtube_id);
  return `<form method="post" action="/admin/${kind}" ${kind === 'books' ? 'data-book' : ''}><input type="hidden" name="operation" value="${row.id ? 'edit' : 'add'}">${id}${fields}
    ${input('Title', 'title', row.title, 'text', kind !== 'books')}${input('Position', 'position', row.position ?? 0, 'number')}
    ${select('Status', 'status', statuses, row.status)}<button>Save</button></form>`;
}

function section(label, kind, rows) {
  return `<section><h2>${label}</h2><details><summary>Add entry</summary>${form(kind)}</details>
    ${rows.map(row => `<details><summary>${escape(row.title || row.id)} <small>${escape(row.status)}</small></summary>${form(kind, row)}</details>`).join('')}</section>`;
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
  if (upload) return new Response(null, { status: 204, headers });
  return new Response(null, { status: 303, headers: { ...headers, Location: '/admin?saved=1' } });
}

export async function admin(request, env, path) {
  let email = await adminEmail(request, env);
  if (!env.ADMIN_ACCESS_ISSUER && !env.ADMIN_ACCESS_AUD && env.ADMIN_GOOGLE_EMAIL &&
      new URL(request.url).origin === env.FACEBOOK_AUTH_ORIGIN) {
    email = await sessionAdminEmail(request, env);
    if (!email && request.method === 'GET' && ['/admin', '/admin/'].includes(path)) {
      const query = new URL(request.url).searchParams;
      const denied = query.has('denied');
      const step = query.get('step');
      const known = ['invalid_client', 'invalid_grant', 'invalid_request', 'redirect_uri_mismatch', 'exchange', 'profile', 'account', 'session'];
      const failure = query.get('login') === 'failed' ? '<p>Google sign-in failed (' +
        (known.includes(step) ? step : 'callback') + '). Start a new sign-in below.</p>' : '';
      return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Catalog admin</title><h1>Catalog admin</h1>
        ${failure}${denied ? '<p>This Google account does not have catalog access.</p>' : ''}
        <a href="/api/v1/auth/google?admin=1">Sign in with Google</a>`, { status: denied ? 403 : 200, headers });
    }
  }
  if (!email) return reply('Admin access required.', 403);

  return catalogAdmin(request, env, path, email);
}

export async function catalogAdmin(request, env, path, email) {
  if (request.method === 'POST' && ['/admin/books', '/admin/youtube'].includes(path)) {
    return save(request, env, path, email);
  }
  if (!['/admin', '/admin/'].includes(path)) return reply('Not found.', 404);
  if (request.method !== 'GET') return reply('Method not allowed.', 405);
  const [books, talks] = await Promise.all([
    env.DB.prepare('SELECT * FROM books ORDER BY collection, position, id').all(),
    env.DB.prepare('SELECT * FROM youtube_sources ORDER BY position, id').all(),
  ]);
  const saved = new URL(request.url).searchParams.get('saved') === '1';
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><title>Dhamma Vijaya Admin</title>
    <script src="/admin-books.js" defer></script><style>
    body{font:1rem system-ui;color:#24221e;background:#faf8f3;max-width:68rem;margin:2rem auto;padding:0 1rem}
    header{border-bottom:1px solid #d8cfc0} section{margin:2rem 0} details{background:white;padding:.8rem;margin:.5rem 0;border:1px solid #d8cfc0;border-radius:.5rem}
    summary{cursor:pointer} small{margin-left:1rem;color:#584e42} form{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:.7rem;margin-top:1rem}
    label{display:grid;gap:.3rem} input,select,button{font:inherit;padding:.45rem;min-width:0} button{align-self:end;background:#40352a;color:white;border:0;border-radius:.3rem;cursor:pointer}
    </style><header><h1>Dhamma Vijaya Admin</h1><p>${escape(email)} · Administrator</p></header>
    <main>${saved ? '<p role="status">Catalog entry saved.</p>' : ''}
      ${section('Books', 'books', books.results)}${section('YouTube', 'youtube', talks.results)}</main></html>`, { headers });
}
