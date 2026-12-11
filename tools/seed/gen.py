"""Writes supabase/009_sample_loads.sql from the prototypes' own sample loads.

samples.json holds the sample loads of the Placement, Tracking and Payables prototypes exactly as each
prototype defines them (extracted by tools/seed/extract.py). This script turns them into templates:
prototype people become @OWNER@ (the login the copy is given to), broker keys become @B0@.. (mapped to
approved broker masters when the SQL runs), load ids and LR numbers become @ID@ / @LR@ so every copy is unique.
Payables samples are rebuilt in the Tracking shape (data.tracking, delivered) plus data.ap, the way a real
load arrives in Payables.
"""
import copy, json, pathlib, re

HERE = pathlib.Path(__file__).parent
S = json.loads((HERE / 'samples.json').read_text())
OUT = HERE.parent.parent / 'supabase' / '009_sample_loads.sql'

PEOPLE_KEYS = ('by', 'claimedBy', 'raisedBy', 'owner')


def swap_people(o, ids, owner_tok, by_tok):
    """Replace prototype member ids in people fields. claimedBy/owner get owner_tok, the rest by_tok."""
    if isinstance(o, list):
        return [swap_people(x, ids, owner_tok, by_tok) for x in o]
    if isinstance(o, dict):
        out = {}
        for k, v in o.items():
            if k == 'raceClaim':
                continue
            if k in PEOPLE_KEYS and isinstance(v, str) and v in ids:
                out[k] = owner_tok if k in ('claimedBy', 'owner') else by_tok
            else:
                out[k] = swap_people(v, ids, owner_tok, by_tok)
        return out
    return o


def tokenise(obj, load_id, lr=None, brokers=()):
    txt = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    txt = txt.replace(load_id, '@ID@')
    if lr:
        txt = txt.replace(lr, '@LR@')
    for i, b in enumerate(brokers):
        txt = txt.replace(f'"{b}"', f'"@B{i}@"')
    return txt


T_LABEL = {s['id']: s['label'] for s in S['tracking']['ST']}
P_LABEL = {k: v[0] for k, v in S['placement']['ST'].items()}
cap = lambda s: s[:1].upper() + s[1:]
rows = []  # (module, claimed, base_date, stage, team, shipper, lane, data_template_text)

# ---------- Placement ----------
pid = [m['id'] for m in S['placement']['M'] if m['id'] != 'super']
for o in S['placement']['L']:
    claimed = bool(o.get('owner'))
    x = swap_people(o, pid, '@OWNER@' if claimed else None, '@OWNER@' if claimed else '@ANY@')
    if not claimed:
        x['owner'] = None
    bids = [bd['rate'] for br in x.get('brokers', []) for bd in br.get('bids', [])]
    data = {'placement': x, 'summary': {'stage_label': P_LABEL.get(o['status'], o['status']), 'best_bid': min(bids) if bids else None}}
    rows.append(('placement', claimed, None, o['status'], 'placement', o['shipper'], f"{o['from']['city']} → {o['to']['city']}",
                 tokenise(data, o['id'], None, S['placement']['B'])))

# ---------- Tracking ----------
tid = [m['id'] for m in S['tracking']['M']]
for o in S['tracking']['L']:
    claimed = bool(o.get('claimedBy'))
    x = swap_people(o, tid, '@OWNER@' if claimed else None, '@OWNER@' if claimed else '@ANY@')
    if not claimed:
        x['claimedBy'] = None
    delivered = o['stage'] in ('dwo', 'dwi')
    data = {'tracking': x, 'summary': {'stage_label': cap(T_LABEL.get(o['stage'], o['stage'])), 'truck': (o.get('truck') or {}).get('no', ''),
            'driver': (o.get('driver') or {}).get('name', ''), 'carrier': (o.get('carrier') or {}).get('name', ''),
            'carrier_price': o.get('freight'), 'payment': 'Adv'}}
    rows.append(('tracking', claimed, '2026-12-07', o['stage'], 'ap' if delivered else 'tracking', o['shipper'],
                 f"{o['from']['city']} → {o['to']['city']}", tokenise(data, o['id'], o.get('lr'))))

# ---------- Payables (rebuilt as delivered Tracking loads + data.ap) ----------
skel = next(l for l in S['tracking']['L'] if l['stage'] == 'dwo')
aid = [m['id'] for m in S['ap']['M']]


def docs_from_ap(a):
    out, photos = [], []
    for d in a['docs']:
        n, on = d['name'], (d.get('on') or a['podAt']) + ' 18:00'
        if n.startswith('Damage photos'):
            k = int(re.search(r'\((\d+)\)', n).group(1)) if re.search(r'\((\d+)\)', n) else 2
            photos = [f'damage-{i + 1}.jpg' for i in range(k)]
            continue
        typ = ('slip' if 'Loading slip' in n else 'invoice' if 'invoice' in n else 'ewb' if 'E-way' in n else 'lr' if 'LR' in n
               else 'weigh' if 'Weighing' in n else 'photos' if 'photos' in n else 'pod' if 'POD' in n else 'other')
        doc = {'id': d['id'], 'type': typ, 'by': d.get('by', 'Tracking'), 'status': 'approved', 'on': on, 'file': ''}
        no = re.sub(r'^(Goods invoice|E-way bill)\s*', '', n) if typ in ('invoice', 'ewb') else None
        if typ == 'lr':
            no = a['lr']
        if no and no != n:
            doc['no'] = no
        out.append(doc)
    return out, photos


