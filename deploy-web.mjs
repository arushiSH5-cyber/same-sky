// Publish the show website to Cloudflare Pages: the page and its sync relay on ONE neutral address (<project>.pages.dev).
//   node deploy-web.mjs            (needs: npx wrangler login, and the same-sky-relay Worker deployed from relay/)
// The page talks to /bus on its own address, so no other address is baked in.
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, cpSync, writeFileSync } from 'node:fs';
const PROJECT = process.env.CF_PROJECT || 'same-sky-relay';   // existing Pages project: neutral address, no account name in it
execSync('node build.mjs', { stdio: 'inherit', env: { ...process.env, RELAY_URL: 'same-origin' } });
const out = '.web'; rmSync(out, { recursive: true, force: true }); mkdirSync(out + '/public', { recursive: true });
cpSync('dist/index.html', out + '/public/index.html'); cpSync('relay/pages/functions', out + '/functions', { recursive: true });
writeFileSync(out + '/public/_headers', '/\n  Cache-Control: public, max-age=0, must-revalidate\n/index.html\n  Cache-Control: public, max-age=0, must-revalidate\n');
writeFileSync(out + '/wrangler.toml', `name = "${PROJECT}"\npages_build_output_dir = "./public"\ncompatibility_date = "2025-11-01"\n\n[[durable_objects.bindings]]\nname = "ROOM"\nclass_name = "Room"\nscript_name = "same-sky-relay"\n`);
execSync('npx --yes wrangler@latest pages deploy --branch main --commit-dirty=true', { cwd: out, stdio: 'inherit' });
