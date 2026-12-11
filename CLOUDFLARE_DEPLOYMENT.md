# PickMacApps — Cloudflare Deployment Guide

## Project Overview
PickMacApps is a Next.js 16 app deployed on Cloudflare Workers via OpenNext. Supabase remains the database, authentication, and media backend. This migration changes only the web host from Vercel to Cloudflare Workers.

---

## Agent Work Summary (Steps Completed)
The following steps were completed by the agent during this deployment session:

| Step | Status | Details |
|------|--------|---------|
| Cloudflare login & account verification | ✅ Complete | Logged in as `firojalama80@gmail.com`, Account ID `869552f2264c9cbbe4eca4ea78239abc` |
| R2 bucket creation | ✅ Complete | `pickmacapps-next-cache` created and bound in `wrangler.jsonc` |
| D1 database creation | ✅ Complete | `pickmacapps-next-tags` created and bound in `wrangler.jsonc` |
| Worker secrets set | ✅ Complete | `SUPABASE_SERVICE_ROLE_KEY`, `DODO_PAYMENTS_API_KEY`, `DODO_PAYMENTS_WEBHOOK_KEY`, `NEXT_PUBLIC_SITE_URL` set via `wrangler secret put` |
| GitHub Actions Variables & Secrets configured | ✅ Complete | All `NEXT_PUBLIC_*` variables and server secrets added to repo Settings |
| TypeScript build fixes | ✅ Complete | Fixed `features`→`featured` typo; split compare page into server+client components |
| Legacy hot apps code removed | ✅ Complete | Removed `LEGACY_HOT_APPS_PRODUCT_ID` and legacy webhook path |
| 3 launch plans configured | ✅ Complete | Week (7d), Month (30d), 3-Months (90d) with product IDs |
| 100% off coupon fix | ✅ Complete | Changed `total_amount <= 0` to `< 0` in webhook route |
| User featured management APIs | ✅ Written | `POST /api/user/featured/remove` and `PATCH /api/user/featured/plan` created |
| Cloudflare deployment | ✅ Complete | Deployed to `https://pickmacapps.firojstats.workers.dev` |
| Custom domain setup | ⏳ Pending | `pickmacapps.store` added to Cloudflare DNS; needs Worker custom domain binding |
| Supabase redirect URLs | ⏳ Pending | Add `https://pickmacapps.store/auth/callback` to Supabase Auth |
| Dodo webhook URL | ⏳ Pending | Set `https://pickmacapps.store/api/dodo/webhook` in Dodo Dashboard |

---

## Redeploy Instructions — Which Worker to Redeploy

The app runs on a **single Cloudflare Worker** named `pickmacapps`. Any code change requires redeploying this worker.

### When to redeploy
Redeploy the `pickmacapps` worker after changing:
- Any file in `src/` (pages, API routes, components, lib)
- `wrangler.jsonc` configuration
- `open-next.config.ts`
- `next.config.ts`
- Environment variables or secrets

### Redeploy command
```bash
npm run cf:deploy
```
This runs `opennextjs-cloudflare build` then `opennextjs-cloudflare deploy`, which:
1. Builds the Next.js app for Cloudflare
2. Bundles the OpenNext server into `.open-next/worker.js`
3. Uploads static assets to R2
4. Deploys the Worker to Cloudflare

### Worker details
- **Worker name**: `pickmacapps`
- **Worker URL**: `https://pickmacapps.firojstats.workers.dev`
- **Custom domain**: `https://pickmacapps.store` (pending binding)
- **Current Version ID**: `48b82ff6-8bd6-4429-bde4-5d0650110869`

### View deployed worker
- Cloudflare Dashboard → Workers & Pages → `pickmacapps`
- Or run: `npx wrangler whoami` and `npx wrangler tail` for live logs

---

## Deployment URL
- **Workers.dev**: `https://pickmacapps.firojstats.workers.dev`
- **Custom domain**: `https://pickmacapps.store`

- **Workers.dev**: `https://pickmacapps.firojstats.workers.dev`
- **Custom domain**: `https://pickmacapps.store`

---

## Cloudflare Account Details
| Field | Value |
|-------|-------|
| Account Name | Firojalama80@gmail.com's Account |
| Account ID | `869552f2264c9cbbe4eca4ea78239abc` |
| Logged-in Email | `firojalama80@gmail.com` |
| Wrangler Version | 4.172.1 |

---

## Cloudflare Resources Created

