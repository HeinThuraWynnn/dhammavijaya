CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  facebook_id TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL
);
CREATE TABLE account_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX account_sessions_expiry ON account_sessions(expires_at);
