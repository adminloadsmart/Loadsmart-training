# Sample loads

`supabase/009_sample_loads.sql` gives every Placement, Tracking and Payables login its own set of the prototypes' sample loads, plus one shared set of not-claimed loads per team.

- `extract.py` runs each prototype page headless and saves its own sample loads to `samples.json`.
- `gen.py` turns them into templates and writes the SQL. Prototype people become the login the copy belongs to, prototype brokers become the approved broker masters, each copy gets a new load ID and LR number, and dates move forward so they sit around the day the SQL runs.
- Payables samples are stored as delivered Tracking loads (`data.tracking`) with the Payables work in `data.ap`, the way a real load reaches Payables.
- Every sample row has `data.sample = true`. Running `select public.seed_sample_loads();` again removes the earlier samples and adds a fresh set for the current logins. Loads the teams created are never touched.
