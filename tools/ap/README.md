# Payables page source

`public/m/payables.html` is built from Umar's Payables prototype (`app.js`, `data.js`, `style.css`, `logo.txt`, date and time pickers) plus `train.js`.

Build: `python3 build.py` from this folder. The prototype files stay as designed; `build.py` applies small, checked text patches (real dates, no sample loads, signed-in user instead of "View the console as", payment advice kept with the payment, claim on the load page re-renders, trainer button to mark the shipper paid) and inlines `train.js`.

On the training site:
- Tracking hands a load to Payables when it is marked Delivered (team `ap`). Tracking still sees and works it.
- The page reads loads with team `ap` or `closed`. Payables data is saved in `data.ap` (deductions, balance requests, payments, calls, activity, original POD). Owner is `ap_owner`; first claim wins through `claim_load()`.
- Carrier PAN comes from the broker master (PAN category from the 4th letter). Broker masters have no bank details yet, so each broker gets a fixed sample bank account; a `bank` block in the master overrides it.
- Payment advice: images are resized to 1400 px JPEG and PDFs up to 700 KB are stored with the payment, so anyone can open or download them later.
- Super Admin approves or rejects balance requests on this page (Approvals view). While Receivables is not in training, Super Admin can mark the shipper paid on a load delivered with issues.
- When Super Admin opens the page, loads delivered before this hand-over existed are moved to Payables once.
