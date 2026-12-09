// Cloudflare Worker entry: serves the static site from /public and routes /api/* to the handlers.
import * as setup from './api/setup.js';
import * as users from './api/users.js';
import * as vahan from './api/vahan.js';
import * as sarathi from './api/sarathi.js';

const ROUTES = { '/api/setup': setup, '/api/users': users, '/api/vahan': vahan, '/api/sarathi': sarathi };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const mod = ROUTES[url.pathname.replace(/\/$/, '')];
    if (mod) {
      const m = request.method.toUpperCase();
      const handler = mod['onRequest' + m.charAt(0) + m.slice(1).toLowerCase()] || mod.onRequest;
      if (!handler) return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { 'content-type': 'application/json' } });
      try {
        return await handler({ request, env, ctx });
      } catch (e) {
        return new Response(JSON.stringify({ error: e.message || 'Server error' }), { status: 500, headers: { 'content-type': 'application/json' } });
      }
    }
    if (url.pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
    }
    return env.ASSETS.fetch(request);
  },
};
