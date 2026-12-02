export const shelfQuery = statuses =>
  `SELECT id, collection, number, title, offline_download_allowed, starter_library, file_size_bytes, content_version, sha256, distribution_clearance FROM books WHERE status IN (${statuses}) ORDER BY position, id`;

export function bookList(rows) {
  return rows.map(row => ({ ...row, url: '/api/v1/books/' + encodeURIComponent(row.id) + '/pdf' }));
}
