create table if not exists public.login_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  constraint login_accounts_username_format check (
    username = lower(username)
    and username ~ '^[a-z0-9._-]{3,40}$'
  )
);

alter table public.login_accounts enable row level security;
revoke all on table public.login_accounts from anon, authenticated;
grant all on table public.login_accounts to service_role;
