/* ---------- routes ---------- */
const HASH = { approvals: 'approvals', approval: () => 'approval-' + UI.appId, pick: 'post-pick', form: 'post-load', posted: 'post-posted' };
function go(r) { const h = typeof HASH[r] === 'function' ? HASH[r]() : HASH[r]; if (location.hash.slice(1) === h) route(); else location.hash = h; }
function renderChrome() { /* no prototype bar in this build */ }

/* ---------- render ---------- */
let lastKey = '';
function screenHTML() {
  if (UI.route === 'approval') return detailScreen();
  if (UI.route === 'pick') return pickScreen();
  if (UI.route === 'form') return formScreen();
  if (UI.route === 'posted') return postedScreen();
  return approvalsScreen();
}
function overlayHTML() {
  if (UI.drawer) return loadsDrawer(UI.drawer);
  if (!UI.modal) return '';
  if (UI.modal.type === 'message') return messageModal();
  if (UI.modal.type === 'addr') return addrModal();
  return approvalModal(UI.modal);
}
function render() {
  const main = document.getElementById('main');
  const sc = main ? main.scrollTop : 0;
  const dlg = document.querySelector('[role=dialog].overflow-y-auto');
  const dsc = dlg ? dlg.scrollTop : 0;
  const ae = document.activeElement, fid = ae && ae.id;
  let s1 = null, s2 = null;
  try { s1 = ae.selectionStart; s2 = ae.selectionEnd; } catch (e) { /* not a text field */ }
  const key = UI.route + (UI.route === 'approval' ? UI.appId : '');
  document.getElementById('root').innerHTML = screenHTML();
  document.getElementById('overlay').innerHTML = overlayHTML();
  renderChrome();
  const m2 = document.getElementById('main');
  if (m2) m2.scrollTop = key === lastKey ? sc : 0;
  const d2 = document.querySelector('[role=dialog].overflow-y-auto');
  if (d2) d2.scrollTop = dsc;
  lastKey = key;
  if (UI.scrollPop) { UI.scrollPop = false; const pp = document.querySelector('[data-pop="' + UI.pop + '"] [role=dialog]'); if (pp) pp.scrollIntoView({ block: 'nearest' }); }
  if (fid) {
    const el = document.getElementById(fid);
    if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); try { if (s1 != null) el.setSelectionRange(s1, s2); } catch (e) { /* number/date inputs */ } }
  }
}
function renderToast() {
  const t = UI.toast, host = document.getElementById('toast');
  host.innerHTML = t ? '<div role="status" class="xp-toast flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-4 shadow-lg"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full ' + (t.kind === 'err' ? 'bg-destructive/10 text-destructive' : 'bg-success/15 text-success') + '">' + I(t.kind === 'err' ? 'triangle-alert' : 'check', 'h-4 w-4') + '</span><p class="text-[14px] font-medium text-foreground">' + esc(t.text) + '</p></div>' : '';
}
function route() {
  const h = location.hash.slice(1) || 'approvals';
  if (h.indexOf('approval-') === 0) { UI.route = 'approval'; const id = h.slice(9); if (app(id)) UI.appId = id; }
  else if (h === 'post-pick') UI.route = 'pick';
  else if (h === 'post-load') { UI.route = 'form'; if (!UI.form) { const s = UI.pickSel || 'As logistics'; UI.form = newForm(s); UI.pickSel = s; } }
  else if (h === 'post-posted') UI.route = 'posted';
  else UI.route = 'approvals';
  UI.pop = null; UI.modal = null; UI.drawer = false;
  render();
}

/* ---------- actions ---------- */
function cur() { return app(UI.appId); }
function tomorrowAt(hh) { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(hh, 0, 0, 0); return d.getTime(); }
function truckOf(key) { return key === 'main' ? F().truck : F().alts[+key]; }
const COMBO_Q = { pickup: 'pickQ', drop: 'dropQ', commodity: 'comQ', cust: 'custQ' };
const COMBO_V = { pickup: 'pickup', drop: 'drop', commodity: 'commodity', cust: 'customer' };
function fillPin(m, soft) { const p = PINS[m.pin]; if (!p) return; if (!m.area) m.area = p[0]; if (!m.city || !soft) m.city = m.city || p[1]; if (!m.state) m.state = p[2]; }
function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

