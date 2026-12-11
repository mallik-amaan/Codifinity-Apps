// Serves /sitemap.xml with explicit, uncached XML headers and fixes the
// trailing-slash variant (/sitemap.xml/ -> /sitemap.xml). Everything else is
// served by the static assets exactly as before.
export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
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
