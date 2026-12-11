# Loadsmart Admin Console · Training environment

Hosted practice build of the Admin Console prototypes (Super Admin, Approval, Placement, Tracking, Payables).

- `public/` static site served as Worker static assets; `public/sa/` is built from `snapshots/super-admin.html` by `tools/build_sa.py`
- `public/m/payables.html` is built from `tools/ap/` by `tools/ap/build.py`
- `src/worker.js` Cloudflare Worker entry; `src/api/` handlers (user admin, setup, mock Vahan and Sarathi)
- `wrangler.jsonc` Worker config. Secret to set in Cloudflare: `SUPABASE_SERVICE_ROLE_KEY`
- `supabase/` database schema and security policies, run once in the Supabase SQL editor

Plan: see "Training environment plan" in the Admin Console Claude project.