const ACT = {
  bell() { UI.pop = UI.pop === 'bell' ? null : 'bell'; if (UI.pop) S.seen = allLog().length; },
  range(r) { UI.range = +r; UI.custom = null; },
  customOpen() { UI.pop = UI.pop === 'custom' ? null : 'custom'; UI.tmp = UI.custom ? Object.assign({}, UI.custom) : { from: '', to: '' }; },
  customClear() { UI.custom = null; UI.pop = null; },
  customApply() { if (!UI.tmp.from && !UI.tmp.to) { toast('Pick at least one date', 'err'); return; } UI.custom = { from: UI.tmp.from, to: UI.tmp.to }; UI.pop = null; },
  tab(t) { UI.tab = t; },
  open(id) { UI.appId = id; go('approval'); return 'nav'; },
  copy(v, el) { try { navigator.clipboard.writeText(v); } catch (e) { /* clipboard blocked */ } toast(el.dataset.label + ' copied'); return 'skip'; },

  claim() { const a = cur(); a.claimedBy = ME; a.auto = false; logIt(ME + ' claimed ' + a.company); toast('Claimed — ' + a.company + ' is in My Shippers'); },
  reMenu() { UI.pop = UI.pop === 'reMenu' ? null : 'reMenu'; },
  reassign() { UI.pop = null; UI.modal = { type: 'reassign', pick: null }; },
  assignMe() { const a = cur(); a.claimedBy = ME; a.auto = false; UI.pop = null; logIt(a.company + ' reassigned to ' + ME); toast('Assigned to you'); },
  release() { const a = cur(); logIt(a.claimedBy + ' released ' + a.company + ' to New Shippers'); a.claimedBy = null; UI.pop = null; toast('Released to New Shippers'); },
  mPick(v) { UI.modal.pick = v; },
  doReassign() { const a = cur(); a.claimedBy = UI.modal.pick; a.auto = false; logIt(a.company + ' reassigned to ' + a.claimedBy); toast('Assigned to ' + a.claimedBy); UI.modal = null; },

  docValid(i) { const d = cur().docs[+i]; d.state = 'valid'; d.reason = null; },
  docInvalid(i) { const d = cur().docs[+i]; const known = INVALID_REASONS.includes(d.reason); UI.modal = { type: 'invalid', doc: +i, pick: d.reason ? (known ? d.reason : 'Other') : null, note: d.reason && !known ? d.reason : '' }; },
  doInvalid() { const m = UI.modal, d = cur().docs[m.doc]; d.state = 'invalid'; d.reason = m.pick === 'Other' ? m.note.trim() : m.pick; UI.modal = null; },
  viewDoc(i) { UI.modal = { type: 'doc', doc: +i }; },
  replace() { UI.modal = { type: 'replace' }; },
  doReplace() { const a = cur(); const inv = a.docs.filter(d => d.state === 'invalid'); inv.forEach(d => { d.state = 'requested'; }); a.stage = 'reupload'; a.requestedAt = Date.now(); logIt(a.company + ' asked to replace ' + inv.map(d => d.name).join(', ')); UI.modal = null; toast('Request sent on WhatsApp and in-app'); },
  remind() { const a = cur(); logIt('Reminder sent to ' + a.name + ' (' + a.company + ') to replace documents'); toast('Reminder sent to ' + a.name + ' on WhatsApp'); },
  onlineDone() { const a = cur(); a.onlineDone = true; a.t[2] = Date.now(); logIt(ME + ' completed document verification for ' + a.company); toast('Document verification completed — handover unlocked'); },
  handover() { const a = cur(); const same = AGENTS.find(g => g.city === a.city); const d = toLocalInput(tomorrowAt(10)); UI.modal = { type: 'handover', pick: a.agent || (same ? same.name : ''), date: d.date, note: '' }; },
  doHandover() { const a = cur(), m = UI.modal; const again = a.stage === 'source'; a.agent = m.pick; a.visitOn = fromLocal(m.date, '10:00'); a.t[3] = Date.now(); a.physical = null; a.stage = 'physical'; logIt(a.company + (again ? ' sent for another visit with ' : ' handed over to ') + m.pick + ' for Physical KYC'); UI.modal = null; toast('Handed over to ' + m.pick); },
  physical() { UI.modal = { type: 'physical', pick: null, note: '', photo: false }; },
  doPhysical() { const a = cur(), m = UI.modal; a.physical = { result: m.pick, remarks: m.note.trim(), at: Date.now() }; a.t[4] = Date.now(); a.stage = 'source'; logIt(a.agent + ' ' + (m.pick === 'Passed' ? 'passed' : 'failed') + ' Physical KYC for ' + a.company); UI.modal = null; toast('Field report sent back to ' + a.claimedBy); },
  acceptReport() { const a = cur(); a.t[5] = Date.now(); a.stage = 'final'; logIt(a.claimedBy + ' accepted the field report for ' + a.company); toast('Field report accepted — final approval is open'); },
  toDecision() { const el = document.getElementById('decision'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return 'skip'; },
  pod(v) { const a = cur(); a.billing.pod = v; delete a.err.pod; },
  upload() { UI.modal = { type: 'upload' }; const a = cur(); a.docs.forEach((d, i) => { if (d.state === 'requested') UI.modal['d' + i] = true; }); },
  doUpload() { const a = cur(), m = UI.modal, n = Date.now(), names = []; a.docs.forEach((d, i) => { if (d.state === 'requested' && m['d' + i]) { d.state = 'reuploaded'; d.at = n; d.reason = null; names.push(d.name); } }); if (!a.docs.some(d => d.state === 'requested')) a.stage = 'desk'; logIt(ME + ' uploaded the replacement ' + names.join(', ') + ' sent by ' + a.name); UI.modal = null; toast('Uploaded — review it again'); },
  hold() { UI.modal = { type: 'hold', pick: null, note: '' }; },
  doHold() { const a = cur(), m = UI.modal; a.prev = a.stage; a.stage = 'hold'; a.holdReason = { reason: m.pick === 'Other' ? m.note.trim() : m.pick, note: m.pick === 'Other' ? '' : m.note.trim(), by: ME, at: Date.now() }; logIt(a.company + ' put on hold — ' + a.holdReason.reason); UI.modal = null; toast('Put on hold'); },
  resume() { const a = cur(); a.stage = a.prev || 'desk'; a.prev = null; a.holdReason = null; logIt(a.company + ' resumed from hold'); toast('Resumed'); },
  deny() { UI.modal = { type: 'deny', pick: null, note: '' }; },
  doDeny() { const a = cur(), m = UI.modal; a.deniedStep = stepNow(a); a.prev = null; a.holdReason = null; a.denyReason = { reason: m.pick === 'Other' ? m.note.trim() : m.pick, note: m.pick === 'Other' ? '' : m.note.trim(), at: Date.now() }; a.stage = 'denied'; logIt('Platform access denied to ' + a.company + ' — ' + a.denyReason.reason); UI.modal = null; toast('Platform access denied', 'err'); if (DATA && a.masterKey) DATA.master(a, 'rejected'); },
  reopen() { const a = cur(); a.stage = 'desk'; a.onlineDone = false; a.agent = null; a.physical = null; a.denyReason = null; a.t = { 1: a.t[1] }; logIt(a.company + ' reopened for verification'); toast('Reopened — back at Document verification'); if (DATA && a.masterKey) DATA.master(a, 'awaiting'); },
  approve() {
    const a = cur(), c = a.accounts, bl = a.billing, e = {};
    if (!/^\d{1,3}$/.test(String(bl.advance).trim()) || Number(bl.advance) > 100) e.advance = String(bl.advance).trim() ? 'Numbers only, 0 to 100.' : 'Add the shipper advance.';
    if (!bl.balance) e.balance = 'Pick the balance terms.';
    if (!bl.pod) e.pod = 'Pick POD Image or Original POD.';
    if (!String(bl.loading).trim()) e.loading = 'Add the loading charges, even “will not pay”.';
    if (!String(bl.unloading).trim()) e.unloading = 'Add the unloading charges, even “will not pay”.';
    if (c.phone.trim() && !/^[6-9]\d{9}$/.test(c.phone.replace(/\D/g, ''))) e.phone = 'Enter a 10-digit mobile number, or leave it blank.';
    if (c.email.trim() && !emailOk(c.email.trim())) e.email = 'Enter a valid email, or leave it blank.';
    a.err = e;
    if (Object.keys(e).length) { toast('Fill the required details under Added by Loadsmart', 'err'); const el = document.getElementById(e.phone || e.email ? 'ac-name' : 'billing'); if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); return; }
    UI.modal = { type: 'approve' };
  },
  doApprove() { const a = cur(); const n = Date.now(); a.stage = 'live'; a.liveAt = n; a.t[6] = n; a.t[7] = n; logIt(a.company + ' approved by ' + a.claimedBy + ' — platform access granted'); UI.modal = null; toast(a.company + ' is live'); if (DATA) DATA.master(a, 'approved'); },
  postFor() { const a = cur(); UI.pickSel = a.company; UI.form = newForm(a.company); go('form'); return 'nav'; },

  closeModal() { UI.modal = null; UI.drawer = false; },
  closePop() { UI.pop = null; },

  /* post as shipper */
  pickShipper(n) { UI.pickSel = n; UI.pickQ = n; UI.pop = null; },
  openPick() { UI.pop = 'pickShipper'; },
  pickContinue() { if (!UI.form || UI.form.shipper !== UI.pickSel) UI.form = newForm(UI.pickSel); go('form'); return 'nav'; },
  formBack() { UI.pickSel = F().shipper; go('pick'); return 'nav'; },
  openCombo(id) { UI.pop = id; },
  toggleCombo(id) { UI.pop = UI.pop === id ? null : id; if (UI.pop && COMBO_Q[id]) setTimeout(() => { const x = document.getElementById(id); if (x) x.focus(); }, 0); },
  pickPickup(n) { const f = F(); f.pickup = n; f.pickQ = n; UI.pop = null; },
  pickDrop(n) { const f = F(); f.drop = n; f.dropQ = n; UI.pop = null; },
  pickCust(n) { const f = F(); if (f.customer === n) { f.customer = null; f.custQ = ''; } else { f.customer = n; f.custQ = n; const c = CUSTOMERS.find(x => x.name === n); if (!f.drop) { f.drop = c.points[0].name; f.dropQ = f.drop; } } UI.pop = null; },
  clearCust() { const f = F(); f.customer = null; f.custQ = ''; },
  pickCommodity(n) { const f = F(); f.commodity = n; f.comQ = n; UI.pop = null; },
  pickPackaging(n) { F().packaging = n; UI.pop = null; },
  openDate(id) {
    if (UI.pop === id) { UI.pop = null; return; }
    const f = F(); UI.pop = id;
    const v = id === 'pickupAt' ? f.pickupAt : id === 'deliverBy' ? f.deliverBy : f.appt;
    const base = v || (id === 'pickupAt' ? tomorrowAt(10) : (f.pickupAt ? f.pickupAt + D : tomorrowAt(10) + D));
    const l = toLocalInput(base);
    UI.scrollPop = true;
    UI.tmp = { date: l.date, time: v ? l.time : (id === 'pickupAt' ? '10:00' : id === 'appt' ? '10:00' : '18:00'), end: f.apptEnd || '12:00' };
  },
  quickDate(n) { const d = new Date(); d.setDate(d.getDate() + +n); UI.tmp.date = toLocalInput(d.getTime()).date; },
  setDate(id) {
    const f = F(), ts = fromLocal(UI.tmp.date, UI.tmp.time);
    if (!ts) { toast('Pick a date', 'err'); return; }
    if (id === 'pickupAt') f.pickupAt = ts; else if (id === 'deliverBy') f.deliverBy = ts; else { f.appt = ts; f.apptEnd = UI.tmp.end; }
    UI.pop = null;
  },
  clearDate(id) { const f = F(); if (id === 'deliverBy') f.deliverBy = null; else { f.appt = null; f.apptEnd = ''; } UI.pop = null; },
  dropMode(v) { F().dropMode = v; },
  dec(n) { const f = F(); if (n === 'truck-count') f.trucks = Math.max(1, (parseInt(f.trucks, 10) || 1) - 1); else f.weight = String(Math.max(0, (Number(f.weight) || 0) - 1)); },
  inc(n) { const f = F(); if (n === 'truck-count') f.trucks = (parseInt(f.trucks, 10) || 0) + 1; else f.weight = String((Number(f.weight) || 0) + 1); },
  truckStep(arg) { const p = arg.split(':'), t = truckOf(p[0]), n = +p[1]; t.step = t.step === n ? 0 : n; },
  truckPick(arg) {
    const i = arg.indexOf(':'), t = truckOf(arg.slice(0, i)), v = arg.slice(i + 1);
    if (t.step === 1) { if (t.body !== v) { t.tonnes = null; t.length = null; F().alts.forEach(x => { x.body = v; x.tonnes = null; x.length = null; x.step = 2; }); } t.body = v; t.step = 2; }
    else if (t.step === 2) {
      t.tonnes = v; t.length = null;
      const ls = (LENGTHS[t.body] || {})[v] || ['32 ft'];
      if (ls.length === 1) { t.length = ls[0]; t.step = 0; } else t.step = 3;
    } else if (t.step === 3) { t.length = v; t.step = 0; }
  },
  addAlt() { const f = F(); if (f.truck.body) f.alts.push(newTruck(f.truck.body)); },
  removeAlt(i) { F().alts.splice(+i, 1); },
  priceMode(v) { F().priceMode = v; },
  basis(v) { F().basis = v; },
  advYes(v) { F().advYes = v; },
  adv(v) { F().adv = v; },
  balanceBy(v) { F().balanceBy = v; },
  noteChip(n) { const f = F(), i = f.notes.indexOf(n); if (i >= 0) f.notes.splice(i, 1); else f.notes.push(n); },
  seeMessage() { UI.modal = { type: 'message' }; },
  addAddr(id) { const f = F(), q = id === 'pickup' ? f.pickQ : f.dropQ, cur0 = id === 'pickup' ? f.pickup : f.drop; const typed = q && q !== cur0 ? q.trim() : ''; UI.pop = null; UI.modal = { type: 'addr', which: id, name: typed, door: '', area: '', city: '', state: '', pin: /^\d{6}$/.test(typed) ? typed : '', contact_name: '', phone: '', err: {} }; if (UI.modal.pin) { UI.modal.name = ''; fillPin(UI.modal); } },
  doAddr() {
    const m = UI.modal, f = F(), e = {};
    ['name', 'door', 'area', 'city', 'state', 'pin', 'contact_name', 'phone'].forEach(k => { m[k] = String(m[k] || '').trim(); });
    if (m.pin && !/^\d{6}$/.test(m.pin)) e.pin = 'A pin code is 6 digits.';
    if (m.area && CITY_NAMES.includes(m.area.toLowerCase()) && m.area.toLowerCase() === (m.city || m.area).toLowerCase()) e.area = 'That is a city. Add the area (locality) or the pin code.';
    if (!m.area && !m.pin) e.area = 'A city alone is not enough. Add the area or the pin code.';
    if (!e.area && !e.pin) {
      if (m.pin) fillPin(m);
      else { const p = pinOfArea(m.area); if (p) { m.pin = p; if (!m.city) m.city = PINS[p][1]; if (!m.state) m.state = PINS[p][2]; } else e.pin = 'We could not find this area. Add its pin code.'; }
    }
    if (!e.pin && !e.area && (!m.city || !m.state)) e.city = 'Add the city and state for this pin code.';
    if (m.phone && !/^[6-9]\d{9}$/.test(m.phone.replace(/\D/g, ''))) e.phone = 'A 10-digit mobile number, or leave it blank.';
    m.err = e;
    if (Object.keys(e).length) return;
    let name = m.name || m.area || m.city; const taken = n => loadingPoints(f).concat(dropPoints(f)).some(p => p.name === n);
    if (taken(name)) name = name + ' · ' + m.pin;
    const loc = { key: 'loc-' + Date.now().toString(36), shipper_key: f.shipperKey, shipper_name: f.shipper, name: name, door: m.door, area: m.area, city: m.city, state: m.state, pin: m.pin, contact_name: m.contact_name, phone: m.phone, line: '' };
    loc.line = [loc.door, loc.area, loc.city].filter(Boolean).join(', ') + ' ' + loc.pin;
    S.locations.push(loc);
    if (window.__DATA) window.__DATA.saveLocation(loc).catch(() => { S.locations = S.locations.filter(x => x !== loc); f.extra.push(loc); toast('Used on this load only — your team cannot save addresses yet', 'err'); render(); });
    if (m.which === 'pickup') { f.pickup = name; f.pickQ = name; } else { f.drop = name; f.dropQ = name; }
    UI.modal = null; toast('Address saved for ' + f.shipper);
  },
  postLoad() {
    const f = F(), k = checks(f);
    if (!k.ready) { f.tried = true; toast('Fill the highlighted parts to post', 'err'); return; }
    if (f.pickup === f.drop) { toast('Pickup and drop are the same place', 'err'); return; }
    if (DATA) {
      if (UI.posting) return 'skip';
      UI.posting = true; toast('Posting…');
      DATA.postLoad(f).then(row => {
        const b = row.data.base;
        S.loads.push({ id: row.load_ref, shipper: f.shipper, title: b.title, from: b.from.city, to: b.to.city, truck: b.ttype, trucks: b.trucks, created: Date.now(), stage: 'Created' });
        logIt(row.load_ref + ' posted for ' + f.shipper + ' — now in Placement\'s New loads');
        UI.lastLoad = row.load_ref; UI.form = null; UI.posting = false; go('posted');
      }).catch(e => { UI.posting = false; toast('Not posted: ' + (e.message || e), 'err'); });
      return 'skip';
    }
    const d = new Date();
    const id = 'LS-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + String(S.seq).padStart(4, '0');
    S.seq++;
    const p = pointBy(f, f.pickup, 'pickup'), q = pointBy(f, f.drop, 'drop');
    S.loads.push({ id: id, shipper: f.shipper, title: f.title.trim(), from: p.city, to: q.city, truck: truckText(f.truck), trucks: Number(f.trucks), created: Date.now(), price: f.priceMode === 'Ask for quotes' ? 'Ask for quotes' : inr(f.price) });
    logIt(id + ' posted for ' + f.shipper + ' — with Placement to source a carrier');
    UI.lastLoad = id; UI.form = null;
    go('posted'); return 'nav';
  },
  postAnother(s) { UI.pickSel = s; UI.form = newForm(s); go('form'); return 'nav'; },
  openLoads(s) { UI.drawer = s; if (DATA) DATA.loadsOf(s).then(l => { S.loads = S.loads.filter(x => x.shipper !== s).concat(l); render(); }).catch(e => toast(e.message, 'err')); }
};

