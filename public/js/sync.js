// Saves a prototype's in-memory loads to the database and keeps them in step with other users.
// Each prototype sets window.LS_SYNC = {module, teams, list, init, fromRow, toPatch, rerender}.
window.LSync = async function (cfg) {
  const sb = LS.sb;
  const strip = (o) => { const c = { ...o }; delete c.__row; return c; };
  const [ld, pf, ms] = await Promise.all([
    sb.from('loads').select('*').in('team', cfg.teams).order('created_at'),
    sb.from('profiles').select('id,full_name,team,role,active'),
    sb.from('masters').select('type,key,data').in('type', ['broker', 'settings', 'driver', 'shipper']),
  ]);
  cfg.init && cfg.init({ profiles: pf.data || [], masters: ms.data || [] });
  const saved = new Map(); const rows = new Map();
  function apply(list) {
    cfg.list.length = 0;
    for (const r of list) {
      const o = cfg.fromRow(r); if (!o) continue;
      o.__row = r.id; rows.set(r.id, r); cfg.list.push(o); saved.set(r.id, JSON.stringify(strip(o)));
    }
  }
  apply(ld.data || []);
  let busy = false;
  async function flush() {
    if (busy) return; busy = true;
    try {
      for (const o of cfg.list) {
        const id = o.__row; if (!id) continue;
        const j = JSON.stringify(strip(o)); if (saved.get(id) === j) continue;
        const patch = cfg.toPatch(strip(o), rows.get(id));
        if (patch.claim) { delete patch.claim; await sb.rpc('claim_load', { p_load: id }); }
        const { data, error } = await sb.from('loads').update(patch).eq('id', id).select().single();
        if (error) { console.error('save failed', error); showErr(error.message); continue; }
        saved.set(id, j); rows.set(id, data); sig = '';
      }
    } finally { busy = false; }
  }
  function showErr(m) {
    const t = document.createElement('div');
    t.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#B91C1C;color:#fff;padding:10px 16px;border-radius:10px;font:500 13.5px Inter,sans-serif;z-index:2147483000';
    t.textContent = /row-level security/.test(m) ? 'Not saved: this load belongs to someone else. Claim it first.' : 'Not saved: ' + m;
    document.body.appendChild(t); setTimeout(() => t.remove(), 5000);
  }
  let timer; const soon = () => { clearTimeout(timer); timer = setTimeout(flush, 350); };
  ['click', 'change', 'submit', 'keyup'].forEach((ev) => document.addEventListener(ev, soon, true));
  setInterval(flush, 4000);
  window.addEventListener('beforeunload', flush);
  // Changes by other users: refresh loads this user has not changed locally.
  // Pick up other users' changes: live updates when they arrive, and a check every 15 s as a backup.
  let rt, sig = '';
  const sigOf = (rows) => rows.map((r) => r.id + ':' + r.updated_at).join('|');
  sig = sigOf(ld.data || []);
  async function refresh(force) {
    await flush();
    const { data } = await sb.from('loads').select('*').in('team', cfg.teams).order('created_at');
    if (!data) return;
    const s = sigOf(data);
    if (!force && s === sig) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
    const drawerOpen = document.querySelector('.drawer.open, .drawer[aria-hidden="false"], [role="dialog"][aria-modal="true"]');
    if (typing || drawerOpen) return; // try again on the next check
    sig = s; apply(data); cfg.rerender();
  }
  sb.channel('sync-' + cfg.module).on('postgres_changes', { event: '*', schema: 'public', table: 'loads' }, () => {
    clearTimeout(rt); rt = setTimeout(() => refresh(true), 600);
  }).subscribe();
  setInterval(() => { if (document.visibilityState === 'visible') refresh(false); }, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(false); });
};
