-- Supports listPendingInvitations: filter by organization_id for pending rows
-- (accepted_at IS NULL, expires_at > now) ordered by created_at DESC.
create index invitations_pending_org_created_idx
  on invitations(organization_id, created_at desc)
  where accepted_at is null;

-- Supports lookups by inviter (e.g. auditing / future joins).
create index invitations_invited_by_idx
  on invitations(invited_by);
