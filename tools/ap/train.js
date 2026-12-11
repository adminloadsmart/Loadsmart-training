/* ---------- training layer: real login, shared database, real dates ---------- */
const AP_KEEP = ['deductions', 'requests', 'calls', 'activity', 'pod'];
const AP_ALL = [];          // every AP profile, active or not, for names on old records
const BROKERS = {};         // broker master by name
const SHIPPER_M = {};       // shipper master by name
const SA_IDS = new Set();   // Super Admin profile ids

const PAN_CAT = {P:'Individual', H:'HUF', C:'Company', F:'Firm', T:'Trust', A:'AOP', B:'BOI', L:'Local authority', J:'Artificial juridical person', G:'Government'};
const hashOf = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const iniOf = n => String(n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();

// Broker masters in training have no bank details yet, so each broker gets a fixed sample account
// derived from its name. A real bank block in the master (bank, account or last4, ifsc, holder) wins.
function masterBank(name, br){
  const b = br.bank;
  if (b && (b.ifsc || b.bank)) return {bank: b.bank || b.name || 'Bank', last4: String(b.last4 || b.account || b.account_no || '').slice(-4) || '0000', ifsc: b.ifsc || '', holder: b.holder || name};
  const BANKS = [['HDFC Bank','HDFC'], ['ICICI Bank','ICIC'], ['State Bank of India','SBIN'], ['Axis Bank','UTIB'], ['Punjab National Bank','PUNB']];
  const h = hashOf(name), [bank, code] = BANKS[h % BANKS.length];
  const digits = String(br.mobile || h).replace(/\D/g, '');
  return {bank, last4: digits.slice(-4).padStart(4, '0'), ifsc: code + '000' + String(h % 10000).padStart(4, '0'), holder: name};
}
function carrierFrom(c, br){
  c = c || {};
  const name = c.name || br.name || 'Carrier';
  const pan = (br.pan || c.pan || '').toUpperCase();
  return {name, type: c.type || 'Broker', panCat: PAN_CAT[pan[3]] || c.panCat || 'Firm', pan,
    aadhaarLinked: br.aadhaar_linked === false ? false : c.aadhaarLinked !== false, declaration: !!(br.declaration || c.declaration),
    phone: c.phone || br.mobile || '', bank: !br.bank && c.bank === null ? null : masterBank(name, br.bank ? br : Object.assign({}, br, {bank: c.bank}))};
}
const DOC_LABEL = {lr:'Signed LR', invoice:'Goods invoice', ewb:'E-way bill', slip:'Loading slip', weigh:'Weighing slip', photos:'Loaded truck photos', elr:'e-LR, unsigned', pod:'POD image, front and back', other:'Document'};
function docsFrom(t){
  const out = (t.docs || []).filter(d => d.status === 'approved').map(d => ({
    id: d.id, name: (d.type === 'other' && d.no ? d.no : DOC_LABEL[d.type] || 'Document') + (d.no && d.type !== 'other' ? ' ' + d.no : ''),
    kind: d.type === 'pod' || d.type === 'photos' ? 'img' : 'doc', by: d.by || 'Tracking', on: d.on || ''}));
  if (t.pod && (t.pod.photos || []).length) out.push({id: 'dmg-' + t.id, name: `Damage photos (${t.pod.photos.length})`, kind: 'dmg', by: 'Tracking', on: t.pod.at || ''});
  return out;
}
function chargesFrom(t){
  const advPaid = t.advance && t.advance.status === 'paid';
  const head = h => String(h || 'Other').replace(/ charges$/i, '');
  const out = [];
  (t.charges || []).forEach(c => {
    if (c.shipper === 'pending') return;
    if (c.when === 'balance' && c.sa === 'approved') out.push({head: head(c.head), amount: c.amount, mode: 'with_balance'});
    else if (c.when === 'now' && c.payment) out.push({head: head(c.head), amount: c.amount, mode: 'paid'});
    else if (c.when === 'advance' && advPaid && (t.advance.charges || []).includes(c.id)) out.push({head: head(c.head), amount: c.amount, mode: 'paid'});
  });
  return out;
}
const ownerToId = id => !id ? null : SA_IDS.has(id) ? 'super' : id;

function apFromRow(r){
  const t = r.data && r.data.tracking;
  if (!t || !['dwo', 'dwi'].includes(t.stage)) return null;
  const ap = r.data.ap || {}, br = BROKERS[(t.carrier || {}).name] || {}, shp = SHIPPER_M[t.shipper] || {};
  const lastJ = (t.journey || []).slice(-1)[0];
  const podStamp = (t.pod && t.pod.at) || (lastJ && lastJ.at) || (r.updated_at || '').replace('T', ' ').slice(0, 16);
  const issue = (t.pod && t.pod.outcome === 'issue') || t.stage === 'dwi';
  const o = {
    id: t.id, lr: t.lr || t.id, shipper: t.shipper, from: (t.from || {}).city || '', to: (t.to || {}).city || '',
    podAt: podStamp.slice(0, 10), carrier: carrierFrom(t.carrier, br), driver: t.driver || {name: '', phone: ''},
    freight: Number(t.freight) || 0, advance: t.advance && t.advance.status === 'paid' ? Number(t.advance.amount) || 0 : 0,
    charges: chargesFrom(t), outcome: issue ? 'issue' : 'clean',
    issue: issue ? [t.pod && t.pod.issueType, t.pod && t.pod.remarks].filter(Boolean).join('. ') || 'Delivered with issues' : null,
    ar: r.data.ar || (issue ? {shipperPaid: false} : null),
    originalPodShipper: /original/i.test(shp.pod_type || shp.pod || '') || !!t.originalPodShipper,
    docs: docsFrom(t), claimedBy: ownerToId(r.ap_owner),
    activity: [{t: issue ? 'POD image uploaded, delivered with issues' : 'POD image uploaded by Tracking', by: 'Tracking', at: podStamp}]
  };
  AP_KEEP.forEach(k => { if (ap[k] !== undefined) o[k] = ap[k]; });
  return L(o);
}

window.LS_SYNC = {
  module: 'ap', teams: ['ap', 'closed'], list: LOADS, rerender: () => route(),
  init({profiles, masters}){
    SA_IDS.clear(); profiles.filter(p => p.role === 'super_admin').forEach(p => SA_IDS.add(p.id));
    AP_ALL.length = 0; MEMBERS.length = 0;
    profiles.filter(p => p.team === 'ap' && p.role !== 'super_admin').forEach(p => {
      const m = {id: p.id, name: p.full_name, ini: iniOf(p.full_name), role: 'Accounts Payable'};
      AP_ALL.push(m); if (p.active) MEMBERS.push(m);
    });
    masters.forEach(m => { if (m.type === 'broker' && m.data && m.data.name) BROKERS[m.data.name] = m.data; if (m.type === 'shipper' && m.data && m.data.name) SHIPPER_M[m.data.name] = m.data; });
  },
  fromRow: apFromRow,
  toPatch(o, row){
    const ap = {}; AP_KEEP.forEach(k => { ap[k] = o[k]; });
    const data = Object.assign({}, row.data, {ap});
    // Receivables owns data.ar. Here it changes only when a trainer marks the shipper paid.
    if (o.ar && o.ar.shipperPaid && !(row.data.ar && row.data.ar.shipperPaid)) data.ar = o.ar;
    const st = status(o);
    data.summary = Object.assign({}, row.data.summary, {ap_status: STATUS[st] ? STATUS[st].label : st});
    const p = {data};
    const who = o.claimedBy === 'super' ? LS.profile.id : (o.claimedBy || null);
    if (who !== (row.ap_owner || null)){
      if (!row.ap_owner && who === LS.profile.id && LS.profile.role !== 'super_admin') p.claim = true; else p.ap_owner = who;
    }
    return p;
  }
};

/* the logged-in user is the person at the desk (replaces "View the console as") */
window.LS_SEAT = async (p) => {
  if (p.role === 'super_admin'){
    Object.assign(SUPER, {name: p.full_name, ini: iniOf(p.full_name)}); S.me = 'super';
    // Loads Tracking delivered before the hand-over to Payables existed: move them across once.
    try {
      const {data} = await LS.sb.from('loads').select('id').eq('team', 'tracking').in('stage', ['dwo', 'dwi']);
      if (data && data.length) await LS.sb.from('loads').update({team: 'ap'}).in('id', data.map(x => x.id));
    } catch (e) { console.error(e); }
  } else {
    if (!MEMBERS.some(m => m.id === p.id)){ const m = {id: p.id, name: p.full_name, ini: iniOf(p.full_name), role: 'Accounts Payable'}; MEMBERS.unshift(m); AP_ALL.unshift(m); }
    S.me = p.id;
  }
  S.q = ''; S.memberFilter = 'all';
  if (!location.hash) location.hash = isSA() ? '#all' : '#new';
  route();
};

/* payment advice: kept with the payment so anyone can open it later (images are resized first) */
document.addEventListener('change', e => {
  if (e.target.id !== 'adv') return;
  const f = e.target.files && e.target.files[0]; payForm.dataUrl = null;
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    if (!/^image\//.test(f.type)){ if (f.size <= 700 * 1024) payForm.dataUrl = {name: f.name, url: rd.result, type: f.type}; return; }
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      payForm.dataUrl = {name: f.name, url: c.toDataURL('image/jpeg', 0.72), type: 'image/jpeg'};
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(f);
}, true);

/* trainer fallback while Receivables is not in training: mark the shipper's payment received */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="trShipPaid"]'); if (!b) return;
  e.stopPropagation();
  const l = byId(b.dataset.id); if (!l) return;
  l.ar = {shipperPaid: true, paidOn: TODAY, utr: '', by: 'trainer'};
  log(l, 'Shipper payment marked received (training)');
  toast('Shipper payment marked received. The balance is no longer on hold'); route();
}, true);
