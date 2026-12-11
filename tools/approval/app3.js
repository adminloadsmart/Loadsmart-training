/* ---------- Post as Shipper ---------- */
function postStepper(cur) {
  return '<section class="rounded-xl border border-border bg-card px-7 py-5"><ol class="flex items-center">' + ['Shipper', 'Load', 'Posted'].map((s, i) => {
    const n = i + 1, done = n < cur, on = n === cur;
    return '<li class="flex flex-1 items-center last:flex-none"><div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-semibold ring-2 ' + (done ? 'bg-success text-success-foreground ring-success' : on ? 'bg-card text-primary ring-primary' : 'bg-card text-muted-foreground ring-border') + '">' + (done ? I('check', 'h-4 w-4') : n) + '</span><span class="text-[15px] ' + (done || on ? 'font-semibold text-foreground' : 'text-muted-foreground') + '">' + s + '</span></div>' +
      (n < 3 ? '<span aria-hidden="true" class="mx-4 h-0.5 flex-1 ' + (done ? 'bg-success' : 'bg-border') + '"></span>' : '') + '</li>';
  }).join('') + '</ol></section>';
}
function postShell(body) { return shell('post-pick', 'Post as Shipper', 'Loadsmart Admin Console · Post a load on behalf of a shipper', '<div class="flex flex-col gap-5 pb-16">' + body + '</div>'); }
/* Approved shippers only (#20). Training: Super Admin's shipper master; local: shippers approved in this page. */
function approvedShippers() {
  if (S.shippers) return S.shippers.filter(s => s.status === 'approved');
  return S.apps.filter(a => a.stage === 'live').map(a => ({ key: a.id, name: a.company, city: a.city, gstin: a.gstin, advance_pct: a.billing.advance, salesperson: a.referral ? a.referral.by : '' }));
}
function shipperBy(name) { return approvedShippers().find(s => s.name === name); }
function pickScreen() {
  const q = UI.pickQ.trim().toLowerCase();
  const all = approvedShippers();
  const list = all.filter(s => !q || (s.name + ' ' + (s.city || '') + ' ' + (s.gstin || '')).toLowerCase().includes(q));
  const sel = UI.pickSel ? shipperBy(UI.pickSel) : null;
  const open = UI.pop === 'pickShipper';
  const opts = list.length ? list.map(s => '<button type="button" data-act="pickShipper" data-arg="' + esc(s.name) + '" class="flex w-full items-center justify-between gap-4 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-muted"><span class="min-w-0"><span class="block text-[14px] font-semibold text-foreground">' + esc(s.name) + '</span><span class="block truncate text-[12px] text-muted-foreground">' + esc([s.city, s.gstin].filter(Boolean).join(' · ')) + '</span></span>' + (UI.pickSel === s.name ? I('check', 'h-4 w-4 text-primary') : '') + '</button>').join('')
    : '<p class="px-3 py-3 text-[13px] text-muted-foreground">' + (all.length ? 'No approved shipper matches “' + esc(UI.pickQ) + '”.' : 'No approved shippers yet. Approve one in the Verification queue first.') + '</p>';
  return postShell(postStepper(1) +
    '<section class="rounded-xl border border-border bg-card px-7 py-6"><h2 class="' + C.h2 + '">Shipper</h2><p class="mt-1 text-[14px] text-muted-foreground">The load is posted as theirs. Only approved shippers are listed.</p>' +
    '<div class="relative mt-4" data-pop="pickShipper">' + I('search', 'pointer-events-none absolute left-3.5 top-[22px] z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground') +
    '<input id="pick-q" placeholder="Search an approved shipper by name, city or GSTIN" aria-label="Search approved shipper" role="combobox" aria-expanded="' + open + '" autocomplete="off" class="' + C.input + ' pl-10" value="' + esc(UI.pickQ) + '" data-in="pickQ" data-act="openPick" data-focusopen="pickShipper">' +
    (open ? '<div class="' + C.pop + '">' + opts + '</div>' : '') + '</div>' +
    (sel ? '<div class="mt-4 flex items-center justify-between gap-4 rounded-xl border border-primary bg-primary/5 px-4 py-3.5 ring-2 ring-primary/25"><span class="min-w-0"><span class="block text-[15px] font-semibold text-foreground">' + esc(sel.name) + '</span><span class="block truncate text-[13px] text-muted-foreground">' + esc([sel.city, sel.gstin].filter(Boolean).join(' · ')) + '</span></span>' + pill('green', 'Approved') + '</div>' : '') +
    '</section>' +
    '<div class="flex flex-wrap items-center justify-end gap-4">' + (sel ? '<p class="text-[13px] text-muted-foreground">Posting for <span class="font-semibold text-foreground">' + esc(sel.name) + '</span></p>' : '<p class="text-[13px] text-muted-foreground">Search and pick an approved shipper to post for.</p>') +
    '<button type="button" ' + (sel ? 'data-act="pickContinue" class="h-11 rounded-lg px-6 text-[15px] font-semibold transition-colors bg-primary text-primary-foreground hover:opacity-90"' : 'disabled class="h-11 rounded-lg px-6 text-[15px] font-semibold transition-colors cursor-not-allowed bg-primary/35 text-primary-foreground"') + '>Continue</button></div>');
}

