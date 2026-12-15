# Deploying BlockSAT

This puts the full app (public site, accounts, game, dashboard, classes) on your own domain.
Plan on about 30 minutes. You need a GitHub account, and free accounts on Supabase and Vercel are enough to start.

## 1. Create the Supabase project

1. Create a project at supabase.com and wait for it to finish provisioning.
2. **Project Settings, Data API:** copy the Project URL (`https://xxxx.supabase.co`).
3. **Project Settings, API Keys:** copy the publishable key and the secret key.
4. **Connect, ORMs tab:** copy two connection strings:
   - the transaction pooler (port 6543) is `DATABASE_URL`
   - the session pooler (port 5432) is `DIRECT_URL`

## 2. Create the tables

From your own computer, with `DATABASE_URL` and `DIRECT_URL` set (a local `.env` is fine, never commit it):

```bash
npm ci
npm run db:migrate     # creates every table
npm run db:seed        # achievements and the starter question bank
```

If you already created the tables with `prisma db push` before, do not run `db:migrate`. Tell Prisma the baseline is already applied instead:

```bash
npx prisma migrate resolve --applied 20261214000000_init_postgres
```

For every later schema change: add a migration with `npx prisma migrate dev --name what_changed` locally, commit it, then run `npm run db:migrate` against production before shipping the code that needs it.

## 3. Configure Supabase Auth

In **Authentication, URL Configuration**:

- Site URL: `https://blocksat.app`
- Redirect URLs: add `https://blocksat.app/verify-email` and `https://blocksat.app/reset-password`

Supabase's built-in email sender is heavily rate-limited. Before real students sign up, add your own SMTP provider under **Authentication, SMTP Settings**, otherwise confirmation emails will stall.

## 4. Deploy on Vercel

1. Import the GitHub repository into Vercel (framework: Next.js; the defaults are right).
2. Add these environment variables for Production:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | transaction pooler string (port 6543) |
| `DIRECT_URL` | session pooler string (port 5432) |
| `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | the secret key |
| `NEXT_PUBLIC_SITE_URL` | `https://blocksat.app` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | the address that should receive messages |
| `ADMIN_EMAILS` | comma-separated emails that become admins on first sign-up |

Do **not** set `NEXT_PUBLIC_DEV_AUTH` in production. It is ignored there on purpose, so real Supabase Auth is always used.

3. Deploy. The build runs `prisma generate` and `next build`.

## 5. Point your domain at it

In Vercel, **Settings, Domains**, add `blocksat.app` and `www.blocksat.app`. Vercel shows the exact DNS records to create at your registrar; use those values, and remove the old WordPress records for the same names. Certificates are issued automatically once DNS resolves.

## 6. Smoke test

- `https://blocksat.app/api/health` returns `{"ok":true,"db":"up"}`.
- Create an account, confirm the email, and land on the dashboard.
- Play one game and answer a question. The dashboard Today card should show 1 of 10.
- Sign in as an admin and open `/admin`.
- Create a class, join it from a second account, and check the roster.

## 7. Connect the other pieces

- **GitHub Pages site:** in `docs/assets/site.js`, set `CONFIG.webAppUrl` to `https://blocksat.app` so "Play with an account" appears.
- **Desktop app:** it already defaults to `https://blocksat.app`; nothing to change once the site is live.

## Keeping it healthy

- Point an uptime monitor at `/api/health`.
- CI (`.github/workflows/ci.yml`) applies the migrations to an empty database, checks for schema drift, runs lint, types, the question-engine tests and a production build on every pull request.
- Rotate the Supabase secret key from the dashboard if it is ever exposed, then update it in Vercel.
