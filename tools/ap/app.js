/* ---------- helpers ---------- */
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const inr2 = n => '₹' + Number(n).toLocaleString('en-IN', {minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2});
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const d0 = s => new Date(s.slice(0,10) + 'T00:00:00');
const fmtD = s => { if(!s) return '—'; const d = d0(s); return d.getDate() + ' ' + MON[d.getMonth()]; };
const fmtDT = s => { if(!s) return ''; const t = s.slice(11,16); return fmtD(s) + (t ? ', ' + t : ''); };
const days = (a, b) => Math.round((d0(b) - d0(a)) / 86400000);
const nowStamp = () => TODAY + ' ' + new Date().toTimeString().slice(0,5);
const member = id => id === 'super' ? SUPER : MEMBERS.find(m => m.id === id);
const byId = id => LOADS.find(l => l.id === id);

const I = {
  back:'<path d="M15 18l-6-6 6-6"/>',
  chev:'<path d="M9 18l6-6-6-6"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  bell:'<path d="M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 003.4 0"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  x:'<path d="M18 6L6 18M6 6l12 12"/>',
  doc:'<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/>',
  img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  dl:'<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  phone:'<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>',
  truck:'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  box:'<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  check:'<path d="M20 6L9 17l-5-5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  alert:'<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  pencil:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  swap:'<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
  inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 01-2 2H4a2 2 0 01-2-2v-6z"/>',
  rupee:'<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 000-10"/>',
  send:'<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  upload:'<path d="M12 16V4m0 0l-4 4m4-4l4 4M5 20h14"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  pkg:'<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/>',
  pin:'<path d="M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  head:'<path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1v-6h3zM3 19a2 2 0 002 2h1v-6H3z"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0114 0"/><path d="M16 4a3.5 3.5 0 010 7M22 21a7 7 0 00-4-6.3"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
};
const ic = (n, cls='') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

/* ---------- state ---------- */
const S = { me:'mohit', view:'new', filter:'all', q:'', memberFilter:'all', detailTab:'calls', lastList:'#new' };
let seq = 2000;
const uid = p => p + (++seq);

/* ---------- money + status logic ---------- */
function tdsRate(c){
  if (c.declaration) return {rate:0, why:'Declaration on file'};
  if (!c.pan || !c.aadhaarLinked) return {rate:20, why:'PAN not linked to Aadhaar'};
  if (c.panCat === 'Individual' || c.panCat === 'HUF') return {rate:1, why:c.panCat};
  return {rate:2, why:c.panCat};
}
function bucketDays(l){
  const end = l.pod.receivedOn || (l.pod.lost ? l.pod.lost.on : TODAY);
  return Math.max(0, days(l.podAt, end));
}
function penalty(l){
  if (l.pod.lost) return null; // lost POD penalty rule on hold
  return Math.max(0, bucketDays(l) - 20) * 100;
}
function money(l){
  const chargesWB = l.charges.filter(c => c.mode === 'with_balance').reduce((a,c) => a + c.amount, 0);
  const chargesPaid = l.charges.filter(c => c.mode === 'paid').reduce((a,c) => a + c.amount, 0);
  const pen = penalty(l) || 0;
  const ded = l.deductions.reduce((a,d) => a + d.amount, 0);
  const before = l.freight + chargesWB - l.advance - pen - ded;
  const t = tdsRate(l.carrier);
  const live = l.requests.filter(r => r.status === 'pending' || r.status === 'approved');
  const requested = live.reduce((a,r) => a + r.gross, 0);
  const reqNet = r => r.gross - r.gross * t.rate / 100;
  const paidNet = r => r.payments.reduce((a,p) => a + p.amount, 0);
  const settledGross = live.filter(r => r.status === 'approved').reduce((a,r) => a + (reqNet(r) ? r.gross * Math.min(1, paidNet(r) / reqNet(r)) : r.gross), 0);
  const paidTotal = l.requests.reduce((a,r) => a + paidNet(r), 0);
  return { chargesWB, chargesPaid, pen, ded, before, t, requested, available: Math.max(0, before - requested),
    settledGross, paidTotal, tdsTotal: before * t.rate / 100, netTotal: before - before * t.rate / 100, reqNet, paidNet };
}
function reqState(l, r){
  const m = money(l);
  const due = m.reqNet(r) - m.paidNet(r);
  if (r.status !== 'approved') return r.status;
  return due <= 0.5 ? 'paid' : (m.paidNet(r) > 0 ? 'part' : 'approved');
}
function status(l){
  if (!l.claimedBy) return 'new';
  const m = money(l);
  const live = l.requests.filter(r => r.status !== 'rejected' && r.status !== 'withdrawn');
  if (live.length){
    const allPaid = live.every(r => reqState(l, r) === 'paid');
    if (allPaid && m.available <= 0.5) return 'fully';
    if (live.some(r => r.status === 'approved')) return 'partly';
    if (live.some(r => r.status === 'pending')) return 'requested';
  }
  if (l.pod.lost) return 'lost';
  if (l.pod.receivedOn) return 'received';
  if (l.pod.method) return 'transit';
  return 'nomethod';
}
const STATUS = {
  nomethod:{label:'POD details not recorded', cls:'p-amber'},
  dwi:{label:'Delivered with issues', cls:'p-red'},
  dwo:{label:'Delivered without issues', cls:'p-green'},
  transit:{label:'Original POD in transit', cls:'p-blue'},
  received:{label:'Original POD received', cls:'p-teal'},
  lost:{label:'POD lost', cls:'p-red'},
  requested:{label:'Payment requested', cls:'p-amber'},
  partly:{label:'Carrier partially paid', cls:'p-blue'},
  fully:{label:'Carrier fully paid', cls:'p-green'},
  new:{label:'New', cls:'p-grey'}
};
const FILTERS = [
  {id:'dwi', label:'Delivered with issues'},
  {id:'dwo', label:'Delivered without issues'},
  {id:'transit', label:'Original POD in transit'},
  {id:'received', label:'Original POD received'},
  {id:'lost', label:'POD lost'},
  {id:'requested', label:'Payment requested'},
  {id:'partly', label:'Carrier partially paid'},
  {id:'fully', label:'Carrier fully paid'}
];
function fstatus(l){ const s = status(l); return s === 'nomethod' ? (l.outcome === 'issue' ? 'dwi' : 'dwo') : s; }
function lastRejected(l){ const r = l.requests[l.requests.length - 1]; return r && r.status === 'rejected' ? r : null; }
function requestBlock(l){
  const m = money(l);
  if (!(l.pod.receivedOn || l.pod.lost)) return {why:'Mark the original POD received or lost first.'};
  if (l.outcome === 'issue' && !(l.ar && l.ar.shipperPaid)) return {why:'Delivered with issues. The balance stays on hold until Receivables records the shipper\'s payment.', kind:'ar'};
  if (!l.carrier.bank) return {why:'No bank account in the ' + l.carrier.type.toLowerCase() + ' master. Ask the Approval team to add it.', kind:'bank'};
  if (l.requests.some(r => r.status === 'pending')) return {why:'A request is waiting for Super Admin.', kind:'pending'};
  if (m.available <= 0.5) return {why:'Nothing left to request.', kind:'none'};
  return null;
}
function canEditMoney(l){ return !l.requests.some(r => r.status === 'pending') && status(l) !== 'fully'; }
function log(l, t){ l.activity.unshift({t, by: member(S.me).name, at: nowStamp()}); }
function isSA(){ return S.me === 'super'; }
function visible(l){ return isSA() || !l.claimedBy || l.claimedBy === S.me; }

/* ---------- shell ---------- */
const NAV = [
  ['Admin home', [['Analytics','chart'],['Approvals','shield'],['All Loads','pkg'],['Tracking','eye']]],
  ['Work', [['Placement','pin'],['Customer Support','head'],['Receivables','rupee'],['Payables','card'],['Post as Shipper','plus']]],
  ['Masters', [['Shippers','truck'],['Fleet Owners','truck'],['Brokers','user']]],
  ['Account', [['Team Members','people'],['Settings','gear']]]
];
function shell(){
  const me = member(S.me);
  const myCount = LOADS.filter(l => isSA() ? l.claimedBy : l.claimedBy === S.me).filter(l => !['fully'].includes(status(l))).length;
  $('#sb').innerHTML = `
    <div class="sb-logo"><img alt="Loadsmart" src="${LOGO}"></div>
    ${NAV.map(([g, items]) => `<div class="sb-grp">${g}</div><nav class="sb-nav" aria-label="${g}">${items.map(([n, i]) =>
      n === 'Payables'
      ? `<a class="sb-it on" href="#${isSA() ? 'all' : 'new'}" aria-current="page">${ic(i)}<span>${n}</span><span class="cnt">${myCount}</span></a>`
      : `<button class="sb-it" aria-disabled="true" title="Not part of this prototype">${ic(i)}<span>${n}</span></button>`).join('')}</nav>`).join('')}
    <div class="sb-seat">
      <div class="nm">${esc(me.name)}</div><div class="rl">${esc(me.role)}</div>
      <label for="seat">View the console as</label>
      <select id="seat" data-act="seat">
        ${MEMBERS.map(m => `<option value="${m.id}" ${m.id === S.me ? 'selected' : ''}>${m.name} · AP</option>`).join('')}
        <option value="super" ${isSA() ? 'selected' : ''}>Super Admin</option>
      </select>
    </div>`;
}
function top(title, sub){
  const me = member(S.me);
  const pend = LOADS.filter(l => l.requests.some(r => r.status === 'pending')).length;
  $('#top').innerHTML = `
    <div class="ttl"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
    <div class="sp"></div>
    <button class="ico-btn" aria-label="Notifications" title="Notifications">${ic('bell')}${isSA() && pend ? `<span class="dot">${pend}</span>` : ''}</button>
    <span class="av" title="${esc(me.name)}">${me.ini}</span>`;
}