/* ---------- training data layer (only when the page runs inside the training site) ---------- */
const TRAIN = !!(window.LS && window.LS.sb);
const DATA = TRAIN ? (function () {
  const sb = LS.sb;
  let profiles = [], saved = new Map(), busy = false, me = null, settings = {};
  const strip = a => { const c = Object.assign({}, a); delete c.err; delete c.id; return c; };
  const statusDb = a => a.stage === 'live' ? 'verified' : a.stage === 'denied' ? 'rejected' : a.stage === 'hold' ? 'on_hold' : 'pending';
  const profileId = name => (profiles.find(p => p.full_name === name) || {}).id || null;
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  function fromRow(r) { const a = mkApp(Object.assign({ docs: ['pending', 'pending'] }, r.data)); a.docs = r.data.docs || a.docs; a.id = r.id; a.err = {}; a.log = a.log || []; return a; }
  async function load() {
    const [pf, ob, ms] = await Promise.all([
      sb.from('profiles').select('id,full_name,team,role,active,mobile'),
      sb.from('onboarding').select('*').eq('kind', 'shipper').order('created_at'),
      sb.from('masters').select('type,key,data').in('type', ['shipper', 'location', 'settings'])
    ]);
    for (const r of [pf, ob, ms]) if (r.error) throw r.error;
    profiles = (pf.data || []).filter(p => p.active !== false);
    VERIFIERS = profiles.filter(p => p.team === 'approval' || p.role === 'super_admin').map(p => p.full_name);
    if (!VERIFIERS.includes(ME)) VERIFIERS.unshift(ME);
    const m = ms.data || [];
    S.shippers = m.filter(x => x.type === 'shipper').map(x => Object.assign({ key: x.key }, x.data));
    S.locations = m.filter(x => x.type === 'location').map(x => Object.assign({ key: x.key }, x.data));
    settings = (m.find(x => x.type === 'settings') || {}).data || {};
    return ob.data || [];
  }
  async function insertApp(a) {
    const { data, error } = await sb.from('onboarding').insert({ kind: 'shipper', name: a.company, data: strip(a), status: statusDb(a), owner: profileId(a.claimedBy) }).select().single();
    if (error) throw error; return data;
  }
  async function boot(p) {
    me = p; ME = p.full_name;
    let rows = await load();
    // First run: put the training applications in the queue.
    if (!rows.length) { for (const a of seedApps()) await insertApp(a); rows = await load(); }
    // Shippers Super Admin added as "Awaiting approval" come to this queue too.
    const known = new Set(rows.map(r => r.data.masterKey).filter(Boolean));
    for (const s of S.shippers.filter(x => x.status === 'awaiting' && !known.has(x.key))) {
      const sp = profiles.find(x => x.full_name === s.salesperson);
      await insertApp(mkApp({ company: s.name, gstLegal: String(s.name).toUpperCase(), name: s.contact_name || 'Not given', phone: s.mobile || '', email: s.email || '', city: s.city || '', fleet: false, gstin: s.gstin || '', address: s.billing_address || s.city || '', created: Date.now(), stage: 'desk', docs: ['pending', 'pending'], masterKey: s.key, referral: s.salesperson ? { code: 'Sales', by: s.salesperson, phone: sp && sp.mobile || '' } : null, t: { 1: Date.now() }, log: [{ at: Date.now(), text: s.name + ' added by Super Admin — waiting on the Approval team' }] }));
      rows = null;
    }
    if (!rows) rows = await load();
    apply(rows);
    sb.channel('approval-queue').on('postgres_changes', { event: '*', schema: 'public', table: 'onboarding' }, later)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'masters' }, later).subscribe();
    setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 15000);
    ['click', 'change', 'keyup'].forEach(ev => document.addEventListener(ev, soon, true));
    setInterval(flush, 4000);
    window.addEventListener('beforeunload', flush);
  }
  function apply(rows) {
    S.apps = rows.map(fromRow);
    saved = new Map(S.apps.map(a => [a.id, JSON.stringify(strip(a))]));
    if (!app(UI.appId) && S.apps.length) UI.appId = (S.apps.find(a => a.claimedBy === ME && ACTIVE.includes(a.stage)) || S.apps[0]).id;
  }
  let timer, rt;
  function soon() { clearTimeout(timer); timer = setTimeout(flush, 400); }
  function later() { clearTimeout(rt); rt = setTimeout(refresh, 700); }
  async function flush() {
    if (busy) return; busy = true;
    try {
      for (const a of S.apps) {
        const j = JSON.stringify(strip(a));
        if (saved.get(a.id) === j) continue;
        const { error } = await sb.from('onboarding').update({ name: a.company, data: strip(a), status: statusDb(a), owner: profileId(a.claimedBy), decided_by: ['live', 'denied'].includes(a.stage) ? me.id : null, decided_at: a.stage === 'live' ? new Date(a.liveAt).toISOString() : a.stage === 'denied' ? new Date(a.denyReason.at).toISOString() : null }).eq('id', a.id);
        if (error) { toast('Not saved: ' + error.message, 'err'); continue; }
        saved.set(a.id, j);
      }
    } finally { busy = false; }
  }
  async function refresh() {
    await flush();
    const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
    if (typing || UI.modal || UI.pop || UI.drawer) return later();
    const rows = await load(); apply(rows); render();
  }
  async function master(a, status) {
    await flush();
    const key = a.masterKey || 'shp-' + slug(a.company);
    const old = (S.shippers.find(s => s.key === key) || {});
    const credit = parseInt(a.billing.balance, 10) || old.credit_days || 7;
    const data = Object.assign({ loads_30d: 0, outstanding: 0 }, old, { key: undefined, name: a.company, city: a.city, gstin: a.gstin, gst_legal_name: a.gstLegal || '', salesperson: a.referral ? a.referral.by : (old.salesperson || ''),
      status: status, credit_days: credit, contact_name: a.name, mobile: a.phone, email: a.email, billing_address: a.address, advance_pct: Number(a.billing.advance) || 0, balance_due: a.billing.balance,
      pod_type: a.billing.pod, loading_charges: a.billing.loading, unloading_charges: a.billing.unloading, billing_notes: a.billing.notes, accounts: a.accounts, verified_by: ME, verified_at: new Date().toISOString() });
    delete data.key;
    const { error } = await sb.from('masters').upsert({ type: 'shipper', key: key, data: data }, { onConflict: 'type,key' });
    if (error) { toast('Shipper master not updated: ' + error.message, 'err'); return; }
    a.masterKey = key;
    const i = S.shippers.findIndex(s => s.key === key);
    if (i >= 0) S.shippers[i] = Object.assign({ key: key }, data); else S.shippers.push(Object.assign({ key: key }, data));
    await flush(); render();
  }
  async function saveLocation(loc) {
    const d = Object.assign({}, loc); delete d.key;
    const { error } = await sb.from('masters').upsert({ type: 'location', key: loc.key, data: d }, { onConflict: 'type,key' });
    if (error) throw error;
  }
  async function postLoad(f) {
    const sp = shipperBy(f.shipper) || {};
    const p = pointBy(f, f.pickup, 'pickup'), q = pointBy(f, f.drop, 'drop');
    const A = l => ({ door: l.door, area: l.area, city: l.city, state: l.state, pin: l.pin });
    const k = checks(f);
    const rate = Number(f.price) || null, tonne = f.basis === 'Per tonne';
    const total = f.priceMode === 'Ask for quotes' ? null : tonne ? Math.round(rate * (Number(f.weight) || 0)) : rate;
    const salesP = profiles.find(x => x.full_name === sp.salesperson);
    const base = { title: f.title.trim(), ref: '', shipper: sp.name || f.shipper, shipper_key: sp.key || null,
      contact: { name: p.contact_name || sp.contact_name || '', phone: p.phone || sp.mobile || '', role: 'Dispatch' },
      ssales: { name: sp.salesperson || '', phone: salesP && salesP.mobile || '' }, customer: f.customer || q.name,
      from: A(p), to: A(q), km: null, ttype: truckText(f.truck), trucks: Number(f.trucks), also: f.alts.map(truckText), tons: Number(f.weight) || null, goods: f.commodity, pack: f.packaging, odc: !!f.odc,
      note: f.notes.concat(f.note.trim() ? [f.note.trim()] : []).join('. '), moves: 'market', pricing: f.priceMode === 'Ask for quotes' ? 'quote' : 'expected', sprice: total,
      price_basis: tonne ? 'tonne' : 'trip', price_rate: rate, adv: f.advYes === 'Yes' ? k.advPct : 0, balBy: f.balanceBy, credit: sp.credit_days != null ? sp.credit_days : 7,
      charges: { loading: sp.loading_charges || '', unloading: sp.unloading_charges || '' },
      report_at: new Date(f.pickupAt).toISOString(),
      deliver: f.dropMode === 'Deliver by' ? (f.deliverBy ? { kind: 'date', at: new Date(f.deliverBy).toISOString() } : null) : (f.appt ? { kind: 'appointment', at: new Date(f.appt).toISOString(), until: f.apptEnd } : null),
      posted_at: new Date().toISOString(), postedBy: (me.role === 'super_admin' ? 'Super Admin' : 'Approval team') + ' (in shipper account) · ' + ME,
      margin_pct: settings.central_margin_pct, floor_pct: settings.floor_margin_pct, settings_version: settings.version };
    const { data, error } = await sb.from('loads').insert({ stage: 'posted', team: 'placement', shipper_name: base.shipper, lane: p.city + ' → ' + q.city, data: { base: base } }).select().single();
    if (error) throw error;
    await sb.from('activity').insert({ load_id: data.id, actor: me.id, kind: 'posted', summary: 'Posted on behalf of ' + base.shipper + ' by ' + ME });
    return data;
  }
  async function loadsOf(name) {
    const { data, error } = await sb.from('loads').select('*').eq('shipper_name', name).order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(r => { const b = (r.data && r.data.base) || {}; const s = (r.data && r.data.summary) || {}; return { id: r.load_ref, shipper: name, title: b.title || '', from: (b.from || {}).city || '', to: (b.to || {}).city || '', truck: b.ttype || '', trucks: b.trucks || 1, created: new Date(r.created_at).getTime(), stage: s.stage_label || (r.stage === 'posted' ? 'Created' : r.stage) }; });
  }
  return { boot: boot, flush: flush, master: master, saveLocation: saveLocation, postLoad: postLoad, loadsOf: loadsOf };
})() : null;
window.__DATA = DATA;

