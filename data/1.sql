CREATE TABLE players (
  person TEXT PRIMARY KEY,
  best INTEGER NOT NULL DEFAULT 0,
  runs INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  nameless INTEGER NOT NULL DEFAULT 0,
  learned INTEGER NOT NULL DEFAULT 0,
  met TEXT NOT NULL DEFAULT '',
  screen TEXT NOT NULL DEFAULT ''
);
CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket TEXT NOT NULL UNIQUE,
  person TEXT NOT NULL,
  seed INTEGER NOT NULL
);
CREATE INDEX tickets_person ON tickets (person, id);
CREATE TABLE results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket TEXT NOT NULL,
  person TEXT NOT NULL,
  score INTEGER NOT NULL,
  floor INTEGER NOT NULL,
  won INTEGER NOT NULL,
  UNIQUE (person, ticket)
);
CREATE INDEX results_person ON results (person, id);
CREATE TABLE weeks (
  week TEXT NOT NULL,
  person TEXT NOT NULL,
  score INTEGER NOT NULL,
  floors INTEGER NOT NULL,
  PRIMARY KEY (week, person)
);
CREATE INDEX weeks_score ON weeks (week, score);
CREATE TABLE days (
  day TEXT PRIMARY KEY,
  seed INTEGER NOT NULL,
  twist TEXT NOT NULL
);
CREATE TABLE dailies (
  day TEXT NOT NULL,
  person TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  floors INTEGER NOT NULL DEFAULT 0,
  done INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, person)
);
CREATE INDEX dailies_score ON dailies (day, score);
CREATE TABLE climbs (
  person TEXT NOT NULL,
  slot TEXT NOT NULL,
  ticket TEXT NOT NULL,
  seed INTEGER NOT NULL,
  climb TEXT NOT NULL,
  night INTEGER NOT NULL,
  twist TEXT NOT NULL,
  free INTEGER NOT NULL,
  day TEXT NOT NULL,
  rules INTEGER NOT NULL,
  moves TEXT NOT NULL,
  score INTEGER NOT NULL,
  floors INTEGER NOT NULL,
  PRIMARY KEY (person, slot)
);
