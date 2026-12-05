# Proximi Pre-Launch Website (Cloudflare Workers + Static Assets + D1)

## Contents
- `public/index.html` & `public/assets/` — Frontend site + `proximi.in/#/admin` dashboard
- `src/worker.js` — API router & static asset server
- `src/adminAuth.js` — Email OTP + HMAC session + Cloudflare Access authentication
- `schema.sql` — D1 SQLite tables (`votes`, `venue_leads`, `admin_otps`, `site_assets`)
- `wrangler.toml` — Cloudflare Worker + `[assets]` configuration

## Quick Launch Checklist
1. Push all files to `main` on GitHub (`npx wrangler deploy` deploys automatically).
2. Run `schema.sql` in **Cloudflare D1 (`proximi-db` → Console)**.
3. Under **Settings → Bindings**, bind D1 database `proximi-db` as variable name `DB`.
4. Under **Settings → Variables and Secrets**, set:
   - `ADMIN_EMAIL` (Text): `hello@proximi.in,kiran416ind@gmail.com`
   - `ADMIN_SESSION_SECRET` (Secret): random secret string
   - `RESEND_API_KEY` (Secret): your Resend API key for 6-digit login codes
