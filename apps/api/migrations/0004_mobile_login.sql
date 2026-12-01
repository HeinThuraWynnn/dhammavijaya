CREATE TABLE mobile_login_codes (
  code_hash TEXT PRIMARY KEY,
  challenge TEXT NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX mobile_login_codes_expiry ON mobile_login_codes(expires_at);
