CREATE TABLE IF NOT EXISTS download_counts (
  variant TEXT PRIMARY KEY CHECK (variant IN ('standard', 'older_phones')),
  downloads INTEGER NOT NULL DEFAULT 0 CHECK (downloads >= 0)
);

INSERT OR IGNORE INTO download_counts (variant, downloads)
VALUES ('standard', 0), ('older_phones', 0);
