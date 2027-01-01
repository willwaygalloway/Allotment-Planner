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

-- how many phones and computers open the planner each day: totals only, nothing about anyone
CREATE TABLE IF NOT EXISTS visits (
  site TEXT NOT NULL,
  day TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  fresh INTEGER NOT NULL DEFAULT 0,
  week INTEGER NOT NULL DEFAULT 0,
  month INTEGER NOT NULL DEFAULT 0,
  phone INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (site, day)
);
