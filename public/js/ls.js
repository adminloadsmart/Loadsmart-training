// Loadsmart training: shared login, access and account menu.
// Needs /js/config.js and supabase-js (window.supabase) loaded first.
(function () {
  const cfg = window.LS_CONFIG;
  const sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true } });

  const TEAM_LABEL = { approval: 'Approval', placement: 'Placement', tracking: 'Tracking', ap: 'Payables', ar: 'Receivables', cs: 'CS', sales: 'Shipper Sales' };
  const isSA = (p) => p.role === 'super_admin';
  const MODULES = [
    { id: 'console', label: 'Super Admin', desc: 'All loads, team members, masters, settings, post as shipper', href: '/sa/#all-loads', who: isSA },
    { id: 'sa2', label: 'Super Admin (new design)', desc: 'Analytics, All Loads, Receivables, Team Members, Blacklist. More screens coming', href: '/sa2/overview/', who: isSA },
    { id: 'approval', label: 'Approval', desc: 'Verify onboarded users, post loads', href: '/m/approval.html', who: (p) => isSA(p) || p.team === 'approval' },
    { id: 'placement', label: 'Placement', desc: 'Bids, truck and driver, load memo', href: '/m/placement.html', who: (p) => isSA(p) || p.team === 'placement' },
    { id: 'tracking', label: 'Tracking', desc: 'Trip stages, documents, advance, POD', href: '/m/tracking.html', who: (p) => isSA(p) || p.team === 'tracking' },
    { id: 'ap', label: 'Payables', desc: 'Original POD, carrier balance, payments', href: '/m/payables.html', who: (p) => isSA(p) || p.team === 'ap' },
    { id: 'ar', label: 'Receivables', desc: 'Advance and balance collection, invoices (practice data)', href: '/m/receivables.html', who: (p) => isSA(p) || p.team === 'ar' },
    { id: 'users', label: 'Users', href: '/sa/#team-members', who: isSA, hidden: true },
  ];

  const ACCT_CSS = `#ls-acct{position:fixed;left:12px;bottom:12px;z-index:2147483000;font-family:Inter,system-ui,-apple-system,sans-serif;font-size:13px}
#ls-acct .ls-dot{width:38px;height:38px;border-radius:50%;border:2px solid #fff;background:#F97316;color:#fff;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}
#ls-acct .ls-menu{position:absolute;left:0;bottom:46px;width:260px;background:#fff;color:#0F172A;border:1px solid #E2E8F0;border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,.22);padding:12px}
#ls-acct .ls-name{font-weight:700}
#ls-acct .ls-role{color:#64748B;font-size:12px;margin-bottom:8px}
#ls-acct .ls-note{background:#FFFBEB;color:#92400E;border:1px solid #FDE68A;border-radius:8px;padding:8px;font-size:12px;margin-bottom:8px}
#ls-acct a,#ls-acct button.ls-link{display:block;width:100%;text-align:left;padding:7px 8px;border-radius:6px;color:#0F172A;text-decoration:none;background:none;border:0;cursor:pointer;font:inherit}
#ls-acct a:hover,#ls-acct button.ls-link:hover{background:#F1F5F9}
#ls-acct a.cur{color:#1D4FD8;font-weight:600}
#ls-acct hr{border:0;border-top:1px solid #E2E8F0;margin:6px 0}
#ls-acct [hidden]{display:none!important}`;

  let profile = null;

  async function getProfile() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    const { data, error } = await sb.from('profiles').select('*').eq('id', session.user.id).single();
    return error ? null : data;
  }

  function modulesFor(p) { return MODULES.filter((m) => m.who(p) && !m.hidden); }
  function roleLabel(p) { return isSA(p) ? 'Super Admin' : `${TEAM_LABEL[p.team] || p.team} team`; }

  async function login(username, password) {
    const u = String(username).trim().toLowerCase();
    const email = u.includes('@') ? u : `${u}@${cfg.emailDomain}`;
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      if (/banned/i.test(error.message)) throw new Error('This user has been deactivated. Ask Super Admin.');
      throw new Error('Username or password is wrong.');
    }
    const p = await getProfile();
    if (!p || !p.active) { await sb.auth.signOut(); throw new Error('This user is not active. Ask Super Admin.'); }
    profile = p;
    return p;
  }

  async function logout() { await sb.auth.signOut(); location.replace('/'); }

  // Call at the top of every protected page. moduleId limits who may open it.
  async function guard(moduleId) {
    document.documentElement.style.visibility = 'hidden';
    profile = await getProfile();
    if (!profile || !profile.active) {
      await sb.auth.signOut();
      location.replace('/?next=' + encodeURIComponent(location.pathname + location.hash));
      return null;
    }
    if (moduleId) {
      const m = MODULES.find((x) => x.id === moduleId);
      if (m && !m.who(profile)) { location.replace('/home.html'); return null; }
    }
    document.documentElement.style.visibility = '';
    return profile;
  }

  // Calls a server function with the user's session.
  async function api(path, method = 'GET', body) {
    const { data: { session } } = await sb.auth.getSession();
    const res = await fetch(path, {
      method,
      headers: { 'content-type': 'application/json', ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  // Small round account button for module pages (bottom left), so the prototype layout is untouched.
  function accountButton(p, { practice = true, current } = {}) {
    if (document.getElementById('ls-acct')) return;
    const initials = p.full_name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    const style = document.createElement('style');
    style.textContent = ACCT_CSS;
    document.head.appendChild(style);
    const wrap = document.createElement('div');
    wrap.id = 'ls-acct';
    const links = modulesFor(p).map((m) => `<a href="${m.href}" class="${m.id === current ? 'cur' : ''}">${m.label}</a>`).join('');
    wrap.innerHTML = `
      <div class="ls-menu" hidden>
        <div class="ls-name"></div>
        <div class="ls-role"></div>
        ${practice ? '<div class="ls-note">Practice screen. Changes here are not saved or shared with other teams yet.</div>' : ''}
        ${links}
        <hr><button class="ls-link" data-out>Log out</button>
      </div>
      <button class="ls-dot" title="Account" aria-label="Account menu">${initials}</button>`;
    wrap.querySelector('.ls-name').textContent = p.full_name;
    wrap.querySelector('.ls-role').textContent = `${roleLabel(p)} · ${p.username}`;
    const menu = wrap.querySelector('.ls-menu');
    wrap.querySelector('.ls-dot').onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
    wrap.querySelector('[data-out]').onclick = logout;
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) menu.hidden = true; });
    document.body.appendChild(wrap);
  }

  // One-line setup for prototype pages: <script>LS.protect('placement')</script>
  function protect(moduleId) {
    guard(moduleId).then((p) => {
      if (!p) return;
      sb.rpc('touch_me').then(() => {});
      const add = () => {
        (async () => { try { if (window.LS_SYNC && window.LSync) await window.LSync(window.LS_SYNC); if (typeof window.LS_SEAT === 'function') window.LS_SEAT(p); } catch (e) { console.error(e); } })();
        if (typeof window.LS_SEAT === 'function') {
          // The avatar in the top bar opens a small menu with Sign out.
          document.addEventListener('click', (e) => {
            const av = e.target.closest('#top .av');
            const open = document.getElementById('ls-avmenu');
            if (open && !open.contains(e.target)) open.remove();
            if (!av || open) return;
            const r = av.getBoundingClientRect();
            const m = document.createElement('div');
            m.id = 'ls-avmenu';
            m.style.cssText = `position:fixed;top:${r.bottom + 8}px;right:${innerWidth - r.right}px;z-index:2147483000;background:#fff;border:1px solid #E2E8F0;border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.18);padding:6px;min-width:210px;font:14px Inter,system-ui,sans-serif;color:#0F172A`;
            m.innerHTML = '<div style="padding:8px 10px;border-bottom:1px solid #E2E8F0;margin-bottom:4px"><b></b><div style="font-size:12px;color:#64748B"></div></div><button type="button" style="display:block;width:100%;text-align:left;padding:8px 10px;border:0;background:none;border-radius:8px;cursor:pointer;color:#B91C1C;font:inherit">Sign out</button>';
            m.querySelector('b').textContent = p.full_name;
            m.querySelector('b + div').textContent = `${roleLabel(p)} · ${p.username}`;
            m.querySelector('button').onclick = logout;
            document.body.appendChild(m);
          });
          const st = document.createElement('style'); st.textContent = '#top .av{cursor:pointer}'; document.head.appendChild(st);
        }
        else accountButton(p, { current: moduleId });
      };
      document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
    });
  }

  window.LS = { sb, TEAM_LABEL, MODULES, login, logout, guard, protect, api, getProfile, modulesFor, roleLabel, accountButton, get profile() { return profile; } };
})();