/* ---------- inputs ---------- */
function onInput(el) {
  const key = el.dataset.in;
  const v = el.type === 'checkbox' ? el.checked : el.value;
  if (key.indexOf('tmp.') === 0) { UI.tmp[key.slice(4)] = v; return; }
  if (key === 'q') UI.q = v;
  else if (key === 'pickQ') { UI.pickQ = v; UI.pop = 'pickShipper'; if (UI.pickSel && UI.pickSel !== v) UI.pickSel = null; }
  else if (key.indexOf('bill.') === 0) { const a = cur(), k = key.slice(5); let val = v; if (k === 'advance') { val = String(v).replace(/\D/g, '').slice(0, 3); if (val !== v) el.value = val; } a.billing[k] = val; const had = !!a.err[k]; delete a.err[k]; if (!had && el.tagName !== 'SELECT') return; }
  else if (key.indexOf('acc.') === 0) { const a = cur(), k = key.slice(4); a.accounts[k] = v; if (a.err[k]) delete a.err[k]; else return; }
  else if (key.indexOf('m.') === 0) { const k = key.slice(2); UI.modal[k] = v; if (UI.modal.type === 'addr') { if (UI.modal.err) delete UI.modal.err[k]; if (k === 'pin' && /^\d{6}$/.test(v)) fillPin(UI.modal, true); } }
  else if (key === 'combo') {
    const id = el.dataset.combo, f = F();
    f[COMBO_Q[id]] = v;
    if (f[COMBO_V[id]] && f[COMBO_V[id]] !== v) f[COMBO_V[id]] = null;
    UI.pop = id;
  }
  else if (key.indexOf('f.') === 0) { const f = F(); f[key.slice(2)] = v; }
  render();
}

