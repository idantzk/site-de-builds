CREATE TABLE IF NOT EXISTS site_catalog (id TEXT PRIMARY KEY NOT NULL,value TEXT NOT NULL,version INTEGER DEFAULT 1 NOT NULL);
CREATE TABLE IF NOT EXISTS admin_accounts (email TEXT PRIMARY KEY NOT NULL,password_hash TEXT NOT NULL,salt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY NOT NULL,email TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS auth_attempts (key TEXT PRIMARY KEY NOT NULL,count INTEGER DEFAULT 0 NOT NULL,reset_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS build_submissions (id TEXT PRIMARY KEY NOT NULL,author TEXT NOT NULL,value TEXT NOT NULL,status TEXT DEFAULT 'pending' NOT NULL,created_at INTEGER NOT NULL,reviewed_at INTEGER,reviewed_by TEXT,build_id TEXT);
CREATE INDEX IF NOT EXISTS build_submissions_status_created ON build_submissions(status,created_at);
