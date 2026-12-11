# admin-app: the new Super Admin for the training site

A copy of `loadsmart-V2-superadmin-frontend-staging` (Umar's staging console), built as a static site for the training Worker.

- `.env.local` sets `NEXT_PUBLIC_TRAINING=1`: every API call is answered in the browser by `src/training/` instead of the backend (`src/store/api/baseApi.ts` switches to `mockBaseQuery`).
- `src/training/handlers.ts` holds the routes. Sample data for screens trained on sample data; live Supabase handlers (Team Members, Blacklist, Tracking charges and advances) are registered later and win.
- Super Admin sidebar in training: Analytics, All Loads, Post a Load, Placement, Tracking, Payables, Receivables, Team Members, Blacklist (`TRAINING_SA_NAV` in `src/data/common/nav-links.ts`).
- Blacklist screen (`src/components/blacklist/`) is new and also goes to the dev team (see the Blacklist technical doc).
- Single-file prototype build: copy the app, keep only the needed route, `output: 'export'`, then `python3 tools/admin/inline_single_file.py out blacklist "Blacklist prototype.html"`.

Status (11 Dec 2026): Blacklist done on sample data. Still to do: live handlers, sample fixtures for the other screens, Receivables from Umar's HTML, static export wired into `/sa/`.