/* ---- the load form ---- */
function newTruck(body) { return body ? { body: body, tonnes: null, length: null, step: 2 } : { body: null, tonnes: null, length: null, step: 1 }; }
function advFrom(p) { const n = parseInt(p, 10); if (!(n > 0 && n <= 100)) return { adv: '80%', advOther: '' }; return ['70', '80', '90', '100'].includes(String(n)) ? { adv: n + '%', advOther: '' } : { adv: 'Other', advOther: String(n) }; }
function newForm(shipper) {
  const sp = shipperBy(shipper) || {};
  const a = advFrom(sp.advance_pct);
  return { shipper: shipper, shipperKey: sp.key || null, title: '', customer: null, custQ: '', pickup: null, pickQ: '', drop: null, dropQ: '', pickupAt: null, dropMode: 'Deliver by', deliverBy: null, appt: null, apptEnd: '',
    commodity: '', comQ: '', packaging: '', weight: '', trucks: 1, truck: newTruck(), alts: [], odc: false, priceMode: 'Set a target', price: '', basis: 'Per trip', advYes: 'Yes', adv: a.adv, advOther: a.advOther, balanceBy: 'Shipper', notes: [], note: '', tried: false, extra: [] };
}
function F() { return UI.form; }
/* Points: the shipper's saved locations first, then the sample loading point master. */
function ptFrom(l, group) { return { name: l.name, door: l.door || '', area: l.area || '', city: l.city || '', state: l.state || '', pin: l.pin || '', contact_name: l.contact_name || '', phone: l.phone || '', line: l.line || [l.door, l.area, l.city].filter(Boolean).join(', ') + (l.pin ? ' ' + l.pin : ''), group: group, key: l.key }; }
function savedPoints(f) { return S.locations.filter(l => l.shipper_key === f.shipperKey || l.shipper_name === f.shipper).map(l => ptFrom(l, 'Saved for ' + f.shipper)).concat(f.extra.map(l => ptFrom(l, 'Added on this load'))); }
function loadingPoints(f) { const sp = shipperBy(f.shipper) || {}; return savedPoints(f).concat(LOADING_POINTS.slice().sort((x, y) => (y.city === sp.city) - (x.city === sp.city)).map(p => ptFrom(p, 'Loading point master'))); }
function dropPoints(f) { const cust = f.customer ? CUSTOMERS.find(c => c.name === f.customer) : null; return (cust ? cust.points.map(p => ptFrom(p, f.customer)) : []).concat(savedPoints(f)).concat(CUSTOMERS.filter(c => !cust || c !== cust).map(c => ptFrom(c.points[0], c.name))).concat(LOADING_POINTS.slice(0, 2).map(p => ptFrom(p, 'Your locations'))); }
function pointBy(f, name, which) { return (which === 'pickup' ? loadingPoints(f) : dropPoints(f)).find(p => p.name === name); }
function truckDone(t) { return !!(t.body && t.tonnes && t.length); }
function truckText(t) { return truckDone(t) ? t.body + ' · ' + t.tonnes + ' · ' + t.length : 'Not set'; }
function checks(f) {
  const now = Date.now();
  const pickupOk = f.pickupAt && f.pickupAt >= now + 3 * H - 60000;
  const dropOk = f.dropMode === 'Deliver by' ? (!f.deliverBy || (f.pickupAt && f.deliverBy > f.pickupAt)) : (!f.appt || (f.pickupAt && f.appt > f.pickupAt && f.apptEnd));
  const sec1 = !!(f.pickup && f.drop && f.pickup !== f.drop && pickupOk && dropOk);
  const sec2 = !!(f.commodity && f.packaging && Number(f.trucks) >= 1 && truckDone(f.truck) && f.alts.every(truckDone));
  const advPct = f.adv === 'Other' ? Number(f.advOther) : parseInt(f.adv, 10);
  const advOk = f.advYes === 'No' || (advPct > 0 && advPct <= 100);
  const sec4 = !!((f.priceMode === 'Ask for quotes' || Number(f.price) > 0) && advOk);
  return { pickupOk: pickupOk, dropOk: dropOk, sec1: sec1, sec2: sec2, sec3: true, sec4: sec4, title: true, advPct: advPct, done: [sec1, sec2, true, sec4].filter(Boolean).length, ready: sec1 && sec2 && sec4 };
}
function secHead(n, done, title, sub, last) {
  return '<span aria-hidden="true" class="absolute left-[24px] top-7 z-10 flex size-8 items-center justify-center rounded-full border text-[13px] font-semibold ' + (done ? 'border-success bg-success/10 text-success' : 'border-border bg-card text-foreground') + '">' + (done ? I('check', 'size-4') : n) + '</span>' +
    (last ? '' : '<span aria-hidden="true" class="absolute bottom-0 left-[39px] top-[60px] w-px ' + (done ? 'bg-success/60' : 'bg-border') + '"></span>') +
    '<h3 class="font-poppins text-[20px] font-semibold text-foreground">' + title + '</h3>' + (sub ? '<p class="mt-1 text-[13px] text-muted-foreground">' + sub + '</p>' : '');
}
function combo(id, label, ph, q, value, items, pickAct, badge, opts) {
  const open = UI.pop === id;
  const shown = q && q !== value ? items.filter(it => (it.label + ' ' + (it.sub || '')).toLowerCase().includes(q.toLowerCase())) : items;
  let list = '', lastG = null;
  if (opts && opts.addNew) list += '<button type="button" data-act="addAddr" data-arg="' + id + '" class="' + C.popItem + '"><span class="text-[14px] font-medium text-primary">+ Add a new address' + (q && q !== value ? ' for “' + esc(q) + '”' : '') + '</span><span class="text-[12px] text-muted-foreground">Needs the area or the pin code — a city alone is not enough</span></button>';
  shown.forEach(it => {
    if (it.group && it.group !== lastG) { list += '<p class="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">' + esc(it.group) + '</p>'; lastG = it.group; }
    list += '<button type="button" data-act="' + pickAct + '" data-arg="' + esc(it.arg) + '" class="' + C.popItem + '"><span class="text-[14px] font-medium text-foreground">' + esc(it.label) + '</span>' + (it.sub ? '<span class="text-[12px] text-muted-foreground">' + esc(it.sub) + '</span>' : '') + '</button>';
  });
  if (opts && opts.allowNew && q && q !== value && !items.some(it => it.label.toLowerCase() === q.toLowerCase())) list += '<button type="button" data-act="' + pickAct + '" data-arg="' + esc(q) + '" class="' + C.popItem + '"><span class="text-[14px] font-medium text-primary">Use “' + esc(q) + '” as a new ' + opts.allowNew + '</span><span class="text-[12px] text-muted-foreground">Saved to the shipper’s masters</span></button>';
  if (!shown.length && !(opts && opts.allowNew)) list += '<p class="px-3 py-3 text-[13px] text-muted-foreground">' + (opts && opts.empty || 'No match') + '</p>';
  const h = opts && opts.h || 'h-12';
  return '<div class="relative" data-pop="' + id + '">' + (badge || '') + '<div class="relative"><input id="' + id + '" class="' + C.fInput + ' cursor-pointer pr-9 ' + h + (badge ? ' pl-12' : '') + '" aria-label="' + esc(label) + '" role="combobox" aria-expanded="' + open + '" autocomplete="off" placeholder="' + esc(ph) + '" value="' + esc(q) + '" data-act="openCombo" data-arg="' + id + '" data-in="combo" data-combo="' + id + '" data-focusopen="' + id + '">' +
    '<button type="button" tabindex="-1" aria-hidden="true" data-act="toggleCombo" data-arg="' + id + '" class="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center justify-center disabled:pointer-events-none">' + I('chevron-down', 'size-4 text-muted-foreground') + '</button></div>' +
    (open ? '<div class="' + C.pop + '">' + list + '</div>' : '') + '</div>';
}
/* Reporting and slot times come in 30-minute steps (decided). */
const SLOTS = Array.from({ length: 48 }, (_, i) => pad(Math.floor(i / 2)) + ':' + (i % 2 ? '30' : '00'));
function slotSelect(id, key, val) {
  return '<div class="relative"><select id="' + id + '" class="' + C.input + ' appearance-none pr-10" data-in="' + key + '">' + SLOTS.map(s => '<option value="' + s + '"' + (s === val ? ' selected' : '') + '>' + tm(new Date('2000-01-01T' + s)) + '</option>').join('') + '</select>' + I('chevron-down', 'pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground') + '</div>';
}
function dateField(id, label, req, value, ph, help, err) {
  const open = UI.pop === id;
  const v = value ? (id === 'appt' ? new Date(value).getDate() + ' ' + MON[new Date(value).getMonth()] + ', ' + tm(new Date(value)) + ' – ' + (F().apptEnd ? tm(new Date('2000-01-01T' + F().apptEnd)) : '…') : fShort(value)) : '';
  const t = UI.tmp;
  return '<div class="max-w-[300px]"><div class="flex min-w-0 flex-col gap-1.5"><label class="' + C.fLabel + '">' + label + (req ? C.req : '') + '</label><div class="relative" data-pop="' + id + '">' +
    '<div id="' + id + '" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="' + open + '" data-act="openDate" data-arg="' + id + '" class="relative flex h-12 cursor-pointer items-center rounded-[10px] border ' + (err ? 'border-destructive' : 'border-[#CBD5E1]') + ' bg-white py-2 pl-[43px] pr-9 outline-none transition-colors focus-visible:border-[#2B5CE6] aria-expanded:border-[#2B5CE6]">' + I('calendar', 'pointer-events-none absolute left-[15px] top-1/2 size-[18px] -translate-y-1/2 text-[#475569]') +
    '<span class="pointer-events-none truncate text-[14.5px] leading-[18px] ' + (v ? 'text-foreground' : 'text-[#64748B]') + '">' + esc(v || ph) + '</span>' +
    (value && !req ? '<button type="button" aria-label="Clear ' + esc(label) + '" data-act="clearDate" data-arg="' + id + '" class="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center text-muted-foreground hover:text-foreground">' + I('x', 'size-4') + '</button>' : '') + '</div>' +
    (open ? '<div role="dialog" aria-label="' + esc(label) + '" class="absolute left-0 top-full z-40 mt-2 w-[300px] rounded-xl border border-border bg-card p-4 shadow-lg"><div class="flex flex-col gap-3">' +
      '<div class="flex flex-wrap gap-2">' + [['Today', 0], ['Tomorrow', 1], ['Day after', 2]].map(q => '<button type="button" data-act="quickDate" data-arg="' + q[1] + '" class="' + C.chipOff + '">' + q[0] + '</button>').join('') + '</div>' +
      '<div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="' + id + '-d">Date</label><input id="' + id + '-d" type="date" class="' + C.input + '" value="' + esc(t.date || '') + '" data-in="tmp.date"></div>' +
      '<div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="' + id + '-t">' + (id === 'appt' ? 'Slot from' : 'Time') + '</label>' + slotSelect(id + '-t', 'tmp.time', t.time) + '</div>' +
      (id === 'appt' ? '<div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="appt-e">Slot to</label>' + slotSelect('appt-e', 'tmp.end', t.end) + '</div>' : '') +
      '<div class="flex justify-end gap-2"><button type="button" data-act="closePop" class="h-10 rounded-lg border border-border px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-muted">Cancel</button><button type="button" data-act="setDate" data-arg="' + id + '" class="h-10 rounded-lg bg-primary px-4 text-[14px] font-semibold text-primary-foreground transition-opacity hover:opacity-90">Done</button></div></div></div>' : '') +
    '</div><p class="text-[11.5px] ' + (err ? 'text-destructive' : 'text-muted-foreground') + '">' + esc(err || help) + '</p></div></div>';
}
function stepper3(label, n, cls, val) {
  return '<div class="flex min-w-0 flex-col gap-2.5"><label class="' + C.fLabel + '" for="' + n + '">' + label + (n === 'truck-count' ? C.req : '') + '</label><div class="flex h-11 items-center justify-between rounded-[10px] border border-[#CBD5E1] bg-white px-3.5">' +
    '<button type="button" aria-label="Decrease" data-act="dec" data-arg="' + n + '" class="text-[18px] leading-none text-[#334155] hover:text-foreground">−</button>' +
    '<input id="' + n + '" type="number" min="' + (n === 'truck-count' ? 1 : 0) + '" step="any" ' + (n === 'goods-weight' ? 'placeholder="Add"' : '') + ' class="w-14 bg-transparent text-center text-[14px] font-medium outline-none [appearance:textfield] placeholder:text-foreground [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" value="' + esc(val) + '" data-in="' + (n === 'truck-count' ? 'f.trucks' : 'f.weight') + '">' +
    '<button type="button" aria-label="Increase" data-act="inc" data-arg="' + n + '" class="text-[18px] leading-none text-[#334155] hover:text-foreground">+</button></div></div>';
}
function truckPicker(key, t) {
  const alt = key !== 'main';
  const stepBtn = (n, label, val) => {
    const enabled = (n === 1 && !alt) || (n === 2 && t.body) || (n === 3 && t.tonnes);
    const active = t.step === n;
    const done = !!val;
    const cls = active ? 'border-[#2B5CE6] bg-white ring-1 ring-[#2B5CE6]/30' : enabled ? 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]' : 'border-transparent bg-muted/50';
    const badge = active ? 'bg-[#2B5CE6] text-white' : done ? 'bg-success text-success-foreground' : 'bg-muted text-muted-foreground';
    return '<button type="button" ' + (enabled ? 'data-act="truckStep" data-arg="' + key + ':' + n + '"' : 'disabled' + (alt && n === 1 ? ' title="Every truck type on a load shares one body type"' : '')) + ' class="flex items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed ' + cls + '"><span class="flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ' + badge + '">' + (done && !active ? I('check', 'size-3') : n) + '</span><span class="min-w-0"><span class="block text-[11px] text-muted-foreground">' + label + '</span><span class="block truncate text-[13px] font-semibold">' + (val || 'Not set') + '</span></span></button>';
  };
  let panel = '';
  const opt = (arg, title, sub, on) => '<button type="button" aria-pressed="' + on + '" data-act="truckPick" data-arg="' + esc(key + ':' + arg) + '" class="min-w-0 rounded-[10px] border px-3 py-2 text-left transition-colors ' + (on ? C.optOn : C.optOff) + '"><span class="block truncate text-[13px] font-semibold">' + esc(title) + '</span><span class="mt-0.5 block truncate text-[11px] text-muted-foreground">' + esc(sub) + '</span></button>';
  if (t.step === 1) panel = '<div class="rounded-[10px] border border-border p-4"><div class="text-[14px] font-semibold">Which body?</div><p class="mt-1.5 text-[12.5px] text-muted-foreground">Single, multi and triple axle are the 32 ft containers. Every truck type on this load uses the same body.</p><div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">' + BODIES.map(b => opt(b.name, b.name, b.sub, t.body === b.name)).join('') + '</div></div>';
  if (t.step === 2) panel = '<div class="rounded-[10px] border border-border p-4"><div class="text-[14px] font-semibold">What GVW / passing?</div><p class="mt-1.5 text-[12.5px] text-muted-foreground">Gross vehicle weight the ' + esc(t.body.toLowerCase()) + ' truck is passed for, in tons.</p><div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">' + TONNES[t.body].map(x => opt(x[0], x[0], x[1], t.tonnes === x[0])).join('') + '</div></div>';
  if (t.step === 3) panel = '<div class="rounded-[10px] border border-border p-4"><div class="text-[14px] font-semibold">Which length?</div><p class="mt-1.5 text-[12.5px] text-muted-foreground">Deck or box length for ' + esc(t.body.toLowerCase() + ' · ' + t.tonnes) + '.</p><div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">' + ((LENGTHS[t.body] || {})[t.tonnes] || ['32 ft']).map(x => opt(x, x, t.body, t.length === x)).join('') + '</div></div>';
  return '<div class="flex flex-col gap-3"><div class="grid grid-cols-3 gap-2">' + stepBtn(1, 'Body', t.body) + stepBtn(2, 'GVW / Passing (tons)', t.tonnes) + stepBtn(3, 'Length', t.length) + '</div>' + panel + '</div>';
}
/* Mock of the pin code lookup (India Post): an area fills its pin, a pin fills area, city and state. */
const PINS = {
  '600058': ['Ambattur Industrial Estate', 'Chennai', 'Tamil Nadu'], '600032': ['Guindy Industrial Estate', 'Chennai', 'Tamil Nadu'], '602105': ['SIPCOT Sriperumbudur', 'Sriperumbudur', 'Tamil Nadu'],
  '641004': ['Peelamedu', 'Coimbatore', 'Tamil Nadu'], '635126': ['SIPCOT Hosur', 'Hosur', 'Tamil Nadu'], '160002': ['Industrial Area Phase 2', 'Chandigarh', 'Chandigarh'], '160017': ['Sector 17', 'Chandigarh', 'Chandigarh'],
  '141010': ['Focal Point', 'Ludhiana', 'Punjab'], '141014': ['Dhandari Kalan', 'Ludhiana', 'Punjab'], '143005': ['GT Road', 'Amritsar', 'Punjab'], '160059': ['Phase 3B2', 'Mohali', 'Punjab'],
  '122015': ['Udyog Vihar', 'Gurugram', 'Haryana'], '124103': ['Jhajjar Industrial Area', 'Jhajjar', 'Haryana'], '400001': ['Fort', 'Mumbai', 'Maharashtra'], '411026': ['Bhosari MIDC', 'Pune', 'Maharashtra'],
  '410501': ['Chakan MIDC', 'Pune', 'Maharashtra'], '440016': ['Hingna MIDC', 'Nagpur', 'Maharashtra'], '402309': ['Mahad MIDC', 'Mahad', 'Maharashtra'], '410301': ['Khandala', 'Khandala', 'Maharashtra'],
  '560058': ['Peenya Industrial Area', 'Bengaluru', 'Karnataka'], '560066': ['Whitefield', 'Bengaluru', 'Karnataka'], '382213': ['Changodar', 'Ahmedabad', 'Gujarat'], '382445': ['Vatva GIDC', 'Ahmedabad', 'Gujarat'],
  '302013': ['VKI Area', 'Jaipur', 'Rajasthan'], '342003': ['Basni Industrial Area', 'Jodhpur', 'Rajasthan'], '313003': ['Madri Industrial Area', 'Udaipur', 'Rajasthan'], '682504': ['Vallarpadam', 'Kochi', 'Kerala'],
  '110020': ['Okhla Industrial Area', 'New Delhi', 'Delhi'], '201301': ['Sector 63', 'Noida', 'Uttar Pradesh'], '700088': ['Taratala', 'Kolkata', 'West Bengal'], '500018': ['Sanathnagar', 'Hyderabad', 'Telangana'], '456331': ['Birlagram', 'Nagda', 'Madhya Pradesh']
};
function pinOfArea(area) { const a = String(area || '').trim().toLowerCase(); if (a.length < 3) return null; const hit = Object.keys(PINS).find(p => PINS[p][0].toLowerCase() === a) || Object.keys(PINS).find(p => PINS[p][0].toLowerCase().includes(a)); return hit || null; }
const CITY_NAMES = Object.keys(PINS).map(p => PINS[p][1].toLowerCase());
function formScreen() {
  const f = F(), k = checks(f), tried = f.tried;
  const lpItems = loadingPoints(f).map(p => ({ label: p.name, sub: p.line, arg: p.name, group: p.group }));
  const dpItems = dropPoints(f).map(p => ({ label: p.name, sub: p.line, arg: p.name, group: p.group }));
  const custItems = CUSTOMERS.map(c => ({ label: c.name, sub: c.code + ' · ' + c.points[0].city, arg: c.name }));
  const now = Date.now();
  const pickErr = f.pickupAt && !k.pickupOk ? 'Market fleet: at least 3 hours after you post. Earliest is ' + fShort(now + 3 * H) + '.' : (tried && !f.pickupAt ? 'Pick the date and time.' : '');
  const dropErr = !k.dropOk ? (f.dropMode === 'Deliver by' ? 'Must be after pickup.' : (!f.apptEnd ? 'Add the slot end time.' : 'Must be after pickup.')) : '';
  const recent = CUSTOMERS.slice(0, 4);
  const left = [];
  if (!k.sec1) left.push('where and When');
  if (!k.sec2) left.push('cargo and Truck');
  if (!k.sec4) left.push('price');
  const leftTxt = left.length ? 'Complete ' + (left.length > 1 ? left.slice(0, -1).join(', ') + ' and ' + left[left.length - 1] : left[0]) + ' to post load.' : 'Posts to ' + f.shipper + '’s loads, tagged “Posted by Loadsmart”.';
  const secLeft = 4 - k.done;

  const s0 = '<div class="flex flex-col gap-4 rounded-t-[14px] bg-muted/40 px-7 py-6"><div class="grid gap-4 sm:grid-cols-[1fr_minmax(0,360px)] sm:items-start"><div><h3 class="font-poppins text-[17px] font-semibold">Who is this load for?</h3><p class="mt-1 text-[14px] text-muted-foreground">Optional. Indent needs a customer with a contract.</p></div>' +
    '<div class="flex w-full flex-col gap-1.5"><label class="text-xs font-semibold text-muted-foreground flex items-center gap-1" for="load-title"><span>Load title</span><span class="font-normal">(optional)</span></label><input class="' + C.fInput + ' [&::-webkit-calendar-picker-indicator]:cursor-pointer h-12 bg-white' + '' + '" id="load-title" maxlength="100" placeholder="e.g. Steel coils to Pune plant" value="' + esc(f.title) + '" data-in="f.title">' + '' + '</div></div>' +
    '<div class="relative" data-pop="cust"><div class="flex h-12 w-full items-center gap-2 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-muted-foreground">' + I('search', 'size-4 shrink-0') + '<input id="cust-q" type="text" aria-label="Who is this load for?" placeholder="Search customer by name or code" autocomplete="off" class="w-full bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted-foreground" value="' + esc(f.custQ) + '" data-act="openCombo" data-arg="cust" data-in="combo" data-combo="cust" data-focusopen="cust">' +
    (f.customer ? '<button type="button" aria-label="Clear customer" data-act="clearCust" class="shrink-0 text-muted-foreground hover:text-foreground">' + I('x', 'size-4') + '</button>' : '') + '</div>' +
    (UI.pop === 'cust' ? '<div class="' + C.pop + '">' + (custItems.filter(c => !f.custQ || f.custQ === f.customer || (c.label + ' ' + c.sub).toLowerCase().includes(f.custQ.toLowerCase())).map(c => '<button type="button" data-act="pickCust" data-arg="' + esc(c.arg) + '" class="' + C.popItem + '"><span class="text-[14px] font-medium text-foreground">' + esc(c.label) + '</span><span class="text-[12px] text-muted-foreground">' + esc(c.sub) + '</span></button>').join('') || '<p class="px-3 py-3 text-[13px] text-muted-foreground">No customer matches. Customers come from the shipper’s customer master.</p>') + '</div>' : '') + '</div>' +
    '<div class="flex flex-wrap items-center gap-2"><span class="text-[12px] font-semibold text-foreground">Recent</span>' + recent.map(c => '<button type="button" aria-pressed="' + (f.customer === c.name) + '" data-act="pickCust" data-arg="' + esc(c.name) + '" class="' + (f.customer === c.name ? C.chipOn : C.chipOff) + '">' + esc(c.name) + '</button>').join('') + '</div></div>';

  const badgeA = '<span aria-hidden="true" class="pointer-events-none absolute left-3.5 top-1/2 z-10 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[11px] font-bold bg-[#0B1B3F] text-white">A</span>';
  const badgeB = '<span aria-hidden="true" class="pointer-events-none absolute left-3.5 top-1/2 z-10 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[11px] font-bold border-2 border-[#0B1B3F] bg-white text-[#0B1B3F]">B</span>';
  const pickupP = f.pickup ? pointBy(f, f.pickup, 'pickup') : null;
  const dropP = f.drop ? dropPoints(f).find(p => p.name === f.drop) : null;
  const s1 = '<section class="relative border-t border-border py-7 pl-[76px] pr-7 first:border-t-0">' + secHead(1, k.sec1, 'Where and When') + '<div class="mt-5 flex flex-col gap-5">' +
    '<div class="flex flex-col gap-2.5"><label class="' + C.fLabel + '">Pickup' + C.req + '</label>' + combo('pickup', 'Pickup', 'Search a loading point', f.pickQ, f.pickup, lpItems, 'pickPickup', badgeA, { addNew: true, empty: 'No loading point matches. New addresses are added in the shipper’s loading point master.' }) +
    (pickupP ? '<p class="text-[12px] text-muted-foreground">' + esc(pickupP.line) + '</p>' : (tried && !f.pickup ? '<p class="' + C.err + '">Pick the loading point.</p>' : '')) +
    '<div class="flex flex-wrap items-center gap-2"><span class="text-[12px] font-semibold text-muted-foreground">' + esc(loadingPoints(f)[0].group) + '</span>' + loadingPoints(f).filter((p, i, l) => p.group === l[0].group).slice(0, 3).map(p => '<button type="button" aria-pressed="' + (f.pickup === p.name) + '" data-act="pickPickup" data-arg="' + esc(p.name) + '" class="' + (f.pickup === p.name ? C.chipOn : C.chipOff) + '">' + esc(p.name) + '</button>').join('') + '</div></div>' +
    '<div class="flex flex-col gap-2.5"><label class="' + C.fLabel + '">Drop' + C.req + '</label>' + combo('drop', 'Drop', 'Search a delivery point', f.dropQ, f.drop, dpItems, 'pickDrop', badgeB, { addNew: true, empty: 'No delivery point matches.' }) +
    (dropP ? '<p class="text-[12px] text-muted-foreground">' + esc(dropP.line) + '</p>' : (tried && !f.drop ? '<p class="' + C.err + '">Pick the delivery point.</p>' : '')) +
    (f.pickup && f.drop && f.pickup === f.drop ? '<p class="' + C.err + '">Pickup and drop are the same place.</p>' : '') +
    '<div class="flex flex-wrap items-center gap-2"><span class="text-[12px] font-semibold text-muted-foreground">' + (f.customer ? esc(f.customer) : 'Your locations') + '</span>' + (f.customer ? CUSTOMERS.find(c => c.name === f.customer).points : LOADING_POINTS.slice(0, 2)).map(p => '<button type="button" aria-pressed="' + (f.drop === p.name) + '" data-act="pickDrop" data-arg="' + esc(p.name) + '" class="' + (f.drop === p.name ? C.chipOn : C.chipOff) + '">' + esc(p.name) + '</button>').join('') + '</div></div>' +
    '<div class="flex flex-col gap-6">' + dateField('pickupAt', 'Pickup date and time', true, f.pickupAt, 'Pick date and time', 'Market fleet: at least 3 hours after you post.', pickErr) +
    '<div class="flex flex-col gap-3"><label class="' + C.fLabel + '">Drop timing</label>' + seg('Drop timing', ['Deliver by', 'Appointment'], f.dropMode, 'dropMode') +
    (f.dropMode === 'Deliver by' ? dateField('deliverBy', 'Deliver by', false, f.deliverBy, 'No deadline', 'Optional. Must be after pickup.', f.deliverBy ? dropErr : '')
      : dateField('appt', 'Appointment slot', false, f.appt, 'No slot', 'Optional. The unloading point’s booked slot.', f.appt ? dropErr : '')) + '</div></div></div></section>';

  const pkOpen = UI.pop === 'packaging';
  const s2 = '<section class="relative border-t border-border py-7 pl-[76px] pr-7 first:border-t-0">' + secHead(2, k.sec2, 'Cargo and Truck') + '<div class="mt-5 flex flex-col gap-5">' +
    '<div class="grid items-end gap-3 sm:grid-cols-[1.6fr_1.4fr_1fr_1fr]"><div class="flex flex-col gap-2.5"><label class="' + C.fLabel + '">Commodity' + C.req + '</label>' + combo('commodity', 'Commodity', 'Search commodity', f.comQ, f.commodity, COMMODITIES.map(c => ({ label: c, arg: c })), 'pickCommodity', '', { allowNew: 'commodity', h: 'h-11' }) + '</div>' +
    '<div class="flex flex-col gap-2.5"><label class="' + C.fLabel + '">Packaging' + C.req + '</label><div class="relative" data-pop="packaging"><button type="button" role="combobox" aria-expanded="' + pkOpen + '" data-act="toggleCombo" data-arg="packaging" ' + (f.packaging ? '' : 'data-placeholder=""') + ' class="flex w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background cursor-pointer data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 shrink-0 h-11" aria-label="Packaging"><span style="pointer-events:none">' + esc(f.packaging || 'Pick packaging') + '</span>' + I('chevron-down', 'h-4 w-4 opacity-50') + '</button>' +
    (pkOpen ? '<div class="' + C.pop + '">' + PACKAGING.map(p => '<button type="button" data-act="pickPackaging" data-arg="' + esc(p) + '" class="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[14px] transition-colors hover:bg-muted">' + esc(p) + (f.packaging === p ? I('check', 'h-4 w-4 text-primary') : '') + '</button>').join('') + '</div>' : '') + '</div></div>' +
    stepper3('Total goods weight (T)', 'goods-weight', '', f.weight) + stepper3('Trucks', 'truck-count', '', f.trucks) + '</div>' +
    '<div class="flex flex-col gap-2.5"><label class="' + C.fLabel + '">Truck type' + C.req + '</label>' + truckPicker('main', f.truck) + '</div>' +
    '<div class="flex flex-col gap-3"><label class="' + C.fLabel + '">Also accept</label>' +
    f.alts.map((t, i) => '<div class="flex items-start gap-3"><div class="min-w-0 flex-1">' + truckPicker(String(i), t) + '</div><button type="button" aria-label="Remove truck type" data-act="removeAlt" data-arg="' + i + '" class="mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">' + I('trash-2', 'h-4 w-4') + '</button></div>').join('') +
    (f.alts.length < 3 ? (f.truck.body ? '<button type="button" data-act="addAlt" class="w-fit text-[13px] font-semibold text-[#1E46B8] hover:underline">+ Add another ' + esc(f.truck.body.toLowerCase()) + ' truck type</button>' : '<p class="text-[12px] text-muted-foreground">Pick the body first. Other truck types on this load use the same body.</p>') : '') + '</div>' +
    '<label class="flex w-fit cursor-pointer items-center gap-3 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-3 text-[14px] text-foreground"><input id="odc" type="checkbox" class="h-4 w-4" data-in="f.odc"' + (f.odc ? ' checked' : '') + '>ODC / Overweight / Over-height</label></div></section>';

  const s3 = '<section class="relative border-t border-border py-7 pl-[76px] pr-7 first:border-t-0">' + secHead(3, true, 'How it Moves<span class="ml-1 text-destructive" aria-hidden="true">*</span>', 'This decides who gets the requirement.') + '<div class="mt-5 flex flex-col gap-5">' +
    '<div role="radiogroup" aria-label="How it Moves" class="grid overflow-hidden rounded-[10px] border border-border sm:grid-cols-3">' +
    '<button type="button" role="radio" aria-checked="true" class="flex flex-col items-start gap-2 border-border p-4 text-left transition-colors sm:border-l sm:first:border-l-0 bg-[#EEF3FE]"><div class="flex items-center gap-2 text-[14px] font-semibold text-[#1E46B8]">' + I('users', 'size-4') + 'Market fleet</div><p class="text-[12.5px] leading-5 text-muted-foreground">Loadsmart and the transporters quote. You pick one.</p></button>' +
    '<button type="button" role="radio" aria-checked="false" disabled title="Not available when Loadsmart posts" class="flex flex-col items-start gap-2 border-border p-4 text-left transition-colors sm:border-l sm:first:border-l-0 bg-card hover:bg-muted/40"><div class="flex items-center gap-2 text-[14px] font-semibold text-foreground">' + I('package', 'size-4') + 'Indent</div><p class="text-[12.5px] leading-5 text-muted-foreground">Straight to a contracted transporter at the agreed rate.</p></button>' +
    '<button type="button" role="radio" aria-checked="false" disabled title="Not available when Loadsmart posts" class="flex flex-col items-start gap-2 border-border p-4 text-left transition-colors sm:border-l sm:first:border-l-0 bg-card hover:bg-muted/40"><div class="flex items-center gap-2 text-[14px] font-semibold text-foreground">' + I('truck', 'size-4') + 'Own fleet</div><p class="text-[12.5px] leading-5 text-muted-foreground">One of the shipper\'s trucks. Nothing goes out to the market.</p></button></div>' +
    '<div class="rounded-[10px] border border-border"><div class="flex items-center justify-between px-4 py-3.5"><span class="text-[14px] font-semibold">Who gets it</span><span class="text-[12px] text-muted-foreground">Loadsmart only</span></div>' +
    '<div class="flex items-center gap-3 border-t border-border px-4 py-3"><span class="flex size-9 items-center justify-center rounded-full bg-[#0B1B3F] text-[12px] font-bold text-white">L</span><div class="min-w-0 flex-1"><div class="text-[13.5px] font-semibold">Loadsmart</div><div class="text-[11.5px] text-muted-foreground">Always included. Sends the shipper one best bid at a time.</div></div><span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset bg-green-200 text-green-800 ring-green-300 px-3 py-1.5 text-[11.5px]">Always included</span>' + I('lock', 'size-4 text-muted-foreground') + '</div>' +
    '<p class="border-t border-border bg-muted/30 px-4 py-3 text-[12.5px] text-muted-foreground">Loadsmart sources the carrier and sends back one best bid. Other transporters are not added for admin posting.</p></div></div></section>';

  const advOpts = [['70%', '30% on delivery'], ['80%', '20% on delivery'], ['90%', '10% on delivery'], ['100%', '0% on delivery'], ['Other', 'Own %']];
  const s4 = '<section class="relative border-t border-border py-7 pl-[76px] pr-7 first:border-t-0">' + secHead(4, k.sec4, 'Price and Payment') + '<div class="mt-5 flex flex-col gap-5">' +
    '<div class="flex flex-col gap-2.5"><label class="' + C.fLabel + '">Price' + C.req + '</label>' + seg('Price', ['Set a target', 'Ask for quotes'], f.priceMode, 'priceMode') + '</div>' +
    (f.priceMode === 'Set a target' ? '<div class="flex flex-col gap-2"><div class="flex flex-wrap items-center gap-3"><div class="flex h-12 w-full max-w-[420px] items-center gap-2 rounded-[10px] border ' + (tried && !(Number(f.price) > 0) ? 'border-destructive' : 'border-[#CBD5E1]') + ' bg-white px-3.5 sm:w-[420px]"><span class="text-[16px] font-semibold">₹</span><input id="target-price" type="number" min="0" aria-label="Target price" class="w-full bg-transparent text-[14px] outline-none" value="' + esc(f.price) + '" data-in="f.price"><span class="whitespace-nowrap text-[13px] text-muted-foreground">' + (f.basis === 'Per trip' ? 'a trip' : 'a tonne') + '</span></div>' + seg('Price basis', ['Per trip', 'Per tonne'], f.basis, 'basis') + '</div>' +
      (f.basis === 'Per tonne' && Number(f.price) > 0 && Number(f.weight) > 0 ? '<p class="text-[12px] text-foreground">≈ ' + inr(Math.round(f.price * f.weight)) + ' a trip for ' + f.weight + ' T</p>' : '') +
      '<p class="text-[11.5px] text-muted-foreground">The target price is never shared in the message.</p></div>'
      : '<p class="text-[12.5px] text-muted-foreground">Placement collects broker rates and sends the shipper one best bid at a time.</p>') +
    '<div class="flex flex-col gap-2.5"><div class="flex flex-wrap items-center gap-4"><label class="' + C.fLabel + '">Advance before loading' + C.req + '</label>' + seg('Advance before loading', ['Yes', 'No'], f.advYes, 'advYes') + '</div>' +
    (f.advYes === 'Yes' ? '<div class="grid grid-cols-2 gap-2 sm:grid-cols-5">' + advOpts.map(o => '<button type="button" aria-pressed="' + (f.adv === o[0]) + '" data-act="adv" data-arg="' + o[0] + '" class="rounded-[10px] border px-3.5 py-3 text-left transition-colors ' + (f.adv === o[0] ? C.optOn : C.optOff) + '"><span class="block text-[14px] font-semibold">' + o[0] + '</span><span class="mt-0.5 block text-[11.5px] text-muted-foreground">' + (o[0] === 'Other' && Number(f.advOther) > 0 && Number(f.advOther) <= 100 ? (100 - f.advOther) + '% on delivery' : o[1]) + '</span></button>').join('') + '</div>' +
      (f.adv === 'Other' ? '<div class="flex max-w-[220px] flex-col gap-1.5"><div class="relative"><input id="adv-other" inputmode="decimal" placeholder="e.g. 85" aria-label="Own advance percentage" class="' + C.input + ' pr-10" value="' + esc(f.advOther) + '" data-in="f.advOther"><span class="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[14px] font-semibold text-muted-foreground">%</span></div>' + (f.advOther && !(k.advPct > 0 && k.advPct <= 100) ? '<p class="' + C.err + '">Between 1 and 100.</p>' : '') + '</div>' : '') : '') + '</div>' +
    '<div class="flex flex-wrap items-center gap-4"><label class="' + C.fLabel + '">Balance paid by' + C.req + '</label>' + seg('Balance paid by', ['Shipper', 'Consignee'], f.balanceBy, 'balanceBy') + '</div></div></section>';

  const s5 = '<section class="relative border-t border-border py-7 pl-[76px] pr-7 first:border-t-0"><span aria-hidden="true" class="absolute left-[24px] top-7 z-10 flex size-8 items-center justify-center rounded-full border text-[13px] font-semibold border-border bg-card text-foreground">+</span><h3 class="font-poppins text-[20px] font-semibold text-foreground">Note for Transporters</h3><p class="mt-1 text-[13px] text-muted-foreground">Added to the message that goes out.</p><div class="mt-5 flex flex-col gap-5">' +
    '<div class="flex flex-wrap gap-2">' + NOTE_CHIPS.map(n => '<button type="button" aria-pressed="' + f.notes.includes(n) + '" data-act="noteChip" data-arg="' + esc(n) + '" class="' + (f.notes.includes(n) ? C.chipOn : C.chipOff) + '">' + esc(n) + '</button>').join('') + '</div>' +
    '<div class="flex flex-col gap-2"><label class="' + C.fLabel + '" for="note">Your note</label><textarea id="note" class="flex w-full border px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm min-h-[96px] rounded-[10px] border-[#CBD5E1] bg-white" maxlength="300" rows="4" aria-label="Your note" data-in="f.note">' + esc(f.note) + '</textarea><p class="text-[11.5px] text-muted-foreground">' + f.note.length + ' of 300</p></div></div></section>';

  const set = v => v ? 'font-bold text-white' : 'font-normal text-[#7D8BA6]';
  const dd = (label, v) => '<div class="min-w-0"><dt class="text-[11px] leading-[13px] text-[#8391AA]">' + label + '</dt><dd class="mt-[5px] truncate text-[13px] leading-[16px] ' + set(v) + '">' + esc(v || 'Not set') + '</dd></div>';
  const allTrucks = [f.truck].concat(f.alts);
  const truckV = truckDone(f.truck) ? truckText(f.truck) + (f.alts.filter(truckDone).length ? ' +' + f.alts.filter(truckDone).length : '') : '';
  const bodyV = (f.truck.body || 'Body not set') + ', ' + f.trucks + ' truck' + (Number(f.trucks) === 1 ? '' : 's');
  const dropV = f.dropMode === 'Deliver by' ? (f.deliverBy ? fShort(f.deliverBy) : '') : (f.appt ? fShort(f.appt) : '');
  const priceV = f.priceMode === 'Ask for quotes' ? 'Ask for quotes' : (Number(f.price) > 0 ? inr(f.price) + (f.basis === 'Per tonne' ? ' / t' : '') : '');
  const advV = f.advYes === 'No' ? 'No advance before loading' : (k.advPct > 0 && k.advPct <= 100 ? k.advPct + '% advance before loading' : 'Advance not set');
  const preview = '<div class="flex min-w-0 flex-col gap-[14px] lg:sticky lg:top-6"><section aria-label="Load preview" class="relative rounded-[14px] bg-[#0B1A33] px-4 pb-[21px] pt-[22px] sm:px-[22px]"><div class="flex h-5 items-center justify-between gap-3"><p class="truncate text-[11px] font-bold uppercase leading-[13px] text-[#AAB6CC]">Load preview</p><span class="flex h-5 items-center rounded-[6px] bg-[#1E2E4F] px-2 text-[11px] font-bold leading-[13px] text-[#DCE4F5]">Market fleet</span></div>' +
    '<div class="mt-[18px] grid grid-cols-[minmax(0,1fr)_48px_minmax(0,1fr)] gap-x-[10px] sm:grid-cols-[minmax(0,1fr)_60px_minmax(0,1fr)] lg:grid-cols-[130px_60px_130px]"><div class="min-w-0"><p class="truncate font-poppins text-[18px] font-semibold leading-[24px] text-white sm:text-[22px] sm:leading-[28px]">' + esc(pickupP ? pickupP.city : 'Pickup') + '</p><p class="mt-[2px] line-clamp-2 text-[11.5px] leading-[16px] text-[#AAB6CC]">' + esc(pickupP ? pickupP.area + ' · ' + pickupP.pin : 'Add pickup') + '</p></div>' +
    '<div class="flex flex-col items-center pt-4" aria-hidden="true">' + I('truck', 'size-[22px] text-[#7FA2FF]') + '<span class="mt-1 w-full border-t-2 border-[#3A4E78]"></span></div>' +
    '<div class="min-w-0 text-right"><p class="truncate font-poppins text-[18px] font-semibold leading-[24px] text-white sm:text-[22px] sm:leading-[28px]">' + esc(dropP ? dropP.city : 'Drop') + '</p><p class="mt-[2px] line-clamp-2 text-[11.5px] leading-[16px] text-[#AAB6CC]">' + esc(dropP ? dropP.area + ' · ' + dropP.pin : 'Add drop') + '</p></div></div>' +
    '<dl class="mt-[19px] grid grid-cols-2 gap-x-3 gap-y-3 lg:grid-cols-[178px_minmax(0,1fr)] lg:gap-x-0">' + dd('Pickup', f.pickupAt ? fShort(f.pickupAt) : '') + dd(f.dropMode === 'Deliver by' ? 'Deliver by' : 'Appointment', dropV) + dd('Truck', truckV) +
    '<div class="min-w-0"><dt class="text-[11px] leading-[13px] text-[#8391AA]">Body and trucks</dt><dd class="mt-[5px] truncate text-[13px] leading-[16px] font-bold text-white">' + esc(bodyV) + '</dd></div>' +
    dd('Cargo', f.commodity ? f.commodity + (f.packaging ? ' · ' + f.packaging : '') : '') + dd('Weight', Number(f.weight) > 0 ? f.weight + ' T' : '') + '</dl>' +
    '<div class="relative -mx-4 mt-[6px] h-5 sm:-mx-[22px]" aria-hidden="true"><span class="absolute inset-x-0 top-[9px] border-t-2 border-[#2A3B5C]"></span><span class="absolute -left-[10px] top-0 size-5 rounded-full bg-[#F4F6FB]"></span><span class="absolute -right-[10px] top-0 size-5 rounded-full bg-[#F4F6FB]"></span></div>' +
    '<div class="mt-3"><p class="text-[11px] leading-[13px] text-[#8391AA]">' + (f.priceMode === 'Ask for quotes' ? 'Freight' : 'Target freight') + '</p><p class="mt-1 truncate font-poppins text-[26px] font-semibold leading-[34px] text-white sm:text-[32px] sm:leading-[41px]">' + esc(priceV || 'Not set') + '</p><p class="text-[12px] leading-[15px] text-[#AAB6CC]">' + esc(advV) + '</p></div>' +
    '<div class="mt-[22px]"><div class="flex items-center justify-between gap-3"><p class="text-[11px] leading-[13px] text-[#8391AA]">Goes to</p><button type="button" data-act="seeMessage" class="text-[12px] font-bold leading-[15px] text-[#9DB8FF] hover:underline">See message</button></div><div class="mt-[7px] flex flex-wrap gap-[6px]"><span class="flex h-[30px] max-w-full items-center gap-[6px] rounded-full bg-[#132544] py-1 pl-1 pr-[10px] text-[12px] leading-[15px] text-[#DCE4F5]"><span class="flex size-[22px] shrink-0 items-center justify-center rounded-full font-poppins text-[10px] font-semibold text-white bg-[#2B5CE6]">L</span><span class="truncate">Loadsmart</span></span></div></div>' +
    '<div class="mt-[18px] h-[6px] overflow-hidden rounded-full bg-[#1E2E4F]" role="progressbar" aria-valuemin="0" aria-valuemax="4" aria-valuenow="' + k.done + '" aria-label="sections done"><div class="h-full rounded-full bg-[#22C3A6] transition-[width]" style="width:' + (k.done * 25) + '%"></div></div><p class="mt-[10px] text-[11.5px] leading-[14px] text-[#AAB6CC]">' + k.done + ' of 4 sections done</p></section>' +
    '<div class="rounded-[12px] border border-[#E2E8F0] bg-white px-[14px] pb-[14px] pt-[17px]"><div class="font-poppins text-[15px] font-semibold leading-[20px] text-[#0F172A]">' + (k.ready ? 'Ready to post' : secLeft ? secLeft + ' section' + (secLeft > 1 ? 's' : '') + ' left' : 'Add a load title') + '</div><p class="mt-[3px] text-[12.5px] leading-[18px] text-[#475569]">' + esc(leftTxt) + '</p>' +
    '<button class="inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none px-5 shrink-0 mt-[10px] h-[54px] w-full rounded-[10px] border border-[#E8590C] bg-[#E8590C] font-poppins text-[17px] font-semibold leading-[24px] text-white hover:bg-[#E8590C]/90 ' + (k.ready ? '' : 'opacity-50') + ' sm:text-[19px]" type="button" data-act="postLoad">Post load</button></div></div>';

  return postShell(postStepper(2) + '<div class="flex items-center justify-between gap-4"><button type="button" data-act="formBack" class="' + C.btnOutline + '">' + I('arrow-left', 'h-4 w-4') + 'Back</button><p class="text-[14px] text-muted-foreground">Posting for <span class="font-semibold text-foreground">' + esc(f.shipper) + '</span></p></div>' +
    '<div class="flex flex-col gap-4"><div class="grid w-full grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_384px] lg:items-start lg:gap-x-7"><div class="@container min-w-0 rounded-[14px] border border-[#E2E8F0] bg-white">' + s0 + s1 + s2 + s3 + s4 + s5 + '</div>' + preview + '</div></div>');
}
function messageModal() {
  const f = F(); const k = checks(f);
  const p = f.pickup ? pointBy(f, f.pickup, 'pickup') : null;
  const d = f.drop ? pointBy(f, f.drop, 'drop') : null;
  const line = (ic, label, v) => '<p class="text-[14px] leading-6 text-foreground">' + ic + ' <span class="font-semibold">' + label + ':</span> ' + (v ? esc(v) : '<span class="text-muted-foreground">not set</span>') + '</p>';
  const trucks = [f.truck].concat(f.alts).filter(truckDone).map(truckText).join(' or ');
  const note = f.notes.concat(f.note.trim() ? [f.note.trim()] : []).join(' · ');
  const body = '<div class="rounded-xl bg-green-50 px-4 py-3.5 ring-1 ring-inset ring-green-200"><p class="text-[14px] font-semibold text-foreground">🚚 Rate request · Loadsmart</p><div class="mt-2 flex flex-col">' +
    line('📍', 'From', p ? p.area + ', ' + p.city + ' ' + p.pin : '') + line('🏁', 'To', d ? d.area + ', ' + d.city + ' ' + d.pin : '') +
    line('🚛', 'Truck', trucks ? trucks + (Number(f.trucks) > 1 ? ' × ' + f.trucks : '') : '') + line('🕘', 'Reporting', f.pickupAt ? fShort(f.pickupAt) : '') +
    (f.dropMode === 'Deliver by' && f.deliverBy ? line('📅', 'Deliver by', fShort(f.deliverBy)) : '') + (f.dropMode === 'Appointment' && f.appt ? line('📅', 'Unloading slot', fShort(f.appt) + (f.apptEnd ? ' – ' + tm(new Date('2000-01-01T' + f.apptEnd)) : '')) : '') +
    line('📦', 'Goods', f.commodity ? f.commodity + (f.packaging ? ' · ' + f.packaging : '') : '') + (f.odc ? line('⚠️', 'ODC', 'Over-dimensional / overweight / over-height') : '') + (note ? line('🗒️', 'Note', note) : '') +
    '</div><p class="mt-2 text-right text-[11px] text-muted-foreground">' + tm(new Date()) + '</p></div>' +
    '<div class="mt-2 grid grid-cols-2 gap-2"><span class="flex h-10 items-center justify-center rounded-lg border border-border bg-card text-[14px] font-semibold text-primary">Give rate</span><span class="flex h-10 items-center justify-center rounded-lg border border-border bg-card text-[14px] font-semibold text-primary">Reject</span></div>' +
    '<ul class="mt-5 flex flex-col gap-1.5 text-[13px] text-muted-foreground"><li>• No price, advance or weight goes in the message.</li><li>• From and To show area, city and pin only.</li><li>• Placement sends it to matched brokers once the load is posted.</li></ul>';
  return modalShell('Message that goes out', 'WhatsApp rate request to brokers, as it reads right now.', body, '<button type="button" data-act="closeModal" class="h-11 rounded-lg border border-border px-6 text-[15px] font-medium text-foreground transition-colors hover:bg-muted">Close</button>');
}
function postedScreen() {
  const l = S.loads.find(x => x.id === UI.lastLoad) || S.loads[0];
  return postShell(postStepper(3) + '<section class="rounded-xl border border-border bg-card flex flex-col items-center px-7 py-16 text-center"><span class="flex h-16 w-16 items-center justify-center rounded-full bg-success/15">' + I('check', 'h-8 w-8 text-success') + '</span>' +
    '<h2 class="mt-5 font-poppins text-[24px] font-bold text-foreground">The load is posted</h2><p class="mt-2 max-w-[460px] text-[15px] text-muted-foreground">' + esc(l.id) + ' is on ' + esc(l.shipper) + '\'s loads, tagged "Posted by Loadsmart". It is in Placement\'s New loads; Loadsmart sources a carrier and sends back one best bid.</p>' +
    '<div class="mt-7 flex flex-wrap justify-center gap-3"><button type="button" data-act="postAnother" data-arg="' + esc(l.shipper) + '" class="' + C.btnPrimary + '">Post another for ' + esc(l.shipper) + '</button><button type="button" data-act="openLoads" data-arg="' + esc(l.shipper) + '" class="' + C.btnGhost + '">Open in their loads</button></div></section>');
}
function loadsDrawer(shipper) {
  const list = S.loads.filter(l => l.shipper === shipper).sort((a, b) => b.created - a.created);
  return '<div class="fixed inset-0 z-50 flex justify-end bg-foreground/40" data-act="modalBg"><aside role="dialog" aria-modal="true" aria-label="' + esc(shipper) + ' loads" class="flex h-full w-full max-w-[760px] flex-col overflow-y-auto bg-background shadow-xl">' +
    '<div class="flex items-start justify-between gap-4 border-b border-border bg-card px-7 py-5"><div><h2 class="font-poppins text-[19px] font-semibold text-foreground">' + esc(shipper) + ' · My Loads</h2><p class="mt-0.5 text-[14px] text-muted-foreground">What the shipper sees in their account. Loads you posted carry the tag.</p></div><button type="button" aria-label="Close" data-act="closeModal" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted">' + I('x', 'h-4 w-4') + '</button></div>' +
    '<div class="px-7 py-6"><section class="overflow-hidden rounded-xl border border-border bg-card"><table class="w-full border-collapse text-left"><thead><tr class="border-b border-border bg-[hsl(var(--head-table))]">' + ['Load', 'Created', 'Truck', 'Stage'].map(h => '<th scope="col" class="px-5 py-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">' + h + '</th>').join('') + '</tr></thead><tbody>' +
    (list.length ? list.map(l => '<tr class="border-b border-border last:border-0 ' + (l.id === UI.lastLoad ? 'bg-primary/5' : '') + '"><td class="px-5 py-4"><p class="text-[15px] font-semibold text-foreground">' + esc(l.title) + '</p><p class="text-[13px] text-muted-foreground">' + esc(l.from) + ' → ' + esc(l.to) + ' · ' + esc(l.id) + '</p><span class="mt-1.5 inline-flex rounded-md bg-primary/10 px-2 py-0.5 text-[12px] font-semibold text-primary">Posted by Loadsmart</span></td><td class="px-5 py-4 text-[14px] text-foreground">' + fDT(l.created) + '</td><td class="px-5 py-4 text-[14px] text-foreground">' + esc(l.truck) + (l.trucks > 1 ? ' × ' + l.trucks : '') + '</td><td class="px-5 py-4">' + pill('blue', l.stage || 'Created') + '</td></tr>').join('')
      : '<tr><td colspan="4" class="px-5 py-12 text-center text-[14px] text-muted-foreground">No loads yet.</td></tr>') +
    '</tbody></table></section></div></aside></div>';
}
function addrModal() {
  const m = UI.modal, e = m.err || {};
  const inp = (k, label, extra, half) => '<div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="ad-' + k + '">' + label + '</label><input id="ad-' + k + '" class="' + C.input + (e[k] ? ' border-destructive' : '') + '" ' + (extra || '') + ' value="' + esc(m[k] || '') + '" data-in="m.' + k + '">' + (e[k] ? '<p class="' + C.err + '">' + esc(e[k]) + '</p>' : '') + '</div>';
  const hint = m.pin && /^\d{6}$/.test(m.pin) ? (PINS[m.pin] ? 'Pin ' + m.pin + ' is ' + PINS[m.pin].join(', ') + '.' : 'Pin ' + m.pin + ' is not in the lookup — add the city and state.') : (m.area && pinOfArea(m.area) ? 'Pin code for ' + PINS[pinOfArea(m.area)][0] + ' is ' + pinOfArea(m.area) + ' — it fills in when you save.' : '');
  return modalShell(m.which === 'pickup' ? 'New loading point' : 'New delivery point', 'Saved for ' + esc(F().shipper) + ', so it shows next time. Give the area or the pin code — a city alone is not enough.',
    '<div class="flex flex-col gap-4">' + inp('name', 'Name (optional)', 'placeholder="e.g. A.J.Exports"') + inp('door', 'Building, plot or gate', 'placeholder="e.g. Plot 22"') +
    '<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">' + inp('area', 'Area', 'placeholder="e.g. Ambattur Industrial Estate"') + inp('pin', 'Pin code', 'inputmode="numeric" maxlength="6" placeholder="6 digits"') + inp('city', 'City') + inp('state', 'State') + inp('contact_name', 'Contact at site (optional)') + inp('phone', 'Contact mobile (optional)', 'inputmode="tel"') + '</div>' +
    (hint ? '<p class="rounded-lg bg-primary/5 px-4 py-3 text-[13px] text-foreground">' + esc(hint) + '</p>' : '') + '</div>',
    cancelBtn + goBtn('Save address', 'doAddr', true), true);
}
