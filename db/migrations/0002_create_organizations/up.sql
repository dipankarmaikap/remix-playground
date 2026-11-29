create table organizations (
  id text primary key not null,
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (length(trim(slug)) > 0),
  created_by text not null references users(id) on delete cascade,
  created_at text not null
);

create table memberships (
  id text primary key not null,
  user_id text not null references users(id) on delete cascade,
  organization_id text not null references organizations(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at text not null,
  unique (user_id, organization_id)
);

create index memberships_organization_idx on memberships(organization_id);

create table invitations (
  id text primary key not null,
  organization_id text not null references organizations(id) on delete cascade,
  email text not null check (length(trim(email)) > 0),
  role text not null check (role in ('admin', 'member')),
  token_hash text not null unique,
  invited_by text not null references users(id) on delete cascade,
  expires_at text not null,
  accepted_at text,
  created_at text not null
);

create index invitations_organization_idx on invitations(organization_id);

-- A single outstanding invitation per email and organization. Accepted rows
-- keep their history but free the slot for a future invitation.
create unique index invitations_pending_org_email
  on invitations(organization_id, email)
  where accepted_at is null;
