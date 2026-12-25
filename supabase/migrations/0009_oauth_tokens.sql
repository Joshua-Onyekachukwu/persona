-- P9 OAuth: refresh tokens stay encrypted like access tokens, and the platform
-- member id is stored so a post can name its author without another lookup.

alter table public.connected_accounts add column if not exists refresh_ciphertext text;
alter table public.connected_accounts add column if not exists refresh_iv text;
alter table public.connected_accounts add column if not exists refresh_tag text;
alter table public.connected_accounts add column if not exists external_id text;
