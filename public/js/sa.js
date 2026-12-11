// Super Admin and Masters, live on the database, inside Umar's exported screens.
(async function () {
  const S = Snap;
  const { $, $$, esc, inr, fmtDate, fmtDT, initials, today, uid } = S;
  const sb = LS.sb;
  const me = await LS.guard('console');
  if (!me) return;
  const isSA = me.role === 'super_admin';
  sb.rpc('touch_me').then(() => {});

  // The export also placed a static copy of the Post as Shipper form after the screens; hide it.
  [...document.body.children].forEach((el) => { if (el.tagName !== 'SCRIPT' && !el.classList.contains('xp-screen') && !el.querySelector('.xp-screen') && !/^sx-/.test(el.className || '')) el.style.display = 'none'; });
  S.collectBadges();
  S.captureTemplates();
  S.stripNotes();

  // ───────────── data ─────────────
  const D = { profiles: [], shipper: [], broker: [], driver: [], blacklist: [], location: [], settings: {}, loads: [], approvals: [] };
  async function loadAll() {
    const [p, m, l, a] = await Promise.all([
      sb.from('profiles').select('*').order('full_name'),
      sb.from('masters').select('*'),
      sb.from('loads').select('*').order('created_at', { ascending: false }),
      sb.from('approvals').select('*').order('created_at', { ascending: false }),
    ]);
    for (const r of [p, m, l, a]) if (r.error) throw r.error;
    D.profiles = p.data; D.loads = l.data; D.approvals = a.data;
    for (const k of ['shipper', 'broker', 'driver', 'blacklist', 'location']) D[k] = [];
    for (const r of m.data) {
      if (r.type === 'settings') D.settings = { ...r.data };
      else if (D[r.type]) D[r.type].push({ key: r.key, ...r.data });
    }
    for (const k of ['shipper', 'broker', 'driver']) D[k].sort((x, y) => String(x.name).localeCompare(y.name));
    D.blacklist.sort((x, y) => String(y.date).localeCompare(String(x.date)));
  }
  async function saveMaster(type, key, data) {
    const clean = { ...data }; delete clean.key;
    const { error } = await sb.from('masters').upsert({ type, key, data: clean }, { onConflict: 'type,key' });
    if (error) throw new Error(/row-level security/.test(error.message) ? 'Your team cannot change this.' : error.message);
  }
  const byKey = (t, k) => D[t].find((x) => x.key === k);
  const profileName = (id) => D.profiles.find((p) => p.id === id)?.full_name || '—';
  const daysUntil = (d) => (d ? Math.ceil((new Date(d) - new Date(today())) / 864e5) : null);

  S.afterSave = async () => { await loadAll(); render(); };
  let rt;
  sb.channel('sa')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'masters' }, () => later())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => later())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'loads' }, () => later())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, () => later())
    .subscribe();
  function later() { clearTimeout(rt); rt = setTimeout(async () => { if ($('.sx-dw')) return; await loadAll(); render(); }, 500); }
  // Backup to live updates: re-read every 15 s while the page is in view (not on the post form, which keeps its typing).
  setInterval(() => { if (document.visibilityState === 'visible' && !$('.sx-dw') && !['post-as-shipper', 'settings'].includes(current)) later(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && current !== 'post-as-shipper') later(); });

  // ───────────── chrome: avatar menu, bell, sidebar ─────────────
  for (const sec of $$('.xp-screen')) {
    const av = $$('header span', sec).find((s) => s.textContent.trim() === 'LO');
    if (av) {
      av.textContent = initials(me.full_name); av.style.cursor = 'pointer';
      av.onclick = (e) => { e.stopPropagation(); S.menu(av, [
        ...LS.modulesFor(me).filter((m) => m.id !== 'console').map((m) => ({ label: `Open ${m.label}`, href: m.href })),
        { label: 'Log out', danger: true, onClick: LS.logout }], `<b>${esc(me.full_name)}</b><span>${esc(LS.roleLabel(me))} · ${esc(me.username)}</span>`); };
      const bell = av.previousElementSibling;
      if (bell && bell.tagName === 'BUTTON') bell.onclick = () => S.toast('Notifications are not part of the training environment.');
    }
    // Sidebar items outside this screen set: Placement, Tracking and Payables open their modules; the rest are not in training.
    for (const a of $$('aside a, aside button', sec)) {
      const t = a.textContent.trim(); const h = a.getAttribute('href') || '';
      if (t === 'Placement') { a.setAttribute('href', '/m/placement.html'); continue; }
      if (t === 'Tracking') { a.setAttribute('href', '/m/tracking.html'); continue; }
      if (t === 'Payables') { a.setAttribute('href', '/m/payables.html'); continue; }
      if (!h.startsWith('#') || h === '#') a.onclick = (e) => { e.preventDefault(); S.toast(`${t} is not part of the training environment yet.`); };
    }
    // The Approval team's queue is wired in a later step; hide its links for now.
    $$('aside a[href="#approvals"], aside a[href="#approval-detail"]', sec).forEach((a) => (a.style.display = 'none'));
  }

  const STATUS = { approved: 'Approved', awaiting: 'Awaiting approval', on_hold: 'On hold', rejected: 'Rejected', blacklisted: 'Blacklisted', active: 'Active', inactive: 'Inactive', lifted: 'Lifted' };
  const TONE = { approved: 'green', awaiting: 'amber', on_hold: 'amber', rejected: 'grey', blacklisted: 'red', active: 'green', inactive: 'grey', lifted: 'grey' };
  const st = {}; // per-screen filter state
  const state = (id, def) => (st[id] ||= { chip: def, q: '' });
  const matches = (q, ...vals) => !q || vals.join(' ').toLowerCase().includes(q);

  // ═════════════ TEAM MEMBERS ═════════════
  const TEAMS = [['super_admin', 'Admin'], ['approval', 'Approval'], ['placement', 'Placement'], ['tracking', 'Tracking'], ['cs', 'CS'], ['ar', 'Receivables'], ['ap', 'Payables'], ['sales', 'Sales']];
  const TEAM_NAME = Object.fromEntries(TEAMS);
  const teamOf = (p) => (p.role === 'super_admin' ? 'super_admin' : p.team);

  function teamMembers() {
    const sec = S.section('team-members'); const s = state('team', 'all');
    const all = D.profiles;
    S.chips(sec, [{ id: 'all', label: 'All', count: all.length }, ...TEAMS.map(([k, l]) => ({ id: k, label: l, count: all.filter((p) => teamOf(p) === k).length }))], s.chip, (c) => { s.chip = c; teamMembers(); });
    S.search(sec, (q) => { s.q = q; teamMembers(); });
    const data = all.filter((p) => (s.chip === 'all' || teamOf(p) === s.chip) && matches(s.q, p.full_name, p.username, p.mobile, p.employee_id));
    S.rows(sec, data, (p) => {
      const accts = D.shipper.filter((x) => x.salesperson === p.full_name).length;
      return {
        tpl: p.role === 'super_admin' ? 0 : 1,
        cells: [
          [initials(p.full_name), p.full_name],
          [p.employee_id || '—'],
          [p.mobile || '—'],
          (td) => { const pill = $$('span.rounded-full', td).find((x) => x.textContent.trim()); if (pill) { const cls = S.BADGE[TEAM_NAME[teamOf(p)]]; if (cls) pill.className = cls; S.setTexts(pill, [TEAM_NAME[teamOf(p)] || p.team]); } },
          [p.title || (p.role === 'super_admin' ? 'Admin' : 'Team Member')],
          [p.reports_to ? profileName(p.reports_to) : '—'],
          [p.works_on || 'Web'],
          [p.team === 'sales' ? `${accts} accounts` : '—'],
          (td) => { S.setTexts(td, [p.active ? 'Active' : 'Inactive']); const dot = td.querySelector('span.rounded-full'); if (dot && !p.active) dot.style.background = '#94A3B8'; },
          [p.last_active_at ? fmtDT(p.last_active_at) : 'Never'],
        ],
      };
    }, (p, i, b) => {
      if (!b) return memberDrawer(p);
      const btns = $$('button', b.closest('tr'));
      if (i === 0) { navigator.clipboard?.writeText(p.mobile || ''); return S.toast('Mobile copied.'); }
      if (i === btns.length - 2) return memberDrawer(p);
      S.menu(b, [
        { label: 'Edit', onClick: () => memberDrawer(p) },
        { label: 'Reset password', onClick: () => resetPw(p) },
        ...(p.id === me.id ? [] : [p.active ? { label: 'Deactivate', danger: true, onClick: () => deactivate(p) } : { label: 'Activate', onClick: () => activate(p) }]),
      ]);
    }, 'Nobody in this team yet.');
    S.footer(sec, `${data.length} rows`);
    S.onButton(sec, /^\+ Add Team Member$/, () => memberDrawer());
  }
  const resetPw = (p) => S.drawer({ title: `Reset password · ${p.full_name}`, sub: 'Share the new password with them directly.', saveLabel: 'Reset password',
    fields: [{ k: 'password', label: 'New password', required: true, hint: 'At least 8 characters' }],
    onSave: async (v) => { await LS.api('/api/users', 'PATCH', { id: p.id, password: v.password }); return `Password reset for ${p.full_name}.`; } });
  const activate = async (p) => { try { await LS.api('/api/users', 'PATCH', { id: p.id, active: true }); S.toast(`${p.full_name} activated.`); await loadAll(); render(); } catch (e) { S.toast(e.message, true); } };
  function deactivate(p) {
    const accounts = D.shipper.filter((s) => s.salesperson === p.full_name);
    const others = D.profiles.filter((x) => x.active && x.id !== p.id && x.team === 'sales');
    S.drawer({
      title: `Deactivate ${p.full_name}?`, sub: 'They lose access right away and cannot log in until you activate them again. Their history stays.', saveLabel: 'Deactivate', danger: true,
      fields: accounts.length ? [{ k: 'takeover', label: `Who takes over their ${accounts.length} shipper account(s)?`, type: 'select', options: [...others.map((o) => o.full_name), ['', 'Nobody for now']] }] : [],
      onSave: async (v) => {
        for (const s of accounts) await saveMaster('shipper', s.key, { ...s, salesperson: v.takeover || '' });
        await LS.api('/api/users', 'PATCH', { id: p.id, active: false });
        return `${p.full_name} deactivated.`;
      },
    });
  }
  function memberDrawer(p) {
    const editing = !!p;
    S.drawer({
      title: editing ? p.full_name : 'Add Team Member',
      sub: editing ? `Logs in as ${p.username}` : 'They can log in as soon as you save. One team per person; the team decides what they see.',
      fields: [
        { k: 'full_name', label: 'Full name', required: true },
        ...(editing ? [] : [{ type: 'row', fields: [
          { k: 'username', label: 'Username or work email', required: true, hint: 'They log in with this' },
          { k: 'password', label: 'Password', required: true, hint: 'At least 8 characters' }] }]),
        { type: 'row', fields: [
          { k: 'team', label: 'Team', type: 'select', options: TEAMS, required: true },
          { k: 'title', label: 'Role', type: 'select', options: ['Team Member', 'Team Lead', 'ASM', 'Admin'], blank: false }] },
        { type: 'row', fields: [
          { k: 'employee_id', label: 'Employee ID', placeholder: 'LS1001' },
          { k: 'mobile', label: 'Mobile', placeholder: '10 digits', pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' }] },
        { type: 'row', fields: [
          { k: 'reports_to', label: 'Reports to', type: 'select', options: D.profiles.filter((x) => x.active && x.id !== p?.id).map((x) => [x.id, x.full_name]) },
          { k: 'works_on', label: 'Works on', type: 'select', options: ['Web', 'Mobile Web'], blank: false }] },
      ],
      values: editing ? { ...p, team: teamOf(p) } : { team: 'placement', title: 'Team Member', works_on: 'Web' },
      saveLabel: editing ? 'Save changes' : 'Add Team Member',
      extra: editing ? [{ label: 'Reset password', onClick: () => { resetPw(p); return S.KEEP; } }] : [],
      onSave: async (v) => {
        const role = v.team === 'super_admin' ? 'super_admin' : 'member';
        const payload = { full_name: v.full_name, role, team: role === 'member' ? v.team : null, title: role === 'super_admin' && v.title === 'Team Member' ? 'Admin' : v.title, employee_id: v.employee_id, mobile: v.mobile, reports_to: v.reports_to, works_on: v.works_on };
        if (editing) { await LS.api('/api/users', 'PATCH', { id: p.id, ...payload }); return `${v.full_name} saved.`; }
        await LS.api('/api/users', 'POST', { ...payload, username: v.username, password: v.password });
        return `${v.full_name} added. They log in as ${v.username.toLowerCase()}.`;
      },
    });
  }

  // ═════════════ status actions shared by masters ═════════════
  function statusActions(type, r, label) {
    if (!r || r.status === 'blacklisted') return [];
    const out = [];
    if (r.status !== 'approved') out.push({ label: 'Approve', cls: '', onClick: async () => { await saveMaster(type, r.key, { ...r, status: 'approved', note: '', status_by: me.full_name, status_at: new Date().toISOString() }); return `${label} approved.`; } });
    if (r.status !== 'on_hold') out.push({ label: 'Put on hold', onClick: () => { S.askReason(`Put ${r.name} on hold`, 'They cannot be used until approved again.', 'What is the problem?', async (why) => { await saveMaster(type, r.key, { ...r, status: 'on_hold', note: why }); return `${label} on hold.`; }); return S.KEEP; } });
    if (r.status !== 'rejected') out.push({ label: 'Reject', cls: 'danger', onClick: () => { S.askReason(`Reject ${r.name}`, 'Rejected accounts cannot be used.', 'Reason', async (why) => { await saveMaster(type, r.key, { ...r, status: 'rejected', note: why }); return `${label} rejected.`; }); return S.KEEP; } });
    return out;
  }
  function addButton(sec, label, fn) {
    // The exports have no Add button on the masters; add one styled like Export CSV, next to it.
    const exp = S.button(sec, /^Export CSV$/);
    if (!exp || exp.parentElement.querySelector('[data-sx-add]')) return exp;
    const add = exp.cloneNode(true);
    add.dataset.sxAdd = '1';
    S.textNodes(add).forEach((n, i) => (n.nodeValue = i ? '' : label));
    add.querySelector('svg')?.remove();
    add.style.background = 'hsl(var(--primary))'; add.style.color = 'hsl(var(--primary-foreground))'; add.style.borderColor = 'transparent';
    add.onclick = fn;
    exp.after(add);
    return exp;
  }
  const salesNames = (keep) => [...new Set([...D.profiles.filter((p) => p.active && p.team === 'sales').map((p) => p.full_name), ...(keep ? [keep] : [])])];

  // ═════════════ SHIPPERS ═════════════
  function shippers() {
    const sec = S.section('shippers'); const s = state('shippers', 'all'); const all = D.shipper;
    const c = (x) => all.filter((r) => r.status === x).length;
    const owed = all.filter((r) => Number(r.outstanding) > 0);
    S.kpis(sec, [
      ['Approved', c('approved'), `${all.filter((r) => r.status === 'approved' && r.loads_30d > 0).length} moved a load in 30 days`],
      ['Awaiting approval', c('awaiting'), 'Waiting on the Approval team'],
      ['No salesperson', all.filter((r) => !r.salesperson).length, 'Shippers with nobody on the account'],
      ['With outstanding', owed.length, `${inr(owed.reduce((a, r) => a + Number(r.outstanding || 0), 0))} outstanding`],
    ]);
    const tabs = [['all', 'All', () => true], ['approved', 'Approved'], ['awaiting', 'Awaiting'], ['on_hold', 'On Hold'], ['rejected', 'Rejected'], ['blacklisted', 'Blacklisted']];
    S.chips(sec, tabs.map(([id, l, t]) => ({ id, label: l, count: all.filter(t || ((r) => r.status === id)).length })), s.chip, (x) => { s.chip = x; shippers(); });
    S.search(sec, (q) => { s.q = q; shippers(); });
    const data = all.filter((r) => (s.chip === 'all' || r.status === s.chip) && matches(s.q, r.name, r.gstin, r.city));
    S.rows(sec, data, (r) => ({
      tpl: r.status === 'blacklisted' ? 3 : r.status === 'awaiting' ? 4 : 0,
      cells: [[r.name, r.city || ''], [r.gstin || '—'], [r.salesperson || 'Not assigned', r.salesperson ? 'Change' : 'Assign'], [String(r.loads_30d ?? 0)], [inr(r.outstanding || 0)],
        { badge: STATUS[r.status] || r.status, tone: TONE[r.status], texts: r.status === 'blacklisted' ? [undefined, 'Cannot post loads'] : undefined }],
    }), (r, i, b) => (b && /Change|Assign/.test(b.textContent) ? salesDrawer(r) : shipperDrawer(r)), 'No shippers here.');
    S.footer(sec, `Showing ${data.length} of ${all.length} shippers`);
    addButton(sec, '+ Add Shipper', () => shipperDrawer());
    S.onButton(sec, /^Export CSV$/, () => S.csv('shippers', ['Shipper', 'City', 'GSTIN', 'Salesperson', 'Loads 30d', 'Outstanding', 'Status'], data.map((r) => [r.name, r.city, r.gstin, r.salesperson, r.loads_30d, r.outstanding, STATUS[r.status]])));
  }
  const salesDrawer = (r) => S.drawer({ title: `Salesperson · ${r.name}`, sub: 'Who sells to and looks after this shipper.', values: r,
    fields: [{ k: 'salesperson', label: 'Salesperson', type: 'select', options: salesNames(r.salesperson), hint: salesNames().length ? '' : 'Add people to the Sales team in Team Members to pick them here.' }],
    onSave: async (v) => { await saveMaster('shipper', r.key, { ...r, salesperson: v.salesperson }); return 'Salesperson saved.'; } });
  function shipperDrawer(r) {
    S.drawer({
      title: r ? r.name : 'Add Shipper',
      sub: r ? `${STATUS[r.status]}${r.note ? ' · ' + r.note : ''}` : 'A new shipper starts as Awaiting approval until it is verified.',
      fields: [
        { type: 'section', label: 'Company' },
        { k: 'name', label: 'Shipper name', required: true },
        { type: 'row', fields: [{ k: 'city', label: 'City', required: true }, { k: 'gstin', label: 'GSTIN', required: true, placeholder: '06AAACL1234M1ZX', pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i, patternMsg: 'GSTIN should be 15 characters, like 06AAACL1234M1ZX.' }] },
        { k: 'billing_address', label: 'Billing address', type: 'textarea' },
        { type: 'section', label: 'Contact and account' },
        { type: 'row', fields: [{ k: 'contact_name', label: 'Contact person' }, { k: 'mobile', label: 'Contact mobile', pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' }] },
        { k: 'salesperson', label: 'Salesperson', type: 'select', options: salesNames(r?.salesperson) },
        { type: 'row', fields: [{ k: 'credit_days', label: 'Credit days', type: 'number', min: 0 }, { k: 'outstanding', label: 'Outstanding (₹)', type: 'number', min: 0 }] },
      ],
      values: r || { credit_days: 30, outstanding: 0 },
      saveLabel: r ? 'Save changes' : 'Add Shipper',
      extra: statusActions('shipper', r, 'Shipper'),
      onSave: async (v) => {
        v.gstin = v.gstin.toUpperCase();
        if (D.shipper.some((x) => x.gstin === v.gstin && x.key !== r?.key)) throw new Error('A shipper with this GSTIN already exists.');
        await saveMaster('shipper', r?.key || uid('shp'), { ...(r || { status: 'awaiting', loads_30d: 0 }), ...v });
        return r ? 'Shipper saved.' : `${v.name} added as Awaiting approval. Approve it to post loads for it.`;
      },
    });
  }

  // ═════════════ BROKERS ═════════════
  function brokers() {
    const sec = S.section('brokers'); const s = state('brokers', 'all'); const all = D.broker;
    const c = (x) => all.filter((r) => r.status === x).length;
    S.kpis(sec, [
      ['Approved', c('approved'), `${all.filter((r) => r.status === 'approved' && r.loads_30d > 0).length} placed a load in 30 days`],
      ['Awaiting approval', c('awaiting'), 'Waiting on the Approval team'],
      ['On hold', c('on_hold'), 'KYC or PAN discrepancy'],
      ['Original POD past 15 days', all.reduce((a, r) => a + (r.pods_overdue || 0), 0), `Across ${all.filter((r) => r.pods_overdue).length} brokers`],
      ['On WhatsApp', all.filter((r) => r.whatsapp).length, `${all.filter((r) => !r.whatsapp).length} not on WhatsApp`],
    ]);
    const tabs = [['all', 'All', () => true], ['approved', 'Approved'], ['awaiting', 'Awaiting'], ['on_hold', 'On Hold'], ['rejected', 'Rejected'], ['blacklisted', 'Blacklisted']];
    S.chips(sec, tabs.map(([id, l, t]) => ({ id, label: l, count: all.filter(t || ((r) => r.status === id)).length })), s.chip, (x) => { s.chip = x; brokers(); });
    S.search(sec, (q) => { s.q = q; brokers(); });
    const data = all.filter((r) => (s.chip === 'all' || r.status === s.chip) && matches(s.q, r.name, r.contact_name, r.mobile, r.base, r.lanes));
    S.rows(sec, data, (r) => {
      const notes = [r.status === 'blacklisted' ? 'Cannot be sourced or placed' : r.note, r.whatsapp ? '' : 'Not on WhatsApp'].filter(Boolean);
      return {
        tpl: 0,
        cells: [[r.name, `${r.contact_name || ''} ·`, r.mobile || ''], [r.base || '—'], [(r.trucks || []).join(', ') || '—'], [r.lanes || '—'], [`${r.tds_pct ?? 1}%`], [String(r.loads_30d ?? 0)], [r.rating ? String(r.rating) : '—'],
          { badge: STATUS[r.status] || r.status, tone: TONE[r.status], texts: [undefined, notes.length ? notes.join(' · ') : null] }],
      };
    }, (r) => brokerDrawer(r), 'No brokers here.');
    S.footer(sec, `Showing ${data.length} of ${all.length} brokers`);
    addButton(sec, '+ Add Broker', () => brokerDrawer());
    S.onButton(sec, /^Export CSV$/, () => S.csv('brokers', ['Broker', 'Contact', 'Mobile', 'Base', 'Trucks', 'Lanes', 'TDS %', 'Loads 30d', 'Rating', 'Status'], data.map((b) => [b.name, b.contact_name, b.mobile, b.base, (b.trucks || []).join('; '), b.lanes, b.tds_pct, b.loads_30d, b.rating, STATUS[b.status]])));
  }
  function brokerDrawer(r) {
    S.drawer({
      title: r ? r.name : 'Add Broker',
      sub: r ? `${STATUS[r.status]}${r.note ? ' · ' + r.note : ''}` : 'A new broker starts as Awaiting approval until it is verified.',
      fields: [
        { type: 'section', label: 'Company' },
        { k: 'name', label: 'Broker / company name', required: true },
        { type: 'row', fields: [{ k: 'base', label: 'Base city', required: true }, { k: 'pan', label: 'PAN', required: true, placeholder: 'AAKFS1234K', pattern: /^[A-Z]{5}\d{4}[A-Z]$/i, patternMsg: 'PAN should be like AAKFS1234K.' }] },
        { k: 'gstin', label: 'GSTIN', hint: 'Optional for brokers below the GST threshold' },
        { type: 'section', label: 'Contact' },
        { type: 'row', fields: [{ k: 'contact_name', label: 'Contact person', required: true }, { k: 'mobile', label: 'Mobile', required: true, pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' }] },
        { k: 'whatsapp', label: 'On WhatsApp (gets rate requests and load memos)', type: 'check' },
        { type: 'section', label: 'Operations' },
        { k: 'trucks', label: 'Truck types they source', type: 'checks', options: D.settings.truck_types || [] },
        { k: 'lanes', label: 'Lanes', placeholder: 'Mumbai ⇢ Pune, Nagpur' },
        { type: 'row', fields: [{ k: 'tds_pct', label: 'TDS', type: 'select', options: [['0', '0% (declaration on file)'], ['1', '1%'], ['2', '2%']], blank: false }, { k: 'rating', label: 'Rating (1 to 5)', type: 'number', step: '0.1' }] },
      ],
      values: r ? { ...r, tds_pct: String(r.tds_pct ?? 1) } : { whatsapp: true, tds_pct: '1' },
      saveLabel: r ? 'Save changes' : 'Add Broker',
      extra: statusActions('broker', r, 'Broker'),
      onSave: async (v) => {
        if (v.rating !== null && (v.rating < 1 || v.rating > 5)) throw new Error('Rating should be between 1 and 5.');
        await saveMaster('broker', r?.key || uid('brk'), { ...(r || { status: 'awaiting', loads_30d: 0 }), ...v, pan: v.pan.toUpperCase(), tds_pct: Number(v.tds_pct) });
        return r ? 'Broker saved.' : `${v.name} added as Awaiting approval.`;
      },
    });
  }

  // ═════════════ DRIVERS ═════════════
  const CHECK = { verified_sarathi: 'Verified on Sarathi', verified_manual: 'Verified manually', failed: 'Sarathi check failed', expired: 'Licence expired', not_checked: 'Not checked', no_record: 'No record on Sarathi' };
  const effCheck = (r) => { const d = daysUntil(r.valid_till); return d !== null && d < 0 && String(r.check_status).startsWith('verified') ? 'expired' : r.check_status || 'not_checked'; };
  const validity = (r) => { const d = daysUntil(r.valid_till); return !r.valid_till ? null : d < 0 ? `Expired ${fmtDate(r.valid_till, true)}` : d <= 30 ? `Expires ${fmtDate(r.valid_till, true)}` : `Valid till ${fmtDate(r.valid_till, true)}`; };
  function drivers() {
    const sec = S.section('drivers'); const s = state('drivers', 'all'); const all = D.driver;
    const exp = all.filter((r) => { const d = daysUntil(r.valid_till); return d !== null && d >= 0 && d <= 30; });
    const attention = all.filter((r) => ['failed', 'expired', 'not_checked', 'no_record'].includes(effCheck(r)));
    S.kpis(sec, [
      ['Drivers', all.length, `${all.filter((r) => r.status === 'active').length} active`],
      ['Licence verified', all.filter((r) => effCheck(r).startsWith('verified')).length, 'Latest Sarathi or manual check passed'],
      ['Licence expiring', exp.length, 'Within the next 30 days'],
      ['Needs attention', attention.length, 'Failed, expired or not checked'],
      ['On WhatsApp', all.filter((r) => r.whatsapp !== false).length, `${all.filter((r) => r.whatsapp === false).length} not on WhatsApp`],
    ]);
    const tabs = [['all', 'All', () => true], ['active', 'Active'], ['inactive', 'Inactive'], ['blacklisted', 'Blacklisted']];
    S.chips(sec, tabs.map(([id, l, t]) => ({ id, label: l, count: all.filter(t || ((r) => r.status === id)).length })), s.chip, (x) => { s.chip = x; drivers(); });
    S.search(sec, (q) => { s.q = q; drivers(); });
    const data = all.filter((r) => (s.chip === 'all' || r.status === s.chip) && matches(s.q, r.name, r.mobile, r.broker_name, r.dl_no, r.last_truck));
    S.rows(sec, data, (r) => {
      const chk = effCheck(r);
      return {
        tpl: chk.startsWith('verified') ? 0 : chk === 'failed' ? 6 : chk === 'expired' ? 7 : 9,
        cells: [[r.name, r.mobile || ''], [r.broker_name || '—'], [r.dl_no || '—', r.licence_class || '—'],
          (td) => S.setTexts(td, [CHECK[chk] || chk, validity(r)]),
          [r.last_truck || '—'], [String(r.loads_30d ?? 0), `/ ${r.loads_total ?? 0} total`], [r.last_load ? fmtDate(r.last_load) : '—'],
          { badge: STATUS[r.status] || r.status, tone: TONE[r.status], texts: [undefined, r.status === 'blacklisted' ? 'Cannot be named on a load' : null] }],
      };
    }, (r) => driverDrawer(r), 'No drivers here.');
    S.footer(sec, `Showing ${data.length} of ${all.length} drivers`);
    addButton(sec, '+ Add Driver', () => driverDrawer());
    S.onButton(sec, /^Export CSV$/, () => S.csv('drivers', ['Driver', 'Mobile', 'Broker', 'DL number', 'Class', 'Check', 'Valid till', 'Last truck', 'Status'], data.map((d) => [d.name, d.mobile, d.broker_name, d.dl_no, d.licence_class, CHECK[effCheck(d)], d.valid_till, d.last_truck, STATUS[d.status]])));
  }
  function driverDrawer(r) {
    const box = r ? `<div class="sx-box"><b>${esc(CHECK[effCheck(r)])}</b>${validity(r) ? `<span class="sub">${esc(validity(r))}</span>` : ''}${r.sarathi_name ? `<span class="sub">Name on DL: ${esc(r.sarathi_name)}</span>` : ''}${r.check_note ? `<span class="sub">${esc(r.check_note)}</span>` : ''}${r.checked_at ? `<span class="sub">Checked ${esc(fmtDT(r.checked_at))} by ${esc(r.checked_by || '')}</span>` : ''}</div>` : '';
    S.drawer({
      title: r ? r.name : 'Add Driver', sub: r ? `${r.broker_name || ''} · ${STATUS[r.status]}` : 'Add a driver against the broker they drive for, then verify the licence.',
      top: box,
      fields: [
        { type: 'row', fields: [{ k: 'name', label: 'Driver name', required: true }, { k: 'mobile', label: 'Mobile', required: true, pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' }] },
        { k: 'broker_key', label: 'Broker', type: 'select', required: true, options: D.broker.filter((b) => b.status !== 'rejected').map((b) => [b.key, b.name]) },
        { type: 'row', fields: [{ k: 'dl_no', label: 'DL number', required: true, placeholder: 'HR5520180033170', pattern: /^[A-Z]{2}\d{2}[A-Z0-9]{6,14}$/i, patternMsg: 'DL number should be like HR5520180033170.' }, { k: 'dob', label: 'Date of birth', type: 'date' }] },
        { type: 'row', fields: [{ k: 'last_truck', label: 'Last truck', placeholder: 'MH 12 QR 4419' }, { k: 'status', label: 'Status', type: 'select', options: [['active', 'Active'], ['inactive', 'Inactive']], blank: false }] },
        { k: 'whatsapp', label: 'On WhatsApp', type: 'check' },
        { type: 'html', html: '<div class="sx-info">Training: a DL number ending in 8 comes back expired, 9 the wrong class for a truck, 0 with no record. Any other ending is valid.</div>' },
      ],
      values: r ? { ...r, status: r.status === 'blacklisted' ? 'inactive' : r.status, whatsapp: r.whatsapp !== false } : { status: 'active', whatsapp: true },
      saveLabel: r ? 'Save changes' : 'Add Driver',
      extra: [
        { label: 'Verify on Sarathi', onClick: async (dw) => {
          const v = S.readFields([{ k: 'name', label: 'Driver name', required: true }, { k: 'mobile', label: 'Mobile', required: true }, { k: 'broker_key', label: 'Broker', required: true }, { k: 'dl_no', label: 'DL number', required: true }, { k: 'dob', label: 'Date of birth' }, { k: 'last_truck', label: 'Last truck' }], dw);
          const res = await LS.api(`/api/sarathi?dl=${encodeURIComponent(v.dl_no.toUpperCase())}&dob=${encodeURIComponent(v.dob)}`);
          const up = { ...(r || { status: 'active', loads_30d: 0, loads_total: 0 }), ...v, dl_no: v.dl_no.toUpperCase(), broker_name: byKey('broker', v.broker_key)?.name || '', checked_at: new Date().toISOString(), checked_by: me.full_name };
          if (res.status === 'no_record') Object.assign(up, { check_status: 'no_record', check_note: res.message });
          else Object.assign(up, { check_status: res.status === 'ok' ? 'verified_sarathi' : res.dl_status === 'expired' ? 'expired' : 'failed', licence_class: res.licence_class === 'LMV' ? 'Non-transport · LMV' : 'Transport · HMV', valid_till: res.valid_till, sarathi_name: res.name, check_note: res.class_fits_truck === false ? 'Licence class does not fit a heavy truck' : '' });
          await saveMaster('driver', r?.key || uid('drv'), up);
          return `Sarathi: ${CHECK[up.check_status]}.`;
        } },
        ...(r ? [{ label: 'Verify by hand', onClick: () => { S.askReason(`Verify ${r.name} by hand`, 'Only when Sarathi is down or has no record. A note is required.', 'What did you check?', async (why) => { await saveMaster('driver', r.key, { ...r, check_status: 'verified_manual', check_note: why, checked_at: new Date().toISOString(), checked_by: me.full_name }); return 'Marked verified by hand.'; }); return S.KEEP; } }] : []),
      ],
      onSave: async (v) => {
        await saveMaster('driver', r?.key || uid('drv'), { ...(r || { check_status: 'not_checked', loads_30d: 0, loads_total: 0, licence_class: '' }), ...v, dl_no: v.dl_no.toUpperCase(), broker_name: byKey('broker', v.broker_key)?.name || '', status: r?.status === 'blacklisted' ? 'blacklisted' : v.status });
        return r ? 'Driver saved.' : `${v.name} added. Verify the licence on Sarathi next.`;
      },
    });
  }

  // ═════════════ BLACKLIST ═════════════
  const PARTY = { broker: 'Broker', fleet_owner: 'Fleet owner', shipper: 'Shipper', driver: 'Driver' };
  function blacklist() {
    const sec = S.section('blacklist'); const s = state('blacklist', 'on'); const all = D.blacklist;
    S.chips(sec, [{ id: 'on', label: 'Blacklisted', count: all.filter((r) => r.status === 'blacklisted').length }, { id: 'lifted', label: 'Lifted', count: all.filter((r) => r.status === 'lifted').length }, { id: 'all', label: 'All', count: all.length }], s.chip, (x) => { s.chip = x; blacklist(); });
    S.search(sec, (q) => { s.q = q; blacklist(); });
    const data = all.filter((r) => (s.chip === 'all' || (s.chip === 'on' ? r.status === 'blacklisted' : r.status === 'lifted')) && matches(s.q, r.name, r.detail, r.reason));
    S.rows(sec, data, (r) => ({
      tpl: 0,
      cells: [[PARTY[r.party_type] || r.party_type], [r.name, r.detail || ''], [r.reason + (r.lift_reason ? ` (Lifted: ${r.lift_reason})` : '')], [r.by_name || '—'], [fmtDate(r.date)],
        { badge: STATUS[r.status], tone: TONE[r.status] },
        (td) => { const b = td.querySelector('button'); if (!b) return; if (r.status === 'blacklisted' && isSA) S.setTexts(b, ['Lift']); else b.style.display = 'none'; }],
    }), (r, i, b) => {
      if (!b || r.status !== 'blacklisted') return;
      S.askReason(`Lift blacklist · ${r.name}`, 'They can be used again. Their earlier status comes back.', 'Why is it being lifted?', async (why) => {
        const p = r.party_key && D[r.party_type] && byKey(r.party_type, r.party_key);
        if (p) await saveMaster(r.party_type, p.key, { ...p, status: r.prev_status && r.prev_status !== 'blacklisted' ? r.prev_status : r.party_type === 'driver' ? 'active' : 'approved' });
        await saveMaster('blacklist', r.key, { ...r, status: 'lifted', lift_reason: why, lifted_by: me.full_name, lifted_at: new Date().toISOString() });
        return `${r.name} lifted.`;
      });
    }, 'Nobody is blacklisted.');
    S.footer(sec, `${data.length} entries`);
    S.onButton(sec, /^Blacklist someone$/, () => blacklistDrawer());
  }
  function blacklistDrawer() {
    const opts = (t) => (D[t] || []).filter((x) => x.status !== 'blacklisted').map((x) => [x.key, `${x.name}${x.city || x.base ? ' · ' + (x.city || x.base) : ''}${x.broker_name ? ' · ' + x.broker_name : ''}`]);
    S.drawer({
      title: 'Blacklist someone', sub: 'They cannot be sourced, placed, named on a load or post loads while blacklisted.', saveLabel: 'Blacklist', danger: true,
      fields: [
        { k: 'party_type', label: 'Who', type: 'select', required: true, options: Object.entries(PARTY) },
        { type: 'html', html: '<div id="partyslot"></div>' },
        { k: 'code', label: 'Reason', type: 'select', required: true, options: D.settings.reason_codes?.blacklist || ['Other'] },
        { k: 'reason', label: 'What happened', type: 'textarea', required: true },
      ],
      afterOpen: (dw) => {
        const t = $('#f_party_type', dw);
        t.onchange = () => { $('#partyslot', dw).innerHTML = !t.value ? '' : t.value === 'fleet_owner'
          ? S.fieldHTML({ k: 'party_name', label: 'Fleet owner name and town', required: true }) + S.fieldHTML({ k: 'party_detail', label: 'Detail', placeholder: 'Owner behind BR-014' })
          : S.fieldHTML({ k: 'party_key', label: PARTY[t.value], type: 'select', required: true, options: opts(t.value) }); };
      },
      onSave: async (v, dw) => {
        let name, detail = '', party_key = null, prev_status = null;
        if (v.party_type === 'fleet_owner') { name = $('#f_party_name', dw)?.value.trim(); detail = $('#f_party_detail', dw)?.value.trim() || ''; if (!name) throw new Error('Enter the fleet owner.'); }
        else {
          party_key = $('#f_party_key', dw)?.value; const p = byKey(v.party_type, party_key);
          if (!p) throw new Error(`Pick the ${PARTY[v.party_type].toLowerCase()}.`);
          name = p.name; prev_status = p.status;
          detail = v.party_type === 'shipper' ? `${p.city} · ${p.gstin}` : v.party_type === 'broker' ? `${p.base} · ${p.contact_name}` : `${p.dl_no} · ${p.broker_name}`;
          await saveMaster(v.party_type, p.key, { ...p, status: 'blacklisted' });
        }
        await saveMaster('blacklist', uid('bl'), { party_type: v.party_type, party_key, name, detail, prev_status, reason: `${v.code} — ${v.reason}`, by_name: me.full_name, date: today(), status: 'blacklisted' });
        return `${name} blacklisted.`;
      },
    });
  }

  // ═════════════ SETTINGS ═════════════
  let draft = null;
  function settings() {
    const sec = S.section('settings'); const s = D.settings;
    draft = draft && draft.version === s.version ? draft : { ...s };
    for (const n of S.textNodes(sec)) {
      const v = n.nodeValue.trim();
      if (/^Changes apply to loads posted after you save/.test(v)) n.nodeValue = `Changes apply to loads posted after you save · version ${s.version || 1}${s.saved_by ? ` · saved by ${s.saved_by}, ${fmtDT(s.saved_at)}` : ''}`;
      if (/^\d+(\.\d+)?%$/.test(v)) { n.nodeValue = `${draft.central_margin_pct}%`; sec._pct = n; }
      if (/^Expected ₹/.test(v)) sec._exp = n;
      if (/^Carrier bids ₹/.test(v)) sec._bid = n;
    }
    const m = draft.central_margin_pct / 100;
    if (sec._exp) sec._exp.nodeValue = `Expected ₹50,000 → goes to market at ${inr(50000 * (1 - m))}`;
    if (sec._bid) sec._bid.nodeValue = `Carrier bids ₹44,000 → shipper sees ${inr(44000 / (1 - m))}`;
    const pctEl = sec._pct?.parentElement;
    if (pctEl && !pctEl._sx) {
      pctEl._sx = true;
      const [minus, plus] = [pctEl.previousElementSibling, pctEl.nextElementSibling];
      const step = (d) => { draft.central_margin_pct = Math.round((draft.central_margin_pct + d) * 10) / 10; settings(); };
      if (minus) minus.onclick = () => step(-0.5);
      if (plus) plus.onclick = () => step(0.5);
    }
    const floor = $$('main input', sec).find((i) => !/search/i.test(i.placeholder || ''));
    if (floor) { floor.value = draft.floor_margin_pct; floor.oninput = () => (draft.floor_margin_pct = Number(floor.value)); }
    S.onButton(sec, /^Timers and Money$/, () => S.drawer({
      title: 'Timers and Money', sub: 'Saved with Save Settings.', saveLabel: 'Done', values: draft,
      fields: [
        { type: 'row', fields: [{ k: 'bidding_window_min', label: 'Bidding window (minutes)', type: 'number', min: 10 }, { k: 'memo_expiry_min', label: 'Load memo expires after (minutes)', type: 'number', min: 10 }] },
        { type: 'row', fields: [{ k: 'memo_reminder_before_min', label: 'Memo reminder before expiry (minutes)', type: 'number', min: 1 }, { k: 'advance_cap_pct', label: 'Broker advance cap (% of freight)', type: 'number', min: 0 }] },
        { k: 'pod_original_due_days', label: 'Original POD due (days after delivery)', type: 'number', min: 1 },
        { k: 'truck_types', label: 'Truck types · one per line', type: 'textarea' },
      ],
      afterOpen: (dw) => { $('#f_truck_types', dw).value = (draft.truck_types || []).join('\n'); },
      onSave: (v) => { Object.assign(draft, v, { truck_types: v.truck_types.split('\n').map((x) => x.trim()).filter(Boolean) }); S.toast('Updated. Click Save Settings to apply.'); },
    }));
    const RC = { not_lowest_bid: 'Picking a broker who is not the lowest', load_lost: 'Marking a load lost', move_load: 'Moving a load to another member', truck_cancelled: 'Truck cancelled', blacklist: 'Blacklisting' };
    S.onButton(sec, /^Reason Codes/, () => S.drawer({
      title: 'Reason Codes', sub: 'One per line. Saved with Save Settings.', saveLabel: 'Done',
      fields: Object.entries(RC).map(([k, l]) => ({ k, label: l, type: 'textarea' })),
      afterOpen: (dw) => Object.keys(RC).forEach((k) => ($('#f_' + k, dw).value = (draft.reason_codes?.[k] || []).join('\n'))),
      onSave: (v) => { draft.reason_codes = Object.fromEntries(Object.keys(RC).map((k) => [k, v[k].split('\n').map((x) => x.trim()).filter(Boolean)])); S.toast('Updated. Click Save Settings to apply.'); },
    }));
    S.onButton(sec, /^Save Settings$/, async (b) => {
      if (!(draft.central_margin_pct > 0 && draft.central_margin_pct < 50)) return S.toast('Central margin should be between 0 and 50%.', true);
      if (!(draft.floor_margin_pct < draft.central_margin_pct)) return S.toast('The floor must be lower than the central margin.', true);
      b.disabled = true;
      try {
        await saveMaster('settings', 'current', { ...draft, version: (s.version || 1) + 1, saved_by: me.full_name, saved_at: new Date().toISOString() });
        S.toast(`Settings saved · version ${(s.version || 1) + 1}`); draft = null; await loadAll(); render();
      } catch (e) { S.toast(e.message, true); } finally { b.disabled = false; }
    });
  }

  // ═════════════ POST AS SHIPPER (Umar's three exported screens, wired) ═════════════
  const PS0 = () => ({ title: '', customer: '', from: null, to: null, report_at: '', drop: 'by', deliver_at: '', commodity: '', pack: '', tons: null, trucks: 1,
    body: '', tonnes: '', length: '', also: [], price: 'target', target: null, basis: 'trip', advYes: true, adv: 80, balBy: 'Shipper', chips: [], note: '' });
  const post = { step: 1, shipper: null, q: '', v: PS0(), posted: null };
  const BODY = { Open: { t: [9, 16, 21, 25, 30], l: [17, 19, 20, 22, 24, 32] }, Closed: { t: [9, 16, 21, 25], l: [17, 19, 20, 22, 24, 32, 34] },
    'Single axle': { t: [7, 9], l: [32] }, 'Multi axle': { t: [16, 18, 21], l: [32] }, 'Triple axle': { t: [25, 30], l: [32] } };
  const COMMODITIES = ['Steel coils', 'Cement bags', 'Corrugated boxes', 'Paint drums', 'FMCG cartons', 'Cotton yarn', 'Kraft paper reels', 'Hardware fittings', 'Plastic granules', 'Machinery parts', 'Rice bags', 'Fertiliser bags'];
  const PACKS = ['Bags', 'Boxes', 'Bundles', 'Cartons', 'Coils', 'Crates', 'Drums', 'Loose', 'Pallets', 'Reels', 'Rolls'];
  const locsOf = (sk) => (D.location || []).filter((l) => l.shipper_key === sk);
  const byText = (root, sel, t) => $$(sel, root).find((e) => e.textContent.trim() === t);
  const afterLabel = (root, label, value, nth = 0) => { const n = S.textNodes(root).filter((x) => x.nodeValue.trim() === label)[nth]; if (!n) return; const all = S.textNodes(root); const nx = all[all.indexOf(n) + 1]; if (nx) nx.nodeValue = value; };
  // Pressed/unpressed look for a group of buttons, copied from the export's own pressed and unpressed buttons.
  function seg(btns, isOn) {
    const on = btns.find((b) => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true');
    const off = btns.find((b) => b !== on);
    btns.forEach((b) => { b._on ||= on ? on.className : null; b._off ||= off ? off.className : b.className; });
    btns.forEach((b, i) => { const v = isOn(b, i); b.setAttribute('aria-pressed', String(v)); if (b._on) b.className = v ? b._on : b._off; else b.style.boxShadow = v ? '0 0 0 2px hsl(var(--primary))' : ''; });
  }

  function postAsShipper() {
    if (post.step === 2) return psLoad();
    if (post.step === 3) return psPosted();
    S.show('post-as-shipper');
    const sec = S.section('post-as-shipper');
    const list = $$('main button[type="button"]', sec).filter((b) => b.querySelector('span') && !/^Continue$/.test(b.textContent.trim()));
    // Each shipper row is <li><button>…</button></li> inside the export's list.
    const box = sec._shipBox || (sec._shipBox = list[0]?.closest('ul, ol') || list[0]?.parentElement);
    if (box && !box._tpl) { const li = (b) => b.closest('li') || b; box._tpl = { ok: li(list[0]).cloneNode(true), no: li(list[list.length - 1]).cloneNode(true) }; }
    const inp = $('input[aria-label="Search shipper"]', sec);
    if (inp && !inp._sx) { inp._sx = 1; inp.oninput = () => { post.q = inp.value.toLowerCase(); postAsShipper(); }; }
    const rows = D.shipper.filter((s) => matches(post.q, s.name, s.city, s.gstin)).sort((a, b) => (a.status === 'approved' ? 0 : 1) - (b.status === 'approved' ? 0 : 1));
    if (box) {
      box.innerHTML = '';
      for (const s of rows) {
        const ok = s.status === 'approved';
        const item = (ok ? box._tpl.ok : box._tpl.no).cloneNode(true);
        const b = item.matches('button') ? item : item.querySelector('button');
        S.setTexts(b, ok ? [s.name, `${s.city} · ${s.gstin}`, 'Approved'] : [s.name, `${s.city} · ${s.gstin}`, s.status === 'blacklisted' ? 'Blacklisted, so loads cannot be posted for them.' : 'Not approved yet, so loads cannot be posted for them.', STATUS[s.status] || s.status]);
        if (!ok) b.setAttribute('disabled', ''); else b.removeAttribute('disabled');
        if (post.shipper?.key === s.key) b.style.boxShadow = '0 0 0 2px hsl(var(--primary))';
        b.onclick = () => { if (ok) { post.shipper = s; postAsShipper(); } };
        box.appendChild(item);
      }
      if (!rows.length) box.innerHTML = '<p style="padding:16px;color:hsl(var(--muted-foreground))">No shipper matches.</p>';
    }
    const cont = byText(sec, 'main button', 'Continue');
    for (const n of S.textNodes(sec)) if (/^Pick an approved shipper|^Posting as /.test(n.nodeValue.trim())) n.nodeValue = post.shipper ? `Posting as ${post.shipper.name}.` : 'Pick an approved shipper to post for.';
    if (cont) { cont.disabled = !post.shipper; cont.onclick = () => { if (post.shipper) { post.step = 2; post.v = PS0(); postAsShipper(); } }; }
  }

  function psLoad() {
    S.show('ps-load');
    const sec = S.section('ps-load'); const v = post.v; const sp = post.shipper; const set = D.settings;
    const main = $('main', sec);
    // header
    for (const n of S.textNodes(sec)) if (n.nodeValue.trim() === sec._spName || (!sec._spName && n.previousSibling == null && /^Posting for$/.test(S.textNodes(sec)[S.textNodes(sec).indexOf(n) - 1]?.nodeValue.trim() || ''))) { n.nodeValue = sp.name; sec._spNode = n; }
    if (!sec._spNode) { const all = S.textNodes(sec); const i = all.findIndex((x) => x.nodeValue.trim() === 'Posting for'); if (i >= 0) { sec._spNode = all[i + 1]; } }
    if (sec._spNode) { sec._spNode.nodeValue = sp.name; sec._spName = sp.name; }
    const back = byText(sec, 'button', 'Back'); if (back) back.onclick = () => { post.step = 1; postAsShipper(); };
    if (!sec._wired) wireLoad(sec);
    // reflect state into the export's controls
    const q = (s) => $(s, sec);
    q('input[placeholder="e.g. Steel coils to Pune plant"]').value = v.title;
    q('input[aria-label="Who is this load for?"]').value = v.customer;
    q('input[aria-label="Pickup"]').value = v.from ? v.from.name : '';
    q('input[aria-label="Drop"]').value = v.to ? v.to.name : '';
    q('input[aria-label="Commodity"]').value = v.commodity;
    const nums = $$('input[type="number"]', sec);
    nums[0].value = v.tons ?? ''; nums[1].value = v.trucks;
    const tp = q('input[aria-label="Target price"]'); tp.value = v.target ?? '';
    q('textarea[aria-label="Your note"]').value = v.note;
    for (const n of S.textNodes(sec)) if (/^\d+ of 300$/.test(n.nodeValue.trim())) n.nodeValue = `${v.note.length} of 300`;
    const fmtW = (x) => (x ? new Date(x).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
    S.setTexts(sec._pick, [fmtW(v.report_at) || 'Pick date and time']);
    S.setTexts(sec._deliv, [fmtW(v.deliver_at) || (v.drop === 'appt' ? 'Pick a time' : 'No deadline')]);
    for (const n of S.textNodes(sec)) { const t = n.nodeValue.trim(); if (t === 'Deliver by' && n.parentElement.tagName !== 'BUTTON') n.nodeValue = v.drop === 'appt' ? 'Appointment' : 'Deliver by'; if (t === 'Appointment' && n.parentElement.tagName !== 'BUTTON' && !n.parentElement.closest('button')) n.nodeValue = v.drop === 'appt' ? 'Appointment' : 'Deliver by'; if (/^Optional\. Must be after pickup\.$|^Must be after pickup\.$/.test(t)) n.nodeValue = v.drop === 'appt' ? 'Must be after pickup.' : 'Optional. Must be after pickup.'; if (t === 'a trip' || t === 'a tonne') n.nodeValue = v.basis === 'trip' ? 'a trip' : 'a tonne'; }
    // chips under customer, pickup, drop
    const prior = D.loads.filter((l) => l.data?.base?.shipper_key === sp.key);
    chipRow(sec._recentBox, [...new Set(prior.map((l) => l.data.base.customer).filter(Boolean))].slice(0, 4), (x) => v.customer === x, (x) => { v.customer = v.customer === x ? '' : x; psLoad(); });
    chipRow(sec._fromBox, locsOf(sp.key).slice(0, 4), (x) => v.from?.key === x.key, (x) => { v.from = x; psLoad(); }, (x) => x.name);
    chipRow(sec._toBox, locsOf(sp.key).slice(0, 4), (x) => v.to?.key === x.key, (x) => { v.to = x; psLoad(); }, (x) => x.name);
    // segmented groups
    seg($$('button', q('[aria-label="Drop timing"]')), (b) => (b.textContent.trim() === 'Appointment') === (v.drop === 'appt'));
    seg($$('button', q('[aria-label="Price"]')), (b) => (b.textContent.trim() === 'Ask for quotes') === (v.price === 'quote'));
    seg($$('button', q('[aria-label="Price basis"]')), (b) => (b.textContent.trim() === 'Per tonne') === (v.basis === 'tonne'));
    seg($$('button', q('[aria-label="Advance before loading"]')), (b) => (b.textContent.trim() === 'Yes') === v.advYes);
    seg($$('button', q('[aria-label="Balance paid by"]')), (b) => b.textContent.trim() === v.balBy);
    seg(sec._advBtns, (b) => { const t = b.textContent.trim(); return t.startsWith('Other') ? ![70, 80, 90, 100].includes(v.adv) : t.startsWith(v.adv + '%'); });
    sec._advBtns[0].parentElement.style.display = v.advYes ? '' : 'none';
    for (const b of sec._advBtns) if (b.textContent.trim().startsWith('Other') && ![70, 80, 90, 100].includes(v.adv)) S.setTexts(b, ['Other', `${v.adv}%`]);
    seg(sec._noteBtns, (b) => v.chips.includes(b.textContent.trim()));
    const targetRow = tp.closest('div').parentElement.parentElement; targetRow.style.display = v.price === 'quote' ? 'none' : '';
    // packaging
    S.setTexts(sec._packBtn, [v.pack || 'Pick packaging']);
    // truck type steps
    const [sBody, sTon, sLen] = sec._steps;
    S.setTexts(sBody, ['1', 'Body', v.body || 'Not set']); S.setTexts(sTon, ['2', 'Tonnes', v.tonnes ? v.tonnes + ' T' : 'Not set']); S.setTexts(sLen, ['3', 'Length', v.length ? v.length + ' ft' : 'Not set']);
    sTon.disabled = !v.body; sLen.disabled = !v.tonnes;
    const stage = sec._tstage || 'body';
    const opts = stage === 'body' ? Object.keys(BODY).map((k) => [k, sec._bodySub[k] || '']) : stage === 'tonnes' ? BODY[v.body].t.map((t) => [t + ' T', 'Gross load']) : BODY[v.body].l.map((l) => [l + ' ft', 'Deck length']);
    S.setTexts(sec._whichH, [stage === 'body' ? 'Which body?' : stage === 'tonnes' ? 'How many tonnes?' : 'Which length?']);
    sec._optBox.innerHTML = '';
    for (const [t, sub] of opts) {
      const b = sec._optTpl.cloneNode(true); S.setTexts(b, [t, sub]);
      const val = stage === 'body' ? t : parseInt(t, 10);
      seg([b], () => (stage === 'body' ? v.body : stage === 'tonnes' ? v.tonnes : v.length) == val);
      if ((stage === 'body' ? v.body : stage === 'tonnes' ? v.tonnes : v.length) == val) b.style.boxShadow = '0 0 0 2px hsl(var(--primary))';
      b.onclick = () => { if (stage === 'body') { v.body = t; v.tonnes = ''; v.length = BODY[t].l.length === 1 ? BODY[t].l[0] : ''; sec._tstage = 'tonnes'; } else if (stage === 'tonnes') { v.tonnes = val; sec._tstage = v.length ? 'done' : 'length'; } else { v.length = val; sec._tstage = 'done'; } if (sec._tstage === 'done') sec._tstage = 'body'; psLoad(); };
      sec._optBox.appendChild(b);
    }
    const alsoTxt = S.textNodes(sec).find((n) => n.nodeValue.trim() === 'Also accept' || n.nodeValue.trim().startsWith('Also accept:'));
    if (alsoTxt) alsoTxt.nodeValue = v.also.length ? `Also accept: ${v.also.join(', ')}` : 'Also accept';
    // preview
    const ttype = v.body && v.tonnes && v.length ? `${v.body} · ${v.tonnes} T · ${v.length} ft` : '';
    const prev = sec._prev;
    const tv = S.textNodes(prev);
    const setNth = (label, value, nth) => { const n = tv.filter((x) => x.nodeValue.trim() === label || x._lab === label)[nth]; if (!n) return; n._lab = label; const nx = tv[tv.indexOf(n) + 1]; if (nx) nx.nodeValue = value; };
    setNth('Pickup', v.from ? v.from.city : 'Add pickup', 0); setNth('Drop', v.to ? v.to.city : 'Add drop', 0);
    setNth('Pickup', fmtW(v.report_at) || 'Not set', 1); setNth('Deliver by', fmtW(v.deliver_at) || 'Not set', 0);
    setNth('Truck', ttype || 'Not set', 0); setNth('Body and trucks', `${v.body || 'Body not set'}, ${v.trucks} truck${v.trucks > 1 ? 's' : ''}`, 0);
    setNth('Cargo', [v.commodity, v.pack].filter(Boolean).join(' · ') || 'Not set', 0); setNth('Weight', v.tons ? `${v.tons} T` : 'Not set', 0);
    const freight = v.price === 'quote' ? 'Quotes asked' : v.target ? (v.basis === 'tonne' ? `${inr(v.target)} / T` : inr(v.target)) : 'Not set';
    setNth('Target freight', freight, 0);
    const advN = tv.find((x) => /advance before loading$|^No advance$/.test(x.nodeValue.trim())); if (advN) advN.nodeValue = v.advYes ? `${v.adv}% advance before loading` : 'No advance';
    const done = [!!v.title, !!(v.from && v.to && v.report_at && (v.drop !== 'appt' || v.deliver_at)), !!(v.commodity && v.pack && v.tons > 0 && v.trucks > 0 && ttype), !!((v.price === 'quote' || v.target > 0) && (!v.advYes || v.adv >= 0))];
    const n = done.filter(Boolean).length; const left = ['load title', 'where and When', 'cargo and Truck', 'price'].filter((_, i) => !done[i]);
    const bar = $('[role="progressbar"]', prev); if (bar) { const fill = bar.firstElementChild || bar; fill.style.width = (bar.firstElementChild ? n * 25 + '%' : ''); }
    for (const x of tv) { const t = x.nodeValue.trim(); if (/^\d of 4 sections done$/.test(t)) x.nodeValue = `${n} of 4 sections done`; }
    const side = sec._side;
    for (const x of S.textNodes(side)) { const t = x.nodeValue.trim(); if (/sections? left$|^Ready to post$/.test(t)) x.nodeValue = n === 4 ? 'Ready to post' : `${4 - n} section${4 - n > 1 ? 's' : ''} left`; if (/^Complete |^The load goes/.test(t)) x.nodeValue = n === 4 ? 'The load goes to Placement as soon as you post.' : `Complete ${left.join(', ')} to post load.`; }
    sec._post.disabled = n < 4;
    $$('.ps-num-done', sec).forEach((e) => e.classList.remove('ps-num-done'));
    sec._nums.forEach((el, i) => { if (!el) return; el.style.background = done[i] ? '#16A34A' : ''; el.style.color = done[i] ? '#fff' : ''; el.style.borderColor = done[i] ? '#16A34A' : ''; });
  }

  function chipRow(box, items, isOn, onPick, label = (x) => x) {
    if (!box) return;
    if (!box._tpl) { const c = $$('button', box); box._tpl = c[0]?.cloneNode(true); box._label = box.firstElementChild && !box.firstElementChild.matches('button') ? box.firstElementChild : null; }
    $$('button', box).forEach((b) => b.remove());
    box.style.display = items.length ? '' : 'none';
    for (const it of items) { const b = box._tpl.cloneNode(true); S.setTexts(b, [label(it)]); seg([b], () => isOn(it)); if (isOn(it)) b.style.boxShadow = '0 0 0 2px hsl(var(--primary))'; b.onclick = () => onPick(it); box.appendChild(b); }
  }

  function wireLoad(sec) {
    sec._wired = true; const v = () => post.v; const q = (s) => $(s, sec);
    const bindText = (sel, k, max) => { const el = q(sel); el.oninput = () => { if (max) el.value = el.value.slice(0, max); v()[k] = el.value; clearTimeout(sec._t); sec._t = setTimeout(psLoad, 250); }; return el; };
    bindText('input[placeholder="e.g. Steel coils to Pune plant"]', 'title');
    bindText('input[aria-label="Who is this load for?"]', 'customer');
    bindText('textarea[aria-label="Your note"]', 'note', 300);
    const tp = q('input[aria-label="Target price"]'); tp.oninput = () => { v().target = tp.value === '' ? null : Number(tp.value); clearTimeout(sec._t); sec._t = setTimeout(psLoad, 250); };
    const chipBoxAfter = (label) => { const n = S.textNodes(sec).find((x) => x.nodeValue.trim() === label); return n ? n.parentElement.closest('div') : null; };
    sec._recentBox = chipBoxAfter('Recent'); sec._fromBox = chipBoxAfter('Loading point master'); sec._toBox = chipBoxAfter('Your locations');
    // pickup / drop: search the shipper's saved locations, or add a new one
    for (const [k, aria] of [['from', 'Pickup'], ['to', 'Drop']]) {
      const el = q(`input[aria-label="${aria}"]`);
      const open = () => {
        const term = el.value.toLowerCase(); const list = locsOf(post.shipper.key).filter((l) => matches(term, l.name, l.city, l.area));
        S.menu(el, [...list.map((l) => ({ label: `${l.name} · ${l.city}`, onClick: () => { post.v[k] = l; psLoad(); } })), { label: '+ Add a new location', onClick: () => locationDrawer(k, el.value) }]);
      };
      el.onfocus = open; el.oninput = () => { clearTimeout(el._t); el._t = setTimeout(open, 200); };
      const caret = el.parentElement.querySelector('button'); if (caret) caret.onclick = (e) => { e.preventDefault(); el.focus(); open(); };
    }
    // date pickers on the export's "Pick date and time" / "No deadline" buttons
    // Date and time: a small popover under the field with a date and a time box, so both are set on purpose.
    const picker = (label, key) => {
      const div = $$('[role="button"]', sec).find((d) => d.textContent.trim() === label);
      const open = () => {
        document.querySelectorAll('.sx-dtp').forEach((x) => x.remove());
        const cur = post.v[key] || '';
        const pop = document.createElement('div'); pop.className = 'sx-menu sx-dtp'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', label);
        const r = div.getBoundingClientRect(); pop.style.left = r.left + 'px'; pop.style.top = (r.bottom + 6) + 'px'; pop.style.padding = '12px'; pop.style.width = Math.max(280, r.width) + 'px';
        pop.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <label style="font-size:12px;color:#64748b">Date<input type="date" style="display:block;width:100%;margin-top:4px;height:38px;border:1px solid #e2e8f0;border-radius:8px;padding:0 8px;font:inherit;color:#0f172a"></label>
            <label style="font-size:12px;color:#64748b">Time<input type="time" style="display:block;width:100%;margin-top:4px;height:38px;border:1px solid #e2e8f0;border-radius:8px;padding:0 8px;font:inherit;color:#0f172a"></label></div>
          <p class="sx-dtp-err" style="color:#b91c1c;font-size:12px;margin:6px 0 0;min-height:0"></p>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px">
            <button type="button" data-x="clear" style="height:34px;padding:0 12px;border-radius:8px;border:1px solid #e2e8f0;background:#fff;font:inherit;font-size:13px">Clear</button>
            <button type="button" data-x="ok" style="height:34px;padding:0 14px;border-radius:8px;border:0;background:hsl(var(--primary,221 83% 53%));color:#fff;font:inherit;font-size:13px;font-weight:600">Done</button></div>`;
        document.body.appendChild(pop);
        const [d, t] = pop.querySelectorAll('input'); d.value = cur.slice(0, 10); t.value = cur.slice(11, 16);
        const pad = (n) => String(n).padStart(2, '0'), now = new Date(); d.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        d.focus();
        const close = () => { pop.remove(); document.removeEventListener('mousedown', out, true); };
        const out = (e) => { if (!pop.contains(e.target) && !div.contains(e.target)) close(); };
        setTimeout(() => document.addEventListener('mousedown', out, true), 0);
        pop.querySelector('[data-x=clear]').onclick = () => { post.v[key] = ''; close(); psLoad(); };
        pop.querySelector('[data-x=ok]').onclick = () => {
          if (!d.value || !t.value) { pop.querySelector('.sx-dtp-err').textContent = 'Pick both a date and a time.'; return; }
          post.v[key] = d.value + 'T' + t.value; close(); psLoad();
        };
      };
      div.onclick = open; div.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
      return div;
    };
    sec._pick = picker('Pick date and time', 'report_at'); sec._deliv = picker('No deadline', 'deliver_at');
    // segmented groups
    const grp = (aria, fn) => $$('button', q(`[aria-label="${aria}"]`)).forEach((b) => (b.onclick = () => { fn(b.textContent.trim()); psLoad(); }));
    grp('Drop timing', (t) => (v().drop = t === 'Appointment' ? 'appt' : 'by'));
    grp('Price', (t) => (v().price = t === 'Ask for quotes' ? 'quote' : 'target'));
    grp('Price basis', (t) => (v().basis = t === 'Per tonne' ? 'tonne' : 'trip'));
    grp('Advance before loading', (t) => (v().advYes = t === 'Yes'));
    grp('Balance paid by', (t) => (v().balBy = t));
    sec._advBtns = $$('button', sec).filter((b) => /^(70%|80%|90%|100%|Other)/.test(b.textContent.trim()));
    sec._advBtns.forEach((b) => (b.onclick = () => {
      const t = b.textContent.trim();
      if (t.startsWith('Other')) return S.drawer({ title: 'Own advance %', fields: [{ k: 'adv', label: 'Advance before loading (%)', type: 'number', min: 0, required: true }], values: { adv: post.v.adv }, saveLabel: 'Use this',
        onSave: (x) => { if (x.adv > (D.settings.advance_cap_pct || 100)) throw new Error(`At most ${D.settings.advance_cap_pct}%.`); post.v.adv = x.adv; setTimeout(psLoad, 0); } });
      post.v.adv = parseInt(t, 10); psLoad();
    }));
    const NOTES = ['Tarpaulin required', 'Driver with helper', 'Carry e-way bill print', 'Gate open 8 AM to 8 PM only', 'Fragile, no stacking'];
    sec._noteBtns = $$('button', sec).filter((b) => NOTES.includes(b.textContent.trim()));
    sec._noteBtns.forEach((b) => (b.onclick = () => { const t = b.textContent.trim(); const c = post.v.chips; c.includes(t) ? c.splice(c.indexOf(t), 1) : c.push(t); psLoad(); }));
    // commodity: free text with suggestions
    const com = q('input[aria-label="Commodity"]');
    const comOpen = () => S.menu(com, COMMODITIES.filter((c) => matches(com.value.toLowerCase(), c)).slice(0, 8).map((c) => ({ label: c, onClick: () => { post.v.commodity = c; psLoad(); } })).concat(com.value ? [{ label: `Use "${com.value}"`, onClick: () => { post.v.commodity = com.value; psLoad(); } }] : []));
    com.onfocus = comOpen; com.oninput = () => { post.v.commodity = com.value; clearTimeout(com._t); com._t = setTimeout(() => { comOpen(); psLoad(); }, 250); };
    // packaging
    sec._packBtn = q('button[aria-label="Packaging"]');
    sec._packBtn.onclick = (e) => { e.preventDefault(); S.menu(sec._packBtn, PACKS.map((p) => ({ label: p, onClick: () => { post.v.pack = p; psLoad(); } }))); };
    // steppers
    const nums = $$('input[type="number"]', sec).filter((i) => i.getAttribute('aria-label') !== 'Target price');
    const keys = ['tons', 'trucks'];
    nums.forEach((el, i) => {
      el.oninput = () => { post.v[keys[i]] = el.value === '' ? null : Math.max(i ? 1 : 0, Number(el.value)); clearTimeout(sec._t); sec._t = setTimeout(psLoad, 250); };
      const wrap = el.parentElement;
      $$('button', wrap).forEach((b) => (b.onclick = () => { const cur = Number(post.v[keys[i]] || 0); const step = i ? 1 : 1; post.v[keys[i]] = Math.max(i ? 1 : 0, cur + (b.getAttribute('aria-label') === 'Increase' ? step : -step)); psLoad(); }));
    });
    // truck type picker
    sec._steps = ['Body', 'Tonnes', 'Length'].map((l) => $$('button', sec).find((b) => S.textNodes(b).some((n) => n.nodeValue.trim() === l)));
    sec._steps.forEach((b, i) => (b.onclick = () => { if (b.disabled) return; sec._tstage = ['body', 'tonnes', 'length'][i]; psLoad(); }));
    const opt = $$('button', sec).find((b) => S.textNodes(b)[0]?.nodeValue.trim() === 'Open' && S.textNodes(b).length === 2);
    sec._optTpl = opt.cloneNode(true); sec._optBox = opt.parentElement;
    sec._bodySub = Object.fromEntries($$('button', sec._optBox).map((b) => [S.textNodes(b)[0].nodeValue.trim(), S.textNodes(b)[1]?.nodeValue.trim()]));
    sec._whichH = S.textNodes(sec).find((n) => n.nodeValue.trim() === 'Which body?').parentElement;
    const addAlso = $$('button', sec).find((b) => b.textContent.trim() === '+ Add another truck type');
    if (addAlso) addAlso.onclick = () => S.drawer({ title: 'Also accept', sub: 'Another truck type the shipper is fine with.', saveLabel: 'Add',
      fields: [{ k: 'b', label: 'Body', type: 'select', options: Object.keys(BODY), required: true }, { k: 't', label: 'Tonnes', type: 'number', min: 1 }, { k: 'l', label: 'Length (ft)', type: 'number', min: 1 }],
      onSave: (x) => { post.v.also.push([x.b, x.t ? x.t + ' T' : '', x.l ? x.l + ' ft' : ''].filter(Boolean).join(' · ')); setTimeout(psLoad, 0); } });
    // preview, numbers, post
    sec._prev = $('[aria-label="Load preview"]', sec) || $$('section, div', sec).find((d) => S.textNodes(d)[0]?.nodeValue.trim() === 'Load preview');
    sec._side = sec._prev.parentElement;
    sec._post = $$('button', sec._side).find((b) => b.textContent.trim() === 'Post load');
    const heads = ['Where and When', 'Cargo and Truck', 'Price and Payment'];
    const numFor = (h) => { const n = S.textNodes(sec).find((x) => x.nodeValue.trim() === h); let el = n?.parentElement; for (let i = 0; i < 4 && el; i++) { const c = el.parentElement && $$(':scope > *', el.parentElement).find((x) => /^[1-4]$/.test(x.textContent.trim())); if (c) return c; el = el.parentElement; } return null; };
    sec._nums = [null, ...heads.map(numFor)];
    const see = $$('button', sec._prev).find((b) => b.textContent.trim() === 'See message');
    if (see) see.onclick = () => S.drawer({ title: 'Message that goes out', sub: 'Sent to Loadsmart for sourcing. The target price is never shared.', top: `<div class="sx-box" style="white-space:pre-wrap">${esc(waMsg())}</div>` });
    sec._post.onclick = () => submitLoad(sec);
  }

  function waMsg() {
    const v = post.v; const ttype = [v.body, v.tonnes && v.tonnes + ' T', v.length && v.length + ' ft'].filter(Boolean).join(' · ');
    return `New load · ${v.title || ''}\n${v.from ? v.from.city : '?'} → ${v.to ? v.to.city : '?'}\nPickup: ${v.report_at ? new Date(v.report_at).toLocaleString('en-IN') : '?'}\nTruck: ${ttype || '?'} × ${v.trucks}${v.also.length ? `\nAlso accept: ${v.also.join(', ')}` : ''}\nCargo: ${v.commodity || '?'}${v.pack ? ', ' + v.pack : ''}${v.tons ? ', ' + v.tons + ' T' : ''}\nAdvance: ${v.advYes ? v.adv + '% before loading' : 'No advance'}${[...v.chips, v.note].filter(Boolean).length ? `\nNote: ${[...v.chips, v.note].filter(Boolean).join('. ')}` : ''}`;
  }

  function locationDrawer(k, typed) {
    S.drawer({
      title: k === 'from' ? 'New loading point' : 'New delivery point', sub: `Saved for ${post.shipper.name}, so it shows next time.`, saveLabel: 'Save location',
      fields: [{ k: 'name', label: 'Name', required: true, placeholder: 'A.J.Exports' }, { k: 'door', label: 'Building, plot or gate', required: true },
        { type: 'row', cols: 3, fields: [{ k: 'area', label: 'Area', required: true }, { k: 'city', label: 'City', required: true }, { k: 'state', label: 'State', required: true }] },
        { type: 'row', cols: 3, fields: [{ k: 'pin', label: 'PIN', required: true, pattern: /^\d{6}$/, patternMsg: 'PIN should be 6 digits.' }, { k: 'contact_name', label: 'Contact at site' }, { k: 'phone', label: 'Contact mobile', pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' }] }],
      values: { name: typed || '' },
      onSave: async (x) => { const key = uid('loc'); const loc = { ...x, shipper_key: post.shipper.key }; await saveMaster('location', key, loc); post.v[k] = { key, ...loc }; return 'Location saved.'; },
    });
  }

  async function submitLoad(sec) {
    const v = post.v; const sp = post.shipper; const set = D.settings; const b = sec._post;
    try {
      b.disabled = true;
      if (new Date(v.report_at) < new Date(Date.now() + 3 * 36e5 - 6e4)) throw new Error('Market fleet: pickup must be at least 3 hours after you post.');
      if (v.deliver_at && new Date(v.deliver_at) <= new Date(v.report_at)) throw new Error('Deliver by must be after pickup.');
      const A = (l) => ({ door: l.door, area: l.area, city: l.city, state: l.state, pin: l.pin });
      const ttype = `${v.body} · ${v.tonnes} T · ${v.length} ft`;
      const total = v.price === 'quote' ? null : v.basis === 'tonne' ? Math.round(v.target * (v.tons || 0)) : v.target;
      const salesP = D.profiles.find((p) => p.full_name === sp.salesperson);
      const base = { title: v.title, ref: '', shipper: sp.name, shipper_key: sp.key,
        contact: { name: v.from.contact_name || sp.contact_name || '', phone: v.from.phone || sp.mobile || '', role: 'Dispatch' },
        ssales: { name: sp.salesperson || '', phone: salesP?.mobile || '' }, customer: v.customer || v.to.name,
        from: A(v.from), to: A(v.to), km: null, ttype, trucks: v.trucks, also: v.also, tons: v.tons, goods: v.commodity, pack: v.pack, odc: false,
        note: [...v.chips, v.note].filter(Boolean).join('. '), moves: 'market', pricing: v.price === 'quote' ? 'quote' : 'expected', sprice: total,
        price_basis: v.basis, price_rate: v.target, adv: v.advYes ? v.adv : 0, balBy: v.balBy, credit: sp.credit_days ?? 7,
        report_at: new Date(v.report_at).toISOString(), deliver: v.deliver_at ? { kind: v.drop === 'appt' ? 'appointment' : 'date', at: new Date(v.deliver_at).toISOString() } : null,
        posted_at: new Date().toISOString(), postedBy: `${isSA ? 'Super Admin' : 'Approval team'} (in shipper account) · ${me.full_name}`,
        margin_pct: set.central_margin_pct, floor_pct: set.floor_margin_pct, settings_version: set.version };
      const { data, error } = await sb.from('loads').insert({ stage: 'posted', team: 'placement', shipper_name: sp.name, lane: `${v.from.city} → ${v.to.city}`, data: { base } }).select().single();
      if (error) throw new Error(error.message);
      await sb.from('activity').insert({ load_id: data.id, actor: me.id, kind: 'posted', summary: `Posted on behalf of ${sp.name} by ${me.full_name}` });
      post.posted = data; post.step = 3; await loadAll(); postAsShipper();
    } catch (e) { S.toast(e.message, true); b.disabled = false; }
  }

  function psPosted() {
    S.show('ps-posted');
    const sec = S.section('ps-posted'); const l = post.posted; const sp = post.shipper;
    for (const n of S.textNodes(sec)) {
      const t = n.nodeValue.trim();
      if (/ is on .*'s loads/.test(t) || n._sx) { n._sx = 1; n.nodeValue = `${l.load_ref} is on ${sp.name}'s loads, tagged "Posted by Loadsmart". It is now in Placement's New loads; Loadsmart sources a carrier and sends back one best bid.`; }
    }
    const again = $$('button', sec).find((b) => /^Post another/.test(b.textContent.trim()));
    if (again) { S.setTexts(again, [`Post another for ${sp.name}`]); again.onclick = () => { post.step = 2; post.v = PS0(); postAsShipper(); }; }
    const open = $$('button', sec).find((b) => /^Open in their loads/.test(b.textContent.trim()));
    if (open) open.onclick = () => { post.step = 1; post.shipper = null; location.hash = 'all-loads'; };
  }

  // ═════════════ ALL LOADS ═════════════
  const STAGE = { posted: 'Created', collecting: 'Bids Received', withshipper: 'With Shipper', negotiating: 'Negotiating', truck: 'Truck and Driver', memo: 'Memo Sent', truck_assigned: 'Truck Assigned', lost: 'Lost' };
  function allLoads() {
    const sec = S.section('all-loads'); const s = state('loads', 'all'); const all = D.loads;
    S.search(sec, (q) => { s.q = q; allLoads(); });
    const data = all.filter((l) => matches(s.q, l.load_ref, l.shipper_name, l.lane, l.data?.base?.ref));
    S.rows(sec, data, (l) => {
      const b = l.data?.base || {}; const t = l.data?.summary || {};
      const posted = new Date(b.posted_at || l.created_at); const mins = Math.round((Date.now() - posted) / 6e4);
      const ago = mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} d ago`;
      const hasTruck = !!t.truck;
      return {
        tpl: hasTruck ? 2 : 0,
        cells: [[l.load_ref, l.lane, l.shipper_name], [fmtDate(b.report_at || l.created_at), S.fmtTime(b.report_at || l.created_at)],
          hasTruck ? ['Loadsmart Load', t.carrier || ''] : ['Loadsmart Load'],
          [t.stage_label || STAGE[l.stage] || l.stage, t.stage_note || `Posted ${ago}${l.team === 'placement' ? ` · ${l.placement_owner ? 'claimed by ' + profileName(l.placement_owner) : 'not claimed yet'}` : ''}`],
          hasTruck ? [t.truck, t.driver || ''] : ['Awaiting truck', b.ttype || ''],
          [t.payment || '—'],
          hasTruck ? ['S:', inr(t.shipper_price || b.sprice), 'Memo accepted', 'C:', inr(t.carrier_price), 'Rate fixed', 'Margin', t.margin || '—']
            : ['S:', b.sprice ? inr(b.sprice) : 'Quote', b.pricing === 'quote' ? 'Quote asked' : 'Expected price', 'C:', t.best_bid ? inr(t.best_bid) : '—', t.best_bid ? 'Best bid' : 'Awaiting bids'],
        ],
      };
    }, null, 'No loads yet. Post one from Post as Shipper.');
    S.footer(sec, `${data.length} rows`);
    for (const n of S.textNodes(sec)) if (/^\d+ of \d+ loads$/.test(n.nodeValue.trim())) n.nodeValue = `${data.length} of ${all.length} loads`;
    S.onButton(sec, /^Export CSV$/, () => S.csv('loads', ['Load', 'Shipper', 'Lane', 'Stage', 'Team', 'Posted'], data.map((l) => [l.load_ref, l.shipper_name, l.lane, STAGE[l.stage] || l.stage, l.team, fmtDT(l.created_at)])));
  }

  // ═════════════ PAYMENT APPROVALS ═════════════
  const PAY = { pending: 'Pending approval', on_hold: 'On hold', approved: 'Approved for payment', rejected: 'Rejected', paid: 'Paid' };
  const PAY_TONE = { pending: 'amber', on_hold: 'amber', approved: 'green', rejected: 'grey', paid: 'blue' };
  function paymentApprovals() {
    const sec = S.section('payment-approvals'); const s = state('pay', 'needs'); const all = D.approvals.filter((a) => ['advance', 'charge', 'balance'].includes(a.kind));
    const needs = all.filter((a) => ['pending', 'on_hold'].includes(a.status));
    S.kpis(sec, [
      ['Needs a decision', needs.length, `${needs.filter((a) => a.status === 'on_hold').length} on hold`],
      ['Value awaiting approval', inr(needs.reduce((x, a) => x + Number(a.amount || 0), 0)), 'Gross, before TDS and deductions'],
      ['Approved, not yet paid', all.filter((a) => a.status === 'approved').length, 'Payables records the UTR next'],
    ]);
    const tabs = [['needs', 'Needs a decision', (a) => ['pending', 'on_hold'].includes(a.status)], ['advance', 'Advances', (a) => a.kind === 'advance'], ['charge', 'Charges', (a) => a.kind === 'charge'], ['balance', 'Balances', (a) => a.kind === 'balance'], ['approved', 'Approved for payment', (a) => a.status === 'approved'], ['paid', 'Paid', (a) => a.status === 'paid'], ['all', 'All', () => true]];
    S.chips(sec, tabs.map(([id, l, t]) => ({ id, label: l, count: all.filter(t).length })), s.chip, (x) => { s.chip = x; paymentApprovals(); });
    S.search(sec, (q) => { s.q = q; paymentApprovals(); });
    const test = tabs.find((t) => t[0] === s.chip)[2];
    const data = all.filter((a) => test(a) && matches(s.q, a.id, a.payload?.party, D.loads.find((l) => l.id === a.load_id)?.load_ref));
    S.rows(sec, data, (a) => {
      const l = D.loads.find((x) => x.id === a.load_id);
      return { tpl: a.status === 'on_hold' ? 3 : 0, cells: [[`PAY-${a.id.slice(0, 6).toUpperCase()}`, fmtDate(a.created_at)], [l?.load_ref || '—', a.payload?.party || l?.data?.summary?.carrier || ''],
        [a.kind[0].toUpperCase() + a.kind.slice(1), a.payload?.line || `${(a.payload?.lines || []).length || 1} line`], [TEAM_NAME[a.team] || a.team], [inr(a.amount)],
        { badge: PAY[a.status] || a.status, tone: PAY_TONE[a.status] },
        (td) => { const b = td.querySelector('button'); if (b) { S.setTexts(b, [['pending', 'on_hold'].includes(a.status) ? 'Decide' : 'Open']); } }] };
    }, (a) => decide(a), 'Nothing is waiting on Super Admin.');
    S.footer(sec, `${data.length} requests`);
  }
  function decide(a) {
    const l = D.loads.find((x) => x.id === a.load_id);
    const lines = (a.payload?.lines || []).map((x) => `<div>${esc(x.label || x.head || '')} · ${inr(x.amount)}</div>`).join('');
    const open = ['pending', 'on_hold'].includes(a.status);
    S.drawer({
      title: `${a.kind[0].toUpperCase() + a.kind.slice(1)} · ${inr(a.amount)}`,
      sub: `${l?.load_ref || ''} · raised by ${profileName(a.raised_by)} (${TEAM_NAME[a.team] || a.team}) on ${fmtDT(a.created_at)}`,
      top: `<div class="sx-box"><b>${esc(PAY[a.status])}</b>${lines ? `<div style="margin-top:6px">${lines}</div>` : ''}${a.payload?.note ? `<span class="sub">${esc(a.payload.note)}</span>` : ''}${a.reason ? `<span class="sub">Reason: ${esc(a.reason)}</span>` : ''}${a.decided_by ? `<span class="sub">Decided by ${esc(profileName(a.decided_by))}, ${esc(fmtDT(a.decided_at))}</span>` : ''}</div>`,
      extra: open && isSA ? [
        { label: 'Approve', cls: '', onClick: async () => { await setPay(a, 'approved'); return 'Approved for payment.'; } },
        ...(a.status !== 'on_hold' ? [{ label: 'Put on hold', onClick: () => { S.askReason('Put on hold', 'The raising team sees why.', 'Reason', async (r) => { await setPay(a, 'on_hold', r); return 'On hold.'; }); return S.KEEP; } }] : []),
        { label: 'Reject', cls: 'danger', onClick: () => { S.askReason('Reject request', 'A rejection always carries a reason; the raising team sees it.', 'Reason', async (r) => { await setPay(a, 'rejected', r); return 'Rejected.'; }); return S.KEEP; } },
      ] : a.status === 'approved' && isSA ? [{ label: 'Mark paid', onClick: async () => { await setPay(a, 'paid'); return 'Marked paid.'; } }] : [],
    });
  }
  async function setPay(a, status, reason) {
    const { error } = await sb.from('approvals').update({ status, reason: reason || a.reason, decided_by: me.id, decided_at: new Date().toISOString() }).eq('id', a.id);
    if (error) throw new Error(error.message);
    await sb.from('activity').insert({ load_id: a.load_id, actor: me.id, kind: 'approval', summary: `${a.kind} ${PAY[status].toLowerCase()} by ${me.full_name}${reason ? ' — ' + reason : ''}`, detail: { approval: a.id, status } });
  }

  // ───────────── router ─────────────
  const SCREENS = { 'team-members': teamMembers, shippers, brokers, drivers, blacklist, settings, 'post-as-shipper': postAsShipper, 'all-loads': allLoads, 'payment-approvals': paymentApprovals };
  let current = null;
  function render() { (SCREENS[current] || (() => {}))(); }
  function route() {
    const id = location.hash.slice(1);
    current = SCREENS[id] ? id : 'all-loads';
    if (current === 'post-as-shipper' && post.step === 3) { post.step = 1; post.shipper = null; post.v = PS0(); }
    S.closeDrawer(); if (current !== 'post-as-shipper') S.show(current); render();
    document.title = `${S.section(current).querySelector('h1')?.textContent || 'Admin'} · Loadsmart Training`;
  }
  window.addEventListener('hashchange', route);
  try { await loadAll(); route(); }
  catch (e) { S.toast('Could not load data: ' + e.message, true); }
  document.documentElement.style.visibility = '';
})();
