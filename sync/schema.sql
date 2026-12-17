CREATE TABLE IF NOT EXISTS plans (
  key TEXT PRIMARY KEY,
  rev INTEGER NOT NULL,
  updated TEXT NOT NULL,
  data TEXT NOT NULL,
  touched TEXT NOT NULL
);

-- feedback and ideas from people trying the planner; only the owner can read them
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  created TEXT NOT NULL,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  contact TEXT,
  context TEXT,
  done INTEGER NOT NULL DEFAULT 0,
  ip TEXT
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback (created);
CREATE INDEX IF NOT EXISTS feedback_ip ON feedback (ip, created);
