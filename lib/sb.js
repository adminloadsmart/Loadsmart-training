// Shared helpers for Cloudflare Pages Functions.
// Needs Cloudflare variables: SUPABASE_URL (text) and SUPABASE_SERVICE_ROLE_KEY (secret).

export const EMAIL_DOMAIN = 'loadsmart.training';
export const TEAMS = ['approval', 'placement', 'tracking', 'ap', 'ar', 'cs', 'sales'];
// Optional profile fields Super Admin can set on a team member.
export const EXTRA_FIELDS = ['employee_id', 'mobile', 'title', 'reports_to', 'works_on'];
export function pickExtras(b) {
  const out = {};
  for (const k of EXTRA_FIELDS) if (b[k] !== undefined) out[k] = b[k] === '' ? null : String(b[k]).trim();
  if (out.mobile && !/^[6-9]\d{9}$/.test(out.mobile)) throw new Error('Mobile should be a 10-digit Indian number.');
  return out;
}
// A username can be a short name (umar) or an email address (umar@loadsmart.in).
export const USERNAME_RE = /^(?:[a-z0-9._-]{3,30}|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})$/;
export const usernameToEmail = (u) => (u.includes('@') ? u : `${u}@${EMAIL_DOMAIN}`);

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
export const fail = (message, status = 400) => json({ error: message }, status);

function adminHeaders(env, extra = {}) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const h = { apikey: key, 'content-type': 'application/json', ...extra };
  // Legacy service_role keys are JWTs and go in Authorization too; new sb_secret_ keys do not.
  if (key && key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`;
  return h;
}

export function checkEnv(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail('Server is not configured: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Cloudflare.', 500);
  }
  return null;
}

// PostgREST call with the service key (bypasses row level security — server only).
export async function rest(env, path, { method = 'GET', body, prefer } = {}) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: adminHeaders(env, prefer ? { Prefer: prefer } : {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message || `Database error ${res.status}`);
  return data;
}

// Supabase Auth admin API.
export async function authAdmin(env, path, { method = 'GET', body } = {}) {
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/${path}`, {
    method,
    headers: adminHeaders(env),
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.msg || data?.message || data?.error_description || `Auth error ${res.status}`);
  return data;
}

// Who is calling? Returns their profile, or null.
export async function caller(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: auth },
  });
  if (!res.ok) return null;
  const user = await res.json();
  const rows = await rest(env, `profiles?id=eq.${user.id}&select=*`);
  return rows?.[0] || null;
}

export async function requireSuperAdmin(request, env) {
  const me = await caller(request, env);
  if (!me || !me.active || me.role !== 'super_admin') return [null, fail('Only Super Admin can do this.', 403)];
  return [me, null];
}

export function validateNewUser({ username, full_name, password, role, team }, { allowRole = true } = {}) {
  username = String(username || '').trim().toLowerCase();
  full_name = String(full_name || '').trim();
  if (username.length > 80 || !USERNAME_RE.test(username)) return [null, 'Username should be an email address, or 3 to 30 letters, numbers, dot, dash or underscore.'];
  if (full_name.length < 2) return [null, 'Enter the full name.'];
  if (String(password || '').length < 8) return [null, 'Password should be at least 8 characters.'];
  role = allowRole ? role || 'member' : 'super_admin';
  if (!['super_admin', 'member'].includes(role)) return [null, 'Role should be Super Admin or member.'];
  if (role === 'member' && !TEAMS.includes(team)) return [null, 'Pick a team.'];
  if (role === 'super_admin') team = null;
  return [{ username, full_name, password: String(password), role, team }, null];
}

export async function createUser(env, u, createdBy = null) {
  const authUser = await authAdmin(env, 'users', {
    method: 'POST',
    body: {
      email: usernameToEmail(u.username),
      password: u.password,
      email_confirm: true,
      user_metadata: { username: u.username, full_name: u.full_name },
    },
  });
  try {
    const rows = await rest(env, 'profiles', {
      method: 'POST',
      prefer: 'return=representation',
      body: { id: authUser.id, username: u.username, full_name: u.full_name, role: u.role, team: u.team, created_by: createdBy, ...(u.extras || {}), ...(u.role === 'super_admin' && !(u.extras || {}).title ? { title: 'Admin' } : {}) },
    });
    return rows[0];
  } catch (e) {
    await authAdmin(env, `users/${authUser.id}`, { method: 'DELETE' }).catch(() => {});
    throw e;
  }
}
