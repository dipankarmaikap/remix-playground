create table users (
  id text primary key not null,
  name text not null check (length(trim(name)) > 0),
  email text not null unique check (length(trim(email)) > 0),
  created_at text not null
);

create table password_credentials (
  user_id text primary key not null references users(id) on delete cascade,
  password_hash text not null check (length(password_hash) > 0)
);
