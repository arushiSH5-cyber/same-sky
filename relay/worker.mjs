// Same Sky cloud relay (Cloudflare Worker + one Durable Object), the online twin of server.mjs.
// wss://<worker>/bus?room=show  relays bus messages between screens on different computers and networks,
// saves every added home (SQLite inside the Durable Object) and sends them all to any screen that joins.
// GET /homes.json?room=show lists saved homes · GET /health?room=show says how many homes and screens.
// A new room name (?room=show2) is a fresh, empty planet.
import { DurableObject } from 'cloudflare:workers';

const MAX_HOMES = 3000, MAX_MSG = 16 * 1024;
const cors = origin => ({ 'access-control-allow-origin': origin || '*', 'cache-control': 'no-store' });
const allowed = (env, origin) => !origin || (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).some(a => origin === a || (a.startsWith('*.') && origin.endsWith(a.slice(1))));

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('origin');
    if (!['/bus', '/homes.json', '/health'].includes(url.pathname)) return new Response('Same Sky relay', { headers: cors() });
    if (!allowed(env, origin)) return new Response('origin not allowed', { status: 403 });
    const room = (url.searchParams.get('room') || 'show').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'show';
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS homes (id TEXT PRIMARY KEY, o TEXT NOT NULL, t INTEGER NOT NULL)');
  }
  homes() { return this.ctx.storage.sql.exec('SELECT o FROM homes ORDER BY t').toArray().map(r => JSON.parse(r.o)); }
  async fetch(req) {
    const url = new URL(req.url), origin = req.headers.get('origin');
    if (url.pathname === '/homes.json') return Response.json(this.homes(), { headers: cors(origin) });
    if (url.pathname === '/health') return new Response(`ok · ${this.homes().length} homes · ${this.ctx.getWebSockets().length} screens`, { headers: cors(origin) });
    if (req.headers.get('upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);   // hibernation API: the object can sleep while screens stay connected
    server.send(JSON.stringify({ type: 'sync', homes: this.homes() }));
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MSG) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.type !== 'string' || !m.mid || m.type === 'sync') return;
    if (m.type === 'add') {
      const o = m.o; if (!o || typeof o.id !== 'string' || o.demo) return;
      o.q = String(o.q || '').slice(0, 120);
      const n = this.ctx.storage.sql.exec('SELECT COUNT(*) AS n FROM homes').one().n;
      if (n < MAX_HOMES) this.ctx.storage.sql.exec('INSERT OR IGNORE INTO homes (id, o, t) VALUES (?, ?, ?)', o.id.slice(0, 40), JSON.stringify(o), Date.now());
      raw = JSON.stringify(m);
    }
    if ((m.type === 'dish' || m.type === 'lantern') && typeof m.id === 'string') {
      const row = this.ctx.storage.sql.exec('SELECT o FROM homes WHERE id = ?', m.id).toArray()[0];
      if (row) { const o = JSON.parse(row.o); if (m.type === 'dish') o.dish = String(m.dish || '').slice(0, 30); else o.lantern = 1; this.ctx.storage.sql.exec('UPDATE homes SET o = ? WHERE id = ?', JSON.stringify(o), m.id); }
    }
    for (const c of this.ctx.getWebSockets()) if (c !== ws) try { c.send(raw); } catch {}
  }
  webSocketClose(ws, code) { try { ws.close(code, 'bye'); } catch {} }
  webSocketError(ws) { try { ws.close(1011, 'error'); } catch {} }
}
