-- Existing object_key values are the PDF edition of each book.
ALTER TABLE books ADD COLUMN epub_key TEXT;