### R2 Bucket (Next.js Incremental Cache)
- Bucket name: `pickmacapps-next-cache`
- Binding: `NEXT_INC_CACHE_R2_BUCKET`

### D1 Database (Next.js Tag Cache)
- Database name: `pickmacapps-next-tags`
- Database ID: `46a5347b-9fa3-47af-9ff3-013f57c69d7e`
- Binding: `NEXT_TAG_CACHE_D1`

### Durable Objects (Next.js Queue)
- Binding: `NEXT_CACHE_DO_QUEUE`
- Class: `DOQueueHandler`

### Images Binding
- Binding: `IMAGES`

---

## wrangler.jsonc Configuration
File: `wrangler.jsonc`

Key settings:
- `main`: `.open-next/worker.js`
- `compatibility_date`: `2026-12-10`
- `compatibility_flags`: `["nodejs_compat", "global_fetch_strictly_public"]`
- `assets.directory`: `.open-next/assets`
- `assets.binding`: `ASSETS`
- `r2_buckets`: `NEXT_INC_CACHE_R2_BUCKET` → `pickmacapps-next-cache`
- `d1_databases`: `NEXT_TAG_CACHE_D1` → `pickmacapps-next-tags`
- `durable_objects`: `NEXT_CACHE_DO_QUEUE` → `DOQueueHandler`
- `images.binding`: `IMAGES`

---

## Deployment Commands

```bash
# Login to Cloudflare
npx wrangler login
npx wrangler whoami

# Create resources (one-time)
npx wrangler r2 bucket create pickmacapps-next-cache
npx wrangler d1 create pickmacapps-next-tags

# Set Worker secrets (runtime)
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put DODO_PAYMENTS_API_KEY
npx wrangler secret put DODO_PAYMENTS_WEBHOOK_KEY
npx wrangler secret put NEXT_PUBLIC_SITE_URL

# Deploy
npm run cf:deploy

# View logs
npx wrangler tail
```

---

## Environment Variables & Secrets

### GitHub Repository Variables (Settings → Secrets and variables → Actions → Variables)
These are public config values exposed to the browser via `NEXT_PUBLIC_*`:

| Variable | Value | Notes |
|----------|-------|-------|
| `CLOUDFLARE_ACCOUNT_ID` | `869552f2264c9cbbe4eca4ea78239abc` | Cloudflare account ID |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://qiiqcfgzqrownmqprdxs.supabase.co` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGci...` | Supabase anon key (public) |
| `NEXT_PUBLIC_SITE_URL` | `https://pickmacapps.store` | Production site URL |
| `DODO_PAYMENTS_ENVIRONMENT` | `live_mode` | Dodo payments environment |
| `DODO_PRODUCT_ID_WEEK` | `pdt_0NrPxfaI6e6DxftEyTvZC` | Weekly featured plan |
| `DODO_PRODUCT_ID_MONTH` | `pdt_0NthfPGyLCzSTBbtfvXlV` | Monthly featured plan |
| `DODO_PRODUCT_ID_THREE_MONTHS` | `pdt_0NthfbL3keFreCUvLS7zQ` | 3-month featured plan |

### GitHub Repository Secrets (Settings → Secrets and variables → Actions → Secrets)
These are server-side secrets — NEVER expose to browser:

| Secret | Value | Notes |
|--------|-------|-------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token | For CI/CD deploy |
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_secret_...` | Supabase service role key |
| `DODO_PAYMENTS_API_KEY` | `dodo_live_...` | Dodo payments API key |
| `DODO_PAYMENTS_WEBHOOK_KEY` | `whsec_...` | Dodo webhook signing key |

---

## Credential Security Rules

1. **Never commit** `.env.local`, `.dev.vars`, or `.env` to git — all are in `.gitignore`
2. **`NEXT_PUBLIC_*` variables** are public by design (browser-accessible), but still do not commit them
3. **Server secrets** (`SUPABASE_SERVICE_ROLE_KEY`, `DODO_PAYMENTS_API_KEY`, `DODO_PAYMENTS_WEBHOOK_KEY`) must be set as:
   - GitHub Actions Secrets (for CI/CD builds)
   - Cloudflare Worker Secrets (for runtime via `wrangler secret put`)
4. **Rotate any exposed keys** immediately if they were ever committed or shared

---

## Dodo Payments Configuration

### Launch Plans (3 plans only — legacy hot apps removed)
| Plan | Product ID | Duration | Price |
|------|-----------|----------|-------|
| Week | `pdt_0NrPxfaI6e6DxftEyTvZC` | 7 days | $7.00 |
| Month | `pdt_0NthfPGyLCzSTBbtfvXlV` | 30 days | $25.00 |
| 3-Months | `pdt_0NthfbL3keFreCUvLS7zQ` | 90 days | $65.00 |

### Webhook URL
```
https://pickmacapps.store/api/dodo/webhook
```
Set this in Dodo Dashboard → Webhooks.

### Webhook Flow
1. Dodo sends `payment.succeeded` event to webhook URL
2. Worker verifies signature using `DODO_PAYMENTS_WEBHOOK_KEY`
3. Validates plan against `DODO_PRODUCT_ID_*` variables
4. Calls Supabase RPC `apply_featured_payment` to set featured status
5. Sets `featured_tier = 'featured'`, `featured_source = 'paid'`, `featured_at`, `featured_until`

---

## Supabase Auth Configuration

### Redirect URLs (Supabase Dashboard → Authentication → URL Configuration)
Add these allowed redirect URLs:
- `https://pickmacapps.store/auth/callback`
- `https://pickmacapps.firojstats.workers.dev/auth/callback`

