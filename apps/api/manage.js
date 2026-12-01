import { openCatalog } from './local.js';

const [id, position, status, title] = process.argv.slice(2);
if (!id || !Number.isSafeInteger(Number(position)) || !['preview','published','draft'].includes(status)) {
  throw Error('Usage: node apps/api/manage.js BOOK_ID POSITION preview|published|draft [TITLE]');
}
const db = openCatalog();
try {
  const result = db.prepare('UPDATE books SET position=?, status=?, title=COALESCE(?,title) WHERE id=?')
    .run(Number(position),status,title ?? null,id);
  if (!result.changes) throw Error('Unknown book ID: ' + id);
} finally { db.close(); }