for a in S['ap']['L']:
    claimed = bool(a.get('claimedBy'))
    issue = a['outcome'] == 'issue'
    pod_at = a['podAt'] + ' 12:00'
    t = copy.deepcopy(skel)
    docs, photos = docs_from_ap(a)
    t.update({
        'id': a['id'], 'lr': a['lr'], 'shipper': a['shipper'], 'ref': '', 'stage': 'dwi' if issue else 'dwo',
        'from': dict(skel['from'], addr='', city=a['from'], state='', pin=''), 'to': dict(skel['to'], addr='', city=a['to'], state='', pin=''),
        'driver': a['driver'], 'freight': a['freight'], 'docs': docs, 'alerts': [], 'calls': [], 'location': None,
        'carrier': {k: a['carrier'].get(k) for k in ('name', 'type', 'phone', 'panCat', 'pan', 'aadhaarLinked', 'declaration')} | {'bank': a['carrier'].get('bank')},
        'advance': {'id': 'ADV-' + a['id'][-4:], 'pct': round(a['advance'] / a['freight'] * 100, 1), 'amount': a['advance'], 'charges': [],
                    'raisedOn': pod_at, 'by': '@TBY@', 'status': 'paid', 'decidedOn': pod_at,
                    'payment': {'amount': a['advance'], 'mode': 'NEFT', 'utr': 'HDFCN' + a['id'][-6:] + '01', 'proof': 'advance.pdf', 'at': pod_at, 'by': '@TBY@'}},
        'charges': [{'id': f'ch{i}', 'head': c['head'] + ' charges', 'amount': c['amount'], 'when': 'balance' if c['mode'] == 'with_balance' else 'now',
                     'sa': 'approved', 'shipper': 'approved', 'raisedOn': pod_at, 'by': '@TBY@',
                     **({'payment': {'amount': c['amount'], 'mode': 'NEFT', 'utr': 'HDFCN' + a['id'][-6:] + f'C{i}', 'at': pod_at, 'by': '@TBY@'}} if c['mode'] == 'paid' else {})}
                    for i, c in enumerate(a['charges'])],
        'pod': {'outcome': 'issue' if issue else 'clean', 'at': pod_at, 'by': '@TBY@', **({'issueType': '', 'remarks': a['issue'] or 'Delivered with issues', 'photos': photos} if issue else {})},
        'journey': [{'stage': 'dwi' if issue else 'dwo', 'at': pod_at, 'by': 'POD image uploaded by Tracking'}],
        'activity': [{'t': ('Delivered with issues' if issue else 'Delivered without issues') + '. Sent to Payables and Receivables', 'by': 'Tracking', 'at': pod_at}],
        'claimedBy': '@TOWNER@', 'originalPodShipper': bool(a.get('originalPodShipper')),
    })
    apx = swap_people({k: a.get(k) for k in ('deductions', 'requests', 'calls', 'activity', 'pod')}, aid,
                      '@OWNER@' if claimed else None, '@OWNER@' if claimed else '@ANY@')
    data = {'tracking': t, 'ap': apx, 'summary': {'stage_label': 'Delivered with issues' if issue else 'Delivered without issues',
            'truck': t['truck']['no'], 'driver': a['driver']['name'], 'carrier': a['carrier']['name'], 'carrier_price': a['freight'], 'payment': 'Adv'}}
    if a.get('ar'):
        data['ar'] = a['ar']
    rows.append(('ap', claimed, '2026-12-06', t['stage'], 'ap', a['shipper'], f"{a['from']} → {a['to']}", tokenise(data, a['id'], a['lr'])))

tpl = [{'m': m, 'c': c, 'base': b, 'stage': st, 'team': tm, 'shipper': sh, 'lane': ln, 'data': d} for m, c, b, st, tm, sh, ln, d in rows]
tpl_json = json.dumps(tpl, ensure_ascii=False)
assert '$tpl$' not in tpl_json