/* ---------- wiring ---------- */
document.addEventListener('click', ev => {
  const t = ev.target;
  const gob = t.closest('[data-go]');
  if (gob) {
    const g = gob.dataset.go;
    if (g === 'reset') { S = seed(); Object.assign(UI, { tab: 'new', q: '', range: 15, custom: null, appId: 'app-3', pickQ: '', pickSel: null, form: null, lastLoad: 'LS-2026-12-0184' }); toast('Data reset'); go('approvals'); return; }
    go(g); return;
  }
  let changed = false;
  if (UI.pop && !t.closest('[data-pop="' + UI.pop + '"]')) { UI.pop = null; changed = true; }
  const el = t.closest('[data-act]');
  if (el && !el.disabled) {
    const a = el.dataset.act;
    if (a === 'modalBg') { if (t === el) { UI.modal = null; UI.drawer = false; changed = true; } }
    else if (ACT[a]) {
      if (el.tagName === 'A') ev.preventDefault();
      const r = ACT[a](el.dataset.arg, el, ev);
      if (r === 'nav') return;
      if (r !== 'skip') changed = true;
    }
  }
  if (changed) render();
});
document.addEventListener('input', ev => { const el = ev.target.closest('[data-in]'); if (el) onInput(el); });
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { if (UI.modal || UI.drawer || UI.pop) { UI.modal = null; UI.drawer = false; UI.pop = null; render(); } return; }
  const el = ev.target;
  if ((ev.key === 'Enter' || ev.key === ' ') && el.matches && el.matches('[role=button][data-act], tr[data-act]')) { ev.preventDefault(); el.click(); }
  if (ev.key === 'Enter' && el.dataset && el.dataset.combo) {
    const id = el.dataset.combo, first = document.querySelector('[data-pop="' + id + '"] .overflow-y-auto [data-act]');
    if (UI.pop === id && first) { ev.preventDefault(); first.click(); }
  }
});
let pointerDown = false;
document.addEventListener('mousedown', () => { pointerDown = true; }, true);
document.addEventListener('mouseup', () => { setTimeout(() => { pointerDown = false; }, 0); }, true);
document.addEventListener('focusin', ev => {
  const el = ev.target;
  if (!pointerDown && el.dataset && el.dataset.focusopen && UI.pop !== el.dataset.focusopen) { UI.pop = el.dataset.focusopen; render(); }
});
window.addEventListener('hashchange', route);
setInterval(() => { if (!UI.modal && !UI.pop && document.activeElement === document.body && UI.route === 'approvals') render(); }, 60000);
if (TRAIN) {
  document.getElementById('root').innerHTML = '<p style="padding:40px;font:15px Inter,sans-serif;color:#64748B">Loading the verification queue…</p>';
  window.LS_SEAT = p => DATA.boot(p).then(route).catch(e => { console.error(e); document.getElementById('root').innerHTML = '<p style="padding:40px;font:15px Inter,sans-serif;color:#B91C1C">Could not load the queue: ' + esc(e.message || e) + '</p>'; });
} else route();
})();
