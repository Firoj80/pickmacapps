# PickMacApps

## Develop

```bash
npm ci
npm run dev
```

The Next.js app and Cloudflare Worker configuration are at the repository root.

## Admin dashboard

The admin dashboard at `/admin` supports app edits and deletion, plus submission approval
and rejection. Admin access requires a confirmed Supabase user whose trusted
`app_metadata.role` is `admin`.

Run [`supabase/admin-app-management.sql`](./supabase/admin-app-management.sql) in the
Supabase SQL Editor to grant admin-only database access for these actions.

## Deploy to Cloudflare Workers

The Next.js app can run on Cloudflare Workers through OpenNext. Supabase remains the
database, authentication, and media backend; this migration changes only the web host.

Install dependencies and preview in the Workers runtime:

```bash
npm ci
Copy-Item .dev.vars.example .dev.vars
npm run cf:preview
```

The R2 bucket and D1 database are configured in `wrangler.jsonc` for Next.js caching;
they are not replacements for the Supabase app database. Deploy with
`npm run cf:deploy`.

For GitHub deployments, add `CLOUDFLARE_API_TOKEN` as a repository Actions secret.
Add `CLOUDFLARE_ACCOUNT_ID`, `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` as repository Actions
variables. The `NEXT_PUBLIC_*` settings are exposed to the browser and are not secrets.
The workflow deploys pushes to `main`. Add server-only values such as
`SUPABASE_SERVICE_ROLE_KEY` and Dodo credentials as encrypted Worker secrets in
Cloudflare settings. Add the deployed hostname to Supabase Auth’s allowed redirect URLs
before switching DNS. Keep Vercel available until the Cloudflare deployment is verified.

Cloudflare has free usage limits; usage above those limits may incur charges.