### SQL Setup
Run these in Supabase SQL Editor:
- `supabase/schema.sql` — base schema with featured columns
- `supabase/featured-launch.sql` — enables paid/admin featured apps, creates `featured_orders` table and `apply_featured_payment` RPC
- `supabase/paid-backlinks.sql` — paid backlinks trigger
- `supabase/admin-app-management.sql` — grant admin access

---

## GitHub Actions Workflow
File: `.github/workflows/deploy-cloudflare.yml`

- Trigger: push to `main` branch, or `workflow_dispatch`
- Node version: 22
- Build command: `npm run cf:deploy` (OpenNext build + Cloudflare deploy)
- Passes GitHub Variables and Secrets as environment variables to the build step

---

## Known Notes / Warnings

1. **Windows compatibility**: OpenNext warns it is not fully compatible with Windows. WSL recommended for local development, but deploy works on Windows PowerShell.
2. **Durable Objects local dev**: `NEXT_CACHE_DO_QUEUE` Durable Objects do not work in local development but work in production.
3. **DOQueueHandler warning**: Config references `DOQueueHandler` class but it's not exported from the worker — historically not a startup error, but may become one in future workerd versions.
4. **Asset upload**: Can be slow/timeout on Windows due to network. If deploy fails at asset upload, retry or use GitHub Actions.
5. **Cloudflare free tier**: Usage above free limits may incur charges.

---

## Dashboard Featured Management (Recently Added)
New API routes for users to manage their own featured apps:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/user/featured/remove` | POST | Remove featured status from user's own app |
| `/api/user/featured/plan` | PATCH | Change/update featured plan for user's app |

Dashboard page should show:
- App name, featured at date, expiry date
- Remove/Edit options for approved apps

---

## Troubleshooting

### Deploy fails at asset upload (network timeout)
- Check proxy/firewall settings
- Try different network (mobile hotspot)
- Or push to `main` to trigger GitHub Actions deploy

### Webhook not processing payments
- Verify Dodo webhook URL: `https://pickmacapps.store/api/dodo/webhook`
- Verify `DODO_PAYMENTS_WEBHOOK_KEY` set as Cloudflare Worker secret
- Run `npx wrangler tail` to see live logs

### Featured badge not showing
- Check `featured_tier` and `featured_source` are not null in `public.apps`
- Check `featured_until` is in the future
- Wait for cache to clear (few minutes after webhook)
- Run Supabase query: `SELECT * FROM public.featured_orders ORDER BY created_at DESC LIMIT 5;`

---

## Files Modified/Created
- `wrangler.jsonc` — Cloudflare Worker configuration
- `open-next.config.ts` — OpenNext Cloudflare config
- `next.config.ts` — Next.js config with OpenNext init
- `.github/workflows/deploy-cloudflare.yml` — CI/CD workflow
- `src/app/compare/page.tsx` — Split into server + client components
- `src/app/compare/CompareContent.tsx` — New client component
- `src/app/apps/[slug]/page.tsx` — Fixed `features` → `featured` typo
- `src/lib/dodo.ts` — Removed legacy hot apps product ID
- `src/app/api/dodo/webhook/route.ts` — Removed legacy path, added plan validation, fixed coupon amount check
- `src/app/api/user/featured/remove/route.ts` — New: user remove featured
- `src/app/api/user/featured/plan/route.ts` — New: user update featured plan
- `README.md` — Updated with Cloudflare deployment instructions