/* ---------- list ---------- */
function counts(){
  const mine = LOADS.filter(l => l.claimedBy && (isSA() || l.claimedBy === S.me))
                    .filter(l => !isSA() || S.memberFilter === 'all' || l.claimedBy === S.memberFilter);
  const c = {new: LOADS.filter(l => !l.claimedBy).length, my: mine.length, approvals: LOADS.filter(l => l.requests.some(r => r.status === 'pending')).length};
  FILTERS.forEach(f => c[f.id] = mine.filter(l => fstatus(l) === f.id).length);
  return {c, mine};
}
function renderList(){
  const sa = isSA();
  const {c, mine} = counts();
  let rows, title;
  if (S.view === 'new'){ rows = LOADS.filter(l => !l.claimedBy); title = 'New loads'; }
  else if (S.view === 'approvals'){ rows = LOADS.filter(l => l.requests.some(r => r.status === 'pending')); title = 'Balance approvals'; }
  else {
    rows = S.filter === 'all' ? mine : mine.filter(l => fstatus(l) === S.filter);
    title = (sa ? 'All claimed loads' : 'My loads') + (S.filter !== 'all' ? ' · ' + FILTERS.find(f => f.id === S.filter).label : '');
  }
  const q = S.q.trim().toLowerCase();
  if (q) rows = rows.filter(l => [l.id, l.lr, l.shipper, l.carrier.name, l.from, l.to, l.pod.awb].join(' ').toLowerCase().includes(q));
  rows = rows.slice().sort((a, b) => S.view === 'new' ? a.podAt.localeCompare(b.podAt) : rank(a) - rank(b) || a.podAt.localeCompare(b.podAt));

  top('Payables', 'Carrier balance, from the POD image to the last payment');
  const myLabel = sa ? 'All claimed loads' : 'My loads';
  $('#page').innerHTML = `
  <div class="lay">
    <aside class="card views" aria-label="Views">
      <div class="vgrp">Queue</div>
      <button class="vit ${S.view === 'new' ? 'on' : ''}" data-go="#new">${ic('inbox')}New loads<span class="c">${c.new}</span></button>
      ${sa ? `<button class="vit ${S.view === 'approvals' ? 'on' : ''}" data-go="#approvals">${ic('shield')}Balance approvals<span class="c">${c.approvals}</span></button>` : ''}
      <div class="vsep"></div>
      <button class="vit ${S.view === 'my' && S.filter === 'all' ? 'on' : ''}" data-go="#${sa ? 'all' : 'my'}">${ic('user')}${myLabel}<span class="c">${c.my}</span></button>
      ${FILTERS.map(f => `<button class="vit sub ${S.view === 'my' && S.filter === f.id ? 'on' : ''}" data-go="#${sa ? 'all' : 'my'}-${f.id}">${f.label}<span class="c">${c[f.id]}</span></button>`).join('')}
      ${sa ? `<div class="vsep"></div><div class="vsel"><label for="mf">AP member</label><select id="mf" data-act="memberFilter"><option value="all">Everyone</option>${MEMBERS.map(m => `<option value="${m.id}" ${S.memberFilter === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}</select></div>` : ''}
    </aside>
    <section class="card tbl-card" aria-label="${esc(title)}">
      <div class="tbl-head">
        <div><h2>${esc(title)}</h2></div>
        <span class="sub">${rows.length} ${rows.length === 1 ? 'load' : 'loads'}</span>
        <div class="sp"></div>
        <label class="search"><span class="sr">Search loads</span>${ic('search')}<input id="q" type="text" placeholder="Search LR, load ID, shipper, carrier or AWB" value="${esc(S.q)}" data-act="q"></label>
      </div>
      ${rows.length ? `<div class="tbl-wrap">${S.view === 'new' ? tableNew(rows) : S.view === 'approvals' ? tableApprovals(rows) : tableMy(rows, sa)}</div>` : emptyState(q)}
    </section>
  </div>`;
}
function rank(l){ if (status(l) === 'nomethod') return l.outcome === 'issue' ? -1 : 0; return ({nomethod:0, transit:1, lost:2, received:3, requested:4, partly:5, fully:6})[status(l)] ?? 9; }
function emptyState(q){
  if (q) return `<div class="empty">${ic('search')}<h3>No load matches “${esc(S.q)}”</h3><p>Search covers LR number, load ID, shipper, carrier, route and AWB. Check the number or clear the search.</p><div class="btnrow" style="justify-content:center;margin-top:14px"><button class="btn btn-line" data-act="clearq">Clear search</button></div></div>`;
  const msg = {
    new:['New loads is clear','Loads land here once Tracking uploads the POD image.'],
    approvals:['Nothing to approve','Balance requests raised by AP show here.'],
    all:['No claimed loads','Claim a load from New loads to start.'],
    transit:['No POD in transit','Loads move here once you record how the POD is coming back.'],
    received:['No POD received yet','Loads move here when you mark the original POD received.'],
    lost:['No lost PODs',''],
    requested:['No requests waiting','Requests you raise wait here for Super Admin.'],
    partly:['No part payments',''],
    fully:['No loads fully paid yet',''],
    dwi:['No claimed loads with issues waiting','Loads you claim land here until you record how the POD is coming.'],
    dwo:['No claimed loads waiting','Loads you claim land here until you record how the POD is coming.']
  }[S.view === 'my' ? S.filter : S.view] || ['Nothing here',''];
  return `<div class="empty">${ic('inbox')}<h3>${msg[0]}</h3>${msg[1] ? `<p>${msg[1]}</p>` : ''}${S.view === 'my' && S.filter === 'all' && !isSA() ? `<div class="btnrow" style="justify-content:center;margin-top:14px"><button class="btn btn-pri" data-go="#new">Open New loads</button></div>` : ''}</div>`;
}
const loadCell = l => `<td class="idc nw"><div class="b2">${esc(l.lr)}</div><div class="s2">${esc(l.id)}</div></td>`;
function tableNew(rows){
  return `<table><thead><tr><th>Load</th><th>Shipper and route</th><th>Carrier</th><th>POD image</th><th class="r">Carrier balance</th><th>Delivery</th><th><span class="sr">Actions</span></th></tr></thead><tbody>
  ${rows.map(l => { const m = money(l); const d = days(l.podAt, TODAY); return `<tr class="click" data-go="#load-${l.id}">
    ${loadCell(l)}
    <td><div class="b2">${esc(l.shipper)}</div><div class="s2">${esc(l.from)} → ${esc(l.to)}</div></td>
    <td><div>${esc(l.carrier.name)}</div><div class="s2">${esc(l.carrier.type)}</div></td>
    <td class="nw"><div>${fmtD(l.podAt)}</div><div class="s2">${d === 0 ? 'Today' : d + (d === 1 ? ' day' : ' days') + ' ago'}</div></td>
    <td class="r num b2">${inr(m.before)}</td>
    <td>${l.outcome === 'issue' ? '<span class="pill p-red">Delivered with issues</span>' : '<span class="pill p-green">Without issues</span>'}</td>
    <td class="r"><button class="btn btn-pri btn-sm" data-act="claim" data-id="${l.id}">Claim</button></td></tr>`; }).join('')}
  </tbody></table>`;
}
function podCell(l){
  const st = status(l);
  if (st === 'nomethod') return `<span class="inline-warn">${ic('alert')}POD details missing</span>`;
  const how = l.pod.method === 'courier' ? `<div>${esc(l.pod.courier)}</div><div class="s2 mono">${esc(l.pod.awb)}</div>` : '<div>Driver bringing it</div>';
  return how;
}
function expCell(l){
  if (l.pod.lost) return `<span class="warn-t">Lost by ${l.pod.lost.by.toLowerCase()}</span><div class="s2">${fmtD(l.pod.lost.on)}</div>`;
  if (l.pod.receivedOn) return `<div>Received ${fmtD(l.pod.receivedOn)}</div>`;
  if (!l.pod.expected) return '<span class="s2">—</span>';
  const late = days(l.pod.expected, TODAY);
  return `<div>${fmtD(l.pod.expected)}</div>${late > 0 ? `<div class="warn-t" style="font-size:12px">${late} ${late === 1 ? 'day' : 'days'} late</div>` : ''}`;
}
const SHORT = {dwi:'Delivered with issues', dwo:'Delivered without issues', transit:'POD in transit', received:'POD received', lost:'POD lost', requested:'Payment requested', partly:'Partly paid', fully:'Fully paid', nomethod:'Details missing'};
function podSummary(l){
  if (status(l) === 'nomethod') return `<span class="inline-warn">${ic('alert')}POD details missing</span>`;
  const how = l.pod.method === 'courier' ? `${esc(l.pod.courier)} · <span class="mono">${esc(l.pod.awb)}</span>` : 'Driver bringing it';
  let when;
  if (l.pod.lost) when = `<span class="warn-t">Lost by ${l.pod.lost.by.toLowerCase()} · ${fmtD(l.pod.lost.on)}</span>`;
  else if (l.pod.receivedOn) when = `Received ${fmtD(l.pod.receivedOn)}`;
  else { const late = days(l.pod.expected, TODAY); when = `Expected ${fmtD(l.pod.expected)}${late > 0 ? ` · <span class="warn-t">${late} ${late === 1 ? 'day' : 'days'} late</span>` : ''}`; }
  return `<div>${how}</div><div class="s2">${when}</div>`;
}
function tableMy(rows, sa){
  return `<table><thead><tr><th>Load</th><th>Carrier</th><th>Original POD</th><th class="r">In bucket</th><th class="r">Carrier balance</th><th>Status</th></tr></thead><tbody>
  ${rows.map(l => { const m = money(l); const st = status(l); const bd = bucketDays(l); const pen = penalty(l); const rej = lastRejected(l);
    return `<tr class="click" data-go="#load-${l.id}">
    ${loadCell(l)}
    <td class="carr"><div>${esc(l.carrier.name)}</div><div class="s2">${esc(l.shipper)} · ${esc(l.from)} → ${esc(l.to)}</div></td>
    <td>${podSummary(l)}</td>
    <td class="r num"><div class="${bd > 20 && !l.pod.receivedOn && !l.pod.lost ? 'warn-t' : ''}">${bd} ${bd === 1 ? 'day' : 'days'}</div><div class="s2">${pen === null ? 'Penalty on hold' : pen ? `<span class="warn-t">Penalty − ${inr(pen)}</span>` : 'No penalty'}</div></td>
    <td class="r num b2">${inr(m.before)}</td>
    <td>${st === 'nomethod' ? (l.outcome === 'issue' ? '<span class="pill p-red">With issues</span>' : '<span class="pill p-green">Without issues</span>') : `<span class="pill ${STATUS[st].cls}">${SHORT[st]}</span>`}${rej && st !== 'requested' ? '<div style="margin-top:4px"><span class="pill p-red nodot">Request rejected</span></div>' : ''}${l.outcome === 'issue' && st !== 'nomethod' ? '<div style="margin-top:4px"><span class="pill p-red nodot">With issues</span></div>' : ''}${sa ? `<div class="s2" style="margin-top:6px;display:flex;align-items:center;gap:6px"><span class="av sm">${member(l.claimedBy).ini}</span>${esc(member(l.claimedBy).name)}</div>` : ''}</td>
    </tr>`; }).join('')}
  </tbody></table>`;
}
function tableApprovals(rows){
  return `<table><thead><tr><th>Request</th><th>Load</th><th>Carrier</th><th class="r">Request</th><th class="r">TDS</th><th class="r">Net to pay</th><th>Raised by</th></tr></thead><tbody>
  ${rows.map(l => { const r = l.requests.find(x => x.status === 'pending'); const m = money(l); return `<tr class="click" data-go="#load-${l.id}">
    <td class="idc nw"><div class="b2">${r.id}</div><div class="s2">${fmtD(r.raisedOn)}</div></td>
    <td class="nw"><div class="b2">${esc(l.lr)}</div><div class="s2">${esc(l.id)}</div></td>
    <td><div>${esc(l.carrier.name)}</div><div class="s2">${esc(l.shipper)}</div></td>
    <td class="r num">${inr(r.gross)}</td>
    <td class="r num">${m.t.rate}%</td>
    <td class="r num b2">${inr2(m.reqNet(r))}</td>
    <td class="nw">${esc(member(r.raisedBy).name)}</td>
    </tr>`; }).join('')}
  </tbody></table>`;
}

/* ---------- detail ---------- */
function renderDetail(id){
  const l = byId(id);
  if (!l || !visible(l)){
    top('Payables');
    $('#page').innerHTML = `<button class="crumb" data-go="${S.lastList}">${ic('back')}Back to Payables</button>
      <div class="card empty">${ic('lock')}<h3>${l ? 'This load is claimed by ' + esc(member(l.claimedBy).name) : 'Load not found'}</h3><p>${l ? 'AP members see only the loads they have claimed.' : 'Check the load ID and try again.'}</p></div>`;
    return;
  }
  const st = status(l), m = money(l), mine = l.claimedBy === S.me, sa = isSA();
  const canAct = mine; // AP owner acts; Super Admin approves and reassigns
  top(l.lr, `${l.id} · ${l.shipper} · ${l.from} → ${l.to}`);
  $('#page').innerHTML = `
    <button class="crumb" data-go="${S.lastList}">${ic('back')}Back to Payables</button>
    <section class="card d-head">
      <div class="idblk">
        <h1>${esc(l.lr)}</h1>
        <div class="meta"><span>${esc(l.id)}</span><span><b>${esc(l.shipper)}</b></span><span>${esc(l.from)} → ${esc(l.to)}</span><span>POD image ${fmtD(l.podAt)}</span></div>
        <div class="tags">
          ${st === 'new' ? '<span class="pill p-grey">Not claimed</span>' : st !== 'nomethod' ? `<span class="pill ${STATUS[st].cls}">${STATUS[st].label}</span>` : ''}
          ${l.outcome === 'issue' ? '<span class="pill p-red">Delivered with issues</span>' : '<span class="pill p-green">Delivered without issues</span>'}
          ${l.originalPodShipper ? '<span class="pill p-grey nodot">Shipper on original POD terms</span>' : ''}
        </div>
      </div>
      <div class="sp"></div>
      <div class="btnrow">
        ${l.claimedBy ? `<div class="owner"><span class="av sm">${member(l.claimedBy).ini}</span><div><div class="o-t">Claimed by</div><div class="o-n">${esc(member(l.claimedBy).name)}</div></div>
          ${(mine || sa) && st !== 'fully' ? `<button class="btn btn-ghost btn-sm" data-act="ownerMenu" data-id="${l.id}" aria-haspopup="true">Change</button>` : ''}</div>` : ''}
        ${!l.claimedBy && !sa ? `<button class="btn btn-pri" data-act="claim" data-id="${l.id}">Claim load</button>` : ''}
        ${canAct ? `<button class="btn btn-line" data-act="call" data-id="${l.id}">${ic('phone')}Log a call</button>` : ''}
      </div>
    </section>
    ${nextStep(l)}
    <div class="d-grid">
      <div class="col">
        ${podCard(l, canAct)}
        ${moneyCard(l, canAct)}
        ${requestsCard(l)}
      </div>
      <div class="col">
        ${carrierCard(l)}
        ${docsCard(l)}
        ${historyCard(l, canAct)}
      </div>
    </div>`;
}
function nextStep(l){
  const st = status(l), sa = isSA(), mine = l.claimedBy === S.me, m = money(l);
  const box = (tone, icon, h, p, btns='') => `<section class="next ${tone}" aria-label="Next step"><div class="n-ico">${ic(icon)}</div><div class="n-txt"><h2>${h}</h2>${p ? `<p>${p}</p>` : ''}</div><div class="btnrow">${btns}</div></section>`;
  const pending = l.requests.find(r => r.status === 'pending');
  if (sa && pending) return box('amber','shield',`Balance request ${pending.id} for ${inr(pending.gross)}`, `Raised by ${esc(member(pending.raisedBy).name)} on ${fmtD(pending.raisedOn)}. Net transfer after ${m.t.rate}% TDS is ${inr2(m.reqNet(pending))} to ${l.carrier.bank ? esc(l.carrier.bank.bank) + ' ••' + l.carrier.bank.last4 : 'no account on file'}.`,
    `<button class="btn btn-dgr" data-act="reject" data-id="${l.id}" data-r="${pending.id}">Reject</button><button class="btn btn-grn" data-act="approve" data-id="${l.id}" data-r="${pending.id}">${ic('check')}Approve</button>`);
  if (!l.claimedBy) return sa ? box('','inbox','Not claimed yet','An AP member claims it from New loads.') : box('','inbox','Claim this load to start','Once claimed, it moves to My loads and nobody else in AP sees it.', `<button class="btn btn-pri" data-act="claim" data-id="${l.id}">Claim load</button>`);
  if (!mine) return st === 'fully' ? box('green','check','Carrier fully paid', `${inr2(m.paidTotal)} paid across ${l.requests.filter(r=>r.status==='approved').length} transfer(s).`) : box('','user',`${esc(member(l.claimedBy).name)} is working this load`, `${STATUS[st].label}.`);
  const rej = lastRejected(l);
  const blk = requestBlock(l);
  const approvedDue = l.requests.find(r => ['approved','part'].includes(reqState(l, r)));
  switch (st){
    case 'nomethod': return box('amber','truck','Record how the original POD is coming back','Call the driver, then record the delivery method and when it will reach the office.',
      `<button class="btn btn-line" data-act="call" data-id="${l.id}">${ic('phone')}Log a call</button><button class="btn btn-pri" data-act="pod" data-id="${l.id}">Record POD details</button>`);
    case 'transit': { const late = days(l.pod.expected, TODAY); return box(late > 0 ? 'red' : '', 'truck', late > 0 ? `Original POD is ${late} ${late === 1 ? 'day' : 'days'} late` : `Original POD expected ${fmtD(l.pod.expected)}`,
      `${l.pod.method === 'courier' ? esc(l.pod.courier) + ' · AWB ' + esc(l.pod.awb) : 'Driver ' + esc(l.driver.name) + ' is bringing it'}. ${bucketDays(l)} days since the POD image${bucketDays(l) > 20 ? ', penalty is running' : ''}.`,
      `<button class="btn btn-line" data-act="lost" data-id="${l.id}">Mark lost</button><button class="btn btn-pri" data-act="received" data-id="${l.id}">${ic('check')}Mark received</button>`); }
    case 'lost':
    case 'received':
      if (rej) return box('red','alert',`${rej.id} was rejected`, esc(rej.reason), `<button class="btn btn-pri" data-act="request" data-id="${l.id}">Fix and resubmit</button>`);
      if (blk && blk.kind === 'ar') return box('amber','lock','Balance on hold', blk.why);
      if (blk && blk.kind === 'bank') return box('red','alert','Bank account missing', blk.why);
      return box('', 'rupee', st === 'lost' ? 'POD lost. You can still raise the balance request' : 'Original POD received. Raise the balance request', `Net payable ${inr2(m.netTotal)} after ${m.t.rate}% TDS.`,
        `<button class="btn btn-pri" data-act="request" data-id="${l.id}">Raise balance request</button>`);
    case 'requested': return box('amber','clock',`Waiting for Super Admin on ${pending.id}`, `Raised ${fmtD(pending.raisedOn)} for ${inr(pending.gross)}. Deductions are locked until it is decided.`,
      `<button class="btn btn-line" data-act="withdraw" data-id="${l.id}" data-r="${pending.id}">Withdraw request</button>`);
    case 'partly': {
      if (approvedDue) return box('','rupee',`${approvedDue.id} approved. Record the payment once it has gone through`, `${inr2(m.reqNet(approvedDue) - m.paidNet(approvedDue))} to transfer to ${esc(l.carrier.bank.bank)} ••${l.carrier.bank.last4}.`,
        `<button class="btn btn-grn" data-act="pay" data-id="${l.id}" data-r="${approvedDue.id}">Record payment</button>`);
      return box('','rupee',`${inr(m.available)} of the balance is not requested yet`, '', `<button class="btn btn-pri" data-act="request" data-id="${l.id}">Raise balance request</button>`);
    }
    case 'fully': return box('green','check','Carrier fully paid', `${inr2(m.paidTotal)} paid. Payment records stay editable if a detail was entered wrong.`);
  }
  return '';
}
function podCard(l, canAct){
  const p = l.pod, st = status(l);
  const method = p.method === 'courier' ? 'Courier' : p.method === 'driver' ? 'Driver bringing it' : '—';
  const pen = penalty(l);
  const late = p.expected && !p.receivedOn && !p.lost ? days(p.expected, TODAY) : 0;
  return `<section class="card" aria-labelledby="pod-h">
    <div class="card-h"><h2 id="pod-h">Original POD</h2><div class="sp"></div>
      ${canAct && st !== 'fully' && p.method ? `<button class="btn btn-line btn-sm" data-act="pod" data-id="${l.id}">${ic('pencil')}Edit details</button>` : ''}
      ${canAct && p.lost ? `<button class="btn btn-line btn-sm" data-act="received" data-id="${l.id}">Found it, mark received</button>` : ''}
      ${canAct && p.receivedOn && !l.requests.some(r => r.status !== 'rejected') ? `<button class="btn btn-ghost btn-sm" data-act="received" data-id="${l.id}">${ic('pencil')}Edit received date</button>` : ''}
    </div>
    <div class="card-b">
      ${st === 'nomethod' ? `<div class="alert amber">${ic('alert')}<div>Not recorded yet. Call the driver and record how the POD is coming back.</div></div>` : ''}
      ${p.lost ? `<div class="alert red">${ic('alert')}<div><b>Lost by ${p.lost.by.toLowerCase()}</b> on ${fmtD(p.lost.on)}${p.lost.note ? '. ' + esc(p.lost.note) : ''} ${canAct ? `<button class="btn btn-ghost btn-sm" data-act="lost" data-id="${l.id}" style="margin-left:4px">Edit</button>` : ''}</div></div>` : ''}
      <div class="kv">
        <div class="k"><div class="l">Coming by</div><div class="v">${method}</div></div>
        ${p.method === 'courier' ? `<div class="k"><div class="l">Courier</div><div class="v">${esc(p.courier)}</div></div><div class="k"><div class="l">AWB</div><div class="v mono">${esc(p.awb)}</div></div>`
          : `<div class="k"><div class="l">Driver</div><div class="v">${esc(l.driver.name)}<div class="s2">${esc(l.driver.phone)}</div></div></div><div class="k"><div class="l">Note</div><div class="v" style="font-weight:500;font-size:13px">${p.note ? esc(p.note) : '—'}</div></div>`}
        <div class="k"><div class="l">Expected</div><div class="v">${fmtD(p.expected)}${late > 0 ? ` <span class="warn-t" style="font-size:12px">${late}d late</span>` : ''}</div></div>
        <div class="k"><div class="l">Received</div><div class="v">${fmtD(p.receivedOn)}</div></div>
        <div class="k"><div class="l">In bucket</div><div class="v num">${bucketDays(l)} days <span class="s2">since ${fmtD(l.podAt)}</span></div></div>
      </div>
    </div></section>`;
}
function moneyCard(l, canAct){
  const m = money(l), edit = canAct && canEditMoney(l);
  const row = (lbl, sub, amt, neg, acts='') => `<div class="st-row"><div class="lbl">${lbl}${sub ? `<div class="s2">${sub}</div>` : ''}</div>${acts}<div class="amt ${neg ? 'neg' : ''}">${amt}</div></div>`;
  return `<section class="card" aria-labelledby="mn-h">
    <div class="card-h"><h2 id="mn-h">Carrier balance</h2><div class="sp"></div>
      ${edit ? `<button class="btn btn-line btn-sm" data-act="ded" data-id="${l.id}">${ic('plus')}Add deduction</button>` : ''}</div>
    <div class="card-b"><div class="st">
      ${row('Agreed carrier freight', '', inr(l.freight))}
      ${l.charges.filter(c => c.mode === 'with_balance').map(c => row(c.head + ' charge', 'Approved by shipper and Super Admin · paid with balance', '+ ' + inr(c.amount))).join('')}
      ${row('Advance paid', l.advance ? 'Recorded by Tracking' : 'No advance on this load', l.advance ? '− ' + inr(l.advance) : inr(0), !!l.advance)}
      ${row(l.pod.receivedOn || l.pod.lost ? 'POD penalty' : 'POD penalty so far', (penalty(l) === null ? 'Lost POD penalty rule on hold' : bucketDays(l) > 20 ? `${bucketDays(l) - 20} days over the 20 free days, ₹100 a day` : '20 free days, then ₹100 a day') + ' · <span class="lock">' + ic('lock') + 'Set by the system</span>', penalty(l) === null ? '—' : m.pen ? '− ' + inr(m.pen) : inr(0), !!m.pen)}
      ${l.deductions.map(d => row('Deduction', esc(d.reason) + (d.source === 'CS' ? ' · <span class="lock">' + ic('lock') + 'From CS, agreed with the shipper</span>' : ''), '− ' + inr(d.amount), true,
          edit && d.source !== 'CS' ? `<div class="acts"><button class="btn btn-ghost btn-sm" data-act="ded" data-id="${l.id}" data-d="${d.id}" aria-label="Edit deduction">${ic('pencil')}</button><button class="btn btn-ghost btn-sm" data-act="delDed" data-id="${l.id}" data-d="${d.id}" aria-label="Remove deduction">${ic('trash')}</button></div>` : '')).join('')}
      <div class="st-row tot"><div class="lbl">Balance before TDS</div><div class="amt">${inr(m.before)}</div></div>
      ${row(`TDS ${m.t.rate}%`, esc(m.t.why) + ' · PAN ' + esc(l.carrier.pan), m.t.rate ? '− ' + inr2(m.tdsTotal) : inr(0), m.t.rate > 0)}
      <div class="st-row tot big"><div class="lbl">Net payable</div><div class="amt">${inr2(m.netTotal)}</div></div>
      ${m.paidTotal ? row('Paid so far', '', '− ' + inr2(m.paidTotal)) + `<div class="st-row tot"><div class="lbl">Still to pay</div><div class="amt">${inr2(Math.max(0, m.netTotal - m.paidTotal))}</div></div>` : ''}
    </div>
    ${m.chargesPaid ? `<div class="s2" style="margin-top:10px">Charges Tracking paid separately: ${l.charges.filter(c => c.mode === 'paid').map(c => c.head + ' ' + inr(c.amount)).join(', ')}. Not added again.</div>` : ''}
    ${!canEditMoney(l) && canAct && status(l) !== 'fully' ? `<div class="s2" style="margin-top:10px"><span class="lock">${ic('lock')}Deductions are locked while a request waits for Super Admin.</span></div>` : ''}
    </div></section>`;
}
function requestsCard(l){
  if (!l.requests.length) return '';
  const m = money(l), sa = isSA(), mine = l.claimedBy === S.me;
  return `<section class="card" aria-labelledby="rq-h"><div class="card-h"><h2 id="rq-h">Balance requests and payments</h2></div><div class="card-b" style="padding-top:4px">
    ${l.requests.slice().reverse().map(r => { const rs = reqState(l, r); const net = m.reqNet(r), paid = m.paidNet(r);
      const pill = {pending:['Waiting for Super Admin','p-amber'], approved:['Approved, not paid','p-blue'], part:['Part paid','p-blue'], paid:['Paid','p-green'], rejected:['Rejected','p-red'], withdrawn:['Withdrawn','p-grey']}[rs];
      return `<article class="req">
        <div class="req-h"><span class="b2">${r.id}</span><span class="pill ${pill[1]}">${pill[0]}</span><div class="sp"></div>
          ${mine && rs === 'pending' ? `<button class="btn btn-ghost btn-sm" data-act="withdraw" data-id="${l.id}" data-r="${r.id}">Withdraw</button>` : ''}
          ${sa && rs === 'pending' ? `<button class="btn btn-dgr btn-sm" data-act="reject" data-id="${l.id}" data-r="${r.id}">Reject</button><button class="btn btn-grn btn-sm" data-act="approve" data-id="${l.id}" data-r="${r.id}">Approve</button>` : ''}
          ${mine && (rs === 'approved' || rs === 'part') ? `<button class="btn btn-grn btn-sm" data-act="pay" data-id="${l.id}" data-r="${r.id}">Record payment</button>` : ''}
        </div>
        <div class="req-n"><div>Requested<b>${inr(r.gross)}</b></div><div>TDS ${m.t.rate}%<b>${inr2(r.gross - net)}</b></div><div>Net transfer<b>${inr2(net)}</b></div></div>
        ${rs === 'rejected' ? `<div class="reason"><b>Reason from Super Admin</b>${esc(r.reason)}</div>` : ''}
        <ul class="tl">
          <li><span class="dt ok"></span><div class="t1">Raised</div><div class="t2">${esc(member(r.raisedBy).name)} · ${fmtD(r.raisedOn)}</div></li>
          <li><span class="dt ${rs === 'pending' ? 'wait' : rs === 'rejected' ? 'bad' : rs === 'withdrawn' ? '' : 'ok'}"></span><div class="t1">${rs === 'pending' ? 'Super Admin approval' : rs === 'rejected' ? 'Rejected by Super Admin' : rs === 'withdrawn' ? 'Withdrawn by AP' : 'Approved by Super Admin'}</div><div class="t2">${rs === 'pending' ? 'Waiting' : fmtD(r.decidedOn)}</div></li>
          ${['approved','part','paid'].includes(rs) ? `<li><span class="dt ${rs === 'paid' ? 'ok' : 'wait'}"></span><div class="t1">${rs === 'paid' ? 'Paid in full' : 'Payment'}</div><div class="t2">${inr2(paid)} of ${inr2(net)} recorded</div>
            ${r.payments.map(p => `<div class="pay"><div class="lbl"><div class="b2 num">${inr2(p.amount)} · ${p.mode}</div><div class="s2">UTR <span class="mono">${esc(p.utr)}</span> · ${fmtD(p.paidOn)}</div>
              <button class="file-chip" data-act="advice" data-id="${l.id}" data-r="${r.id}" data-p="${p.id}">${ic('doc')}<span>${esc(p.advice)}</span>${ic('eye')}</button></div>
              ${mine ? `<button class="btn btn-ghost btn-sm" data-act="pay" data-id="${l.id}" data-r="${r.id}" data-p="${p.id}" aria-label="Edit payment">${ic('pencil')}</button>` : ''}</div>`).join('')}</li>` : ''}
        </ul></article>`; }).join('')}
  </div></section>`;
}
function carrierCard(l){
  const c = l.carrier, t = tdsRate(c);
  return `<section class="card" aria-labelledby="cr-h"><div class="card-h"><h2 id="cr-h">Carrier</h2><div class="sp"></div><span class="pill p-grey nodot">${esc(c.type)}</span></div><div class="card-b">
    <dl class="kvl">
      <dt>Name</dt><dd>${esc(c.name)}</dd>
      <dt>Phone</dt><dd><a href="tel:${c.phone.replace(/\s/g,'')}">${esc(c.phone)}</a></dd>
      <dt>Driver</dt><dd>${esc(l.driver.name)} · <a href="tel:${l.driver.phone.replace(/\s/g,'')}">${esc(l.driver.phone)}</a></dd>
      <dt>Bank account</dt><dd>${c.bank ? `${esc(c.bank.bank)} ••${c.bank.last4}<div class="s2">${esc(c.bank.ifsc)} · ${esc(c.bank.holder)}</div>` : '<span class="warn-t">Not in master</span>'}</dd>
      <dt>PAN</dt><dd class="mono">${esc(c.pan)}</dd>
      <dt>PAN category</dt><dd>${esc(c.panCat)}</dd>
      <dt>Aadhaar and PAN</dt><dd>${c.aadhaarLinked ? 'Linked' : '<span class="warn-t">Not linked</span>'}</dd>
      <dt>TDS declaration</dt><dd>${c.declaration ? 'On file' : 'None'}</dd>
      <dt>TDS rate</dt><dd>${t.rate}%</dd>
    </dl>
    <div class="s2" style="margin-top:12px"><span class="lock">${ic('lock')}From the ${esc(c.type.toLowerCase())} master. Payments go only to this account.</span></div>
    ${l.outcome === 'issue' ? `<div class="sub-h">Delivery issue</div><div style="font-size:13.5px">${esc(l.issue)}</div>
      <div style="margin-top:8px">${l.ar && l.ar.shipperPaid ? `<span class="pill p-green">Shipper paid ${fmtD(l.ar.paidOn)}</span>` : '<span class="pill p-amber">Shipper payment not recorded by Receivables</span>'}</div>` : ''}
  </div></section>`;
}
function apUploads(l){
  const out = [];
  l.requests.forEach(r => r.payments.forEach(p => out.push({r, p})));
  return out;
}
function docsCard(l){
  const ups = apUploads(l);
  const docRow = d => `<li><span class="doc-ico ${d.kind === 'img' ? 'img' : d.kind === 'dmg' ? 'dmg' : ''}">${ic(d.kind === 'doc' ? 'doc' : 'img')}</span>
      <div class="lbl"><div class="b2" style="font-size:13.5px">${esc(d.name)}</div><div class="s2">${esc(d.by)} · ${fmtD(d.on)}</div></div>
      <button class="btn btn-ghost btn-sm" data-act="doc" data-id="${l.id}" data-d="${d.id}" aria-label="View ${esc(d.name)}">${ic('eye')}</button>
      <button class="btn btn-ghost btn-sm" data-act="dl" data-d="${esc(d.name)}" aria-label="Download ${esc(d.name)}">${ic('dl')}</button></li>`;
  const upRow = ({r, p}) => `<li><span class="doc-ico ap">${ic('rupee')}</span>
      <div class="lbl"><div class="b2" style="font-size:13.5px">${esc(p.advice)}</div><div class="s2">Payment advice · ${r.id} · ${inr2(p.amount)} · ${esc(member(p.by).name)} · ${fmtD(p.paidOn)}</div></div>
      <button class="btn btn-ghost btn-sm" data-act="advice" data-id="${l.id}" data-r="${r.id}" data-p="${p.id}" aria-label="View ${esc(p.advice)}">${ic('eye')}</button>
      <button class="btn btn-ghost btn-sm" data-act="dl" data-d="${esc(p.advice)}" aria-label="Download ${esc(p.advice)}">${ic('dl')}</button></li>`;
  return `<section class="card" aria-labelledby="dc-h"><div class="card-h"><h2 id="dc-h">Documents</h2><div class="sp"></div><span class="s2">${l.docs.length + ups.length}</span></div><div class="card-b" style="padding-top:6px">
    <div class="sub-h" style="margin-top:6px">Uploaded by AP</div>
    ${ups.length ? `<ul class="side-list">${ups.map(upRow).join('')}</ul>` : '<div class="s2" style="padding:8px 0 4px">No uploads yet</div>'}
    <div class="sub-h">From Tracking</div>
    <ul class="side-list">${l.docs.map(docRow).join('')}</ul>
  </div></section>`;
}
function historyCard(l, canAct){
  const tab = S.detailTab;
  return `<section class="card" aria-labelledby="hs-h"><div class="card-h"><h2 id="hs-h" class="sr">History</h2>
    <div class="seg-tabs" role="tablist"><button role="tab" aria-selected="${tab === 'calls'}" class="${tab === 'calls' ? 'on' : ''}" data-act="tab" data-t="calls">Calls (${l.calls.length})</button><button role="tab" aria-selected="${tab === 'activity'}" class="${tab === 'activity' ? 'on' : ''}" data-act="tab" data-t="activity">Activity (${l.activity.length})</button></div>
    <div class="sp"></div>${canAct && tab === 'calls' ? `<button class="btn btn-line btn-sm" data-act="call" data-id="${l.id}">${ic('plus')}Log a call</button>` : ''}</div>
    <div class="card-b" style="padding-top:8px">
    ${tab === 'calls' ? (l.calls.length ? l.calls.map(c => `<div class="call"><div class="call-h"><span class="b2">${esc(c.who)}${c.name ? ' · ' + esc(c.name) : ''}</span>
        <span class="pill ${c.outcome === 'Picked up' ? 'p-green' : 'p-grey'} nodot">${esc(c.outcome)}</span><div class="sp"></div>
        ${canAct && c.by === S.me ? `<button class="btn btn-ghost btn-sm" data-act="call" data-id="${l.id}" data-c="${c.id}" aria-label="Edit call">${ic('pencil')}</button>` : ''}</div>
        <div class="s2">${esc(c.phone)} · ${fmtDT(c.at)} · ${esc(member(c.by).name)}${c.follow ? ' · follow up ' + fmtD(c.follow) : ''}</div>${c.note ? `<p>${esc(c.note)}</p>` : ''}</div>`).join('')
        : `<div class="empty" style="padding:28px 8px">${ic('phone')}<h3>No calls logged yet</h3></div>`)
      : `<ul class="act">${l.activity.map(a => `<li><div><div>${esc(a.t)}</div><div class="s2">${esc(a.by)}</div></div><span class="w">${fmtDT(a.at)}</span></li>`).join('')}</ul>`}
  </div></section>`;
}

/* ---------- overlays ---------- */
function openDrawer(title, sub, body, foot){
  $('#drawer').innerHTML = `<div class="dr-h"><div><h2 id="dr-t">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><div class="sp"></div><button class="ico-btn" data-act="close" aria-label="Close">${ic('x')}</button></div>
    <form class="dr-b" id="frm" novalidate>${body}</form><div class="dr-f">${foot}</div>`;
  $('#drawer').classList.add('on'); $('#scrim').classList.add('on');
  setTimeout(() => { const f = $('#drawer input:not([type=radio]):not([type=file]), #drawer select, #drawer textarea'); f && f.focus(); }, 60);
}
function openModal(html, wide){
  $('#modal').className = 'modal on' + (wide ? ' wide' : '');
  $('#modal').innerHTML = html; $('#scrim').classList.add('on');
  setTimeout(() => { const b = $('#modal textarea, #modal .btn-pri, #modal .btn-red, #modal .btn-grn'); b && b.focus(); }, 60);
}
function closeAll(){ $('#drawer').classList.remove('on'); $('#modal').className = 'modal'; $('#scrim').classList.remove('on'); $('#pop').classList.remove('on'); }
let toastT;
function toast(msg, undo){
  const t = $('#toast'); t.innerHTML = `<span>${msg}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}`;
  t.classList.add('on'); toast.undo = undo; clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 5200);
}
const fld = (id, label, input, req, hint, errText) => `<div class="fld" id="f-${id}"><label for="${id}">${label}${req ? '<span class="req-star" aria-hidden="true">*</span>' : ''}</label>${input}${hint ? `<div class="hint">${hint}</div>` : ''}<div class="err-m" id="e-${id}">${errText || ''}</div></div>`;
function setErr(id, msg){ const f = $('#f-' + id); if (!f) return; f.classList.toggle('err', !!msg); $('#e-' + id).textContent = msg || ''; const i = $('#' + id); i && i.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
const val = id => { const e = $('#' + id); return e ? e.value.trim() : ''; };
const radio = name => { const e = document.querySelector(`input[name="${name}"]:checked`); return e ? e.value : ''; };

/* POD details */
function podForm(l){
  const p = l.pod, isEdit = !!p.method;
  openDrawer(isEdit ? 'Edit POD details' : 'Record POD details', `${l.lr} · driver ${esc(l.driver.name)}, ${esc(l.driver.phone)}`,
    `<div class="fld"><div class="lab" id="lm">How is the original POD coming?<span class="req-star" aria-hidden="true">*</span></div>
      <div class="radios" role="radiogroup" aria-labelledby="lm">
        <label><input type="radio" name="method" value="driver" ${p.method === 'driver' ? 'checked' : ''}>Driver bringing it</label>
        <label><input type="radio" name="method" value="courier" ${p.method === 'courier' ? 'checked' : ''}>Courier</label></div><div class="err-m" id="e-method"></div></div>
     <div id="courierFields" style="display:${p.method === 'courier' ? 'block' : 'none'}">
      <div class="row2">${fld('courier','Courier name', `<input id="courier" type="text" list="couriers" value="${esc(p.courier)}" autocomplete="off"><datalist id="couriers"><option>DTDC</option><option>Blue Dart</option><option>Professional Couriers</option><option>Delhivery</option><option>India Post</option></datalist>`, true)}
      ${fld('awb','AWB or docket number', `<input id="awb" type="text" value="${esc(p.awb)}" autocomplete="off">`, true)}</div></div>
     ${fld('expected','Expected at the Loadsmart office', `<input id="expected" type="date" value="${p.expected}" min="${isEdit ? l.podAt : TODAY}">`, true)}
     ${fld('podnote','Note', `<textarea id="podnote" placeholder="What the driver said">${esc(p.note)}</textarea>`, false)}`,
    `<button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-pri" data-act="savePod" data-id="${l.id}">${isEdit ? 'Save changes' : 'Save POD details'}</button>`);
  $('#frm').addEventListener('change', e => { if (e.target.name === 'method') { $('#courierFields').style.display = e.target.value === 'courier' ? 'block' : 'none'; $('#e-method').parentElement.classList.remove('err'); } });
}
function savePod(l){
  const method = radio('method'); let ok = true;
  const mf = $('#e-method').parentElement; mf.classList.toggle('err', !method); $('#e-method').textContent = method ? '' : 'Choose how the POD is coming.'; if (!method) ok = false;
  if (method === 'courier'){
    setErr('courier', val('courier') ? '' : 'Enter the courier name.'); if (!val('courier')) ok = false;
    const awb = val('awb'); const bad = !awb ? 'Enter the AWB number.' : !/^[A-Za-z0-9-]{5,20}$/.test(awb) ? 'AWB should be 5 to 20 letters or digits.' : '';
    setErr('awb', bad); if (bad) ok = false;
  }
  const ex = val('expected'); const isEdit = !!l.pod.method;
  const eErr = !ex ? 'Enter the expected date.' : (!isEdit && ex < TODAY) ? 'Expected date can\'t be in the past.' : ex < l.podAt ? 'Expected date can\'t be before the POD image date (' + fmtD(l.podAt) + ').' : '';
  setErr('expected', eErr); if (eErr) ok = false;
  if (!ok) return;
  const before = JSON.stringify(l.pod);
  Object.assign(l.pod, {method, courier: method === 'courier' ? val('courier') : '', awb: method === 'courier' ? val('awb') : '', expected: ex, note: val('podnote')});
  if (before !== JSON.stringify(l.pod)) log(l, (isEdit ? 'POD details changed: ' : 'POD details recorded: ') + (method === 'courier' ? `${l.pod.courier} ${l.pod.awb}` : 'driver bringing it') + `, expected ${fmtD(ex)}`);
  closeAll(); toast(isEdit ? 'POD details updated' : 'Moved to Original POD in transit'); route();
}
/* received */
function receivedForm(l){
  const editing = !!l.pod.receivedOn;
  openDrawer(editing ? 'Edit received date' : 'Mark original POD received', `${l.lr} · POD image ${fmtD(l.podAt)}`,
    `${l.pod.lost ? `<div class="alert blue">${ic('info')}<div>This clears the lost mark.</div></div>` : ''}
     ${fld('recv','Received at the office on', `<input id="recv" type="date" value="${l.pod.receivedOn || TODAY}" max="${TODAY}" min="${l.podAt}">`, true, 'Back-date it if it was not updated on the day.')}
     <div class="sum" style="margin-top:16px" id="recvSum"></div>
     ${l.originalPodShipper ? `<div class="alert blue" style="margin-top:14px;margin-bottom:0">${ic('info')}<div>This shipper works on original POD. Receivables is told to courier it on.</div></div>` : ''}`,
    `<button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-pri" data-act="saveRecv" data-id="${l.id}">${editing ? 'Save date' : 'Mark received'}</button>`);
  const upd = () => { const d = val('recv'); if (!d) return; const b = Math.max(0, days(l.podAt, d)); const pen = Math.max(0, b - 20) * 100;
    $('#recvSum').innerHTML = `<div class="st"><div class="st-row"><div class="lbl">In bucket</div><div class="amt">${b} days</div></div><div class="st-row"><div class="lbl">POD penalty</div><div class="amt ${pen ? 'neg' : ''}">${pen ? '− ' + inr(pen) : inr(0)}</div></div></div>`; };
  $('#recv').addEventListener('input', upd); upd();
}
function saveRecv(l){
  const d = val('recv');
  const err = !d ? 'Enter the date.' : d > TODAY ? 'Date can\'t be in the future.' : d < l.podAt ? 'Date can\'t be before the POD image (' + fmtD(l.podAt) + ').' : '';
  setErr('recv', err); if (err) return;
  const editing = !!l.pod.receivedOn; const wasLost = !!l.pod.lost;
  l.pod.receivedOn = d; l.pod.lost = null;
  log(l, editing ? `Received date changed to ${fmtD(d)}` : `Original POD received on ${fmtD(d)}${wasLost ? ' (was marked lost)' : ''}`);
  if (!editing && l.originalPodShipper) l.activity.unshift({t:'Receivables notified to courier the POD to the shipper', by:'System', at:nowStamp()});
  closeAll(); toast(editing ? 'Received date updated' : 'Moved to Original POD received'); route();
}
/* lost */
function lostForm(l){
  const x = l.pod.lost || {};
  openDrawer(l.pod.lost ? 'Edit lost POD' : 'Mark original POD lost', l.lr,
    `<div class="fld"><div class="lab" id="lb">Lost by<span class="req-star" aria-hidden="true">*</span></div><div class="radios" role="radiogroup" aria-labelledby="lb">
      <label><input type="radio" name="lostby" value="Courier" ${x.by === 'Courier' ? 'checked' : ''}>Courier</label><label><input type="radio" name="lostby" value="Driver" ${x.by === 'Driver' ? 'checked' : ''}>Driver</label></div><div class="err-m" id="e-lostby"></div></div>
     ${fld('loston','Found out on', `<input id="loston" type="date" value="${x.on || TODAY}" max="${TODAY}" min="${l.podAt}">`, true)}
     ${fld('lostnote','Note', `<textarea id="lostnote" placeholder="What the courier or driver said">${esc(x.note || '')}</textarea>`, false)}
     <div class="alert blue" style="margin-top:16px;margin-bottom:0">${ic('info')}<div>The balance can still be requested. Penalty and proof rules for lost PODs are on hold.</div></div>`,
    `${l.pod.lost ? `<button class="btn btn-ghost" data-act="unlost" data-id="${l.id}" style="margin-right:auto">Remove lost mark</button>` : ''}<button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-red" data-act="saveLost" data-id="${l.id}">${l.pod.lost ? 'Save changes' : 'Mark lost'}</button>`);
}
function saveLost(l){
  const by = radio('lostby'), on = val('loston'); let ok = true;
  const f = $('#e-lostby').parentElement; f.classList.toggle('err', !by); $('#e-lostby').textContent = by ? '' : 'Choose who lost it.'; if (!by) ok = false;
  const err = !on ? 'Enter the date.' : on > TODAY ? 'Date can\'t be in the future.' : on < l.podAt ? 'Date can\'t be before the POD image.' : '';
  setErr('loston', err); if (err) ok = false; if (!ok) return;
  const editing = !!l.pod.lost; l.pod.lost = {by, on, note: val('lostnote')};
  log(l, editing ? 'Lost POD details changed' : `Marked lost by ${by.toLowerCase()}`);
  closeAll(); toast(editing ? 'Lost POD details updated' : 'Moved to POD lost'); route();
}
/* deduction */
function dedForm(l, did){
  const d = l.deductions.find(x => x.id === did); const m = money(l);
  openDrawer(d ? 'Edit deduction' : 'Add deduction', `${l.lr} · ${inr(m.available)} not yet requested`,
    `${fld('damt','Amount', `<input id="damt" type="number" inputmode="numeric" min="1" step="1" value="${d ? d.amount : ''}">`, true)}
     ${fld('dreason','Reason', `<textarea id="dreason">${d ? esc(d.reason) : ''}</textarea>`, true)}`,
    `<button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-pri" data-act="saveDed" data-id="${l.id}" data-d="${did || ''}">${d ? 'Save changes' : 'Add deduction'}</button>`);
}
function saveDed(l, did){
  const d = l.deductions.find(x => x.id === did); const m = money(l);
  const cap = m.available + (d ? d.amount : 0);
  const a = Number(val('damt')); const r = val('dreason'); let ok = true;
  const aErr = !a || a <= 0 ? 'Enter an amount above zero.' : !Number.isInteger(a) ? 'Use whole rupees.' : a > cap ? 'Can\'t be more than the balance not yet requested (' + inr(cap) + ').' : '';
  setErr('damt', aErr); if (aErr) ok = false;
  setErr('dreason', r.length < 3 ? 'A reason is required for every deduction.' : ''); if (r.length < 3) ok = false;
  if (!ok) return;
  if (d){ log(l, `Deduction changed from ${inr(d.amount)} to ${inr(a)}`); d.amount = a; d.reason = r; }
  else { l.deductions.push({id: uid('x'), amount: a, reason: r, source:'AP'}); log(l, `Deduction added: ${inr(a)}, ${r}`); }
  closeAll(); toast(d ? 'Deduction updated' : 'Deduction added'); route();
}
function delDed(l, did){
  const d = l.deductions.find(x => x.id === did);
  openModal(`<div class="md-b"><h2>Remove this deduction?</h2><p>${inr(d.amount)} · ${esc(d.reason)}. The balance goes up by the same amount.</p></div>
    <div class="md-f"><button class="btn btn-line" data-act="close">Keep it</button><button class="btn btn-red" data-act="confirmDelDed" data-id="${l.id}" data-d="${did}">Remove deduction</button></div>`);
}
/* balance request */
function requestForm(l){
  const m = money(l), blk = requestBlock(l), rej = lastRejected(l);
  if (blk && blk.kind !== 'none'){ toast(blk.why); return; }
  openDrawer(rej ? 'Fix and resubmit' : 'Raise balance request', `${l.lr} · to Super Admin`,
    `${rej ? `<div class="alert red">${ic('alert')}<div><b>${rej.id} rejected:</b> ${esc(rej.reason)}<div style="margin-top:6px">Change the deductions on the load first if needed, then resubmit.</div></div></div>` : ''}
     <div class="sum"><div class="st">
       <div class="st-row"><div class="lbl">Balance before TDS</div><div class="amt">${inr(m.before)}</div></div>
       ${m.requested ? `<div class="st-row"><div class="lbl">Already requested</div><div class="amt">− ${inr(m.requested)}</div></div>` : ''}
       <div class="st-row tot"><div class="lbl">Available to request</div><div class="amt">${inr(m.available)}</div></div>
     </div></div>
     <div class="fld" style="margin-top:16px"><div class="lab" id="rqm">Request<span class="req-star" aria-hidden="true">*</span></div><div class="radios" role="radiogroup" aria-labelledby="rqm">
       <label><input type="radio" name="rqmode" value="full" checked>Full balance</label><label><input type="radio" name="rqmode" value="part">Part of it</label></div></div>
     <div id="partF" style="display:none">${fld('ramt','Amount to request', `<input id="ramt" type="number" inputmode="numeric" min="1" step="1">`, true)}</div>
     <div class="sum" style="margin-top:16px" id="rqSum"></div>
     <div class="sub-h">Pays to</div>
     <div style="font-size:13.5px"><b>${esc(l.carrier.bank.holder)}</b> · ${esc(l.carrier.bank.bank)} ••${l.carrier.bank.last4} · ${esc(l.carrier.bank.ifsc)}</div>
     ${fld('rnote','Note for Super Admin', `<textarea id="rnote"></textarea>`, false)}`,
    `<button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-pri" data-act="saveReq" data-id="${l.id}">${ic('send')}Send to Super Admin</button>`);
  const upd = () => {
    const part = radio('rqmode') === 'part'; $('#partF').style.display = part ? 'block' : 'none';
    const g = part ? (Number(val('ramt')) || 0) : m.available; const tds = g * m.t.rate / 100;
    $('#rqSum').innerHTML = `<div class="st"><div class="st-row"><div class="lbl">Request</div><div class="amt">${inr(g)}</div></div><div class="st-row"><div class="lbl">TDS ${m.t.rate}%<div class="s2">${esc(m.t.why)}</div></div><div class="amt">${m.t.rate ? '− ' + inr2(tds) : inr(0)}</div></div><div class="st-row tot"><div class="lbl">Net transfer</div><div class="amt">${inr2(g - tds)}</div></div></div>`;
  };
  $('#frm').addEventListener('input', upd); $('#frm').addEventListener('change', upd); upd();
}
function saveReq(l){
  const m = money(l); const part = radio('rqmode') === 'part'; let g = m.available;
  if (part){ g = Number(val('ramt'));
    const e = !g || g <= 0 ? 'Enter an amount above zero.' : !Number.isInteger(g) ? 'Use whole rupees.' : g > m.available ? 'Can\'t be more than ' + inr(m.available) + '.' : '';
    setErr('ramt', e); if (e) return; }
  const id = 'BR-' + (1040 + l.requests.length + Math.floor(Math.random() * 50));
  l.requests.push({id, gross: g, raisedOn: TODAY, raisedBy: S.me, status:'pending', note: val('rnote'), payments: []});
  log(l, `Balance request ${id} raised for ${inr(g)}`);
  closeAll(); toast(`${id} sent to Super Admin`); route();
}
function withdraw(l, rid){
  openModal(`<div class="md-b"><h2>Withdraw ${rid}?</h2><p>It leaves Super Admin's queue and the deductions unlock. You can raise it again.</p></div>
    <div class="md-f"><button class="btn btn-line" data-act="close">Keep request</button><button class="btn btn-red" data-act="confirmWithdraw" data-id="${l.id}" data-r="${rid}">Withdraw</button></div>`);
}
/* super admin */
function approve(l, rid){
  const r = l.requests.find(x => x.id === rid); const m = money(l);
  openModal(`<div class="md-b"><h2>Approve ${rid}?</h2><p>${inr(r.gross)} requested, ${inr2(m.reqNet(r))} to transfer after ${m.t.rate}% TDS to ${esc(l.carrier.bank.bank)} ••${l.carrier.bank.last4}. ${esc(member(r.raisedBy).name)} sees the approval on the AP console.</p>${r.note ? `<p><b>Note from AP:</b> ${esc(r.note)}</p>` : ''}</div>
    <div class="md-f"><button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-grn" data-act="confirmApprove" data-id="${l.id}" data-r="${rid}">Approve</button></div>`);
}
function reject(l, rid){
  openModal(`<div class="md-b"><h2>Reject ${rid}</h2><p>It goes back to ${esc(member(l.requests.find(x => x.id === rid).raisedBy).name)} to fix and resubmit.</p>
    <div class="fld" id="f-rj" style="margin-top:14px"><label for="rj">Reason<span class="req-star" aria-hidden="true">*</span></label><textarea id="rj"></textarea><div class="err-m" id="e-rj"></div></div></div>
    <div class="md-f"><button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-red" data-act="confirmReject" data-id="${l.id}" data-r="${rid}">Reject request</button></div>`);
}
/* payment */
function payForm(l, rid, pid){
  const r = l.requests.find(x => x.id === rid), m = money(l), p = r.payments.find(x => x.id === pid);
  const due = m.reqNet(r) - m.paidNet(r) + (p ? p.amount : 0);
  openDrawer(p ? 'Edit payment' : 'Record payment', `${rid} · ${l.lr} · ${inr2(due)} ${p ? 'can be recorded' : 'to record'}`,
    `<div class="sum" style="margin-bottom:16px"><div class="st"><div class="st-row"><div class="lbl">Paid to<div class="s2">${esc(l.carrier.bank.holder)} · ${esc(l.carrier.bank.ifsc)}</div></div><div class="amt">${esc(l.carrier.bank.bank)} ••${l.carrier.bank.last4}</div></div></div></div>
     ${fld('pamt','Amount paid', `<input id="pamt" type="number" inputmode="decimal" step="0.01" min="0.01" value="${p ? p.amount : due}">`, true)}
     ${fld('utr','UTR or transaction ID', `<input id="utr" type="text" autocomplete="off" value="${p ? esc(p.utr) : ''}" style="font-family:var(--f-mono)">`, true)}
     <div class="fld"><div class="lab" id="pmd">Payment mode<span class="req-star" aria-hidden="true">*</span></div><div class="radios" role="radiogroup" aria-labelledby="pmd">
       ${['NEFT','RTGS','UPI'].map(x => `<label><input type="radio" name="pmode" value="${x}" ${(p ? p.mode : '') === x ? 'checked' : ''}>${x}</label>`).join('')}</div><div class="err-m" id="e-pmode"></div></div>
     ${fld('paidon','Paid on', `<input id="paidon" type="date" max="${TODAY}" min="${r.decidedOn}" value="${p ? p.paidOn : TODAY}">`, true)}
     <div class="fld" id="f-adv"><div class="lab">Payment advice<span class="req-star" aria-hidden="true">*</span></div>
       <label class="file" for="adv">${ic('upload')}<div><div class="fn" id="advName">${p ? esc(p.advice) : 'Attach the bank\'s payment advice'}</div><div class="s2">${p ? 'Choose a file to replace it · ' : ''}PDF, JPG or PNG</div></div><input id="adv" type="file" accept=".pdf,.jpg,.jpeg,.png"></label>
       <div class="err-m" id="e-adv"></div></div>`,
    `<button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-grn" data-act="savePay" data-id="${l.id}" data-r="${rid}" data-p="${pid || ''}">${p ? 'Save changes' : 'Record payment'}</button>`);
  $('#adv').addEventListener('change', e => { const f = e.target.files[0]; $('#advName').textContent = f ? f.name : 'Attach the bank\'s payment advice'; $('#advName').dataset.v = f ? f.name : ''; payForm.file = f || null; setErr('adv', ''); });
  payForm.file = null;
  if (p) $('#advName').dataset.v = p.advice;
}
function savePay(l, rid, pid){
  const r = l.requests.find(x => x.id === rid), m = money(l), p = r.payments.find(x => x.id === pid);
  const due = m.reqNet(r) - m.paidNet(r) + (p ? p.amount : 0);
  const a = Number(val('pamt')), utr = val('utr').toUpperCase(), mode = radio('pmode'), on = val('paidon'), adv = $('#advName').dataset.v; let ok = true;
  const aErr = !a || a <= 0 ? 'Enter the amount paid.' : a > due + 0.001 ? 'Can\'t be more than ' + inr2(due) + ' left on ' + rid + '.' : '';
  setErr('pamt', aErr); if (aErr) ok = false;
  let uErr = !utr ? 'Enter the UTR.' : !/^[A-Z0-9]{8,22}$/.test(utr) ? 'UTR should be 8 to 22 letters or digits.' : '';
  if (!uErr){ for (const x of LOADS) for (const rr of x.requests) for (const pp of rr.payments) if (pp.utr === utr && pp.id !== pid) uErr = `This UTR is already recorded on ${x.lr}.`; }
  setErr('utr', uErr); if (uErr) ok = false;
  const pm = $('#e-pmode').parentElement; pm.classList.toggle('err', !mode); $('#e-pmode').textContent = mode ? '' : 'Choose the payment mode.'; if (!mode) ok = false;
  const dErr = !on ? 'Enter the date.' : on > TODAY ? 'Date can\'t be in the future.' : on < r.decidedOn ? 'Date can\'t be before the approval on ' + fmtD(r.decidedOn) + '.' : '';
  setErr('paidon', dErr); if (dErr) ok = false;
  setErr('adv', adv ? '' : 'Attach the payment advice. Record the payment only once it has gone through.'); if (!adv) ok = false;
  if (!ok) return;
  const f = payForm.file; let fileInfo = {};
  if (f){ try { fileInfo = {adviceUrl: URL.createObjectURL(f), adviceType: f.type}; } catch(_){} }
  if (p){ if (f && p.advice !== adv) log(l, `Payment advice on ${rid} replaced: ${p.advice} → ${adv}`); Object.assign(p, {amount: a, utr, mode, paidOn: on, advice: adv, editedAt: nowStamp()}, fileInfo); log(l, `Payment on ${rid} edited`); }
  else { r.payments.push(Object.assign({id: uid('p'), amount: a, utr, mode, paidOn: on, advice: adv, by: S.me, at: nowStamp()}, fileInfo)); log(l, `Payment of ${inr2(a)} recorded on ${rid} by ${mode}`); }
  closeAll(); toast(p ? 'Payment updated' : (status(l) === 'fully' ? 'Carrier fully paid' : 'Payment recorded')); route();
}
/* call log */
function callForm(l, cid){
  const c = l.calls.find(x => x.id === cid);
  const who = c ? c.who : 'Driver';
  const opts = [['Driver', l.driver.name, l.driver.phone], ['Carrier', l.carrier.name, l.carrier.phone], ['Courier', '', ''], ['Shipper', l.shipper, ''], ['Other', '', '']];
  openDrawer(c ? 'Edit call' : 'Log a call', l.lr,
    `<div class="fld"><div class="lab" id="cw">Spoke to<span class="req-star" aria-hidden="true">*</span></div><div class="radios" role="radiogroup" aria-labelledby="cw">
      ${opts.map(o => `<label><input type="radio" name="cwho" value="${o[0]}" data-n="${esc(o[1])}" data-p="${esc(o[2])}" ${who === o[0] ? 'checked' : ''}>${o[0]}</label>`).join('')}</div></div>
     <div class="row2">${fld('cname','Name', `<input id="cname" type="text" value="${esc(c ? c.name : l.driver.name)}">`, false)}${fld('cphone','Phone', `<input id="cphone" type="tel" value="${esc(c ? c.phone : l.driver.phone)}">`, true)}</div>
     <div class="fld"><div class="lab" id="co">Outcome<span class="req-star" aria-hidden="true">*</span></div><div class="radios" role="radiogroup" aria-labelledby="co">
      ${['Picked up','Did not pick up','Switched off'].map(x => `<label><input type="radio" name="cout" value="${x}" ${(c ? c.outcome : '') === x ? 'checked' : ''}>${x}</label>`).join('')}</div><div class="err-m" id="e-cout"></div></div>
     ${fld('cnote','What was discussed', `<textarea id="cnote">${esc(c ? c.note : '')}</textarea>`, false)}
     ${fld('cfollow','Follow up on', `<input id="cfollow" type="date" min="${TODAY}" value="${c && c.follow ? c.follow : ''}">`, false)}`,
    `<button class="btn btn-line" data-act="close">Cancel</button><button class="btn btn-pri" data-act="saveCall" data-id="${l.id}" data-c="${cid || ''}">${c ? 'Save changes' : 'Save call'}</button>`);
  $('#frm').addEventListener('change', e => { if (e.target.name === 'cwho'){ $('#cname').value = e.target.dataset.n; $('#cphone').value = e.target.dataset.p; } });
}
function saveCall(l, cid){
  const out = radio('cout'), phone = val('cphone'); let ok = true;
  const f = $('#e-cout').parentElement; f.classList.toggle('err', !out); $('#e-cout').textContent = out ? '' : 'Choose how the call went.'; if (!out) ok = false;
  const pErr = !phone ? 'Enter the number you called.' : phone.replace(/\D/g,'').length < 10 ? 'Enter a 10 digit number.' : '';
  setErr('cphone', pErr); if (pErr) ok = false; if (!ok) return;
  const data = {who: radio('cwho'), name: val('cname'), phone, outcome: out, note: val('cnote'), follow: val('cfollow')};
  const c = l.calls.find(x => x.id === cid);
  if (c) Object.assign(c, data); else l.calls.unshift(Object.assign({id: uid('c'), at: nowStamp(), by: S.me}, data));
  S.detailTab = 'calls'; closeAll(); toast(c ? 'Call updated' : 'Call logged'); route();
}
/* ownership */
function ownerMenu(btn, l){
  const pop = $('#pop'); const r = btn.getBoundingClientRect();
  pop.innerHTML = `<div class="ph">Reassign to</div>
    ${MEMBERS.map(m => `<button data-act="reassign" data-id="${l.id}" data-m="${m.id}" ${m.id === l.claimedBy ? 'disabled' : ''}><span class="av sm">${m.ini}</span>${m.name}${m.id === l.claimedBy ? ' · current' : ''}</button>`).join('')}
    <div class="sepl"></div><button class="dgr" data-act="release" data-id="${l.id}">${ic('inbox')}Release to New loads</button>`;
  pop.style.top = (r.bottom + window.scrollY + 6) + 'px'; pop.style.left = Math.max(12, Math.min(window.innerWidth - 272, r.right - 260)) + 'px';
  pop.classList.add('on'); setTimeout(() => pop.querySelector('button:not(:disabled)').focus(), 30);
}
function adviceView(l, rid, pid){
  const r = l.requests.find(x => x.id === rid), p = r.payments.find(x => x.id === pid);
  const isImg = p.adviceUrl && /^image\//.test(p.adviceType || '');
  openModal(`<div class="md-b"><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1"><h2>${esc(p.advice)}</h2><p style="margin-top:4px">Payment advice · ${r.id} · ${esc(l.lr)}</p></div><button class="ico-btn" data-act="close" aria-label="Close">${ic('x')}</button></div>
    <div class="doc-prev">${isImg ? `<img src="${p.adviceUrl}" alt="${esc(p.advice)}" style="max-width:100%;max-height:320px;border-radius:8px">` : '<div class="paper" aria-label="Document preview"><i style="width:60%"></i><i></i><i></i><i style="width:80%"></i><i></i><i style="width:40%"></i><i></i><i></i><i style="width:70%"></i></div>'}</div>
    <dl class="kvl" style="margin-top:16px">
      <dt>Amount</dt><dd>${inr2(p.amount)}</dd><dt>UTR</dt><dd class="mono">${esc(p.utr)}</dd><dt>Mode</dt><dd>${esc(p.mode)}</dd><dt>Paid on</dt><dd>${fmtD(p.paidOn)}</dd>
      <dt>Uploaded by</dt><dd>${esc(member(p.by).name)} · ${fmtDT(p.at)}</dd>${p.editedAt ? `<dt>Last edited</dt><dd>${fmtDT(p.editedAt)}</dd>` : ''}
    </dl></div>
    <div class="md-f"><button class="btn btn-line" data-act="close">Close</button><button class="btn btn-pri" data-act="dl" data-d="${esc(p.advice)}">${ic('dl')}Download</button></div>`, true);
}
function docView(l, did){
  const d = l.docs.find(x => x.id === did);
  openModal(`<div class="md-b"><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1"><h2>${esc(d.name)}</h2><p style="margin-top:4px">${esc(l.lr)} · ${esc(d.by)} · ${fmtD(d.on)}</p></div><button class="ico-btn" data-act="close" aria-label="Close">${ic('x')}</button></div>
    <div class="doc-prev"><div class="paper" aria-label="Document preview"><i style="width:60%"></i><i></i><i></i><i style="width:80%"></i><i></i><i style="width:40%"></i><i></i><i></i><i style="width:70%"></i></div></div></div>
    <div class="md-f"><button class="btn btn-line" data-act="close">Close</button><button class="btn btn-pri" data-act="dl" data-d="${esc(d.name)}">${ic('dl')}Download</button></div>`, true);
}

