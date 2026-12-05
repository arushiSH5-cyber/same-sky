// Public entry for the relay: /bus (WebSocket), /homes.json, /health, /card (postcard upload), /c/<id> (postcard page)
// → the Durable Object in the same-sky-relay Worker.
// The site's own pages may always connect; ALLOWED_ORIGINS (other sites) is set as a Pages secret, not in this repo.
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url), origin = request.headers.get('origin');
  const isCard = url.pathname.startsWith('/c/');
  if (!['/bus', '/homes.json', '/health', '/card'].includes(url.pathname) && !isCard) return next();
  if (!isCard) {   // phones opening a postcard come from anywhere; everything else only from our pages
    const ok = !origin || origin === url.origin || (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).includes(origin);
    if (!ok) return new Response('origin not allowed', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin || '*', 'access-control-allow-methods': 'POST, GET', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    if (url.pathname === '/card' && !origin) return new Response('origin required', { status: 403 });
  }
  const room = isCard || url.pathname === '/card' ? 'postcards' : (url.searchParams.get('room') || 'show').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'show';
  return env.ROOM.get(env.ROOM.idFromName(room)).fetch(request);
}
