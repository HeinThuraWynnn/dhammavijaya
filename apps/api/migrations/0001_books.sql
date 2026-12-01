CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  collection TEXT NOT NULL CHECK(collection IN ('myanmar','english')),
  number TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','preview','published')),
  UNIQUE(collection, number)
);
CREATE INDEX IF NOT EXISTS books_shelf ON books(status, position, id);
