// Load test for the online relay: N screens join one room, one controller sends homes and walk updates,
// measures how fast every screen receives them. Uses a throwaway room.  node test/load.mjs <site url> [screens]
import WebSocket from 'ws';
const SITE = (process.argv[2] || 'http://localhost:8780').replace(/\/$/, ''), N = +(process.argv[3] || 40), ROOM = 'load' + Date.now();
const url = SITE.replace(/^http/, 'ws') + '/bus?room=' + ROOM;
const open = () => new Promise((res, rej) => { const w = new WebSocket(url); w.on('open', () => res(w)); w.on('error', rej); });
const screens = await Promise.all(Array.from({ length: N }, open)); const sender = await open();
const lat = []; let got = 0;
screens.forEach(w => w.on('message', d => { const m = JSON.parse(d); if (m.sentAt) { lat.push(Date.now() - m.sentAt); got++; } }));
const MSG = 60; const t0 = Date.now();
for (let i = 0; i < MSG; i++) {
  const add = i % 6 === 0;
  sender.send(JSON.stringify(add ? { type: 'add', mid: 'm' + i + ROOM, sentAt: Date.now(), o: { id: 'L' + i + ROOM.slice(-6), cont: 'EU', style: 'cottage', hue: 30, q: 'load test ' + i } }
    : { type: 'walk', mid: 'm' + i + ROOM, sentAt: Date.now(), p: [0, 1, 0], h: [0, 0, -1] }));
  await new Promise(r => setTimeout(r, 250));   // the controller sends walk updates 4 times a second
}
await new Promise(r => setTimeout(r, 3000));
lat.sort((a, b) => a - b);
console.log(`${N} screens, ${MSG} messages over ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`delivered ${got} / ${N * MSG} (${(100 * got / (N * MSG)).toFixed(1)}%)`);
console.log(`latency ms: median ${lat[lat.length >> 1]}, p95 ${lat[Math.floor(lat.length * .95)]}, max ${lat[lat.length - 1]}`);
const late = await open(); const sync = await new Promise(r => late.on('message', d => { const m = JSON.parse(d); if (m.type === 'sync') r(m); }));
console.log(`a screen joining afterwards got ${sync.homes.length} saved homes (expected ${Math.ceil(MSG / 6)})`);
[...screens, sender, late].forEach(w => w.close()); process.exit(0);
