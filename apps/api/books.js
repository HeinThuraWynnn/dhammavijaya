export const shelfQuery = statuses =>
  `SELECT id, collection, number, title FROM books WHERE status IN (${statuses}) ORDER BY position, id`;

export function bookList(rows) {
  return rows.map(row => ({ ...row, url: '/api/v1/books/' + encodeURIComponent(row.id) + '/pdf' }));
}
