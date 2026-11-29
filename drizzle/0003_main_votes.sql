CREATE TABLE main_votes (
  voter_hash TEXT NOT NULL,
  nomination TEXT NOT NULL,
  nominee TEXT NOT NULL,
  PRIMARY KEY (voter_hash, nomination)
);

CREATE INDEX main_votes_totals ON main_votes (nomination, nominee);
