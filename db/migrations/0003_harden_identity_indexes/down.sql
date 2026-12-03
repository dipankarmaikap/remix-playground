drop index if exists memberships_organization_created_idx;

drop index if exists invitations_pending_org_email_lower;
create unique index if not exists invitations_pending_org_email
  on invitations(organization_id, email)
  where accepted_at is null;

drop index if exists users_email_lower;

-- Case normalization is not reversed: the original casing was not stored.
