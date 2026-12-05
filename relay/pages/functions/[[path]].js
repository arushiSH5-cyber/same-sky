// Public entry for the relay: /bus (WebSocket), /homes.json, /health → the Durable Object in the same-sky-relay Worker.
// ALLOWED_ORIGINS (which pages may connect) is set as a Pages secret, not in this repo.
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (!['/bus', '/homes.json', '/health'].includes(url.pathname)) return next();
  const ok = !origin || (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).includes(origin);
  if (!ok) return new Response('origin not allowed', { status: 403 });
  const room = (url.searchParams.get('room') || 'show').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'show';
  return env.ROOM.get(env.ROOM.idFromName(room)).fetch(request);
}
