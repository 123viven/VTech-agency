# VTech Enterprise — Backend setup

This project can preview locally without a backend. Real user accounts and saved projects require Supabase configuration.

## 1. Create a Supabase project

1. Create a project at https://supabase.com/dashboard.
2. Choose a strong unique database password and store it privately.
3. In Project Settings / API, copy the project URL and publishable key (or legacy anon key).
4. Do **not** use the `service_role` key in this Vite frontend.

## 2. Configure environment variables

Copy `.env.example` to `.env`, then set:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_PUBLISHABLE_OR_ANON_KEY
```

Restart the dev server after changing `.env`.

## 3. Apply the database migration

Open the Supabase SQL Editor and run these files in order:

- `supabase/migrations/001_initial_schema.sql`
- `supabase/migrations/002_launch_safety.sql`

Review the SQL before applying it. For an existing database, back it up first and apply each migration once in order.

## 4. Configure authentication

In Supabase Authentication settings:
- Set the Site URL to your eventual deployed URL.
- Add local and deployed callback URLs to the redirect allow-list as appropriate.
- Configure email confirmation and password recovery.
- Configure SMTP before relying on production email delivery; default test email delivery may be limited.

## 5. Create the first administrator safely

1. Register a normal account through the app.
2. In Supabase, locate that verified user in Authentication and confirm their identity.
3. Copy the exact user UUID.
4. In SQL Editor, run the following after replacing the placeholder with the verified UUID:

```sql
update public.profiles
set role = 'admin'
where id = 'VERIFIED_AUTH_USER_UUID';
```

Never expose a service-role key in browser code. Never let a signup form assign the `admin` role.

## 6. Verify before production

Use at least two client accounts, two expert accounts, and one admin account. Verify:
- Client A cannot read Client B's project.
- Experts cannot read projects they are not assigned to.
- Users cannot change their own role to admin or another privileged role.
- An expert cannot impersonate another expert in an application or message.
- Client and expert project updates follow an explicitly approved workflow.
- Invalid and oversized inputs are rejected.
- Password recovery, email confirmation, logout, and expired sessions behave correctly.

Run Supabase security advisors and review all findings. The starter migration is not a substitute for a professional security review.

## 7. Remaining launch work

Before accepting real client data, implement and test:
- Admin UI and audited server-side admin actions.
- Safe, opt-in expert directory and profile verification.
- Secure matching and assignment workflow.
- Message UI and abuse/rate controls.
- Server-side email notifications.
- Backup/restore drill, monitoring, and incident response.
- Privacy policy, terms, data retention/deletion process, and Kenyan legal/privacy review.
- Payment provider integration only after fees, refunds, disputes, and legal obligations are defined.

## 8. Deployment

Deploy the Vite app to a static host such as Netlify, Vercel, or Cloudflare Pages:
- Build command: `npm run build`
- Output directory: `dist`
- Set the two `VITE_SUPABASE_*` environment variables in the hosting dashboard.
- Configure SPA fallback/rewrite to `index.html` if needed.
- Add your production domain to Supabase Auth URL settings.
- Never commit `.env` to Git.

This repository includes a GitHub Actions build check (`.github/workflows/build.yml`). It confirms the frontend compiles; it does not deploy the app or validate Supabase policies. Configure a hosting provider and its `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables to go live.