/* ---------- actions ---------- */
function claim(l){
  if (l.raceClaim){ const who = member(l.raceClaim); l.claimedBy = l.raceClaim; delete l.raceClaim; l.activity.unshift({t:'Claimed', by:who.name, at:nowStamp()});
    toast(`${who.name} claimed ${l.lr} a moment ago`); location.hash = S.lastList; route(); return; }
  l.claimedBy = S.me; log(l, 'Claimed');
  toast(`${l.lr} moved to My loads`, () => { l.claimedBy = null; l.activity.shift(); route(); });
  location.hash = '#load-' + l.id;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-go]');
  if (!$('#pop').contains(e.target) && !(t && t.dataset.act === 'ownerMenu')) $('#pop').classList.remove('on');
  if (!t) { if (e.target.id === 'scrim') closeAll(); return; }
  if (t.dataset.go && !t.dataset.act){ if (e.target.closest('button[data-act]')) return; location.hash = t.dataset.go; $('#sb').classList.remove('on'); return; }
  const a = t.dataset.act, l = t.dataset.id ? byId(t.dataset.id) : null;
  switch (a){
    case 'menu': $('#sb').classList.toggle('on'); break;
    case 'close': closeAll(); break;
    case 'claim': e.stopPropagation(); claim(l); break;
    case 'pod': podForm(l); break;
    case 'savePod': savePod(l); break;
    case 'received': receivedForm(l); break;
    case 'saveRecv': saveRecv(l); break;
    case 'lost': lostForm(l); break;
    case 'saveLost': saveLost(l); break;
    case 'unlost': l.pod.lost = null; log(l, 'Lost mark removed'); closeAll(); toast('Lost mark removed'); route(); break;
    case 'ded': dedForm(l, t.dataset.d); break;
    case 'saveDed': saveDed(l, t.dataset.d); break;
    case 'delDed': delDed(l, t.dataset.d); break;
    case 'confirmDelDed': { const d = l.deductions.find(x => x.id === t.dataset.d); l.deductions = l.deductions.filter(x => x.id !== t.dataset.d); log(l, `Deduction removed: ${inr(d.amount)}`); closeAll(); toast('Deduction removed'); route(); break; }
    case 'request': requestForm(l); break;
    case 'saveReq': saveReq(l); break;
    case 'withdraw': withdraw(l, t.dataset.r); break;
    case 'confirmWithdraw': { const r = l.requests.find(x => x.id === t.dataset.r); r.status = 'withdrawn'; r.decidedOn = TODAY; log(l, `${r.id} withdrawn`); closeAll(); toast(`${r.id} withdrawn`); route(); break; }
    case 'approve': approve(l, t.dataset.r); break;
    case 'confirmApprove': { const r = l.requests.find(x => x.id === t.dataset.r); r.status = 'approved'; r.decidedOn = TODAY; log(l, `${r.id} approved`); closeAll(); toast(`${r.id} approved. AP can record the payment`); route(); break; }
    case 'reject': reject(l, t.dataset.r); break;
    case 'confirmReject': { const why = $('#rj').value.trim(); if (why.length < 5){ setErr('rj', 'Give AP a reason they can act on.'); return; }
      const r = l.requests.find(x => x.id === t.dataset.r); r.status = 'rejected'; r.decidedOn = TODAY; r.reason = why; log(l, `${r.id} rejected`); closeAll(); toast(`${r.id} rejected and sent back to AP`); route(); break; }
    case 'pay': payForm(l, t.dataset.r, t.dataset.p); break;
    case 'savePay': savePay(l, t.dataset.r, t.dataset.p); break;
    case 'call': callForm(l, t.dataset.c); break;
    case 'saveCall': saveCall(l, t.dataset.c); break;
    case 'ownerMenu': e.stopPropagation(); ownerMenu(t, l); break;
    case 'reassign': { const m = member(t.dataset.m), prev = l.claimedBy; l.claimedBy = m.id; log(l, `Reassigned to ${m.name}`); $('#pop').classList.remove('on');
      toast(`${l.lr} reassigned to ${m.name}`, () => { l.claimedBy = prev; l.activity.shift(); route(); }); if (!isSA()) location.hash = S.lastList; route(); break; }
    case 'release': { const prev = l.claimedBy; l.claimedBy = null; log(l, 'Released to New loads'); $('#pop').classList.remove('on');
      toast(`${l.lr} released to New loads`, () => { l.claimedBy = prev; l.activity.shift(); route(); }); location.hash = S.lastList; route(); break; }
    case 'doc': docView(l, t.dataset.d); break;
    case 'advice': adviceView(l, t.dataset.r, t.dataset.p); break;
    case 'dl': toast(`Downloading ${esc(t.dataset.d)}`); break;
    case 'tab': S.detailTab = t.dataset.t; route(); break;
    case 'undo': toast.undo && toast.undo(); $('#toast').classList.remove('on'); break;
    case 'clearq': S.q = ''; route(); break;
  }
});
document.addEventListener('input', e => {
  if (e.target.dataset.act === 'q'){ S.q = e.target.value; const pos = e.target.selectionStart; route(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }
});
document.addEventListener('change', e => {
  if (e.target.dataset.act === 'seat'){ S.me = e.target.value; S.q = ''; S.memberFilter = 'all'; closeAll(); location.hash = isSA() ? '#all' : '#my'; route(); }
  if (e.target.dataset.act === 'memberFilter'){ S.memberFilter = e.target.value; route(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeAll();
  if (e.key === 'Enter' && e.target.matches('tr.click')) location.hash = e.target.dataset.go;
});

/* ---------- router ---------- */
function route(){
  const h = location.hash || '#new';
  const s = h.slice(1);
  shell();
  if (s.startsWith('load-')){ renderDetail(s.slice(5)); }
  else {
    let [v, f] = s.split(/-(.+)/);
    if (!['new','my','all','approvals'].includes(v)) v = isSA() ? 'all' : 'new';
    if (v === 'approvals' && !isSA()) v = 'new';
    if (v === 'my' && isSA()) v = 'all';
    if (v === 'all' && !isSA()) v = 'my';
    S.view = (v === 'my' || v === 'all') ? 'my' : v;
    S.filter = (S.view === 'my' && f && FILTERS.some(x => x.id === f)) ? f : 'all';
    const nl = '#' + v + (S.filter !== 'all' ? '-' + S.filter : '');
    if (nl !== S.lastList) S.q = '';
    S.lastList = nl;
    renderList();
  }
  document.querySelectorAll('tr.click').forEach(r => r.tabIndex = 0);
  document.querySelectorAll('table').forEach(t => { const hs = [...t.querySelectorAll('thead th')].map(h => h.textContent.trim()); t.querySelectorAll('tbody tr').forEach(r => [...r.children].forEach((c, i) => c.dataset.l = hs[i] || '')); });
}
window.addEventListener('hashchange', () => { closeAll(); route(); window.scrollTo(0, 0); });
route();
