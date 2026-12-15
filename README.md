# BlockSAT

BlockSAT combines an original block-stacking puzzle game with SAT-style practice questions. Every puzzle piece starts locked, and players must answer a Reading or Math question correctly to unlock it before they can place it on the board.

Follow **blocksat.app** on Instagram.

## Stack

Next.js (App Router) · React 19 · TypeScript · Tailwind v4 · Prisma + Supabase Postgres · Supabase Auth · Zustand · TanStack Query

> This Next.js version has breaking changes. See `AGENTS.md` and `node_modules/next/dist/docs/` before changing framework-level code.

## Local development

```bash
npm install
cp .env.example .env        # fill in values; keep NEXT_PUBLIC_DEV_AUTH="true" to skip Supabase Auth locally
npx prisma migrate deploy   # apply migrations to your database
npx prisma db seed          # load the question bank
npm run dev
```

Useful scripts: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run questions:test`.

### Question generator

`lib/questions` is a seeded engine that builds verified Math questions from templates (15 templates across all seven topics, difficulty levels 1-10). Wrong choices come from modeled student mistakes, and every answer is recomputed a second way before a question is emitted.

```bash
npm run questions:generate -- --count 500 --seed 42 --topics ALGEBRA,GEOMETRY --levels 4-8 --out q.json
npm run questions:test
```

The game also creates these on demand: `ALGO_QUESTION_RATE` (default `0.25`) is the share of Math requests served by a freshly generated question; set it to `0` to turn that off.

Dev auth (email and password with a cookie session) only works outside production. Verification and reset links are shown on screen instead of emailed.

## Deploying (Vercel + Supabase)

1. Create a Supabase project. Under **Connect**, copy the transaction pooler URL (port 6543) as `DATABASE_URL` and the session pooler URL (port 5432) as `DIRECT_URL`.
2. Under **Settings → API Keys**, copy the publishable key into `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the secret key into `SUPABASE_SERVICE_ROLE_KEY`. Copy the project URL into `NEXT_PUBLIC_SUPABASE_URL`.
3. Under **Authentication → URL Configuration**, set the Site URL to your domain and add `https://<your-domain>/verify-email` and `https://<your-domain>/reset-password` as redirect URLs. Configure SMTP for real email delivery.
4. Run migrations and seed from your machine: `npx prisma migrate deploy && npx prisma db seed` (with the env vars above set).
5. Import the repo in Vercel and add the same environment variables, plus `NEXT_PUBLIC_SITE_URL` and `ADMIN_EMAILS` (comma-separated emails that become admins on first sign-in). Leave `NEXT_PUBLIC_DEV_AUTH` unset.
6. Optional: set `GEMINI_API_KEY` for live AI question generation. The built-in question bank is used otherwise.

## iOS App Store

The web app is installable as a PWA (manifest and icons in `app/manifest.ts` and `public/`) and already handles safe-area insets (`viewport-fit=cover`). To ship to the App Store, wrap the deployed site with [Capacitor](https://capacitorjs.com):

```bash
npm i @capacitor/core @capacitor/ios && npm i -D @capacitor/cli
npx cap init BlockSAT app.blocksat --web-dir=public
# in capacitor.config.ts set: server: { url: "https://<your-domain>" }
npx cap add ios && npx cap open ios
```

Before submitting: replace the placeholder icons with a 1024×1024 master, add screenshots, fill in the App Privacy answers to match `/legal/privacy`, and use `/legal/terms` and `support@blocksat.app` as the support and legal links. Apple may reject apps that are only a website wrapper, so lean on the native features you add.
