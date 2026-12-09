// First-time setup: creates the first Super Admin. Works only while no users exist.
import { json, fail, checkEnv, rest, validateNewUser, createUser } from '../../lib/sb.js';

async function setupNeeded(env) {
  const rows = await rest(env, 'profiles?select=id&limit=1');
  return rows.length === 0;
}

export async function onRequestGet({ env }) {
  const bad = checkEnv(env); if (bad) return bad;
  try {
    return json({ needed: await setupNeeded(env) });
  } catch (e) {
    return fail(`Could not reach the database. Has the SQL setup been run? (${e.message})`, 500);
  }
}

export async function onRequestPost({ request, env }) {
  const bad = checkEnv(env); if (bad) return bad;
  try {
    if (!(await setupNeeded(env))) return fail('Setup is already done. Log in instead.', 409);
    const [u, err] = validateNewUser(await request.json(), { allowRole: false });
    if (err) return fail(err);
    const profile = await createUser(env, u);
    return json({ ok: true, username: profile.username });
  } catch (e) {
    return fail(e.message, 500);
  }
}
