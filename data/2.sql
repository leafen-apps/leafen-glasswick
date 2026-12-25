ALTER TABLE climbs ADD COLUMN hero TEXT NOT NULL DEFAULT 'wick';
ALTER TABLE climbs ADD COLUMN mark TEXT NOT NULL DEFAULT '';
ALTER TABLE climbs ADD COLUMN marked INTEGER NOT NULL DEFAULT 0;
ALTER TABLE days ADD COLUMN hero TEXT NOT NULL DEFAULT 'wick';
ALTER TABLE days ADD COLUMN climb TEXT NOT NULL DEFAULT 'full';
ALTER TABLE results ADD COLUMN climb TEXT NOT NULL DEFAULT 'full';
ALTER TABLE results ADD COLUMN hero TEXT NOT NULL DEFAULT 'wick';
UPDATE results SET climb = 'day' WHERE ticket LIKE 'day-%';
CREATE TABLE bests (
  person TEXT NOT NULL,
  climb TEXT NOT NULL,
  hero TEXT NOT NULL,
  best INTEGER NOT NULL,
  runs INTEGER NOT NULL,
  wins INTEGER NOT NULL,
  night INTEGER NOT NULL,
  PRIMARY KEY (person, climb, hero)
);
INSERT INTO bests (person, climb, hero, best, runs, wins, night)
  SELECT person, 'full', 'wick', best, runs, wins, 0 FROM players WHERE runs > 0;
CREATE TABLE weekly (
  week TEXT NOT NULL,
  climb TEXT NOT NULL,
  person TEXT NOT NULL,
  score INTEGER NOT NULL,
  floors INTEGER NOT NULL,
  PRIMARY KEY (week, climb, person)
);
CREATE INDEX weekly_score ON weekly (week, climb, score);
INSERT INTO weekly (week, climb, person, score, floors)
  SELECT week, 'full', person, score, floors FROM weeks;
DROP TABLE weeks;
ALTER TABLE players DROP COLUMN best;
ALTER TABLE players DROP COLUMN runs;
ALTER TABLE players DROP COLUMN wins;
ALTER TABLE players ADD COLUMN ended TEXT NOT NULL DEFAULT '';
