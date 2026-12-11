# Approval page source

`public/m/approval.html` is built from these files: the app script (`app1.js` to `app4.js`), extra CSS, and the stylesheet and icons of Umar's exported prototype.

Build: put the exported prototype at `tools/approval/orig.html`, then run `python3 build.py` from this folder. It writes `approval-train.html` (copy to `public/m/approval.html`) and `prototype.html` (standalone, in-page data). The build script also expects a `stub.js` file, used only for local testing; an empty file is enough.

On the training site the page saves to Supabase: `onboarding` (the queue), `masters` (shipper status on approve, new locations), `loads` and `activity` (Post as Shipper). Needs `supabase/008_approval_locations.sql` for the Approval team to save new addresses.
