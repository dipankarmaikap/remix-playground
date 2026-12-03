-- The application normalizes emails before writing, but the database should be
-- the final authority. Normalize existing rows, then enforce case-insensitive
-- uniqueness so a direct insert or a future caller cannot create a duplicate
-- account or a duplicate pending invitation that differs only by case.
--
-- The updates fail loudly if two existing rows differ only by case; resolve
-- those manually before rerunning the migration.
update users set email = lower(trim(email));
update invitations set email = lower(trim(email));

create unique index users_email_lower on users(lower(trim(email)));

drop index if exists invitations_pending_org_email;
create unique index invitations_pending_org_email_lower
  on invitations(organization_id, lower(trim(email)))
  where accepted_at is null;

-- listMembers filters by organization and orders by created_at.
create index memberships_organization_created_idx
  on memberships(organization_id, created_at);
