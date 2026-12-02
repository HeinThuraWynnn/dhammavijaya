ALTER TABLE books ADD COLUMN offline_download_allowed INTEGER NOT NULL DEFAULT 0 CHECK(offline_download_allowed IN (0,1));
ALTER TABLE books ADD COLUMN starter_library INTEGER NOT NULL DEFAULT 0 CHECK(starter_library IN (0,1));
ALTER TABLE books ADD COLUMN file_size_bytes INTEGER;
ALTER TABLE books ADD COLUMN content_version TEXT;
ALTER TABLE books ADD COLUMN sha256 TEXT;
ALTER TABLE books ADD COLUMN distribution_clearance TEXT;
