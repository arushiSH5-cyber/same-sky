// Build: bundles src/app.js (+ three.js from vendor/) and the fonts (vendor/fonts) into ONE self-contained HTML file → dist/index.html
// Nothing is loaded from the internet at show time.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/app.js'], bundle: true, format: 'iife', minify: !process.argv.includes('--dev'), write: false, alias: { three: './vendor/three.module.js' }, logLevel: 'warning' });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script').replace('__BUILD__', new Date().toISOString().slice(5, 16).replace('T', ' '));
const fonts = readFileSync('vendor/fonts/fonts.css', 'utf8').replace(/url\(([^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync('vendor/fonts/' + f).toString('base64')})`);
// cloud relay for the online link (GitHub Pages): RELAY_URL env, or relay/relay-url.txt. The laptop server always wins over it.
let cloud = process.env.RELAY_URL || ''; try { if (!cloud) cloud = readFileSync('relay/relay-url.txt', 'utf8').trim(); } catch {}
import { readdirSync } from 'node:fs';
const sfx = {}; try { for (const f of readdirSync('vendor/sounds')) if (f.endsWith('.mp3')) sfx[f.slice(0, -4)] = readFileSync('vendor/sounds/' + f).toString('base64'); } catch {}
const sfxTag = `<script>window.SAMESKY_SFX=${JSON.stringify(sfx)}</script>`;
const cloudTag = cloud ? `<script>window.SAMESKY_CLOUD=${JSON.stringify(cloud)}</script>` : '';
const html = readFileSync('src/template.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*BUNDLE*/', () => js).replace('</head>', () => sfxTag + cloudTag + '</head>');
if (/https?:\/\/fonts\.g/.test(html)) throw new Error('a Google Fonts link is still in the page');
mkdirSync('dist', { recursive: true }); writeFileSync('dist/index.html', html);
console.log('built dist/index.html', (html.length / 1024 | 0) + ' KB' + (cloud ? ' · cloud relay ' + cloud : ''));
