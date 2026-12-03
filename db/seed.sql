-- Development-only demo account. Password: demo-password
-- Do not load this seed into a production database; `npm run db:seed` refuses
-- when NODE_ENV=production. All four statements are idempotent and key the
-- credential, organization, and membership rows on the account's email, so a
-- database where ada@example.com already exists under a different id seeds
-- cleanly instead of failing on a foreign key.
insert or ignore into users (id, name, email, created_at)
values ('00000000-0000-4000-8000-000000000001', 'Ada Lovelace', 'ada@example.com', '2026-01-01T00:00:00.000Z');

insert or ignore into password_credentials (user_id, password_hash)
select id,
  'b50e58253e6a135c8257a3f89d1776c9:1a8a15756a1d784b2967adf375353d09fb5208eefc07179d5a7b17c70ae47b3d432293fec46ed533f757365e13462dd3dea761053bd1d66a9c51247e2b72267c'
from users
where id = '00000000-0000-4000-8000-000000000001' or email = 'ada@example.com'
order by (email = 'ada@example.com') desc
limit 1;

-- A demo organization with Ada as its owner.
insert or ignore into organizations (id, name, created_by, created_at)
select
  '00000000-0000-4000-8000-000000000010',
  'Analytical Engines',
  id,
  '2026-01-01T00:00:00.000Z'
from users
where id = '00000000-0000-4000-8000-000000000001' or email = 'ada@example.com'
order by (email = 'ada@example.com') desc
limit 1;

insert or ignore into memberships (id, user_id, organization_id, role, created_at)
select
  '00000000-0000-4000-8000-000000000011',
  id,
  '00000000-0000-4000-8000-000000000010',
  'owner',
  '2026-01-01T00:00:00.000Z'
from users
where id = '00000000-0000-4000-8000-000000000001' or email = 'ada@example.com'
order by (email = 'ada@example.com') desc
limit 1;
