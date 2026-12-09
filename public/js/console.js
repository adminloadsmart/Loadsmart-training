// Loadsmart training console: Super Admin, Masters (and later the Approval team's screens).
// Data lives in Supabase: profiles (team members) and masters (shipper, broker, driver, blacklist, settings).
(async function () {
  const sb = LS.sb;
  const me = await LS.guard();
  if (!me) return;
  sb.rpc('touch_me').then(() => {});

  // ───────────── helpers ─────────────
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = (n) => (n === null || n === undefined || n === '' || isNaN(n) ? '—' : '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 }));
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const fmtDT = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—');
  const initials = (n) => String(n || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const today = () => new Date().toISOString().slice(0, 10);
  const daysUntil = (d) => (d ? Math.ceil((new Date(d) - new Date(today())) / 864e5) : null);
  const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
  const isSA = me.role === 'super_admin';
  const KEEP = Symbol('keep'); // an action that opens another drawer returns KEEP

  function toast(msg, err = false) {
    const t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), err ? 5000 : 3000);
  }

  // ───────────── data ─────────────
  const D = { profiles: [], shipper: [], broker: [], driver: [], blacklist: [], settings: null };

  async function loadAll() {
    const [p, m] = await Promise.all([
      sb.from('profiles').select('*').order('full_name'),
      sb.from('masters').select('*'),
    ]);
    if (p.error) throw p.error;
    if (m.error) throw m.error;
    D.profiles = p.data;
    for (const k of ['shipper', 'broker', 'driver', 'blacklist']) D[k] = [];
    for (const r of m.data) {
      if (r.type === 'settings') D.settings = { ...r.data };
      else if (D[r.type]) D[r.type].push({ key: r.key, ...r.data, _updated: r.updated_at });
    }
    for (const k of ['shipper', 'broker', 'driver']) D[k].sort((a, b) => String(a.name).localeCompare(b.name));
    D.blacklist.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  async function saveMaster(type, key, data) {
    const clean = { ...data };
    for (const k of Object.keys(clean)) if (k.startsWith('_') || k === 'key') delete clean[k];
    const { error } = await sb.from('masters').upsert({ type, key, data: clean }, { onConflict: 'type,key' });
    if (error) throw new Error(error.message.includes('row-level security') ? 'Your team cannot change this.' : error.message);
  }

  const profileName = (id) => D.profiles.find((p) => p.id === id)?.full_name || '—';
  const byKey = (type, key) => D[type].find((x) => x.key === key);

  // Live updates: another user changes a master or a team member → refresh this screen.
  let refreshTimer;
  sb.channel('console')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'masters' }, () => scheduleRefresh())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => scheduleRefresh())
    .subscribe();
  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(async () => { if (document.querySelector('.dw')) return; await loadAll(); route(); }, 400);
  }

  // ───────────── drawer ─────────────
  // fields: [{k,label,type,options,required,hint,full,placeholder}] ; returns values on save
  function fieldHTML(f, v) {
    const id = 'f_' + f.k;
    const req = f.required ? ' <span class="req">*</span>' : '';
    const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
    let input;
    if (f.type === 'select') {
      input = `<select class="select" id="${id}">${f.blank !== false ? '<option value="">Select…</option>' : ''}${f.options.map((o) => {
        const [val, lab] = Array.isArray(o) ? o : [o, o];
        return `<option value="${esc(val)}" ${String(v ?? '') === String(val) ? 'selected' : ''}>${esc(lab)}</option>`;
      }).join('')}</select>`;
    } else if (f.type === 'textarea') {
      input = `<textarea class="textarea" id="${id}" placeholder="${esc(f.placeholder || '')}">${esc(v ?? '')}</textarea>`;
    } else if (f.type === 'checks') {
      const set = new Set(v || []);
      input = `<div class="checks" id="${id}">${f.options.map((o) => `<label><input type="checkbox" value="${esc(o)}" ${set.has(o) ? 'checked' : ''}> ${esc(o)}</label>`).join('')}</div>`;
    } else if (f.type === 'check') {
      return `<div class="field"><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}> ${esc(f.label)}</label>${hint}</div>`;
    } else if (f.type === 'html') {
      return f.html;
    } else {
      input = `<input class="input" id="${id}" type="${f.type || 'text'}" value="${esc(v ?? '')}" placeholder="${esc(f.placeholder || '')}" ${f.step ? `step="${f.step}"` : ''} autocomplete="off">`;
    }
    return `<div class="field" ${f.full === false ? '' : ''}><label for="${id}">${esc(f.label)}${req}</label>${input}${hint}</div>`;
  }
  function readFields(fields, root) {
    const out = {};
    for (const f of fields) {
      if (f.type === 'html') continue;
      const el = $('#f_' + f.k, root);
      if (!el) continue;
      if (f.type === 'checks') out[f.k] = [...el.querySelectorAll('input:checked')].map((i) => i.value);
      else if (f.type === 'check') out[f.k] = el.checked;
      else if (f.type === 'number') out[f.k] = el.value === '' ? null : Number(el.value);
      else out[f.k] = el.value.trim();
      if (f.required && (out[f.k] === '' || out[f.k] === null || (Array.isArray(out[f.k]) && !out[f.k].length))) throw new Error(`${f.label} is required.`);
      if (f.pattern && out[f.k] && !f.pattern.test(out[f.k])) throw new Error(f.patternMsg || `${f.label} looks wrong.`);
    }
    return out;
  }

  // opts: {title, sub, fields, values, saveLabel, onSave(values) → message, extra: [{label, cls, onClick}] , readonly}
  function drawer(opts) {
    closeDrawer();
    const scrim = document.createElement('div'); scrim.className = 'dw-scrim';
    const dw = document.createElement('div'); dw.className = 'dw'; dw.setAttribute('role', 'dialog');
    const fieldsHTML = (opts.fields || []).map((f) => (f.type === 'section' ? `<div class="sect">${esc(f.label)}</div>` : fieldHTML(f, opts.values?.[f.k]))).join('');
    dw.innerHTML = `
      <div class="dw-h"><h3>${esc(opts.title)}</h3>${opts.sub ? `<p>${esc(opts.sub)}</p>` : ''}</div>
      <div class="dw-b"><div class="msg err" id="dw-err" hidden></div>${opts.top || ''}${fieldsHTML}${opts.bottom || ''}</div>
      <div class="dw-f"><div class="l">${(opts.extra || []).map((x, i) => `<button class="btn ${x.cls || 'ghost'} sm" data-x="${i}">${esc(x.label)}</button>`).join(' ')}</div>
        <div class="r"><button class="btn ghost" data-close>${opts.onSave ? 'Cancel' : 'Close'}</button>${opts.onSave ? `<button class="btn" data-save>${esc(opts.saveLabel || 'Save')}</button>` : ''}</div></div>`;
    document.body.append(scrim, dw);
    const err = (m) => { const e = $('#dw-err', dw); e.textContent = m; e.hidden = !m; if (m) e.scrollIntoView({ block: 'nearest' }); };
    scrim.onclick = closeDrawer;
    dw.querySelector('[data-close]').onclick = closeDrawer;
    const run = async (btn, fn) => {
      err(''); btn.disabled = true;
      try { const msg = await fn(); if (msg === KEEP) return; closeDrawer(); if (msg) toast(msg); await loadAll(); route(); }
      catch (e) { err(e.message); btn.disabled = false; }
    };
    if (opts.onSave) dw.querySelector('[data-save]').onclick = (e) => run(e.currentTarget, () => opts.onSave(readFields((opts.fields || []).filter((f) => f.type !== 'section'), dw), dw));
    dw.querySelectorAll('[data-x]').forEach((b) => (b.onclick = (e) => run(e.currentTarget, () => opts.extra[b.dataset.x].onClick(dw))));
    if (opts.afterOpen) opts.afterOpen(dw, err);
    const first = dw.querySelector('.dw-b input:not([type=checkbox]), .dw-b select, .dw-b textarea');
    if (first) first.focus();
    return dw;
  }
  function closeDrawer() { document.querySelectorAll('.dw, .dw-scrim').forEach((e) => e.remove()); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

  // Small "type a reason" prompt as a drawer.
  function askReason(title, sub, label, onOk, options) {
    drawer({
      title, sub, saveLabel: 'Confirm',
      fields: options ? [{ k: 'code', label: 'Reason', type: 'select', options, required: true }, { k: 'reason', label, type: 'textarea' }]
        : [{ k: 'reason', label, type: 'textarea', required: true }],
      onSave: (v) => onOk([v.code, v.reason].filter(Boolean).join(' — ')),
    });
  }

  function csv(name, headers, rows) {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const blob = new Blob([[headers.map(q).join(','), ...rows.map((r) => r.map(q).join(','))].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${name}-${today()}.csv`; a.click();
  }

  // ───────────── generic list screen ─────────────
  // cfg: {kpis:[{l,v,s,cls}], chips:[{id,label,test}], chip, search(row)→text, columns:[{h,cls,cell(row)}], rows, onRow(row), empty, foot}
  const listState = {};
  function listScreen(id, cfg) {
    const st = (listState[id] ||= { chip: cfg.chips?.[0]?.id, q: '' });
    const body = $('#body');
    const filtered = () => cfg.rows.filter((r) => (!cfg.chips || cfg.chips.find((c) => c.id === st.chip)?.test(r) !== false) && (!st.q || cfg.search(r).toLowerCase().includes(st.q.toLowerCase())));
    body.innerHTML = `
      ${cfg.kpis ? `<div class="kpis">${cfg.kpis.map((k) => `<div class="kpi ${k.cls || ''}"><div class="l">${esc(k.l)}</div><div class="v">${esc(k.v)}</div><div class="s">${esc(k.s || '')}</div></div>`).join('')}</div>` : ''}
      <div class="bar"><div class="chips" id="chips"></div><input class="search" id="q" placeholder="Search" value="${esc(st.q)}"></div>
      <div class="tbl-wrap"><table class="t"><thead><tr>${cfg.columns.map((c) => `<th class="${c.cls || ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody id="rows"></tbody></table>
      <div class="tfoot"><span id="count"></span><span>${esc(cfg.foot || '')}</span></div></div>`;
    const draw = () => {
      $('#chips').innerHTML = (cfg.chips || []).map((c) => `<button class="chip ${c.id === st.chip ? 'on' : ''}" data-c="${c.id}">${esc(c.label)} <b>${cfg.rows.filter(c.test).length}</b></button>`).join('');
      const rows = filtered();
      $('#rows').innerHTML = rows.length
        ? rows.map((r, i) => `<tr class="${cfg.onRow ? 'click' : ''}" data-i="${i}">${cfg.columns.map((c) => `<td class="${c.cls || ''}">${c.cell(r)}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${cfg.columns.length}" class="empty">${esc(cfg.empty || 'Nothing here yet.')}</td></tr>`;
      $('#count').textContent = `${rows.length} of ${cfg.rows.length}`;
      $('#chips').querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { st.chip = b.dataset.c; draw(); }));
      $('#rows').querySelectorAll('tr[data-i]').forEach((tr) => (tr.onclick = (e) => {
        if (e.target.closest('button, a, input, select')) return;
        cfg.onRow && cfg.onRow(rows[tr.dataset.i]);
      }));
      $('#rows').querySelectorAll('[data-act]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); cfg.onAct(b.dataset.act, rows[b.closest('tr').dataset.i]); }));
    };
    $('#q').oninput = (e) => { st.q = e.target.value; draw(); };
    draw();
    cfg.filtered = filtered;
  }

  function head(title, sub, actions = []) {
    $('#title').textContent = title;
    $('#subtitle').textContent = sub;
    document.title = `${title} · Loadsmart Training`;
    const acts = $('#acts');
    acts.innerHTML = actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-a="${i}">${esc(a.label)}</button>`).join('');
    acts.querySelectorAll('[data-a]').forEach((b) => (b.onclick = actions[b.dataset.a].onClick));
  }

  const STATUS = {
    approved: ['Approved', 'green'], awaiting: ['Awaiting approval', 'amber'], on_hold: ['On hold', 'amber'],
    rejected: ['Rejected', 'grey'], blacklisted: ['Blacklisted', 'red'], active: ['Active', 'green'], inactive: ['Inactive', 'grey'],
    lifted: ['Lifted', 'grey'],
  };
  const stTag = (s) => { const [l, c] = STATUS[s] || [s || '—', 'grey']; return `<span class="st ${c}">${esc(l)}</span>`; };

  // ═════════════ TEAM MEMBERS ═════════════
  const TEAM_OPTS = [['super_admin', 'Admin (Super Admin)'], ['approval', 'Approval'], ['placement', 'Placement'], ['tracking', 'Tracking'], ['cs', 'CS'], ['ar', 'Receivables'], ['ap', 'Payables'], ['sales', 'Shipper Sales']];
  const TEAM_NAME = Object.fromEntries(TEAM_OPTS.map(([k, v]) => [k, v.replace(' (Super Admin)', '')]));
  const teamOf = (p) => (p.role === 'super_admin' ? 'super_admin' : p.team);
  const LIVE_MODULE = new Set(['super_admin', 'approval', 'placement', 'tracking']);

  function screenTeam() {
    head('Team Members', 'Add people, set their team, decide what they can do', [{ label: '+ Add Team Member', onClick: () => memberDrawer() }]);
    const rows = D.profiles;
    const chip = (id, label, test) => ({ id, label, test });
    listScreen('team', {
      rows,
      chips: [chip('all', 'All', () => true), ...TEAM_OPTS.map(([k, v]) => chip(k, v.replace(' (Super Admin)', ''), (p) => teamOf(p) === k))],
      search: (p) => `${p.full_name} ${p.username} ${p.employee_id || ''} ${p.mobile || ''}`,
      columns: [
        { h: 'Name', cell: (p) => `<div class="who"><span class="av">${initials(p.full_name)}</span><div><b>${esc(p.full_name)}</b>${p.id === me.id ? ' <span class="muted">(you)</span>' : ''}<span class="sub">${esc(p.username)}</span></div></div>` },
        { h: 'Employee ID', cell: (p) => esc(p.employee_id || '—') },
        { h: 'Mobile', cell: (p) => esc(p.mobile || '—') },
        { h: 'Team', cell: (p) => `${esc(TEAM_NAME[teamOf(p)] || p.team)}${LIVE_MODULE.has(teamOf(p)) ? '' : '<span class="sub">Module coming later</span>'}` },
        { h: 'Role', cell: (p) => esc(p.title || (p.role === 'super_admin' ? 'Admin' : 'Team Member')) },
        { h: 'Reports To', cell: (p) => esc(p.reports_to ? profileName(p.reports_to) : '—') },
        { h: 'Works On', cell: (p) => esc(p.works_on || 'Web') },
        { h: 'Status', cell: (p) => (p.active ? stTag('active') : stTag('inactive')) },
        { h: 'Last Active', cell: (p) => esc(fmtDT(p.last_active_at)) },
        { h: '', cls: 'act', cell: (p) => `<button class="btn ghost sm" data-act="pw">Reset password</button> ${p.id === me.id ? '' : p.active ? '<button class="btn danger sm" data-act="off">Deactivate</button>' : '<button class="btn ghost sm" data-act="on">Activate</button>'}` },
      ],
      onRow: (p) => memberDrawer(p),
      onAct: (a, p) => {
        if (a === 'pw') drawer({ title: `Reset password · ${p.full_name}`, sub: 'Share the new password with them directly.', saveLabel: 'Reset password',
          fields: [{ k: 'password', label: 'New password', required: true, hint: 'At least 8 characters' }],
          onSave: async (v) => { await LS.api('/api/users', 'PATCH', { id: p.id, password: v.password }); return `Password reset for ${p.full_name}.`; } });
        if (a === 'on') LS.api('/api/users', 'PATCH', { id: p.id, active: true }).then(() => { toast(`${p.full_name} activated.`); scheduleRefresh(); }, (e) => toast(e.message, true));
        if (a === 'off') deactivate(p);
      },
      foot: 'One team per person. The team decides what they see and do.',
    });
  }

  function deactivate(p) {
    const accounts = D.shipper.filter((s) => s.salesperson === p.full_name);
    const others = D.profiles.filter((x) => x.active && x.id !== p.id && x.team === 'sales');
    const fields = [];
    if (accounts.length) fields.push({ k: 'takeover', label: `Who takes over ${accounts.length} shipper account(s)?`, type: 'select', required: true, options: [...others.map((o) => [o.full_name, o.full_name]), ['', 'Nobody for now']], blank: true });
    drawer({
      title: `Deactivate ${p.full_name}?`, sub: 'They lose access right away and cannot log in until you activate them again. Their history stays.',
      saveLabel: 'Deactivate', fields,
      onSave: async (v) => {
        for (const s of accounts) await saveMaster('shipper', s.key, { ...s, salesperson: v.takeover || '' });
        await LS.api('/api/users', 'PATCH', { id: p.id, active: false });
        return `${p.full_name} deactivated.`;
      },
    });
  }

  function memberDrawer(p) {
    const editing = !!p;
    const fields = [
      { k: 'full_name', label: 'Full name', required: true },
      ...(editing ? [] : [
        { k: 'username', label: 'Username or work email', required: true, hint: 'They log in with this. An email address, or a short name like rahul.k' },
        { k: 'password', label: 'Password', required: true, hint: 'At least 8 characters. Share it with them directly.' },
      ]),
      { k: 'team', label: 'Team', type: 'select', options: TEAM_OPTS, required: true, hint: 'One team per person. Admin sees and does everything.' },
      { k: 'title', label: 'Role', type: 'select', options: ['Team Member', 'Team Lead', 'ASM', 'Admin'], blank: false },
      { k: 'employee_id', label: 'Employee ID', placeholder: 'LS1001' },
      { k: 'mobile', label: 'Mobile', placeholder: '10 digits', pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' },
      { k: 'reports_to', label: 'Reports to', type: 'select', options: D.profiles.filter((x) => x.active && x.id !== p?.id).map((x) => [x.id, `${x.full_name} · ${TEAM_NAME[teamOf(x)]}`]) },
      { k: 'works_on', label: 'Works on', type: 'select', options: ['Web', 'Mobile Web'], blank: false },
    ];
    drawer({
      title: editing ? `Edit ${p.full_name}` : 'Add Team Member',
      sub: editing ? `${p.username} · logs in with this username` : 'They can log in as soon as you save.',
      fields,
      values: editing ? { ...p, team: teamOf(p) } : { title: 'Team Member', works_on: 'Web', team: 'placement' },
      saveLabel: editing ? 'Save changes' : 'Add Team Member',
      onSave: async (v) => {
        const role = v.team === 'super_admin' ? 'super_admin' : 'member';
        const payload = { full_name: v.full_name, role, team: role === 'member' ? v.team : null, title: role === 'super_admin' && v.title === 'Team Member' ? 'Admin' : v.title, employee_id: v.employee_id, mobile: v.mobile, reports_to: v.reports_to, works_on: v.works_on };
        if (editing) { await LS.api('/api/users', 'PATCH', { id: p.id, ...payload }); return `${v.full_name} updated.`; }
        await LS.api('/api/users', 'POST', { ...payload, username: v.username, password: v.password });
        return `${v.full_name} added. Username: ${v.username.toLowerCase()}`;
      },
    });
  }

  // ═════════════ SHIPPERS ═════════════
  const salesNames = () => D.profiles.filter((p) => p.active && p.team === 'sales').map((p) => p.full_name);
  function screenShippers() {
    const rows = D.shipper;
    head('Shippers', 'Every shipper account, who sells to them and what they owe', [
      { label: 'Export CSV', cls: 'ghost', onClick: () => csv('shippers', ['Shipper', 'City', 'GSTIN', 'Salesperson', 'Loads 30d', 'Outstanding', 'Status'], rows.map((s) => [s.name, s.city, s.gstin, s.salesperson, s.loads_30d, s.outstanding, STATUS[s.status]?.[0]])) },
      { label: '+ Add Shipper', onClick: () => shipperDrawer() },
    ]);
    const c = (s) => rows.filter((r) => r.status === s).length;
    const overdue = rows.filter((r) => Number(r.outstanding) > 0);
    listScreen('shippers', {
      rows,
      kpis: [
        { l: 'Approved', v: c('approved'), s: `${rows.filter((r) => r.status === 'approved' && r.loads_30d > 0).length} moved a load in 30 days` },
        { l: 'Awaiting approval', v: c('awaiting'), s: 'Waiting on the Approval team', cls: c('awaiting') ? 'warn' : '' },
        { l: 'No salesperson', v: rows.filter((r) => !r.salesperson).length, s: 'Shippers with nobody on the account' },
        { l: 'With outstanding', v: overdue.length, s: inr(overdue.reduce((a, r) => a + Number(r.outstanding || 0), 0)) + ' outstanding', cls: overdue.length ? 'bad' : '' },
      ],
      chips: [
        { id: 'all', label: 'All', test: () => true },
        { id: 'approved', label: 'Approved', test: (r) => r.status === 'approved' },
        { id: 'awaiting', label: 'Awaiting', test: (r) => r.status === 'awaiting' },
        { id: 'on_hold', label: 'On Hold', test: (r) => r.status === 'on_hold' },
        { id: 'rejected', label: 'Rejected', test: (r) => r.status === 'rejected' },
        { id: 'blacklisted', label: 'Blacklisted', test: (r) => r.status === 'blacklisted' },
      ],
      search: (r) => `${r.name} ${r.city} ${r.gstin} ${r.salesperson}`,
      columns: [
        { h: 'Shipper', cell: (r) => `<b>${esc(r.name)}</b><span class="sub">${esc(r.city || '')}</span>` },
        { h: 'GSTIN', cell: (r) => `<span class="mono">${esc(r.gstin || '—')}</span>` },
        { h: 'Salesperson', cell: (r) => `${r.salesperson ? esc(r.salesperson) : '<span class="muted">Not assigned</span>'} ${isSA ? `<button class="link" data-act="sales">${r.salesperson ? 'Change' : 'Assign'}</button>` : ''}` },
        { h: 'Loads, 30 d', cls: 'num', cell: (r) => esc(r.loads_30d ?? 0) },
        { h: 'Outstanding', cls: 'num', cell: (r) => inr(r.outstanding || 0) },
        { h: 'Status', cell: (r) => stTag(r.status) + (r.status === 'blacklisted' ? '<span class="note red">Cannot post loads</span>' : '') },
      ],
      onRow: (r) => shipperDrawer(r),
      onAct: (a, r) => {
        if (a === 'sales') drawer({ title: `Salesperson · ${r.name}`, sub: 'Who sells to and looks after this shipper.', saveLabel: 'Save',
          fields: [{ k: 'salesperson', label: 'Salesperson', type: 'select', options: [...new Set([...salesNames(), ...(r.salesperson ? [r.salesperson] : [])])], hint: salesNames().length ? '' : 'Add people to the Shipper Sales team in Team Members to list them here.' }],
          values: r, onSave: async (v) => { await saveMaster('shipper', r.key, { ...r, salesperson: v.salesperson }); return 'Salesperson saved.'; } });
      },
      foot: 'Click a shipper to see or change its details.',
    });
  }

  function statusActions(type, r, label) {
    if (!r || r.status === 'blacklisted') return [];
    const set = (status, extra = {}) => async () => { await saveMaster(type, r.key, { ...r, status, ...extra, status_by: me.full_name, status_at: new Date().toISOString() }); return `${label} ${STATUS[status][0].toLowerCase()}.`; };
    const out = [];
    if (r.status !== 'approved') out.push({ label: 'Approve', cls: '', onClick: set('approved', { note: '' }) });
    if (r.status !== 'on_hold') out.push({ label: 'Put on hold', onClick: () => { closeDrawer(); askReason(`Put ${r.name} on hold`, 'They cannot be used until approved again.', 'What is the problem?', async (why) => { await saveMaster(type, r.key, { ...r, status: 'on_hold', note: why }); toast(`${label} on hold.`); await loadAll(); route(); }); return KEEP; } });
    if (r.status !== 'rejected') out.push({ label: 'Reject', cls: 'danger', onClick: () => { closeDrawer(); askReason(`Reject ${r.name}`, 'Rejected accounts cannot be used.', 'Reason', async (why) => { await saveMaster(type, r.key, { ...r, status: 'rejected', note: why }); toast(`${label} rejected.`); await loadAll(); route(); }); return KEEP; } });
    return out;
  }

  function shipperDrawer(r) {
    const fields = [
      { type: 'section', label: 'Company' },
      { k: 'name', label: 'Shipper name', required: true },
      { k: 'city', label: 'City', required: true },
      { k: 'gstin', label: 'GSTIN', required: true, pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, patternMsg: 'GSTIN should be 15 characters, like 06AAACL1234M1ZX.', placeholder: '06AAACL1234M1ZX' },
      { k: 'billing_address', label: 'Billing address', type: 'textarea' },
      { type: 'section', label: 'Contact and account' },
      { k: 'contact_name', label: 'Contact person' },
      { k: 'mobile', label: 'Contact mobile', pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' },
      { k: 'salesperson', label: 'Salesperson', type: 'select', options: [...new Set([...salesNames(), ...(r?.salesperson ? [r.salesperson] : [])])] },
      { k: 'credit_days', label: 'Credit days', type: 'number' },
      { k: 'outstanding', label: 'Outstanding (₹)', type: 'number', hint: 'Until Receivables is live, keep this up to date by hand.' },
    ];
    drawer({
      title: r ? r.name : 'Add Shipper',
      sub: r ? `${STATUS[r.status]?.[0] || ''}${r.note ? ' · ' + r.note : ''}` : 'A new shipper starts as Awaiting approval until the Approval team verifies it.',
      fields, values: r || { credit_days: 30, outstanding: 0 },
      saveLabel: r ? 'Save changes' : 'Add Shipper',
      extra: statusActions('shipper', r, 'Shipper'),
      onSave: async (v) => {
        const key = r?.key || uid('shp');
        if (!r && D.shipper.some((s) => s.gstin === v.gstin)) throw new Error('A shipper with this GSTIN already exists.');
        await saveMaster('shipper', key, { ...(r || { status: 'awaiting', loads_30d: 0 }), ...v, gstin: v.gstin.toUpperCase() });
        return r ? 'Shipper saved.' : `${v.name} added. Awaiting approval.`;
      },
    });
  }

  // ═════════════ BROKERS ═════════════
  function screenBrokers() {
    const rows = D.broker;
    head('Brokers', 'Carriers you place loads with, their lanes and their compliance', [
      { label: 'Export CSV', cls: 'ghost', onClick: () => csv('brokers', ['Broker', 'Contact', 'Mobile', 'Base', 'Trucks', 'Lanes', 'TDS %', 'Loads 30d', 'Rating', 'Status'], rows.map((b) => [b.name, b.contact_name, b.mobile, b.base, (b.trucks || []).join('; '), b.lanes, b.tds_pct, b.loads_30d, b.rating, STATUS[b.status]?.[0]])) },
      { label: '+ Add Broker', onClick: () => brokerDrawer() },
    ]);
    const c = (s) => rows.filter((r) => r.status === s).length;
    listScreen('brokers', {
      rows,
      kpis: [
        { l: 'Approved', v: c('approved'), s: `${rows.filter((r) => r.status === 'approved' && r.loads_30d > 0).length} placed a load in 30 days` },
        { l: 'Awaiting approval', v: c('awaiting'), s: 'Waiting on the Approval team', cls: c('awaiting') ? 'warn' : '' },
        { l: 'On hold', v: c('on_hold'), s: 'KYC or PAN discrepancy', cls: c('on_hold') ? 'warn' : '' },
        { l: 'On WhatsApp', v: rows.filter((r) => r.whatsapp).length, s: `${rows.filter((r) => !r.whatsapp).length} not on WhatsApp` },
      ],
      chips: [
        { id: 'all', label: 'All', test: () => true },
        { id: 'approved', label: 'Approved', test: (r) => r.status === 'approved' },
        { id: 'awaiting', label: 'Awaiting', test: (r) => r.status === 'awaiting' },
        { id: 'on_hold', label: 'On Hold', test: (r) => r.status === 'on_hold' },
        { id: 'rejected', label: 'Rejected', test: (r) => r.status === 'rejected' },
        { id: 'blacklisted', label: 'Blacklisted', test: (r) => r.status === 'blacklisted' },
      ],
      search: (r) => `${r.name} ${r.contact_name} ${r.mobile} ${r.base} ${r.lanes}`,
      columns: [
        { h: 'Broker', cell: (r) => `<b>${esc(r.name)}</b><span class="sub">${esc(r.contact_name || '')}${r.mobile ? ' · ' + esc(r.mobile) : ''}</span>` },
        { h: 'Base', cell: (r) => esc(r.base || '—') },
        { h: 'Sources (trucks)', cell: (r) => esc((r.trucks || []).join(', ') || '—') },
        { h: 'Lanes', cell: (r) => esc(r.lanes || '—') },
        { h: 'TDS', cls: 'num', cell: (r) => esc((r.tds_pct ?? 1) + '%') },
        { h: 'Loads, 30 d', cls: 'num', cell: (r) => esc(r.loads_30d ?? 0) },
        { h: 'Rating', cls: 'num', cell: (r) => esc(r.rating ?? '—') },
        { h: 'Status & compliance', cell: (r) => stTag(r.status) + (r.status === 'blacklisted' ? '<span class="note red">Cannot be sourced or placed</span>' : r.note ? `<span class="note">${esc(r.note)}</span>` : '') + (r.whatsapp ? '' : '<span class="note">Not on WhatsApp</span>') },
      ],
      onRow: (r) => brokerDrawer(r),
      foot: 'A fleet owner who also brokers is onboarded in each master separately.',
    });
  }

  function brokerDrawer(r) {
    const trucks = D.settings?.truck_types || [];
    drawer({
      title: r ? r.name : 'Add Broker',
      sub: r ? `${STATUS[r.status]?.[0] || ''}${r.note ? ' · ' + r.note : ''}` : 'A new broker starts as Awaiting approval until the Approval team verifies it.',
      fields: [
        { type: 'section', label: 'Company' },
        { k: 'name', label: 'Broker / company name', required: true },
        { k: 'base', label: 'Base city', required: true },
        { k: 'pan', label: 'PAN', required: true, pattern: /^[A-Z]{5}\d{4}[A-Z]$/i, patternMsg: 'PAN should be like AAKFS1234K.' },
        { k: 'gstin', label: 'GSTIN', hint: 'Optional for brokers below the GST threshold' },
        { type: 'section', label: 'Contact' },
        { k: 'contact_name', label: 'Contact person', required: true },
        { k: 'mobile', label: 'Mobile', required: true, pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' },
        { k: 'whatsapp', label: 'On WhatsApp (gets rate requests and memos)', type: 'check' },
        { type: 'section', label: 'Operations' },
        { k: 'trucks', label: 'Truck types they source', type: 'checks', options: trucks },
        { k: 'lanes', label: 'Lanes', placeholder: 'Mumbai ⇢ Pune, Nagpur' },
        { k: 'tds_pct', label: 'TDS', type: 'select', options: [['0', '0% (declaration on file)'], ['1', '1%'], ['2', '2%']], blank: false },
        { k: 'rating', label: 'Rating (1 to 5)', type: 'number', step: '0.1' },
      ],
      values: r ? { ...r, tds_pct: String(r.tds_pct ?? 1) } : { whatsapp: true, tds_pct: '1' },
      saveLabel: r ? 'Save changes' : 'Add Broker',
      extra: statusActions('broker', r, 'Broker'),
      onSave: async (v) => {
        if (v.rating !== null && (v.rating < 1 || v.rating > 5)) throw new Error('Rating should be between 1 and 5.');
        const key = r?.key || uid('brk');
        await saveMaster('broker', key, { ...(r || { status: 'awaiting', loads_30d: 0 }), ...v, pan: v.pan.toUpperCase(), tds_pct: Number(v.tds_pct) });
        return r ? 'Broker saved.' : `${v.name} added. Awaiting approval.`;
      },
    });
  }

  // ═════════════ DRIVERS ═════════════
  const CHECK = {
    verified_sarathi: ['Verified on Sarathi', 'green'], verified_manual: ['Verified manually', 'green'], failed: ['Sarathi check failed', 'red'],
    expired: ['Licence expired', 'red'], not_checked: ['Not checked', 'grey'], no_record: ['No record on Sarathi', 'amber'],
  };
  function driverCheckCell(r) {
    let status = r.check_status || 'not_checked';
    const left = daysUntil(r.valid_till);
    if (left !== null && left < 0 && status.startsWith('verified')) status = 'expired';
    const [l, c] = CHECK[status] || [status, 'grey'];
    const when = r.valid_till ? (left < 0 ? `Expired ${fmtDate(r.valid_till)}` : left <= 30 ? `Expires ${fmtDate(r.valid_till)}` : `Valid till ${fmtDate(r.valid_till)}`) : '';
    return `<span class="st ${c}">${esc(l)}</span>${when ? `<span class="note ${left !== null && left < 0 ? 'red' : left !== null && left <= 30 ? '' : ''}" style="${left > 30 ? 'color:var(--muted)' : ''}">${esc(when)}</span>` : ''}`;
  }
  function screenDrivers() {
    const rows = D.driver;
    head('Drivers', "Drivers named on brokers' loads, with their licence checks", [
      { label: 'Export CSV', cls: 'ghost', onClick: () => csv('drivers', ['Driver', 'Mobile', 'Broker', 'DL number', 'Class', 'Check', 'Valid till', 'Last truck', 'Status'], rows.map((d) => [d.name, d.mobile, d.broker_name, d.dl_no, d.licence_class, CHECK[d.check_status]?.[0], d.valid_till, d.last_truck, STATUS[d.status]?.[0]])) },
      { label: '+ Add Driver', onClick: () => driverDrawer() },
    ]);
    const exp = rows.filter((r) => { const d = daysUntil(r.valid_till); return d !== null && d >= 0 && d <= 30; });
    const attention = rows.filter((r) => ['failed', 'expired', 'not_checked', 'no_record'].includes(r.check_status) || daysUntil(r.valid_till) < 0);
    listScreen('drivers', {
      rows,
      kpis: [
        { l: 'Drivers', v: rows.length, s: `${rows.filter((r) => r.status === 'active').length} active` },
        { l: 'Licence verified', v: rows.filter((r) => String(r.check_status).startsWith('verified') && !(daysUntil(r.valid_till) < 0)).length, s: 'Latest Sarathi or manual check passed' },
        { l: 'Licence expiring', v: exp.length, s: 'Within the next 30 days', cls: exp.length ? 'warn' : '' },
        { l: 'Needs attention', v: attention.length, s: 'Failed, expired or not checked', cls: attention.length ? 'bad' : '' },
      ],
      chips: [
        { id: 'all', label: 'All', test: () => true },
        { id: 'active', label: 'Active', test: (r) => r.status === 'active' },
        { id: 'inactive', label: 'Inactive', test: (r) => r.status === 'inactive' },
        { id: 'attention', label: 'Needs attention', test: (r) => attention.includes(r) },
        { id: 'blacklisted', label: 'Blacklisted', test: (r) => r.status === 'blacklisted' },
      ],
      search: (r) => `${r.name} ${r.mobile} ${r.broker_name} ${r.dl_no} ${r.last_truck}`,
      columns: [
        { h: 'Driver', cell: (r) => `<b>${esc(r.name)}</b><span class="sub">${esc(r.mobile || '')}</span>` },
        { h: 'Broker', cell: (r) => esc(r.broker_name || '—') },
        { h: 'Licence', cell: (r) => `<span class="mono">${esc(r.dl_no || '—')}</span><span class="sub">${esc(r.licence_class || '')}</span>` },
        { h: 'Licence check', cell: driverCheckCell },
        { h: 'Last truck', cell: (r) => esc(r.last_truck || '—') },
        { h: 'Loads, 30 d', cls: 'num', cell: (r) => `${esc(r.loads_30d ?? 0)}<span class="sub">${esc(r.loads_total ?? 0)} total</span>` },
        { h: 'Status', cell: (r) => stTag(r.status) + (r.status === 'blacklisted' ? '<span class="note red">Cannot be named on a load</span>' : '') },
      ],
      onRow: (r) => driverDrawer(r),
      foot: 'A driver who drives for two brokers is listed under each.',
    });
  }

  function driverDrawer(r) {
    const brokers = D.broker.filter((b) => b.status !== 'rejected');
    const checkBox = (d) => d ? `<div class="box" id="chk"><b>Licence check</b><br>${driverCheckCell(d)}${d.check_note ? `<span class="sub">${esc(d.check_note)}</span>` : ''}${d.sarathi_name ? `<span class="sub">Name on DL: ${esc(d.sarathi_name)}</span>` : ''}${d.checked_at ? `<span class="sub">Checked ${esc(fmtDT(d.checked_at))} by ${esc(d.checked_by || '')}</span>` : ''}</div>` : '';
    drawer({
      title: r ? r.name : 'Add Driver',
      sub: r ? `${r.broker_name || ''} · ${STATUS[r.status]?.[0] || ''}` : 'Add a driver against the broker they drive for.',
      top: checkBox(r),
      fields: [
        { k: 'name', label: 'Driver name', required: true },
        { k: 'mobile', label: 'Mobile', required: true, pattern: /^[6-9]\d{9}$/, patternMsg: 'Mobile should be a 10-digit Indian number.' },
        { k: 'broker_key', label: 'Broker', type: 'select', required: true, options: brokers.map((b) => [b.key, b.name]) },
        { k: 'dl_no', label: 'DL number', required: true, pattern: /^[A-Z]{2}\d{2}[A-Z0-9]{6,14}$/i, patternMsg: 'DL number should be like HR5520180033170.', hint: 'Training: a DL ending in 8 is expired, 9 is wrong class, 0 has no record.' },
        { k: 'dob', label: 'Date of birth', type: 'date' },
        { k: 'last_truck', label: 'Last truck', placeholder: 'MH 12 QR 4419' },
        { k: 'status', label: 'Status', type: 'select', options: [['active', 'Active'], ['inactive', 'Inactive']], blank: false },
      ],
      values: r ? { ...r, status: r.status === 'blacklisted' ? 'inactive' : r.status } : { status: 'active' },
      saveLabel: r ? 'Save changes' : 'Add Driver',
      extra: [
        { label: 'Verify on Sarathi', onClick: async (dw) => {
          const dl = $('#f_dl_no', dw).value.trim().toUpperCase(); const dob = $('#f_dob', dw).value;
          if (!dl) throw new Error('Enter the DL number first.');
          const res = await LS.api(`/api/sarathi?dl=${encodeURIComponent(dl)}&dob=${encodeURIComponent(dob)}`);
          const base = r || readFields([{ k: 'name', label: 'Driver name', required: true }, { k: 'mobile', label: 'Mobile', required: true }, { k: 'broker_key', label: 'Broker', required: true }], dw);
          const key = r?.key || uid('drv');
          const upd = { ...(r || { status: 'active', loads_30d: 0, loads_total: 0 }), ...base, dl_no: dl, dob, broker_name: byKey('broker', base.broker_key)?.name || r?.broker_name, checked_at: new Date().toISOString(), checked_by: me.full_name };
          if (res.status === 'no_record') Object.assign(upd, { check_status: 'no_record', check_note: res.message });
          else Object.assign(upd, { check_status: res.status === 'ok' ? 'verified_sarathi' : res.dl_status === 'expired' ? 'expired' : 'failed', licence_class: res.licence_class, valid_till: res.valid_till, sarathi_name: res.name, check_note: res.class_fits_truck === false ? 'Licence class does not fit a heavy truck' : '' });
          await saveMaster('driver', key, upd);
          return `Sarathi: ${CHECK[upd.check_status][0]}.`;
        } },
        ...(r ? [{ label: 'Mark verified by hand', onClick: () => { closeDrawer(); askReason(`Verify ${r.name} by hand`, 'Use only when Sarathi is down or has no record. A note is required.', 'What did you check?', async (why) => { await saveMaster('driver', r.key, { ...r, check_status: 'verified_manual', check_note: why, checked_at: new Date().toISOString(), checked_by: me.full_name }); toast('Marked verified by hand.'); await loadAll(); route(); }); return KEEP; } }] : []),
      ],
      onSave: async (v) => {
        const key = r?.key || uid('drv');
        await saveMaster('driver', key, { ...(r || { check_status: 'not_checked', loads_30d: 0, loads_total: 0, licence_class: '' }), ...v, dl_no: v.dl_no.toUpperCase(), broker_name: byKey('broker', v.broker_key)?.name || '', status: r?.status === 'blacklisted' ? 'blacklisted' : v.status });
        return r ? 'Driver saved.' : `${v.name} added. Verify the licence on Sarathi next.`;
      },
    });
  }

  // ═════════════ BLACKLIST ═════════════
  const PARTY = { broker: 'Broker', fleet_owner: 'Fleet owner', shipper: 'Shipper', driver: 'Driver' };
  function screenBlacklist() {
    const rows = D.blacklist;
    head('Blacklist', 'Brokers, fleet owners, shippers and drivers who must not be placed again.', [{ label: 'Blacklist someone', cls: 'danger', onClick: () => blacklistDrawer() }]);
    listScreen('blacklist', {
      rows,
      chips: [
        { id: 'on', label: 'Blacklisted', test: (r) => r.status === 'blacklisted' },
        { id: 'lifted', label: 'Lifted', test: (r) => r.status === 'lifted' },
        { id: 'all', label: 'All', test: () => true },
      ],
      search: (r) => `${r.name} ${r.detail} ${r.reason} ${PARTY[r.party_type]}`,
      columns: [
        { h: 'Type', cell: (r) => esc(PARTY[r.party_type] || r.party_type) },
        { h: 'Name', cell: (r) => `<b>${esc(r.name)}</b><span class="sub">${esc(r.detail || '')}</span>` },
        { h: 'Reason', cell: (r) => esc(r.reason) + (r.lift_reason ? `<span class="sub">Lifted: ${esc(r.lift_reason)}</span>` : '') },
        { h: 'Blacklisted by', cell: (r) => esc(r.by_name || '—') },
        { h: 'Date', cell: (r) => esc(fmtDate(r.date)) },
        { h: 'Status', cell: (r) => stTag(r.status) },
        { h: '', cls: 'act', cell: (r) => (r.status === 'blacklisted' && isSA ? '<button class="btn ghost sm" data-act="lift">Lift</button>' : '') },
      ],
      onAct: (a, r) => a === 'lift' && askReason(`Lift blacklist · ${r.name}`, 'They can be used again. Their previous status comes back.', 'Why is it being lifted?', async (why) => {
        if (r.party_key && D[r.party_type]) { const p = byKey(r.party_type, r.party_key); if (p) await saveMaster(r.party_type, p.key, { ...p, status: r.prev_status || (r.party_type === 'driver' ? 'active' : 'approved') }); }
        await saveMaster('blacklist', r.key, { ...r, status: 'lifted', lift_reason: why, lifted_by: me.full_name, lifted_at: new Date().toISOString() });
        toast(`${r.name} lifted.`); await loadAll(); route();
      }),
      empty: 'Nobody is blacklisted.',
    });
  }

  function blacklistDrawer() {
    const opts = (t) => (D[t] || []).filter((x) => x.status !== 'blacklisted').map((x) => [x.key, `${x.name}${x.city || x.base ? ' · ' + (x.city || x.base) : ''}${x.broker_name ? ' · ' + x.broker_name : ''}`]);
    drawer({
      title: 'Blacklist someone', sub: 'They cannot be sourced, placed or post loads while blacklisted.', saveLabel: 'Blacklist',
      fields: [
        { k: 'party_type', label: 'Who', type: 'select', required: true, options: Object.entries(PARTY) },
        { type: 'html', html: '<div id="partyslot"></div>' },
        { k: 'code', label: 'Reason', type: 'select', required: true, options: D.settings?.reason_codes?.blacklist || ['Other'] },
        { k: 'reason', label: 'What happened', type: 'textarea', required: true },
      ],
      afterOpen: (dw) => {
        const draw = () => {
          const t = $('#f_party_type', dw).value;
          $('#partyslot', dw).innerHTML = !t ? '' : t === 'fleet_owner'
            ? fieldHTML({ k: 'party_name', label: 'Fleet owner name and town', required: true }) + fieldHTML({ k: 'party_detail', label: 'Detail', placeholder: 'Owner behind BR-014' })
            : fieldHTML({ k: 'party_key', label: PARTY[t], type: 'select', required: true, options: opts(t) });
        };
        $('#f_party_type', dw).onchange = draw;
      },
      onSave: async (v, dw) => {
        let name, detail = '', party_key = null, prev_status = null;
        if (v.party_type === 'fleet_owner') {
          name = $('#f_party_name', dw)?.value.trim(); detail = $('#f_party_detail', dw)?.value.trim() || '';
          if (!name) throw new Error('Enter the fleet owner.');
        } else {
          party_key = $('#f_party_key', dw)?.value;
          const p = byKey(v.party_type, party_key);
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
  function screenSettings() {
    const s = D.settings || {};
    head('Settings', 'Margin, timers, truck types and reason codes');
    const rc = s.reason_codes || {};
    const RC_LABEL = { not_lowest_bid: 'Picking a broker who is not the lowest', load_lost: 'Marking a load lost', move_load: 'Moving a load to another member', truck_cancelled: 'Truck cancelled', blacklist: 'Blacklisting' };
    $('#body').innerHTML = `
      <div class="msg info">Changes apply to loads posted after you save · version ${esc(s.version || 1)}${s.saved_by ? ` · last saved by ${esc(s.saved_by)} on ${esc(fmtDT(s.saved_at))}` : ''}</div>
      <div class="tbl-wrap" style="padding:20px 22px;max-width:820px">
        <div class="sect">Margin and pricing</div>
        <div class="grid2">
          ${fieldHTML({ k: 'central_margin_pct', label: 'Central margin (%)', type: 'number', step: '0.1', hint: 'Applied the moment a load posts' }, s.central_margin_pct)}
          ${fieldHTML({ k: 'floor_margin_pct', label: 'Margin floor (%)', type: 'number', step: '0.1', hint: 'Hard stop: no negotiated rate may leave less. Can be negative.' }, s.floor_margin_pct)}
        </div>
        <div class="calc" id="calc"></div>
        <div class="sect">Timers and money</div>
        <div class="grid2">
          ${fieldHTML({ k: 'bidding_window_min', label: 'Bidding window (minutes)', type: 'number' }, s.bidding_window_min)}
          ${fieldHTML({ k: 'memo_expiry_min', label: 'Load memo expires after (minutes)', type: 'number' }, s.memo_expiry_min)}
          ${fieldHTML({ k: 'memo_reminder_before_min', label: 'Memo reminder before expiry (minutes)', type: 'number' }, s.memo_reminder_before_min)}
          ${fieldHTML({ k: 'advance_cap_pct', label: 'Broker advance cap (% of freight)', type: 'number' }, s.advance_cap_pct)}
          ${fieldHTML({ k: 'pod_original_due_days', label: 'Original POD due (days after delivery)', type: 'number' }, s.pod_original_due_days)}
        </div>
        <div class="sect">Truck types</div>
        ${fieldHTML({ k: 'truck_types', label: 'One per line', type: 'textarea' }, (s.truck_types || []).join('\n'))}
        <div class="sect">Reason codes</div>
        ${Object.keys(RC_LABEL).map((k) => fieldHTML({ k: 'rc_' + k, label: `${RC_LABEL[k]} · one per line`, type: 'textarea' }, (rc[k] || []).join('\n'))).join('')}
        <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn" id="save">Save Settings</button></div>
      </div>`;
    const calc = () => {
      const m = Number($('#f_central_margin_pct').value || 0) / 100;
      $('#calc').innerHTML = `Shipper gives an expected price: ₹50,000 → goes to market at <b>${inr(50000 * (1 - m))}</b><br>Shipper asks for a quote: carrier bids ₹44,000 → shipper sees <b>${inr(m < 1 ? 44000 / (1 - m) : 0)}</b>`;
    };
    $('#f_central_margin_pct').oninput = calc; calc();
    $('#save').onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try {
        const num = (k) => { const v = Number($('#f_' + k).value); if ($('#f_' + k).value === '' || isNaN(v)) throw new Error('Fill every number.'); return v; };
        const lines = (k) => $('#f_' + k).value.split('\n').map((x) => x.trim()).filter(Boolean);
        const cm = num('central_margin_pct'), fl = num('floor_margin_pct');
        if (cm <= 0 || cm >= 50) throw new Error('Central margin should be between 0 and 50%.');
        if (fl >= cm) throw new Error('The floor must be lower than the central margin.');
        const next = {
          ...s, version: (s.version || 1) + 1, saved_by: me.full_name, saved_at: new Date().toISOString(),
          central_margin_pct: cm, floor_margin_pct: fl,
          bidding_window_min: num('bidding_window_min'), memo_expiry_min: num('memo_expiry_min'), memo_reminder_before_min: num('memo_reminder_before_min'),
          advance_cap_pct: num('advance_cap_pct'), pod_original_due_days: num('pod_original_due_days'),
          truck_types: lines('truck_types'),
          reason_codes: Object.fromEntries(Object.keys(RC_LABEL).map((k) => [k, lines('rc_' + k)])),
        };
        await saveMaster('settings', 'current', next);
        toast(`Settings saved · version ${next.version}`);
        await loadAll(); route();
      } catch (err) { toast(err.message, true); b.disabled = false; }
    };
  }

  // ═════════════ placeholder for screens still being built ═════════════
  function screenSoon(title, sub, practice) {
    head(title, sub);
    $('#body').innerHTML = `<div class="soon"><h2>Being built next</h2><p>This screen will save to the database in the next build.${practice ? ` Until then, the practice version is <a href="${practice}">here</a>.` : ''}</p></div>`;
  }

  // ───────────── navigation ─────────────
  const SA = [
    { id: 'all-loads', label: 'All Loads', go: () => screenSoon('All Loads', 'Every load, whichever team holds it · read only', '/m/super-admin.html#all-loads') },
    { id: 'payment-approvals', label: 'Payment Approvals', go: () => screenSoon('Payment Approvals', 'Advances, charges and balances waiting on Super Admin', '/m/super-admin.html#payment-approvals') },
    { id: 'blacklist', label: 'Blacklist', count: () => D.blacklist.filter((b) => b.status === 'blacklisted').length, go: screenBlacklist },
    { id: 'team', label: 'Team Members', count: () => D.profiles.filter((p) => p.active).length, go: screenTeam },
    { id: 'settings', label: 'Settings', go: screenSettings },
    { id: 'post-load', label: 'Post as Shipper', go: () => screenSoon('Post as Shipper', 'Post a load on behalf of a shipper', '/m/super-admin.html#post-as-shipper') },
  ];
  const MASTERS = [
    { id: 'shippers', label: 'Shippers', count: () => D.shipper.length, go: screenShippers },
    { id: 'brokers', label: 'Brokers', count: () => D.broker.length, go: screenBrokers },
    { id: 'drivers', label: 'Drivers', count: () => D.driver.length, go: screenDrivers },
  ];
  const APPROVAL = [
    { id: 'approvals', label: 'Verification Queue', go: () => screenSoon('Verification Queue', 'Applications waiting on the verification desk', '/m/approval.html') },
    { id: 'post-load', label: 'Post as Shipper', go: () => screenSoon('Post as Shipper', 'Post a load on behalf of a shipper', '/m/super-admin.html#post-as-shipper') },
  ];
  const groups = isSA
    ? [['Super Admin', SA], ['Masters', MASTERS], ['Teams', [
        { id: 'approvals', label: 'Approval', go: APPROVAL[0].go },
        { href: '/m/placement.html', label: 'Placement' },
        { href: '/m/tracking.html', label: 'Tracking' }]]]
    : me.team === 'approval'
      ? [['Approval', APPROVAL], ['Masters', MASTERS]]
      : [];
  if (!groups.length) { location.replace('/home.html'); return; }
  const allScreens = groups.flatMap((g) => g[1]).filter((x) => x.id);

  function nav(cur) {
    $('#nav').innerHTML = groups.map(([g, items]) => `<div class="c-group"><h4>${esc(g)}</h4><div class="c-nav">${items.map((it) =>
      it.href ? `<a href="${it.href}">${esc(it.label)}<span class="ext">↗</span></a>`
        : `<a href="#/${it.id}" class="${it.id === cur ? 'on' : ''}">${esc(it.label)}${it.count ? `<span class="n">${it.count()}</span>` : ''}</a>`).join('')}</div></div>`).join('');
    $('#me').innerHTML = `<b>${esc(me.full_name)}</b><span>${esc(LS.roleLabel(me))} · ${esc(me.username)}</span><br><button id="out">Log out</button>`;
    $('#out').onclick = LS.logout;
  }

  function route() {
    const id = location.hash.replace(/^#\/?/, '') || allScreens[0].id;
    const s = allScreens.find((x) => x.id === id) || allScreens[0];
    nav(s.id);
    s.go();
  }
  window.addEventListener('hashchange', () => { closeDrawer(); route(); });

  try { await loadAll(); route(); }
  catch (e) { $('#body').innerHTML = `<div class="msg err">Could not load data: ${esc(e.message)}</div>`; }
})();
