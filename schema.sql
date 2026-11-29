-- Table that stores customer feedback.
-- The CHECK rules are a second line of defense; the API validates input first.
CREATE TABLE IF NOT EXISTS feedback (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL CHECK (length(name) BETWEEN 1 AND 50),
  email      TEXT,   -- optional
  rating     INTEGER NOT NULL CHECK (typeof(rating) = 'integer' AND rating BETWEEN 1 AND 5),
  comment    TEXT    NOT NULL CHECK (length(comment) BETWEEN 1 AND 500),
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))  -- UTC time
);
