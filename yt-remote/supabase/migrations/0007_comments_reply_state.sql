-- Idempotentno slanje odgovora: 'posting' bez 'posted' = prekinuto, ručna provjera na YouTubeu.
alter table comments
  add column reply_state text check (reply_state in ('posting','posted')),
  add column posted_at timestamptz,
  add column yt_reply_id text;
create index comments_status_idx on comments(status, created_at);
