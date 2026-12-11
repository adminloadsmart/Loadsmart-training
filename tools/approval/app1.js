/* Loadsmart Admin Console · Approval team prototype
   Approval workflow + Post a load on behalf of a shipper.
   Every class below comes from the original prototype's stylesheet. */
(function () {
'use strict';

/* ---------- helpers ---------- */
const H = 3600e3, D = 24 * H;
const NOW0 = Date.now();
let ME = 'Arun Kumar';
let VERIFIERS = ['Arun Kumar', 'Priya Sharma', 'Sandeep Gill', 'Meera Iyer'];
const AGENTS = [
  { name: 'Ravi Teja', city: 'Chennai' }, { name: 'Mehul Desai', city: 'Ahmedabad' },
  { name: 'Karthik R', city: 'Bengaluru' }, { name: 'Gurpreet Singh', city: 'Mohali' },
  { name: 'Anjali Nair', city: 'Kochi' }, { name: 'Vikas Patil', city: 'Pune' }
];
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
function tm(d) { let h = d.getHours(), m = d.getMinutes(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + pad(m) + ' ' + ap; }
function fDate(ts) { const d = new Date(ts); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
function fDT(ts) { const d = new Date(ts); return fDate(ts) + ', ' + tm(d); }
function fShort(ts) { const d = new Date(ts); return DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ', ' + tm(d); }
function ago(ts) { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; return Math.round(h / 24) + ' d ago'; }
function sameDay(a, b) { const x = new Date(a), y = new Date(b); return x.toDateString() === y.toDateString(); }
function inr(n) { n = Number(n); if (!isFinite(n)) return ''; return '₹ ' + n.toLocaleString('en-IN'); }
function toLocalInput(ts) { const d = new Date(ts); return { date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), time: pad(d.getHours()) + ':' + pad(d.getMinutes()) }; }
function fromLocal(date, time) { if (!date) return null; const t = new Date(date + 'T' + (time || '09:00')); return isNaN(t) ? null : t.getTime(); }
function initials(n) { return n.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase(); }

const ICON_HEAD = 'xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
function I(name, cls) { return '<svg ' + ICON_HEAD + ' class="lucide lucide-' + name + ' ' + (cls || '') + '" aria-hidden="true">' + (window.__ICONS[name] || '') + '</svg>'; }
const LOGO = '<svg viewBox="0 0 32 32" class="h-7 w-7 shrink-0" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#fff"></circle><path d="M7 19.5c3.5 0 5-1.6 7.2-3.6C16.9 13.4 20 11 25.5 11c-1.4 4.6-5 7.3-8.8 8.6-3 1-6.6 1.2-9.7.9Z" fill="hsl(var(--sidebar))"></path></svg>';

/* ---------- shared class strings (verbatim from the design) ---------- */
const C = {
  card: 'rounded-xl border border-border bg-card',
  input: 'h-11 w-full rounded-lg border border-border bg-card px-3.5 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25',
  textarea: 'w-full rounded-lg border border-border bg-card px-3.5 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 h-auto resize-y py-3',
  label: 'text-[13px] text-muted-foreground',
  h2: 'font-poppins text-[19px] font-semibold text-foreground',
  btnPrimary: 'h-11 rounded-lg bg-primary px-6 text-[15px] font-semibold text-primary-foreground transition-opacity hover:opacity-90',
  btnGhost: 'h-11 rounded-lg border border-border px-6 text-[15px] font-medium text-foreground transition-colors hover:bg-muted',
  btnOutline: 'flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-[15px] font-medium text-foreground transition-colors hover:bg-muted',
  fInput: 'flex w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
  fLabel: 'text-xs font-semibold text-muted-foreground flex items-center gap-1',
  req: '<span class="font-bold text-destructive" aria-hidden="true">*</span>',
  chipOff: 'inline-flex h-[30px] items-center rounded-full border px-[13px] text-[12.5px] transition-colors border-[#CBD5E1] bg-white text-foreground hover:bg-[#F8FAFC]',
  chipOn: 'inline-flex h-[30px] items-center rounded-full border px-[13px] text-[12.5px] transition-colors border-[#2B5CE6] bg-[#EEF3FE] font-semibold text-[#1E46B8]',
  segOn: 'rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors bg-card text-foreground shadow-sm ring-1 ring-border',
  segOff: 'rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors text-muted-foreground hover:text-foreground',
  optOff: 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]',
  optOn: 'border-[#2B5CE6] bg-[#EEF3FE]',
  pop: 'absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-lg border border-border bg-card p-1.5 shadow-lg',
  popItem: 'flex w-full flex-col items-start rounded-md px-3 py-2 text-left transition-colors hover:bg-muted',
  err: 'text-[11.5px] text-destructive'
};
const PILL = {
  amber: ['bg-amber-200 text-amber-900 ring-amber-300', 'bg-warning'],
  green: ['bg-green-200 text-green-800 ring-green-300', 'bg-success'],
  orange: ['bg-orange-200 text-orange-800 ring-orange-300', 'bg-orange-500'],
  red: ['bg-red-200 text-red-800 ring-red-300', 'bg-destructive'],
  blue: ['bg-blue-200 text-blue-800 ring-blue-300', 'bg-blue-500'],
  grey: ['bg-muted text-muted-foreground ring-border', 'bg-muted-foreground/60']
};
function pill(kind, text) {
  const p = PILL[kind];
  return '<span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-semibold leading-none ring-1 ring-inset ' + p[0] + '"><span aria-hidden="true" class="h-1.5 w-1.5 shrink-0 rounded-full ' + p[1] + '"></span>' + esc(text) + '</span>';
}
function seg(group, options, value, act) {
  return '<div role="group" aria-label="' + esc(group) + '" class="inline-flex w-fit gap-1 rounded-xl border border-border bg-background p-1">' +
    options.map(o => '<button type="button" aria-pressed="' + (o === value) + '" data-act="' + act + '" data-arg="' + esc(o) + '" class="' + (o === value ? C.segOn : C.segOff) + '">' + esc(o) + '</button>').join('') + '</div>';
}

/* ---------- masters ---------- */
const LOADING_POINTS = [
  { name: 'A.J.Exports', area: 'Industrial Area Phase 2', city: 'Chandigarh', pin: '160002', line: 'Plot 22, Industrial Area Phase 2, Chandigarh 160002' },
  { name: 'Chandigarh bus stand', area: 'Sector 17', city: 'Chandigarh', pin: '160017', line: 'Bay 4, ISBT Sector 17, Chandigarh 160017' },
  { name: 'Ambattur warehouse', area: 'Ambattur Industrial Estate', city: 'Chennai', pin: '600058', line: 'Plot 14, Ambattur Industrial Estate, Chennai 600058' },
  { name: 'Sriperumbudur plant', area: 'SIPCOT', city: 'Sriperumbudur', pin: '602105', line: 'B-7, SIPCOT Industrial Park, Sriperumbudur 602105' },
  { name: 'Ludhiana depot', area: 'Focal Point Phase 8', city: 'Ludhiana', pin: '141010', line: 'C-118, Focal Point Phase 8, Ludhiana 141010' }
];
const CUSTOMERS = [
  { name: 'GNDU Loaders', code: 'C-1021', points: [{ name: 'GNDU Loaders · Amritsar', area: 'GT Road', city: 'Amritsar', pin: '143005', line: 'Near GNDU Gate 2, GT Road, Amritsar 143005' }] },
  { name: 'KNOWBILITY SOLUTIONS PRIVATE LIMITED', code: 'C-1034', points: [{ name: 'Knowbility · Whitefield', area: 'Whitefield', city: 'Bengaluru', pin: '560066', line: '3rd Floor, ITPL Main Road, Whitefield, Bengaluru 560066' }] },
  { name: 'BSE Limited', code: 'C-1002', points: [{ name: 'BSE · Fort', area: 'Fort', city: 'Mumbai', pin: '400001', line: 'Phiroze Jeejeebhoy Towers, Dalal Street, Fort, Mumbai 400001' }] },
  { name: 'QA-BU-C1 Full Row Industries', code: 'C-1088', points: [{ name: 'Full Row · Bhosari', area: 'Bhosari MIDC', city: 'Pune', pin: '411026', line: 'J-142, Bhosari MIDC, Pune 411026' }] },
  { name: 'Ultratech Cement Depot', code: 'C-1110', points: [{ name: 'Ultratech · Dhandari', area: 'Dhandari Kalan', city: 'Ludhiana', pin: '141014', line: 'GT Road, Dhandari Kalan, Ludhiana 141014' }] },
  { name: 'Sakthi Sugars', code: 'C-1117', points: [{ name: 'Sakthi Sugars · Sivaganga', area: 'Padamathur', city: 'Sivaganga', pin: '630561', line: 'Padamathur Village, Sivaganga 630561' }] }
];
const CITY_STATE = { Chandigarh: 'Chandigarh', Chennai: 'Tamil Nadu', Sriperumbudur: 'Tamil Nadu', Ludhiana: 'Punjab', Amritsar: 'Punjab', Bengaluru: 'Karnataka', Mumbai: 'Maharashtra', Pune: 'Maharashtra', Sivaganga: 'Tamil Nadu' };
LOADING_POINTS.concat.apply(LOADING_POINTS, CUSTOMERS.map(c => c.points)).forEach(p => { p.state = p.state || CITY_STATE[p.city] || ''; p.door = p.door || p.line.split(',')[0]; });
const COMMODITIES = ['Steel coils', 'Cement bags', 'Rice', 'Wheat', 'FMCG cartons', 'Auto parts', 'Machinery', 'Plastic granules', 'Textiles', 'Fertiliser bags', 'Paper rolls', 'Ceramic tiles'];
const PACKAGING = ['Loose', 'Bags', 'Boxes / cartons', 'Pallets', 'Coils', 'Drums', 'Bundles', 'Crates'];
const BODIES = [
  { name: 'Open', sub: 'Flat deck, HSD/DSD' }, { name: 'Closed', sub: 'Box, up to 34 ft' },
  { name: 'Single axle', sub: '32 ft SXL' }, { name: 'Multi axle', sub: '32 ft MXL' }, { name: 'Triple axle', sub: '32 ft TXL' }
];
const TONNES = {
  'Open': [['9 T', '6 wheel'], ['16 T', '10 wheel'], ['21 T', '12 wheel'], ['25 T', '14 wheel']],
  'Closed': [['7 T', '6 wheel'], ['9 T', '6 wheel'], ['15 T', '10 wheel'], ['20 T', '12 wheel']],
  'Single axle': [['7 T', 'SXL'], ['9 T', 'SXL']],
  'Multi axle': [['15 T', 'MXL'], ['18 T', 'MXL']],
  'Triple axle': [['21 T', 'TXL'], ['25 T', 'TXL']]
};
const LENGTHS = {
  'Open': { '9 T': ['17 ft', '19 ft'], '16 T': ['22 ft', '24 ft'], '21 T': ['24 ft', '28 ft'], '25 T': ['32 ft'] },
  'Closed': { '7 T': ['17 ft', '19 ft'], '9 T': ['20 ft', '22 ft'], '15 T': ['24 ft'], '20 T': ['32 ft', '34 ft'] }
};
const NOTE_CHIPS = ['Tarpaulin required', 'Driver with helper', 'Carry e-way bill print', 'Gate open 8 AM to 8 PM only', 'Fragile, no stacking'];
const INVALID_REASONS = ['Blurry or unreadable', 'Expired', 'Name does not match the application', 'Wrong document uploaded', 'Other'];
const HOLD_REASONS = ['Shipper not reachable', 'Documents need clarification', 'Waiting on shipper sales', 'Other'];
const DENY_REASONS = ['Fake or tampered documents', 'Business not found at the address', 'Duplicate account', 'Not a shipper (transporter or broker)', 'Other'];

/* ---------- state ---------- */
/* GST API: the legal name it returns must match the company name entered at onboarding.
   Match → the GST certificate is verified automatically. Mismatch → the shipper had to upload it and it is checked by hand. */
function normName(s) {
  return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(m s|ms|pvt|private|ltd|limited|llp|co|company|the|and|india|corp|corporation)\b/g, ' ').replace(/\s+/g, ' ').trim();
}
function gstMatch(a) { return !!a.gstLegal && normName(a.gstLegal) === normName(a.company); }
function govText(a) { return !a.gstLegal ? 'GST check pending' : gstMatch(a) ? 'GST name matches' : 'GST name mismatch'; }
function mkApp(o) {
  const ok = gstMatch(o);
  const docs = [
    ok ? { key: 'gst', name: 'GST Certificate', auto: true, sub: 'Auto-verified · GST API name matches', state: 'valid', reason: null }
       : { key: 'gst', name: 'GST Certificate', sub: 'Uploaded by the shipper · check by hand', state: o.docs[0], reason: o.reasons ? o.reasons[0] : null },
    { key: 'shop', name: 'Shopboard / premises photo', sub: 'Submitted by the applicant', state: o.docs[1], reason: o.reasons ? o.reasons[1] : null }
  ];
  return Object.assign({
    claimedBy: null, claimedById: null, auto: false, referral: null, onlineDone: false, agent: null, physical: null,
    prev: null, holdReason: null, denyReason: null, deniedStep: 2, liveAt: null, t: {}, err: {}, log: [],
    billing: { advance: '', balance: '', pod: '', loading: '', unloading: '', notes: '' },
    accounts: { name: '', phone: '', designation: '', email: '' }
  }, o, { docs: docs });
}
const FILLED = { advance: '80', balance: '7 days from invoice receipt', pod: 'POD Image', loading: 'As per actual', unloading: '₹9 per box', notes: '' };
const RK = { code: 'SS-RK14', by: 'Rakesh K', phone: '9815012345' }, MD = { code: 'SS-MD02', by: 'Manish D', phone: '9898011223' };
function seedApps() {
  const n = Date.now();
  return [
    mkApp({ id: 'app-1', company: 'Migration Test Pvt Ltd', gstLegal: 'RAJDHANI FREIGHT SOLUTIONS PRIVATE LIMITED', name: 'Rohit Verma', phone: '9814022110', email: 'rohit@migrationtest.example.com', city: 'Mohali', fleet: true, gstin: '07AAHCR4483Q1ZK', address: 'SCO 52, Phase 3B2, Mohali, Punjab · PIN 160059', created: n - 30 * H, stage: 'desk', docs: ['pending', 'pending'], t: { 1: n - 30 * H }, log: [{ at: n - 30 * H, text: 'New application: Migration Test Pvt Ltd (offline route) — GST name mismatch, certificate uploaded' }] }),
    mkApp({ id: 'app-2', company: 'Sri Balaji Agro Foods', gstLegal: 'SRI BALAJI AGRO FOODS', name: 'Senthil Kumar', phone: '9443012876', email: 'senthil@sribalajiagro.example.com', city: 'Coimbatore', fleet: false, gstin: '33AAKFS2231L1Z9', address: '14/2, Avinashi Road, Peelamedu, Coimbatore, Tamil Nadu · PIN 641004', created: n - 5 * H, claimedBy: ME, auto: true, referral: RK, stage: 'desk', docs: ['pending', 'pending'], t: { 1: n - 5 * H } }),
    mkApp({ id: 'app-3', company: 'Kaveri Polymers', gstLegal: 'KAVERI POLYMERS PRIVATE LIMITED', name: 'Lakshmi Narayanan', phone: '9840112233', email: 'lakshmi@kaveripolymers.example.com', city: 'Hosur', fleet: false, gstin: '33AAACK4521F1Z5', address: 'Plot 14, SIPCOT Phase 1, Hosur, Tamil Nadu · PIN 635126', created: n - 26 * H, claimedBy: ME, auto: true, stage: 'desk', docs: ['valid', 'valid'], t: { 1: n - 26 * H } }),
    mkApp({ id: 'app-4', company: 'Patel Cold Chain', gstLegal: 'PATEL COLD CHAIN LLP', name: 'Hardik Patel', phone: '9824055671', email: 'hardik@patelcold.example.com', city: 'Ahmedabad', fleet: true, gstin: '24AAGFP7781H1Z3', address: '22, Changodar Industrial Estate, Ahmedabad, Gujarat · PIN 382213', created: n - 3 * D, claimedBy: VERIFIERS[1] || ME, referral: MD, stage: 'physical', onlineDone: true, agent: 'Mehul Desai', docs: ['valid', 'valid'], t: { 1: n - 3 * D, 2: n - 3 * D + 4 * H, 3: n - 2 * D } }),
    mkApp({ id: 'app-5', company: 'Nirmal Steel Traders', gstLegal: 'NIRMAL STEELS AND ALLOYS', name: 'Gurdeep Nirmal', phone: '9876543120', email: 'gurdeep@nirmalsteel.example.com', city: 'Ludhiana', fleet: false, gstin: '03AAEFN1290K1ZQ', address: 'B-34, Focal Point Phase 5, Ludhiana, Punjab · PIN 141010', created: n - 2 * D, claimedBy: ME, stage: 'reupload', docs: ['valid', 'requested'], reasons: [null, 'Blurry or unreadable'], requestedAt: n - 20 * H, t: { 1: n - 2 * D }, log: [{ at: n - 20 * H, text: 'Nirmal Steel Traders asked to replace Shopboard / premises photo' }] }),
    mkApp({ id: 'app-6', company: 'Deccan Agro Exports', gstLegal: 'DECCAN AGRO EXPORTS PRIVATE LIMITED', name: 'Sameer Kulkarni', phone: '9822011458', email: 'sameer@deccanagro.example.com', city: 'Pune', fleet: false, gstin: '27AADCD3365N1ZX', address: 'Gat 118, Chakan MIDC Phase 2, Pune, Maharashtra · PIN 410501', created: n - 6 * D, claimedBy: ME, referral: RK, stage: 'source', onlineDone: true, agent: 'Vikas Patil', physical: { result: 'Passed', remarks: 'Premises match the shopboard photo. Met Sameer at the gate office; 2 loading bays.', at: n - 6 * H }, docs: ['valid', 'valid'], t: { 1: n - 6 * D, 2: n - 5 * D, 3: n - 4 * D, 4: n - 6 * H }, log: [{ at: n - 6 * H, text: 'Vikas Patil passed Physical KYC for Deccan Agro Exports' }] })
  ];
}
function seedApproved() {
  const n = Date.now();
  const live = (o, d) => mkApp(Object.assign({ stage: 'live', onlineDone: true, physical: { result: 'Passed', remarks: 'Verified.', at: n - (d + 1) * D }, liveAt: n - d * D, docs: ['valid', 'valid'], billing: Object.assign({}, FILLED), t: { 1: n - (d + 4) * D, 2: n - (d + 3) * D, 3: n - (d + 2) * D, 4: n - (d + 1) * D, 5: n - (d + 1) * D, 6: n - d * D, 7: n - d * D } }, o));
  return [
    live({ id: 'app-7', company: 'As logistics', gstLegal: 'AS LOGISTICS', name: 'Aswin S', phone: '9840112234', email: 'aswin@aslogistics.example.com', city: 'Chennai', fleet: false, gstin: '33AAACA1234F1Z5', address: 'Plot 14, Ambattur Industrial Estate, Chennai, Tamil Nadu · PIN 600058', created: n - 12 * D, claimedBy: ME, auto: true, agent: 'Ravi Teja', accounts: { name: 'Divya R', phone: '9840112299', designation: 'Accounts executive', email: 'accounts@aslogistics.example.com' } }, 8),
    live({ id: 'app-8', company: 'Genboot', gstLegal: 'GENBOOT PRIVATE LIMITED', name: 'Nikhil Rao', phone: '9810022334', email: 'nikhil@genboot.example.com', city: 'Gurugram', fleet: true, gstin: '06AAFCG5678K1Z2', address: 'Tower B, Udyog Vihar Phase 4, Gurugram, Haryana · PIN 122015', created: n - 14 * D, claimedBy: VERIFIERS[1] || ME, agent: 'Gurpreet Singh' }, 10),
    live({ id: 'app-9', company: 'Testing Company', gstLegal: 'TESTING COMPANY', name: 'Kiran M', phone: '9900122345', email: 'kiran@testingco.example.com', city: 'Bengaluru', fleet: false, gstin: '29AABCT9012M1Z8', address: '45, Peenya Industrial Area, Bengaluru, Karnataka · PIN 560058', created: n - 10 * D, claimedBy: ME, agent: 'Karthik R' }, 6),
    live({ id: 'app-10', company: 'Logistics', gstLegal: 'LOGISTICS', name: 'Joseph Mathew', phone: '9847012345', email: 'joseph@logistics.example.com', city: 'Kochi', fleet: true, gstin: '32AADCL3456P1Z1', address: 'Container Road, Vallarpadam, Kochi, Kerala · PIN 682504', created: n - 4 * D, claimedBy: VERIFIERS[3] || ME, agent: 'Anjali Nair', log: [{ at: n - 2 * H, text: 'Logistics approved — platform access granted' }] }, 0)
  ];
}
/* In the training site, DB (set by the data layer) replaces this in-page store. */
function seed() {
  return { apps: seedApps().concat(seedApproved()), shippers: null, locations: [], loads: [{ id: 'LS-2026-12-0184', shipper: 'As logistics', title: 'Steel coils to Pune plant', from: 'Chennai', to: 'Pune', truck: 'Open · 21 T · 24 ft', trucks: 1, created: Date.now() - 26 * H, price: 'Ask for quotes' }], seq: 185, misc: [], seen: 0 };
}
let S = seed();
function allLog() { return S.apps.reduce((l, a) => l.concat(a.log || []), S.misc.slice()).sort((x, y) => y.at - x.at); }
const UI = { route: 'approvals', tab: 'new', q: '', range: 15, custom: null, pop: null, modal: null, toast: null, appId: 'app-3', pickQ: '', pickSel: null, form: null, lastLoad: 'LS-2026-12-0184', drawer: false, tmp: {} };

function app(id) { return S.apps.find(a => a.id === id); }
function logIt(text, a) { a = a || (UI.route === 'approval' ? app(UI.appId) : null); const e = { at: Date.now(), text: text }; if (a) { a.log = a.log || []; a.log.push(e); } else S.misc.push(e); }
let toastTimer = null;
function toast(text, kind) { UI.toast = { text: text, kind: kind || 'ok' }; clearTimeout(toastTimer); toastTimer = setTimeout(() => { UI.toast = null; renderToast(); }, 2800); renderToast(); }

/* ---------- application status ---------- */
const ACTIVE = ['desk', 'reupload', 'physical', 'source', 'final', 'hold'];
function stageOf(a) { return a.stage === 'hold' ? a.prev : a.stage; }
function statusOf(a) {
  if (a.stage === 'live') return ['green', 'Approved'];
  if (a.stage === 'denied') return ['red', 'Rejected'];
  if (a.stage === 'reupload') return ['orange', 'Partially Pending'];
  if (a.stage === 'hold') return ['blue', 'On hold'];
  return ['amber', 'Pending'];
}
function journey(a) {
  const s = stageOf(a);
  if (a.stage === 'denied') return 'Denied · access refused';
  const base = s === 'desk' ? (a.onlineDone ? 'Handover · pick field agent' : 'Document verification · desk')
    : s === 'reupload' ? 'Document verification · re-upload asked'
    : s === 'physical' ? 'Physical KYC · ' + a.agent
    : s === 'source' ? 'Back to source · review'
    : s === 'final' ? 'Final approval · source verifier'
    : 'Live · org active';
  return a.stage === 'hold' ? 'On hold · ' + base : base;
}
function stepNow(a) {
  if (a.stage === 'denied') return a.deniedStep;
  const s = stageOf(a);
  return s === 'desk' ? (a.onlineDone ? 3 : 2) : s === 'reupload' ? 2 : s === 'physical' ? 4 : s === 'source' ? 5 : s === 'final' ? 6 : 8;
}
const TABS = [
  ['new', 'New Shippers', a => !a.claimedBy && ACTIVE.includes(a.stage)],
  ['mine', 'My Shippers', a => a.claimedBy === ME && ACTIVE.includes(a.stage)],
  ['pending', 'Pending Verification', a => a.claimedBy && ['desk', 'physical', 'source', 'final', 'hold'].includes(a.stage)],
  ['approved', 'Approved', a => a.stage === 'live'],
  ['partial', 'Partially Pending', a => a.stage === 'reupload'],
  ['rejected', 'Rejected', a => a.stage === 'denied']
];
function inRange(a) {
  if (UI.custom) { const f = fromLocal(UI.custom.from, '00:00'), t = fromLocal(UI.custom.to, '23:59'); return (!f || a.created >= f) && (!t || a.created <= t + 59999); }
  return a.created >= Date.now() - UI.range * D;
}
function listed() { return S.apps.filter(a => inRange(a) && a.company.toLowerCase().includes(UI.q.trim().toLowerCase())); }

/* ---------- shell ---------- */
const NAV = [
  ['Admin Home', [['layout-grid', 'Analytics'], ['circle-check', 'Approvals', 'approvals'], ['package', 'All Loads'], ['eye', 'Tracking']]],
  ['Work', [['target', 'Placement'], ['headphones', 'Customer Support'], ['indian-rupee', 'Receivables'], ['credit-card', 'Payment Approvals'], ['plus', 'Post as Shipper', 'post-pick']]],
  ['Masters', [['truck', 'Shippers'], ['user-round', 'Brokers'], ['book-user', 'Drivers'], ['grip', 'Fleet Owners']]],
  ['Account', [['users', 'Team Members'], ['ban', 'Blacklist'], ['settings', 'Settings']]]
];
function sidebar(active) {
  return '<aside class="flex w-[260px] shrink-0 flex-col overflow-y-auto bg-[hsl(var(--sidebar))] pb-8">' +
    '<div class="flex items-center gap-2.5 px-6 pb-8 pt-7">' + LOGO + '<span class="font-poppins text-[17px] font-bold tracking-tight text-white">LOADSMART<sup class="ml-0.5 text-[8px] font-semibold">TM</sup></span></div>' +
    '<nav class="flex flex-col gap-7">' + NAV.map(g => '<div class="flex flex-col gap-1 px-3"><p class="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] text-[hsl(var(--sidebar-foreground))]/55">' + g[0] + '</p>' +
      g[1].map(it => {
        const inner = I(it[0], 'h-[18px] w-[18px] shrink-0') + '<span class="truncate">' + it[1] + '</span>';
        if (!it[2]) return '<span class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors cursor-default text-[hsl(var(--sidebar-foreground))]/75" title="Not part of this prototype">' + inner + '</span>';
        const on = it[2] === active;
        return '<a class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors ' + (on ? 'bg-primary font-semibold text-primary-foreground' : 'text-[hsl(var(--sidebar-foreground))] hover:bg-white/8 hover:text-white') + '" href="#' + it[2] + '">' + inner + '</a>';
      }).join('') + '</div>').join('') + '</nav></aside>';
}
function header(title, sub) {
  const LOG = allLog(); const unread = LOG.length - S.seen;
  return '<header id="top" class="flex shrink-0 items-start justify-between gap-6 border-b border-border bg-background px-9 py-5"><div class="min-w-0"><h1 class="font-poppins text-[26px] font-bold leading-tight text-foreground">' + esc(title) + '</h1><p class="mt-0.5 truncate text-[14px] text-muted-foreground">' + esc(sub) + '</p></div>' +
    '<div class="flex shrink-0 items-center gap-3 pt-1"><div class="relative" data-pop="bell">' +
    '<button type="button" aria-label="Notifications" data-act="bell" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted">' + I('bell', 'h-[18px] w-[18px]') + (unread > 0 ? '<span class="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive"></span>' : '') + '</button>' +
    (UI.pop === 'bell' ? '<div class="absolute right-0 top-full z-40 mt-2 w-[360px] rounded-xl border border-border bg-card p-2 shadow-lg"><p class="px-3 pb-2 pt-2 text-[12px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">Activity</p>' +
      LOG.slice(0, 8).map(l => '<div class="rounded-lg px-3 py-2.5 hover:bg-muted/45"><p class="text-[14px] leading-snug text-foreground">' + esc(l.text) + '</p><p class="mt-0.5 text-[12px] text-muted-foreground">' + ago(l.at) + '</p></div>').join('') + '</div>' : '') +
    '</div><button type="button" class="av flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-[13px] font-semibold text-secondary-foreground" title="Signed in as ' + esc(ME) + '">' + esc(initials(ME)) + '</button></div></header>';
}
function shell(active, title, sub, body) {
  return '<section class="xp-screen" data-active="true"><div class="flex h-full flex-col overflow-hidden rounded-lg border border-white p-2 m-0"><div class="flex h-screen w-full overflow-hidden bg-background font-sans">' +
    sidebar(active) + '<div class="flex min-w-0 flex-1 flex-col overflow-hidden">' + header(title, sub) +
    '<main id="main" class="min-h-0 flex-1 overflow-y-auto px-9 py-7">' + body + '</main></div></div></div></section>';
}

/* ---------- Approvals queue ---------- */
function kpi(label, value, sub) {
  return '<div class="rounded-xl border border-border bg-card px-6 py-5"><p class="text-[12px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">' + label + '</p><p class="mt-3 font-poppins text-[38px] font-bold leading-none tabular-nums text-foreground">' + value + '</p><p class="mt-3 text-[14px] leading-snug text-muted-foreground">' + sub + '</p></div>';
}
function rangeLabel() {
  if (UI.custom) { const f = UI.custom.from ? fDate(fromLocal(UI.custom.from)) : 'Start', t = UI.custom.to ? fDate(fromLocal(UI.custom.to)) : 'Today'; return f + ' – ' + t; }
  return 'Last ' + UI.range + (UI.range === 1 ? ' Day' : ' Days');
}
function approvalsScreen() {
  const now = Date.now();
  const pend = S.apps.filter(a => ['desk', 'reupload', 'physical', 'source', 'final', 'hold'].includes(a.stage));
  const claimedPend = pend.filter(a => a.claimedBy);
  const overdue = claimedPend.filter(a => now - a.created > D).length;
  const old = pend.filter(a => now - a.created > D).length;
  const today = S.apps.filter(a => a.liveAt && sameDay(a.liveAt, now)).length;
  const rows = listed();
  const tab = TABS.find(t => t[0] === UI.tab);
  const shown = rows.filter(tab[2]).sort((a, b) => b.created - a.created);
  const ranges = [1, 7, 15, 30];
  const body = '<div class="flex flex-col gap-7">' +
    '<section class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">' +
    kpi('Total Picked', S.apps.filter(a => a.claimedBy).length, 'Tickets picked by the Approval\'s Team') +
    kpi('Pending Verification', claimedPend.length, overdue + ' of these are overdue') +
    kpi('Older than 24h', old, 'Pending applications waiting beyond a day') +
    kpi('Approved Today', today, 'Organisations approved so far today') + '</section>' +
    '<section class="flex flex-wrap items-center justify-between gap-4"><h2 class="text-[17px] font-semibold text-foreground">Applications Received · ' + rangeLabel() + '</h2>' +
    '<div class="relative flex items-center rounded-xl border border-border bg-card p-1.5" data-pop="custom">' +
    ranges.map(r => '<button type="button" data-act="range" data-arg="' + r + '" class="rounded-lg px-4 py-2 text-[14px] transition-colors ' + (!UI.custom && UI.range === r ? 'bg-muted font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground') + '">Last ' + r + (r === 1 ? ' Day' : ' Days') + '</button>').join('') +
    '<button type="button" data-act="customOpen" class="flex items-center gap-1.5 rounded-lg px-4 py-2 text-[14px] ' + (UI.custom ? 'bg-muted font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground') + '">Custom Range' + I('chevron-down', 'h-4 w-4') + '</button>' +
    (UI.pop === 'custom' ? '<div class="absolute right-0 top-full z-40 mt-2 w-[320px] rounded-xl border border-border bg-card p-5 shadow-lg"><div class="flex flex-col gap-4"><div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="cr-from">From</label><input id="cr-from" type="date" class="' + C.input + '" value="' + esc(UI.tmp.from || '') + '" data-in="tmp.from"></div><div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="cr-to">To</label><input id="cr-to" type="date" class="' + C.input + '" value="' + esc(UI.tmp.to || '') + '" data-in="tmp.to"></div>' +
      '<div class="flex justify-end gap-2"><button type="button" data-act="customClear" class="h-10 rounded-lg border border-border px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-muted">Clear</button><button type="button" data-act="customApply" class="h-10 rounded-lg bg-primary px-4 text-[14px] font-semibold text-primary-foreground transition-opacity hover:opacity-90">Apply</button></div></div></div>' : '') +
    '</div></section>' +
    '<section class="flex flex-col gap-3 border-b border-border lg:flex-row lg:items-center lg:justify-between lg:gap-6"><div class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">' +
    TABS.map(t => { const on = t[0] === UI.tab; const n = rows.filter(t[2]).length;
      return '<button type="button" data-act="tab" data-arg="' + t[0] + '" class="-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-[15px] transition-colors ' + (on ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-foreground') + '">' + t[1] + '<span class="rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums ' + (on ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground') + '">' + n + '</span></button>'; }).join('') +
    '</div><div class="relative mb-3 w-full shrink-0 lg:mb-2 lg:w-[280px]">' + I('search', 'pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground') +
    '<input id="q-company" placeholder="Search by Company Name…" aria-label="Search by company name" class="h-11 w-full rounded-lg border border-border bg-card pl-10 pr-3 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25" value="' + esc(UI.q) + '" data-in="q"></div></section>' +
    '<section class="overflow-hidden rounded-xl border border-border bg-card"><table class="w-full min-w-[1080px] border-collapse text-left"><thead><tr class="border-b border-border bg-[hsl(var(--head-table))]">' +
    ['Created', 'Company Name', 'Claimed By', 'Fleet', 'Gov Result', 'Referral', 'Journey Stage', 'Status'].map(h => '<th scope="col" class="px-5 py-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">' + h + '</th>').join('') + '</tr></thead><tbody>' +
    (shown.length ? shown.map(a => { const st = statusOf(a);
      return '<tr data-act="open" data-arg="' + a.id + '" tabindex="0" class="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-muted/45">' +
        '<td class="px-5 py-5 text-[14px] text-foreground">' + fDate(a.created) + '</td>' +
        '<td class="px-5 py-5 text-[15px] font-semibold text-foreground">' + esc(a.company) + '</td>' +
        '<td class="px-5 py-5 text-[14px]">' + (a.claimedBy ? '<span class="text-foreground">' + esc(a.claimedBy) + '</span>' : '<span class="text-muted-foreground">Unclaimed</span>') + '</td>' +
        '<td class="px-5 py-5 text-[14px] text-foreground">' + (a.fleet ? 'Yes' : 'No') + '</td>' +
        '<td class="px-5 py-5 text-[14px] ' + (gstMatch(a) ? 'text-foreground' : 'text-destructive') + '">' + govText(a) + '</td>' +
        '<td class="px-5 py-5 text-[14px] leading-snug ' + (a.referral ? 'text-foreground' : 'text-muted-foreground') + '">' + (a.referral ? esc(a.referral.code + ' · ' + a.referral.by) : 'None — offline route') + '</td>' +
        '<td class="px-5 py-5 text-[14px] leading-snug text-foreground">' + esc(journey(a)) + '</td>' +
        '<td class="px-5 py-5">' + pill(st[0], st[1]) + '</td></tr>'; }).join('')
      : '<tr><td colspan="8" class="px-5 py-12 text-center text-[14px] text-muted-foreground">' + (UI.q ? 'No company matches “' + esc(UI.q) + '” here.' : 'Nothing in ' + tab[1] + ' for ' + rangeLabel().toLowerCase() + '.') + '</td></tr>') +
    '</tbody></table></section></div>';
  return shell('approvals', 'Verification Queue', 'Loadsmart Admin Console · Applications waiting on the verification desk', body);
}
