// Same Sky show server: serves dist/index.html, relays the bus over a WebSocket at /bus,
// and saves every added home to data/homes.json so any screen that joins or reloads gets them all.
//   npm start                 build + run (port 8780)
//   PORT=9000 npm start       another port
//   node server.mjs --fresh   start with an empty planet (moves the old file to data/homes-<time>.json)
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { cardPage } from './relay/card-page.mjs';
import { join, extname, normalize } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const DIST = join(ROOT, 'dist'), DATA = process.env.SAMESKY_DATA || join(ROOT, 'data'), FILE = join(DATA, 'homes.json');
const PORT = Number(process.env.PORT) || 8780;
mkdirSync(DATA, { recursive: true }); const CARDS = join(DATA, 'cards'); mkdirSync(CARDS, { recursive: true });
if (process.argv.includes('--fresh') && existsSync(FILE)) renameSync(FILE, join(DATA, `homes-${Date.now()}.json`));

let homes = [];
try { if (existsSync(FILE)) homes = JSON.parse(readFileSync(FILE, 'utf8')); } catch (e) { console.error('could not read', FILE, e.message); }
if (!Array.isArray(homes)) homes = [];
let saveT = null;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { writeFileSync(FILE + '.tmp', JSON.stringify(homes, null, 1)); renameSync(FILE + '.tmp', FILE); } catch (e) { console.error('save failed', e.message); } }, 150); };

const lanIp = () => Object.values(networkInterfaces()).flat().find(i => i && i.family === 'IPv4' && !i.internal)?.address || 'localhost';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/homes.json') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify(homes)); }
  if (url.pathname === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end(`ok · ${homes.length} homes · ${wss.clients.size} screens`); }
  // take-home postcards (used when there is no online relay): phones on the same Wi-Fi open http://<laptop-ip>:PORT/c/<id>
  if (url.pathname === '/card' && req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' }); return res.end(); }
  if (url.pathname === '/card' && req.method === 'POST') {
    const parts = []; let n = 0;
    req.on('data', d => { n += d.length; if (n < 1800000) parts.push(d); });
    req.on('end', () => { const buf = Buffer.concat(parts); if (n > 1800000 || buf.length < 1000 || buf[0] !== 0xff || buf[1] !== 0xd8) { res.writeHead(400); return res.end('not a postcard'); }
      const id = [...randomBytes(9)].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); writeFileSync(join(CARDS, id + '.jpg'), buf);
      res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); res.end(JSON.stringify({ id })); });
    return;
  }
  const cm = url.pathname.match(/^\/c\/([a-z0-9]{6,20})(\.jpg)?$/);
  if (cm) { const f = join(CARDS, cm[1] + '.jpg'); if (!existsSync(f)) { res.writeHead(404); return res.end('This postcard is not here.'); }
    if (cm[2]) { res.writeHead(200, { 'content-type': 'image/jpeg' }); return res.end(readFileSync(f)); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(cardPage(cm[1])); }
  let p = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const f = normalize(join(DIST, p));
  if (!f.startsWith(DIST) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end('not found'); }
  let body = readFileSync(f);
  if (extname(f) === '.html') body = body.toString().replace('<head>', `<head><script>window.SAMESKY_RELAY=1;window.SAMESKY_LAN=${JSON.stringify(`http://${lanIp()}:${PORT}`)}</script>`);
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(body);
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
server.on('upgrade', (req, sock, head) => {
  if (new URL(req.url, 'http://x').pathname !== '/bus') return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => wss.emit('connection', ws, req));
});
const recent = new Set(), recentQ = [];
wss.on('connection', (ws, req) => {
  ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; });
  ws.send(JSON.stringify({ type: 'sync', homes }));
  console.log(`screen joined (${req.socket.remoteAddress}) · ${wss.clients.size} connected`);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.type !== 'string' || !m.mid || recent.has(m.mid)) return;
    recent.add(m.mid); recentQ.push(m.mid); if (recentQ.length > 5000) recent.delete(recentQ.shift());
    if (m.type === 'add' && m.o && m.o.id && !m.o.demo && !homes.some(h => h.id === m.o.id)) { homes.push(m.o); save(); console.log(`home #${homes.length} · ${m.o.cont} · “${String(m.o.q || '').slice(0, 60)}”`); }
    if ((m.type === 'dish' || m.type === 'lantern') && m.id) { const h = homes.find(x => x.id === m.id); if (h) { if (m.type === 'dish') h.dish = m.dish; else h.lantern = 1; save(); } }
    const s = JSON.stringify(m);
    for (const c of wss.clients) if (c !== ws && c.readyState === 1) c.send(s);
  });
  ws.on('close', () => console.log(`screen left · ${wss.clients.size} connected`));
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch {} } }, 10000);

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  const ip = ips[0] || 'localhost';
  console.log(`\n  Same Sky is running · ${homes.length} saved homes · data in ${FILE}\n`);
  console.log(`  On THIS laptop (controller):   http://localhost:${PORT}/`);
  console.log(`  Big wall (other computer):     http://${ip}:${PORT}/?type=view`);
  console.log(`  Floor screen, river:           http://${ip}:${PORT}/?type=river`);
  console.log(`  Floor screen, table:           http://${ip}:${PORT}/?type=table`);
  console.log(`  Controller from another computer: http://${ip}:${PORT}/`);
  if (ips.length > 1) console.log(`  (other addresses for this laptop: ${ips.slice(1).join(', ')})`);
  console.log(`\n  Check it: http://${ip}:${PORT}/health\n`);
});
