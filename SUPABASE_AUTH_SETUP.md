# Supabase news and account management

Until the database is configured, open `login.html` and use the preview links for the admin, student, parent, or teacher page. Demo news and account changes are stored only in this browser's local storage and can be restored with the reset button. Demo account passwords are not saved.

## Database

Run both migrations in order in the Supabase SQL Editor:

1. `supabase/migrations/202612160001_login_accounts.sql`
2. `supabase/migrations/202612160002_admin_management.sql`

They create and configure:

- `news_articles`: published news is readable publicly; only users whose trusted `app_metadata.role` is `admin` can add, edit, or delete articles.
- `login_accounts`: private username, display name, and role mapping. Row Level Security is enabled and browser roles have no table access.

The `news.html` page reads published rows from `news_articles`. The admin page uses the signed-in admin session for article CRUD, which is checked again by database RLS policies.

## Username and password login

People enter a username and password, not an email. The public `sign-in-username` Edge Function looks up the username in `login_accounts`, then checks the password using Supabase Auth. Auth users created by the admin interface receive an internal email identifier of `<username>@ykjaonkcavseyffrtkeu.supabase.co`; users do not need to know or enter that identifier. The entered password is handled by Supabase Auth and is never stored in `login_accounts`.

## First administrator

The admin page can manage teacher, student, and parent accounts after the first admin exists. Bootstrap that first account using a trusted server with the Supabase secret key. Create an Auth user with the chosen password and trusted `app_metadata.role: "admin"` (use the internal address `admin@ykjaonkcavseyffrtkeu.supabase.co`; the admin signs in as username `Admin`), then add its mapping:

```sql
insert into public.login_accounts (user_id, username, display_name, role)
values ('AUTH_USER_UUID', 'admin', 'ผู้ดูแลระบบ', 'admin');
```

The Auth Admin API call should set `email_confirm: true` because this internal identifier is not a mailbox. Keep the service key and the initial password in server-side environment variables; do not put either in the site files.

Do not set access roles in `user_metadata`; users can change that field themselves. Set `app_metadata` only from a trusted server or the Supabase SQL/Admin environment.

## Deploy Edge Functions

Deploy all functions to project `ykjaonkcavseyffrtkeu`:

```sh
supabase functions deploy sign-in-username --project-ref ykjaonkcavseyffrtkeu
supabase functions deploy admin-users --project-ref ykjaonkcavseyffrtkeu
```

`sign-in-username` is public because login happens before a user has a JWT; it returns the same credential error for an unknown username or wrong password. `admin-users` requires a valid user JWT and verifies `app_metadata.role === "admin"` before listing, creating, or deleting accounts. It uses the server-side Supabase secret key for Auth Admin API calls and never returns password or email data.

Supabase Edge Functions receive their URL and keys through environment variables. Keep secret/service-role keys only in the Edge Function environment; never add them to this site or the browser config.

## Account management behavior

Admins can create teacher, student, and parent accounts by username, display name, role, and initial password. They can delete those accounts; deleting an Auth user removes its username mapping through the foreign key. Admin accounts cannot be deleted from this interface. Password changes and recovery are not included yet.

The browser redirects to role pages for navigation. Keep RLS enabled and add role-specific policies to every table that stores student, parent, or teacher data before displaying that data.
