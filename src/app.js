import * as THREE from 'three';
import qrcode from 'qrcode-generator';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';
import { SimplexNoise } from '../vendor/jsm/math/SimplexNoise.js';

const QS4 = new URLSearchParams(window.__GTQ || location.search), TYPE4 = (QS4.get('type') || QS4.get('view') || 'station').toLowerCase();
const FLOOR_MODE = ['table', 'river', 'pool1', 'pool2'].includes(TYPE4);
/* ============ utils ============ */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOutBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const R = mulberry32(20261204);

/* ============ data ============ */
const MOODS = {
  joy: { h: 44, label: 'joy' }, funny: { h: 20, label: 'funny' }, missing: { h: 214, label: 'missing you' },
  calm: { h: 168, label: 'calm' }, proud: { h: 276, label: 'proud' }, tender: { h: 338, label: 'tender' }
};
const ROOFS = ['a pitched roof', 'a dome', 'a water tower', 'a spire', 'a pagoda roof'];
const PROMPTS = ['What’s something someone you love always says?', 'What’s the funniest thing someone in your family ever said?', 'What advice from someone do you still follow?', 'What would you tell someone you miss, if they could hear you?', 'What did someone say that changed how you saw yourself?', 'What does home sound like?'];
const WHO = ['Mom', 'Dad', 'Nani', 'Dadi', 'Best friend', 'Sister', 'Brother', 'Grandpa', 'Coach', 'Roommate'];
const SEEDS = [
  { q: 'You belong here, exactly as you are.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Someone out there is proud of you today.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Eat well, laugh loud, call your people.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Be kind. It always comes back around.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'The world is kinder than the news says.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Save a seat for whoever comes next.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Your laugh makes rooms warmer.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Rest is not lazy. Rest is how we grow.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Share your food. It tastes better that way.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'You are not as alone as you feel.', from: '', d: 'near', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Every door here is open to you.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Different homes, same stars above us.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Dance badly. Dance often.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Be gentle with yourself tonight.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Strangers are just friends we haven’t fed yet.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Keep a light on for someone.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Your accent is a map of where you’ve been.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Plant something. Watch it grow with you.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Say thank you to the person who cooked.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'We all want the same thing: to come home to love.', from: '', d: 'far', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Kindness is a language everyone speaks.', from: '', d: 'mem', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Leave the world softer than you found it.', from: '', d: 'mem', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Celebrate the small wins too.', from: '', d: 'mem', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Sing, even if you forget the words.', from: '', d: 'mem', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Wherever you are, someone is thinking of you.', from: '', d: 'mem', mood: 'joy', floors: 1, roof: 0 },
  { q: 'Joy shared is joy doubled.', from: '', d: 'mem', mood: 'joy', floors: 1, roof: 0 }
];
const TOPICS = {
  food: ['eat', 'ate', 'food', 'cook', 'rajma', 'roti', 'chai', 'dinner', 'lunch', 'breakfast', 'dessert', 'hungry', 'kitchen', 'burnt', 'mango', 'green', 'cereal', 'maggi', 'smoky', 'flavor', 'khana', 'properly'],
  call: ['call', 'phone', 'text', 'visit', 'sunday', 'message'], music: ['music', 'song', 'sing', 'playlist', 'dance', 'band', 'laugh'],
  grow: ['grow', 'plant', 'taller', 'tree', 'spring', 'photos'], courage: ['proud', 'quit', 'try', 'best', 'strong', 'afraid', 'believe', 'accent', 'early', 'lost', 'scoreboard', 'exam', 'win'],
  home: ['home', 'house', 'room', 'quiet', 'back', 'come', 'table', 'miss'], care: ['jacket', 'weather', 'cold', 'blanket', 'gentle', 'breathe', 'safe', 'late']
};
const LEX = {
  joy: ['love', 'best', 'happy', 'dance', 'fun', 'laugh', 'trip', 'amazing', 'sing', 'party'],
  funny: ['lol', 'haha', 'again', 'ate', 'burnt', 'smoky', 'bro', 'cereal', 'pretend', 'mess', 'dog', 'wrong', 'big', 'important', 'things'],
  missing: ['miss', 'quiet', 'without', 'far', 'gone', 'wish', 'alone', 'back', 'sunday', 'wait'],
  calm: ['breathe', 'slow', 'okay', 'fine', 'rest', 'peace', 'sleep', 'gentle', 'relax'],
  proud: ['proud', 'quit', 'try', 'win', 'strong', 'believe', 'best', 'never', 'brave'],
  tender: ['eat', 'properly', 'blanket', 'safe', 'care', 'beta', 'kiddo', 'sweet', 'dinner', 'jacket', 'warm', 'first', 'love']
};
const AI_TELLS = ['tapestry', 'testament', 'unwavering', 'transcends', 'reach for the stars', 'embark', 'in the realm', 'journey of', 'boundless', 'cherish every moment', 'delve', 'resilience', 'a beacon'];
const wordsOf = t => (t.toLowerCase().match(/[a-z’']+/g) || []);
function topicsOf(t) { const w = wordsOf(t), s = new Set(); for (const k in TOPICS) for (const x of TOPICS[k]) if (w.some(y => y.startsWith(x))) s.add(k); return s; }
function guessMood(t) { const w = wordsOf(t); let best = 'tender', bs = 0; for (const k in LEX) { let s = 0; for (const x of LEX[k]) if (w.some(y => y.startsWith(x))) s++; if (s > bs) { bs = s; best = k; } } return best; }
const looksAI = t => { const l = t.toLowerCase(); return AI_TELLS.some(x => l.includes(x)); };
const distWord = { near: 'close by', far: 'across an ocean', mem: 'only in memory', NA: 'North America', SA: 'South America', EU: 'Europe', AF: 'Africa', AS: 'Asia', OC: 'Australia', AN: 'Antarctica' };

/* ============ styles ============ */
const hsl = (h, s, l) => new THREE.Color().setHSL(((h % 360) + 360) % 360 / 360, s, l);
const STYLES = {
  lantern: {
    name: 'Lantern River', desc: 'Sky lanterns rise and paper lanterns float on the sea', icon: '', sw: 'linear-gradient(135deg,#0e1838,#d0802c)', light: false,
    sky: ['#050a22', '#14234e', '#3c3a66'], fog: [0x141c3c, 60, 160], landLo: '#26382c', landHi: '#4b5a3c', sand: '#6a5a48', seabed: '#0c1430', ocean: '#1b2d5c', oceanOp: .93,
    hemi: ['#7482c4', '#2a1a10', 1.2], sun: ['#ffd9a0', 1.1], body: h => hsl(26, .32, .25), roof: h => hsl(222, .16, .2), trim: h => hsl(18, .38, .16),
    win: '#ffad48', winI: 1.7, heroI: 2.8, bloom: [.44, .38, .46], stars: true, flat: true, terrace: 0, edges: false, tree: '#21402e', trunk: '#3a2a22', trees: ['cone', 'cone', 'ball'],
    leaf: ['#21402e', '#2a4a34'], exposure: .97, glow: '#e0903a', island: '#2a2438', linkLantern: true, linkCols: [0xff5a3c, 0xffa03c, 0xffd27a],
    props: { skyLanterns: 70, riverLanterns: 110, garland: true, moon: { c: '#ffe9c0', r: 2.4, p: [-36, 26, -52] } }
  },
  sakura: {
    name: 'Sakura Dusk', desc: 'Violet twilight, cherry blossoms and a crescent moon', icon: '', sw: 'linear-gradient(135deg,#1c1030,#c0507a)', light: false,
    sky: ['#0a0720', '#3a1a4c', '#b04a70'], fog: [0x2a1530, 60, 160], landLo: '#2c2a3e', landHi: '#4e3c56', sand: '#6a4a5c', seabed: '#120c22', ocean: '#2a1e4c', oceanOp: .93,
    hemi: ['#a080d0', '#200c20', 1.1], sun: ['#ffc6d8', 1.0], body: h => hsl(272, .16, .22), roof: h => hsl(262, .2, .14), trim: h => hsl(330, .25, .18),
    win: '#ffb06a', winI: 1.9, heroI: 3.2, bloom: [.5, .4, .42], stars: true, flat: true, terrace: 0, edges: false, tree: '#f4a0c4', trunk: '#3a2430', trees: ['ball', 'ball', 'cone'],
    leaf: ['#f49ac0', '#ffc6dc', '#e27aa8', '#2c3a3c'], exposure: 1.05, glow: '#d0508a', island: '#30203e', linkLantern: true, linkCols: [0xff8fb8, 0xffc070, 0xffe2f0],
    props: { skyLanterns: 45, crescent: { p: [30, 24, -50] } }
  },
  origami: {
    name: 'Origami Moon', desc: 'Paper cranes, paper boats and a giant paper moon', icon: '', sw: 'linear-gradient(135deg,#26386a,#e8d8a8)', light: false,
    sky: ['#17214a', '#33467c', '#7c7cae'], fog: [0x2a3462, 70, 170], landLo: '#7c8c6c', landHi: '#c2bfa0', sand: '#dccaa2', seabed: '#2a3a5a', ocean: '#4a6c90', oceanOp: .96,
    hemi: ['#c8d0ff', '#3a3040', 1.5], sun: ['#fff0d0', 1.6], body: h => hsl(h, .3, .74), roof: h => hsl(h, .36, .48), trim: h => hsl(h, .2, .6),
    win: '#ffc870', winI: 1.9, heroI: 3.2, bloom: [.6, .45, .45], stars: true, flat: true, terrace: 5, edges: true, tree: '#7fa070', trunk: '#8a6a50', trees: ['cone', 'ball'],
    leaf: ['#7fa070', '#a2b47c', '#c9b98a'], exposure: 1.0, glow: '#c9b06a', island: '#b8a888', linkLantern: false, linkCols: [0xffe0a0, 0xfff4dc, 0xffc8a0],
    props: { cranes: 24, boats: 18, hangStars: 18, bigMoon: { p: [46, 6, -70], r: 8 }, paperClouds: 8 }
  },
  pastel: {
    name: 'Pastel Paper', desc: 'Layered paper-cut hills in mint, peach and cream', icon: '', sw: 'linear-gradient(135deg,#bfe3df,#f6c8b0)', light: true,
    sky: ['#a9d8d6', '#e6eedd', '#f6d8c4'], fog: [0xe9eadb, 80, 220], landLo: '#a7cfa4', landHi: '#ecdcb6', sand: '#f3e3c8', seabed: '#86b8c8', ocean: '#9ccfdc', oceanOp: .97,
    hemi: ['#fff8ec', '#9a8a7a', 1.6], sun: ['#fff2dc', 2.0], body: h => hsl(h, .45, .84), roof: h => hsl(h, .5, .64), trim: h => hsl(h, .3, .74),
    win: '#ffab4a', winI: 1.6, heroI: 2.8, bloom: [.35, .4, .96], stars: false, flat: true, terrace: 6, edges: true, tree: '#9cc79a', trunk: '#b08a6a', trees: ['ball', 'cone'],
    leaf: ['#f4b8c4', '#fde3cf', '#9cc79a', '#cfe3b8'], exposure: 1.0, glow: '#f0a080', island: '#e6d2b6', linkLantern: false, linkCols: [0xffb0a0, 0xa0d8e8, 0xffe0a0],
    props: { paperClouds: 10, boats: 10, balloons: 3, planes: 4 }
  },
  cotton: {
    name: 'Cotton Candy', desc: 'Soft pink sky, puffy clouds hugging a round little world', icon: '', sw: 'linear-gradient(135deg,#c9b3d6,#f6c6cc)', light: true,
    sky: ['#bba6d2', '#dcc0d8', '#f2cfc8'], fog: [0xe2c8dc, 80, 220], landLo: '#a9cc9a', landHi: '#dbb6d2', sand: '#f0dcc8', seabed: '#a8c0d8', ocean: '#b6d2ea', oceanOp: .96,
    hemi: ['#fff0f6', '#a08aa0', 1.6], sun: ['#fff0e6', 1.9], body: h => hsl(h, .3, .9), roof: h => hsl(h, .45, .7), trim: h => hsl(h, .25, .8),
    win: '#ffc06a', winI: 1.6, heroI: 2.8, bloom: [.35, .45, .95], stars: false, flat: false, terrace: 0, edges: false, tree: '#f2b6cc', trunk: '#9a7a6a', trees: ['ball'],
    leaf: ['#f6c2d6', '#fff0f4', '#d07a62', '#b9d39a'], exposure: 1.0, glow: '#e8a0c8', island: '#e6c8d8', linkLantern: false, linkCols: [0xffb6d0, 0xfff0a8, 0xc6e6ff],
    props: { cotton: 16, windmills: 6, balloons: 2 }
  },
  cosmic: {
    name: 'Cosmic Clay', desc: 'A clay world floating in space with ringed planets', icon: '', sw: 'linear-gradient(135deg,#05060e,#c98a5a)', light: false,
    sky: ['#04050c', '#0c1230', '#1c2650'], fog: [0x0a0e20, 90, 240], landLo: '#c9a27a', landHi: '#ead6b4', sand: '#e8d6b8', seabed: '#1e3a6a', ocean: '#2d528e', oceanOp: .97,
    hemi: ['#9aa8e0', '#2a1c14', 1.2], sun: ['#ffe6c8', 1.8], body: h => hsl(h, .38, .74), roof: h => hsl(h, .5, .5), trim: h => hsl(h, .25, .62),
    win: '#ffd27a', winI: 1.9, heroI: 3.2, bloom: [.7, .45, .35], stars: true, flat: true, terrace: 0, edges: false, tree: '#7a9a6a', trunk: '#8a6a50', trees: ['cone', 'ball'],
    leaf: ['#8aa070', '#c79a6a', '#6a8a6a'], exposure: 1.0, glow: '#6a7ad0', island: '#b08a6a', linkLantern: false, linkCols: [0x8fd3ff, 0xffd27a, 0xd7a8ff],
    props: { planets: true }
  }
};
let style = STYLES.lantern;

/* ============ renderer ============ */
const wall = $('#wall'), canvas = $('#cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 3.5, .1, 900);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 256), 1, .5, .2);
composer.addPass(bloom); composer.addPass(new OutputPass());
let W = 2, H = 2;
/* ---- projector performance: cap render pixels on very wide screens, auto-lower quality step by step if fps stays low ----
   ?fps=1 shows a counter · ?q=0..5 starts at a quality level · ?auto=0 turns the auto-lowering off · ?maxpx=8 caps render size in megapixels */
const PERF = { level: 0, bloomScale: 1, walkerFrac: 1, lanternFrac: 1, prScale: 1, pr: 1, fps: 0, ms: 0, skipUntil: performance.now() + 6000, frames: 0, t0: performance.now(), low: 0, log: [],
  maxPx: (parseFloat(QS4.get('maxpx')) || 8.3) * 1e6, auto: QS4.get('auto') !== '0' };
const QLEVELS = [
  { bloomScale: 1, walkerFrac: 1, lanternFrac: 1, prScale: 1 },
  { bloomScale: .5, walkerFrac: 1, lanternFrac: 1, prScale: 1 },     // 1: softer, cheaper bloom
  { bloomScale: .5, walkerFrac: .5, lanternFrac: 1, prScale: 1 },    // 2: half the walking people
  { bloomScale: .5, walkerFrac: .5, lanternFrac: .5, prScale: 1 },   // 3: half the floating lanterns
  { bloomScale: .4, walkerFrac: .5, lanternFrac: .5, prScale: .85 }, // 4: slightly fewer pixels
  { bloomScale: .33, walkerFrac: .35, lanternFrac: .4, prScale: .72 } // 5: lowest (still the same world)
];
function setQuality(l) { l = Math.max(0, Math.min(QLEVELS.length - 1, l | 0)); PERF.level = l; Object.assign(PERF, QLEVELS[l]); PERF.log.push({ t: Math.round(performance.now() / 1000), level: l, fps: PERF.fps }); resize(); }
function perfTick(now, frameMs) {
  PERF.frames++; PERF.ms = PERF.ms ? PERF.ms * .9 + frameMs * .1 : frameMs;
  const span = now - PERF.t0; if (span < 2000) return;
  PERF.fps = Math.round(PERF.frames * 1000 / span); PERF.frames = 0; PERF.t0 = now;
  if (PERF_HUD) PERF_HUD.textContent = `${PERF.fps} fps · ${PERF.ms.toFixed(1)} ms · ${Math.round(W * PERF.pr)}×${Math.round(H * PERF.pr)} · quality ${PERF.level}/${QLEVELS.length - 1}`;
  if (!PERF.auto || document.hidden || now < PERF.skipUntil) { PERF.low = 0; return; }
  if (PERF.fps < 40) { if (++PERF.low >= 2 && PERF.level < QLEVELS.length - 1) { PERF.low = 0; setQuality(PERF.level + 1); PERF.skipUntil = now + 2500; } } else PERF.low = 0;
}
let PERF_HUD = null;
if (QS4.get('fps') === '1') { PERF_HUD = document.createElement('div'); PERF_HUD.id = 'fpshud'; PERF_HUD.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:999;font:600 13px/1.2 ui-monospace,Menlo,monospace;color:#fff;background:rgba(10,12,30,.72);padding:6px 10px;border-radius:8px;pointer-events:none'; PERF_HUD.textContent = 'measuring…'; document.body.appendChild(PERF_HUD); }
function resize() { const r = wall.getBoundingClientRect(); W = Math.max(2, r.width | 0); H = Math.max(2, r.height | 0);
  PERF.pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(PERF.maxPx / (W * H))) * PERF.prScale; renderer.setPixelRatio(PERF.pr); composer.setPixelRatio(PERF.pr);
  renderer.setSize(W, H, false); composer.setSize(W, H); bloom.setSize(Math.max(2, Math.round(W * PERF.pr * PERF.bloomScale)), Math.max(2, Math.round(H * PERF.pr * PERF.bloomScale))); camera.aspect = W / H; camera.updateProjectionMatrix(); if (window.__skyRebuild) window.__skyRebuild(); }
new ResizeObserver(resize).observe(wall);

/* ============ textures ============ */
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const GLOW = glowTex();

/* ============ planet math ============ */
const RAD = 10;
const noise = new SimplexNoise({ random: mulberry32(11) });
const A = V3(0, 1, .42).normalize();                 // home continent faces the camera
const B = V3(.2, -1, -.35).normalize();               // the other side of the world
const D_FOCUS = V3(0, 1, .5).normalize();             // where a focused house is turned to
// seven continents, drawn in the same cosy low-poly style
const llDir = (lat, lon) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return V3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)); };
const CONT = {
  NA: { name: 'North America', d: llDir(38, -102), r: .6 }, SA: { name: 'South America', d: llDir(-22, -62), r: .52 }, EU: { name: 'Europe', d: llDir(50, 12), r: .44 },
  AF: { name: 'Africa', d: llDir(0, 22), r: .56 }, AS: { name: 'Asia', d: llDir(36, 96), r: .64 }, OC: { name: 'Australia', d: llDir(-26, 142), r: .48 }, AN: { name: 'Antarctica', d: llDir(-64, 40), r: .48 }
};
const CONT_KEYS = Object.keys(CONT);
function contOf(d) { let best = null, bv = 9; for (const k of CONT_KEYS) { const v = Math.acos(clamp(d.dot(CONT[k].d), -1, 1)) / CONT[k].r; if (v < bv) { bv = v; best = k; } } return [best, bv]; }
function landF(d) {
  let m = 0; for (const k of CONT_KEYS) { const a = Math.acos(clamp(d.dot(CONT[k].d), -1, 1)) / CONT[k].r; m = Math.max(m, Math.exp(-a * a)); }
  return m + noise.noise3d(d.x * 1.7, d.y * 1.7, d.z * 1.7) * .24 + noise.noise3d(d.x * 4.2, d.y * 4.2, d.z * 4.2) * .07 - .42;
}
function surfR(d) { const f = landF(d); if (f <= 0) return RAD - .4 + f * .4; const T = style.terrace; return RAD + .14 + (T ? Math.ceil(f * T * 1.4) / (T * 1.4) : f) * 1.05; }

/* slots on the sphere */
const slots = {}, treeDirs = []; CONT_KEYS.forEach(k => slots[k] = []);
const allSlots = () => CONT_KEYS.flatMap(k => slots[k]);
(function makeSlots() {
  const N = 9000, cand = [];
  for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; const d = V3(Math.cos(th) * r, y, Math.sin(th) * r); const f = landF(d); if (f > .07) cand.push({ d, f }); }
  const rr = mulberry32(5); cand.sort(() => rr() - .5);
  const chosen = [];
  for (const c of cand) {
    const [kind, v] = contOf(c.d); if (v > 1.0 || c.f < .12) continue;
    if (chosen.some(o => o.angleTo(c.d) < .112)) continue;
    chosen.push(c.d); slots[kind].push({ d: c.d, used: null, ang: v });
  }
  for (const c of cand) { if (treeDirs.length > 260) break; if (chosen.some(o => o.angleTo(c.d) < .09)) continue; if (treeDirs.some(o => o.angleTo(c.d) < .07)) continue; treeDirs.push(c.d); }
  CONT_KEYS.forEach(k => slots[k].sort((a, b) => a.ang - b.ang));
})();

/* ============ state ============ */
const S = {
  t: 0, homes: [], links: [], stars: [], idn: 1, words: 0, shownWords: 0,
  you: null, plane: null, speaking: false, finale: false, auto: false,
  mode: 'planet', focus: null, focusPair: null, spinVel: .04, pitchVel: 0, zoom: 1, insideYaw: 0, hum: 0, humT0: -9,
  echo: null, nextEcho: 4, capture: null
};
function makeHome(o, d, place) {
  const m = MOODS[o.mood] || MOODS.tender;
  const h = Object.assign({
    id: S.idn++, q: o.q, from: o.from, d, mood: o.mood, floors: o.floors || 2, roof: o.roof ?? 0, w: .78 + R() * .4,
    hue: m.h + (R() - .5) * 14, build: o.floors || 2, roofP: 1, lit: 1, litTarget: 1, human: true, topics: topicsOf(o.q || ''), words: wordsOf(o.q || '').length,
    isYou: false, glow: 1, boost: 0, phase: R() * 6.28, seed: R()
  }, place, o.extra || {});
  return h;
}
const memOrbit = i => ({ orbit: { r: 14.2 + R() * 2.8, y: 4.6 + R() * 5, a: i * 1.05 + R() * .5, sp: .035 + R() * .03 } });
function seed() {
  reservePlazas();
  const order = ['NA', 'AS', 'EU', 'AF', 'SA', 'OC', 'AS', 'NA', 'AF', 'EU', 'SA', 'AS', 'OC', 'NA', 'AF', 'AS', 'EU', 'SA', 'AN', 'AS'];
  let oi = 0; const take = k => { const fr = slots[k].filter(x => !x.used); return fr[Math.floor(fr.length * .25 * ((oi * 7) % 4) / 4)] || fr[0]; };
  SEEDS.filter(x => x.d !== 'mem').forEach(sd => { const k = order[oi++ % order.length]; const sl = take(k); if (!sl) return; const h = makeHome(sd, k, { slot: sl }); sl.used = h; S.homes.push(h); });
  SEEDS.filter(x => x.d === 'mem').forEach((sd, i) => S.homes.push(makeHome(sd, 'mem', memOrbit(i))));
  // the AI builds houses everywhere; they stay dark until a person lights one
  const rr = mulberry32(21);
  CONT_KEYS.forEach(k => { const fr = slots[k].filter(x => !x.used); const n = Math.min(fr.length, k === 'AN' ? 2 : 4); for (let i = 0; i < n; i++) { const sl = fr[Math.floor(i * fr.length / n)]; const h = makeHome({ q: '', from: '', mood: 'calm', floors: 1 + (rr() * 3 | 0), roof: rr() * 5 | 0, extra: { human: false, lit: 0, litTarget: 0 } }, k, { slot: sl }); sl.used = h; S.homes.push(h); } });
  dressHomes();
  S.words = S.homes.reduce((a, h) => a + (h.human ? h.words : 0), 0); S.shownWords = S.words;
}
/* ============ scene building ============ */
let world = null; // holds style-dependent objects
const planetG = new THREE.Group(), skyG = new THREE.Group(), fxG = new THREE.Group();
scene.add(planetG, skyG, fxG);
const pickables = [];
let hemi, sun, skyMat, stars, ocean, lanterns, clouds = [];

function edges(mesh) { if (!style.edges) return; const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), new THREE.LineBasicMaterial({ color: 0x5a3f30, transparent: true, opacity: .35 })); mesh.add(e); }
function stdMat(c, extra = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .92, metalness: 0, flatShading: true }, extra)); }

let props = [];
function smoothNormals(geo) { const pos = geo.attributes.position, n = pos.count, map = new Map(), fn = [], a = V3(), b = V3(), c = V3(); geo.computeVertexNormals(); const nor = geo.attributes.normal; const key = i => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`; for (let i = 0; i < n; i++) { const k = key(i); const v = map.get(k) || V3(); v.x += nor.getX(i); v.y += nor.getY(i); v.z += nor.getZ(i); map.set(k, v); } for (let i = 0; i < n; i++) { const v = map.get(key(i)).clone().normalize(); nor.setXYZ(i, v.x, v.y, v.z); } nor.needsUpdate = true; }
const emis = (c, i = 1.6, base = '#2a1a0a') => new THREE.MeshStandardMaterial({ color: base, emissive: new THREE.Color(c), emissiveIntensity: i, roughness: .6, flatShading: true });
function oceanDirs(n, rr) { const out = []; let guard = 0; while (out.length < n && guard++ < n * 40) { const d = V3(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1).normalize(); if (landF(d) < -.06) out.push(d); } return out; }
function nearDirs(n, rr, maxAng = .9) { const out = []; let guard = 0; while (out.length < n && guard++ < n * 60) { const d = V3(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1).normalize(); if (d.angleTo(A) < maxAng) out.push(d); } return out; }
function glowPoints(n, color, size, parent) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: GLOW, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); p.frustumCulled = false; parent.add(p); return p; }
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = V3(), _P = V3();

function buildWorld() {
  PERF.skipUntil = performance.now() + 3000;
  [planetG, skyG].forEach(g => { while (g.children.length) { const c = g.children.pop(); c.traverse(o => { o.geometry && o.geometry.dispose(); }); } });
  pickables.length = 0; clouds = []; props = [];
  buildPlazas();
  if (hemi) scene.remove(hemi, sun);
  hemi = new THREE.HemisphereLight(style.hemi[0], style.hemi[1], style.hemi[2]);
  sun = new THREE.DirectionalLight(style.sun[0], style.sun[1]); sun.position.set(-18, 30, 22); scene.add(hemi, sun);
  scene.fog = new THREE.Fog(style.fog[0], style.fog[1], style.fog[2]);
  renderer.toneMappingExposure = style.exposure; bloom.strength = style.bloom[0]; bloom.radius = style.bloom[1]; bloom.threshold = style.bloom[2];
  wall.classList.toggle('light', style.light); document.documentElement.style.setProperty('--glow', style.glow);
  skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { c0: { value: new THREE.Color(style.sky[0]) }, c1: { value: new THREE.Color(style.sky[1]) }, c2: { value: new THREE.Color(style.sky[2]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; varying vec3 vP; void main(){ float y=vP.y; vec3 c = y>0.15 ? mix(c1,c0,smoothstep(0.15,0.8,y)) : mix(c2,c1,smoothstep(-0.25,0.15,y)); gl_FragColor=vec4(c,1.0);}' });
  skyG.add(new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), skyMat));
  if (style.stars) { const g = new THREE.BufferGeometry(), p = []; const r = mulberry32(3); const n = style.props.planets ? 7000 : 5200; for (let i = 0; i < n; i++) { const u = r() * 2 - 1, th = r() * 6.28, s = Math.sqrt(1 - u * u); p.push(Math.cos(th) * s * 360, (style.props.planets ? u : Math.abs(u)) * 360 * .9 + 5, Math.sin(th) * s * 360); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, color: 0xfff3dc, transparent: true, opacity: .85, fog: false })); skyG.add(stars); { const g2 = new THREE.BufferGeometry(), p2 = [], r2 = mulberry32(11); for (let i = 0; i < 420; i++) { const u = r2() * 2 - 1, th = r2() * 6.28, s = Math.sqrt(1 - u * u); p2.push(Math.cos(th) * s * 350, (style.props.planets ? u : Math.abs(u)) * 350 * .9 + 8, Math.sin(th) * s * 350); } g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); skyG.add(new THREE.Points(g2, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, color: 0xfff6e8, transparent: true, opacity: 1, fog: false }))); } } else stars = null;
  // planet
  const geo = new THREE.IcosahedronGeometry(RAD, 30); const pos = geo.attributes.position; const cols = []; const v = V3(), cLo = new THREE.Color(style.landLo), cHi = new THREE.Color(style.landHi), cS = new THREE.Color(style.sand), cB = new THREE.Color(style.seabed);
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).normalize(); const f = landF(v); const r = surfR(v); pos.setXYZ(i, v.x * r, v.y * r, v.z * r); let c; if (f <= 0) c = cB; else if (f < .07) c = cS; else { const t = style.terrace ? Math.ceil(f * style.terrace * 1.4) / (style.terrace * 1.4) : f; c = cLo.clone().lerp(cHi, clamp((t - .07) * 1.6 + (style.terrace ? 0 : noise.noise3d(v.x * 9, v.y * 9, v.z * 9) * .15), 0, 1)); } cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  if (style.flat) geo.computeVertexNormals(); else smoothNormals(geo);
  const planet = new THREE.Mesh(geo, stdMat(0xffffff, { vertexColors: true, flatShading: style.flat })); planetG.add(planet);
  if (style.edges && style.terrace) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({ color: 0x6a5040, transparent: true, opacity: .28 })); planetG.add(e); }
  ocean = new THREE.Mesh(new THREE.IcosahedronGeometry(RAD + .02, 24), stdMat(style.ocean, { roughness: .75, transparent: true, opacity: style.oceanOp, flatShading: style.flat })); planetG.add(ocean);
  // trees
  const rr = mulberry32(9);
  const trunkM = stdMat(style.trunk, { flatShading: style.flat }); const leafMs = style.leaf.map(c => stdMat(c, { flatShading: style.flat }));
  const coneG = new THREE.ConeGeometry(.28, .8, style.flat ? 6 : 12), ballG = style.flat ? new THREE.IcosahedronGeometry(.3, 0) : new THREE.SphereGeometry(.3, 12, 10), trunkG = new THREE.CylinderGeometry(.05, .06, .3, 6);
  for (const d of treeDirs) {
    const t = new THREE.Group(); const k = .7 + rr() * .6; const kind = style.trees[(rr() * style.trees.length) | 0]; const lm = leafMs[(rr() * leafMs.length) | 0];
    const tr = new THREE.Mesh(trunkG, trunkM); tr.position.y = .15; t.add(tr);
    if (kind === 'cone') { const c = new THREE.Mesh(coneG, lm); c.position.y = .65; t.add(c); edges(c); }
    else { const b = new THREE.Mesh(ballG, lm); b.position.y = .5; b.scale.set(1.1, 1.05, 1.1); t.add(b); const b2 = new THREE.Mesh(ballG, lm); b2.position.set(.16, .66, .05); b2.scale.setScalar(.65); t.add(b2); edges(b); }
    t.scale.setScalar(k); placeOnSphere(t, d, surfR(d) - .02, rr() * 6.28); planetG.add(t);
  }
  for (const h of S.homes) buildHouse(h);
  lanterns = null;
  const P = style.props;
  // ---- sky lanterns (rise from the land) ----
  if (P.skyLanterns) {
    const n = P.skyLanterns, g = new THREE.CylinderGeometry(.12, .085, .26, 8); const m = new THREE.InstancedMesh(g, emis('#ff9a3a', 1.0, '#ffcf8a'), n); planetG.add(m);
    const gp = glowPoints(n, 0xff9a40, .42, planetG); const data = [];
    for (let i = 0; i < n; i++) { let d; do { d = V3(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1).normalize(); } while (landF(d) < .03); data.push({ d, h: rr() * 11, sp: .22 + rr() * .3, ph: rr() * 6.28, s: .7 + rr() * .6 }); }
    props.push(dt => { const cnt = Math.ceil(n * PERF.lanternFrac); m.count = cnt; gp.geometry.setDrawRange(0, cnt); const gpos = gp.geometry.attributes.position; data.forEach((l, i) => { l.h += dt * l.sp; if (l.h > 11) l.h = 0; const r = surfR(l.d) + .4 + l.h; _P.copy(l.d).multiplyScalar(r); _P.x += Math.sin(S.t * .7 + l.ph) * .15; _Q.setFromUnitVectors(V3(0, 1, 0), l.d); const sc = l.s * Math.min(1, l.h * 1.5); _M.compose(_P, _Q, _S.set(sc, sc, sc)); m.setMatrixAt(i, _M); gpos.setXYZ(i, _P.x, _P.y, _P.z); }); m.instanceMatrix.needsUpdate = true; gpos.needsUpdate = true; });
  }
  // ---- river lanterns (float on the sea) ----
  if (P.riverLanterns) {
    const dirs = oceanDirs(P.riverLanterns, rr), n = dirs.length; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .19, .17), emis('#ffa84a', 1.0, '#ffe0b0'), n); planetG.add(m); const gp = glowPoints(n, 0xff9a40, .35, planetG);
    props.push(() => { const cnt = Math.ceil(n * PERF.lanternFrac); m.count = cnt; gp.geometry.setDrawRange(0, cnt); const gpos = gp.geometry.attributes.position; dirs.forEach((d, i) => { const r = RAD + .1 + Math.sin(S.t * 1.3 + i) * .03; _P.copy(d).multiplyScalar(r); _Q.setFromUnitVectors(V3(0, 1, 0), d); _M.compose(_P, _Q, _S.set(1, 1, 1)); m.setMatrixAt(i, _M); gpos.setXYZ(i, _P.x, _P.y, _P.z); }); m.instanceMatrix.needsUpdate = true; gpos.needsUpdate = true; });
  }
  // ---- lantern garlands between nearby spots on the home continent ----
  if (P.garland) {
    const pts = allSlots().map(s => s.d); let made = 0; const used = new Set();
    for (let i = 0; i < pts.length && made < 6; i++) for (let j = i + 1; j < pts.length && made < 6; j++) { const ang = pts[i].angleTo(pts[j]); if (ang < .18 || ang > .3 || used.has(i) || used.has(j)) continue; used.add(i); used.add(j); made++;
      const a = pts[i].clone().multiplyScalar(surfR(pts[i]) + 1.25), b = pts[j].clone().multiplyScalar(surfR(pts[j]) + 1.25); const mid = a.clone().add(b).multiplyScalar(.5); mid.addScaledVector(mid.clone().normalize(), -.35);
      const k = 10; const lg = new THREE.SphereGeometry(.085, 8, 6); lg.scale(1, 1.35, 1);
      const linePts = []; for (let q = 0; q <= k; q++) { const t = q / k; const p = V3((1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mid.x + t * t * b.x, (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * mid.y + t * t * b.y, (1 - t) * (1 - t) * a.z + 2 * (1 - t) * t * mid.z + t * t * b.z); linePts.push(p); if (q > 0 && q < k) { const L = new THREE.Mesh(lg, emis(q % 2 ? '#ff5a3c' : '#ffb040', 1.2, '#ffd0a0')); L.position.copy(p).addScaledVector(p.clone().normalize(), -.1); planetG.add(L); } }
      planetG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), new THREE.LineBasicMaterial({ color: 0x120c08 })));
    }
  }
  // ---- moons ----
  if (P.moon) { const mm = new THREE.Mesh(new THREE.SphereGeometry(P.moon.r, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.moon.c).multiplyScalar(1.3), toneMapped: false, fog: false })); mm.position.set(...P.moon.p); skyG.add(mm); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd9a0, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.scale.setScalar(P.moon.r * 9); gl.position.copy(mm.position); skyG.add(gl); }
  if (P.crescent) { const tex = canvasTex(256, 256, (g) => { g.fillStyle = '#ffe2b0'; g.shadowColor = '#ffd08a'; g.shadowBlur = 30; g.beginPath(); g.arc(128, 128, 70, 0, 6.28); g.fill(); g.globalCompositeOperation = 'destination-out'; g.shadowBlur = 0; g.beginPath(); g.arc(158, 108, 66, 0, 6.28); g.fill(); }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.4, 1.3, 1.2), toneMapped: false })); sp.scale.setScalar(12); sp.position.set(...P.crescent.p); skyG.add(sp); }
  if (P.bigMoon) { const tex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f3e6c4'; g.fillRect(0, 0, w, h); const r = mulberry32(8); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${150 + r() * 40},${130 + r() * 30},${100 + r() * 30},${.12 + r() * .2})`; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 26, 0, 6.28); g.fill(); } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(120,100,80,.12)'; g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); } }); const mm = new THREE.Mesh(new THREE.IcosahedronGeometry(P.bigMoon.r, 3), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(.95, .92, .85), toneMapped: false, fog: false })); mm.position.set(...P.bigMoon.p); skyG.add(mm); props.push(dt => { mm.rotation.y += dt * .02; }); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffe6b0, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.scale.setScalar(P.bigMoon.r * 4); gl.material.opacity = .25; gl.position.copy(mm.position); skyG.add(gl); }
  // ---- origami cranes circling ----
  if (P.cranes) {
    const cols = ['#fff4e0', '#f6c6c6', '#f0d79a', '#cfe0f4', '#f8e8c8'];
    const bodyG = new THREE.BufferGeometry(); bodyG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .45, 0, .08, -.05, 0, -.06, 0, 0, 0, .45, 0, -.06, 0, 0, .08, -.05, 0, .08, -.05, 0, .32, -.5, 0, -.06, 0, 0, .35, .7, 0, 0, .45, 0, .08, -.05], 3)); bodyG.computeVertexNormals();
    const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .25, 0, 0, -.2, .75, .1, 0], 3)); wingG.computeVertexNormals();
    for (let i = 0; i < P.cranes; i++) {
      const m = new THREE.MeshStandardMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, flatShading: true, roughness: .9, emissive: cols[i % cols.length], emissiveIntensity: .15 });
      const c = new THREE.Group(); c.add(new THREE.Mesh(bodyG, m)); const wl = new THREE.Mesh(wingG, m), wr = new THREE.Mesh(wingG, m); wr.scale.x = -1; c.add(wl, wr); c.scale.setScalar(.9 + rr() * .6); skyG.add(c);
      const o = { r: 12.5 + rr() * 5, y: 2 + rr() * 11, a: rr() * 6.28, sp: (.1 + rr() * .12) * (rr() < .5 ? 1 : -1), ph: rr() * 6.28 };
      props.push(dt => { o.a += o.sp * dt; const p = V3(Math.cos(o.a) * o.r, o.y + Math.sin(S.t * .8 + o.ph) * .4, Math.sin(o.a) * o.r); const nx = V3(Math.cos(o.a + o.sp * .2) * o.r, p.y, Math.sin(o.a + o.sp * .2) * o.r); c.position.copy(p); c.lookAt(nx); const f = Math.sin(S.t * 6 + o.ph) * .7; wl.rotation.z = f; wr.rotation.z = -f; });
    }
  }
  // ---- paper boats on the sea ----
  if (P.boats) {
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([-.22, 0, 0, .22, 0, 0, .34, .15, .11, -.22, 0, 0, .34, .15, .11, -.34, .15, .11, -.22, 0, 0, -.34, .15, -.11, .34, .15, -.11, -.22, 0, 0, .34, .15, -.11, .22, 0, 0, -.18, .15, 0, .18, .15, 0, 0, .46, 0], 3)); bg.computeVertexNormals();
    const bm = new THREE.MeshStandardMaterial({ color: '#fbf1dc', side: THREE.DoubleSide, flatShading: true, roughness: .9 });
    oceanDirs(P.boats, rr).forEach((d, i) => { const b = new THREE.Mesh(bg, bm); b.scale.setScalar(1.3); placeOnSphere(b, d, RAD + .03, rr() * 6.28); planetG.add(b); const q0 = b.quaternion.clone(); props.push(() => { b.quaternion.copy(q0); b.rotateZ(Math.sin(S.t * 1.4 + i) * .08); b.rotateY(Math.sin(S.t * .2 + i) * .3); }); });
  }
  // ---- hanging paper stars ----
  if (P.hangStars) {
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .22 : .55, a = i / 10 * 6.28 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); const sm = emis('#ffd88a', .9, '#f0c070');
    for (let i = 0; i < P.hangStars; i++) { const s = new THREE.Mesh(sg, sm); const x = -40 + rr() * 80, y = 13 + rr() * 9, z = -14 - rr() * 14; s.position.set(x, y, z); s.scale.setScalar(.8 + rr() * .9); skyG.add(s); skyG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(x, y + .5, z), V3(x, 60, z)]), new THREE.LineBasicMaterial({ color: 0xc9b48a, transparent: true, opacity: .5 }))); const ph = rr() * 6.28; props.push(() => { s.rotation.y = Math.sin(S.t * .5 + ph) * .8; }); }
  }
  // ---- paper clouds ----
  if (P.paperClouds) { const cm = stdMat(style.light ? '#fffaf0' : '#d8d2e6', { roughness: 1 }); const cg = new THREE.IcosahedronGeometry(1, 0); for (let i = 0; i < P.paperClouds; i++) { const c = new THREE.Group(); const n = 3 + (rr() * 3 | 0); for (let j = 0; j < n; j++) { const m = new THREE.Mesh(cg, cm); m.position.set((j - n / 2) * .7, rr() * .3, rr() * .4); m.scale.setScalar(.35 + rr() * .3); m.scale.y *= .7; c.add(m); edges(m); } c.userData = { r: 15 + rr() * 4, y: 12 + rr() * 4, a: rr() * 6.28, sp: .02 + rr() * .02 }; skyG.add(c); clouds.push(c); } }
  // ---- cotton clouds hugging the planet ----
  if (P.cotton) { const cm = new THREE.MeshStandardMaterial({ color: '#ffe8f0', roughness: 1, emissive: '#ffd0e0', emissiveIntensity: .12 }); const cg = new THREE.SphereGeometry(1, 16, 12), hug = []; for (let i = 0; i < P.cotton; i++) { let d; do { d = V3(rr() * 2 - 1, (rr() * 2 - 1) * .5, rr() * 2 - 1).normalize(); } while (d.angleTo(A) < .5); const c = new THREE.Group(); const n = 4 + (rr() * 3 | 0); for (let j = 0; j < n; j++) { const m = new THREE.Mesh(cg, cm); m.position.set((j - n / 2) * .55, rr() * .3, rr() * .5); m.scale.setScalar(.4 + rr() * .35); c.add(m); } placeOnSphere(c, d, RAD + 1.3 + rr() * .8, rr() * 6.28); c.userData = { d, s: 1 }; hug.push(c); planetG.add(c); }
    // a cloud never sits over the visitor's own house on the controller: it shrinks away while that house is around
    props.push(dt => { const y = IS_STATION && S.you && S.you.slot ? S.you.slot.d : null; for (const c of hug) { const u = c.userData, want = y && u.d.angleTo(y) < .26 ? 0 : 1; u.s += (want - u.s) * Math.min(1, dt * 3); c.scale.setScalar(Math.max(.001, u.s)); c.visible = u.s > .02; } }); }
  // ---- windmills ----
  if (P.windmills) { const wm = stdMat('#fbf6f0', { flatShading: style.flat }), cap = stdMat('#8a9ab8', { flatShading: style.flat }), bl = stdMat('#fffaf4'); let n = 0; for (const d of treeDirs) { if (n >= P.windmills) break; if (allSlots().some(s => s.d.angleTo(d) < .14)) continue; n++; const g = new THREE.Group(); const tw = new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, 1, 10), wm); tw.position.y = .5; g.add(tw); const cp = new THREE.Mesh(new THREE.ConeGeometry(.17, .22, 10), cap); cp.position.y = 1.1; g.add(cp); const hub = new THREE.Group(); hub.position.set(0, .92, .19); g.add(hub); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.07, .62, .015), bl); b.position.y = .31; const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; arm.add(b); hub.add(arm); } placeOnSphere(g, d, surfR(d) - .02, rr() * 6.28); planetG.add(g); const sp = .6 + rr() * .6; props.push(dt => { hub.rotation.z += dt * sp; }); } }
  // ---- hot-air balloons ----
  if (P.balloons) { const cols = ['#f6b6c6', '#bfe0f2', '#fde3a8']; for (let i = 0; i < P.balloons; i++) { const g = new THREE.Group(); const bm = new THREE.Mesh(new THREE.SphereGeometry(.6, style.flat ? 8 : 16, style.flat ? 6 : 12), stdMat(cols[i % 3], { flatShading: style.flat })); bm.scale.y = 1.15; g.add(bm); edges(bm); const bk = new THREE.Mesh(new THREE.BoxGeometry(.22, .18, .22), stdMat('#b08a6a')); bk.position.y = -.95; g.add(bk); const o = { r: 13.5 + rr() * 2, y: 6 + rr() * 6, a: rr() * 6.28, sp: .03 + rr() * .02 }; skyG.add(g); props.push(() => { const a = o.a + S.t * o.sp; g.position.set(Math.cos(a) * o.r, o.y + Math.sin(S.t * .5 + i) * .5, Math.sin(a) * o.r); }); } }
  // ---- paper planes ----
  if (P.planes) { for (let i = 0; i < P.planes; i++) { const pm = new THREE.Mesh(planeGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, flatShading: true })); pm.scale.setScalar(1.4); skyG.add(pm); const o = { r: 12.5 + rr() * 3, y: 5 + rr() * 7, a: rr() * 6.28, sp: .18 + rr() * .1 }; props.push(dt => { o.a += o.sp * dt; pm.position.set(Math.cos(o.a) * o.r, o.y + Math.sin(S.t + i) * .6, Math.sin(o.a) * o.r); pm.lookAt(Math.cos(o.a + .1) * o.r, o.y, Math.sin(o.a + .1) * o.r); }); } }
  // ---- planets in space ----
  if (P.planets) {
    const stripe = (c1, c2) => canvasTex(256, 128, (g, w, h) => { for (let y = 0; y < h; y += 4) { const t = .5 + .5 * Math.sin(y * .18 + Math.sin(y * .05) * 2); g.fillStyle = `rgb(${lerp(c1[0], c2[0], t)},${lerp(c1[1], c2[1], t)},${lerp(c1[2], c2[2], t)})`; g.fillRect(0, y, w, 4); } });
    const big = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 24), new THREE.MeshStandardMaterial({ map: stripe([232, 170, 110], [250, 228, 190]), roughness: 1, fog: false })); big.position.set(38, 18, -62); skyG.add(big);
    const ring = new THREE.Mesh(new THREE.RingGeometry(9, 13, 64), new THREE.MeshBasicMaterial({ color: '#f2dcb8', side: THREE.DoubleSide, transparent: true, opacity: .7, fog: false })); ring.position.copy(big.position); ring.rotation.set(1.2, .3, .2); skyG.add(ring);
    const small = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), stdMat('#9fb6d8', { fog: false, flatShading: false })); small.position.set(-34, 18, -48); skyG.add(small);
    const tiny = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16), new THREE.MeshStandardMaterial({ map: stripe([214, 120, 90], [246, 196, 150]), roughness: 1, fog: false })); tiny.position.set(-44, 2, -70); skyG.add(tiny);
    const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), stdMat('#d8c6a8', { fog: false })); skyG.add(moon);
    props.push(dt => { big.rotation.y += dt * .05; tiny.rotation.y -= dt * .08; const a = S.t * .12; moon.position.set(Math.cos(a) * 17, 9 + Math.sin(a * .7) * 2, Math.sin(a) * 17); });
    const neb = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x5a4ab0, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); neb.scale.setScalar(160); neb.position.set(-60, 40, -150); skyG.add(neb);
    const neb2 = neb.clone(); neb2.material = neb.material.clone(); neb2.material.color.set(0xb04a7a); neb2.position.set(80, 10, -160); skyG.add(neb2);
  }
}

function placeOnSphere(obj, d, r, yaw = 0) {
  obj.position.copy(d).multiplyScalar(r);
  const up = d.clone(); let f = V3(0, 0, 1).sub(up.clone().multiplyScalar(up.z)); if (f.lengthSq() < 1e-4) f = V3(1, 0, 0); f.normalize(); const rt = V3().crossVectors(up, f).normalize(); f.crossVectors(rt, up);
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, f));
  if (yaw) obj.rotateY(yaw);
}

/* ----- house mesh ----- */
const FH = .42;
let previewG = null;
function buildHouse(h) {
  if (h.style) return buildStyled(h);
  if (h.mesh) { h.mesh.parent && h.mesh.parent.remove(h.mesh); }
  const g = new THREE.Group(); g.userData.h = h;
  const w = h.w, dpt = w * .82, n = h.floors;
  const bodyM = stdMat(style.body(h.hue)), roofM = stdMat(style.roof(h.hue)), trimM = stdMat(style.trim(h.hue));
  const litM = new THREE.MeshStandardMaterial({ color: 0x2a1d10, emissive: new THREE.Color(style.win), emissiveIntensity: 0, roughness: .6, flatShading: true });
  const darkM = new THREE.MeshStandardMaterial({ color: style.light ? 0x5a6478 : 0x10121e, roughness: .6, flatShading: true });
  const heroM = new THREE.MeshStandardMaterial({ color: 0x1a1020, emissive: hsl(h.hue, .9, .6), emissiveIntensity: 0, roughness: .5 });
  h.mats = { bodyM, roofM, trimM, litM, darkM, heroM };
  h.pivots = [];
  const winG = new THREE.BoxGeometry(.14, .17, .03), heroG = new THREE.BoxGeometry(.2, .24, .04);
  for (let i = 0; i < n; i++) {
    const pv = new THREE.Group(); pv.position.set(0, FH * i, dpt / 2); g.add(pv);
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, FH, dpt), bodyM); box.position.set(0, FH / 2, -dpt / 2); pv.add(box); edges(box); box.userData.h = h; pickables.push(box);
    // band
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + .04, .035, dpt + .04), trimM); band.position.set(0, FH - .02, -dpt / 2); pv.add(band);
    const cols = w > .95 ? 3 : 2;
    for (const side of [1, -1]) for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * (w / cols); if (i === n - 1 && side === 1 && Math.abs(x) < .12) continue;
      const lit = hash(h.id * 31 + i * 7 + c + (side > 0 ? 0 : 50)) < .68;
      const m = new THREE.Mesh(winG, lit ? litM : darkM); m.position.set(x, FH * .55, side > 0 ? .005 : -dpt - .005); pv.add(m);
    }
    for (const sx of [1, -1]) { const lit = hash(h.id * 13 + i * 3 + sx) < .6; const m = new THREE.Mesh(winG, lit ? litM : darkM); m.rotation.y = Math.PI / 2; m.position.set(sx * (w / 2 + .005), FH * .55, -dpt / 2); pv.add(m); }
    if (i === 0) { const door = new THREE.Mesh(new THREE.BoxGeometry(.18, .28, .03), trimM); door.position.set(w > .95 ? -.3 : 0, .14, .01); pv.add(door); const lamp = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), litM); lamp.position.set((w > .95 ? -.3 : 0) + .15, .3, .03); pv.add(lamp); }
    if (i === n - 1) { const hero = new THREE.Mesh(heroG, heroM); hero.position.set(0, FH * .55, .01); pv.add(hero); h.heroLocal = V3(0, FH * (n - 1) + FH * .55, dpt / 2 + .05); }
    h.pivots.push(pv);
  }
  // roof
  const rg = new THREE.Group(); rg.position.y = FH * n; g.add(rg); h.roofG = rg;
  const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; rg.add(o); edges(o); o.userData.h = h; pickables.push(o); return o; };
  switch (h.roof) {
    case 0: { const c = add(new THREE.ConeGeometry(w * .78, .55, 4), roofM, 0, .27, 0, Math.PI / 4); c.scale.z = dpt / w; add(new THREE.BoxGeometry(.12, .3, .12), trimM, w * .22, .35, -dpt * .1); break; }
    case 1: add(new THREE.SphereGeometry(w * .5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), roofM, 0, 0, 0); add(new THREE.ConeGeometry(.04, .25, 5), trimM, 0, w * .5 + .1, 0); break;
    case 2: add(new THREE.BoxGeometry(w + .06, .06, dpt + .06), trimM, 0, .03, 0); add(new THREE.CylinderGeometry(.15, .15, .24, 8), roofM, w * .2, .34, -dpt * .1); add(new THREE.ConeGeometry(.18, .14, 8), trimM, w * .2, .53, -dpt * .1); for (const lx of [-.1, .1]) add(new THREE.BoxGeometry(.025, .2, .025), trimM, w * .2 + lx, .12, -dpt * .1); break;
    case 3: add(new THREE.ConeGeometry(w * .5, 1.05, 6), roofM, 0, .52, 0); add(new THREE.BoxGeometry(.015, .2, .015), trimM, 0, 1.12, 0); add(new THREE.BoxGeometry(.14, .08, .01), stdMat(hsl(h.hue, .7, .6)), .07, 1.17, 0); break;
    case 4: { const a = add(new THREE.ConeGeometry(w * .92, .26, 4), roofM, 0, .13, 0, Math.PI / 4); a.scale.z = dpt / w; const b = add(new THREE.ConeGeometry(w * .62, .26, 4), roofM, 0, .36, 0, Math.PI / 4); b.scale.z = dpt / w; add(new THREE.ConeGeometry(.04, .2, 5), trimM, 0, .56, 0); break; }
  }
  const anchor = new THREE.Object3D(); anchor.position.copy(h.heroLocal); g.add(anchor); h.anchor = anchor;
  const top = new THREE.Object3D(); top.position.set(0, FH * n + [.6, w * .5 + .25, .6, 1.2, .62][h.roof] + .25, 0); g.add(top); h.topAnchor = top;
  // halo sprite (cheap glow, strong in night)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: hsl(h.hue, .9, .62), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); halo.scale.setScalar(1.6); halo.position.copy(h.heroLocal).add(V3(0, 0, .15)); g.add(halo); h.halo = halo;
  if (h.d === 'mem') {
    const isl = new THREE.Group(); isl.userData.h = h;
    const rock = new THREE.Mesh(new THREE.ConeGeometry(w * 1.25, 1.5, 7), stdMat(style.island)); rock.rotation.x = Math.PI; rock.position.y = -.75; isl.add(rock); edges(rock); rock.userData.h = h; pickables.push(rock);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(w * 1.25, w * 1.22, .14, 7), stdMat(style.landHi)); cap.position.y = -.05; isl.add(cap); edges(cap);
    const under = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: hsl(h.hue, .9, .6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: style.light ? .35 : .55 })); under.scale.setScalar(3.4); under.position.y = -1.2; isl.add(under);
    g.position.y = .02; isl.add(g); isl.scale.setScalar(1.15); skyG.add(isl); h.mesh = isl; h.houseG = g;
  } else if (h.d === 'preview') { previewG.add(g); h.mesh = g; h.houseG = g;
  } else {
    const d = h.slot.d; placeOnSphere(g, d, surfR(d) - .03, h.seed * .8 - .4); planetG.add(g); h.mesh = g; h.houseG = g;
  }
  updateHouse(h, 0);
}
// big homes (yours while building, each new arrival) push their neighbours smaller so houses never cut into each other
const natScale = h => h.isYou ? 1.8 : h.beacon ? 1.7 : h.human ? 1.3 : 1.05, BODY = .58;
let fitT = 0, CROWD = 1;   // 1 on a quiet planet, down to .5 when it is packed with lit homes
function fitHomes(dt) {
  const onP = h => h.slot && h.mesh && h.mesh.parent === planetG;
  if ((fitT -= dt) <= 0) { fitT = .3; let lit = 0; for (const h of S.homes) if (h.human && h.lit > .5) lit++; CROWD = clamp(1 - (lit - 45) / 140, .5, 1);
    const prio = new Map(); S.homes.forEach((h, i) => { if (onP(h) && (h === S.you || h.beacon)) prio.set(h, h === S.you ? 1e9 : i + 1); });
    for (const o of S.homes) { if (!onP(o)) continue; const po = prio.get(o) || 0; let t = natScale(o);
      for (const [b, pb] of prio) { if (b === o || pb <= po) continue; const dist = o.slot.d.angleTo(b.slot.d) * RAD; if (dist > 3.2) continue; t = Math.min(t, (dist - BODY * natScale(b) - .05) / BODY); }
      const real = o.gid && !String(o.gid).startsWith('demo'); o._fit = Math.max(real ? .6 : 0, t); } }
  for (const o of S.homes) { if (o._fit === undefined || o._pop !== undefined || !onP(o)) continue; const c = o.mesh.scale.x; if (Math.abs(c - o._fit) < .002) continue; o.mesh.scale.setScalar(Math.max(.001, c + (o._fit - c) * Math.min(1, dt * 5))); }
}
function updateHouse(h, dt) {
  if (h._pop !== undefined && h.mesh) { const a = (S.t - h._pop) / .35; h.mesh.scale.setScalar((h.isYou ? 1.8 : 1.3) * (a >= 1 ? 1 : .9 + .1 * easeOutBack(a))); if (a >= 1) delete h._pop; }
  if (h.dropT !== undefined) { const hide = S.t < h.dropT; if (h.mesh) h.mesh.visible = !hide; if (!hide) delete h.dropT; }
  const n = h.floors, b = clamp(h.build, 0, n);
  h.pivots.forEach((pv, i) => { const s = clamp(b - i, 0, 1); const e = easeOutBack(s); pv.visible = s > .001; pv.rotation.x = h.style ? 0 : (1 - s) * Math.PI / 2; pv.scale.setScalar(h.style ? Math.max(.001, e) : .25 + .75 * Math.min(1, e)); });
  const rp = clamp(h.roofP, 0, 1); h.roofG.visible = rp > .001 && b >= n - .01; h.roofG.scale.setScalar(Math.max(.001, easeOutBack(rp))); h.roofG.rotation.y = (1 - rp) * 2.4;
  const pulse = .82 + .18 * Math.sin(S.t * 1.7 + h.phase);
  const boost = 1 + h.boost * 2.2, cw = (h === S.you || h.boost > .05) ? 1 : CROWD;
  if (h.human) { h.mats.litM.emissiveIntensity = h.lit * style.winI * (.9 + .1 * Math.sin(S.t * 2.3 + h.phase * 3)) * boost; h.mats.heroM.emissive.copy(hsl(h.hue, .9, .6)); h.mats.heroM.emissiveIntensity = h.lit * style.heroI * pulse * boost * cw; h.halo.material.opacity = h.lit * (style.light ? .22 : .28) * pulse * Math.min(2, boost) * cw * cw; }
  else { h.mats.litM.emissiveIntensity = 0; h.mats.heroM.emissive.set('#7f9cff'); h.mats.heroM.emissiveIntensity = .5; h.halo.material.opacity = .08; }
  if (h.d === 'mem') { const o = h.orbit; const a = o.a + S.t * o.sp; h.mesh.position.set(Math.cos(a) * o.r, o.y + Math.sin(S.t * .6 + h.phase) * .35, Math.sin(a) * o.r); h.mesh.rotation.y = -a + Math.PI / 2; }
}
function setHouseHue(h, hue) { h.hue = hue; if (!h.mats) return; h.mats.bodyM.color.copy(style.body(hue)); h.mats.roofM.color.copy(style.roof(hue)); h.mats.trimM.color.copy(style.trim(hue)); h.halo.material.color.copy(hsl(hue, .9, .62)); }
const _v = V3();
function heroWorld(h, out = V3()) { h.anchor.getWorldPosition(out); return out; }
function topWorld(h, out = V3()) { h.topAnchor.getWorldPosition(out); return out; }

/* ============ string lights ============ */
function linkMeshes(L) {
  if (L.line) { fxG.remove(L.line, L.bulbs); L.line.geometry.dispose(); L.bulbs.geometry.dispose(); }
  const N = 40, lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  L.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: style.light ? 0x5a4636 : 0x0c0a16, transparent: true, opacity: .8 }));
  const bg = style.linkLantern ? new THREE.SphereGeometry(.1, 8, 6).scale(1, 1.4, 1) : new THREE.SphereGeometry(.07, 6, 4);
  L.bulbs = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  const cols = style.linkCols.map(c => new THREE.Color(c).multiplyScalar(style.light ? 1.4 : 2.2));
  for (let i = 0; i < N; i++) L.bulbs.setColorAt(i, cols[i % cols.length]);
  L.N = N; fxG.add(L.line, L.bulbs);
}
let SEED_LINKS = 0; const LINK_MAX = 30;   // a busy night keeps only the newest strings of lights, so the planet never turns into one glow
function addLink(a, b, instant) { const L = { a, b, p: instant ? 1 : 0, t0: S.t }; linkMeshes(L); S.links.push(L);
  while (S.links.length > SEED_LINKS + LINK_MAX) { const o = S.links.splice(SEED_LINKS, 1)[0]; if (o && o.line) { fxG.remove(o.line, o.bulbs); o.line.geometry.dispose(); o.bulbs.geometry.dispose(); } }
  return L; }
const _m = new THREE.Matrix4(), _pa = V3(), _pb = V3(), _pc = V3(), _q = new THREE.Quaternion();
function updateLinks() {
  for (const L of S.links) {
    if (L.p < 1) L.p = Math.min(1, (S.t - L.t0) / 2.6);
    heroWorld(L.a, _pa); heroWorld(L.b, _pb);
    const dist = _pa.distanceTo(_pb); _pc.addVectors(_pa, _pb).multiplyScalar(.5); const len = _pc.length(); _pc.normalize().multiplyScalar(Math.max(len, RAD) + 1 + dist * .32);
    const pos = L.line.geometry.attributes.position; const p = ease(L.p);
    for (let i = 0; i < L.N; i++) { const t = i / (L.N - 1) * p; const a = (1 - t) * (1 - t), b2 = 2 * (1 - t) * t, c = t * t; pos.setXYZ(i, _pa.x * a + _pc.x * b2 + _pb.x * c, _pa.y * a + _pc.y * b2 + _pb.y * c, _pa.z * a + _pc.z * b2 + _pb.z * c); }
    pos.needsUpdate = true; L.line.geometry.computeBoundingSphere();
    const nb = Math.round(clamp(dist * 1.6, 8, L.N - 1));
    for (let i = 0; i < L.N; i++) { const t = (i + 1) / (nb + 1); const show = i < nb && t <= p; const a = (1 - t) * (1 - t), b2 = 2 * (1 - t) * t, c = t * t; const tw = .75 + .35 * Math.sin(S.t * 3 + i * 1.3); _m.compose(V3(_pa.x * a + _pc.x * b2 + _pb.x * c, _pa.y * a + _pc.y * b2 + _pb.y * c, _pa.z * a + _pc.z * b2 + _pb.z * c), _q, V3(1, 1, 1).multiplyScalar(show ? tw : 0)); L.bulbs.setMatrixAt(i, _m); }
    L.bulbs.instanceMatrix.needsUpdate = true;
  }
}

/* ============ sparks ============ */
const SPN = 900; const spG = new THREE.BufferGeometry(); const spP = new Float32Array(SPN * 3), spC = new Float32Array(SPN * 3); spG.setAttribute('position', new THREE.BufferAttribute(spP, 3)); spG.setAttribute('color', new THREE.BufferAttribute(spC, 3));
const sparks = new THREE.Points(spG, new THREE.PointsMaterial({ size: .22, map: GLOW, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sparks.frustumCulled = false; fxG.add(sparks);
const SP = []; let spI = 0;
function spark(p, v, col, life) { SP[spI] = { p: p.clone(), v: v.clone(), c: col.clone(), life: 0, max: life }; spI = (spI + 1) % SPN; }
function burst(p, hue, n = 120, sp = 4) { for (let i = 0; i < n; i++) { const v = V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(sp * (.3 + Math.random())); v.addScaledVector(p.clone().normalize(), sp * .6); spark(p, v, hsl(hue + (Math.random() - .5) * 60, .95, .62).multiplyScalar(2.2), .9 + Math.random() * 1.3); } }
function updSparks(dt) { for (let i = 0; i < SPN; i++) { const s = SP[i]; if (!s || s.life > s.max) { spP[i * 3 + 1] = 9999; continue; } s.life += dt; s.v.multiplyScalar(1 - dt * 1.2); s.p.addScaledVector(s.v, dt); const a = Math.max(0, 1 - s.life / s.max); spP[i * 3] = s.p.x; spP[i * 3 + 1] = s.p.y; spP[i * 3 + 2] = s.p.z; spC[i * 3] = s.c.r * a; spC[i * 3 + 1] = s.c.g * a; spC[i * 3 + 2] = s.c.b * a; } spG.attributes.position.needsUpdate = true; spG.attributes.color.needsUpdate = true; }

/* ============ paper plane ============ */
const planeGeo = new THREE.BufferGeometry(); planeGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .6, -.45, .02, -.4, 0, -.05, -.3, 0, 0, .6, .45, .02, -.4, 0, -.05, -.3, 0, 0, .6, 0, -.05, -.3, 0, -.2, -.35], 3)); planeGeo.computeVertexNormals();
const planeMesh = new THREE.Mesh(planeGeo, new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0x554433, side: THREE.DoubleSide, flatShading: true })); planeMesh.visible = false; scene.add(planeMesh);

/* ============ two-person stars ============ */
function makeStar(a, b) {
  const pa = heroWorld(a), pb = heroWorld(b); const mid = pa.clone().add(pb).multiplyScalar(.5); const M = mid.clone().normalize().multiplyScalar(RAD + 8.5);
  const mk = (p, c) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(.9); s.position.copy(p); fxG.add(s); return s; };
  const la = mk(pa, new THREE.Color(0xffb35a).multiplyScalar(2)), lb = mk(pb, new THREE.Color(0xffb35a).multiplyScalar(2));
  const st = { a, b, la, lb, pa, pb, M, t0: S.t, star: null, done: false }; S.stars.push(st); return st;
}
function updStars() {
  for (const st of S.stars) {
    const k = clamp((S.t - st.t0) / 3.2, 0, 1), e = ease(k);
    if (!st.done) {
      const ctrl = (p) => p.clone().normalize().multiplyScalar(RAD + 5);
      for (const [l, p] of [[st.la, st.pa], [st.lb, st.pb]]) { const c = ctrl(p); const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, cc = e * e; l.position.set(p.x * a + c.x * b + st.M.x * cc, p.y * a + c.y * b + st.M.y * cc, p.z * a + c.z * b + st.M.z * cc); }
      if (k >= 1) {
        st.done = true; fxG.remove(st.la, st.lb);
        const g = new THREE.Group(); const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: new THREE.Color(0xfff2c8).multiplyScalar(3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); core.scale.setScalar(2.2); g.add(core);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: new THREE.Color(0xffd27a).multiplyScalar(1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); fl.scale.set(6, .25, 1); g.add(fl); const fl2 = fl.clone(); fl2.material = fl.material.clone(); fl2.scale.set(.25, 6, 1); g.add(fl2);
        planetG.worldToLocal(g.position.copy(st.M)); planetG.add(g); st.star = g; burst(st.M, 45, 160, 5); chime(45); chime(200);
      }
    } else if (st.star) { const tw = 1 + .15 * Math.sin(S.t * 2.5 + st.t0); st.star.scale.setScalar(tw); }
  }
}

/* ============ camera / controls ============ */
const look = V3(0, 7.5, 0), tLook = V3(), tPos = V3();
const IS_STATION = !FLOOR_MODE && !['view', 'wall'].includes(TYPE4);
let ZF = 1;   // station-only visit zoom (the wall never zooms)
function basePos() { const k = clamp(3.5 / camera.aspect, 1, 2.6); return V3(0, 12.6 + (k - 1) * 2.5, 25.5 * (1 + (k - 1) * .42)).multiplyScalar(S.zoom * ZF); }
const _fc = new THREE.PerspectiveCamera(32, 1, .1, 900), _fr = new THREE.Raycaster(), _fv = new THREE.Vector2();
function frontDir(ndcY = -.08) {   // world direction of the planet point that sits at screen centre
  _fc.fov = camera.fov; _fc.aspect = camera.aspect; _fc.updateProjectionMatrix(); _fc.position.copy(basePos()); _fc.lookAt(baseLook()); _fc.updateMatrixWorld();
  _fv.set(0, ndcY); _fr.setFromCamera(_fv, _fc); const o = _fr.ray.origin, d = _fr.ray.direction, R2 = (RAD + .6) * (RAD + .6);
  const b = o.dot(d), c = o.lengthSq() - R2, disc = b * b - c;
  if (disc < 0) return o.clone().normalize();
  const t = -b - Math.sqrt(disc); return o.clone().addScaledVector(d, t).normalize();
}
function baseLook() { const k = clamp(3.5 / camera.aspect, 1, 2.6); return V3(0, 7.6 - (k - 1) * 2.2, 0); }
function focusOn(h) { S.focus = h; S.focusPair = null; mirrorLook(h); }
function focusPairOn(a, b) { S.focus = null; S.focusPair = [a, b]; mirrorLook(a); }
function idle() { S.focus = null; S.focusPair = null; mirrorLook(null); }
// the kiosk tells the wall where it is looking, so the projector follows every touch
let lookKey = '';
function mirrorLook(h) { if (!IS_STATION) return; const d = h && h.slot && h.slot.d ? h.slot.d : null; const key = d ? d.toArray().map(v => v.toFixed(2)).join() + (h === S.you) : 'none'; if (key === lookKey) return; lookKey = key;
  try { bus.send({ type: 'look', d: d ? d.toArray() : null, you: !!(h && h === S.you) }); } catch (_) {} }
const _n = V3(), _q2 = new THREE.Quaternion();
function turnPlanetTo(dirLocal, target, f) { _n.copy(dirLocal).applyQuaternion(planetG.quaternion).normalize(); _q2.setFromUnitVectors(_n, target); _q2.multiply(planetG.quaternion); planetG.quaternion.slerp(_q2, f); }
let dragging = false, dragMoved = 0, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; dragMoved = 0; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; dragMoved += Math.abs(dx) + Math.abs(dy); if (dragMoved > 6 && !S.auto && !S.finale) { if (S.mode === 'walk') { _wq.setFromAxisAngle(WK.p, -dx * .006); WK.h.applyQuaternion(_wq); } else if (S.mode === 'inside') S.insideYaw -= dx * .006; else { spinBy(dx * .006, dy * .004); } } });
canvas.addEventListener('pointerup', e => { dragging = false; if (dragMoved < 6) pick(e); });
canvas.addEventListener('wheel', e => { e.preventDefault(); S.zoom = clamp(S.zoom * (1 + e.deltaY * .0008), .55, 1.5); }, { passive: false });
function spinBy(yaw, pitch) { if (S.focus || S.focusPair) idle(); S.spinVel = yaw * 30; S.pitchVel = pitch * 30; }
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(e) { const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); const hit = ray.intersectObjects(pickables, false)[0]; if (!hit) return; const h = hit.object.userData.h; if (!h || !h.human || h.lit < .5) return; focusOn(h); showTag(h, 6500); chime(h.hue); burst(heroWorld(h), h.hue, 50, 2.5); setTimeout(() => { if (S.focus === h && !S.auto && !S.finale && cur !== 6) idle(); }, 7000); }

// the projector shows exactly what the kiosk shows, live, in every mode (planet, look around, street view, walking,
// ride along, tours, same sky): the kiosk sends its camera and how the planet is turned ~12 times a second
let pqSendT = 0, pqT = 0, pqLast = '', pqSentAt = 0, camOn = false, wallFov = 32, camCl = false; const pqTarget = new THREE.Quaternion(), smQ = new THREE.Quaternion(), smP = V3(), smL = V3(), smU = V3(0, 1, 0), camP = V3(), camL = V3(), camU = V3(0, 1, 0); let camF = 32;
function planetMirror(dt) {
  if (IS_STATION) { if (S.t < pqSendT) return; pqSendT = S.t + .08; const q = planetG.quaternion, c = camera.position;
    const k = [q.x, q.y, q.z, q.w, c.x, c.y, c.z, look.x, look.y, look.z, camera.fov].map(v => v.toFixed(3)).join(); if (k === pqLast && S.t - pqSentAt < 1) return; pqLast = k; pqSentAt = S.t;
    const cl = !!(S._cl || WK.on || S.mode === 'view' || S.mode === 'inside');
    try { bus.send({ type: 'cam', q: [q.x, q.y, q.z, q.w], p: c.toArray(), l: look.toArray(), u: camera.up.toArray(), f: camera.fov, cl, ppl: PEOPLE_ON }); } catch (_) {} return; }
  if (FLOOR_MODE) return;
  const fresh = performance.now() - pqT < 3000;
  if (!fresh) { if (camOn) { camOn = false; camera.fov = wallFov; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); if (camCl) { camCl = false; closeLook(false); } } return; }
  if (!camOn) { camOn = true; wallFov = camera.fov; smQ.copy(planetG.quaternion); smP.copy(camera.position); smL.copy(look); smU.copy(camera.up); }
  // smooth our own copy toward the kiosk, then take it whole: the wall's own camera never pulls against it
  const f = 1 - Math.exp(-dt * 10);
  smQ.slerp(pqTarget, f); smP.lerp(camP, f); smL.lerp(camL, f); smU.lerp(camU, f).normalize();
  planetG.quaternion.copy(smQ); camera.position.copy(smP); look.copy(smL); camera.up.copy(smU); camera.lookAt(look);
  if (Math.abs(camera.fov - camF) > .05) { camera.fov += (camF - camera.fov) * f; camera.updateProjectionMatrix(); }
}
function updCamera(dt) {
  const f = 1 - Math.exp(-dt * 2.2);
  { const cl = IS_STATION && !!S.focus && !WK.on; if (cl !== S._cl) { S._cl = cl; if (!WK.on) closeLook(cl); } }
  if ((S._cl || WK.on) && S.you && S.you.beaconM) S.you.beaconM.forEach(o => o.visible = false);
  updSkyCons(dt);
  if (S.mode === 'walk' && WK.on) { walkCamera(dt); return; }
  if (S.mode === 'view') { viewCamera(dt); return; }
  if (S.mode === 'inside') {
    const AI = S.insideD || A; turnPlanetTo(AI, V3(0, 1, 0), 1 - Math.exp(-dt * 3));
    if (!dragging) S.insideYaw += dt * .09;
    const eye = V3(0, surfR(AI) + (S.insideD ? 1.1 : 3.2), 0); const dir = V3(Math.sin(S.insideYaw), S.insideD ? -.22 : -.55, Math.cos(S.insideYaw));
    camera.position.lerp(eye, f * 1.4); tLook.copy(eye).add(dir); look.lerp(tLook, f * 1.4); camera.lookAt(look); return;
  }
  if (S.focus) {
    const h = S.focus;
    ZF = lerp(ZF, IS_STATION ? (h.d === 'fest' ? .62 : h.d === 'cont' ? .85 : h.isYou ? .74 : .66) : 1, 1 - Math.exp(-dt * 1.6));
    if (h.d !== 'mem' && h.slot) turnPlanetTo(h.slot.d, frontDir(h.d === 'fest' ? -.25 : -.12), 1 - Math.exp(-dt * 2.4));
    tPos.copy(basePos()); tLook.copy(baseLook());
  } else if (S.focusPair) {
    const [a, b] = S.focusPair; const da = a.d === 'mem' ? null : a.slot.d, db = b.d === 'mem' ? null : b.slot.d;
    ZF = lerp(ZF, 1, 1 - Math.exp(-dt * 1.6));
    if (da && db) { const mid = da.clone().add(db).normalize(); turnPlanetTo(mid, frontDir(), 1 - Math.exp(-dt * 2)); }
    else if (da) turnPlanetTo(da, V3(0, 1, .35).normalize(), 1 - Math.exp(-dt * 2));
    tPos.copy(basePos()); tLook.copy(baseLook());
  } else {
    ZF = lerp(ZF, 1, 1 - Math.exp(-dt * 1.2));
    S.spinVel = lerp(S.spinVel, dragging ? S.spinVel : .045, dt * .6); S.pitchVel = lerp(S.pitchVel, 0, dt * 2);
    _q2.setFromAxisAngle(V3(0, 1, 0), S.spinVel * dt); planetG.quaternion.premultiply(_q2);
    _q2.setFromAxisAngle(V3(1, 0, 0), S.pitchVel * dt); planetG.quaternion.premultiply(_q2);
    tPos.copy(basePos()); tLook.copy(baseLook());
  }
  camera.position.lerp(tPos, f); look.lerp(tLook, f); camera.lookAt(look);
}

/* ============ overlays (tags, echoes, captions) ============ */
const _s = V3();
function toScreen(p) { _s.copy(p).project(camera); return { x: (_s.x * .5 + .5) * W, y: (-_s.y * .5 + .5) * H, ok: _s.z < 1 && _s.z > -1 }; }
function visibleOnPlanet(h) { if (h.d === 'mem') return true; const p = heroWorld(h); const n = p.clone().normalize(); return n.dot(camera.position.clone().sub(p).normalize()) > .15; }
let tagH = null, tagUntil = 0;
function showTag(h, ms) { if (IS_STATION && (S.mode === 'view' || S.mode === 'inside' || (S.you && S.focus === S.you && h !== S.you))) return; tagH = h; tagUntil = S.t + ms / 1000; const t = $('#tag'); t.innerHTML = `“${esc(h.q)}”<em>— ${esc(h.from)}</em>`; t.classList.remove('small'); t.classList.add('on'); }
function smallTag(h, text) { tagH = h; tagUntil = S.t + 999; const t = $('#tag'); t.textContent = text; t.classList.add('small', 'on'); }
function hideTag() { tagH = null; $('#tag').classList.remove('on'); }
// labels sit just above the house's real outline on screen, so they never cover it (houses grow and differ in height)
const _hb = new THREE.Box3(), _hbb = new THREE.Box3(), _hm = new THREE.Matrix4(), _hc = V3();
function houseTopScreen(h) {
  if (!h.mesh) return toScreen(topWorld(h));
  if (!h._lb || S.t - (h._lbT || -9) > .4) {
    h.mesh.updateWorldMatrix(true, true); _hm.copy(h.mesh.matrixWorld).invert(); _hb.makeEmpty(); const skip = h.beaconM || [];
    h.mesh.traverse(o => { if (!o.isMesh || !o.visible || skip.includes(o) || !o.geometry || (o.material && o.material.blending === THREE.AdditiveBlending)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _hbb.copy(o.geometry.boundingBox).applyMatrix4(_hm.clone().multiply(o.matrixWorld)); _hb.union(_hbb); });
    h._lb = _hb.isEmpty() ? null : _hb.clone(); h._lbT = S.t;
  }
  if (!h._lb) return toScreen(topWorld(h));
  // the roof's peak (top centre of the house), so the label points straight down at it, not at a house behind
  const b = h._lb, p = toScreen(_hc.set((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2).applyMatrix4(h.mesh.matrixWorld));
  return { x: p.x, y: p.y, ok: true };
}
function updOverlays() {
  if (tagH) { if (S.t > tagUntil) hideTag(); else { const s = houseTopScreen(tagH); const t = $('#tag');
    // keep the label fully on screen (never under the world bar or off an edge)
    const W = canvas.clientWidth, tw = t.offsetWidth, th = t.offsetHeight, top = (IS_STATION ? 84 : 12) + th + 10;
    const x = clamp(s.x, tw / 2 + 12, Math.max(tw / 2 + 12, W - tw / 2 - 12)), y = Math.max(s.y, top);
    t.style.transform = `translate(${x}px,${y - 10}px) translate(-50%,-100%)`; } }
  // echoes in idle
  const e = $('#echo');
  if (!S.focus && !S.focusPair && !S.finale && S.mode === 'planet' && !tagH && S.t > S.nextEcho) {
    const vis = S.homes.filter(h => h.human && h.lit > .9 && visibleOnPlanet(h) && (() => { const s = toScreen(heroWorld(h)); return s.ok && s.x > W * .22 && s.x < W * .78 && s.y > H * .25; })());
    if (vis.length) { S.echo = { h: vis[(Math.random() * vis.length) | 0], t0: S.t }; e.innerHTML = `“${esc(S.echo.h.q)}”<em>— ${esc(S.echo.h.from)}</em>`; e.classList.add('on'); }
    S.nextEcho = S.t + 7;
  }
  if (S.echo) { const age = S.t - S.echo.t0; if (age > 5 || S.focus || S.finale) { e.classList.remove('on'); S.echo = null; } else { const s = toScreen(topWorld(S.echo.h)); e.style.transform = `translate(${s.x}px,${s.y - age * 6}px) translate(-50%,-100%)`; S.echo.h.boost = Math.max(S.echo.h.boost, .5 * Math.sin(Math.PI * age / 5)); } }
}
let capTimer;
function caption(html, ms = 6000, wide = false) { if (IS_STATION && (S.mode === 'view' || S.mode === 'inside' || (S.you && S.focus === S.you))) return; const c = $('#cap'); c.classList.remove('on'); clearTimeout(capTimer); setTimeout(() => { c.innerHTML = html; c.classList.toggle('wide', wide); c.classList.add('on'); }, 350); if (ms) capTimer = setTimeout(() => c.classList.remove('on'), ms); }
let lastCount = '';
function renderCount() { const lit = S.homes.filter(h => h.human && h.lit > .5).length; const s = `<b>${Math.round(S.shownWords).toLocaleString()}</b> words by hand · <b class="z">0</b> generated · ${lit} windows lit · ${S.stars.filter(s => s.done).length} stars made together`; if (s !== lastCount) { $('#count').innerHTML = s; lastCount = s; } }

/* ============ audio ============ */
let AC = null, master = null, soundOn = false;
function audioInit() { if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(master);[].forEach((f, i) => { const o = AC.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = .03; const l = AC.createOscillator(); l.frequency.value = .05 + i * .025; const lg = AC.createGain(); lg.gain.value = .022; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(lp); o.start(); l.start(); }); }
// music box: soft notes from a five-note scale over the drone, never two the same in a row
let mbT = null, mbLast = -1;
const SFX = {}; let musicSrc = null;
function sfxLoad() { const all = window.SAMESKY_SFX || {}; for (const k in all) { if (SFX[k] !== undefined) continue; SFX[k] = null; const b = Uint8Array.from(atob(all[k]), c => c.charCodeAt(0)).buffer; AC.decodeAudioData(b).then(d => { SFX[k] = d; if (k === 'music') startMusic(); }).catch(() => {}); } }
function sfx(k, vol = .8) { if (!soundOn || !AC || !SFX[k]) return false; const N = window.__sfxN || (window.__sfxN = {}); N[k] = (N[k] || 0) + 1; const s = AC.createBufferSource(); s.buffer = SFX[k]; const g = AC.createGain(); g.gain.value = vol; s.connect(g); g.connect(AC.destination); s.start(); return true; }
function startMusic() { if (musicSrc || !SFX.music || !soundOn) return; musicSrc = AC.createBufferSource(); musicSrc.buffer = SFX.music; musicSrc.loop = true; const g = AC.createGain(); g.gain.value = IS_STATION ? .7 : 1; musicSrc.connect(g); g.connect(master); musicSrc.start(); }
function musicBox() { return; if (mbT) return; const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  mbT = setInterval(() => { if (!soundOn || !AC || Math.random() < .3) return; let i; do { i = Math.floor(Math.random() * scale.length); } while (i === mbLast); mbLast = i;
    const t = AC.currentTime, o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o2.type = 'sine'; o.frequency.value = scale[i]; o2.frequency.value = scale[i] * 2.01;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + 2.6); o.connect(g); o2.connect(g); g.connect(master); o.start(t); o2.start(t); o.stop(t + 2.7); o2.stop(t + 2.7); }, 1100); }
// the first touch, click or key on any screen starts the music (browsers only allow sound after one)
let soundUser = false; // set when someone switches sound off themselves
['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, () => { if (/[?&]sound=0/.test(location.search) || soundUser) return; if (!soundOn) setSound(true); else if (AC && AC.state !== 'running') { AC.resume(); startMusic(); } }, { capture: true, passive: true }));
// background music always: try to start the moment the page opens (works when the browser allows sound without a tap,
// e.g. Chrome started with --autoplay-policy=no-user-gesture-required); otherwise the first tap anywhere starts it
if (!/[?&]sound=0/.test(location.search)) { try { setSound(true); } catch (_) {} }
setInterval(() => { let el = document.getElementById('sndhint'); const need = !/[?&]sound=0/.test(location.search) && !soundUser && !(soundOn && AC && AC.state === 'running');
  if (need && !el) { el = document.createElement('div'); el.id = 'sndhint'; el.textContent = '♪ Tap anywhere for sound'; el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99999;padding:12px 22px;border-radius:999px;background:rgba(20,18,42,.88);color:#fff4e2;font:600 17px "Atkinson Hyperlegible",sans-serif;letter-spacing:.04em;box-shadow:0 0 24px rgba(255,210,120,.35);pointer-events:none'; document.body.appendChild(el); }
  if (!need && el) el.remove(); }, 600);
// small corner label: which live connection this screen is on. Every screen must show the same one to stay in sync.
const BUILD_ID = '__BUILD__';
// every screen keeps itself on the newest version: if a newer one is live, it reloads itself (never in the middle of someone building)
if (/^https?:$/.test(location.protocol)) setInterval(() => { fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).then(t => { const m = t.match(/="(\d\d-\d\d \d\d:\d\d)"/); if (m && m[1] !== BUILD_ID && m[1] > BUILD_ID && !(S.you && !S.you.placed) && !WALLGHOST) location.reload(); }).catch(() => {}); }, 30000);
setInterval(() => { let el = document.getElementById('linkbadge'); if (!el) { el = document.createElement('div'); el.id = 'linkbadge'; el.style.cssText = 'position:fixed;right:10px;bottom:8px;z-index:99998;font:600 12px "Atkinson Hyperlegible",sans-serif;padding:4px 10px;border-radius:999px;background:rgba(10,10,30,.6);pointer-events:none'; document.body.appendChild(el); }
  const on = document.documentElement.dataset.relay === 'on', room = (new URLSearchParams(location.search).get('room') || 'show'); const where = window.SAMESKY_RELAY ? 'laptop' : 'online';
  el.style.color = on ? '#9be7b0' : '#ff9a8a'; el.textContent = (on ? '● live' : '○ not connected') + ' · ' + where + ' · ' + room + ' · ' + BUILD_ID; }, 1000);
window.__snd = () => ({ on: soundOn, state: AC && AC.state, music: !!musicSrc, sfx: Object.keys(SFX).filter(k => SFX[k]) });
function setSound(on) { soundOn = on; if (on) { audioInit(); AC.resume(); sfxLoad(); startMusic(); musicBox(); master.gain.setTargetAtTime(.8, AC.currentTime, .5); } else if (master) master.gain.setTargetAtTime(0, AC.currentTime, .3); const sb = $('#bSound'); if (sb) sb.textContent = '♪ Sound: ' + (on ? 'on' : 'off'); }
function chime(hue) { if (!soundOn || !AC) return; const base = [523.25, 587.33, 659.25, 783.99, 880][Math.floor(((hue % 360) + 360) % 360 / 72) % 5]; const t = AC.currentTime;[1, 1.5, 2, 3].forEach((m, i) => { const o = AC.createOscillator(); o.frequency.value = base * m; const g = AC.createGain(); g.gain.setValueAtTime(0, t + i * .09); g.gain.linearRampToValueAtTime(.045 / (i + 1), t + i * .09 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + 2.8); o.connect(g); g.connect(AC.destination); o.start(t + i * .09); o.stop(t + 3.2); }); }
function whoosh() { if (!soundOn || !AC) return; const t = AC.currentTime, n = AC.createBufferSource(); const b = AC.createBuffer(1, AC.sampleRate * 1.6, AC.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + 1.4); const g = AC.createGain(); g.gain.value = .25; n.connect(f); f.connect(g); g.connect(AC.destination); n.start(); }
function tick() { if (!soundOn || !AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 1200; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .08); o.connect(g); g.connect(AC.destination); o.start(); o.stop(t + .1); }

/* ============ postcard: your home and its neighbours ============ */
const _nc = new THREE.PerspectiveCamera(30, 1, .1, 400);
function neighbourShot() {
  const hw = heroWorld(S.you), n = hw.clone().normalize();
  const toCam = camera.position.clone().sub(hw); const t = toCam.sub(n.clone().multiplyScalar(toCam.dot(n))).normalize();
  if (!isFinite(t.x)) t.set(0, 0, 1);
  _nc.aspect = renderer.domElement.width / renderer.domElement.height; _nc.updateProjectionMatrix();
  _nc.position.copy(hw).addScaledVector(n, 5.6).addScaledVector(t, 10.5); _nc.up.copy(n); _nc.lookAt(hw.clone().addScaledVector(n, .9)); _nc.updateMatrixWorld();
  const wasWalk = WK.on; if (!wasWalk) closeLook(true); const rp = composer.passes[0], oc = rp.camera; rp.camera = _nc; composer.render(); rp.camera = oc; if (!wasWalk) closeLook(false);
  return renderer.domElement.toDataURL('image/jpeg', .93);
}
/* ============ same sky: a constellation everyone shares ============ */
let CON = null;
const CONS = [
  { name: 'Orion', sub: 'seen from every continent', x: 0, y: 2.4, s: 1.0, pts: [[-1.6, 3.2], [1.9, 2.9], [-.55, .1], [0, 0], [.55, -.1], [-1.5, -3.1], [1.8, -3.3], [0, 4.2]], lines: [[7, 0], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  { name: 'Big Dipper', sub: 'the north', x: -1, y: 4.2, s: .7, pts: [[-3, .6], [-1.9, .9], [-.9, .6], [0, 0], [.2, -1.3], [1.7, -1.4], [1.9, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: 'Southern Cross', sub: 'the south', x: 1, y: 4.2, s: .75, pts: [[0, 2], [0, -2], [-1.3, .3], [1.2, .6], [.6, -.9]], lines: [[0, 1], [2, 3]] }
];
function showConstellation() {
  if (CON) scene.remove(CON.g);
  if (!camera.parent) scene.add(camera);
  const g = new THREE.Group(); const D = 40, hh = D * Math.tan(camera.fov * Math.PI / 360), hw = hh * camera.aspect;
  const items = [];
  CONS.forEach((c, ci) => {
    const sc = hh * [.075, .1, .085][ci]; const cx = c.x * Math.min(hw * .58, hh * 1.5), cy = hh * (c.x ? .7 : .55);
    const P = c.pts.map(([x, y]) => V3(cx + x * sc, cy + y * sc, -D));
    const geo = new THREE.BufferGeometry().setFromPoints(P);
    const pm = new THREE.PointsMaterial({ map: GLOW, color: new THREE.Color(0xfff2c8).multiplyScalar(2.2), size: sc * 1.9, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pts = new THREE.Points(geo, pm); pts.renderOrder = 20; g.add(pts);
    const segs = [], dots = []; c.lines.forEach(([a, b]) => { segs.push(P[a], P[b]); for (let k = 1; k < 8; k++) dots.push(P[a].clone().lerp(P[b], k / 8)); });
    const dm = new THREE.PointsMaterial({ map: GLOW, color: new THREE.Color(0x9fc4ff).multiplyScalar(1.4), size: sc * .55, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }); const dp = new THREE.Points(new THREE.BufferGeometry().setFromPoints(dots), dm); dp.renderOrder = 19; g.add(dp);
    const lg = new THREE.BufferGeometry().setFromPoints(segs);
    const lm = new THREE.LineBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0, depthTest: false, toneMapped: false }); const ln = new THREE.LineSegments(lg, lm); ln.renderOrder = 19; g.add(ln);
    const lab = textSprite(c.name, sc * 3.6, '#fff1d0', '700 64px "Atkinson Hyperlegible", sans-serif', 'rgba(16,14,40,.35)'); lab.material.depthTest = false; lab.material.opacity = 0; lab.renderOrder = 21;
    const minY = Math.min(...P.map(v => v.y)); lab.position.set(cx, minY - sc * .9, -D); g.add(lab);
    items.push({ pm, lm, lab, dm, dg: dp.geometry, nd: dots.length, delay: ci * 1.1, n: c.lines.length, lg });
  });
  camera.add(g); CON = { g, items, t0: S.t };
}
function updConstellation() {
  if (!CON) return; const age = S.t - CON.t0, out = age > 11 ? clamp(1 - (age - 11) / 1.5, 0, 1) : 1;
  for (const it of CON.items) { const a = clamp((age - it.delay) / 1.2, 0, 1) * out; it.pm.opacity = a; it.lab.material.opacity = a * .95;
    const draw = clamp((age - it.delay - .6) / 2, 0, 1); it.lg.setDrawRange(0, Math.ceil(draw * it.n) * 2); it.lm.opacity = .8 * out; it.dg.setDrawRange(0, Math.ceil(draw * it.nd)); it.dm.opacity = .9 * out; }
  if (age > 12.6) { camera.remove(CON.g); CON = null; }
}
/* ============ main loop ============ */
let last = performance.now();
function loop(now) {
  perfTick(now, now - last);
  const dt = Math.min(.05, (now - last) / 1000); last = now; S.t += dt;
  if (S.speaking) voiceTick(dt);
  // hum ripple
  const humAge = S.t - S.humT0;
  for (const h of S.homes) {
    if (h.lit < h.litTarget) h.lit = Math.min(h.litTarget, h.lit + dt * .9);
    if (h.finalizing) { h.build = Math.min(h.floors, h.build + dt * 1.8); if (h.build >= h.floors - .01) h.roofP = Math.min(1, h.roofP + dt * 1.3); if (h.roofP >= 1) h.finalizing = false; }
    let b = Math.max(0, h.boost - dt * .8);
    if (humAge < 5 && S.you) { const da = (h.d === 'mem' || S.you.d === 'mem') ? 1.6 : h.slot.d.angleTo(S.you.slot.d) * 4; const w = Math.exp(-Math.pow(humAge * 3 - da, 2)) * S.hum; b = Math.max(b, w * 1.2); }
    h.boost = b; updateHouse(h, dt);
  }
  fitHomes(dt);
  // lanterns
  if (lanterns) { lanterns.geometry.setDrawRange(0, Math.ceil(lanterns.userData.data.length * PERF.lanternFrac)); const p = lanterns.geometry.attributes.position, data = lanterns.userData.data; data.forEach((l, i) => { l.h += dt * l.sp; if (l.h > 7) l.h = 0; const r = surfR(l.d) + .3 + l.h; p.setXYZ(i, l.d.x * r + Math.sin(S.t + i) * .1, l.d.y * r, l.d.z * r); }); p.needsUpdate = true; lanterns.material.opacity = 1; }
  clouds.forEach(c => { const u = c.userData; const a = u.a + S.t * u.sp; c.position.set(Math.cos(a) * u.r, u.y, Math.sin(a) * u.r); c.rotation.y = -a; });
  if (stars) stars.material.opacity = .75 + .2 * Math.sin(S.t * .7);
  if (ocean) ocean.rotation.y += dt * .01;
  for (const f of props) f(dt);
  walkTick(dt); updCamera(dt); planetMirror(dt); updateLinks(); updSparks(dt); updStars(); updPlane(); updOverlays();
  if (S.shownWords < S.words) S.shownWords = Math.min(S.words, S.shownWords + Math.max(1, (S.words - S.shownWords) * dt * 3));
  renderCount();
  if (S.neighShot && S.you && S.you.anchor) { const cb = S.neighShot; S.neighShot = null; try { cb(neighbourShot()); } catch (e) { console.warn(e); cb(null); } }
  updConstellation();
  composer.render();
  if (S.capture) { const cb = S.capture; S.capture = null; try { cb(renderer.domElement.toDataURL('image/jpeg', .92)); } catch (e) { cb(null); } }
  requestAnimationFrame(loop);
}

/* ============ phone flow ============ */
const F = { prompt: 0, who: '', d: null, text: '', mood: null, link: null, winNo: 0, forceLantern: false, starMade: false };
let cur = 0;
function go(n) { cur = n; $$('.scr').forEach(s => { const k = +s.dataset.s; s.classList.toggle('on', k === n); s.classList.toggle('gone', k < n); }); markStep(n); onEnter(n); tick(); }
function onEnter(n) {
  if (n === 1) showPrompt();
  if (n === 3) $('#speakQ').textContent = PROMPTS[F.prompt];
  if (n === 4) enterCheck();
  if (n === 5) { const pl = $('#plane'); pl.classList.remove('fly', 'fold'); void pl.offsetWidth; pl.classList.add('fold'); $('#lookwall').classList.remove('on'); $('#arrows').style.opacity = 1; $('#throwBtn').disabled = false; }
  if (n === 7) renderPostcard();
  if (n === 7 || n === 8) renderVotes();
}
$$('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
function showPrompt() { $('#ptext').textContent = PROMPTS[F.prompt]; $('#pnum').textContent = F.prompt + 1; }
$('#shuffle').onclick = () => { F.prompt = (F.prompt + 1) % PROMPTS.length; $('.pcard').animate([{ transform: 'rotate(-1.2deg)' }, { transform: 'rotate(3deg) translateX(14px)', opacity: .3 }, { transform: 'rotate(-1.2deg)' }], { duration: 420 }); setTimeout(showPrompt, 180); };
$('#pickq').onclick = () => go(2);
$('#whochips').innerHTML = WHO.map(w => `<button class="chip">${w}</button>`).join('');
$$('#whochips .chip').forEach(c => c.onclick = () => { $$('#whochips .chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); $('#who').value = c.textContent; F.who = c.textContent; checkWhere(); });
$('#who').oninput = e => { F.who = e.target.value.trim(); checkWhere(); };
$$('.wopt').forEach(b => b.onclick = () => chooseWhere(b.dataset.d));
function chooseWhere(d) { F.d = d; $$('.wopt').forEach(x => x.classList.toggle('on', x.dataset.d === d)); placeYou(d); $('#lookup').classList.add('on'); checkWhere(); }
function checkWhere() { $('#whereNext').disabled = !(F.d && F.who); }
$('#whereNext').onclick = () => go(3);

function removeYou() { const h = S.you; if (!h || h.placed) return; if (h.slot) h.slot.used = null; h.mesh.parent && h.mesh.parent.remove(h.mesh); S.homes = S.homes.filter(x => x !== h); S.you = null; }
function placeYou(d) {
  removeYou();
  let place;
  if (d === 'mem') place = memOrbit(S.homes.length);
  else { place = { slot: emptiestSlot(d) || slots[d][0] }; }
  const h = makeHome({ q: '', from: F.who || 'someone', mood: 'calm', floors: 1, roof: 0, extra: { build: 0, roofP: 0, lit: 0, litTarget: 0, isYou: true, w: .95 } }, d, place);
  if (place.slot) place.slot.used = h; h.hue = 210; S.homes.push(h); S.you = h; buildHouse(h); focusOn(h);
  setTimeout(() => { if (S.you === h && h.build < .05) smallTag(h, 'your home ✦'); }, 900);
}

/* voice */
let V;
function resetVoice() { V = { t: 0, lv: 0, peak: 0, pitchSum: 0, pitchN: 0, hist: [], sim: false, rec: null, stream: null, an: null, buf: null, text: '' }; }
resetVoice();
const SAMPLE_TEXT = 'Beta, eat first. Then do your big important computer things.';
$('#mic').onclick = () => S.speaking ? stopVoice() : startVoice(false);
$('#sample').onclick = () => { if (!S.speaking) startVoice(true); };
$('#typeit').onclick = () => { if (S.speaking) stopVoice(); V.t = Math.max(V.t, 3); V.text = ''; finalizeVoice(); go(4); setTimeout(() => $('#said').focus(), 400); };
async function startVoice(sim) {
  if (!S.you) placeYou(F.d || 'near');
  resetVoice(); V.sim = sim; S.speaking = true; $('#mic').classList.add('rec'); $('#speakNext').disabled = true; $('#transcript').classList.remove('empty'); $('#transcript').textContent = sim ? '' : '…';
  const h = S.you; h.build = 0; h.roofP = 0; h.floors = 1; h.finalizing = false; buildHouse(h); focusOn(h); smallTag(h, 'listening… your voice is unfolding this');
  if (!sim) {
    try { V.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); audioInit(); AC.resume(); const src = AC.createMediaStreamSource(V.stream); V.an = AC.createAnalyser(); V.an.fftSize = 2048; src.connect(V.an); V.buf = new Float32Array(V.an.fftSize); }
    catch (e) { toast('Mic is blocked here, so this is a sample voice.'); V.sim = true; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!V.sim && SR) { try { const r = new SR(); r.continuous = true; r.interimResults = true; r.lang = 'en-US'; r.onresult = e => { let t = ''; for (const x of e.results) t += x[0].transcript; V.text = t; $('#transcript').textContent = t; }; r.start(); V.rec = r; } catch (e) { } }
  }
  setTimeout(() => { if (S.speaking && V.t >= 11.5) stopVoice(); }, 12000);
}
function autoPitch(b, sr) { let best = -1, bc = 0; const n = b.length / 2; for (let o = Math.floor(sr / 500); o < Math.floor(sr / 70); o++) { let c = 0; for (let i = 0; i < n; i++)c += b[i] * b[i + o]; if (c > bc) { bc = c; best = o; } } return best > 0 ? sr / best : 0; }
const roofFor = p => p < 150 ? 0 : p < 185 ? 4 : p < 225 ? 1 : p < 265 ? 2 : 3;
let lastFloors = 1;
function voiceTick(dt) {
  V.t += dt; let lv = 0, pitch = 0;
  if (V.sim) { const t = V.t; const sy = Math.max(0, Math.sin(t * 9.5) * Math.sin(t * 2.3 + 1)) * .9; lv = clamp(.15 + sy * .85 + Math.random() * .1, 0, 1); if (t > 5.6) lv *= .2; pitch = 205 + Math.sin(t * 3) * 30; const n = Math.floor(clamp(t / 5.4, 0, 1) * SAMPLE_TEXT.length); V.text = SAMPLE_TEXT.slice(0, n); $('#transcript').textContent = V.text || '…'; if (t > 6.4) { stopVoice(); return; } }
  else if (V.an) { V.an.getFloatTimeDomainData(V.buf); let s = 0; for (const x of V.buf) s += x * x; lv = clamp(Math.sqrt(s / V.buf.length) * 7, 0, 1); if (lv > .12) pitch = autoPitch(V.buf, AC.sampleRate); }
  V.lv = lerp(V.lv, lv, .4); V.peak = Math.max(V.peak, V.lv); if (pitch > 60 && pitch < 500) { V.pitchSum += pitch; V.pitchN++; }
  V.hist.push(V.lv); if (V.hist.length > 60) V.hist.shift(); drawWave(); $('.micwrap').style.setProperty('--lv', V.lv.toFixed(3));
  const h = S.you; const fl = clamp(1 + Math.floor(V.t / 2.2), 1, 4);
  if (fl !== lastFloors || h.floors !== fl) { h.floors = fl; lastFloors = fl; const b = h.build; buildHouse(h); h.build = b; }
  h.build = Math.min(h.floors, h.build + dt * (.15 + V.lv * 1.5));
  if (Math.random() < V.lv * .6) { const p = heroWorld(h); burst(p, 45, 3, 1.5); }
  const ap = V.pitchN ? V.pitchSum / V.pitchN : 180;
  $('#vstats').innerHTML = `<span>${h.floors} floor${h.floors > 1 ? 's' : ''} · how long you talk</span><span>${ROOFS[roofFor(ap)].replace(/^a /, '')} · your pitch</span><span>glow ${Math.round(V.peak * 100)}% · loudness</span>`;
}
function drawWave() { const c = $('#wave'), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const n = 60, w = c.width / n; V.hist.forEach((v, i) => { const hh = Math.max(4, v * c.height * .95); g.fillStyle = i === V.hist.length - 1 ? '#d6463a' : '#2b4ea2'; g.globalAlpha = .25 + .75 * (i / V.hist.length); g.beginPath(); g.roundRect(i * w + 2, (c.height - hh) / 2, w - 4, hh, 3); g.fill(); }); g.globalAlpha = 1; }
function stopVoice() { if (!S.speaking) return; S.speaking = false; $('#mic').classList.remove('rec'); if (V.rec) try { V.rec.stop(); } catch (e) { } if (V.stream) V.stream.getTracks().forEach(t => t.stop()); finalizeVoice(); $('#speakNext').disabled = false; hideTag(); if (!V.text && !V.sim) $('#transcript').textContent = '(Type what they said on the next screen.)'; }
function finalizeVoice() {
  const h = S.you; const ap = V.pitchN ? V.pitchSum / V.pitchN : 190; const words = wordsOf(V.text).length || 8; const dur = Math.max(V.t, 2.5);
  const b = h.build; h.floors = clamp(1 + Math.floor(dur / 2.4), 1, 4); h.roof = roofFor(ap); h.w = clamp(1.25 - (words / dur) * .09, .78, 1.2); h.glow = clamp(.75 + V.peak * .7, .8, 1.4);
  F.text = V.text; F.mood = guessMood(V.text || ''); h.mood = F.mood; h.hue = MOODS[F.mood].h; buildHouse(h); h.build = Math.min(b, h.floors); h.finalizing = true;
  $('#vstats').innerHTML = `<span>${h.floors} floor${h.floors > 1 ? 's' : ''}</span><span>${ROOFS[h.roof].replace(/^a /, '')}</span><span>glow ${Math.round(h.glow * 70)}%</span><span>✦ unfolded from your voice</span>`;
}
$('#speakNext').onclick = () => go(4);
function enterCheck() { if (S.speaking) stopVoice(); $('#said').value = F.text || ''; $('#fromline').textContent = '— ' + (F.who || 'someone'); F.mood = F.mood || guessMood(F.text || ''); renderMoods(); $('#aiwarn').classList.remove('on'); $('#foldit').textContent = 'Fold it into a plane ✦'; }
function renderMoods() {
  $('#guess').innerHTML = `The AI thinks this feels like <b>${MOODS[F.mood].label}</b>. You get the final say: tap to change it and watch your house change color.`;
  $('#moods').innerHTML = Object.keys(MOODS).map(k => `<button class="chip${k === F.mood ? ' on' : ''}" data-m="${k}" style="${k === F.mood ? `background:hsl(${MOODS[k].h},55%,40%);border-color:hsl(${MOODS[k].h},55%,40%)` : ''}">${MOODS[k].label}</button>`).join('');
  $$('#moods .chip').forEach(c => c.onclick = () => { F.mood = c.dataset.m; setMood(F.mood); renderMoods(); tick(); });
}
function setMood(m) { if (S.you) { S.you.mood = m; setHouseHue(S.you, MOODS[m].h); burst(heroWorld(S.you), MOODS[m].h, 25, 1.5); } }
$('#said').oninput = e => { F.text = e.target.value; $('#aiwarn').classList.toggle('on', looksAI(F.text)); };
$('#foldit').onclick = () => { F.text = $('#said').value.trim(); if (!F.text) { toast('Write what they said first.'); return; } if (looksAI(F.text) && !F.forceLantern) { $('#aiwarn').classList.add('on'); $('#foldit').textContent = 'Send anyway (it stays a lantern)'; F.forceLantern = true; return; } go(5); };

/* throw */
let tz0 = null;
$('#throwzone').addEventListener('pointerdown', e => { tz0 = e.clientY; });
$('#throwzone').addEventListener('pointerup', e => { if (tz0 !== null && tz0 - e.clientY > 50) throwIt(); tz0 = null; });
$('#throwBtn').onclick = () => throwIt();
function throwIt() {
  if (S.plane || cur !== 5 || $('#throwBtn').disabled) return; if (S.speaking) stopVoice(); F.text = ($('#said').value || F.text || V.text || '').trim(); $('#throwBtn').disabled = true; const pl = $('#plane'); pl.classList.remove('fold'); pl.classList.add('fly'); $('#arrows').style.opacity = 0; setTimeout(() => $('#lookwall').classList.add('on'), 500); whoosh();
  const h = S.you; h.q = F.text; h.from = F.who || 'someone'; h.words = wordsOf(F.text).length; h.topics = topicsOf(F.text); h.human = !looksAI(F.text); h.placed = true; focusOn(h);
  setTimeout(() => { const start = camera.position.clone().add(V3(4, -3, -3)); S.plane = { h, t0: S.t, dur: 2.4, start }; planeMesh.visible = true; }, 400);
}
const _pp = V3(), _pn = V3();
function updPlane() {
  const P = S.plane; if (!P) return; const k = clamp((S.t - P.t0) / P.dur, 0, 1), e = ease(k); const end = heroWorld(P.h).add(V3(0, 0, .3)); const ctrl = P.start.clone().add(end).multiplyScalar(.5).add(V3(0, 5, 0));
  const at = t => { const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; return V3(P.start.x * a + ctrl.x * b + end.x * c, P.start.y * a + ctrl.y * b + end.y * c, P.start.z * a + ctrl.z * b + end.z * c); };
  _pp.copy(at(e)); _pn.copy(at(Math.min(1, e + .02))); planeMesh.position.copy(_pp); planeMesh.lookAt(_pn); planeMesh.scale.setScalar(.9 - e * .4);
  if (Math.random() < .8) spark(_pp, V3((Math.random() - .5) * .6, (Math.random() - .5) * .6, (Math.random() - .5) * .6), new THREE.Color(2, 1.8, 1.4), .8);
  if (k >= 1) { S.plane = null; planeMesh.visible = false; ignite(P.h); }
}
function ignite(h) {
  F.winNo = S.homes.filter(x => x.human && x.lit > .5).length + 1; $('#winno').textContent = F.winNo;
  if (h.human) {
    h.litTarget = 1; chime(h.hue); burst(heroWorld(h), h.hue, 220, 5); S.words += h.words; focusOn(h); showTag(h, 6000);
    caption(`<small>Window #${F.winNo} just lit · ${distWord[h.d]}</small><q>${esc(h.q)}</q><em>— ${esc(h.from)}</em>`, 7000);
    $('#litwin').style.setProperty('--wc', `hsl(${h.hue},95%,62%)`); go(6); setTimeout(() => connect(h), 4300);
  } else { h.litTarget = 0; focusOn(h); caption(`<small>This window stays a lantern</small><q>Only human words light up here.</q><em>— Same Sky</em>`, 6000); go(6); $('#getcard').disabled = false; setTimeout(idle, 7000); }
}
function connect(h) {
  let best = null, bs = -1; for (const o of S.homes) { if (o === h || !o.human || o.lit < .5) continue; let s = 0; for (const t of h.topics) if (o.topics.has(t)) s += 2; if (o.mood === h.mood) s += 1; if (o.d !== h.d) s += 1; s += Math.random() * .3; if (s > bs) { bs = s; best = o; } }
  if (!best) return; F.link = best; addLink(h, best); sfx('connect'); if (IS_STATION && h === S.you) focusOn(h); else focusPairOn(h, best); chime(best.hue + 40);
  caption(`<small>✦ Two homes, connected</small><div class="pair"><div><q>${esc(h.q)}</q><em>— ${esc(h.from)}</em></div><div class="knot">✦</div><div><q>${esc(best.q)}</q><em>— ${esc(best.from)}</em></div></div>`, 8000, true);
  $('#conn').innerHTML = `<small>Someone here carries something like yours</small><q>${esc(best.q)}</q><em>— their ${esc(best.from.replace(/^my /i, ''))}, ${distWord[best.d]}</em>`; $('#conn').classList.add('on');
  $('#together').classList.add('on'); $('#getcard').disabled = false;
}

/* two-person hold */
let holdState = { me: false, them: false, prog: 0, raf: 0 };
const hold = $('#hold');
function holdDown() { if (F.starMade) return; holdState.me = true; hold.classList.add('down'); tick(); clearTimeout(holdState.tm); holdState.tm = setTimeout(() => { if (holdState.me) { holdState.them = true; $('#stranger').textContent = 'Someone is holding too ✦'; $('#stranger').classList.add('on'); } }, 700); runHold(); }
function holdUp() { holdState.me = false; hold.classList.remove('down'); }
hold.addEventListener('pointerdown', e => { e.preventDefault(); holdDown(); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, holdUp));
let lanternsUp = null;
function runHold() {
  cancelAnimationFrame(holdState.raf);
  const stepF = () => {
    const both = holdState.me && holdState.them;
    holdState.prog = clamp(holdState.prog + (both ? .012 : -.02), 0, 1);
    $('#holdring').style.strokeDashoffset = 314 * (1 - holdState.prog);
    if (both && !lanternsUp && S.you && F.link) { lanternsUp = makeStar(S.you, F.link); focusPairOn(S.you, F.link); }
    if (holdState.prog >= 1) { F.starMade = true; hold.textContent = '✦'; $('#stranger').textContent = 'You two just made a star. It stays in the sky all weekend.'; caption(`<small>✦ Two strangers made a star</small><q>${esc(F.who || 'Someone')}’s words and ${esc(F.link.from.replace(/^my /i, ''))}’s words, together.</q><em>— look up</em>`, 6500); setTimeout(() => { if (!S.auto) idle(); }, 6500); return; }
    if (holdState.me || holdState.prog > 0) holdState.raf = requestAnimationFrame(stepF);
  };
  stepF();
}
/* hum */
$('#hum').onclick = async () => {
  if (!S.you) return; S.humT0 = S.t; S.hum = 1; focusPairOn(S.you, S.you); idle(); S.zoom = .85; toast('Humming… watch the windows ripple out from yours'); chime(S.you.hue);
  setTimeout(() => { S.zoom = 1; }, 5000);
};
$('#getcard').onclick = () => go(7);

/* keepsake */
$('#flip').onclick = () => { $('#flip').classList.toggle('back'); tick(); };
$('#sendit').onclick = async () => { const h = S.you || {}; const txt = `${F.who || 'Hey'}, I put something you said on a tiny glowing world in Palo Alto tonight: “${h.q || F.text}” I think about it a lot. Calling you this week.`; try { if (navigator.share && !S.auto) { await navigator.share({ title: 'A postcard from Same Sky', text: txt }); return; } } catch (e) { } try { await navigator.clipboard.writeText(txt); toast('Message copied. Paste it to ' + (F.who || 'them') + ' ✦'); } catch (e) { toast('“' + txt.slice(0, 70) + '…”'); } };
$('#savecard').onclick = () => { const c = document.createElement('canvas'); c.width = 1000; c.height = 1300; const g = c.getContext('2d'); g.fillStyle = '#e9dfcd'; g.fillRect(0, 0, 1000, 1300); g.drawImage($('#pcF'), 0, 0); g.drawImage($('#pcB'), 0, 660); const a = document.createElement('a'); a.download = 'same-sky-postcard.png'; a.href = c.toDataURL('image/png'); a.click(); toast('Postcard saved'); };
$('#findme').onclick = () => { if (!S.you) return; focusOn(S.you); burst(heroWorld(S.you), S.you.hue, 120, 4); chime(S.you.hue); setTimeout(() => { if (!S.auto && !S.finale) idle(); }, 6000); };
let padX = null; const pad = $('#spinpad');
pad.addEventListener('pointerdown', e => { padX = e.clientX; pad.setPointerCapture(e.pointerId); });
pad.addEventListener('pointermove', e => { if (padX === null) return; const dx = e.clientX - padX; padX = e.clientX; spinBy(dx * .012, 0); });
pad.addEventListener('pointerup', () => padX = null);
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2600); }

function wrap(g, t, mw) { const w = t.split(' '); const out = []; let line = ''; for (const x of w) { const tt = line ? line + ' ' + x : x; if (g.measureText(tt).width > mw && line) { out.push(line); line = x; } else line = tt; } if (line) out.push(line); return out; }
function renderPostcard() {
  const h = S.you || S.homes[0];
  const draw = (shot) => {
    const c = $('#pcF'), g = c.getContext('2d'); const Wc = 1000, Hc = 640;
    g.fillStyle = '#1b1446'; g.fillRect(0, 0, Wc, Hc);
    if (shot) { const img = new Image(); img.onload = () => { const s = Math.max(Wc / img.width, Hc / img.height) * 1.0; const iw = img.width * s, ih = img.height * s; g.drawImage(img, (Wc - iw) / 2, (Hc - ih) / 2, iw, ih); deco(); }; img.src = shot; } else deco();
    function deco() {
      const vg = g.createLinearGradient(0, Hc * .45, 0, Hc); vg.addColorStop(0, 'rgba(10,8,30,0)'); vg.addColorStop(1, 'rgba(10,8,30,.75)'); g.fillStyle = vg; g.fillRect(0, 0, Wc, Hc);
      g.save(); g.translate(880, 120); g.rotate(.06); g.fillStyle = '#fff8ec'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(-52 + i * 104 / 11, -66, 5, 0, 6.28); g.arc(-52 + i * 104 / 11, 66, 5, 0, 6.28); g.fill(); } g.fillRect(-54, -68, 108, 136);
      const sg = g.createLinearGradient(0, -58, 0, 58); sg.addColorStop(0, '#1b2350'); sg.addColorStop(.6, `hsl(${h.hue},45%,40%)`); sg.addColorStop(1, '#e98a5a'); g.fillStyle = sg; g.fillRect(-46, -60, 92, 120);
      g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(0, 10, 24, 0, 6.28); g.fill(); g.fillStyle = `hsl(${h.hue},70%,60%)`; g.beginPath(); g.moveTo(-8, 4); g.lineTo(-8, -6); g.lineTo(0, -13); g.lineTo(8, -6); g.lineTo(8, 4); g.fill();
      g.fillStyle = '#ffe9b8'; g.font = '600 12px Gloock, Georgia, serif'; g.textAlign = 'center'; g.fillText('SAME SKY', 0, -38); g.font = '11px Atkinson Hyperlegible, sans-serif'; g.fillText('NODE · 2026', 0, 50); g.restore();
      g.save(); g.translate(760, 190); g.strokeStyle = 'rgba(255,240,220,.6)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 50, 0, 6.28); g.stroke(); g.beginPath(); g.arc(0, 0, 38, 0, 6.28); g.stroke(); g.fillStyle = 'rgba(255,240,220,.8)'; g.font = '700 11px Atkinson Hyperlegible, sans-serif'; g.textAlign = 'center'; g.fillText('PALO ALTO', 0, -10); g.font = '600 13px Atkinson Hyperlegible, sans-serif'; g.fillText('DEC 6 2026', 0, 6); g.font = '700 10px Atkinson Hyperlegible, sans-serif'; g.fillText('WINDOW #' + (F.winNo || 1), 0, 21); g.restore();
      g.save(); g.font = 'italic 600 38px Gloock, Georgia, serif'; g.fillStyle = '#fff7ea'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 14; g.textAlign = 'left'; const lines = wrap(g, '“' + (h.q || F.text) + '”', 560); const qy = Hc - 50 - lines.length * 44; lines.forEach((l, i) => g.fillText(l, 46, qy + i * 44)); g.font = '700 34px Nanum Pen Script, cursive'; g.fillStyle = `hsl(${(h.hue + 20) % 360},90%,78%)`; g.fillText('— ' + (h.from || F.who), 50, qy + lines.length * 44 + 4); g.restore();
    }
    const b = $('#pcB'), k = b.getContext('2d'); const link = F.link; k.fillStyle = '#fbf4e8'; k.fillRect(0, 0, Wc, Hc);
    k.save(); k.beginPath(); k.rect(0, 0, Wc, Hc); k.rect(22, 22, Wc - 44, Hc - 44); k.clip('evenodd'); for (let i = -40; i < Wc + Hc; i += 40) { k.fillStyle = (i / 40) % 2 ? '#2b4ea2' : '#d6463a'; k.beginPath(); k.moveTo(i, 0); k.lineTo(i + 20, 0); k.lineTo(i + 20 - Hc, Hc); k.lineTo(i - Hc, Hc); k.fill(); } k.restore();
    k.strokeStyle = '#d9ccb4'; k.lineWidth = 2; k.beginPath(); k.moveTo(560, 70); k.lineTo(560, Hc - 70); k.stroke();
    k.fillStyle = '#d6463a'; k.font = '700 15px Atkinson Hyperlegible, sans-serif'; k.textAlign = 'left'; k.fillText(link ? 'A STRANGER AT NODE LEFT THIS FOR YOU' : 'YOUR WORDS, LIT AT NODE', 64, 92);
    k.fillStyle = '#1c2340'; k.font = '700 44px Nanum Pen Script, cursive'; const bl = wrap(k, '“' + (link ? link.q : h.q) + '”', 450); bl.forEach((l, i) => k.fillText(l, 64, 160 + i * 48));
    k.fillStyle = '#d6463a'; k.font = '700 32px Nanum Pen Script, cursive'; k.fillText('— ' + (link ? ('their ' + link.from.replace(/^my /i, '')) : h.from), 70, 160 + bl.length * 48 + 8);
    if (F.starMade) { k.fillStyle = '#b8801d'; k.font = '700 15px Atkinson Hyperlegible, sans-serif'; k.fillText('✦ YOU MADE A STAR TOGETHER', 64, Hc - 130); }
    k.fillStyle = '#857d6c'; k.font = '15px Atkinson Hyperlegible, sans-serif'; k.fillText('Same Sky · only people turn the lights on', 64, Hc - 96); k.fillText(`words by hand: ${wordsOf(h.q || '').length} · generated: 0`, 64, Hc - 72);
    k.strokeStyle = '#cbbca1'; k.setLineDash([6, 5]); k.strokeRect(840, 70, 96, 112); k.setLineDash([]); k.fillStyle = '#b2a58e'; k.font = '12px Atkinson Hyperlegible'; k.textAlign = 'center'; k.fillText('PLACE', 888, 120); k.fillText('A CALL HERE', 888, 138);
    k.textAlign = 'left'; k.strokeStyle = '#d9ccb4';[300, 380, 460].forEach(y => { k.beginPath(); k.moveTo(600, y); k.lineTo(930, y); k.stroke(); });
    k.fillStyle = '#1c2340'; k.font = '700 42px Nanum Pen Script, cursive'; k.fillText('To: ' + (F.who || 'you'), 605, 290); k.font = '600 29px Nanum Pen Script, cursive'; k.fillText('wherever you are tonight', 605, 370); k.fillText('Window #' + (F.winNo || 1) + ', Same Sky', 605, 450);
    $('#sendit').textContent = 'Send it to ' + (F.who || 'them') + ' ✦';
  };
  // take a snapshot of the world focused on your house
  focusOn(h); setTimeout(() => { S.capture = shot => draw(shot); }, 1400); draw(null);
}

/* ============ walkthrough steps panel ============ */
const STEPS = [
  { t: 'Walk in', v: 'A tiny glowing world turns slowly on the wall. Every few seconds a window brightens and its words float up. Anyone can drag it to spin it.', why: 'The room is alive before anyone touches anything.' },
  { t: 'Step up and pick a question', v: 'The controller opens an airmail postcard. Funny and tender questions rotate.', why: 'No app, no login, 30 seconds.' },
  { t: 'Who and where', v: 'Close by lands in front of you. Across an ocean lands on the other side of the world. Only in memory becomes a floating island. The world turns to show you your plot.', why: 'Distance becomes geography.' },
  { t: 'Say it out loud', v: 'Each floor of your house unfolds like paper while you talk. Your pitch picks the roof and your loudness sets the glow.', why: 'WOW 1 · Your voice becomes architecture.', wow: 1 },
  { t: 'You get the final say', v: 'The AI guesses the feeling and you can change it; the house changes color live. AI-sounding text stays a dark lantern.', why: 'The human is literally the loop.' },
  { t: 'Throw it', v: 'A paper plane flies from the crowd into the world and the window bursts into light.', why: 'WOW 2 · A tiny gesture with a giant payoff.', wow: 1 },
  { t: 'You are not alone', v: 'A string of lights arcs over the world to a stranger who said something similar.', why: 'WOW 3 · Strangers connected by what they miss.', wow: 1 },
  { t: 'Make a star together', v: 'If that person is in the room, you both hold a button. Two lanterns rise and become a star that stays in the sky all weekend. Or hum, and every window ripples.', why: 'WOW 4 · It only works with two people.', wow: 1 },
  { t: 'Take it home', v: 'A postcard with a real snapshot of your house on the world, plus a stranger’s line on the back. One tap sends it to the person who said it.', why: 'The last step happens outside the gallery.' },
  { t: 'Vote for the next world', v: 'Every 3 minutes the AI redraws the whole world in a new style: lanterns, origami, pastel paper, space. The crowd votes on which. Every window comes back on, one by one.', why: 'WOW 5 · The AI can change everything except the lights people turned on.', wow: 1 }
];
const stepOfScreen = n => n <= 5 ? n : n === 6 ? (F.link ? 7 : 6) : n === 7 ? 8 : 9;
$('#steps').innerHTML = STEPS.map((s, i) => `<li data-i="${i}"><span class="n">${i + 1}</span><div><b>${s.t}</b><p>${s.v}</p><div class="why${s.wow ? ' wow' : ''}">${s.why}</div></div></li>`).join('');
function markStep(n) { const k = stepOfScreen(n); $$('#steps li').forEach(li => li.classList.toggle('on', +li.dataset.i === k)); }
$$('#steps li').forEach(li => li.onclick = () => toast('Use the phone, or press ▶︎ Walkthrough'));

/* ============ autoplay ============ */
let runId = 0;
async function autoplay() {
  const id = ++runId; S.auto = true; const alive = () => id === runId;
  resetFlow(); await sleep(2800); if (!alive()) return;
  go(1); await sleep(2000); $('#shuffle').click(); await sleep(1300); F.prompt = 0; showPrompt(); await sleep(1100); if (!alive()) return;
  go(2); await sleep(1000); $$('#whochips .chip')[2].click(); await sleep(800); chooseWhere('far'); await sleep(3400); if (!alive()) return;
  go(3); await sleep(1000); startVoice(true); await sleep(7600); if (!alive()) return;
  await sleep(1300); go(4); await sleep(2000); $$('#moods .chip')[5].click(); await sleep(1400); if (!alive()) return;
  go(5); await sleep(1700); throwIt(); await sleep(8000); if (!alive()) return;
  holdDown(); await sleep(4200); holdUp(); await sleep(4200); if (!alive()) return;
  $('#hum').click(); await sleep(4500); if (!alive()) return;
  go(7); await sleep(3800); $('#flip').click(); await sleep(3200); $('#flip').click(); await sleep(1500); if (!alive()) return;
  const pick = candidates[0]; castVote(pick); for (let i = 0; i < 5; i++) castVote(pick, false); await sleep(2600); if (!alive()) return;
  S.auto = false; idle(); switchWorld(pick, 'vote');
}
function resetFlow() {
  if (S.speaking) stopVoice(); removeYou(); hideTag();
  Object.assign(F, { prompt: 0, who: '', d: null, text: '', mood: null, link: null, forceLantern: false, starMade: false });
  holdState = { me: false, them: false, prog: 0, raf: 0 }; lanternsUp = null; hold.innerHTML = '<svg viewBox="0 0 108 108"><circle cx="54" cy="54" r="50" id="holdring"></circle></svg>HOLD'; $('#stranger').textContent = 'waiting for them…'; $('#stranger').classList.remove('on'); $('#together').classList.remove('on');
  $('#who').value = ''; $$('.chip').forEach(c => c.classList.remove('on')); $$('.wopt').forEach(c => c.classList.remove('on')); $('#lookup').classList.remove('on'); $('#whereNext').disabled = true;
  $('#transcript').classList.add('empty'); $('#transcript').innerHTML = 'Tap and say it out loud.<br>Your house unfolds while you talk.'; $('#vstats').innerHTML = ''; $('#speakNext').disabled = true; $('#conn').classList.remove('on'); $('#getcard').disabled = true; $('#flip').classList.remove('back');
  const w = $('#wave'); w.getContext('2d').clearRect(0, 0, w.width, w.height); idle(); go(0);
}
$('#bPlay').onclick = () => { if (!soundOn) setSound(true); setVersion('planet'); S.finale = false; $('#credits').classList.remove('on'); autoplay(); };

/* ============ finale ============ */
async function finale() {
  const id = ++runId; S.auto = false; S.finale = true; const alive = () => id === runId; $('#credits').classList.remove('on'); hideTag();
  const lit = S.homes.filter(h => h.human && h.lit > .5); const pick = []; if (S.you && S.you.lit > .5) pick.push(S.you);
  for (const d of ['NA', 'AS', 'mem', 'AF', 'EU', 'SA']) { const h = lit.filter(x => x.d === d && !pick.includes(x)).sort(() => Math.random() - .5)[0]; if (h) pick.push(h); }
  for (const h of pick.slice(0, 6)) { if (!alive()) return; focusOn(h); burst(heroWorld(h), h.hue, 80, 3); chime(h.hue); caption(`<small>${distWord[h.d]}</small><q>${esc(h.q)}</q><em>— ${esc(h.from)}</em>`, 3300); await sleep(3700); }
  if (!alive()) return; idle(); S.zoom = 1.25; S.spinVel = .5;
  lit.forEach((h, i) => setTimeout(() => { h.boost = 1.2; burst(heroWorld(h), h.hue, 40, 3); }, i * 90));
  $('#credits').innerHTML = `<h2>Words by ${lit.length} humans.</h2><h3>Written by AI: 0.</h3><p>Same Sky · NODE · Human in the Loop · December 2026</p>`; await sleep(1200); $('#credits').classList.add('on');
  await sleep(7500); if (!alive()) return; $('#credits').classList.remove('on'); S.finale = false; S.zoom = 1; S.spinVel = .045;
}
$('#bFinale').onclick = () => { if (!soundOn) setSound(true); setVersion('planet'); finale(); };
$('#bSound').onclick = () => { soundUser = soundOn; setSound(!soundOn); };
$('#bFull').onclick = () => { (wall.requestFullscreen || wall.webkitRequestFullscreen).call(wall); };

/* ============ worlds: transitions, auto-change, crowd vote ============ */
const WORLD_KEYS = Object.keys(STYLES);
const CYCLES = {
  '3m': { name: 'Every 3 minutes', desc: 'The crowd votes in the last 30 seconds', icon: '', sw: '#22244a', ms: 180000 },
  '1m': { name: 'Every 1 minute', desc: 'Faster, for a busy room', icon: '', sw: '#22244a', ms: 60000 },
  '30s': { name: 'Every 30 seconds', desc: 'Demo speed, for judges', icon: '', sw: '#22244a', ms: 30000 },
  off: { name: 'Off', desc: 'Stay on one world', icon: '', sw: '#22244a', ms: 0 }
};
let cycleKey = '3m', nextChangeAt = performance.now() + CYCLES['3m'].ms, candidates = [], votes = {}, myVote = null, switching = false, voteFlashUntil = 0, lastCrowd = 0;
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function pickCandidates() { candidates = WORLD_KEYS.filter(k => k !== curStyle).sort(() => Math.random() - .5).slice(0, 3); votes = {}; candidates.forEach(k => votes[k] = 0); myVote = null; renderVotes(); }
function pickWinner() { let best = candidates[0], bv = -1; for (const k of candidates) if (votes[k] > bv) { bv = votes[k]; best = k; } return best || WORLD_KEYS[(WORLD_KEYS.indexOf(curStyle) + 1) % WORLD_KEYS.length]; }
function flowBusy() { return !!WALLGHOST || (S.mode === 'walk' || S.mode === 'view' || S.mode === 'inside') || S.speaking || !!S.plane || S.finale || switching || S.auto || (cur >= 2 && cur <= 5); }
function switchWorld(k, reason = 'manual') {
  if (switching || !STYLES[k]) return; switching = true; if (reason !== 'remote') { try { bus.send({ type: 'world', v: 2, w: k }); } catch (_) {} }
  const go2 = shot => {
    const img = $('#xfade'), edge = $('#wipe');
    img.style.transition = 'none'; img.style.clipPath = 'inset(0 0 0 0)'; img.style.opacity = shot ? 1 : 0; if (shot) img.src = shot;
    edge.style.transition = 'none'; edge.style.left = '0%'; edge.style.opacity = 1;
    const wasLit = S.homes.filter(h => h.human && h.lit > .5);
    curStyle = k; style = STYLES[k]; buildWorld(); S.stars.forEach(st => st.star && planetG.add(st.star)); S.links.forEach(linkMeshes);
    wasLit.forEach(h => { h.lit = 0; h.litTarget = 0; });
    void img.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => { img.style.transition = 'clip-path 2.2s cubic-bezier(.65,0,.35,1)'; img.style.clipPath = 'inset(0 0 0 100%)'; edge.style.transition = 'left 2.2s cubic-bezier(.65,0,.35,1), opacity .5s 2s'; edge.style.left = '100%'; edge.style.opacity = 0; }));
    // the relight ceremony: every human window comes back, left to right, as the new world is revealed
    const order = wasLit.map(h => ({ h, x: visibleOnPlanet(h) ? toScreen(heroWorld(h)).x : W * Math.random() })).sort((a, b) => a.x - b.x);
    order.forEach((o, i) => setTimeout(() => { o.h.litTarget = 1; if (i % 3 === 0 && visibleOnPlanet(o.h)) burst(heroWorld(o.h), o.h.hue, 14, 1.6); if (i % 5 === 0) tickSoft(i); }, 500 + (o.x / W) * 2000 + Math.random() * 300));
    const lead = reason === 'vote' ? `The crowd chose · ${style.name}` : reason === 'auto' ? `A new world · ${style.name}` : `World · ${style.name}`;
    caption(`<small>${esc(lead)}</small><q>The AI redrew everything. Every window came back.</q><em>— only people can turn the lights on</em>`, 6500);
    chime(40); setTimeout(() => chime(200), 400);
    makeWelcome(); rWorld && rWorld(); pickCandidates(); resetTimer();
    setTimeout(() => { switching = false; }, 2400);
  };
  S.capture = go2;
}
function resetTimer() { nextChangeAt = performance.now() + (CYCLES[cycleKey].ms || 1e12); }
function tickSoft(i) { if (!soundOn || !AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = [880, 988, 1175, 1319][i % 4]; g.gain.setValueAtTime(.015, t); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g); g.connect(AC.destination); o.start(); o.stop(t + .6); }
function castVote(k, mine = true) { if (!votes.hasOwnProperty(k)) return; if (mine) { if (myVote) votes[myVote] = Math.max(0, votes[myVote] - 1); myVote = k; toast(`Your vote is in: ${STYLES[k].name}. Changes in ${fmt(nextChangeAt - performance.now())}.`); voteFlashUntil = performance.now() + 7000; } votes[k]++; renderVotes(); }
const wIcon = k => { try { return doodle('w_' + k, 26); } catch (_) { return ''; } };
function renderVotes() {
  const total = Math.max(1, candidates.reduce((a, k) => a + votes[k], 0));
  const card = (k, cls) => `<button class="${cls}${myVote === k ? ' on' : ''}" data-v="${k}"><span class="sw" style="background:${STYLES[k].sw}">${wIcon(k)}</span><span class="nm"><b>${STYLES[k].name}</b><i style="width:${Math.round(votes[k] / total * 100)}%"></i></span><span class="ct">${votes[k]}</span></button>`;
  $$('.pvote').forEach(el => { el.innerHTML = candidates.map(k => card(k, 'vopt')).join(''); el.querySelectorAll('button').forEach(b => b.onclick = () => { castVote(b.dataset.v); tick(); }); });
  $('#wvote').innerHTML = `<div class="vt">The crowd picks the next world · vote on your phone</div><div class="vrow">${candidates.map(k => `<div class="vc"><span class="sw" style="background:${STYLES[k].sw}">${wIcon(k)}</span><div><b>${STYLES[k].name}</b><i><u style="width:${Math.round(votes[k] / total * 100)}%"></u></i></div><span class="ct">${votes[k]}</span></div>`).join('')}</div>`;
}
let lastTimerTxt = '';
function cycleTick() {
  const c = CYCLES[cycleKey], now = performance.now(); let txt;
  if (!c.ms) { txt = `✦ ${style.name}`; $('#wvote').classList.toggle('on', now < voteFlashUntil); }
  else {
    let left = nextChangeAt - now;
    if (left <= 0) { if (IS_STATION && !FLOOR_MODE) { nextChangeAt = now + 60000; } else if (flowBusy()) { nextChangeAt = now + 12000; } else { switchWorld(pickWinner(), Object.values(votes).some(v => v > 0) ? 'vote' : 'auto'); } left = 0; }
    const voteWin = Math.min(30000, c.ms * .4); const voting = left < voteWin;
    if (voting && now - lastCrowd > 1400 && !S.auto) { lastCrowd = now; if (Math.random() < .7) castVote(candidates[(Math.random() * candidates.length) | 0], false); }
    $('#wvote').classList.toggle('on', voting || now < voteFlashUntil);
    txt = `✦ ${style.name} · next world in ${fmt(left)}`;
  }
  if (txt !== lastTimerTxt) { $('#timer').textContent = txt; lastTimerTxt = txt; }
}
setInterval(cycleTick, 250);

/* ============ dropdowns ============ */
const VERSIONS = {
  planet: { name: 'v2 · Tiny planet', desc: 'A spinnable 3D world for the LED wall', icon: '', sw: 'linear-gradient(135deg,#2a2a6a,#6a4ab0)', tag: 'NEW' },
  inside: { name: 'v2 · Inside 360', desc: 'Stand in the village; made for the round room', icon: '', sw: 'linear-gradient(135deg,#1a3a5a,#4ab0a0)', tag: 'NEW' },
  v1: { name: 'v1 · Shoreline', desc: 'Your first version, the flat glowing shoreline', icon: '', sw: 'linear-gradient(135deg,#1d1f4a,#3d2a5c)' }
};
const SCREENS = {
  led: { name: 'LED wall · 3.5:1', desc: 'NODE’s 35.7 × 10 ft wall (8640 × 2448)', icon: '▭', sw: '#22244a', cls: '' },
  proj: { name: 'Projector · 16:9', desc: 'A normal screen or projector', icon: '▬', sw: '#22244a', cls: 'r169' },
  sq: { name: 'Square · 1:1', desc: 'A single panel or a phone recording', icon: '■', sw: '#22244a', cls: 'r11' }
};
let curVersion = 'planet', curStyle = 'lantern', curScreen = 'led';
function makeDD(el, label, opts, get, set) {
  const render = () => { const o = opts[get()]; el.innerHTML = `<button><span><small>${label}</small><b>${o.name}</b></span><i>▾</i></button><div class="menu">${Object.entries(opts).map(([k, v]) => `<button data-k="${k}" class="${k === get() ? 'on' : ''}"><span class="sw" style="background:${v.sw}">${v.icon}</span><span><b>${v.name}</b><span>${v.desc}</span></span>${v.tag ? `<em>${v.tag}</em>` : '<span></span>'}</button>`).join('')}</div>`; el.firstChild.onclick = e => { e.stopPropagation(); const open = el.classList.contains('open'); $$('.dd').forEach(d => d.classList.remove('open')); if (!open) el.classList.add('open'); }; el.querySelectorAll('.menu button').forEach(b => b.onclick = e => { e.stopPropagation(); set(b.dataset.k); el.classList.remove('open'); render(); tick(); }); };
  render(); return render;
}
document.addEventListener('click', () => $$('.dd').forEach(d => d.classList.remove('open')));
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.dd').forEach(d => d.classList.remove('open')); });
function setVersion(k) {
  curVersion = k; document.body.classList.toggle('v1', k === 'v1');
  if (k === 'v1') { const f = $('#v1frame'); if (!f.src) f.src = 'echoland-node.html'; return; }
  S.mode = k === 'inside' ? 'inside' : 'planet'; camera.fov = k === 'inside' ? 68 : 32; camera.updateProjectionMatrix();
  $('#hint').textContent = k === 'inside' ? 'you are standing inside the village · drag to look around 360°' : 'drag to spin the world · tap a window to read it';
  if (k === 'inside') { idle(); S.insideYaw = 0; }
  requestAnimationFrame(resize); rVer && rVer();
}
function setStyle(k) { switchWorld(k, 'manual'); }
function setScreen(k) { curScreen = k; wall.classList.remove('r169', 'r11'); if (SCREENS[k].cls) wall.classList.add(SCREENS[k].cls); setTimeout(resize, 450); }
let rVer = null;
rVer = makeDD($('#ddVersion'), 'Version', VERSIONS, () => curVersion, setVersion);
let rWorld = null; rWorld = makeDD($('#ddStyle'), 'World', STYLES, () => curStyle, k => { switchWorld(k, 'manual'); });
makeDD($('#ddCycle'), 'Auto-change', CYCLES, () => cycleKey, k => { cycleKey = k; resetTimer(); });
makeDD($('#ddScreen'), 'Screen', SCREENS, () => curScreen, setScreen);

/* ============ misc ============ */
(function qr() { const c = $('#qr'), g = c.getContext('2d'); const r = mulberry32(4); g.fillStyle = '#fff'; g.fillRect(0, 0, 25, 25); g.fillStyle = '#1c2340'; for (let y = 0; y < 25; y++)for (let x = 0; x < 25; x++)if (r() < .48) g.fillRect(x, y, 1, 1); const f = (x, y) => { g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 9, 9); g.fillStyle = '#1c2340'; g.fillRect(x, y, 7, 7); g.fillStyle = '#fff'; g.fillRect(x + 1, y + 1, 5, 5); g.fillStyle = '#1c2340'; g.fillRect(x + 2, y + 2, 3, 3); }; f(1, 1); f(17, 1); f(1, 17); })();
function makeWelcome() { S.capture = shot => { if (shot) $('#welimg').src = shot; }; }
function fitPhone() { if (document.body.classList.contains('phoneonly')) return; const wb = $('.gallery').getBoundingClientRect().bottom + window.scrollY; const avail = innerHeight - wb - 16; const s = clamp(avail / 800, .76, 1); document.documentElement.style.setProperty('--ps', s.toFixed(3)); }
addEventListener('resize', fitPhone);
const view = new URLSearchParams(location.search).get('view'); if (view === 'wall') document.body.classList.add('wallonly'); if (view === 'phone') document.body.classList.add('phoneonly');
const qs = new URLSearchParams(location.search);
if (qs.get('look') && STYLES[qs.get('look')]) { curStyle = qs.get('look'); style = STYLES[curStyle]; }

/* ============ debug hooks (for testing) ============ */
window.E = { S, F, get view() { const qi = planetG.quaternion.clone().invert(); const p = camera.position.clone().applyQuaternion(qi), l = look.clone().applyQuaternion(qi); return { p: p.toArray(), l: l.toArray(), f: camera.fov, ppl: PEOPLE_ON }; }, get planetQ() { const q = planetG.quaternion; return [q.x, q.y, q.z, q.w]; }, get curStyle() { return curStyle; }, get ghost() { return WALLGHOST && { style: WALLGHOST.style, pet: WALLGHOST.pet, cont: WALLGHOST._cont }; }, get focusDir() { const f = S.focus || (S.focusPair && S.focusPair[0]); return f && f.slot && f.slot.d ? f.slot.d.toArray() : null; }, go, chooseWhere, startVoice, throwIt, holdDown, holdUp, finale, autoplay, setStyle, setVersion, setScreen, idle, focusOn };

/* ---------- doodles (hand-drawn SVG, no system emoji) ---------- */
const INK = '#4a3426', st4 = `stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
const eyes4 = (x1, x2, y) => `<circle cx="${x1}" cy="${y}" r="2.2" fill="${INK}"/><circle cx="${x2}" cy="${y}" r="2.2" fill="${INK}"/>`;
const face4 = (cx, cy, s = 1) => eyes4(cx - 6 * s, cx + 6 * s, cy) + `<ellipse cx="${cx - 10 * s}" cy="${cy + 5}" rx="3.2" ry="2" fill="#ff9aa8" opacity=".7"/><ellipse cx="${cx + 10 * s}" cy="${cy + 5}" rx="3.2" ry="2" fill="#ff9aa8" opacity=".7"/><path d="M${cx - 3} ${cy + 4}q3 3 6 0" fill="none" ${st4}/>`;
const DOODLE = {
  rave: `<path d="M8 52a24 24 0 0 1 48 0" fill="none" stroke="#ff4fd8" stroke-width="4"/><path d="M14 52a18 18 0 0 1 36 0" fill="none" stroke="#4ef0ff" stroke-width="4"/><path d="M20 52a12 12 0 0 1 24 0" fill="none" stroke="#b6ff4a" stroke-width="4"/><circle cx="32" cy="46" r="5" fill="#9a7bff"/><path d="M32 46 12 14M32 46 52 12M32 46 32 8" stroke="#ff4fd8" stroke-width="1.6"/>`,
  concert: `<rect x="8" y="20" width="48" height="30" rx="3" fill="#2a4a50"/><rect x="6" y="14" width="52" height="7" rx="2" fill="#8a3a32"/><path d="M18 21 12 48h12zM32 21 26 48h12zM46 21 40 48h12z" fill="#ffe066" opacity=".55"/><circle cx="18" cy="42" r="3" fill="#ff6fa8"/><circle cx="32" cy="42" r="3" fill="#5ad0ff"/><circle cx="46" cy="42" r="3" fill="#8ee07a"/><rect x="6" y="50" width="52" height="6" rx="2" fill="#7a4a32"/>`,
  rice: `<path d="M10 30h44c0 14-10 22-22 22S10 44 10 30z" fill="#f6b9a2" ${st4}/><path d="M14 30c2-10 34-10 36 0z" fill="#fff" ${st4}/>${face4(32, 39, .8)}<path d="M42 8l-8 20M50 10l-12 18" ${st4}/>`,
  noodles: `<path d="M10 30h44c0 14-10 22-22 22S10 44 10 30z" fill="#9fd0e6" ${st4}/><path d="M16 30c3-6 6 2 9-4s6 2 9-4 6 2 9-4 6 2 7 0" fill="none" stroke="#f2c45a" stroke-width="3" stroke-linecap="round"/>${face4(32, 40, .8)}<path d="M40 6l-4 22M46 6l-6 22" ${st4}/>`,
  dumplings: `<path d="M8 42c0-12 10-20 24-20s24 8 24 20z" fill="#fbf1de" ${st4}/><path d="M14 30l3 5M22 25l2 6M32 23v6M42 25l-2 6M50 30l-3 5" ${st4}/>${face4(32, 37, .8)}`,
  flatbread: `<circle cx="32" cy="34" r="20" fill="#eacb8e" ${st4}/><circle cx="24" cy="28" r="2.5" fill="#c98f4a"/><circle cx="40" cy="26" r="2" fill="#c98f4a"/><circle cx="42" cy="42" r="2.5" fill="#c98f4a"/>${face4(30, 36, .8)}`,
  curry: `<path d="M8 30h48c0 14-12 22-24 22S8 44 8 30z" fill="#fff" ${st4}/><path d="M12 30c2-6 38-6 40 0z" fill="#f2a03c" ${st4}/><path d="M36 25c3-4 7-4 8-1-3 3-6 3-8 1z" fill="#7fb07a" ${st4}/>${face4(32, 40, .8)}`,
  taco: `<path d="M8 46a24 24 0 0 1 48 0z" fill="#f6d68a" ${st4}/><path d="M14 40c4-8 8-4 12-10 4 4 8-2 12 4 4-2 8 2 10 6" fill="none" stroke="#7fb07a" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="36" r="2.4" fill="#e85a4a"/><circle cx="40" cy="35" r="2.4" fill="#e85a4a"/>${face4(32, 42, .7)}`,
  riceball: `<path d="M32 10c6 0 22 26 20 34s-12 10-20 10-18-2-20-10 14-34 20-34z" fill="#fff" ${st4}/><path d="M22 44h20v10H22z" fill="#3b4a3a" ${st4}/>${face4(32, 33, .8)}`,
  soup: `<path d="M8 28h48l-4 22H12z" fill="#e88a6a" ${st4}/><path d="M4 28h56" ${st4}/><path d="M22 20c-3-4 3-6 0-10M32 20c-3-4 3-6 0-10M42 20c-3-4 3-6 0-10" fill="none" ${st4}/>${face4(32, 38, .8)}`,
  cake: `<path d="M10 50V34l40-12v28z" fill="#ffe0ea" ${st4}/><path d="M10 42l40-8" stroke="#f29ab4" stroke-width="3"/><path d="M10 34l40-12" ${st4}/><circle cx="44" cy="18" r="4.5" fill="#e8504a" ${st4}/>${face4(28, 42, .7)}`,
  cookie: `<circle cx="32" cy="34" r="20" fill="#e2b06a" ${st4}/><circle cx="22" cy="26" r="2.6" fill="${INK}"/><circle cx="42" cy="28" r="2.6" fill="${INK}"/><circle cx="40" cy="44" r="2.6" fill="${INK}"/>${face4(32, 36, .7)}`,
  tea: `<path d="M12 26h34v14c0 8-7 14-17 14S12 48 12 40z" fill="#fff" ${st4}/><path d="M46 30c8 0 8 10 0 10" fill="none" ${st4}/><path d="M22 18c-3-3 3-5 0-9M32 18c-3-3 3-5 0-9" fill="none" ${st4}/><path d="M14 30h30" stroke="#c98f4a" stroke-width="3"/>${face4(29, 40, .7)}`,
  mango: `<path d="M18 22c10-12 32-6 32 14s-18 22-28 16S8 34 18 22z" fill="#ffc14a" ${st4}/><path d="M28 14c2-6 8-8 12-6-2 4-6 6-12 6z" fill="#7fb07a" ${st4}/>${face4(32, 36, .8)}`,
  lantern: `<path d="M32 6v6" ${st4}/><rect x="24" y="12" width="16" height="4" rx="1" fill="#c9694a" ${st4}/><ellipse cx="32" cy="32" rx="18" ry="16" fill="#ff6a4a" ${st4}/><path d="M24 18c-4 8-4 20 0 28M40 18c4 8 4 20 0 28M32 16v32" fill="none" ${st4}/><rect x="24" y="47" width="16" height="4" rx="1" fill="#c9694a" ${st4}/><path d="M32 51v8" stroke="#f2c45a" stroke-width="3" stroke-linecap="round"/>`,
  postcard: `<rect x="6" y="14" width="52" height="36" rx="4" fill="#fffaf1" ${st4}/><path d="M34 20v24" ${st4}/><rect x="42" y="19" width="10" height="12" fill="#ff9aa8" ${st4}/><path d="M12 24h16M12 31h14M12 38h16" ${st4}/>`,
  world: `<circle cx="32" cy="32" r="22" fill="#8fc0e8" ${st4}/><path d="M18 22c6-2 10 2 8 8s-10 4-10 10M38 14c-2 6 4 8 8 6M40 40c4-2 8 0 8 6" fill="#9cd08a" ${st4}/>`
};
const DISHES = [['rice', 'rice'], ['noodles', 'noodles'], ['dumplings', 'dumplings'], ['flatbread', 'flatbread'], ['curry', 'curry'], ['taco', 'tacos'], ['riceball', 'rice ball'], ['soup', 'soup'], ['cake', 'cake'], ['cookie', 'cookies'], ['tea', 'tea'], ['mango', 'fruit']];

const doodle = (k, size = 40) => `<svg viewBox="0 0 64 64" width="${size}" height="${size}">${DOODLE[k] || ''}</svg>`;
// extra doodles for the light styles
Object.assign(DOODLE, {
  string: `<path d="M4 18c14 16 42 16 56 0" fill="none" ${st4}/>${[10, 20, 32, 44, 54].map((x, i) => `<ellipse cx="${x}" cy="${33 + Math.sin(i / 4 * Math.PI) * 6}" rx="4" ry="5.5" fill="#ffd66a" ${st4}/>`).join('')}`,
  lamps: `<path d="M8 40c4 10 14 14 24 14s20-4 24-14z" fill="#e88a4a" ${st4}/><path d="M12 42h40" stroke="#f2c45a" stroke-width="3"/><path d="M32 38c-6-6-4-14 0-20 4 6 6 14 0 20z" fill="#ffd66a" ${st4}/>`,
  stars: `<path d="M32 8l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z" fill="#ffd66a" ${st4}/>`,
  banners: `<path d="M4 14c18 8 38 8 56 0" fill="none" ${st4}/>${[[8, '#ff6fa8'], [20, '#5ad0ff'], [32, '#ffd23f'], [44, '#8ee07a'], [56, '#b48cff']].map(([x, c]) => `<path d="M${x - 5} ${16 + (x > 30 ? (60 - x) : x) * .12}h10v14l-5-4-5 4z" fill="${c}" ${st4}/>`).join('')}`,
  marigold: `${[[20, 26], [32, 20], [44, 26], [26, 38], [38, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#ff9a1f" ${st4}/><circle cx="${x}" cy="${y}" r="3" fill="#ffd66a"/>`).join('')}<rect x="28" y="44" width="8" height="14" rx="2" fill="#fff4e0" ${st4}/>`,
  flowers: `${[0, 72, 144, 216, 288].map(a => `<ellipse cx="32" cy="18" rx="7" ry="10" fill="#ffb6d0" ${st4} transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="7" fill="#ffd66a" ${st4}/>`,
  sky: `<path d="M22 14h20l4 30H18z" fill="#ffb050" ${st4}/><path d="M24 44h16" ${st4}/><path d="M32 50c-3-3-3-6 0-8 3 2 3 5 0 8z" fill="#ffd66a" ${st4}/>`,
  fireworks: `${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<path d="M32 32L32 ${i % 2 ? 12 : 8}" stroke="${['#ff7ab0', '#7ad8ff', '#ffd66a', '#8ee07a'][i % 4]}" stroke-width="4" stroke-linecap="round" transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="5" fill="#fff" ${st4}/>`,
  snow: `<path d="M32 8 18 30h8l-10 14h12l-6 10h20l-6-10h12L38 30h8z" fill="#7fb07a" ${st4}/>${[[24, 26], [40, 34], [28, 44], [36, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffd66a"/>`).join('')}`,
  explore: `<circle cx="32" cy="32" r="22" fill="#8fc0e8" ${st4}/><path d="M18 22c6-2 10 2 8 8s-10 4-10 10M38 14c-2 6 4 8 8 6M40 40c4-2 8 0 8 6" fill="#9cd08a" ${st4}/>`,
  sky2: `<rect x="6" y="10" width="52" height="44" rx="8" fill="#1d2550" ${st4}/>${[[18, 22], [30, 18], [40, 26], [24, 34], [46, 40], [34, 42], [16, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#fff4d0"/>`).join('')}`
});

/* ---------- the house kit (from your Pinterest pins) and festival lights ---------- */

const blush4 = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="3.2" ry="2" fill="#ff9aa8" opacity=".7"/><ellipse cx="${x2}" cy="${y}" rx="3.2" ry="2" fill="#ff9aa8" opacity=".7"/>`;
Object.assign(DOODLE, {
  cat: `<path d="M14 26 12 10l12 8h16l12-8-2 16c4 5 4 12 0 17-5 7-13 9-18 9s-13-2-18-9c-4-5-4-12 0-17z" fill="#f6c58f" ${st4}/>${face4(32, 33)}<path d="M8 36h8M8 41h8M48 36h8M48 41h8" ${st4}/>`,
  dog: `<ellipse cx="32" cy="35" rx="18" ry="16" fill="#e8c9a0" ${st4}/><path d="M15 24c-6 2-8 14-3 18 3-3 5-10 5-15M49 24c6 2 8 14 3 18-3-3-5-10-5-15" fill="#a87a54" ${st4}/>${face4(32, 33)}<ellipse cx="32" cy="40" rx="3" ry="2" fill="${INK}"/>`,
  bunny: `<path d="M24 26c-3-10-3-20 1-21s6 10 5 20M40 26c3-10 3-20-1-21s-6 10-5 20" fill="#fff" ${st4}/><ellipse cx="32" cy="38" rx="17" ry="14" fill="#fff" ${st4}/>${face4(32, 37)}`,
  fox: `<path d="M10 14 22 24h20l12-10-2 16-20 22-20-22z" fill="#f29a4a" ${st4}/><path d="M16 32l16 20 16-20c-6 2-10 2-16 0-6 2-10 2-16 0z" fill="#fff4e6" ${st4}/>${eyes4(25, 39, 31)}<circle cx="32" cy="45" r="2.4" fill="${INK}"/>`,
  penguin: `<ellipse cx="32" cy="36" rx="17" ry="20" fill="#3b4058" ${st4}/><ellipse cx="32" cy="40" rx="11" ry="14" fill="#fff"/>${eyes4(26, 38, 30)}<path d="M29 35l3 4 3-4z" fill="#f2a63c" ${st4}/>${blush4(22, 42, 37)}`,
  turtle: `<path d="M10 44c2-16 12-24 22-24s20 8 22 24z" fill="#8cc79a" ${st4}/><path d="M22 30l10 6 10-6M32 36v8M18 44l4-8M46 44l-4-8" fill="none" ${st4}/><circle cx="54" cy="38" r="6" fill="#bfe3b4" ${st4}/><circle cx="55" cy="37" r="1.5" fill="${INK}"/>`,
  bird: `<circle cx="32" cy="34" r="17" fill="#ffd66a" ${st4}/><path d="M22 36c4 6 10 6 12 2" fill="#ffc14a" ${st4}/><path d="M48 32l8 3-8 3" fill="#f29a4a" ${st4}/>${eyes4(30, 40, 29)}${blush4(26, 44, 35)}`,
  butterfly: `<path d="M32 30C24 12 8 14 10 26s16 10 22 6M32 30c8-18 24-16 22-4s-16 10-22 6" fill="#f7a8c4" ${st4}/><path d="M32 34c-8 4-16 8-14 16s12 0 14-10M32 34c8 4 16 8 14 16s-12 0-14-10" fill="#a8d4f7" ${st4}/><path d="M32 22v26" ${st4}/>`,
  // world doodles
  w_lantern: `<rect x="6" y="6" width="52" height="52" rx="26" fill="#1b2350"/><ellipse cx="32" cy="32" rx="12" ry="11" fill="#ff6a4a" ${st4}/><path d="M26 22c-3 6-3 14 0 20M38 22c3 6 3 14 0 20" fill="none" ${st4}/><path d="M32 44v6" stroke="#f2c45a" stroke-width="3"/>`,
  w_sakura: `<rect x="6" y="6" width="52" height="52" rx="26" fill="#3a1a4c"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="32" cy="22" rx="6" ry="9" fill="#ffb6d0" ${st4} transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="4" fill="#ffd66a"/>`,
  w_origami: `<rect x="6" y="6" width="52" height="52" rx="26" fill="#33467c"/><path d="M12 36l20-6 20-14-12 22z" fill="#fff6e4" ${st4}/><path d="M32 30l-4 14 12-6" fill="#e8dcc4" ${st4}/>`,
  w_pastel: `<rect x="6" y="6" width="52" height="52" rx="26" fill="#cfe9e4"/><path d="M8 44c8-10 16-10 24-2s16-6 24 2v10H8z" fill="#a7cfa4" ${st4}/><path d="M8 50c10-6 20-4 26 0s14-4 22 0v6H8z" fill="#f6c8b0" ${st4}/>`,
  w_cotton: `<rect x="6" y="6" width="52" height="52" rx="26" fill="#dcc0d8"/><path d="M16 40a8 8 0 0 1 4-15 10 10 0 0 1 19-2 8 8 0 0 1 9 12 6 6 0 0 1-2 5z" fill="#fff0f4" ${st4}/>`,
  w_cosmic: `<rect x="6" y="6" width="52" height="52" rx="26" fill="#0c1230"/><circle cx="32" cy="32" r="11" fill="#d9a46a" ${st4}/><ellipse cx="32" cy="32" rx="20" ry="6" fill="none" stroke="#f0d6a8" stroke-width="2.6" transform="rotate(-18 32 32)"/>`
});
const PETS = [['cat', 'cat'], ['dog', 'dog'], ['bunny', 'bunny'], ['fox', 'fox'], ['penguin', 'penguin'], ['turtle', 'turtle'], ['bird', 'bird'], ['butterfly', 'butterfly']];
const PET_N = Object.fromEntries(PETS);
const HSTY = [
  { k: 'cottage', n: 'Cottage' }, { k: 'dome', n: 'Dome palace' }, { k: 'stack', n: 'Terracotta stack' }, { k: 'round', n: 'Round house' }, { k: 'tiered', n: 'Layered eaves' },
  { k: 'stilt', n: 'Stilt house' }, { k: 'tower', n: 'Timber tower' }, { k: 'aframe', n: 'A-frame cabin' }, { k: 'snow', n: 'Snow dome' }
];
const HICON = {
  cottage: '<path d="M10 22 27 8l17 14v18H10z" fill="#f3d9c4"/><path d="M6 24 27 6l21 18" fill="none" stroke="#c96b4a" stroke-width="5" stroke-linejoin="round"/><rect x="36" y="9" width="5" height="9" fill="#c96b4a"/><rect x="23" y="28" width="8" height="12" rx="4" fill="#f2b84a"/>',
  dome: '<rect x="12" y="20" width="30" height="20" fill="#f6efe2"/><path d="M15 21a12 12 0 0 1 24 0z" fill="#efe2cc"/><circle cx="27" cy="7.5" r="1.8" fill="#d4a24a"/><path d="M23 40v-8a4 4 0 0 1 8 0v8z" fill="#f2b84a"/><rect x="8" y="16" width="5" height="24" fill="#efe2cc"/><rect x="41" y="16" width="5" height="24" fill="#efe2cc"/>',
  stack: '<rect x="9" y="22" width="36" height="18" fill="#efa58c"/><rect x="20" y="10" width="20" height="13" fill="#f6b9a2"/><rect x="18" y="28" width="6" height="8" fill="#3f78b8"/><rect x="31" y="28" width="6" height="8" fill="#f2b84a"/><circle cx="14" cy="19" r="4" fill="#7fb07a"/>',
  round: '<rect x="12" y="22" width="30" height="18" rx="3" fill="#e9c9a2"/><path d="M6 24 27 7l21 17z" fill="#b98a5a"/><rect x="23" y="29" width="8" height="11" rx="4" fill="#f2b84a"/>',
  tiered: '<rect x="14" y="26" width="26" height="14" fill="#f4dfcc"/><path d="M4 27q23-9 46 0l-6-6H10z" fill="#9a4c3a"/><rect x="18" y="15" width="18" height="8" fill="#f4dfcc"/><path d="M10 16q17-8 34 0l-5-5H15z" fill="#9a4c3a"/><rect x="24" y="30" width="7" height="10" fill="#f2b84a"/>',
  stilt: '<path d="M8 22 27 8l19 14z" fill="#d9b98a"/><rect x="14" y="22" width="26" height="11" fill="#b98a5a"/><rect x="16" y="33" width="3" height="9" fill="#7a5a3a"/><rect x="35" y="33" width="3" height="9" fill="#7a5a3a"/><path d="M4 42h46" stroke="#7cc6d8" stroke-width="3"/><rect x="24" y="25" width="7" height="6" fill="#f2b84a"/>',
  tower: '<rect x="17" y="14" width="20" height="26" fill="#f1e2c8"/><path d="M14 15 27 3l13 12z" fill="#5a4a5a"/><path d="M17 22h20M17 30h20M27 14v26" stroke="#6a4a3a" stroke-width="1.6"/><rect x="21" y="17" width="4" height="4" fill="#f2b84a"/><rect x="29" y="25" width="4" height="4" fill="#f2b84a"/>',
  aframe: '<path d="M8 40 27 5l19 35z" fill="#b07a4e"/><path d="M15 40 27 18l12 22z" fill="#f2b84a"/><path d="M27 18v22M19 32h16" stroke="#7a4a2e" stroke-width="1.5"/>',
  snow: '<path d="M8 40a19 19 0 0 1 38 0z" fill="#eaf4fb"/><path d="M14 30h26M10 36h34M20 24h14" stroke="#c4dbea" stroke-width="1.5"/><path d="M22 40v-5a5 5 0 0 1 10 0v5z" fill="#f2b84a"/>'
};
const LIGHTS4 = [
  { k: 'string', n: 'String lights' }, { k: 'lantern', n: 'Paper lanterns' }, { k: 'lamps', n: 'Little lamps' }, { k: 'stars', n: 'Star lanterns' }, { k: 'banners', n: 'Paper banners' },
  { k: 'marigold', n: 'Marigolds & candles' }, { k: 'flowers', n: 'Flower garland' }, { k: 'sky', n: 'Sky lanterns' }, { k: 'fireworks', n: 'Fireworks' }, { k: 'snow', n: 'Snowy lights' }
];
const DISH_N = Object.fromEntries(DISHES.map(([k, n]) => [k, n]));
const KIND = ['You belong here.', 'Be kind, have fun.', 'The world is kinder than you think.', 'You are not alone.', 'Share your food, share your joy.', 'Someone is proud of you.', 'Keep a light on for someone.', 'Dance like nobody’s watching.'];
const sName = k => (HSTY.find(x => x.k === k) || {}).n || 'House', lName = k => (LIGHTS4.find(x => x.k === k) || {}).n || 'Lights';
const contName = d => (CONT[d] ? CONT[d].name : 'somewhere in the sky');
const homeIn = d => (CONT[d] ? 'a home in ' + CONT[d].name : 'a home in the sky');

function dressHomes() { // every seed home gets its own style, lights and dish
  const rr = mulberry32(77); let i = 0;
  for (const h of S.homes) {
    const s = HSTY[(i * 5 + 1) % (HSTY.length - 1)].k; i++;
    h.style = h.d === 'AN' ? 'snow' : s; h.hue = [20, 44, 168, 214, 276, 338, 0, 120][(rr() * 8) | 0];
    if (h.human) { h.light = LIGHTS4[(i * 3) % LIGHTS4.length].k; h.dish = DISHES[(i * 7) % DISHES.length][0]; h.pet = PETS[(i * 5) % PETS.length][0]; h.from = homeIn(h.d); }
  }
}

/* ---------- building a styled house (replaces the stacked boxes) ---------- */
function prism4(w, hgt, d) { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, hgt); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }
const DTEX = new Map();
function doodleTex(k) { if (DTEX.has(k)) return DTEX.get(k); const c = document.createElement('canvas'); c.width = c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const im = new Image(); im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, 128, 128); t.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${DOODLE[k] || ''}</svg>`); DTEX.set(k, t); return t; }
function buildStyled(h) {
  if (h.mesh) { h.mesh.parent && h.mesh.parent.remove(h.mesh); }
  const g = new THREE.Group(); g.userData.h = h;
  const L = style.light, bodyM = stdMat(hsl(h.hue, L ? .5 : .42, L ? .82 : .6)), roofM = stdMat(hsl(h.hue + (L ? 18 : -14), L ? .5 : .45, L ? .6 : .36)), trimM = stdMat(hsl(h.hue + 10, .3, L ? .45 : .24));
  const litM = new THREE.MeshStandardMaterial({ color: 0x2a1d10, emissive: new THREE.Color(style.win), emissiveIntensity: 0, roughness: .6, flatShading: true });
  const darkM = new THREE.MeshStandardMaterial({ color: L ? 0x5a6478 : 0x10121e, roughness: .6, flatShading: true });
  const heroM = new THREE.MeshStandardMaterial({ color: 0x1a1020, emissive: hsl(h.hue, .9, .6), emissiveIntensity: 0, roughness: .5 });
  h.mats = { bodyM, roofM, trimM, litM, darkM, heroM }; h.floors = 1; h.w = h.w || .95;
  const pv = new THREE.Group(); pv.position.set(0, 0, .45); g.add(pv); const B = new THREE.Group(); B.position.z = -.45; pv.add(B);
  const add = (geo, m, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; B.add(o); edges(o); o.userData.h = h; pickables.push(o); return o; };
  const box = (w, hh, d, m, x = 0, y = 0, z = 0) => add(new THREE.BoxGeometry(w, hh, d), m, x, y + hh / 2, z);
  const win = (x, y, z, ry = 0, w = .14, hh = .18, hero = false) => { const lit = hero || hash(h.id * 17 + x * 13 + y * 7) < .72; const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, .03), hero ? heroM : lit ? litM : darkM); o.position.set(x, y, z); o.rotation.y = ry; B.add(o); return o; };
  const door = (x, z, y = 0) => box(.16, .26, .03, trimM, x, y, z);
  let heroY = .4, frontZ = .36, top = 1.1;
  switch (h.style) {
    case 'cottage': { box(.9, .55, .72, bodyM); const rf = add(prism4(1.06, .46, .84), roofM, 0, .55, 0); box(.12, .3, .12, trimM, .26, .62, -.1); win(-.24, .34, .37); win(-.24, .34, -.37); win(.24, .34, -.37); door(.22, .37); heroY = .34; frontZ = .37; top = 1.05; break; }
    case 'dome': { box(.92, .5, .86, bodyM); add(new THREE.SphereGeometry(.34, 14, 8, 0, 6.29, 0, Math.PI / 2), bodyM, 0, .5, 0); add(new THREE.ConeGeometry(.04, .2, 6), trimM, 0, .92, 0); for (const x of [-.44, .44]) { box(.15, .66, .15, bodyM, x, 0, .43); add(new THREE.SphereGeometry(.1, 8, 6), roofM, x, .7, .43); } win(-.22, .3, .44, 0, .13, .22); win(.22, .3, -.44, 0, .13, .22); door(.22, .44); heroY = .3; frontZ = .44; top = 1.05; break; }
    case 'stack': { box(.96, .45, .82, bodyM); box(.56, .38, .5, roofM, .16, .45, -.12); box(.98, .05, .84, trimM, 0, .45); add(new THREE.IcosahedronGeometry(.13, 0), stdMat('#6fa86a'), -.3, .58, .2); win(-.26, .28, .42); win(.16, .66, .14); win(.3, .66, .14); door(.24, .42); heroY = .28; frontZ = .42; top = 1.0; break; }
    case 'round': { add(new THREE.CylinderGeometry(.46, .48, .52, 12), bodyM, 0, .26, 0); add(new THREE.ConeGeometry(.62, .52, 12), roofM, 0, .78, 0); win(.32, .3, .32, Math.PI / 4); win(-.32, .3, .32, -Math.PI / 4); door(0, .48); heroY = .3; frontZ = .46; top = 1.15; break; }
    case 'tiered': { box(.84, .42, .72, bodyM); const r1 = add(new THREE.ConeGeometry(.8, .26, 4), roofM, 0, .55, 0, Math.PI / 4); r1.scale.set(1.25, 1, 1); box(.46, .22, .42, bodyM, 0, .62); const r2 = add(new THREE.ConeGeometry(.52, .26, 4), roofM, 0, .96, 0, Math.PI / 4); r2.scale.set(1.2, 1, 1); win(-.22, .26, .37); win(.08, .72, .22, 0, .12, .1); door(.2, .37); heroY = .26; frontZ = .37; top = 1.25; break; }
    case 'stilt': { for (const [x, z] of [[-.32, -.26], [.32, -.26], [-.32, .26], [.32, .26]]) box(.06, .34, .06, trimM, x, 0, z); box(.92, .05, .76, trimM, 0, .34); box(.72, .38, .58, bodyM, 0, .39); const rf = add(new THREE.ConeGeometry(.74, .5, 4), stdMat(hsl(38, .45, L ? .7 : .5)), 0, 1.02, 0, Math.PI / 4); win(-.18, .58, .3); door(.16, .3, .39); heroY = .58; frontZ = .3; top = 1.4; break; }
    case 'tower': { box(.6, 1.0, .6, bodyM); add(prism4(.74, .5, .72), roofM, 0, 1.0, 0); for (const y of [.33, .66]) box(.62, .03, .62, trimM, 0, y); win(-.14, .2, .31); win(.14, .5, .31); win(-.14, .5, .31); win(.14, .82, .31); win(-.14, .82, -.31); door(.14, .31); heroY = .82; frontZ = .31; top = 1.65; break; }
    case 'aframe': { add(prism4(1.0, 1.05, .9), roofM, 0, 0, 0); add(prism4(.62, .66, .02), bodyM, 0, 0, .46); heroY = .3; frontZ = .47; top = 1.3; break; }
    case 'snow': { add(new THREE.SphereGeometry(.5, 14, 8, 0, 6.29, 0, Math.PI / 2), stdMat('#eef6fb'), 0, 0, 0); const tn = add(new THREE.CylinderGeometry(.18, .18, .32, 10, 1, false, 0, Math.PI), stdMat('#e2eef6'), 0, 0, .5); tn.rotation.set(Math.PI / 2, 0, Math.PI / 2); heroY = .14; frontZ = .66; top = .8; break; }
  }
  // the one window a person lights
  win(h.style === 'aframe' ? 0 : -.22 * (h.style === 'round' || h.style === 'snow' ? 0 : 1), heroY, frontZ + .01, 0, h.style === 'aframe' ? .26 : .18, h.style === 'aframe' ? .3 : .22, true);
  const K = 1.45; B.scale.setScalar(K); B.position.z = -.45 * K; pv.position.z = .45 * K;
  h.heroLocal = V3((h.style === 'aframe' || h.style === 'round' || h.style === 'snow' ? 0 : -.22) * K, heroY * K, (frontZ + .06) * K); heroY *= K; frontZ *= K; top *= K;
  h.pivots = [pv]; const rg = new THREE.Group(); g.add(rg); h.roofG = rg;
  const anchor = new THREE.Object3D(); anchor.position.copy(h.heroLocal); g.add(anchor); h.anchor = anchor;
  const topA = new THREE.Object3D(); topA.position.set(0, top + .3, 0); g.add(topA); h.topAnchor = topA;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: hsl(h.hue, .9, .62), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); halo.scale.setScalar(1.6); halo.position.copy(h.heroLocal).add(V3(0, 0, .15)); g.add(halo); h.halo = halo;
  h.decor = makeDecor(h, top, frontZ); if (h.decor) g.add(h.decor);
  if (h.isYou || h.beacon) { const bm = new THREE.Mesh(new THREE.CylinderGeometry(.05, .16, 9, 10, 1, true), new THREE.MeshBasicMaterial({ color: hsl(h.hue, .9, .7), transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); bm.position.y = top + 4.5; g.add(bm); const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: hsl(h.hue, .9, .7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 })); ring.scale.setScalar(3.2); ring.position.y = top * .6; g.add(ring); h.beaconM = [bm, ring]; }
  if (h.human && (h.dish || h.pet)) {
    const tz = frontZ + .26;
    if (h.dish) { const top = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .03, 12), stdMat('#c98d58')); top.position.set(.58, .16, tz); g.add(top); const leg = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .16, 6), stdMat('#7a5a3a')); leg.position.set(.42, .08, tz); g.add(leg);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: doodleTex(h.dish), transparent: true, depthWrite: false, toneMapped: false })); sp.scale.setScalar(.22); sp.position.set(.58, .29, tz); g.add(sp); }
    if (h.pet) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: doodleTex(h.pet), transparent: true, depthWrite: false, toneMapped: false })); sp.scale.setScalar(.3); sp.position.set(-.58, .2, tz); g.add(sp); }
  }
  if (h.d === 'mem') {
    const isl = new THREE.Group(); isl.userData.h = h; const w = .95;
    const rock = new THREE.Mesh(new THREE.ConeGeometry(w * 1.25, 1.5, 7), stdMat(style.island)); rock.rotation.x = Math.PI; rock.position.y = -.75; isl.add(rock); edges(rock); rock.userData.h = h; pickables.push(rock);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(w * 1.25, w * 1.22, .14, 7), stdMat(style.landHi)); cap.position.y = -.05; isl.add(cap); edges(cap);
    const under = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: hsl(h.hue, .9, .6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: style.light ? .35 : .55 })); under.scale.setScalar(3.4); under.position.y = -1.2; isl.add(under);
    g.position.y = .02; isl.add(g); isl.scale.setScalar(1.15); skyG.add(isl); h.mesh = isl; h.houseG = g;
  } else if (h.d === 'preview') { previewG.add(g); h.mesh = g; h.houseG = g; }
  else { const d = h.slot.d; placeOnSphere(g, d, surfR(d) - .03, h.seed * .8 - .4); g.scale.setScalar(h.isYou ? 1.8 : h.beacon ? 1.7 : h.human ? 1.3 : 1.05); planetG.add(g); h.mesh = g; h.houseG = g; }
  updateHouse(h, 0);
}
// festival lights: each style looks different on the house
function makeDecor(h, top, fz) {
  const k = h.light; if (!k || !h.human) return null;
  const G = new THREE.Group(); G.userData.k = k; const pts = [], cols = [];
  const P = (x, y, z, c) => { pts.push(x, y, z); const cc = new THREE.Color(c); cols.push(cc.r, cc.g, cc.b); };
  const em = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 0, roughness: .5, flatShading: true, userData: { ei: i } });
  const mesh = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); G.add(o); return o; };
  const eave = Math.min(top * .62, .7);
  if (k === 'string' || k === 'banners' || k === 'snow') for (let i = 0; i <= 12; i++) { const t = i / 12; P(-.62 + t * 1.24, eave + .08 - Math.sin(t * Math.PI) * .16, fz + .12, ['#ffe2a0', '#ffd27a', '#fff2c8'][i % 3]); }
  if (k === 'banners') { const cs = ['#ff6fa8', '#5ad0ff', '#ffd23f', '#8ee07a', '#b48cff']; for (let i = 0; i < 8; i++) { const t = (i + .5) / 8; const p = mesh(new THREE.PlaneGeometry(.14, .17), new THREE.MeshStandardMaterial({ color: cs[i % 5], side: THREE.DoubleSide, emissive: cs[i % 5], emissiveIntensity: 0, userData: { ei: .5 } }), -.62 + t * 1.24, eave - Math.sin(t * Math.PI) * .16, fz + .13); p.rotation.z = (i % 2 ? .08 : -.08); } }
  if (k === 'lantern') for (const x of [-.42, -.14, .14, .42]) { mesh(new THREE.SphereGeometry(.1, 10, 8), em('#ff4a2c', 1.6), x, eave - .08, fz + .16).scale.y = 1.25; mesh(new THREE.CylinderGeometry(.008, .008, .1), stdMat('#f2c45a'), x, eave - .18, fz + .14); P(x, eave - .06, fz + .14, '#ff8a4a'); }
  if (k === 'stars') for (const x of [-.36, 0, .36]) { mesh(new THREE.OctahedronGeometry(.1, 0), em('#ffd36a', 1.8), x, eave - .1, fz + .16); P(x, eave - .08, fz + .15, '#ffe6a0'); }
  if (k === 'lamps' || k === 'marigold') for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.cos(a) * .72, z = Math.sin(a) * .72; mesh(new THREE.CylinderGeometry(.045, .03, .04, 8), em(k === 'lamps' ? '#e88a4a' : '#fff4e0', .4), x, .02, z); P(x, .1, z, '#ffb040'); }
  if (k === 'marigold') for (let i = 0; i < 14; i++) { const t = i / 13, x = -.5 + t, y = eave + .06 - Math.sin(t * Math.PI) * .14; mesh(new THREE.SphereGeometry(.06, 6, 5), em('#ff9a1f', .9), x, y, fz + .12); }
  if (k === 'flowers') { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; mesh(new THREE.SphereGeometry(.05, 6, 5), em(i % 2 ? '#ffb6d0' : '#fff4f8', .8), Math.cos(a) * .55, eave + .04 + Math.sin(a) * .05, Math.sin(a) * .5 + .05); } for (const x of [-.55, .55]) { mesh(new THREE.CylinderGeometry(.06, .05, .08, 8), stdMat('#c9694a'), x, .04, fz + .1); mesh(new THREE.IcosahedronGeometry(.07, 0), em('#ff8ab8', .5), x, .14, fz + .1); } }
  if (k === 'snow') { const tr = mesh(new THREE.ConeGeometry(.16, .42, 7), stdMat('#3f7a52'), .62, .21, .3); for (let i = 0; i < 18; i++) P((Math.random() - .5) * 1.4, .2 + Math.random() * 1.4, (Math.random() - .5) * 1.4, '#ffffff'); }
  if (k === 'sky') for (let i = 0; i < 10; i++) P((Math.random() - .5) * .8, top + Math.random() * 2.2, (Math.random() - .5) * .8, '#ffb050');
  if (k === 'fireworks') for (let i = 0; i < 26; i++) P(0, top + 1.4, 0, ['#ff7ab0', '#7ad8ff', '#ffe27a', '#8ee07a'][i % 4]);
  if (pts.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: GLOW, vertexColors: true, size: k === 'fireworks' ? .24 : k === 'snow' ? .1 : .22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 })); p.userData.base = pts.slice(); p.userData.top = top; G.add(p); G.userData.pts = p; }
  return G;
}
function decorTick(h, t) {
  const G = h.decor; if (!G || !h.mesh) return; const lit = h.lit;
  G.children.forEach(o => { if (o.isPoints) o.material.opacity = lit; else if (o.material && o.material.userData && o.material.userData.ei) o.material.emissiveIntensity = lit * o.material.userData.ei * (.85 + .15 * Math.sin(t * 3 + o.position.x * 9)); });
  const p = G.userData.pts; if (!p) return; const k = G.userData.k, a = p.geometry.attributes.position, b = p.userData.base, top = p.userData.top;
  if (k === 'sky') { for (let i = 0; i < a.count; i++) a.setY(i, top + ((b[i * 3 + 1] - top + t * .35 + i * .3) % 2.4)); a.needsUpdate = true; }
  else if (k === 'snow') { for (let i = 0; i < a.count; i++) a.setY(i, .15 + ((b[i * 3 + 1] - t * .25 + 10) % 1.5)); a.needsUpdate = true; }
  else if (k === 'fireworks') { const ph = (t * .5 + h.phase) % 2, r = Math.min(1, ph) * .8; for (let i = 0; i < a.count; i++) a.setXYZ(i, Math.cos(i * 2.4) * r, top + 1.4 + Math.sin(i * 1.7) * r - ph * ph * .2, Math.sin(i * 2.4) * r * .6); a.needsUpdate = true; p.material.opacity = lit * Math.max(0, 1.3 - ph); }
}
(function decorLoop() { const t = performance.now() / 1000; for (const h of S.homes) if (h.decor) decorTick(h, t); if (window.__pvH && window.__pvH.decor) decorTick(window.__pvH, t); requestAnimationFrame(decorLoop); })();

/* ---------- a visitor's house on any screen ---------- */
let WALLGHOST = null;
function nearSlot(cont, at) { const fr = slots[cont].filter(x => !x.used); if (!fr.length) return null; if (!at) return emptiestSlot(cont) || fr[0]; const v = V3().fromArray(at); return fr.reduce((b, x) => x.d.angleTo(v) < b.d.angleTo(v) ? x : b); }
function dropGhost() { const h = WALLGHOST; if (!h) return; WALLGHOST = null; if (h.slot && h.slot.used === h) h.slot.used = null; if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh); S.homes = S.homes.filter(x => x !== h); }
function wallGhost(d) {   // the wall builds the same house, in the same spot, as the visitor taps
  if (!d || !d.cont || !slots[d.cont]) { dropGhost(); return; }
  let h = WALLGHOST;
  if (!h || h._cont !== d.cont) { dropGhost(); const slot = nearSlot(d.cont, d.at); if (!slot) return;
    h = makeHome({ q: '', from: homeIn(d.cont), mood: 'calm', floors: 1, roof: 0, extra: { build: 0, roofP: 0, lit: .6, litTarget: .6, isYou: true, w: .95 } }, d.cont, { slot }); slot.used = h; h._cont = d.cont; h.ghost = true; S.homes.push(h); WALLGHOST = h; }
  const key = [d.style, d.light, d.pet, d.dish, d.hue].join();
  if (key !== h._key) { h._key = key; Object.assign(h, { style: d.style, light: d.light, dish: d.dish, pet: d.pet, hue: d.hue, human: true, lit: .6, litTarget: .6 }); const first = !h._built; buildHouse(h); h.build = first ? 0 : h.floors; h.roofP = 1; h.finalizing = first; h._built = true; if (!first && h.mesh) { h.mesh.scale.multiplyScalar(.9); h._pop = S.t; } burst(heroWorld(h), h.hue, 40, 2.5); }
  focusOn(h);
}
function homeFrom(o, built) {
  const slot = slots[o.cont] ? nearSlot(o.cont, o.at) : allSlots().find(x => !x.used); if (!slot) return null;
  const h = makeHome({ q: o.q, from: homeIn(o.cont), mood: guessMood(o.q), floors: 1, roof: 0, extra: built ? { w: .95 } : { build: 0, roofP: 1, lit: 0, litTarget: 0, w: .95 } }, o.cont, { slot });
  Object.assign(h, { hue: o.hue, gid: o.id, style: o.style, light: o.light, dish: o.dish, pet: o.pet, beacon: !built }); slot.used = h; S.homes.push(h); buildHouse(h); return h;
}
let lastArrival = performance.now();
function arriveOn(o) {
  dropGhost(); const h = homeFrom(o, false); if (!h) return; h.finalizing = true; focusOn(h); lastArrival = performance.now();
  S.homes.forEach(x => { if (x !== h && x.beaconM) x.beaconM.forEach(m => m.visible = false); });
  setTimeout(() => { h.litTarget = 1; sfx('arrive') || chime(h.hue); burst(heroWorld(h), h.hue, 200, 5); S.words += h.words; showTag(h, 6000); caption(`<small>${o.demo ? 'demo · ' : ''}A new home just lit up · ${esc(contName(o.cont))}</small><q>${esc(h.q)}</q><em>— ${esc(sName(h.style))} with ${esc(lName(h.light).toLowerCase())}</em>`, 7000); }, 1800);
  setTimeout(() => { if (S.homes.includes(h)) connect(h); }, 6200);
  setTimeout(() => { if (S.focus === h || S.focusPair) idle(); }, 15000);
  setTimeout(() => { (h.beaconM || []).forEach(o => o.visible = false); }, 30000);
}
function restoreAdded() { loadAdded().forEach(o => { const h = homeFrom(o, true); if (h) S.words += h.words; }); S.shownWords = S.words; }
const DEMO = [['You belong here.'], ['Be kind, have fun.'], ['The world is kinder than you think.'], ['Share your food, share your joy.'], ['Keep a light on for someone.'], ['Wherever you’re from, welcome home.'], ['Laugh loud tonight.'], ['Someone is proud of you.']];
function demoVisitor() { const cont = CONT_KEYS.filter(k => k !== 'AN')[(Math.random() * 6) | 0]; arriveOn({ id: 'demo' + Date.now(), q: DEMO[(Math.random() * DEMO.length) | 0][0], cont, style: HSTY[(Math.random() * 8) | 0].k, light: LIGHTS4[(Math.random() * LIGHTS4.length) | 0].k, dish: DISHES[(Math.random() * 12) | 0][0], pet: PETS[(Math.random() * 8) | 0][0], hue: [20, 44, 168, 214, 276, 338][(Math.random() * 6) | 0], demo: true }); }


/* =========================== FESTIVAL PLACES =========================== */
// Each festival has its own place on the globe, where it is celebrated. The tour visits these places, not people's houses.
const FEST = [
  { k: 'lamps', name: 'Diwali', sub: 'the festival of lights · rows of little oil lamps and rangoli', lat: 22, lon: 80 },
  { k: 'lantern', name: 'Lunar New Year', sub: 'red lanterns for a lucky new year', lat: 40, lon: 114 },
  { k: 'sky', name: 'Yi Peng', sub: 'thousands of sky lanterns rising together', lat: 12, lon: 100 },
  { k: 'marigold', name: 'Día de los Muertos', sub: 'marigolds and candles to remember the people we love', lat: 22, lon: -102 },
  { k: 'snow', name: 'Christmas market', sub: 'twinkling stalls and a giant glowing tree', lat: 52, lon: 0 },
  { k: 'flowers', name: 'Midsummer', sub: 'flower crowns on the longest day of the year', lat: 62, lon: 22 },
  { k: 'stars', name: 'Eid', sub: 'star lanterns glowing after the new moon', lat: 24, lon: 42 },
  { k: 'banners', name: 'Festa Junina', sub: 'paper flags, music and bonfires', lat: -10, lon: -48 },
  { k: 'fireworks', name: 'Carnival', sub: 'music, colour and fireworks', lat: -28, lon: -64 },
  { k: 'string', name: 'Matariki', sub: 'the new year stars rise over the sea', lat: -30, lon: 150 }
];
FEST.forEach(f => { f.d = llDir(f.lat, f.lon); });
const FEST_ROAD_N = FEST.length;
// not everyone celebrates a festival: a rave and an open-air concert, on two empty spots, added after the homes are placed so nothing moves
const VENUES = [
  { k: 'rave', name: 'Rave', sub: 'neon lasers, a DJ and dancing under the stars', lat: -47, lon: 28 },
  { k: 'concert', name: 'Open-air concert', sub: 'a stage, spotlights and everyone singing along', lat: -55, lon: 92 }
];
function addVenues() { VENUES.forEach(v => { if (FEST.includes(v)) return; v.d = llDir(v.lat, v.lon); FEST.push(v); for (const sl of allSlots()) if (!sl.used && sl.d.angleTo(v.d) < .22) sl.used = 'plaza'; }); }
function reservePlazas() { for (const f of FEST) for (const sl of allSlots()) if (!sl.used && sl.d.angleTo(f.d) < .22) sl.used = 'plaza'; }
function textSprite(text, w = 3.2, color = '#fff6e4', font = '700 64px "Atkinson Hyperlegible", sans-serif', bg = 'rgba(16,14,40,.55)') {
  const c = document.createElement('canvas'); c.width = 768; c.height = 160; const g = c.getContext('2d'); g.font = font; const tw = Math.min(740, g.measureText(text).width + 70);
  g.fillStyle = bg; g.beginPath(); g.roundRect((768 - tw) / 2, 30, tw, 100, 50); g.fill(); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 384, 82);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); sp.scale.set(w, w * 160 / 768, 1); return sp;
}
let plazaG = null; const plazaAnchors = {}; let LABELS = [];
function buildPlazas() {
  LABELS = []; plazaG = new THREE.Group(); planetG.add(plazaG);
  const em = (c, i = 1.5) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: i, roughness: .5, flatShading: true }); return m; };
  const glowPts = (n, col, size, fn) => { const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3), cl = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const [x, y, z, c] = fn(i); pos.set([x, y, z], i * 3); const cc = new THREE.Color(c || col); cl.set([cc.r, cc.g, cc.b], i * 3); } geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cl, 3)); return new THREE.Points(geo, new THREE.PointsMaterial({ map: GLOW, vertexColors: true, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); };
  for (const f of FEST) {
    const P = new THREE.Group(); placeOnSphere(P, f.d, surfR(f.d) - .12, 0); P.scale.setScalar(2.1); plazaG.add(P); P.userData.k = f.k;
    const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); P.add(o); return o; };
    add(new THREE.CylinderGeometry(1.05, 1.12, .1, 18), stdMat(style.light ? '#efe2cc' : '#6a5a52'), 0, .05, 0);
    const K = f.k;
    if (K === 'lamps') { ['#ff5a8a', '#ffd23f', '#5ad0ff', '#ff8a3c'].forEach((c, i) => add(new THREE.CylinderGeometry(.75 - i * .16, .75 - i * .16, .02, 24), stdMat(c), 0, .11 + i * .01, 0)); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add(new THREE.CylinderGeometry(.06, .04, .05, 8), em('#e88a4a', .5), Math.cos(a) * .92, .14, Math.sin(a) * .92); } P.add(glowPts(18, '#ffb040', .35, i => { const a = i / 18 * Math.PI * 2; return [Math.cos(a) * .92, .26, Math.sin(a) * .92]; })); add(new THREE.CylinderGeometry(.18, .12, .1, 10), em('#e88a4a', .6), 0, .2, 0); P.add(glowPts(1, '#ffd060', .9, () => [0, .42, 0])); }
    if (K === 'lantern') { const red = stdMat('#c8322a'); add(new THREE.BoxGeometry(.1, 1.5, .1), red, -.6, .8, 0); add(new THREE.BoxGeometry(.1, 1.5, .1), red, .6, .8, 0); add(new THREE.BoxGeometry(1.6, .12, .16), red, 0, 1.55, 0); add(new THREE.BoxGeometry(1.4, .08, .12), stdMat('#f2c45a'), 0, 1.38, 0); for (const x of [-.4, 0, .4]) { const l = add(new THREE.SphereGeometry(.16, 12, 10), em('#ff3a24', 1.4), x, 1.12, 0); l.scale.y = 1.25; } P.add(glowPts(3, '#ff7a4a', .7, i => [-.4 + i * .4, 1.12, 0])); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(new THREE.SphereGeometry(.07, 8, 6), em('#ff4a2c', 1.2), Math.cos(a) * .85, .5, Math.sin(a) * .85); } }
    if (K === 'sky') { const pts = glowPts(46, '#ffb050', .3, () => [(Math.random() - .5) * 1.6, .3 + Math.random() * 5, (Math.random() - .5) * 1.6]); P.add(pts); const base = pts.geometry.attributes.position.array.slice(); props.push(dt => { const a = pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, .3 + ((base[i * 3 + 1] + S.t * .5 + i * .37) % 5.2)); a.needsUpdate = true; }); for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.08, .06, .14, 6), em('#ffb050', 1.2), (Math.random() - .5) * 1.2, .2, (Math.random() - .5) * 1.2); }
    if (K === 'marigold') { const arch = add(new THREE.TorusGeometry(.7, .1, 8, 28, Math.PI), em('#ff9a1f', .9), 0, .12, 0); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; add(new THREE.SphereGeometry(.08, 6, 5), em(i % 2 ? '#ff7a10' : '#ffb21f', 1), Math.cos(a) * .7, .12 + Math.sin(a) * .7, 0); } for (let i = 0; i < 12; i++) { const x = -.8 + (i % 6) * .32, z = i < 6 ? .55 : -.55; add(new THREE.CylinderGeometry(.04, .04, .18, 6), stdMat('#fff4e0'), x, .19, z); } P.add(glowPts(12, '#ffc060', .28, i => [-.8 + (i % 6) * .32, .34, i < 6 ? .55 : -.55])); }
    if (K === 'snow') { const gm = stdMat('#2f6a46'); [[.55, .7, .45], [.42, .6, .85], [.28, .5, 1.2]].forEach(([r, h, y]) => add(new THREE.ConeGeometry(r, h, 8), gm, 0, y, 0)); add(new THREE.OctahedronGeometry(.12, 0), em('#ffd36a', 2), 0, 1.55, 0); P.add(glowPts(30, '#ffe2a0', .2, i => { const t = i / 30, a = t * 14, r = .55 - t * .42; return [Math.cos(a) * r, .3 + t * 1.15, Math.sin(a) * r, ['#ffe2a0', '#ff6a6a', '#7ad8ff'][i % 3]]; })); for (const [x, z] of [[-.8, .3], [.8, .3], [0, -.85]]) { add(new THREE.BoxGeometry(.32, .24, .26), stdMat('#a0663a'), x, .22, z); add(new THREE.ConeGeometry(.26, .16, 4), stdMat('#f4f4f4'), x, .42, z).rotation.y = Math.PI / 4; } const sn = glowPts(40, '#ffffff', .1, () => [(Math.random() - .5) * 2.2, Math.random() * 2.4, (Math.random() - .5) * 2.2]); P.add(sn); const sb = sn.geometry.attributes.position.array.slice(); props.push(() => { const a = sn.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, 2.4 - ((2.4 - sb[i * 3 + 1] + S.t * .3) % 2.4)); a.needsUpdate = true; }); }
    if (K === 'flowers') { add(new THREE.CylinderGeometry(.04, .05, 1.8, 6), stdMat('#f4ead8'), 0, .95, 0); add(new THREE.TorusGeometry(.32, .06, 6, 18), stdMat('#7fb07a'), 0, 1.7, 0).rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(new THREE.SphereGeometry(.06, 6, 5), em(['#ffb6d0', '#fff4f8', '#ffd66a'][i % 3], .6), Math.cos(a) * .32, 1.7, Math.sin(a) * .32); add(new THREE.SphereGeometry(.07, 6, 5), em(['#ffb6d0', '#c4a0ec', '#ffd66a'][i % 3], .5), Math.cos(a) * .85, .16, Math.sin(a) * .85); } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const g2 = new THREE.BufferGeometry().setFromPoints([V3(0, 1.7, 0), V3(Math.cos(a) * .85, .2, Math.sin(a) * .85)]); P.add(new THREE.Line(g2, new THREE.LineBasicMaterial({ color: ['#ff8ab8', '#7ad8ff', '#ffd66a'][i % 3] }))); } }
    if (K === 'stars') { const gold = stdMat('#d9a441'); add(new THREE.BoxGeometry(.08, 1.4, .08), gold, -.6, .75, 0); add(new THREE.BoxGeometry(.08, 1.4, .08), gold, .6, .75, 0); add(new THREE.TorusGeometry(.6, .05, 6, 24, Math.PI), gold, 0, 1.45, 0); for (const x of [-.36, 0, .36]) add(new THREE.OctahedronGeometry(.12, 0), em('#ffd36a', 1.8), x, 1.1 - Math.abs(x) * .3, 0); P.add(glowPts(3, '#ffe6a0', .5, i => [-.36 + i * .36, 1.1 - Math.abs(-.36 + i * .36) * .3, 0])); const moon = add(new THREE.TorusGeometry(.2, .05, 6, 18, Math.PI * 1.3), em('#fff0c0', 1.2), 0, 2.3, 0); moon.rotation.z = -.6; }
    if (K === 'banners') { const pole = stdMat('#8a6a4a'); const cs = ['#ff6fa8', '#5ad0ff', '#ffd23f', '#8ee07a', '#b48cff']; const corners = [[-.85, -.85], [.85, -.85], [.85, .85], [-.85, .85]]; corners.forEach(([x, z]) => add(new THREE.CylinderGeometry(.03, .03, 1.3, 6), pole, x, .65, z)); [[0, 2], [1, 3]].forEach(([a, b]) => { const A2 = corners[a], B2 = corners[b]; for (let i = 1; i < 10; i++) { const t = i / 10, x = A2[0] + (B2[0] - A2[0]) * t, z = A2[1] + (B2[1] - A2[1]) * t, y = 1.25 - Math.sin(t * Math.PI) * .25; const fl = add(new THREE.PlaneGeometry(.14, .17), new THREE.MeshStandardMaterial({ color: cs[i % 5], side: THREE.DoubleSide, emissive: cs[i % 5], emissiveIntensity: .35 }), x, y, z); fl.rotation.y = Math.atan2(B2[0] - A2[0], B2[1] - A2[1]) + Math.PI / 2; } }); add(new THREE.ConeGeometry(.22, .3, 6), em('#ff7a2a', 1.2), 0, .25, 0); P.add(glowPts(1, '#ff9a40', 1.0, () => [0, .4, 0])); }
    if (K === 'fireworks') { add(new THREE.BoxGeometry(1.2, .14, .6), stdMat('#5a4a7a'), 0, .17, 0); const fw = glowPts(60, '#ff7ab0', .34, i => [0, 3, 0, ['#ff7ab0', '#7ad8ff', '#ffe27a', '#8ee07a'][i % 4]]); P.add(fw); const ph0 = Math.random() * 2; props.push(() => { const ph = (S.t * .45 + ph0) % 2, r = Math.min(1, ph) * 1.6, a = fw.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const th = i * 2.4, el = (i % 7) / 7 * Math.PI - Math.PI / 2; a.setXYZ(i, Math.cos(th) * Math.cos(el) * r, 3 + Math.sin(el) * r - ph * ph * .3, Math.sin(th) * Math.cos(el) * r); } a.needsUpdate = true; fw.material.opacity = Math.max(0, 1.4 - ph); }); }
    if (K === 'string') { P.add(glowPts(7, '#ffffff', .55, i => [[-.5, .3, .1, .6, .2, -.3, .5][i], 2.4 + [0, .3, .5, .2, -.2, -.3, -.4][i], [0, .2, -.1, .1, .3, -.2, -.3][i], '#cfe6ff'])); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.CylinderGeometry(.03, .03, .9, 6), stdMat('#8a6a4a'), Math.cos(a) * .85, .45, Math.sin(a) * .85); } P.add(glowPts(36, '#ffe2a0', .2, i => { const a = i / 36 * Math.PI * 2; return [Math.cos(a) * .85, .85 - Math.abs(Math.sin(a * 3)) * .15, Math.sin(a) * .85]; })); }
    if (K === 'rave') {   // neon laser tunnel, DJ booth with a pulsing orb, sweeping lasers, a jumping crowd
      add(new THREE.CylinderGeometry(1.0, 1.0, .03, 32), stdMat('#140a26'), 0, .11, 0);
      const neon = h => new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(h, 1, .55).multiplyScalar(2.2), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const arches = []; for (let i = 0; i < 7; i++) { const a = add(new THREE.TorusGeometry(.86 - i * .02, .022, 6, 40, Math.PI), neon(i / 7), 0, .12, -.72 + i * .24); arches.push(a); }
      add(new THREE.BoxGeometry(.62, .24, .26), stdMat('#1c1430'), 0, .24, -.86); add(new THREE.BoxGeometry(.6, .04, .02), em('#4ef0ff', 2), 0, .3, -.72);
      const orb = add(new THREE.SphereGeometry(.15, 16, 12), em('#9a7bff', 2.4), 0, .62, -.86);
      const lz = new THREE.Group(); lz.position.set(0, .62, -.86); P.add(lz); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 2.2, 4), neon(i % 2 ? .33 : .9)); m.position.y = 1.1; const pv = new THREE.Group(); pv.rotation.set(.5 + (i % 3) * .25, 0, (i - 2.5) * .35); pv.add(m); lz.add(pv); }
      const n = 70, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 1.4, z = -.45 + Math.random() * 1.2; base.push([x, z, Math.random() * 6]); pos.set([x, .16, z], i * 3); const c = new THREE.Color().setHSL(Math.random(), 1, .6); col.set([c.r, c.g, c.b], i * 3); }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); P.add(new THREE.Points(cg, new THREE.PointsMaterial({ map: GLOW, size: .16, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      props.push(() => { const t = S.t, beat = t * 2.1, kick = Math.pow(1 - (beat % 1), 3);
        arches.forEach((a, i) => { a.material.color.setHSL(((i / 7) + t * .12) % 1, 1, .55).multiplyScalar(1.6 + kick * 1.6); a.scale.setScalar(1 + kick * .04 * ((i % 2) ? 1 : -1)); });
        orb.scale.setScalar(1 + kick * .35); orb.material.emissive.setHSL((t * .1) % 1, 1, .6); lz.rotation.y = Math.sin(t * .9) * 1.1; lz.children.forEach((pv, i) => pv.children[0].material.color.setHSL(((i * .17) + t * .2) % 1, 1, .55).multiplyScalar(2 + kick * 2));
        const pa = cg.attributes.position; base.forEach((b, i) => pa.setY(i, .16 + Math.abs(Math.sin(beat * Math.PI + b[2])) * .07)); pa.needsUpdate = true; });
    }
    if (K === 'concert') {   // a little open-air stage: band, coloured spotlights, string lights, a waving crowd
      const wood = stdMat('#7a4a32'), dark = stdMat('#1d3a40');
      add(new THREE.BoxGeometry(1.3, .18, .58), wood, 0, .2, -.45); add(new THREE.BoxGeometry(1.3, .72, .05), dark, 0, .64, -.73); add(new THREE.BoxGeometry(1.42, .035, .035), stdMat('#3a3a44'), 0, 1.0, -.16); add(new THREE.BoxGeometry(1.2, .005, .5), em('#ffd6f0', .25), 0, .295, -.45);
      [-.62, .62].forEach(x => { add(new THREE.BoxGeometry(.05, .8, .05), wood, x, .6, -.16); add(new THREE.BoxGeometry(.2, .38, .2), stdMat('#202024'), x * 1.22, .3, -.3); });
      P.add(glowPts(16, '#ffe2a0', .16, i => [-.68 + i * .09, .96, -.12]));
      const band = []; ['#ffd23f', '#ff6fa8', '#5ad0ff', '#8ee07a'].forEach((c, i) => { const g = new THREE.Group(); g.position.set(-.42 + i * .28, .29, -.5); const b = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, .2, 8), stdMat(c)); b.position.y = .1; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), stdMat('#f2c9a0')); h.position.y = .25; g.add(h); P.add(g); band.push(g); });
      const spots = []; ['#7cf5a0', '#ffe066', '#ff9a4a', '#ff7ab8', '#6ad8ff'].forEach((c, i) => { const pv = new THREE.Group(); pv.position.set(-.5 + i * .25, .97, -.3); const cone = new THREE.Mesh(new THREE.ConeGeometry(.16, .72, 18, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5), transparent: true, opacity: .32, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); cone.position.y = -.36; pv.add(cone); P.add(pv); spots.push(pv); });
      const n = 80, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 1.5, z = .0 + Math.random() * .85; base.push([x, z, Math.random() * 6]); pos.set([x, .16, z], i * 3); const c = new THREE.Color(['#ff6fa8', '#5ad0ff', '#ffd23f', '#8ee07a', '#b48cff', '#ffffff'][i % 6]); col.set([c.r, c.g, c.b], i * 3); }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); P.add(new THREE.Points(cg, new THREE.PointsMaterial({ map: GLOW, size: .13, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })));
      props.push(() => { const t = S.t; band.forEach((g, i) => { g.position.y = .29 + Math.abs(Math.sin(t * 4 + i)) * .03; g.rotation.y = Math.sin(t * 2 + i) * .4; });
        spots.forEach((pv, i) => { pv.rotation.z = Math.sin(t * .8 + i * 1.3) * .35; pv.rotation.x = Math.cos(t * .6 + i) * .15; });
        const pa = cg.attributes.position; base.forEach((b, i) => pa.setY(i, .16 + Math.max(0, Math.sin(t * 3 + b[2])) * .05)); pa.needsUpdate = true; });
    }
    const lab = textSprite(f.name, 2.2, '#fff6e4', '700 66px "Atkinson Hyperlegible", sans-serif', 'rgba(120,40,60,.6)'); LABELS.push(lab); lab.position.set(0, K === 'sky' || K === 'fireworks' ? 3.6 : 2.5, 0); P.add(lab);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .05, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd27a).multiplyScalar(2.5), transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.y = .12; P.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.2, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); beam.position.y = 4.5; P.add(beam);
    props.push(() => { const on = S.focus && S.focus.d === 'fest' && S.focus.k === f.k ? 1 : 0; ring.material.opacity = lerp(ring.material.opacity, on * (.7 + .3 * Math.sin(S.t * 3)), .08); ring.scale.setScalar(1 + .06 * Math.sin(S.t * 2)); beam.material.opacity = lerp(beam.material.opacity, on * .14, .06); });
    const an = new THREE.Object3D(); an.position.set(0, 1, 0); P.add(an); plazaAnchors[f.k] = an;
  }
  // continent names floating over the world
  for (const k of CONT_KEYS) { const sp = textSprite(CONT[k].name, 4.2, '#ffe6b0', '700 70px "Atkinson Hyperlegible", sans-serif', 'rgba(16,14,40,.45)'); sp.position.copy(CONT[k].d).multiplyScalar(RAD + 2.6); sp.userData.big = true; plazaG.add(sp); LABELS.push(sp); }
  buildRoads();
  setTimeout(() => { LIFE = buildLife(); buildSkyCons(); }, 0);
  props.push(() => { const cp = camera.position, wp = V3(); for (const l of LABELS) { if (!l.parent) continue; l.getWorldPosition(wp); const n = wp.clone().normalize(), v = cp.clone().sub(wp).normalize(); const dd = wp.distanceTo(cp); l.material.opacity = clamp((n.dot(v) - .15) * 3, 0, 1) * (l.userData.big ? clamp((dd - 22) / 8, 0, 1) : clamp((dd - 8) / 6, 0, 1)); } });
}

/* =========================== ROADS + WALKING =========================== */
// a little road network joining every festival place and every continent, so people can walk the world
const ROAD = { nodes: [], adj: [], edges: [] };
(function makeGraph() {
  const N = []; FEST.forEach(f => N.push({ d: f.d, k: f.k, name: f.name })); CONT_KEYS.forEach(k => N.push({ d: CONT[k].d.clone().normalize(), k: 'c_' + k, name: CONT[k].name }));
  const adj = N.map(() => []), E = [], has = (a, b) => adj[a].includes(b), link = (a, b) => { if (a === b || has(a, b)) return; adj[a].push(b); adj[b].push(a); E.push([a, b]); };
  // minimum spanning tree (Prim) so everything is reachable
  const inT = new Set([0]); while (inT.size < N.length) { let best = null; for (const a of inT) for (let b = 0; b < N.length; b++) if (!inT.has(b)) { const w = N[a].d.angleTo(N[b].d); if (!best || w < best[0]) best = [w, a, b]; } link(best[1], best[2]); inT.add(best[2]); }
  // plus each place's nearest neighbour for a few loops
  N.forEach((n, a) => { let b = -1, w = 9; N.forEach((m, j) => { if (j !== a && !has(a, j)) { const x = n.d.angleTo(m.d); if (x < w) { w = x; b = j; } } }); if (b >= 0 && w < .75) link(a, b); });
  Object.assign(ROAD, { nodes: N, adj, edges: E });
})();
const roadR = d => Math.max(surfR(d), RAD + .02) + .2;
// keep homes off the roads: slide any home spot that sits on a road to the roadside (or drop it if there is no room)
const ROAD_PTS = []; for (const [a, b] of ROAD.edges) edgeDirs(ROAD.nodes[a].d, ROAD.nodes[b].d, .01).forEach(d => ROAD_PTS.push(d));
const roadDist = d => { let w = 9, n = null; for (const p of ROAD_PTS) { const x = p.angleTo(d); if (x < w) { w = x; n = p; } } return [w, n]; };
const HOUSE_CLEAR = .072;   // radians from a road centre line to a home centre (road half-width + house half-width)
(function homesOffRoads() {
  let moved = 0, dropped = 0;
  for (const k of CONT_KEYS) {
    slots[k] = slots[k].filter(s => {
      const [w, n] = roadDist(s.d); if (w >= HOUSE_CLEAR) return true;
      const away = s.d.clone().sub(n.clone().multiplyScalar(n.dot(s.d))); if (away.lengthSq() < 1e-8) away.set(n.y, -n.x, 0); away.normalize();
      for (const sign of [1, -1]) {
        const ax = V3().crossVectors(n, away.clone().multiplyScalar(sign)).normalize();
        const c = n.clone().applyAxisAngle(ax, -(HOUSE_CLEAR + .006)).normalize();
        if (landF(c) < .1 || roadDist(c)[0] < HOUSE_CLEAR || CONT_KEYS.some(k2 => slots[k2].some(o => o !== s && o.d.angleTo(c) < .095))) continue;
        s.d.copy(c); moved++; return true;
      }
      dropped++; return false;
    });
  }
  // top up: new spots on open land away from roads, so the line of 100–200 people never runs out of room
  let added = 0; const N = 9000;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963 + 1.1; const d = V3(Math.cos(th) * r, y, Math.sin(th) * r);
    if (landF(d) < .14) continue; const [kind, v] = contOf(d); if (v > 1.0 || !slots[kind]) continue;
    if (CONT_KEYS.some(k2 => slots[k2].some(o => o.d.angleTo(d) < .108))) continue;
    if (roadDist(d)[0] < HOUSE_CLEAR + .01 || FEST.some(f => f.d.angleTo(d) < .2)) continue;
    slots[kind].push({ d, used: null, ang: v }); added++;
    for (let t = treeDirs.length - 1; t >= 0; t--) if (treeDirs[t].angleTo(d) < .06) treeDirs.splice(t, 1);
  }
  CONT_KEYS.forEach(k => slots[k].sort((a, b) => a.ang - b.ang));
  window.__offRoad = { moved, dropped, added };
})();

function slerpDir(a, b, t) { const w = a.angleTo(b); if (w < 1e-4) return a.clone(); const s = Math.sin(w); return a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).add(b.clone().multiplyScalar(Math.sin(t * w) / s)).normalize(); }
let ROADTEX = null;
function roadTex() {
  if (ROADTEX) return ROADTEX;
  ROADTEX = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#d9c39a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(${120 + Math.random() * 60 | 0},${100 + Math.random() * 50 | 0},70,.18)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } g.fillStyle = '#a8865a'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); g.fillStyle = '#fff4d6'; for (let y = 10; y < h; y += 64) g.fillRect(w / 2 - 2.5, y, 5, 30); });
  ROADTEX.wrapS = ROADTEX.wrapT = THREE.RepeatWrapping; return ROADTEX;
}
function roadStrip(dirs, width, parent) {
  const pos = [], uv = [], idx = []; let L = 0;
  for (let i = 0; i < dirs.length; i++) {
    const d = dirs[i], nx = dirs[Math.min(i + 1, dirs.length - 1)], pv = dirs[Math.max(i - 1, 0)];
    const tan = nx.clone().sub(pv).normalize(), side = V3().crossVectors(d, tan).normalize().multiplyScalar(width / 2), r = roadR(d), c = d.clone().multiplyScalar(r);
    if (i) L += dirs[i].angleTo(dirs[i - 1]) * RAD;
    pos.push(...c.clone().add(side).toArray(), ...c.clone().sub(side).toArray()); uv.push(0, L / 2.2, 1, L / 2.2);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: roadTex(), emissiveMap: roadTex(), emissive: 0xffffff, emissiveIntensity: style.light ? .1 : .22, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); parent.add(m); return m;
}
function edgeDirs(a, b, step = .025) { const n = Math.max(2, Math.ceil(a.angleTo(b) / step)); const out = []; for (let i = 0; i <= n; i++) out.push(slerpDir(a, b, i / n)); return out; }
function buildRoads() {
  const G = new THREE.Group(); plazaG.add(G); const lamps = [];
  for (const [a, b] of ROAD.edges) { const dirs = edgeDirs(ROAD.nodes[a].d, ROAD.nodes[b].d); roadStrip(dirs, .62, G); dirs.forEach((d, i) => { if (i % 3 === 1) { const nx = dirs[Math.min(i + 1, dirs.length - 1)]; const side = V3().crossVectors(d, nx.clone().sub(d)).normalize().multiplyScalar(i % 6 === 1 ? .48 : -.48); lamps.push(d.clone().multiplyScalar(roadR(d) + .38).add(side)); } }); }
  // lamp posts: tiny poles + warm glows
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.025, .03, .4, 5), stdMat('#5a4636'), lamps.length); const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  lamps.forEach((p, i) => { const up = p.clone().normalize(); q.setFromUnitVectors(V3(0, 1, 0), up); M.compose(p.clone().sub(up.clone().multiplyScalar(.2)), q, V3(1, 1, 1)); pole.setMatrixAt(i, M); }); G.add(pole);
  const gg = new THREE.BufferGeometry().setFromPoints(lamps); G.add(new THREE.Points(gg, new THREE.PointsMaterial({ map: GLOW, color: new THREE.Color(style.win || '#ffc070').multiplyScalar(1.6), size: .42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  if (S.you && S.you.slot && S.you.placed) youSpur(G);
}
function youSpur(G) { const d = S.you.slot.d; let b = 0, w = 9; ROAD.nodes.forEach((n, j) => { const x = n.d.angleTo(d); if (x < w) { w = x; b = j; } }); roadStrip(edgeDirs(d, ROAD.nodes[b].d), .5, G || plazaG); }
function nearestNode(d) { let b = 0, w = 9; ROAD.nodes.forEach((n, j) => { const x = n.d.angleTo(d); if (x < w) { w = x; b = j; } }); return b; }
function roadPath(fromD, toNode) {   // Dijkstra over the road graph → list of waypoint directions
  const s = nearestNode(fromD), N = ROAD.nodes.length, dist = Array(N).fill(1e9), prev = Array(N).fill(-1), done = Array(N).fill(false); dist[s] = 0;
  for (let it = 0; it < N; it++) { let u = -1; for (let i = 0; i < N; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || dist[u] >= 1e9) break; done[u] = true; for (const v of ROAD.adj[u]) { const w = dist[u] + ROAD.nodes[u].d.angleTo(ROAD.nodes[v].d); if (w < dist[v]) { dist[v] = w; prev[v] = u; } } }
  const chain = []; for (let v = toNode; v >= 0; v = prev[v]) chain.unshift(v);
  const pts = edgeDirs(fromD, ROAD.nodes[chain[0]].d, .03); for (let i = 1; i < chain.length; i++) pts.push(...edgeDirs(ROAD.nodes[chain[i - 1]].d, ROAD.nodes[chain[i]].d, .03).slice(1));
  return pts;
}
/* the walker: a little person carrying a lantern, with your pet trotting behind */
function makeWalker(hue = 338, pet = null) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const col = new THREE.Color().setHSL(hue / 360, .55, .58);
  const coat = new THREE.Mesh(new THREE.ConeGeometry(.2, .46, 10), stdMat('#' + col.getHexString())); coat.position.y = .3; body.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 12), stdMat('#f1d2b4')); head.position.y = .62; body.add(head);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stdMat('#2b2f4e')); hat.position.y = .66; body.add(hat);
  const legs = []; for (const x of [-.07, .07]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .16, 6), stdMat('#3a2e3e')); l.position.set(x, .08, 0); body.add(l); legs.push(l); }
  const arm = new THREE.Group(); arm.position.set(.2, .42, -.02); body.add(arm);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .3, 4), stdMat('#5a4636')); stick.position.set(0, -.05, -.12); stick.rotation.x = .9; arm.add(stick);
  const lan = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff7a3c', emissive: '#ff7a3c', emissiveIntensity: 2.4 })); lan.scale.y = 1.3; lan.position.set(0, -.12, -.26); arm.add(lan);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: new THREE.Color(0xffa060).multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(.9); glow.position.copy(lan.position); arm.add(glow);
  const light = new THREE.PointLight(0xffa060, 2.2, 4, 1.6); light.position.copy(lan.position); arm.add(light);
  let petS = null; if (pet && DOODLE[pet]) { petS = new THREE.Sprite(new THREE.SpriteMaterial({ map: doodleTex(pet), transparent: true, depthWrite: false })); petS.scale.setScalar(.36); petS.position.set(-.32, .2, .42); g.add(petS); }
  g.userData = { body, legs, arm, petS };
  return g;
}
function animWalker(g, t, moving) {
  const u = g.userData, ph = t * 9; u.body.position.y = moving ? Math.abs(Math.sin(ph)) * .05 : Math.sin(t * 2) * .01;
  u.legs[0].rotation.x = moving ? Math.sin(ph) * .6 : 0; u.legs[1].rotation.x = moving ? -Math.sin(ph) * .6 : 0; u.arm.rotation.x = moving ? Math.sin(ph) * .25 : 0;
  if (u.petS) u.petS.position.y = .2 + (moving ? Math.abs(Math.sin(ph + 1)) * .08 : 0);
}
function orientOnSphere(obj, p, h) { const r = roadR(p) - .04; obj.position.copy(p).multiplyScalar(r); const rt = V3().crossVectors(p, h.clone().negate()).normalize(); obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, p, h.clone().negate())); }
function closeLook(on) {   // close-up views: calmer bloom, no tall beacon beams, smaller floating lanterns
  bloom.strength = style.bloom[0] * (on ? .45 : 1);
  for (const h of S.homes) (h.beaconM || []).forEach(o => { if (on) { o.userData.wasV = o.visible; o.visible = false; } else if (o.userData.wasV !== undefined) { o.visible = o.userData.wasV; delete o.userData.wasV; } });
  if (lanterns) { if (on) { lanterns.userData.sz = lanterns.userData.sz || lanterns.material.size; lanterns.material.size = lanterns.userData.sz * .35; } else if (lanterns.userData.sz) lanterns.material.size = lanterns.userData.sz; }
}
const WK = { on: false, p: V3(0, 1, 0), h: V3(0, 0, -1), keys: {}, spd: 1, path: null, pi: 0, mesh: null, near: null, nearH: null, onNear: null, sendT: 0 };
const SPEEDS = [1.1, 2.2, 4.4];
function walkStart(fromD, hue, pet) {
  WK.on = true; S.mode = 'walk'; idle(); hideTag(); WK.path = null;
  WK.p.copy(fromD).normalize(); const t = V3(0, 1, 0).sub(WK.p.clone().multiplyScalar(WK.p.y)); WK.h.copy(t.lengthSq() > 1e-4 ? t.normalize() : V3(0, 0, -1));
  // face the nearest road
  const nd = ROAD.nodes[nearestNode(WK.p)].d, tt = nd.clone().sub(WK.p.clone().multiplyScalar(WK.p.dot(nd))); if (tt.lengthSq() > 1e-5) WK.h.copy(tt.normalize());
  if (WK.mesh) WK.mesh.removeFromParent(); WK.mesh = makeWalker(hue, pet); planetG.add(WK.mesh); orientOnSphere(WK.mesh, WK.p, WK.h);
  closeLook(true);
}
function walkStop() { WK.ride = null; WK.on = false; WK.path = null; if (S.mode === 'walk') S.mode = 'planet'; if (WK.mesh) WK.mesh.removeFromParent(); WK.mesh = null; closeLook(false); bus.send({ type: 'walk', p: null }); }
function walkTo(nodeIdx) { if (nodeIdx >= FEST_ROAD_N && FEST[nodeIdx]) { WK.path = roadPath(WK.p, nearestNode(FEST[nodeIdx].d)).concat([FEST[nodeIdx].d.clone()]); WK.pi = 1; return; } WK.path = roadPath(WK.p, nodeIdx); WK.pi = 1; }
const _wq = new THREE.Quaternion();
// the walker slides around houses instead of walking through them (simple distance check against home spots)
const _ax = V3();
function walkAroundHomes() {
  for (let pass = 0; pass < 2; pass++) for (const h of S.homes) {
    if (!h.slot || !h.mesh || !h.mesh.parent) continue; const r = .045 * (h.mesh.scale.x || 1), a = WK.p.angleTo(h.slot.d);
    if (a < r) { _ax.crossVectors(h.slot.d, WK.p); if (_ax.lengthSq() < 1e-10) _ax.crossVectors(h.slot.d, WK.h); _ax.normalize(); WK.p.copy(h.slot.d).applyAxisAngle(_ax, r).normalize(); }
  }
}
function walkTick(dt) {
  if (!WK.on) return;
  if (WK.mesh && WK.mesh.parent !== planetG) planetG.add(WK.mesh);
  if (WK.ride) { const m = WK.ride.m; WK.p.copy(m.position).normalize(); WK.h.set(0, 0, -1).applyQuaternion(m.quaternion); WK.h.sub(WK.p.clone().multiplyScalar(WK.p.dot(WK.h))).normalize(); if (S.t > WK.sendT) { WK.sendT = S.t + .2; bus.send({ type: 'walk', p: WK.p.toArray(), h: WK.h.toArray() }); } return; }
  const K = WK.keys; let fwd = (K.up ? 1 : 0) - (K.down ? 1 : 0), turn = (K.left ? 1 : 0) - (K.right ? 1 : 0);
  if (fwd || turn) WK.path = null;
  if (WK.path) {   // follow the road to where they asked to go
    while (WK.pi < WK.path.length && WK.p.angleTo(WK.path[WK.pi]) < .012) WK.pi++;
    if (WK.pi >= WK.path.length) { WK.path = null; } else { const T = WK.path[WK.pi], want = T.clone().sub(WK.p.clone().multiplyScalar(WK.p.dot(T))).normalize(); WK.h.lerp(want, 1 - Math.exp(-dt * 6)).normalize(); fwd = 1; }
  }
  if (turn) { _wq.setFromAxisAngle(WK.p, turn * dt * 2.0); WK.h.applyQuaternion(_wq); }
  if (fwd) { const ax = V3().crossVectors(WK.p, WK.h).normalize(); _wq.setFromAxisAngle(ax, -fwd * SPEEDS[WK.spd] * dt / RAD); WK.p.applyQuaternion(_wq).normalize(); WK.h.applyQuaternion(_wq); }
  if (fwd) walkAroundHomes();
  WK.h.sub(WK.p.clone().multiplyScalar(WK.p.dot(WK.h))).normalize();
  if (WK.mesh) { orientOnSphere(WK.mesh, WK.p, WK.h); animWalker(WK.mesh, S.t, !!fwd); }
  // what's nearby?
  let nf = null; for (const f of FEST) if (WK.p.angleTo(f.d) < .17) nf = f;
  if (nf !== WK.near) { WK.near = nf; if (nf) { caption(`<small>You walked to</small><q style="quotes:none">${esc(nf.name)}</q><em>${esc(nf.sub)}</em>`, 6500); chime(60); const an = plazaAnchors[nf.k]; if (an) burst(an.getWorldPosition(V3()), 40, 60, 3); } if (WK.onNear) WK.onNear(nf, null); }
  let nh = null, bw = .1; for (const h of S.homes) if (h.human && h.q && h.slot && h.lit > .5) { const w = WK.p.angleTo(h.slot.d); if (w < bw) { bw = w; nh = h; } }
  if (nh !== WK.nearH) { WK.nearH = nh; if (nh) { showTag(nh, 5000); chime(nh.hue); } if (WK.onNear) WK.onNear(null, nh); }
  if (S.t > WK.sendT) { WK.sendT = S.t + .25; bus.send({ type: 'walk', p: WK.p.toArray(), h: WK.h.toArray() }); }
}
function walkCamera(dt) {
  // turn the whole world so the walker stands on top, heading away from the camera
  const p = WK.p, back = WK.h.clone().negate(), rt = V3().crossVectors(p, back).normalize();
  const Ml = new THREE.Matrix4().makeBasis(rt, p, back); _wq.setFromRotationMatrix(Ml).invert();
  planetG.quaternion.slerp(_wq, 1 - Math.exp(-dt * 7));
  const r = roadR(p); tPos.set(0, r + 3.3, 5.2); tLook.set(0, r + .3, -2.4);
  const f = 1 - Math.exp(-dt * 4); camera.up.set(0, 1, 0); camera.position.lerp(tPos, f); look.lerp(tLook, f); camera.lookAt(look);
}
/* the big wall shows the walker as a tiny glowing figure on the globe, no zoom */
function wallWalkers() {
  // the visitor's walker, seen on the wall: position updates arrive ~4 times a second (over the internet, unevenly),
  // so the figure glides toward the latest one every frame instead of jumping
  let m = null, hideT = 0, tp = null, th = null, lastMsg = 0, last = performance.now(); const cp = V3(), ch = V3(), _t = V3();
  bus.on(msg => {
    if (msg.type !== 'walk') return; clearTimeout(hideT);
    if (!msg.p) { if (m) m.removeFromParent(); m = null; tp = null; return; }
    const p = V3().fromArray(msg.p).normalize(), h = V3().fromArray(msg.h);
    if (!m) { m = makeWalker(338, null); m.scale.setScalar(2.2); cp.copy(p); ch.copy(h); }
    if (m.parent !== planetG) planetG.add(m);
    if (tp && tp.angleTo(p) > .5) { cp.copy(p); ch.copy(h); }   // a big jump (new walk): no sliding across the planet
    tp = p; th = h; lastMsg = performance.now();
    hideT = setTimeout(() => { if (m) m.removeFromParent(); m = null; tp = null; }, 6000);
  });
  (function glide(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (m && tp) {
      const k = 1 - Math.exp(-dt * 7); cp.lerp(tp, k).normalize(); ch.lerp(th, k);
      ch.sub(_t.copy(cp).multiplyScalar(cp.dot(ch))); if (ch.lengthSq() > 1e-8) ch.normalize();
      orientOnSphere(m, cp, ch); animWalker(m, S.t, cp.angleTo(tp) > .002 || now - lastMsg < 400);
    }
    requestAnimationFrame(glide);
  })(performance.now());
}

/* =========================== LIFE: people, festival crowds, ponds, mottos =========================== */
const MOTTOS = ['Be kind, have fun.', 'Share your food.', 'You belong here.', 'Call your mom.', 'Laugh loud tonight.', 'Keep a light on.', 'Small steps count.', 'Say thank you.', 'Hug your people.', 'Rest is not lazy.', 'Water your plants.', 'Dance badly, often.', 'Ask how they are.', 'Be the welcome.', 'Feed the birds.', 'Trust the slow days.'];
let PEOPLE_ON = true;
const NPCG = { geo: null };
function npcParts() {
  if (NPCG.geo) return NPCG;
  NPCG.geo = { coat: new THREE.ConeGeometry(.15, .34, 8), head: new THREE.SphereGeometry(.1, 10, 8), leg: new THREE.CylinderGeometry(.028, .028, .12, 5), lan: new THREE.SphereGeometry(.05, 8, 6) };
  NPCG.skin = ['#f1d2b4', '#d9a77c', '#a8714a', '#7a4b2c', '#e8c09a', '#5c3a22'].map(c => stdMat(c)); NPCG.dark = stdMat('#3a2e3e');
  NPCG.lanM = new THREE.MeshStandardMaterial({ color: '#ffb060', emissive: '#ffa040', emissiveIntensity: 2.2 });
  return NPCG;
}
function makeNPC(rr) {
  const P = npcParts(), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const coat = new THREE.Mesh(P.geo.coat, stdMat(new THREE.Color().setHSL(rr(), .5 + rr() * .3, .5 + rr() * .2))); coat.position.y = .23; body.add(coat);
  const head = new THREE.Mesh(P.geo.head, P.skin[(rr() * P.skin.length) | 0]); head.position.y = .47; body.add(head);
  const legs = []; for (const x of [-.05, .05]) { const l = new THREE.Mesh(P.geo.leg, P.dark); l.position.set(x, .06, 0); body.add(l); legs.push(l); }
  const arm = new THREE.Group(); arm.position.set(.15, .32, 0); body.add(arm);
  if (rr() < .6) { const ln = new THREE.Mesh(P.geo.lan, P.lanM); ln.position.set(0, -.12, -.12); arm.add(ln); }
  g.userData = { body, legs, arm, petS: null }; return g;
}
let lifeG = null, LIFE = null;
function buildLife() {
  lifeG = new THREE.Group(); planetG.add(lifeG); lifeG.visible = PEOPLE_ON;
  const rr = mulberry32(77), walkers = [];
  // strollers on the roads
  const nW = 46;
  for (let i = 0; i < nW; i++) {
    const [a, b] = ROAD.edges[i % ROAD.edges.length]; const m = makeNPC(rr); lifeG.add(m);
    walkers.push({ m, a: ROAD.nodes[a].d, b: ROAD.nodes[b].d, t: rr(), dir: rr() < .5 ? 1 : -1, sp: (.25 + rr() * .3) / (RAD * ROAD.nodes[a].d.angleTo(ROAD.nodes[b].d) + .01), side: (rr() < .5 ? -1 : 1) * (.12 + rr() * .08), pause: 0 });
  }
  // a little crowd dancing at every festival
  const crowd = [];
  FEST.forEach((f, fi) => { const up = f.d.clone(), t1 = V3(0, 1, 0).cross(up).normalize(), t2 = up.clone().cross(t1).normalize(); for (let i = 0; i < 7; i++) { const m = makeNPC(rr); lifeG.add(m); crowd.push({ m, up, t1, t2, a: i / 7 * 6.28, r: .15 + rr() * .03, sp: .25 + rr() * .2, ph: rr() * 6 }); } });
  // little ponds with floating lanterns in quiet corners
  const pondM = new THREE.MeshStandardMaterial({ color: style.ocean, roughness: .2, metalness: .1, emissive: style.ocean, emissiveIntensity: .25 }), rimM = stdMat('#b9a98a'); let np = 0;
  for (const d of treeDirs) { if (np >= 9) break; if (allSlots().some(s => s.d.angleTo(d) < .1) || FEST.some(f => f.d.angleTo(d) < .3) || landF(d) < .2) continue; if ((np * 7 + treeDirs.indexOf(d)) % 3) { continue; }
    const pg = new THREE.Group(); const rim = new THREE.Mesh(new THREE.CylinderGeometry(.62, .66, .1, 18), rimM); const w = new THREE.Mesh(new THREE.CylinderGeometry(.54, .54, .11, 18), pondM); w.position.y = .01; pg.add(rim, w);
    for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: new THREE.Color(0xffb070).multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(.22); s.position.set(Math.cos(k * 1.6) * .3, .1, Math.sin(k * 1.6) * .3); pg.add(s); const k0 = k; props.push(() => { s.position.x = Math.cos(k0 * 1.6 + S.t * .2) * .3; s.position.z = Math.sin(k0 * 1.6 + S.t * .2) * .3; }); }
    placeOnSphere(pg, d, surfR(d) + .02, 0); lifeG.add(pg); np++; }
  const _p = V3(), _h = V3();
  props.push(dt => {
    if (!lifeG.visible) return;
    const nOn = Math.ceil(walkers.length * PERF.walkerFrac);
    for (let wi = 0; wi < walkers.length; wi++) { const w = walkers[wi]; w.m.visible = wi < nOn; if (wi >= nOn) continue;
      if (w.pause > 0) { w.pause -= dt; animWalker(w.m, S.t + w.sp * 50, false); continue; }
      w.t += w.dir * w.sp * dt; if (w.t > 1 || w.t < 0) { w.dir *= -1; w.t = clamp(w.t, 0, 1); w.pause = 1 + Math.random() * 3; }
      const p = slerpDir(w.a, w.b, w.t), q = slerpDir(w.a, w.b, clamp(w.t + w.dir * .01, 0, 1)); _h.copy(q).sub(p); if (_h.lengthSq() < 1e-9) continue; _h.sub(p.clone().multiplyScalar(p.dot(_h))).normalize();
      const side = V3().crossVectors(p, _h).normalize(); _p.copy(p).addScaledVector(side, w.side / RAD).normalize(); orientOnSphere(w.m, _p, _h); animWalker(w.m, S.t * .8 + w.sp * 50, true);
    }
    const cOn = Math.ceil(crowd.length * Math.max(.6, PERF.walkerFrac));
    for (let ci = 0; ci < crowd.length; ci++) { const c = crowd[ci]; c.m.visible = ci < cOn; if (ci >= cOn) continue; c.a += c.sp * dt; const p = c.up.clone().addScaledVector(c.t1, Math.cos(c.a) * c.r).addScaledVector(c.t2, Math.sin(c.a) * c.r).normalize(); const h = c.t1.clone().multiplyScalar(-Math.sin(c.a)).addScaledVector(c.t2, Math.cos(c.a)); h.sub(p.clone().multiplyScalar(p.dot(h))).normalize(); orientOnSphere(c.m, p, h); c.m.position.addScaledVector(p, -.02 + Math.abs(Math.sin(S.t * 5 + c.ph)) * .08); animWalker(c.m, S.t + c.ph, true); }
  });
  // now and then someone says their motto out loud
  let bub = null, nextB = S.t + 3; const wp = V3(), cp = V3();
  props.push(() => {
    if (!lifeG.visible) { if (bub) { bub.removeFromParent(); bub = null; } return; }
    if (bub) { bub.userData.life -= 1 / 60; bub.material.opacity = clamp(bub.userData.life, 0, 1); if (bub.userData.life <= 0) { bub.removeFromParent(); bub = null; } return; }
    if (S.t < nextB) return; nextB = S.t + 4 + Math.random() * 3;
    const homes = S.homes.filter(h => h.human && h.q && h.q.length < 34); const pool = MOTTOS.concat(homes.map(h => h.q));
    const vis = walkers.concat(crowd).filter(w => { w.m.getWorldPosition(wp); cp.copy(camera.position); return wp.clone().normalize().dot(cp.clone().sub(wp).normalize()) > .45 && wp.distanceTo(cp) < 60; });
    if (!vis.length) return; const w = vis[(Math.random() * vis.length) | 0];
    bub = textSprite(pool[(Math.random() * pool.length) | 0], 2.6, '#1c2340', '700 54px "Nanum Pen Script", cursive', 'rgba(255,250,240,.92)'); bub.position.set(0, 1.05, 0); bub.material.depthTest = false; bub.renderOrder = 30; bub.userData.life = 4.5; w.m.add(bub);
  });
  return { walkers };
}
/* =========================== SKY: each world has its own constellations =========================== */
const CON_SHAPES = {
  lantern: { name: 'The Lantern', pts: [[0, 2.2], [-1, 1.4], [1, 1.4], [-1.3, 0], [1.3, 0], [-1, -1.4], [1, -1.4], [0, -2.2], [0, -3]], lines: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 7], [7, 8]] },
  orion: { name: 'Orion', pts: [[-1.6, 3.2], [1.9, 2.9], [-.55, .1], [0, 0], [.55, -.1], [-1.5, -3.1], [1.8, -3.3], [0, 4.2]], lines: [[7, 0], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  blossom: { name: 'The Blossom', pts: [[0, 0], ...[0, 1, 2, 3, 4].map(i => [Math.cos(i * 1.2566 + 1.57) * 2, Math.sin(i * 1.2566 + 1.57) * 2]), ...[0, 1, 2, 3, 4].map(i => [Math.cos(i * 1.2566 + 2.2) * 1.2, Math.sin(i * 1.2566 + 2.2) * 1.2])], lines: [[1, 6], [6, 2], [2, 7], [7, 3], [3, 8], [8, 4], [4, 9], [9, 5], [5, 10], [10, 1], [0, 1], [0, 3]] },
  dipper: { name: 'Big Dipper', pts: [[-3, .6], [-1.9, .9], [-.9, .6], [0, 0], [.2, -1.3], [1.7, -1.4], [1.9, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  crane: { name: 'The Paper Crane', pts: [[-3, .3], [-1.8, -.2], [0, 0], [1.6, -.4], [2.6, .9], [2.9, .7], [-.4, 2.4], [.8, 2.1], [0, -1.2]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [7, 2], [2, 8]] },
  cross: { name: 'Southern Cross', pts: [[0, 2], [0, -2], [-1.3, .3], [1.2, .6], [.6, -.9]], lines: [[0, 1], [2, 3]] },
  boat: { name: 'The Paper Boat', pts: [[-2.6, 0], [2.6, 0], [-1.6, -1.2], [1.6, -1.2], [0, 0], [0, 2.6], [1.4, .6]], lines: [[0, 1], [0, 2], [2, 3], [3, 1], [4, 5], [5, 6], [6, 4]] },
  heart: { name: 'The Heart', pts: [[0, -2.2], [-1.6, -.5], [-2.1, .9], [-1.2, 1.8], [0, 1], [1.2, 1.8], [2.1, .9], [1.6, -.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] },
  ring: { name: 'The Ringed World', pts: [[0, 0], [-.9, .9], [.9, .9], [-.9, -.9], [.9, -.9], [-2.8, .3], [-1.4, -.4], [1.4, .4], [2.8, -.3]], lines: [[1, 2], [2, 4], [4, 3], [3, 1], [5, 6], [6, 0], [0, 7], [7, 8]] },
  cat: { name: 'The Cat', pts: [[-1.2, 1.8], [-.7, 1.1], [.7, 1.1], [1.2, 1.8], [1.1, 0], [0, -.9], [-1.1, 0], [2.2, -1.6]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [4, 7]] }
};
const WORLD_CONS = { 'Lantern River': ['lantern', 'orion', 'dipper'], 'Sakura Dusk': ['blossom', 'dipper', 'orion'], 'Origami Moon': ['crane', 'cross', 'orion'], 'Pastel Paper': ['boat', 'orion', 'cross'], 'Cotton Candy': ['heart', 'dipper', 'cat'], 'Cosmic Clay': ['ring', 'cross', 'cat'] };
let SKYC = null;
function buildSkyCons() {
  if (SKYC) SKYC.g.removeFromParent(); if (!camera.parent) scene.add(camera);
  const g = new THREE.Group(), D = 600, hh = D * Math.tan(camera.fov * Math.PI / 360), hw = hh * camera.aspect; const items = [];
  const light = !!style.light, starCol = light ? new THREE.Color('#6a5a9a') : new THREE.Color(0xfff0c8).multiplyScalar(1.8), lineCol = light ? '#8a7ab8' : '#a9c4ff';
  const keys = WORLD_CONS[style.name] || ['orion', 'dipper', 'cross'];
  const spots = camera.aspect > 2.2 ? [[-.72, .5, .11], [.72, .48, .1], [-.36, .78, .07]] : [[-.62, .78, .09], [.6, .8, .075], [0, .9, .055]];
  keys.forEach((k, i) => {
    const c = CON_SHAPES[k], [sx, sy, ss] = spots[i]; const sc = hh * ss, cx = sx * hw, cy = sy * hh;
    const P = c.pts.map(([x, y]) => V3(cx + x * sc, cy + y * sc, -D));
    const pm = new THREE.PointsMaterial({ map: GLOW, color: starCol, size: sc * (light ? .9 : 1.5), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false });
    const pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(P), pm); g.add(pts);
    const seg = []; c.lines.forEach(([a, b]) => seg.push(P[a], P[b]));
    const lm = new THREE.LineBasicMaterial({ color: lineCol, transparent: true, opacity: 0, fog: false, toneMapped: false }); g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), lm));
    const dots = []; c.lines.forEach(([a, b]) => { for (let q = 1; q < 6; q++) dots.push(P[a].clone().lerp(P[b], q / 6)); });
    const dm = new THREE.PointsMaterial({ map: GLOW, color: new THREE.Color(lineCol), size: 0, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false }); void dm;
    const lab = textSprite(c.name, sc * 4.2, light ? '#5a4a8a' : '#e8e0ff', '700 56px "Atkinson Hyperlegible", sans-serif', 'rgba(0,0,0,0)'); lab.material.fog = false; lab.material.opacity = 0; lab.position.set(cx, Math.min(...P.map(v => v.y)) - sc * 1.1, -D); g.add(lab);
    items.push({ pm, lm, dm, lab, ph: i * 2.1 });
  });
  camera.add(g); SKYC = { g, items, boost: 0 };
}
window.__skyRebuild = () => { if (SKYC) buildSkyCons(); };
function updSkyCons(dt) {
  if (!SKYC) return; const b = SKYC.boost = Math.max(0, SKYC.boost - dt / 10), base = WK.on ? .5 : .75;
  for (const it of SKYC.items) { const tw = .85 + .15 * Math.sin(S.t * 1.3 + it.ph); it.pm.opacity = Math.min(1, (base + b) * tw); it.lm.opacity = Math.min(.9, .35 + b * .6); it.dm.opacity = Math.min(1, .55 + b * .5); it.lab.material.opacity = Math.min(.9, .3 + b * .7); }
}
/* =========================== DROP-IN: a light shoots down, then your home lands =========================== */
function dropIn(h) { if (!h || !h.slot) return; h.dropT = Infinity; setTimeout(() => { if (S.you === h) dropIn2(h); else delete h.dropT; }, 1300); }
function dropIn2(h) {
  h.dropT = S.t + 1.1;
  const d = h.slot.d, r = surfR(d);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .55, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(hsl(h.hue, .9, .75)).multiplyScalar(2), transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .06, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0c0).multiplyScalar(2.4), transparent: true, opacity: 0, toneMapped: false }));
  const g = new THREE.Group(); g.add(beam, ring); ring.rotation.x = Math.PI / 2; placeOnSphere(g, d, r, 0); planetG.add(g); const t0 = S.t; let landed = false;
  props.push(dt => {
    if (!g.parent) return; const a = S.t - t0;
    beam.scale.y = clamp(a / .6, .02, 1); beam.position.y = 7 * beam.scale.y + (1 - beam.scale.y) * 14; beam.material.opacity = a < .6 ? a / .6 * .55 : Math.max(0, .55 - (a - 1.2) * .3);
    ring.material.opacity = a > .8 ? Math.max(0, 1 - (a - .8) / 1.6) : 0; ring.scale.setScalar(1 + Math.max(0, a - .8) * 1.8);
    if (!landed && a > 1.1) { landed = true; burst(heroWorld(h), h.hue, 120, 3); chime(h.hue); }
    if (a > 3.2) g.removeFromParent();
  });
}
// when every spot is taken, a visitor's home replaces one of the houses the world started with (never another visitor's)
function recycleSlot(cont) {
  const linked = new Set(); S.links.forEach(L => { linked.add(L.a); linked.add(L.b); });
  const ok = h => h.slot && h.slot.used === h && (!h.gid || String(h.gid).startsWith("demo")) && !h.isYou && h !== S.you && !linked.has(h) && h !== S.focus;
  const pool = S.homes.filter(ok); if (!pool.length) return null;
  const score = h => (h.human ? 2 : 0) + (h.cont === cont || contOf(h.slot.d)[0] === cont ? 0 : 1);
  pool.sort((a, b) => score(a) - score(b)); const h = pool[0], sl = h.slot;
  if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh); S.homes = S.homes.filter(x => x !== h); sl.used = null; return sl;
}
function emptiestSlot(cont) {
  if (!allSlots().some(s => !s.used)) { const r = recycleSlot(cont); if (r) return r; }
  const free = slots[cont].filter(s => !s.used); if (!free.length) return allSlots().find(s => !s.used);
  const used = allSlots().filter(s => s.used && s.used !== 'plaza').map(s => s.d).concat(FEST.map(f => f.d));
  let best = free[0], bs = -1; for (const s of free) { let m = 9; for (const u of used) m = Math.min(m, s.d.angleTo(u)); const sc = m - s.ang * .08; if (sc > bs) { bs = sc; best = s; } }
  return best;
}
/* =========================== LOOK AROUND: camera views like a map table =========================== */
const VW = { tilt: 45, dist: 26, turn: 0 };
const VIEW_PRESET = { angled: { tilt: 38, dist: 22 }, top: { tilt: 88, dist: 30 }, side: { tilt: 8, dist: 14 } };
function viewCamera(dt) {
  if (VW.tiltV) VW.tilt = clamp(VW.tilt + VW.tiltV * dt * 30, 5, 89); if (VW.zoomV) VW.dist = clamp(VW.dist * (1 + VW.zoomV * dt * .8), 7, 45);
  const t = VW.tilt * Math.PI / 180, F = V3(0, 0, RAD + .6), n = V3(0, 0, 1), u = V3(0, -1, 0);
  const off = n.clone().multiplyScalar(Math.sin(t)).add(u.clone().multiplyScalar(Math.cos(t))).multiplyScalar(VW.dist);
  tPos.copy(F).add(off); tLook.copy(F).add(V3(0, 0, 0)); if (VW.tilt < 20) tLook.add(V3(0, 2.5, 0));
  const f = 1 - Math.exp(-dt * 3); camera.position.lerp(tPos, f); look.lerp(tLook, f);
  camera.up.lerp(n.clone().multiplyScalar(Math.cos(t)).add(V3(0, 1, 0).multiplyScalar(Math.sin(t))).normalize(), f).normalize(); camera.lookAt(look);
  if (VW.turn) { _wq.setFromAxisAngle(V3(0, 0, 1), VW.turn * dt * .8); planetG.quaternion.premultiply(_wq); }
  if (VW.mx || VW.my) { if (VW.mx) { _wq.setFromAxisAngle(V3(0, 1, 0), -VW.mx * dt * .5); planetG.quaternion.premultiply(_wq); } if (VW.my) { _wq.setFromAxisAngle(V3(1, 0, 0), VW.my * dt * .5); planetG.quaternion.premultiply(_wq); } }
}

/* =========================== HOUSE PREVIEW (controller + wall) =========================== */
function makePreview(canvas, panel) {
  const pr = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); pr.setPixelRatio(Math.min(devicePixelRatio, 2)); pr.toneMapping = THREE.ACESFilmicToneMapping;
  const ps = new THREE.Scene(), pc = new THREE.PerspectiveCamera(30, 1, .1, 100), G = new THREE.Group(); ps.add(G);
  let hemi2 = null, sun2 = null, ground = null, house = null, pop = 1, last = performance.now(), st2 = null, params = null;
  function world() {
    if (hemi2) ps.remove(hemi2, sun2); if (ground) G.remove(ground);
    hemi2 = new THREE.HemisphereLight(style.hemi[0], style.hemi[1], style.hemi[2] * 1.4); sun2 = new THREE.DirectionalLight(style.sun[0], style.sun[1] * 1.3); sun2.position.set(3, 6, 4); ps.add(hemi2, sun2);
    ground = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, .3, 9), stdMat(style.landHi)); disc.position.y = -.15; ground.add(disc);
    const leaf = stdMat((style.leaf || [style.tree])[0]); [[-1.05, .5], [1.0, -.55], [-.8, -.9]].forEach(([x, z], i) => { const t = new THREE.Mesh(i === 1 ? new THREE.IcosahedronGeometry(.28, 0) : new THREE.ConeGeometry(.22, .7, 6), leaf); t.position.set(x, i === 1 ? .28 : .35, z); ground.add(t); });
    G.add(ground); panel.style.background = `linear-gradient(180deg,${style.sky[1]},${style.sky[2]})`; st2 = curStyle;
  }
  function set(p) {
    params = p; if (house && house.mesh) G.remove(house.mesh); house = null; if (!p) return;
    const prevG = previewG; previewG = G;
    house = makeHome({ q: 'x', from: '', mood: 'joy', floors: 1, roof: 0, extra: { build: 1, roofP: 1, lit: 1, litTarget: 1, w: .95 } }, 'preview', {});
    Object.assign(house, { hue: p.hue, style: p.style, light: p.light, dish: p.dish, pet: p.pet, human: true }); buildHouse(house); previewG = prevG;
    for (let i = pickables.length - 1; i >= 0; i--) if (pickables[i].userData.h === house) pickables.splice(i, 1);
    pop = 0; const bb = new THREE.Box3().setFromObject(house.mesh), hgt = 1.9; pc.position.set(0, 2.3, 5.8); pc.lookAt(0, .8, 0);
  }
  function loop(now = performance.now()) {
    const dt = Math.min(.5, (now - last) / 1000); last = now;
    const r = panel.getBoundingClientRect(); const w = Math.max(2, r.width | 0), hh = Math.max(2, r.height | 0);
    if (pr.domElement.width !== Math.round(w * pr.getPixelRatio())) { pr.setSize(w, hh, false); pc.aspect = w / hh; pc.updateProjectionMatrix(); }
    if (st2 !== curStyle) { world(); set(params); }
    G.rotation.y += dt * .45;
    if (house && house.mesh) { pop = Math.min(1, pop + dt * 2.2); house.mesh.scale.setScalar(.2 + .8 * easeOutBack(pop)); updateHouse(house, dt); if (house.decor) decorTick(house, now / 1000); }
    if (r.width > 4) pr.render(ps, pc); requestAnimationFrame(loop);
  }
  function snap(size = 1100) { const ow = pr.domElement.clientWidth, oh = pr.domElement.clientHeight; pr.setSize(size, size, false); pc.aspect = 1; pc.updateProjectionMatrix(); pr.render(ps, pc); const u = pr.domElement.toDataURL('image/png'); pr.setSize(ow, oh, false); pc.aspect = ow / oh; pc.updateProjectionMatrix(); return u; }
  world(); requestAnimationFrame(loop);
  return { set, snap, get house() { return house; } };
}

/* =========================== WALL: someone is building =========================== */
function startWallBuild() {
  document.body.insertAdjacentHTML('beforeend', `<div id="wbuild"><div class="wbk">✦ A new home is being built</div><div id="wbpv"><canvas id="wbc"></canvas></div><div class="wbw" id="wbw"></div><div class="wbs" id="wbs"></div></div>`);
  const PV = makePreview($('#wbc'), $('#wbpv')); let hideT = 0, lastCont = null;
  bus.on(m => {
    if (m.type === 'draft') {
      clearTimeout(hideT);
      if (!m.d) { hideT = setTimeout(() => { $('#wbuild').classList.remove('on'); if (WALLGHOST) { dropGhost(); idle(); } }, 1500); return; }
      const d = m.d; $('#wbuild').classList.add('on'); PV.set(d);
      $('#wbs').textContent = `${sName(d.style)} · ${lName(d.light)} · ${contName(d.cont)}`; $('#wbw').textContent = d.text ? `“${d.text}”` : '';
      lastCont = d.cont; wallGhost(d);
      hideT = setTimeout(() => { $('#wbuild').classList.remove('on'); dropGhost(); idle(); }, 120000);
    }
    if (m.type === 'add') { $('#wbuild .wbk').textContent = '✦ Lit by hand'; clearTimeout(hideT); hideT = setTimeout(() => { $('#wbuild').classList.remove('on'); $('#wbuild .wbk').textContent = '✦ A new home is being built'; lastCont = null; }, 12000); }
  });
}

/* =========================== STATION =========================== */
const HUES = [[20, '#f0a070'], [44, '#f2c45a'], [168, '#7fd0b8'], [214, '#8fb4ec'], [276, '#c4a0ec'], [338, '#f29ab4']];
function startStation() {
  document.body.classList.add('station');
  document.body.insertAdjacentHTML('beforeend', `
  <div id="worldbar">${Object.entries(STYLES).map(([k, v]) => `<button data-w="${k}" title="${v.desc}"><span>${doodle('w_' + k, 30)}</span>${v.name}</button>`).join('')}</div>
  <aside id="st">
    <div id="sthead"><b>Same Sky</b><span>kind words, lit by hand</span><div class="sp"></div>
    </div>
    <div id="pv"><canvas id="pvc"></canvas><div id="pvlab">Same Sky</div><div id="pvhero"></div></div>
    <div id="stbody"></div><div id="stfoot"></div>
  </aside>
  <div id="explore"><button id="exclose">✕</button><div id="exin"></div></div>`);
  const markWorld = () => $$('#worldbar button').forEach(b => b.classList.toggle('on', b.dataset.w === curStyle));
  $$('#worldbar button').forEach(b => b.onclick = () => { switchWorld(b.dataset.w, 'manual'); setTimeout(markWorld, 300); }); markWorld(); setInterval(markWorld, 1000);
  $('#exclose').onclick = closeExplore; setTimeout(resize, 50);

  /* preview: your house alone, big and turning */
  const PV = makePreview($('#pvc'), $('#pv'));
  const pr = { domElement: $('#pvc') };
  function previewHouse() {
    if (!F4.cont) { sampleHouse(); return; }
    $('#pvhero').style.display = 'none'; PV.set({ hue: F4.hue, style: F4.style, light: F4.light, dish: F4.dish, pet: F4.pet }); window.__pvH = null;
  }
  let sampleI = 0, sampleT = 0;
  function sampleHouse() {
    clearTimeout(sampleT); if (F4.cont) return;
    const st = HSTY[sampleI % HSTY.length].k, li = LIGHTS4[(sampleI * 3) % LIGHTS4.length].k, pe = PETS[sampleI % PETS.length][0], di = DISHES[(sampleI * 2) % DISHES.length][0], hu = HUES[sampleI % HUES.length][0];
    PV.set({ hue: hu, style: st, light: li, pet: pe, dish: di }); $('#pvlab').textContent = sName(st); sampleI++;
    sampleT = setTimeout(sampleHouse, 3200);
  }
  const sendDraft = () => bus.send({ type: 'draft', d: F4.cont ? { cont: F4.cont, style: F4.style, hue: F4.hue, light: F4.light, pet: F4.pet, dish: F4.dish, text: F4.text, at: S.you && S.you.slot ? S.you.slot.d.toArray() : null } : null });
  // a refreshed or closed controller never leaves a half-built house showing on the wall
  addEventListener('pagehide', () => { if (!S.you || !S.you.placed) bus.send({ type: 'draft', d: null }); });
  setTimeout(() => bus.send({ type: 'draft', d: null }), 1500);
  /* the flow: 4 quick taps */
  const blank = () => ({ step: 0, cont: null, style: 'cottage', hue: 338, light: 'lantern', dish: 'noodles', pet: 'cat', text: '', id: null });
  let F4 = blank(), idleT = 0, demoRun = 0, tour = [], ti = 0;
  const body = $('#stbody'), foot = $('#stfoot');
  const dots = n => `<div class="dots">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
  function go4(n) { F4.step = n; render(); clearTimeout(idleT); idleT = setTimeout(() => { if (F4.step > 0) reset4(); }, n >= 5 ? 90000 : 150000); }
  function reset4() { if (S.mode === 'view' || S.mode === 'inside') exitLook(); if (WK.on) { walkStop(); document.body.classList.remove('walking'); } demoRun++; closeExplore(); bus.send({ type: 'draft', d: null }); if (S.you && !S.you.placed) removeYou(); S.you = null; F4 = blank(); previewHouse(); idle(); render(); }
  function updateYou() { const h = S.you; if (!h) return; Object.assign(h, { style: F4.style, light: F4.light, dish: F4.dish, pet: F4.pet, hue: F4.hue, human: true, lit: .6, litTarget: .6 }); const first = !h._built; buildHouse(h); h.build = first ? 0 : h.floors; h.roofP = 1; h.finalizing = first; h._built = true; if (!first && h.mesh) { h.mesh.scale.multiplyScalar(.9); h._pop = S.t; } focusOn(h); previewHouse(); sendDraft(); }
  const tiles = (id, list, sel, cls) => `<div class="${cls}" id="${id}">${list.map(it => `<button class="opt ${sel === it.k ? 'on' : ''}" data-v="${it.k}">${it.svg || doodle(it.k, 40)}<span>${esc(it.n)}</span></button>`).join('')}</div>`;
  const wire = (id, key) => $$(`#${id} .opt`).forEach(b => b.onclick = () => { F4[key] = b.dataset.v; $$(`#${id} .opt`).forEach(x => x.classList.toggle('on', x === b)); updateYou(); });
  function render() {
    if (F4.cont) $('#pvlab').textContent = F4.step >= 5 ? 'Your home ✦' : 'Your home';
    if (F4.step === 0) {
      setTimeout(sampleHouse, 50);
      body.innerHTML = `<h1>A little world,<br>lit by kind words.</h1><p>Look around first — peek into other people’s homes, walk to the festivals. Whenever you’re ready, add yours.</p>
      <div class="lab">Explore first</div><button class="walkbig" id="walk0">${doodle('explore', 54)}<span><b>Walk the roads</b><em>Stroll to every festival and home</em></span></button><div class="line">
        <button class="ex" data-x="tour">${doodle('explore', 46)}<b>Visit homes</b><span>read their kind words</span></button>
        <button class="ex" data-x="fest">${doodle('fireworks', 46)}<b>Festival tour</b><span>visit each festival</span></button>
        <button class="ex" data-x="look">${doodle('stars', 46)}<b>Look around</b><span>top, side, street view</span></button>
        <button class="ex" data-x="sky">${doodle('sky2', 46)}<b>Same sky</b><span>look up together</span></button>
        <button class="ex" data-x="river">${doodle('lantern', 46)}<b>Lantern River</b><span>everyone’s words</span></button></div>`;
      foot.innerHTML = `<button class="b red" id="go">Make your home ✦</button><button class="b ghost" id="demo">▶︎ Watch a demo</button>`;
      $('#go').onclick = () => go4(1); $('#demo').onclick = runDemo; $('#walk0').onclick = () => openWalk();
      $$('.ex').forEach(b => b.onclick = () => ({ tour: () => openTour(null), fest: openFest, river: openRiver, sky: sameSky, look: openLook })[b.dataset.x]()); return;
    }
    if (F4.step === 1) {
      body.innerHTML = dots(1) + `<h2>Where are you from?</h2><div class="cgrid">${CONT_KEYS.map(k => `<button class="ct ${F4.cont === k ? 'on' : ''}" data-k="${k}">${CONT[k].name}</button>`).join('')}</div><p class="small">Watch the world turn to your corner of it.</p>`;
      $$('.ct').forEach(b => b.onclick = () => { F4.cont = b.dataset.k; $$('.ct').forEach(x => x.classList.toggle('on', x === b)); placeYou(F4.cont); updateYou(); dropIn(S.you); $('#nx').disabled = false; });
      foot.innerHTML = `<button class="b ghost sm" id="bk">←</button><button class="b" id="nx" ${F4.cont ? '' : 'disabled'}>Next →</button>`; $('#bk').onclick = () => go4(0); $('#nx').onclick = () => go4(2); return;
    }
    if (F4.step === 2) {
      body.innerHTML = dots(2) + `<h2>Pick your house</h2>${tiles('hs', HSTY.map(s => ({ ...s, svg: `<svg viewBox="0 0 54 44" width="54" height="44">${HICON[s.k]}</svg>` })), F4.style, 'g3')}
      <div class="lab">Colour</div><div class="sw">${HUES.map(([h, c]) => `<button class="${F4.hue === h ? 'on' : ''}" data-h="${h}" style="background:${c}"></button>`).join('')}</div>`;
      wire('hs', 'style'); $$('.sw button').forEach(b => b.onclick = () => { F4.hue = +b.dataset.h; $$('.sw button').forEach(x => x.classList.toggle('on', x === b)); updateYou(); });
      foot.innerHTML = `<button class="b ghost sm" id="bk">←</button><button class="b" id="nx">Next →</button>`; $('#bk').onclick = () => go4(1); $('#nx').onclick = () => go4(3); return;
    }
    if (F4.step === 3) {
      body.innerHTML = dots(3) + `<h2>Light it up</h2><div class="lab">Festival lights</div>${tiles('lt', LIGHTS4, F4.light, 'g5')}<div class="lab">A pet at the door</div>${tiles('pt', PETS.map(([k, n]) => ({ k, n })), F4.pet, 'g4')}<div class="lab">Food you’d share</div>${tiles('ds', DISHES.map(([k, n]) => ({ k, n })), F4.dish, 'g6')}`;
      wire('lt', 'light'); wire('pt', 'pet'); wire('ds', 'dish');
      foot.innerHTML = `<button class="b ghost sm" id="bk">←</button><button class="b" id="nx">Next →</button>`; $('#bk').onclick = () => go4(2); $('#nx').onclick = () => go4(4); return;
    }
    if (F4.step === 4) {
      body.innerHTML = dots(4) + `<h2>Leave a kind word for the world</h2><p class="small" style="margin:-4px 0 10px">Whoever visits your home will read it.</p>
      <div class="said"><textarea id="tx" maxlength="90" placeholder="Type it, or hold the mic and say it">${esc(F4.text)}</textarea><button id="mic4" title="Hold to speak"><svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4.5c-2.6 0-4.3 1.9-4.3 4.4v6.4c0 2.6 1.8 4.4 4.3 4.4s4.3-1.8 4.3-4.4V8.9c0-2.5-1.7-4.4-4.3-4.4z"/><path d="M8.6 14.6c.2 4.4 3.2 7.6 7.4 7.6s7.3-3.2 7.5-7.7"/><path d="M16 22.4v4.6M11.8 27.3h8.5"/></svg></button></div>
      <div class="chips">${KIND.map(s => `<button class="chip">${s}</button>`).join('')}</div><div id="aiw"></div>`;
      const tx = $('#tx'), chk = () => { F4.text = tx.value; clearTimeout(chk._t); chk._t = setTimeout(sendDraft, 250); $('#nx').disabled = F4.text.trim().length < 2; $('#aiw').innerHTML = looksAI(F4.text) ? '<div class="warn">That sounds machine-written. Say it in your own words.</div>' : ''; };
      tx.oninput = chk; $$('#stbody .chips .chip').forEach(b => b.onclick = () => { tx.value = b.textContent; chk(); });
      const mb = $('#mic4'); let rec = null;
      mb.onpointerdown = e => { e.preventDefault(); const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { toast('Speech isn’t available in this browser. Type it instead.'); return; } mb.classList.add('rec'); try { rec = new SR(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = true; rec.onresult = ev => { let t = ''; for (const x of ev.results) t += x[0].transcript; tx.value = t; chk(); }; rec.start(); } catch (_) {} };
      mb.onpointerup = mb.onpointerleave = () => { if (!mb.classList.contains('rec')) return; mb.classList.remove('rec'); try { rec && rec.stop(); } catch (_) {} };
      foot.innerHTML = `<button class="b ghost sm" id="bk">←</button><button class="b red" id="nx" ${F4.text.trim().length > 1 ? '' : 'disabled'}>Send it to the world ✦</button>`; $('#bk').onclick = () => go4(3); $('#nx').onclick = send4; return;
    }
    if (F4.step === 5) {
      body.innerHTML = `<div class="lit"><i style="--wc:hsl(${F4.hue},95%,62%)"></i><h2>${S.you && S.you.lit > .3 ? 'Your home is lit ✦' : 'Look at the world…'}</h2></div><div id="match4"></div>
      <div class="lab">Now explore everyone’s world</div><button class="walkbig" id="walkgo">${doodle('explore', 54)}<span><b>Walk the roads</b><em>Stroll from your door to every festival and home</em></span></button><button class="walkbig alt" id="lookgo">${doodle('stars', 54)}<span><b>Look around</b><em>Top, side, street view, ride along with someone</em></span></button><div class="line">
        <button class="ex" data-x="tour">${doodle('explore', 46)}<b>Visit homes</b><span>read their kind words</span></button>
        <button class="ex" data-x="fest">${doodle('fireworks', 46)}<b>Festival tour</b><span>visit each festival</span></button>
        <button class="ex" data-x="river">${doodle('lantern', 46)}<b>Lantern River</b><span>float your words</span></button>
        <button class="ex" data-x="sky">${doodle('sky2', 46)}<b>Same sky</b><span>look up together</span></button>
        <button class="ex" data-x="card">${doodle('postcard', 46)}<b>Postcard</b><span>take it home</span></button></div>`;
      $('#walkgo').onclick = () => openWalk(); $('#lookgo').onclick = () => openLook();
      $$('.ex').forEach(b => b.onclick = () => ({ tour: () => openTour(null), fest: openFest, river: openRiver, sky: sameSky, card: openCard })[b.dataset.x]());
      foot.innerHTML = `<button class="b ghost" id="tk4">Postcard to take home</button><button class="b red" id="nx">Next person →</button>`; $('#nx').onclick = reset4; $('#tk4').onclick = openCard; if (F4.match) showMatch(); return;
    }
  }
  function showMatch() { const m = F4.match; if (!m || !$('#match4')) return; $('#match4').innerHTML = `<div class="match"><small>A string of lights found a kindred home</small><q>${esc(m.q)}</q><em>— ${esc(m.from || contName(m.d))}</em></div>`; }
  function send4() {
    const h = S.you; if (!h) return; const text = $('#tx').value.trim(); F4.text = text;
    Object.assign(h, { q: text, from: homeIn(F4.cont), words: wordsOf(text).length, topics: topicsOf(text), mood: guessMood(text), human: !looksAI(text), placed: true }); focusOn(h); whoosh();
    setTimeout(() => { S.plane = { h, t0: S.t, dur: 2.4, start: camera.position.clone().add(V3(4, -3, -3)) }; planeMesh.visible = true; }, 250);
    F4.id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); h.gid = F4.id;
    sfx('sent'); if (h.human) bus.send({ type: 'add', o: { id: F4.id, at: h.slot ? h.slot.d.toArray() : null, cont: F4.cont, style: F4.style, light: F4.light, dish: F4.dish, pet: F4.pet, hue: F4.hue, q: text, t: Date.now() } });
    F4.prevLink = F.link; F4.match = null; go4(5);
    const lp = setInterval(() => { if (F4.step !== 5) return clearInterval(lp); const h2 = $('.lit h2'); if (h2 && S.you && S.you.lit > .3) { h2.textContent = 'Your home is lit ✦'; clearInterval(lp); } }, 500);
    const mp = setInterval(() => { if (F4.step !== 5) return clearInterval(mp); if (F.link && F.link !== F4.prevLink) { F4.match = F.link; showMatch(); clearInterval(mp); } }, 600);
  }

  /* explore: fly from home to home */
  function homeCard(h) { return `<div class="visit"><div class="vtop">${doodle(h.light || 'string', 44)}${h.pet ? doodle(h.pet, 44) : ''}${h.dish ? doodle(h.dish, 44) : ''}<div><b>${esc(sName(h.style))}</b><span>${esc(contName(h.d))}</span></div></div><q>${esc(h.q)}</q><p>${esc(lName(h.light))}${h.pet ? ` · a ${esc(PET_N[h.pet] || h.pet)} at the door` : ''}${h.dish ? ` · ${esc(DISH_N[h.dish] || h.dish)} to share` : ''}</p></div>`; }
  function openTour(filter) {
    tour = S.homes.filter(h => h.human && h.lit > .5 && h.q && (!filter || h.light === filter)).sort(() => Math.random() - .5); ti = 0;
    if (!tour.length) { toast('No homes with those lights yet. Be the first!'); return; }
    const show = () => { const h = tour[ti]; focusOn(h); showTag(h, 9000); burst(heroWorld(h), h.hue, 60, 2.5); chime(h.hue);
      body.innerHTML = `<div class="kick4">${filter ? lName(filter) + ' · ' : ''}Home ${ti + 1} of ${tour.length}</div>${homeCard(h)}`;
      foot.innerHTML = `<button class="b ghost sm" id="pv4">◀︎</button><button class="b" id="nx4">Next home ▶︎</button><button class="b ghost sm" id="bk4">✕</button>`;
      $('#pv4').onclick = () => { ti = (ti - 1 + tour.length) % tour.length; show(); }; $('#nx4').onclick = () => { ti = (ti + 1) % tour.length; show(); }; $('#bk4').onclick = () => { idle(); hideTag(); render(); }; };
    show();
  }
  /* walk: roads to every festival and home, arrow keys or the pad, three speeds */
  document.body.insertAdjacentHTML('beforeend', `<div id="wpad"><div class="pad"><button data-k="up" class="u">▲︎</button><button data-k="left" class="l">◀︎</button><button data-k="down" class="d">▼︎</button><button data-k="right" class="r">▶︎</button></div><div class="spd"><span>Speed</span><button data-s="0">Stroll</button><button data-s="1" class="on">Walk</button><button data-s="2">Run</button></div></div>`);
  $$('#wpad .pad button').forEach(b => { const k = b.dataset.k; const on = e => { e.preventDefault(); WK.keys[k] = true; b.classList.add('on'); }, off = () => { WK.keys[k] = false; b.classList.remove('on'); }; b.onpointerdown = on; b.onpointerup = b.onpointerleave = b.onpointercancel = off; });
  const setSpd = i => { WK.spd = i; $$('#wpad .spd button').forEach(x => x.classList.toggle('on', +x.dataset.s === i)); };
  $$('#wpad .spd button').forEach(b => b.onclick = () => setSpd(+b.dataset.s));
  const KM = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  addEventListener('keydown', e => { if (!WK.on || e.target.tagName === 'TEXTAREA') return; if (KM[e.code]) { WK.keys[KM[e.code]] = true; e.preventDefault(); } if (e.code === 'ShiftLeft') setSpd(2); });
  addEventListener('keyup', e => { if (KM[e.code]) WK.keys[KM[e.code]] = false; if (e.code === 'ShiftLeft') setSpd(1); });
  function openWalk() {
    closeExplore(); hideTag();
    const from = S.you && S.you.slot && S.you.placed ? S.you.slot.d : FEST[0].d;
    if (S.you && S.you.placed) youSpur();
    walkStart(from, F4.hue, S.you && S.you.placed ? F4.pet : 'cat'); document.body.classList.add('walking'); clearTimeout(idleT); idleT = setTimeout(() => { if (WK.on) { walkStop(); document.body.classList.remove('walking'); } reset4(); }, 240000);
    const dest = FEST.map((f, i) => `<button class="opt" data-n="${i}">${doodle(f.k, 34)}<span><b>${f.name}</b></span></button>`).join('');
    body.innerHTML = `<h2>Walk the roads</h2><p class="small" style="margin:-2px 0 10px">Use the arrows (or the keyboard) to walk. Or tap a place and you’ll follow the road there.</p><div id="wnear" class="visit" style="display:none"></div><div class="lab">Take me to…</div>${S.you && S.you.placed ? `<button class="b ghost" id="whome" style="margin-bottom:8px">My home</button>` : ''}<div class="g2f" id="wdest">${dest}</div>`;
    foot.innerHTML = `<button class="b" id="wexit">Done walking</button>`;
    $('#wexit').onclick = () => { walkStop(); document.body.classList.remove('walking'); render(); };
    $$('#wdest .opt').forEach(b => b.onclick = () => { walkTo(+b.dataset.n); $$('#wdest .opt').forEach(x => x.classList.toggle('on', x === b)); });
    if ($('#whome')) $('#whome').onclick = () => { WK.path = edgeDirs(WK.p, S.you.slot.d, .03); WK.pi = 1; };
    WK.onNear = (f, h) => { const box = $('#wnear'); if (!box) return; if (f) { box.style.display = ''; box.innerHTML = `<div class="vtop">${doodle(f.k, 46)}<div><b>${esc(f.name)}</b><span>${esc(contName(contOf(f.d)[0]))}</span></div></div><p style="font-size:15px;margin-top:8px">${esc(f.sub)}</p>`; } else if (h) { box.style.display = ''; box.innerHTML = homeCard(h); } };
  }
  document.body.insertAdjacentHTML('beforeend', `<button id="mkhome">Make your home ✦</button>`);
  $('#mkhome').onclick = () => { if (S.mode === 'view' || S.mode === 'inside') exitLook(); if (WK.on) { walkStop(); document.body.classList.remove('walking'); } closeExplore(); hideTag(); idle(); go4(1); };
  setInterval(() => { $('#mkhome').classList.toggle('on', F4.step === 0 && !$('#go') && !S.auto); }, 300);
  function openLook() {
    closeExplore(); hideTag(); idle(); S.mode = 'view'; Object.assign(VW, VIEW_PRESET.angled, { turn: 0, mx: 0, my: 0 }); closeLook(true);
    clearTimeout(idleT); idleT = setTimeout(() => { exitLook(); reset4(); }, 240000);
    const B = (id, ic, t, cls = '') => `<button class="vb ${cls}" data-a="${id}"><i>${ic}</i><span>${t}</span></button>`;
    body.innerHTML = `<h2>Look around</h2><p class="small" style="margin:-2px 0 10px">Hold a button to move. Everyone’s homes, the roads, the festivals.</p>
      <div class="vgrid">${B('angled', '◇', 'Angled', 'on mode')}${B('top', '▦', 'Top', 'mode')}${B('side', '▁▃', 'Side', 'mode')}${B('street', '⌂︎', 'Street view', 'mode')}
      ${B('tl', '↺', 'Turn left')}${B('tr', '↻', 'Turn right')}${B('tu', '︿', 'Tilt up')}${B('td', '﹀', 'Tilt down')}
      ${B('zo', '−', 'Zoom out')}${B('zi', '+', 'Zoom in')}${B('mu', '↑', 'Move up')}${B('md', '↓', 'Move down')}
      ${B('ml', '←', 'Move left')}${B('mr', '→', 'Move right')}${B('ride', '◎', 'Ride along', 'tog')}${B('ppl', '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="10" r="3.6"/><circle cx="22" cy="11.5" r="3"/><path d="M4.8 26c.6-4.8 3-7.4 6.2-7.4s5.6 2.6 6.2 7.4M17.6 25.6c.5-3.9 2.2-6 4.6-6s4.2 2.1 4.7 6"/></svg>', 'People: on', 'tog on')}</div>`;
    foot.innerHTML = `<button class="b" id="lexit">Done looking</button>`;
    $('#lexit').onclick = () => { exitLook(); render(); };
    const hold = { tl: () => VW.turn = 1, tr: () => VW.turn = -1, mu: () => VW.my = 1, md: () => VW.my = -1, ml: () => VW.mx = -1, mr: () => VW.mx = 1, tu: () => VW.tiltV = 1, td: () => VW.tiltV = -1, zo: () => VW.zoomV = 1, zi: () => VW.zoomV = -1 };
    const stop = () => { VW.turn = 0; VW.mx = 0; VW.my = 0; VW.tiltV = 0; VW.zoomV = 0; };
    const setMode = m => { if (WK.on) { walkStop(); closeLook(true); } $$('.vb.mode').forEach(x => x.classList.toggle('on', x.dataset.a === m)); $$('.vb[data-a=ride]').forEach(x => x.classList.remove('on'));
      if (m === 'street') { camera.up.set(0, 1, 0); S.mode = 'inside'; camera.fov = 68; camera.updateProjectionMatrix(); const t = V3(0, 0, 1).applyQuaternion(planetG.quaternion.clone().invert()); let best = FEST[0], bw = 9; for (const f of FEST) { const w = f.d.angleTo(t); if (w < bw) { bw = w; best = f; } } S.insideD = best.d.clone(); S.insideYaw = 0; hideTag(); }
      else { if (S.mode === 'inside') { camera.fov = 32; camera.updateProjectionMatrix(); } S.mode = 'view'; Object.assign(VW, VIEW_PRESET[m]); } };
    $$('.vb').forEach(b => { const a = b.dataset.a;
      if (hold[a]) { b.onpointerdown = e => { e.preventDefault(); if (S.mode !== 'view') setMode('angled'); hold[a](); b.classList.add('on'); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { stop(); b.classList.remove('on'); }; }
      else if (a === 'ride') b.onclick = () => { const ws = LIFE && LIFE.walkers; if (!ws || !PEOPLE_ON) return; if (S.mode === 'inside') { camera.fov = 32; camera.updateProjectionMatrix(); } const wp = V3(); const vis = ws.filter(w => { w.m.getWorldPosition(wp); return wp.z > 3; }); const w = (vis.length ? vis : ws)[(Math.random() * (vis.length || ws.length)) | 0];
        WK.on = true; WK.ride = w; S.mode = 'walk'; WK.mesh = null; WK.path = null; closeLook(true); $$('.vb.mode').forEach(x => x.classList.remove('on')); b.classList.add('on'); caption(`<small>Riding along</small><q style="quotes:none">with someone out for an evening walk</q>`, 4000); };
      else if (a === 'ppl') b.onclick = () => { PEOPLE_ON = !PEOPLE_ON; if (lifeG) lifeG.visible = PEOPLE_ON; b.classList.toggle('on', PEOPLE_ON); b.querySelector('span').textContent = 'People: ' + (PEOPLE_ON ? 'on' : 'off'); };
      else b.onclick = () => setMode(a); });
  }
  function exitLook() { S.insideD = null; if (WK.on) walkStop(); if (S.mode === 'inside') { camera.fov = 32; camera.updateProjectionMatrix(); } VW.turn = VW.mx = VW.my = VW.tiltV = VW.zoomV = 0; S.mode = 'planet'; closeLook(false); camera.up.set(0, 1, 0); }
  function openFest() {
    body.innerHTML = `<h2>Festival tour</h2><p class="small" style="margin-bottom:10px">Every festival has its own place on the world. Pick one and the world turns to show it.</p><div class="g2f" id="fl">${FEST.map((f, i) => `<button class="opt" data-i="${i}">${doodle(f.k, 40)}<span><b>${f.name}</b></span></button>`).join('')}</div>`;
    foot.innerHTML = `<button class="b ghost" id="bk4">← Back</button>`; $('#bk4').onclick = () => { idle(); render(); };
    $$('#fl .opt').forEach(b => b.onclick = () => festAt(+b.dataset.i));
  }
  function festAt(i) {
    const f = FEST[i], an = plazaAnchors[f.k]; hideTag();
    focusOn({ d: 'fest', k: f.k, slot: { d: f.d }, anchor: an || new THREE.Object3D(), q: '' });
    setTimeout(() => { if (an) burst(an.getWorldPosition(V3()), 40, 80, 3); chime(40 + i * 30); }, 900);
    caption(`<small>Festival · ${esc(contName(contOf(f.d)[0]))}</small><q style="quotes:none">${esc(f.name)}</q><em>${esc(f.sub)}</em>`, 8000);
    const n = S.homes.filter(h => h.human && h.lit > .5 && h.light === f.k).length;
    body.innerHTML = `<div class="kick4">Festival ${i + 1} of ${FEST.length}</div><div class="visit"><div class="vtop">${doodle(f.k, 52)}<div><b>${esc(f.name)}</b><span>${esc(contName(contOf(f.d)[0]))}</span></div></div><p style="font-size:15px;margin-top:10px">${esc(f.sub)}</p><p style="margin-top:8px">${n} home${n === 1 ? '' : 's'} on the world glow with ${esc(lName(f.k).toLowerCase())}.</p></div>`;
    foot.innerHTML = `<button class="b ghost sm" id="pv4">◀︎</button><button class="b" id="nx4">Next festival ▶︎</button><button class="b ghost sm" id="bk4">✕</button>`;
    $('#pv4').onclick = () => festAt((i - 1 + FEST.length) % FEST.length); $('#nx4').onclick = () => festAt((i + 1) % FEST.length); $('#bk4').onclick = () => { idle(); render(); };
  }
  function openRiver() {
    const ex = $('#explore'), inn = $('#exin'); ex.className = 'on river';
    inn.innerHTML = `<div class="exhead"><h3>Lantern River · everyone’s kind words, floating together</h3>${S.you && S.you.placed ? '<button class="b red" id="rel" style="max-width:340px">Float my words ✦</button>' : ''}</div><div id="riv"></div>`;
    const Rv = mountRiver($('#riv')); S.homes.filter(h => h.human && h.q).slice(-14).forEach(h => Rv.add({ q: h.q, hue: h.hue }));
    if ($('#rel')) $('#rel').onclick = () => { Rv.add({ q: F4.text || 'Be kind.', hue: F4.hue }, true); bus.send({ type: 'lantern', id: F4.id, q: F4.text, hue: F4.hue }); $('#rel').disabled = true; $('#rel').textContent = 'Floating ✦'; };
  }
  function sameSky() {
    idle(); hideTag(); S.zoom = 1.55; showConstellation(); if (SKYC) SKYC.boost = 1; bus.send({ type: 'sky' }); caption(`<small>Look up</small><q>Different homes. Same sky.</q><em>— Orion rises over every continent</em>`, 9000);
    S.homes.filter(h => h.human && h.lit > .5).forEach((h, i) => setTimeout(() => { if (visibleOnPlanet(h)) burst(heroWorld(h), h.hue, 18, 2); }, i * 120));
    setTimeout(() => { S.zoom = 1; }, 12000);
  }
  function openCard() {
    const ex = $('#explore'), inn = $('#exin'); ex.className = 'on card';
    inn.innerHTML = `<div class="exhead"><h3>Your postcard</h3></div><div id="cardbox"><canvas id="pc4" width="1200" height="800"></canvas><div id="take4" class="wait"><div class="qr"></div><div class="tx"><b>Take it home</b><span>Getting your postcard ready…</span></div></div><div class="cardbtns"><button class="b ghost" id="sv4">Save postcard ↓</button></div></div>`;
    $('#sv4').onclick = () => { const a = document.createElement('a'); a.download = 'same-sky-postcard.png'; a.href = $('#pc4').toDataURL('image/png'); a.click(); };
    drawCard4().then(() => takeHome($('#pc4'), (S.you && S.you.gid) || F4.id || ''));
  }
  async function drawCard4() {
    const cv = $('#pc4'); if (!cv) return; const g = cv.getContext('2d'), W = 1200, H = 800, h = S.you || {};
    try { await Promise.all([document.fonts.load('48px Gloock'), document.fonts.load('48px "Nanum Pen Script"'), document.fonts.load('20px "Atkinson Hyperlegible"')]); } catch (_) {}
    const big = PV.snap(700);
    const toImg = u => new Promise(r => { if (!u) return r(null); const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = u; });
    const inset = await toImg(big);
    const nb = S.you ? await new Promise(r => { S.neighShot = r; setTimeout(() => r(null), 4000); }) : null;
    const shot = (await toImg(nb)) || inset;
    const dl = k => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="160" height="160">${DOODLE[k] || ''}</svg>`); });
    const [dL, dP, dD] = await Promise.all([dl(F4.light), dl(F4.pet), dl(F4.dish)]);
    g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, W, H);
    for (let x = -40; x < W + 40; x += 52) { g.fillStyle = (x / 52) % 2 ? '#2b4ea2' : '#d6463a'; for (const [y0, y1] of [[0, 16], [H - 16, H]]) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 26, y0); g.lineTo(x + 10, y1); g.lineTo(x - 16, y1); g.fill(); } }
    const px = 40, py = 48, pw = 680, ph = 704;
    g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, 26); g.clip();
    const sk = g.createLinearGradient(0, py, 0, py + ph); sk.addColorStop(0, style.sky[1]); sk.addColorStop(1, style.sky[2]); g.fillStyle = sk; g.fillRect(px, py, pw, ph);
    if (shot) { const s2 = Math.max(pw / shot.width, ph / shot.height); g.drawImage(shot, px + (pw - shot.width * s2) / 2, py + (ph - shot.height * s2) / 2, shot.width * s2, shot.height * s2); }
    const vg = g.createLinearGradient(0, py + ph - 160, 0, py + ph); vg.addColorStop(0, 'rgba(10,10,30,0)'); vg.addColorStop(1, 'rgba(10,10,30,.55)'); g.fillStyle = vg; g.fillRect(px, py + ph - 160, pw, 160);
    g.fillStyle = '#fff6e4'; g.font = '40px "Nanum Pen Script"'; g.textAlign = 'right'; g.fillText('me & my neighbours', px + pw - 24, py + ph - 30);
    g.restore();
    if (inset && shot !== inset) { const ix = px + 24, iy = py + ph - 224, iw = 200; g.save(); g.translate(ix + iw / 2, iy + iw / 2); g.rotate(-.05); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.fillRect(-iw / 2 - 10, -iw / 2 - 10, iw + 20, iw + 44); g.shadowBlur = 0; const sk2 = g.createLinearGradient(0, -iw / 2, 0, iw / 2); sk2.addColorStop(0, style.sky[1]); sk2.addColorStop(1, style.sky[2]); g.fillStyle = sk2; g.fillRect(-iw / 2, -iw / 2, iw, iw); g.drawImage(inset, -iw / 2, -iw / 2, iw, iw); g.fillStyle = '#1c2340'; g.font = '26px "Nanum Pen Script"'; g.textAlign = 'center'; g.fillText('this one is mine ✦', 0, iw / 2 + 26); g.restore(); }
    const rx = 760; g.textAlign = 'left'; g.fillStyle = '#1c2340'; g.font = '40px Gloock'; g.fillText('Greetings from', rx, 140); g.fillText('everyone’s world', rx, 190);
    g.save(); g.translate(1080, 36); g.fillStyle = '#fff'; g.fillRect(0, 0, 100, 120); g.fillStyle = '#fbf4e6'; for (let i = 0; i < 9; i++) for (const [x, y] of [[i * 12.5, 0], [i * 12.5, 120], [0, i * 15], [100, i * 15]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } g.fillStyle = '#1c2340'; g.fillRect(8, 8, 84, 104); if (dL) g.drawImage(dL, 18, 12, 64, 64); g.fillStyle = '#f0b44c'; g.font = '11px "Atkinson Hyperlegible"'; g.textAlign = 'center'; g.fillText('SAME SKY', 50, 92); g.fillText('NODE 2026', 50, 105); g.restore();
    g.textAlign = 'left'; g.fillStyle = '#d6463a'; g.font = '700 15px "Atkinson Hyperlegible"'; g.fillText('MY KIND WORDS FOR THE WORLD', rx, 262);
    g.fillStyle = '#1c2340'; g.font = '56px "Nanum Pen Script"'; const ws = ('“' + (h.q || F4.text) + '”').split(' '); let line = '', y = 322; for (const w of ws) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 400 && line) { g.fillText(line, rx, y); y += 54; line = w; } else line = t; } g.fillText(line, rx, y);
    g.fillStyle = '#5c5a72'; g.font = '20px "Atkinson Hyperlegible"'; g.fillText(`${sName(F4.style)} · ${lName(F4.light)}`, rx, y + 52); g.fillText(`A home in ${contName(F4.cont)} · lit at NODE, Palo Alto`, rx, y + 82);
    if (dP) g.drawImage(dP, rx - 10, 560, 120, 120); if (dD) g.drawImage(dD, rx + 110, 572, 100, 100);
    g.fillStyle = '#d6463a'; g.font = '40px "Nanum Pen Script"'; g.fillText('lit by hand ✦ same sky', rx, 735);
  }
  function closeExplore() { const ex = $('#explore'); if (!ex.classList.contains('on')) return; const home = $('[data-s="7"]'); if ($('#flip').parentElement !== home) { home.appendChild($('#flip')); home.appendChild($('#savecard')); home.appendChild($('#sendit')); } ex.className = ''; $('#exin').innerHTML = ''; }

  /* demo: plays the whole flow by itself */
  function runDemo() {
    const id = ++demoRun, alive = () => id === demoRun; const wait = ms => new Promise(r => setTimeout(r, ms)); const click = sel => { const e = $(sel); e && e.click(); };
    (async () => {
      go4(1); await wait(900); click(`.ct[data-k="${['AS', 'AF', 'SA', 'EU', 'OC', 'NA'][(Math.random() * 6) | 0]}"]`); await wait(2200); if (!alive()) return;
      go4(2); for (const i of [1, 4, 6]) { await wait(1100); $$('#hs .opt')[i].click(); } await wait(900); $$('.sw button')[2].click(); await wait(1400); if (!alive()) return;
      go4(3); for (const i of [1, 4, 8]) { await wait(1100); $$('#lt .opt')[i].click(); } await wait(800); $$('#ds .opt')[2].click(); await wait(1400); if (!alive()) return;
      go4(4); await wait(700); const t = KIND[(Math.random() * KIND.length) | 0]; const tx = $('#tx'); for (let i = 1; i <= t.length; i++) { tx.value = t.slice(0, i); tx.oninput(); await wait(45); } await wait(900); if (!alive()) return;
      send4(); await wait(9000); if (!alive()) return; openTour(null); for (let i = 0; i < 3; i++) { await wait(4500); if (!alive()) return; click('#nx4'); } await wait(4000); if (!alive()) return; render(); openCard(); await wait(6000); if (alive()) reset4();
    })();
  }
  render();
}
/* ---------- take your postcard home: the controller uploads the postcard and shows a QR square for the visitor's phone ---------- */
// where phones can fetch it: the online relay when there is one (phones are on the internet), else the laptop server's Wi-Fi address
const CARD_BASES = (() => { const out = []; try { const c = window.SAMESKY_CLOUD; if (c === 'same-origin') out.push(location.origin); else if (c) out.push(c.replace(/^ws/, 'http').replace(/\/bus(\?.*)?$/, ''));
  if (window.SAMESKY_LAN) out.push(window.SAMESKY_LAN); else if (window.SAMESKY_RELAY) out.push(location.origin); } catch (_) {} return out; })();
let lastCard = { key: '', url: '' };
async function takeHome(cv, cardKey) {
  const box = $('#take4'); if (!box || !cv) return; const msg = t => { const s2 = box.querySelector('.tx span'); if (s2) s2.textContent = t; };
  if (!CARD_BASES.length) { box.classList.add('off'); msg('Use “Save postcard” to keep a copy.'); return; }
  try {
    const key = cardKey || 'k' + Date.now();
    let url = lastCard.key === key ? lastCard.url : '';
    if (!url) {
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .88));
      for (const base of CARD_BASES) {   // online first; the laptop's own Wi-Fi address if the internet is down
        try { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
          const post = (window.SAMESKY_RELAY && base === window.SAMESKY_LAN) ? location.origin : base;   // same laptop: upload to itself, phones get its Wi-Fi address
          const res = await fetch(post + '/card', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: blob, signal: ctl.signal }); clearTimeout(to);
          if (res.ok) { url = base + '/c/' + (await res.json()).id; break; } } catch (_) {}
      }
      if (!url) throw new Error('no postcard host reachable'); lastCard = { key, url };
    }
    if (!$('#take4')) return;
    const q = qrcode(0, 'M'); q.addData(url); q.make(); box.querySelector('.qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    box.dataset.url = url; box.classList.remove('wait'); msg('Point your phone camera at the square. Your postcard opens on your phone to keep.');
  } catch (e) { console.warn(e); box.classList.add('off'); msg('Couldn’t reach the internet. Use “Save postcard” instead.'); }
}
/* ---------- bus: BroadcastChannel + postMessage relay + storage (same computer) + WebSocket relay (two computers, via server.mjs) ---------- */
const bus = (() => {
  const hs = [], seen = new Set(), seenQ = []; let bc = null, ws = null, wsTry = 0, out = [], early = [];
  const remember = id => { seen.add(id); seenQ.push(id); if (seenQ.length > 4000) seen.delete(seenQ.shift()); };
  try { bc = new BroadcastChannel('glow-tell-4'); bc.onmessage = e => deliver(e.data); } catch (_) {}
  addEventListener('storage', e => { if (e.key === 'gt4-bus' && e.newValue) try { deliver(JSON.parse(e.newValue)); } catch (_) {} });
  function deliver(m) { if (!m || !m.mid || seen.has(m.mid)) return false; remember(m.mid); if (!hs.length) { early.push(m); return true; } hs.forEach(h => h(m)); return true; }
  function relay(m, src) { try { if (parent !== window && src !== parent) parent.postMessage({ __g4: m }, '*'); } catch (_) {} for (let i = 0; i < frames.length; i++) if (frames[i] !== src) try { frames[i].postMessage({ __g4: m }, '*'); } catch (_) {} }
  addEventListener('message', e => { const m = e.data && e.data.__g4; if (m && deliver(m)) relay(m, e.source); });
  // socket: on when the page came from server.mjs (it sets window.SAMESKY_RELAY), or with ?relay=ws://host:port/bus
  // which relay: ?relay=<ws url> (or ?relay=off) > the laptop's server.mjs (it marks the page) > the cloud relay baked in at build time (GitHub Pages link)
  const RELAY = (() => { try { const qs = new URLSearchParams(location.search), q = qs.get('relay'); if (q === 'off') return null; if (q) return q;
    if (window.SAMESKY_RELAY && /^https?:$/.test(location.protocol)) return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/bus';
    if (window.SAMESKY_CLOUD && /^https?:$/.test(location.protocol)) return (window.SAMESKY_CLOUD === 'same-origin' ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/bus' : window.SAMESKY_CLOUD) + '?room=' + encodeURIComponent((qs.get('room') || 'show').replace(/[^a-z0-9-]/gi, '') || 'show'); } catch (_) {} return null; })();
  const wsSend = m => { try { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } } catch (_) {} return false; };
  function connect() {
    if (!RELAY) return; try { ws = new WebSocket(RELAY); } catch (_) { return retry(); }
    ws.onopen = () => { wsTry = 0; document.documentElement.dataset.relay = 'on'; const q = out; out = []; q.forEach(m => wsSend(m) || out.push(m)); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (m && m.type === 'sync' && Array.isArray(m.homes)) { m.mid = 'sync-' + Date.now() + Math.random(); deliver(m); return; }
      if (deliver(m)) { try { bc && bc.postMessage(m); } catch (_) {} relay(m, null); } };
    ws.onclose = () => { document.documentElement.dataset.relay = 'off'; ws = null; retry(); };
    ws.onerror = () => { try { ws && ws.close(); } catch (_) {} };
  }
  function retry() { wsTry++; setTimeout(connect, Math.min(8000, 500 * 2 ** Math.min(wsTry, 4))); }
  connect();
  return {
    relay: !!RELAY,
    on: f => { hs.push(f); if (early.length) { const q = early; early = []; setTimeout(() => q.forEach(m => hs.forEach(h => h(m))), 0); } },
    send(m) { m.mid = Math.random().toString(36).slice(2) + Date.now(); remember(m.mid); try { bc && bc.postMessage(m); } catch (_) {} relay(m, null); try { localStorage.setItem('gt4-bus', JSON.stringify(m)); } catch (_) {}
      if (RELAY && !wsSend(m) && !['walk', 'draft', 'look', 'world', 'tap', 'hello', 'cam'].includes(m.type)) { out.push(m); if (out.length > 60) out.shift(); } }
  };
})();
let MEM4 = [];
const loadAdded = () => { try { const v = localStorage.getItem('gt4-added'); if (v) return JSON.parse(v); } catch (_) {} return MEM4; };
const saveAdded = a => { MEM4 = a; try { localStorage.setItem('gt4-added', JSON.stringify(a.slice(-300))); } catch (_) {} };
bus.on(m => { if (m.type === 'sync') { const a = loadAdded(), ids = new Set(a.map(x => x.id)); const more = m.homes.filter(o => o && o.id && !ids.has(o.id)); if (more.length) saveAdded(a.concat(more)); return; } if (m.type === 'add' && m.o && !m.o.demo) { const a = loadAdded(); if (!a.some(x => x.id === m.o.id)) saveAdded(a.concat(m.o)); } if (m.type === 'dish' || m.type === 'lantern') { const a = loadAdded(); const x = a.find(y => y.id === m.id); if (x) { if (m.type === 'dish') x.dish = m.dish; else x.lantern = 1; saveAdded(a); } } });

/* =========================== FLOOR SCENES =========================== */
// Dinner table and lantern river: shown inside the station's "explore" panel, and as full floor screens (?type=table / ?type=river)
function mountTable(el) {
  el.innerHTML = `<div class="tbl"><div class="center"><div><small>everyone’s</small><div class="h2">Dinner Table</div><div class="h"></div></div></div></div>`;
  const T = el.querySelector('.tbl'); let n = 0;
  const add = (dish, fresh) => { const art = doodle(dish, '72%'); if (!art || !/<(path|circle|rect|ellipse|polygon)/.test(art)) return;   // never a blank plate
    const ring = n < 18 ? [.41, 18, 0] : [.29, 12, .26], k = n < 18 ? n : (n - 18) % 12; const a = k / ring[1] * Math.PI * 2 + ring[2]; const p = document.createElement('div'); p.className = 'plate' + (fresh ? ' new' : ''); p.style.left = (50 + Math.cos(a) * ring[0] * 100) + '%'; p.style.top = (50 + Math.sin(a) * ring[0] * 100) + '%'; p.innerHTML = art; T.appendChild(p); el._cnt && el._cnt(); n = (n + 1) % 30; if (n === 0) T.querySelectorAll('.plate').forEach((x, i) => i < 15 && x.remove()); };
  const past = loadAdded().filter(o => o.dish); const fill = past.map(o => o.dish).concat(['curry', 'noodles', 'taco', 'cake', 'dumplings', 'tea', 'flatbread', 'mango', 'soup', 'riceball', 'cookie', 'rice', 'tea', 'dumplings', 'curry', 'cake', 'rice', 'mango', 'noodles', 'flatbread', 'soup', 'cookie', 'taco', 'riceball', 'dumplings', 'tea']).slice(0, 26); fill.forEach(d => add(d));
  const cnt = () => { const h = el.querySelector('.h'); if (h) h.textContent = `${T.querySelectorAll('.plate').length} dishes`; }; cnt(); el._cnt = cnt;
  return { add: d => add(d, true) };
}
function mountPark(el) {
  el.innerHTML = '<canvas class="rivc"></canvas>'; const cv = el.querySelector('canvas'), g = cv.getContext('2d'); let Wd = 0, Ht = 0, S2 = 1;
  const size = () => { const r = el.getBoundingClientRect(); Wd = cv.width = Math.max(2, r.width * Math.min(devicePixelRatio, 1.5)); Ht = cv.height = Math.max(2, r.height * Math.min(devicePixelRatio, 1.5)); S2 = Math.min(Wd, Ht) / 1000; }; size(); addEventListener('resize', size);
  const IMG = {}; PETS.forEach(([k]) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256">${DOODLE[k] || ''}</svg>`); IMG[k] = im; });
  const rr = mulberry32(5);
  const trees = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283 + rr() * .3, r = .43 + rr() * .05; return { x: .5 + Math.cos(a) * r, y: .5 + Math.sin(a) * r, s: .8 + rr() * .5 }; });
  const flowers = Array.from({ length: 70 }, () => ({ x: rr(), y: rr(), c: ['#ffd36e', '#ff9ec0', '#b9a4ff', '#fff2f2'][(rr() * 4) | 0], p: rr() * 6 }));
  const flies = Array.from({ length: 36 }, () => ({ x: rr(), y: rr(), p: rr() * 6, s: .3 + rr() * .7 }));
  const lamps = [[.27, .27], [.73, .27], [.27, .73], [.73, .73]];
  const P = [], hearts = [];
  const spot = () => { for (;;) { const x = .12 + rr() * .76, y = .12 + rr() * .76; if (Math.hypot(x - .5, y - .5) > .17) return [x, y]; } };
  const add = (o, fresh) => { if (!IMG[o.pet]) return; const [tx, ty] = spot(); const side = rr() < .5;
    P.push({ k: o.pet, hue: o.hue == null ? 40 : o.hue, q: o.q || '', x: fresh ? (side ? -.06 : 1.06) : tx, y: fresh ? .5 + (rr() - .5) * .3 : ty, tx, ty, sp: .07 + rr() * .05, ph: rr() * 6, t: fresh ? 0 : 99, fresh, dir: 1, rest: fresh ? 0 : rr() * 3, cool: 0 });
    if (P.length > 30) P.splice(P.findIndex(p => !p.fresh), 1); el._cnt && el._cnt(); };
  const past = loadAdded().filter(o => o.pet).slice(-14); past.forEach(o => add(o));
  ['cat', 'dog', 'bunny', 'fox', 'penguin', 'turtle', 'bird', 'butterfly', 'dog', 'cat', 'bunny', 'fox'].slice(0, Math.max(6, 14 - past.length)).forEach((k, i) => add({ pet: k, hue: [20, 44, 168, 214, 276, 338][i % 6] }));
  const heart = (x, y, r, a) => { g.globalAlpha = a; g.fillStyle = '#ff7aa8'; g.beginPath(); g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .6, y - r * 1.4, x, y - r * .45); g.bezierCurveTo(x + r * .6, y - r * 1.4, x + r * 1.6, y - r * .2, x, y + r * .9); g.fill(); g.globalAlpha = 1; };
  let last = performance.now();
  const frame = now => { if (!el.isConnected) return; const dt = Math.min(.05, (now - last) / 1000); last = now; const tm = now / 1000, U = Math.min(Wd, Ht), ox = (Wd - U) / 2, oy = (Ht - U) / 2, X = v => ox + v * U, Y = v => oy + v * U;
    const gr = g.createRadialGradient(Wd / 2, Ht / 2, 0, Wd / 2, Ht / 2, Math.max(Wd, Ht) * .75); gr.addColorStop(0, '#2f6b48'); gr.addColorStop(1, '#123224'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Ht);
    g.strokeStyle = 'rgba(240,215,170,.32)'; g.lineWidth = 46 * S2; g.beginPath(); g.arc(X(.5), Y(.5), U * .3, 0, 7); g.stroke(); g.beginPath(); g.moveTo(X(.5), Y(0)); g.lineTo(X(.5), Y(1)); g.moveTo(X(0), Y(.5)); g.lineTo(X(1), Y(.5)); g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#2b5a8a'; g.beginPath(); g.arc(X(.5), Y(.5), U * .13, 0, 7); g.fill(); g.strokeStyle = 'rgba(190,225,255,.35)'; g.lineWidth = 3 * S2; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(X(.5), Y(.5), U * (.03 + ((tm * .02 + k / 3) % 1) * .1), 0, 7); g.stroke(); }
    lamps.forEach(([lx, ly]) => { const gl = g.createRadialGradient(X(lx), Y(ly), 0, X(lx), Y(ly), U * .12); gl.addColorStop(0, 'rgba(255,214,140,.35)'); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(X(lx) - U * .12, Y(ly) - U * .12, U * .24, U * .24); g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(X(lx), Y(ly), 7 * S2, 0, 7); g.fill(); });
    flowers.forEach(f => { g.fillStyle = f.c; g.beginPath(); g.arc(X(f.x), Y(f.y), (4 + Math.sin(tm * 2 + f.p)) * S2, 0, 7); g.fill(); });
    trees.forEach(t => { const r = 44 * t.s * S2; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X(t.x) + r * .25, Y(t.y) + r * .3, r, r * .8, 0, 0, 7); g.fill(); g.fillStyle = '#1f5a36'; g.beginPath(); g.arc(X(t.x), Y(t.y), r, 0, 7); g.fill(); g.fillStyle = '#2f7a4a'; g.beginPath(); g.arc(X(t.x) - r * .25, Y(t.y) - r * .25, r * .6, 0, 7); g.fill(); });
    // pets wander, hop, rest, and say hello when they meet
    P.forEach(p => { p.t += dt; p.cool -= dt;
      if (p.rest > 0) p.rest -= dt; else { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = p.sp * (p.fresh && p.t < 4 ? 2.2 : 1) * dt; if (d < .01) { [p.tx, p.ty] = spot(); p.rest = 1 + rr() * 3; } else { p.x += dx / d * v; p.y += dy / d * v; if (Math.abs(dx) > .002) p.dir = dx > 0 ? 1 : -1; } } });
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (a.cool < 0 && b.cool < 0 && Math.hypot(a.x - b.x, a.y - b.y) < .06) { a.cool = b.cool = 8; a.rest = b.rest = 1.6; a.dir = b.x > a.x ? 1 : -1; b.dir = -a.dir; hearts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - .04, t: 0 }); } }
    P.slice().sort((a, b) => a.y - b.y).forEach(p => { let moving = p.rest <= 0, big = p.fresh && p.t < 10, s = (big ? 1.5 : 1) * 78 * S2, x = X(p.x), y = Y(p.y) - (moving ? Math.abs(Math.sin(p.t * 9 + p.ph)) * s * .14 : Math.sin(p.t * 2 + p.ph) * s * .02);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(X(p.x), Y(p.y) + s * .42, s * .4, s * .12, 0, 0, 7); g.fill();
      const gl = g.createRadialGradient(x, y, 0, x, y, s * (big ? 1.3 : .8)); gl.addColorStop(0, `hsla(${p.hue},90%,70%,${big ? .55 : .3})`); gl.addColorStop(1, `hsla(${p.hue},90%,70%,0)`); g.fillStyle = gl; g.beginPath(); g.arc(x, y, s * (big ? 1.3 : .8), 0, 7); g.fill();
      const im = IMG[p.k]; if (im && im.complete) { g.save(); g.translate(x, y); g.scale(p.dir, 1); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); }
      if (big && p.q) { g.textAlign = 'center'; g.font = `${44 * S2}px "Nanum Pen Script"`; const tw = g.measureText('“' + p.q.slice(0, 38) + '”').width / 2 + 16 * S2; const x0 = x; x = Math.min(Wd - tw, Math.max(tw, x)); g.lineWidth = 6 * S2; g.strokeStyle = 'rgba(10,30,20,.8)'; g.strokeText('“' + (p.q.length > 38 ? p.q.slice(0, 36) + '…' : p.q) + '”', x, y - s * .75); g.fillStyle = '#fff6e4'; g.fillText('“' + (p.q.length > 38 ? p.q.slice(0, 36) + '…' : p.q) + '”', x, y - s * .75); x = x0; }
      if (p.t > 10) p.fresh = false; });
    for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.t += dt; if (h.t > 2.2) { hearts.splice(i, 1); continue; } heart(X(h.x), Y(h.y) - h.t * 40 * S2, 16 * S2 * (1 + h.t * .3), 1 - h.t / 2.2); }
    flies.forEach(f => { const x = X((f.x + Math.sin(tm * .1 * f.s + f.p) * .05 + 1) % 1), y = Y((f.y + Math.cos(tm * .13 * f.s + f.p) * .05 + 1) % 1), a = .4 + .6 * Math.max(0, Math.sin(tm * 2 * f.s + f.p)); g.fillStyle = `rgba(255,240,150,${a})`; g.beginPath(); g.arc(x, y, 3 * S2, 0, 7); g.fill(); });
    g.textAlign = 'center'; g.font = `${44 * S2}px Gloock, serif`; g.fillStyle = '#fff4e0'; g.fillText('Pet Park', X(.5), Y(.5) + 12 * S2); g.font = `700 ${15 * S2}px "Atkinson Hyperlegible"`; g.fillStyle = 'rgba(255,244,224,.75)'; g.fillText(`${P.length} PETS FROM ${P.length} HOMES`, X(.5), Y(.5) + 40 * S2);
    requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  return { add: o => add(o, true) };
}
function mountGarden(el) {
  // Light Garden: one glowing 3D crystal for every visitor, in their colour. It grows in with a chime and its kind word,
  // crystals ring and pulse softly, and touching the pool rings the nearest one.
  el.innerHTML = '<canvas class="rivc" style="touch-action:none"></canvas><div class="lgt" style="position:absolute;left:0;right:0;top:3.2vmin;text-align:center;font:700 2.1vmin \'Atkinson Hyperlegible\',sans-serif;letter-spacing:.2em;color:rgba(120,90,170,.8);pointer-events:none">LIGHT GARDEN  ·  ONE CRYSTAL FOR EVERY VISITOR</div><div class="lgw" style="position:absolute;inset:0;pointer-events:none"></div>';
  const cv = el.querySelector('canvas'), wl = el.querySelector('.lgw');
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#f6e2f4'); sc.fog = new THREE.Fog('#f1e2fa', 22, 50);
  const cam = new THREE.PerspectiveCamera(42, 1, .1, 100);
  sc.add(new THREE.HemisphereLight('#ffffff', '#d8c8ff', 1.9)); const dl = new THREE.DirectionalLight('#fff6e6', 1.8); dl.position.set(4, 10, 6); sc.add(dl);
  const gtex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })();
  const gt = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), gr = x.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, '#f7d6ee'); gr.addColorStop(.35, '#efd2f4'); gr.addColorStop(.65, '#e6dcff'); gr.addColorStop(.85, '#d6e6ff'); gr.addColorStop(1, '#f1e2fa'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshBasicMaterial({ map: gt, fog: false })); ground.rotation.x = -Math.PI / 2; sc.add(ground);
  const rr = mulberry32(21);
  { const n = 900, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rr() * 6.283, r = Math.sqrt(rr()) * 16; pos.set([Math.cos(a) * r, .03, Math.sin(a) * r], i * 3); const c = new THREE.Color(['#ffffff', '#ffe58a', '#ffb3d1', '#c9b0ff', '#a9cfff'][(rr() * 5) | 0]); col.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); sc.add(new THREE.Points(g, new THREE.PointsMaterial({ size: .26, vertexColors: true, map: gtex, transparent: true, depthWrite: false, fog: false }))); }
  const flies = (() => { const n = 70, pos = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) { const b = [(rr() - .5) * 22, .4 + rr() * 3, (rr() - .5) * 22, rr() * 6]; base.push(b); pos.set(b.slice(0, 3), i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: .3, color: '#ffffff', map: gtex, transparent: true, opacity: .9, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); sc.add(m); return { g, base }; })();
  const tex2 = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const starT = col => tex2(x => { x.fillStyle = col; x.strokeStyle = '#9b7fd0'; x.lineWidth = 5; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 16 : 56; x.lineTo(64 + Math.sin(a) * r, 64 - Math.cos(a) * r); } x.closePath(); x.fill(); x.stroke(); });
  const moonT = tex2(x => { x.fillStyle = '#ffe48a'; x.strokeStyle = '#e8a840'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 46, 0, 7); x.arc(84, 52, 40, 7, 0, true); x.fill(); x.stroke(); });
  const floaters = []; ['#ffe48a', '#ffffff', '#c6a8ff', '#ffb0cf', '#a8ccff'].forEach((c, ci) => { const t = starT(c); for (let k = 0; k < 4; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); const b = [(rr() - .5) * 20, 2.5 + rr() * 4, (rr() - .5) * 20, rr() * 6, .5 + rr() * .7]; sp.scale.setScalar(b[4]); sc.add(sp); floaters.push({ sp, b }); } });
  for (let k = 0; k < 3; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonT, transparent: true, depthWrite: false, fog: false })); const b = [(rr() - .5) * 18, 4 + rr() * 3, (rr() - .5) * 18, rr() * 6, 1.1]; sp.scale.setScalar(1.1); sc.add(sp); floaters.push({ sp, b }); }
  const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: .92, flatShading: true });
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + rr() * .2, r = 15 + rr() * 4, cg = new THREE.Group(); cg.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cloudM); m.scale.setScalar(.8 + rr() * .8); m.position.set((rr() - .5) * 2.6, .2 + rr() * .5, (rr() - .5) * 2.6); cg.add(m); } sc.add(cg); }
  // the heart of the garden: a tall pale crystal everyone's light gathers around
  const heart = new THREE.Group(); sc.add(heart);
  { const m = new THREE.MeshStandardMaterial({ color: '#ffe6f4', emissive: '#e0b8ff', emissiveIntensity: .45, roughness: .15, metalness: .1, flatShading: true, transparent: true, opacity: .92 });
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), m); c.scale.set(.55, 1.9, .55); c.position.y = 1.9; heart.add(c);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gtex, color: '#ffd6f0', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(3.5); s.position.y = 1.6; s.material.opacity = .5; heart.add(s); }
  const C = []; let n = 0;
  const spot = i => { const a = (i + 3) * 2.39996, r = 1.25 * Math.sqrt(i + 3); return [Math.cos(a) * r, Math.sin(a) * r]; };
  const add = (o, fresh) => { const hue = o.hue == null ? (n * 47) % 360 : o.hue, [x, z] = spot(n++), col = new THREE.Color(['#ff9cc4', '#b394ff', '#8fbcff', '#ffc08a', '#ffd966', '#8fd8ff'][(Math.round(((hue % 360) + 360) % 360 / 60) + n) % 6]);
    const grp = new THREE.Group(); grp.position.set(x, 0, z); sc.add(grp);
    const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .18, roughness: .12, metalness: .05, flatShading: true, transparent: true, opacity: .9 });
    const k = 3 + ((rr() * 3) | 0); for (let j = 0; j < k; j++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), m); const h = .5 + rr() * .9 - j * .08; c.scale.set(.18 + rr() * .08, h, .18 + rr() * .08); c.position.set((rr() - .5) * .45 * (j ? 1 : 0), h * .85, (rr() - .5) * .45 * (j ? 1 : 0)); c.rotation.set((rr() - .5) * (j ? .7 : .1), rr() * 3, (rr() - .5) * (j ? .7 : .1)); grp.add(c); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gtex, color: col, transparent: true, opacity: .55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(2.6); glow.position.y = .5; grp.add(glow);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.35, .5, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .04; grp.add(ring);
    const c = { grp, m, glow, ring, hue, born: fresh ? 0 : 99, pulse: fresh ? 1 : 0, q: o.q || '', fresh, rt: 9 };
    if (fresh && c.q) { const d = document.createElement('div'); d.textContent = '“' + (c.q.length > 40 ? c.q.slice(0, 38) + '…' : c.q) + '”'; d.style.cssText = 'position:absolute;transform:translate(-50%,-100%);white-space:nowrap;font:4.2vmin "Nanum Pen Script",cursive;color:#24304a;text-shadow:0 0 1vmin #fff,0 0 2.4vmin #fff,0 0 3vmin ' + col.getStyle() + ';transition:opacity 1.5s'; wl.appendChild(d); c.lab = d; }
    C.push(c); if (C.length > 48) { const old = C.shift(); sc.remove(old.grp); old.lab && old.lab.remove(); } };
  const past = loadAdded().filter(o => o.q).slice(-24); past.forEach(o => add(o)); for (let i = past.length; i < 14; i++) add({ hue: [20, 44, 168, 214, 276, 338][i % 6] });
  const ringOne = c => { c.pulse = 1; chime(c.hue); };
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); let best = null, bd = 9; C.forEach(c => { const p = c.grp.position.clone().setY(.6).project(cam); const d = Math.hypot(p.x - v.x, p.y - v.y); if (d < bd) { bd = d; best = c; } }); if (best && bd < .25) ringOne(best); });
  let Wd = 0, Ht = 0, last = performance.now(), nextRing = 3, camR = 12;
  const frame = now => { if (!el.isConnected) return; const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
    const r = el.getBoundingClientRect(); if (r.width !== Wd || r.height !== Ht) { Wd = r.width; Ht = r.height; R.setSize(Wd, Ht, false); cam.aspect = Wd / Ht; cam.updateProjectionMatrix(); }
    const far = C.reduce((m, c) => Math.max(m, c.grp.position.length()), 4); camR += ((far + 3.5) * 1.35 - camR) * dt * .5;
    const a = t * .05; cam.position.set(Math.cos(a) * camR * .8, camR * .72, Math.sin(a) * camR * .8); cam.lookAt(0, .2, 0);
    heart.rotation.y = t * .3; heart.children[0].material.emissiveIntensity = .3 + .15 * Math.sin(t * 1.3);
    nextRing -= dt; if (nextRing < 0 && C.length) { nextRing = 2.5 + Math.random() * 2.5; const c = C[(Math.random() * C.length) | 0]; c.pulse = Math.max(c.pulse, .8); }
    C.forEach(c => { c.born += dt; const g = Math.min(1, c.born / 2.4), e = g < 1 ? 1 + 2.2 * Math.pow(g - 1, 3) + 1.2 * Math.pow(g - 1, 2) : 1; c.grp.scale.setScalar(Math.max(.001, e) * (c.fresh && c.born < 12 ? 1.4 : 1));
      c.pulse = Math.max(0, c.pulse - dt * .6); c.m.emissiveIntensity = .15 + c.pulse * 1.0 + .05 * Math.sin(t * 2 + c.hue); c.glow.material.opacity = .08 + c.pulse * .45; c.ring.material.opacity = c.pulse * .8; c.ring.scale.setScalar(1 + (1 - c.pulse) * 1.6);
      c.grp.rotation.y += dt * .08;
      if (c.lab) { c.rt -= dt; const p = c.grp.position.clone().setY(2.6).project(cam); c.lab.style.left = Math.min(66, Math.max(34, (p.x + 1) / 2 * 100)) + '%'; c.lab.style.top = ((1 - p.y) / 2 * 100) + '%'; if (c.rt < 0) { c.lab.style.opacity = 0; if (c.rt < -2) { c.lab.remove(); c.lab = null; } } } });
    floaters.forEach(f => f.sp.position.set(f.b[0] + Math.sin(t * .2 + f.b[3]) * .6, f.b[1] + Math.sin(t * .7 + f.b[3]) * .35, f.b[2] + Math.cos(t * .2 + f.b[3]) * .6));
    const fp = flies.g.attributes.position; flies.base.forEach((b, i) => fp.setXYZ(i, b[0] + Math.sin(t * .4 + b[3]) * .8, b[1] + Math.sin(t * .9 + b[3] * 2) * .4, b[2] + Math.cos(t * .35 + b[3]) * .8)); fp.needsUpdate = true;
    R.render(sc, cam); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  return { add: o => { add(o, true); setTimeout(() => ringOne(C[C.length - 1]), 400); }, quiet: o => add(o, false) };
}
function mountRiver(el) {
  // Lantern River: a festival night over a river. Sky lanterns rise from the far bank, river lanterns drift by,
  // and every kind word rides on its own lantern. A new word launches as a big sky lantern from the near bank.
  el.innerHTML = '<canvas class="rivc"></canvas>'; const cv = el.querySelector('canvas'), g = cv.getContext('2d'); let Wd = 0, Ht = 0, S2 = 1;
  const BG = document.createElement('canvas'), bg = BG.getContext('2d'), rr = mulberry32(9), HZ = .5;
  const stars = Array.from({ length: 220 }, () => ({ x: rr(), y: rr() * HZ * .92, s: rr(), p: rr() * 6 }));
  const city = []; for (let x = 0; x < 1.02;) { const w = .012 + rr() * .04; city.push({ x, w, h: .01 + rr() * .045, lit: rr() }); x += w; }
  const bankLights = Array.from({ length: 46 }, () => ({ x: rr(), c: rr() < .7 ? [255, 196, 110] : [255, 150, 90], p: rr() * 6 }));
  const X = v => v * Wd, Y = v => v * Ht;
  function paintBG() {
    BG.width = Wd; BG.height = Ht; const b = bg;
    const sk = b.createLinearGradient(0, 0, 0, Y(HZ)); sk.addColorStop(0, '#05071a'); sk.addColorStop(.55, '#141235'); sk.addColorStop(.85, '#3a2240'); sk.addColorStop(1, '#6a3a3a'); b.fillStyle = sk; b.fillRect(0, 0, Wd, Y(HZ) + 2);
    const hg = b.createRadialGradient(X(.62), Y(HZ), 0, X(.62), Y(HZ), X(.7)); hg.addColorStop(0, 'rgba(255,170,90,.45)'); hg.addColorStop(1, 'rgba(255,170,90,0)'); b.fillStyle = hg; b.fillRect(0, 0, Wd, Y(HZ) + 2);
    const rv = b.createLinearGradient(0, Y(HZ), 0, Ht); rv.addColorStop(0, '#2a1830'); rv.addColorStop(.25, '#140d22'); rv.addColorStop(1, '#05040c'); b.fillStyle = rv; b.fillRect(0, Y(HZ), Wd, Ht);
    // far city on the bank, with one golden temple-like spire glowing
    b.fillStyle = '#0d0918'; city.forEach(c => { b.fillRect(X(c.x), Y(HZ - c.h), X(c.w) + 1, Y(c.h) + 1); });
    city.forEach(c => { if (c.lit > .45) { b.fillStyle = 'rgba(255,205,120,.75)'; for (let k = 0; k < 3; k++) b.fillRect(X(c.x + c.w * (.2 + k * .25)), Y(HZ - c.h * (.3 + .25 * ((k + c.lit * 3) % 2))), 2.2 * S2, 2.2 * S2); } });
    const sp = (cx, sz) => { const gl = b.createRadialGradient(X(cx), Y(HZ - .05 * sz), 0, X(cx), Y(HZ - .05 * sz), X(.12 * sz)); gl.addColorStop(0, 'rgba(255,200,90,.55)'); gl.addColorStop(1, 'rgba(255,200,90,0)'); b.fillStyle = gl; b.fillRect(X(cx - .15 * sz), Y(HZ - .2 * sz), X(.3 * sz), Y(.2 * sz));
      b.fillStyle = '#e9b24a'; b.beginPath(); b.moveTo(X(cx), Y(HZ - .16 * sz)); b.lineTo(X(cx + .022 * sz), Y(HZ - .04 * sz)); b.lineTo(X(cx + .045 * sz), Y(HZ)); b.lineTo(X(cx - .045 * sz), Y(HZ)); b.lineTo(X(cx - .022 * sz), Y(HZ - .04 * sz)); b.closePath(); b.fill();
      b.fillStyle = '#ffd98a'; b.beginPath(); b.moveTo(X(cx), Y(HZ - .16 * sz)); b.lineTo(X(cx + .006 * sz), Y(HZ - .05 * sz)); b.lineTo(X(cx - .006 * sz), Y(HZ - .05 * sz)); b.closePath(); b.fill(); };
    sp(.8, 1); sp(.72, .55); sp(.88, .5);
    // blossom branch with hanging lanterns, top left
    b.strokeStyle = '#2a1712'; b.lineCap = 'round'; b.lineWidth = 9 * S2; b.beginPath(); b.moveTo(-10, Y(.05)); b.quadraticCurveTo(X(.18), Y(.02), X(.34), Y(.1)); b.stroke(); b.lineWidth = 5 * S2; b.beginPath(); b.moveTo(X(.12), Y(.04)); b.quadraticCurveTo(X(.17), Y(.12), X(.24), Y(.15)); b.stroke();
    for (let k = 0; k < 90; k++) { const t = rr(), x = t * .36, y = .02 + Math.sin(t * 3) * .05 + rr() * .07; b.fillStyle = ['#ff5f8f', '#ff8fb0', '#e8467a', '#ffc0d4'][(rr() * 4) | 0]; b.globalAlpha = .85; b.beginPath(); b.arc(X(x), Y(y), (4 + rr() * 6) * S2, 0, 7); b.fill(); } b.globalAlpha = 1;
  }
  const hang = [[.09, .2, 1], [.2, .17, .8], [.3, .22, .7]];
  const size = () => { const r = el.getBoundingClientRect(); Wd = cv.width = Math.max(2, r.width * Math.min(devicePixelRatio, 1.5)); Ht = cv.height = Math.max(2, r.height * Math.min(devicePixelRatio, 1.5)); S2 = Math.min(Wd, Ht) / 1000; paintBG(); }; size(); addEventListener('resize', size);
  const SL = Array.from({ length: 110 }, () => ({ x: rr(), y: rr() * HZ, d: Math.pow(rr(), 1.8), sp: .006 + rr() * .01, ph: rr() * 6 }));
  const boats = Array.from({ length: 3 }, (_, i) => ({ x: rr(), y: .6 + i * .12, sp: .004 + rr() * .004, dir: i % 2 ? -1 : 1 }));
  const skyLantern = (x, y, s, a, tm, ph) => { const fl = .85 + .15 * Math.sin(tm * 9 + ph);
    const gl = g.createRadialGradient(x, y, 0, x, y, s * 2.6); gl.addColorStop(0, `rgba(255,180,80,${.5 * a * fl})`); gl.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = gl; g.fillRect(x - s * 2.6, y - s * 2.6, s * 5.2, s * 5.2);
    const bd = g.createLinearGradient(x, y - s, x, y + s); bd.addColorStop(0, `rgba(255,170,70,${a})`); bd.addColorStop(1, `rgba(255,236,170,${a})`); g.fillStyle = bd;
    g.beginPath(); g.moveTo(x - s * .55, y - s * .9); g.lineTo(x + s * .55, y - s * .9); g.quadraticCurveTo(x + s * .75, y, x + s * .5, y + s * .9); g.lineTo(x - s * .5, y + s * .9); g.quadraticCurveTo(x - s * .75, y, x - s * .55, y - s * .9); g.fill();
    g.fillStyle = `rgba(255,250,220,${a * fl})`; g.beginPath(); g.ellipse(x, y + s * .75, s * .28, s * .12, 0, 0, 7); g.fill(); };
  const short = q => (q || '').length > 38 ? q.slice(0, 36) + '…' : (q || '');
  const word = (q, x, y, px, a = 1, clamp = true) => { g.textAlign = 'center'; g.font = `${px * S2}px "Nanum Pen Script"`; const t = '“' + short(q) + '”'; const tw = g.measureText(t).width / 2 + 10 * S2; if (clamp) x = Math.min(Wd - tw, Math.max(tw, x)); g.globalAlpha = a; g.lineWidth = px * .16 * S2; g.strokeStyle = 'rgba(10,6,20,.85)'; g.strokeText(t, x, y); g.fillStyle = '#fff3dc'; g.fillText(t, x, y); g.globalAlpha = 1; };
  // river lanterns, each with a kind word, drifting along their own lane
  const LANES = [.6, .71, .82, .93]; let lane = 0, DR = null;
  const L = [], FL = [];
  const add = (o, fresh) => { if (!o.q || L.some(l => l.o.q === o.q && !fresh)) return;
    if (fresh) { FL.push({ o, x: .3 + rr() * .4, t: 0, ph: rr() * 6 }); DR = null; }
    const ln = lane++ % LANES.length; L.push({ o, x: fresh ? -.25 : ((L.length >> 2) * .55 + ln * .17) % 1.1, y: LANES[ln], sp: .008 + rr() * .006, ph: rr() * 6, hue: o.hue == null ? 40 : o.hue, delay: fresh ? 14 : 0 });
    if (L.length > 8) L.splice(0, 1); };
  loadAdded().slice(-7).forEach(o => add(o)); DEMO.slice(0, Math.max(3, 9 - L.length)).forEach(([q], i) => add({ q, hue: [20, 44, 168, 214, 276, 338][i % 6] }));
  let last = performance.now();
  const frame = now => { if (!el.isConnected) return; const dt = Math.min(.05, (now - last) / 1000); last = now; const tm = now / 1000;
    g.drawImage(BG, 0, 0);
    stars.forEach(s => { g.fillStyle = `rgba(255,245,225,${(.3 + .7 * s.s) * (.6 + .4 * Math.sin(tm * 1.5 + s.p))})`; g.fillRect(X(s.x), Y(s.y), (1 + s.s * 1.6) * S2, (1 + s.s * 1.6) * S2); });
    // far-bank lights and their long shimmering reflections
    bankLights.forEach(b => { const x = X(b.x), y0 = Y(HZ + .004); g.fillStyle = `rgb(${b.c})`; g.beginPath(); g.arc(x, y0, 2.4 * S2, 0, 7); g.fill();
      for (let k = 0; k < 14; k++) { const yy = HZ + .01 + k * .016, w = (6 + k * 1.6) * S2 * (.6 + .4 * Math.sin(tm * 2.2 + k * 1.3 + b.p)); g.fillStyle = `rgba(${b.c},${.32 * (1 - k / 14)})`; g.fillRect(x - w / 2, Y(yy), w, 2.2 * S2); } });
    // sky lanterns rising, far ones small and dim, near ones big and warm
    SL.sort((a, b) => a.d - b.d).forEach(l => { l.y -= l.sp * (.4 + l.d) * dt * 3; if (l.y < -.05) { l.y = HZ - .01; l.x = rr(); }
      const x = X(l.x + Math.sin(tm * .3 + l.ph) * .01), y = Y(l.y), s = (3 + l.d * 16) * S2, a = Math.min(1, (HZ - l.y) * 6) * (.55 + .45 * l.d); skyLantern(x, y, s, a, tm, l.ph); });
    // hanging lanterns under the blossom branch
    hang.forEach(([hx, hy, k], i) => { const x = X(hx) + Math.sin(tm * .8 + i) * 4 * S2, y = Y(hy); g.strokeStyle = 'rgba(60,30,20,.9)'; g.lineWidth = 2 * S2; g.beginPath(); g.moveTo(x, y - 60 * S2 * k); g.lineTo(x, y - 26 * S2 * k); g.stroke(); skyLantern(x, y, 26 * S2 * k, 1, tm, i); g.fillStyle = 'rgba(200,40,40,.9)'; g.fillRect(x - 3 * S2, y + 22 * S2 * k, 6 * S2, 26 * S2 * k); });
    // long boats with candles
    boats.forEach(b => { b.x += b.sp * b.dir * dt; if (b.x > 1.15) b.x = -.15; if (b.x < -.15) b.x = 1.15; const x = X(b.x), y = Y(b.y), w = 70 * S2;
      g.fillStyle = '#0a0610'; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + 14 * S2, x + w, y - 6 * S2); g.lineTo(x + w * .85, y + 4 * S2); g.quadraticCurveTo(x, y + 18 * S2, x - w * .9, y + 6 * S2); g.fill();
      for (let k = -2; k <= 2; k++) { const cx = x + k * 22 * S2, cy = y - 2 * S2, gl = g.createRadialGradient(cx, cy, 0, cx, cy, 16 * S2); gl.addColorStop(0, 'rgba(255,200,110,.7)'); gl.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gl; g.fillRect(cx - 16 * S2, cy - 16 * S2, 32 * S2, 32 * S2); g.fillStyle = '#ffe2a0'; g.fillRect(cx - 2 * S2, cy - 6 * S2, 4 * S2, 6 * S2); } });
    // river lanterns with words
    L.slice().sort((a, b) => a.y - b.y).forEach(l => { if (l.delay > 0) { l.delay -= dt; return; } l.x += .012 * dt * 2.2; if (l.x > 1.3) l.x = -.3;
      const sc = .7 + (l.y - .6) * 1.4, x = X(l.x), y = Y(l.y) + Math.sin(tm * 1.2 + l.ph) * 3 * S2, s = 26 * S2 * sc, fl = .85 + .15 * Math.sin(tm * 8 + l.ph);
      const rf = g.createLinearGradient(x, y, x, y + s * 4); rf.addColorStop(0, `rgba(255,190,100,${.35 * fl})`); rf.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = rf; g.fillRect(x - s * .5, y + s * .5, s, s * 4);
      const gl = g.createRadialGradient(x, y, 0, x, y, s * 3); gl.addColorStop(0, `rgba(255,190,110,${.45 * fl})`); gl.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gl; g.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
      g.fillStyle = `hsl(${l.hue},55%,30%)`; g.beginPath(); g.ellipse(x, y + s * .55, s * 1.05, s * .3, 0, 0, 7); g.fill();
      g.fillStyle = `hsl(${l.hue},85%,72%)`; g.beginPath(); g.roundRect(x - s * .5, y - s * .7, s, s * 1.2, s * .2); g.fill(); g.fillStyle = `rgba(255,248,220,${fl})`; g.beginPath(); g.roundRect(x - s * .3, y - s * .45, s * .6, s * .75, s * .15); g.fill();
      word(l.o.q, x, y + s * 1.7, 30 + sc * 8, DR ? .35 : .95, false); });
    // a new word: launches from the near bank as a big sky lantern and rises into the night
    for (let i = FL.length - 1; i >= 0; i--) { const f = FL[i]; f.t += dt; const k = Math.min(1, f.t / 14), e = 1 - Math.pow(1 - k, 2); if (f.t > 16) { FL.splice(i, 1); continue; }
      const x = X(f.x + Math.sin(f.t * .6) * .02), y = Y(.93 - e * .8), s = (64 - e * 34) * S2, a = f.t > 14 ? 1 - (f.t - 14) / 2 : 1; skyLantern(x, y, s, a, tm, f.ph); word(f.o.q, x, y + s * 1.6, 54 - e * 14, a); }
    // someone is writing at the kiosk right now: a lantern on the water fills in letter by letter
    if (DR && DR.text) { const x = X(.5), y = Y(.8) + Math.sin(tm) * 4 * S2, s = 50 * S2; skyLantern(x, y, s, .7 + .3 * Math.sin(tm * 3), tm, 0); word(DR.text, x, y + s * 1.8, 62);
      g.textAlign = 'center'; g.font = `${22 * S2}px "Atkinson Hyperlegible"`; g.fillStyle = 'rgba(255,225,180,.85)'; g.fillText('someone is writing a kind word…', x, y - s * 1.4); }
    g.textAlign = 'center'; g.font = `700 ${19 * S2}px "Atkinson Hyperlegible"`; g.fillStyle = 'rgba(255,225,190,.6)'; g.fillText('LANTERN RIVER  ·  EVERY KIND WORD LEFT TONIGHT', Wd / 2 + 120 * S2, 40 * S2);
    requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  return { add, draft: d => { DR = d && d.text && d.text.trim() ? d : null; } };
}
function startFloor(kind) {
  document.body.classList.add('floor');
  document.body.insertAdjacentHTML('beforeend', `<div id="floorbox"></div>`);
  const box = $('#floorbox');
  // every new home brings its food to the table and its kind word to the river; a floor that joins late gets the saved ones
  const seenF = new Set(loadAdded().map(o => o.id));
  if (kind === 'table' || kind === 'pool1') { const T = mountGarden(box);   // the second pool: every visitor's crystal grows in the Light Garden
    bus.on(m => {
      if (m.type === 'add' && m.o && !seenF.has(m.o.id)) { seenF.add(m.o.id); T.add(m.o); sfx('connect', .6); window.__floorGot = (window.__floorGot || 0) + 1; }
      if (m.type === 'sync') m.homes.forEach(o => { if (o && o.id && !seenF.has(o.id)) { seenF.add(o.id); T.quiet(o); } }); }); }
  else { const Rv = mountRiver(box);
    bus.on(m => { if (m.type === 'draft') Rv.draft(m.d); if (m.type === 'lantern' && !seenF.has('L' + m.id)) { seenF.add('L' + m.id); if (!seenF.has(m.id)) Rv.add({ q: m.q, hue: m.hue }, true); }
      if (m.type === 'add' && m.o && m.o.q && !seenF.has(m.o.id)) { seenF.add(m.o.id); seenF.add('L' + m.o.id); Rv.add({ q: m.o.q, hue: m.o.hue }, true); sfx('lantern') || chime(m.o.hue || 200); window.__floorGot = (window.__floorGot || 0) + 1; }
      if (m.type === 'sync') m.homes.slice(-14).forEach(o => { if (o && o.q && !seenF.has(o.id)) { seenF.add(o.id); Rv.add({ q: o.q, hue: o.hue }); } }); }); }
}


/* =========================== BOOT =========================== */
function v4boot() {
  if (FLOOR_MODE) { startFloor(TYPE4); return; }
  restoreAdded();
  if (['view', 'wall'].includes(TYPE4)) { document.body.classList.add('wallonly', 'v4wall'); setTimeout(resize, 50); startWallBuild(); wallWalkers(); }
  else startStation();
  if (!IS_STATION) bus.on(m => {
    if (m.type === 'world' && m.v === 2 && STYLES[m.w] && m.w !== curStyle) switchWorld(m.w, 'remote');
    if (m.type === 'cam' && m.q) { pqTarget.fromArray(m.q); camP.fromArray(m.p); camL.fromArray(m.l); camU.fromArray(m.u); camF = m.f || 32; pqT = performance.now();
      if (!!m.cl !== camCl) { camCl = !!m.cl; closeLook(camCl); } if (typeof m.ppl === 'boolean' && m.ppl !== PEOPLE_ON) { PEOPLE_ON = m.ppl; if (lifeG) lifeG.visible = PEOPLE_ON; } }
    if (m.type === 'look') { if (performance.now() - lastArrival < 9000) return;
      if (m.you && WALLGHOST) { focusOn(WALLGHOST); return; }
      if (!m.d) { if (!WALLGHOST) idle(); return; }
      const v = V3().fromArray(m.d); let best = null, ba = 9; S.homes.forEach(h => { if (!h.slot || !h.slot.d) return; const a = h.slot.d.angleTo(v); if (a < ba) { ba = a; best = h; } });
      if (best && ba < .4) { focusOn(best); if (best.human && best.lit > .5 && best.q) showTag(best, 6000); } }
  });
  else { bus.on(m => { if (m.type === 'world' && m.v === 2 && STYLES[m.w] && m.w !== curStyle) switchWorld(m.w, 'remote'); }); setTimeout(() => { try { bus.send({ type: 'hello' }); } catch (_) {} }, 1200); }
  if (!IS_STATION) bus.on(m => { if (m.type === 'hello') { try { bus.send({ type: 'world', v: 2, w: curStyle }); } catch (_) {} } });
  bus.on(m => { if (m.type === 'sync' && !FLOOR_MODE) { let n = 0; m.homes.forEach(o => { if (o && o.id && !S.homes.some(h => h.gid === o.id)) { const h = homeFrom(o, true); if (h) { S.words += h.words; n++; } } }); if (n) S.shownWords = S.words; } if (m.type === 'add' && m.o && !S.homes.some(h => h.gid === m.o.id)) arriveOn(m.o); if (m.type === 'sky' && !IS_STATION) { showConstellation(); caption(`<small>Look up</small><q>Different homes. Same sky.</q><em>— Orion rises over every continent</em>`, 9000); } });
  if (QS4.get('demo') !== '0' && ['view', 'wall'].includes(TYPE4)) setInterval(() => { if (performance.now() - lastArrival > 30000 && !switching && !S.plane && performance.now() - pqT > 10000) demoVisitor(); }, 5000);
}
/* ============ start ============ */
if (!FLOOR_MODE) {
seed(); addVenues(); buildWorld(); resize(); fitPhone(); if (QS4.get('q')) setQuality(+QS4.get('q'));
(function seedLinks() { const pairs = []; for (const a of S.homes) for (const b of S.homes) { if (a.id >= b.id || a.d === b.d || a.d === 'mem' || b.d === 'mem') continue; let s = 0; for (const t of a.topics) if (b.topics.has(t)) s++; if (s) pairs.push([s, a, b]); } pairs.sort((x, y) => y[0] - x[0]); const used = new Set(); for (const [, a, b] of pairs) { if (used.has(a) || used.has(b)) continue; addLink(a, b, true); used.add(a); used.add(b); if (S.links.length >= 3) break; } })();
SEED_LINKS = S.links.length;
requestAnimationFrame(loop);
pickCandidates();
setTimeout(makeWelcome, 1200);
setTimeout(() => caption(`<small>Tonight at NODE</small><q>Every light on this little world was switched on by a person.</q><em>— each one left a kind word for the world</em>`, 6500), 1500);

}

v4boot();
function youScreen() {   // test hook: where your house is on screen (centre and size, in % of the world view)
  const h = S.you; if (!h || !h.mesh || !h.slot) return null; const sc = h.mesh.scale.x || 1, up = h.slot.d;
  const g = planetG.localToWorld(up.clone().multiplyScalar(surfR(up))), t = planetG.localToWorld(up.clone().multiplyScalar(surfR(up) + 1.25 * sc));
  const a = g.clone().project(camera), b = t.clone().project(camera), r = canvas.getBoundingClientRect();
  houseTopScreen(h); let hp = Math.abs(b.y - a.y) / 2;   // size from the house's real outline when known
  if (h._lb) { let y0 = 9, y1 = -9, x0 = 9, x1 = -9; const L = h._lb; for (const x of [L.min.x, L.max.x]) for (const y of [L.min.y, L.max.y]) for (const z of [L.min.z, L.max.z]) { const q = _hc.set(x, y, z).applyMatrix4(h.mesh.matrixWorld).project(camera); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); } hp = Math.max(hp, (y1 - y0) / 2, (x1 - x0) / 2 * r.width / r.height); }
  return { cx: +((a.x + b.x) / 2).toFixed(2), cy: +((a.y + b.y) / 2).toFixed(2), hPct: Math.round(hp * 100), dist: +camera.position.distanceTo(g).toFixed(1), viewW: Math.round(r.width), viewH: Math.round(r.height) };
}
window.E2 = { PERF, llDir: (a, b) => llDir(a, b), landF: d => landF(d), FEST, setQuality, ROAD, WK, edgeDirs, youScreen, get LIFE() { return LIFE; }, get slotsAll() { return allSlots(); } };

// every button tap on the kiosk makes a soft sound
let tapSentT = 0;
addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button,.b,[role=button],.opt,.chip'); if (!b || b.disabled) return; sfx('tap', .6);
  if (IS_STATION && performance.now() - tapSentT > 120) { tapSentT = performance.now(); try { bus.send({ type: 'tap', big: b.id === 'nx' || b.classList.contains('red') }); } catch (_) {} } }, true);
// the projector hears the kiosk: every touch, every change to the house, every move of the camera makes its sound on the wall too
if (['view', 'wall'].includes(TYPE4)) { let lastD = ''; bus.on(m => {
  if (m.type === 'tap') sfx('tap', m.big ? 1 : .8);
  if (m.type === 'draft' && m.d) { const k = [m.d.cont, m.d.style, m.d.hue, m.d.light, m.d.pet, m.d.dish].join(); if (k !== lastD) { if (lastD && lastD.split(',')[0] === String(m.d.cont)) sfx('connect', .45); lastD = k; } }
  if (m.type === 'draft' && !m.d) lastD = '';
  if (m.type === 'look' && m.d) sfx('lantern', .35);
  if (m.type === 'add' && m.o && !m.o.demo) sfx('sent', .8);
}); }
