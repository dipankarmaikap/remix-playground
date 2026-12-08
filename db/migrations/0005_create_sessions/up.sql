-- One row per authenticated browser session. Anonymous visitors keep their
-- CSRF/invitation state in the signed session cookie and never create a row.
create table sessions (
  id text primary key not null,
  user_id text not null references users(id) on delete cascade,
  data text not null,
  ip text,
  user_agent text,
  created_at text not null,
  last_seen_at text not null,
  expires_at text not null
);

create index sessions_user_last_seen_idx
  on sessions(user_id, last_seen_at);

create index sessions_expires_at_idx
  on sessions(expires_at);
