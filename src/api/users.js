// Super Admin user management.
// POST  /api/users  { username, full_name, password, role, team }          → create
// PATCH /api/users  { id, full_name?, team?, role?, active?, password? }   → change
import { json, fail, checkEnv, rest, authAdmin, requireSuperAdmin, validateNewUser, createUser, pickExtras, TEAMS } from '../../lib/sb.js';

export async function onRequestPost({ request, env }) {
  const bad = checkEnv(env); if (bad) return bad;
  const [me, denied] = await requireSuperAdmin(request, env); if (denied) return denied;
  try {
    const body = await request.json();
    const [u, err] = validateNewUser(body);
    if (err) return fail(err);
    try { u.extras = pickExtras(body); } catch (e) { return fail(e.message); }
    const taken = await rest(env, `profiles?username=eq.${encodeURIComponent(u.username)}&select=id`);
    if (taken.length) return fail('That username is taken.', 409);
    const profile = await createUser(env, u, me.id);
    return json({ ok: true, user: profile });
  } catch (e) {
    return fail(e.message, 500);
  }
}

export async function onRequestPatch({ request, env }) {
  const bad = checkEnv(env); if (bad) return bad;
  const [me, denied] = await requireSuperAdmin(request, env); if (denied) return denied;
  try {
    const b = await request.json();
    if (!b.id) return fail('Missing user.');
    if (b.id === me.id && (b.active === false || b.role === 'member')) return fail('You cannot deactivate or demote yourself.');

    let patch;
    try { patch = pickExtras(b); } catch (e) { return fail(e.message); }
    if (b.full_name !== undefined) {
      if (String(b.full_name).trim().length < 2) return fail('Enter the full name.');
      patch.full_name = String(b.full_name).trim();
    }
    if (b.role !== undefined) {
      if (!['super_admin', 'member'].includes(b.role)) return fail('Role should be Super Admin or member.');
      patch.role = b.role;
      if (b.role === 'super_admin') patch.team = null;
    }
    if (b.team !== undefined && patch.role !== 'super_admin') {
      if (!TEAMS.includes(b.team)) return fail('Pick a team.');
      patch.team = b.team;
    }
    if (b.active !== undefined) patch.active = !!b.active;

    const authPatch = {};
    if (b.password !== undefined) {
      if (String(b.password).length < 8) return fail('Password should be at least 8 characters.');
      authPatch.password = String(b.password);
    }
    if (b.active !== undefined) authPatch.ban_duration = b.active ? 'none' : '876000h';
    if (Object.keys(authPatch).length) await authAdmin(env, `users/${b.id}`, { method: 'PUT', body: authPatch });

    let user = null;
    if (Object.keys(patch).length) {
      const rows = await rest(env, `profiles?id=eq.${b.id}`, { method: 'PATCH', prefer: 'return=representation', body: patch });
      user = rows[0];
    }
    return json({ ok: true, user });
  } catch (e) {
    return fail(e.message, 500);
  }
}
