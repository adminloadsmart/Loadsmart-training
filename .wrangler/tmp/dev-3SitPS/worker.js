var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/api/setup.js
var setup_exports = {};
__export(setup_exports, {
  onRequestGet: () => onRequestGet,
  onRequestPost: () => onRequestPost
});

// lib/sb.js
var EMAIL_DOMAIN = "loadsmart.training";
var TEAMS = ["approval", "placement", "tracking", "ap", "ar"];
var usernameToEmail = /* @__PURE__ */ __name((u) => `${u}@${EMAIL_DOMAIN}`, "usernameToEmail");
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}
__name(json, "json");
var fail = /* @__PURE__ */ __name((message, status = 400) => json({ error: message }, status), "fail");
function adminHeaders(env, extra = {}) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const h = { apikey: key, "content-type": "application/json", ...extra };
  if (key && key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}
__name(adminHeaders, "adminHeaders");
function checkEnv(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail("Server is not configured: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Cloudflare.", 500);
  }
  return null;
}
__name(checkEnv, "checkEnv");
async function rest(env, path, { method = "GET", body, prefer } = {}) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: adminHeaders(env, prefer ? { Prefer: prefer } : {}),
    body: body ? JSON.stringify(body) : void 0
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message || `Database error ${res.status}`);
  return data;
}
__name(rest, "rest");
async function authAdmin(env, path, { method = "GET", body } = {}) {
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/${path}`, {
    method,
    headers: adminHeaders(env),
    body: body ? JSON.stringify(body) : void 0
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.msg || data?.message || data?.error_description || `Auth error ${res.status}`);
  return data;
}
__name(authAdmin, "authAdmin");
async function caller(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: auth }
  });
  if (!res.ok) return null;
  const user = await res.json();
  const rows = await rest(env, `profiles?id=eq.${user.id}&select=*`);
  return rows?.[0] || null;
}
__name(caller, "caller");
async function requireSuperAdmin(request, env) {
  const me = await caller(request, env);
  if (!me || !me.active || me.role !== "super_admin") return [null, fail("Only Super Admin can do this.", 403)];
  return [me, null];
}
__name(requireSuperAdmin, "requireSuperAdmin");
function validateNewUser({ username, full_name, password, role, team }, { allowRole = true } = {}) {
  username = String(username || "").trim().toLowerCase();
  full_name = String(full_name || "").trim();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return [null, "Username should be 3 to 30 letters, numbers, dot, dash or underscore."];
  if (full_name.length < 2) return [null, "Enter the full name."];
  if (String(password || "").length < 8) return [null, "Password should be at least 8 characters."];
  role = allowRole ? role || "member" : "super_admin";
  if (!["super_admin", "member"].includes(role)) return [null, "Role should be Super Admin or member."];
  if (role === "member" && !TEAMS.includes(team)) return [null, "Pick a team."];
  if (role === "super_admin") team = null;
  return [{ username, full_name, password: String(password), role, team }, null];
}
__name(validateNewUser, "validateNewUser");
async function createUser(env, u, createdBy = null) {
  const authUser = await authAdmin(env, "users", {
    method: "POST",
    body: {
      email: usernameToEmail(u.username),
      password: u.password,
      email_confirm: true,
      user_metadata: { username: u.username, full_name: u.full_name }
    }
  });
  try {
    const rows = await rest(env, "profiles", {
      method: "POST",
      prefer: "return=representation",
      body: { id: authUser.id, username: u.username, full_name: u.full_name, role: u.role, team: u.team, created_by: createdBy }
    });
    return rows[0];
  } catch (e) {
    await authAdmin(env, `users/${authUser.id}`, { method: "DELETE" }).catch(() => {
    });
    throw e;
  }
}
__name(createUser, "createUser");

// src/api/setup.js
async function setupNeeded(env) {
  const rows = await rest(env, "profiles?select=id&limit=1");
  return rows.length === 0;
}
__name(setupNeeded, "setupNeeded");
async function onRequestGet({ env }) {
  const bad = checkEnv(env);
  if (bad) return bad;
  try {
    return json({ needed: await setupNeeded(env) });
  } catch (e) {
    return fail(`Could not reach the database. Has the SQL setup been run? (${e.message})`, 500);
  }
}
__name(onRequestGet, "onRequestGet");
async function onRequestPost({ request, env }) {
  const bad = checkEnv(env);
  if (bad) return bad;
  try {
    if (!await setupNeeded(env)) return fail("Setup is already done. Log in instead.", 409);
    const [u, err] = validateNewUser(await request.json(), { allowRole: false });
    if (err) return fail(err);
    const profile = await createUser(env, u);
    return json({ ok: true, username: profile.username });
  } catch (e) {
    return fail(e.message, 500);
  }
}
__name(onRequestPost, "onRequestPost");

// src/api/users.js
var users_exports = {};
__export(users_exports, {
  onRequestPatch: () => onRequestPatch,
  onRequestPost: () => onRequestPost2
});
async function onRequestPost2({ request, env }) {
  const bad = checkEnv(env);
  if (bad) return bad;
  const [me, denied] = await requireSuperAdmin(request, env);
  if (denied) return denied;
  try {
    const [u, err] = validateNewUser(await request.json());
    if (err) return fail(err);
    const taken = await rest(env, `profiles?username=eq.${encodeURIComponent(u.username)}&select=id`);
    if (taken.length) return fail("That username is taken.", 409);
    const profile = await createUser(env, u, me.id);
    return json({ ok: true, user: profile });
  } catch (e) {
    return fail(e.message, 500);
  }
}
__name(onRequestPost2, "onRequestPost");
async function onRequestPatch({ request, env }) {
  const bad = checkEnv(env);
  if (bad) return bad;
  const [me, denied] = await requireSuperAdmin(request, env);
  if (denied) return denied;
  try {
    const b = await request.json();
    if (!b.id) return fail("Missing user.");
    if (b.id === me.id && (b.active === false || b.role === "member")) return fail("You cannot deactivate or demote yourself.");
    const patch = {};
    if (b.full_name !== void 0) {
      if (String(b.full_name).trim().length < 2) return fail("Enter the full name.");
      patch.full_name = String(b.full_name).trim();
    }
    if (b.role !== void 0) {
      if (!["super_admin", "member"].includes(b.role)) return fail("Role should be Super Admin or member.");
      patch.role = b.role;
      if (b.role === "super_admin") patch.team = null;
    }
    if (b.team !== void 0 && patch.role !== "super_admin") {
      if (!TEAMS.includes(b.team)) return fail("Pick a team.");
      patch.team = b.team;
    }
    if (b.active !== void 0) patch.active = !!b.active;
    const authPatch = {};
    if (b.password !== void 0) {
      if (String(b.password).length < 8) return fail("Password should be at least 8 characters.");
      authPatch.password = String(b.password);
    }
    if (b.active !== void 0) authPatch.ban_duration = b.active ? "none" : "876000h";
    if (Object.keys(authPatch).length) await authAdmin(env, `users/${b.id}`, { method: "PUT", body: authPatch });
    let user = null;
    if (Object.keys(patch).length) {
      const rows = await rest(env, `profiles?id=eq.${b.id}`, { method: "PATCH", prefer: "return=representation", body: patch });
      user = rows[0];
    }
    return json({ ok: true, user });
  } catch (e) {
    return fail(e.message, 500);
  }
}
__name(onRequestPatch, "onRequestPatch");

// src/api/vahan.js
var vahan_exports = {};
__export(vahan_exports, {
  onRequestGet: () => onRequestGet2
});
var day = /* @__PURE__ */ __name((offsetDays) => {
  const d = new Date(Date.now() + offsetDays * 864e5);
  return d.toISOString().slice(0, 10);
}, "day");
async function onRequestGet2({ request }) {
  const rc = (new URL(request.url).searchParams.get("rc") || "").toUpperCase().replace(/[\s-]/g, "");
  if (!/^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/.test(rc)) return fail("Enter a valid truck number, for example PB10AB1234.");
  await new Promise((r) => setTimeout(r, 600));
  const last = Number(rc.slice(-1));
  const fetched_at = (/* @__PURE__ */ new Date()).toISOString();
  if (last === 9) {
    return json({ rc, status: "no_record", message: "Vahan returned no record. Verify by hand with a note.", fetched_at });
  }
  const owners = ["Gurpreet Singh Transport", "Sharma Roadlines", "Rajput Carriers", "Balaji Logistics", "Shree Ganesh Transport", "Malwa Goods Carrier", "Jai Hind Roadways"];
  const ok = /* @__PURE__ */ __name((name, validTill) => ({ name, status: "valid", valid_till: validTill }), "ok");
  const checks = [
    { ...ok("RC", day(3650)), owner: owners[last % owners.length] },
    ok("Fitness", day(220)),
    last === 8 ? { name: "Insurance", status: "expired", valid_till: day(-12) } : ok("Insurance", day(160)),
    ok("PUCC", day(95)),
    ok("National permit", day(400)),
    ok("Road tax", day(300))
  ];
  return json({
    rc,
    status: last === 8 || last === 0 ? "failed" : "ok",
    body_type: last === 0 ? "Open body" : "Container (closed body)",
    body_type_matches: last !== 0,
    gross_vehicle_weight_kg: [16200, 18500, 25e3, 28e3, 31e3, 35e3, 4e4, 49e3, 55e3, 18500][last],
    checks,
    fetched_at
  });
}
__name(onRequestGet2, "onRequestGet");

// src/api/sarathi.js
var sarathi_exports = {};
__export(sarathi_exports, {
  onRequestGet: () => onRequestGet3
});
var day2 = /* @__PURE__ */ __name((offsetDays) => new Date(Date.now() + offsetDays * 864e5).toISOString().slice(0, 10), "day");
async function onRequestGet3({ request }) {
  const q = new URL(request.url).searchParams;
  const dl = (q.get("dl") || "").toUpperCase().replace(/[\s-]/g, "");
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{6,14}$/.test(dl)) return fail("Enter a valid DL number, for example PB1020190012345.");
  await new Promise((r) => setTimeout(r, 600));
  const last = Number(dl.slice(-1));
  const fetched_at = (/* @__PURE__ */ new Date()).toISOString();
  if (last === 0) return json({ dl, status: "no_record", message: "Sarathi returned no record. Verify by hand with a note.", fetched_at });
  const names = ["Harpreet Singh", "Ramesh Kumar", "Sukhwinder Singh", "Mohd. Arif", "Rajesh Yadav", "Baldev Raj", "Manoj Gurjar", "Kuldeep Singh", "Anil Meena"];
  const expired = last === 8;
  const classFits = last !== 9;
  return json({
    dl,
    status: expired || !classFits ? "failed" : "ok",
    name: names[last - 1],
    dob: q.get("dob") || null,
    licence_class: classFits ? "TRANS (HGMV)" : "LMV",
    valid_till: expired ? day2(-40) : day2(900),
    dl_status: expired ? "expired" : "active",
    class_fits_truck: classFits,
    fetched_at
  });
}
__name(onRequestGet3, "onRequestGet");

// src/worker.js
var ROUTES = { "/api/setup": setup_exports, "/api/users": users_exports, "/api/vahan": vahan_exports, "/api/sarathi": sarathi_exports };
var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const mod = ROUTES[url.pathname.replace(/\/$/, "")];
    if (mod) {
      const m = request.method.toUpperCase();
      const handler = mod["onRequest" + m.charAt(0) + m.slice(1).toLowerCase()] || mod.onRequest;
      if (!handler) return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { "content-type": "application/json" } });
      try {
        return await handler({ request, env, ctx });
      } catch (e) {
        return new Response(JSON.stringify({ error: e.message || "Server error" }), { status: 500, headers: { "content-type": "application/json" } });
      }
    }
    if (url.pathname.startsWith("/api/")) {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: { "content-type": "application/json" } });
    }
    return env.ASSETS.fetch(request);
  }
};

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-bptNWv/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-bptNWv/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
