import { catalogAdmin } from './admin.js';
import { createHash, timingSafeEqual } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { unlink } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bookList, shelfQuery } from './books.js';

const dir = relative => fileURLToPath(new URL(relative, import.meta.url));
export function openCatalog() {
  mkdirSync(dir('../../.wrangler/local-library/'), {recursive:true});
  const db = new DatabaseSync(dir('../../.wrangler/local-library/books.sqlite'));
  db.exec(readFileSync(dir('./migrations/0001_books.sql'),'utf8'));
  db.exec(readFileSync(dir('./migrations/0002_youtube.sql'),'utf8'));
  if (!db.prepare("SELECT 1 FROM pragma_table_info('books') WHERE name='epub_key'").get()) {
    db.exec(readFileSync(dir('./migrations/0007_book_epub.sql'), 'utf8'));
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
export function localAdmin(db, password, uploadDir = defaultUploadDir) {
  const digest = value => createHash('sha256').update(value).digest();
  const expected = digest('Basic ' + Buffer.from('admin:' + (password ?? '')).toString('base64'));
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
      head: key => Boolean(localFile(key, uploadDir) && existsSync(localFile(key, uploadDir))),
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
      get(key, { range }) {
        const stream = createReadStream(localFile(key, uploadDir), { start: range.offset, end: range.offset + range.length - 1 });
        return new Response(Readable.toWeb(stream));
      },
      delete: key => unlink(localFile(key, uploadDir)),
    },
  };
  return async (req, res, next) => {
    const path = req.url?.split('?')[0];
    if (path !== '/admin' && !path?.startsWith('/admin/')) return next();
    res.setHeader('Cache-Control', 'no-store');
    const host = req.headers.host ?? '';
    if (!password || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) ||
        !['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
      res.statusCode = 403;
      return res.end('Local admin requires a loopback connection and LOCAL_ADMIN_PASSWORD.');
    }
    if (!timingSafeEqual(expected, digest(req.headers.authorization ?? ''))) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Local catalog", charset="UTF-8"' });
      return res.end('Sign in to the local catalog.');
    }
    try {
      const request = new Request((req.socket.encrypted ? 'https://' : 'http://') + host + req.url, {
        method: req.method, headers: req.headers,
        ...(req.method === 'POST' && { body: Readable.toWeb(req), duplex: 'half' }),
      });
      const response = await catalogAdmin(request, env, path, 'Local admin');
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch (error) {
      next(error);
    }
  };
}

export function localBooksApi(server) {
  const db = openCatalog();
  server.middlewares.use(localAdmin(db, process.env.LOCAL_ADMIN_PASSWORD));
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