sql = f"""-- 009 Sample loads for training: every Placement, Tracking and Payables login gets its own set.
-- The loads are the prototypes' own sample loads. Dates move forward so they sit around today.
-- Run this file once in the Supabase SQL editor. It removes earlier sample loads and adds a fresh set,
-- so run it again (or just: select public.seed_sample_loads();) after adding new team members.
-- Loads that teams created themselves are never touched.

create or replace function public._shift_dates(txt text, days int) returns text
language plpgsql immutable as $$
declare d text; o text := txt;
begin
  if days = 0 then return txt; end if;
  for d in select distinct (regexp_matches(txt, '(20[0-9]{{2}}-[0-9]{{2}}-[0-9]{{2}})', 'g'))[1] loop
    o := replace(o, d, '#D' || replace(d, '-', '') || '#');
  end loop;
  for d in select distinct (regexp_matches(txt, '(20[0-9]{{2}}-[0-9]{{2}}-[0-9]{{2}})', 'g'))[1] loop
    o := replace(o, '#D' || replace(d, '-', '') || '#', to_char(d::date + days, 'YYYY-MM-DD'));
  end loop;
  return o;
end $$;

create or replace function public.seed_sample_loads() returns text
language plpgsql security definer set search_path = public as $fn$
declare
  tpl jsonb := $tpl${tpl_json}$tpl$::jsonb;
  brk text[]; t jsonb; mem uuid[]; trk uuid[]; m uuid; tm uuid; anyp text;
  n int := 0; k int := 0; seq int; txt text; mod text; i int; toks text[]; d jsonb;
begin
  if auth.uid() is not null and not is_super_admin() then raise exception 'Only Super Admin can add sample loads'; end if;
  delete from loads where (data->>'sample') = 'true';
  select coalesce(array_agg(key order by key), '{{}}') into brk from masters where type = 'broker' and data->>'status' = 'approved';
  select coalesce(array_agg(id order by created_at), '{{}}') into trk from profiles where active and role = 'member' and team = 'tracking';
  seq := 700000 + (extract(epoch from now())::bigint % 90000)::int * 3;
  for t in select * from jsonb_array_elements(tpl) loop
    mod := t->>'m';
    select coalesce(array_agg(id order by created_at), '{{}}') into mem from profiles where active and role = 'member' and team = mod;
    anyp := coalesce(mem[1]::text, 'super');
    -- claimed samples: one copy per login of that team; not-claimed samples: one shared copy
    for i in 1 .. (case when (t->>'c')::boolean then coalesce(array_length(mem, 1), 0) else 1 end) loop
      m := case when (t->>'c')::boolean then mem[i] else null end;
      tm := case when array_length(trk, 1) > 0 then trk[1 + (k % array_length(trk, 1))] else null end;
      seq := seq + 1; k := k + 1;
      txt := t->>'data';
      txt := replace(txt, '"@OWNER@"', coalesce(to_json(m::text)::text, 'null'));
      txt := replace(txt, '"@ANY@"', to_json(anyp)::text);
      txt := replace(txt, '"@TOWNER@"', coalesce(to_json(tm::text)::text, 'null'));
      txt := replace(txt, '"@TBY@"', to_json(coalesce(tm::text, 'super'))::text);
      txt := replace(txt, '@ID@', 'LD-' || seq);
      txt := replace(txt, '@LR@', 'LR-' || (seq - 650000));
      -- brokers on this load, in order of first use, become the approved broker masters
      select coalesce(array_agg(tok order by pos), '{{}}') into toks from (
        select r.m[1] tok, min(r.ord) pos from regexp_matches(txt, '"(@B[0-9]@)"', 'g') with ordinality as r(m, ord) group by r.m[1]) s;
      for j in 1 .. coalesce(array_length(toks, 1), 0) loop
        txt := replace(txt, '"' || toks[j] || '"', to_json(coalesce(brk[1 + ((j - 1) % greatest(array_length(brk, 1), 1))], 'none'))::text);
      end loop;
      if t->>'base' is not null then txt := _shift_dates(txt, current_date - (t->>'base')::date); end if;
      d := txt::jsonb || '{{"sample": true}}'::jsonb;
      -- fewer approved brokers than the sample uses: keep each broker once on the load
      if mod = 'placement' and jsonb_typeof(d->'placement'->'brokers') = 'array' then
        d := jsonb_set(d, '{{placement,brokers}}', (select coalesce(jsonb_agg(e order by o), '[]'::jsonb) from (
          select distinct on (e->>'id') e, o from jsonb_array_elements(d->'placement'->'brokers') with ordinality x(e, o) order by e->>'id', o) z));
      end if;
      insert into loads (stage, team, shipper_name, lane, placement_owner, tracking_owner, ap_owner, data)
      values (t->>'stage', t->>'team', t->>'shipper', t->>'lane',
              case when mod = 'placement' then m end,
              case when mod = 'tracking' then m when mod = 'ap' then tm end,
              case when mod = 'ap' then m end,
              d);
      n := n + 1;
    end loop;
  end loop;
  return n || ' sample loads added';
end $fn$;

revoke all on function public.seed_sample_loads() from public, anon;
grant execute on function public.seed_sample_loads() to authenticated;

select public.seed_sample_loads();
"""
OUT.write_text(sql)
print(OUT, len(sql), 'templates', len(tpl), {m: sum(1 for r in rows if r[0] == m) for m in ('placement', 'tracking', 'ap')})
