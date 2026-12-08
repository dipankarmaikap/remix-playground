-- Clients belong to one organization. The schema stays intentionally small:
-- a name, a contact email, and when the row was created.
create table clients (
  id text primary key not null,
  organization_id text not null references organizations(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  email text not null check (length(trim(email)) > 0),
  created_at text not null
);

create index clients_organization_idx on clients(organization_id);
