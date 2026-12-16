alter table public.login_accounts
  add column if not exists display_name text,
  add column if not exists role text;

update public.login_accounts as accounts
set display_name = coalesce(nullif(accounts.display_name, ''), accounts.username),
    role = case
      when coalesce(accounts.role, auth_users.raw_app_meta_data ->> 'role') in ('teacher', 'student', 'parent', 'admin')
        then coalesce(accounts.role, auth_users.raw_app_meta_data ->> 'role')
      else 'student'
    end
from auth.users as auth_users
where auth_users.id = accounts.user_id
  and (accounts.display_name is null or accounts.display_name = '' or accounts.role is null);

alter table public.login_accounts
  alter column display_name set not null,
  alter column role set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.login_accounts'::regclass
      and conname = 'login_accounts_role_check'
  ) then
    alter table public.login_accounts
      add constraint login_accounts_role_check check (role in ('teacher', 'student', 'parent', 'admin'));
  end if;
end;
$$;

create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null default '',
  content text not null default '',
  category text not null default 'ทั่วไป',
  image_url text,
  published_at timestamptz not null default now(),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.news_articles enable row level security;
grant select on table public.news_articles to anon, authenticated;
grant insert, update, delete on table public.news_articles to authenticated;

create policy "Published news is publicly readable"
  on public.news_articles for select to anon, authenticated
  using (is_published or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins create news"
  on public.news_articles for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins edit news"
  on public.news_articles for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins delete news"
  on public.news_articles for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function public.touch_news_articles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists news_articles_updated_at on public.news_articles;
create trigger news_articles_updated_at
  before update on public.news_articles
  for each row execute function public.touch_news_articles_updated_at();
