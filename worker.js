// Serves /sitemap.xml with explicit, uncached XML headers and fixes the
// trailing-slash variant (/sitemap.xml/ -> /sitemap.xml). Everything else is
// served by the static assets exactly as before.
//
// POST /api/notify captures launch-list emails into the optional NOTIFY KV
// binding (see README, "Email launch list (KV)"). Without the binding it
// answers 503 and the site still works.

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SOURCE_RE = /^[a-z0-9-]+$/;

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

async function handleNotify(request, env) {
  if (request.method !== 'POST') {
    return json(405, { ok: false, error: 'Method not allowed' });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json(400, { ok: false, error: 'Invalid JSON' });
  }
  if (payload === null || typeof payload !== 'object') {
    return json(400, { ok: false, error: 'Invalid JSON' });
  }

  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return json(400, { ok: false, error: 'Enter a valid email address' });
  }

  let source = 'unknown';
  const rawSource = payload.source;
  if (rawSource !== undefined && rawSource !== null && String(rawSource).trim() !== '') {
    if (typeof rawSource !== 'string') {
      return json(400, { ok: false, error: 'Invalid source' });
    }
    source = rawSource.trim();
    if (source.length > 64 || !SOURCE_RE.test(source)) {
      return json(400, { ok: false, error: 'Invalid source' });
    }
  }

  if (env.NOTIFY === undefined) {
    return json(503, { ok: false, error: 'Email signup is not configured yet' });
  }

  const key = source + ':' + email.toLowerCase();
  try {
    const existing = await env.NOTIFY.get(key);
    if (existing !== null) {
      return json(200, { ok: true, already: true });
    }
    await env.NOTIFY.put(
      key,
      JSON.stringify({ email: email.toLowerCase(), source, createdAt: new Date().toISOString() })
    );
  } catch {
    return json(500, { ok: false, error: 'Could not save your email, please try again' });
  }

  return json(200, { ok: true });
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (url.pathname === '/api/notify') {
        // Kept out of the outer catch so a failure here never falls through
        // to the static-assets catch-all.
        try {
          return await handleNotify(request, env);
        } catch {
          return json(500, { ok: false, error: 'Could not save your email, please try again' });
        }
      }
      if (url.pathname === '/sitemap.xml/') {
        url.pathname = '/sitemap.xml';
        return Response.redirect(url.toString(), 308);
      }
      if (url.pathname === '/sitemap.xml') {
        const res = await env.ASSETS.fetch(request);
        const h = new Headers(res.headers);
        h.set('content-type', 'application/xml; charset=utf-8');
        h.set('cache-control', 'no-store');
        return new Response(res.body, { status: 200, headers: h });
      }
      return env.ASSETS.fetch(request);
    } catch (e) {
      return env.ASSETS.fetch(request);
    }
  },
};
