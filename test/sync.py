# Two-computer sync test. Starts its own server (port 8781, temp data dir), then:
#  1) wall and controller in two SEPARATE browsers (no shared BroadcastChannel/localStorage, like two computers)
#  2) builds a home on the controller and checks it lands on the wall
#  3) opens a brand-new wall browser and checks it gets the saved home from the server
#  4) restarts the server and checks both screens reconnect and still sync
# Run: python3 test/sync.py   (screenshots in test/shots/sync_*.png)
import asyncio, os, subprocess, tempfile, time, json, urllib.request
from playwright.async_api import async_playwright
os.makedirs('test/shots', exist_ok=True)
PORT = 8781; BASE = f'http://localhost:{PORT}'; DATA = tempfile.mkdtemp()
def start():
    p = subprocess.Popen(['node', 'server.mjs'], env={**os.environ, 'PORT': str(PORT), 'SAMESKY_DATA': DATA}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    for _ in range(50):
        try: urllib.request.urlopen(BASE + '/health'); return p
        except Exception: time.sleep(.2)
    raise SystemExit('server did not start')
ARGS = dict(channel='chromium', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']) if not os.environ.get('SWIFT') else dict(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
gids = "()=>E.S.homes.filter(h=>h.gid).map(h=>h.gid)"
async def build(st, word):
    await st.click('#go'); await st.click('.ct[data-k="AF"]'); await st.wait_for_timeout(2500)
    await st.click('#nx'); await st.click('#hs .opt >> nth=5'); await st.wait_for_timeout(800)
    await st.click('#nx'); await st.click('#lt .opt >> nth=1'); await st.click('#pt .opt >> nth=1'); await st.click('#nx')
    await st.fill('#tx', word); await st.evaluate("()=>{const t=document.querySelector('#tx'); t.oninput && t.oninput()}")
    await st.click('#nx'); await st.wait_for_timeout(1500)
    return await st.evaluate("()=>E.S.you && E.S.you.gid")
async def main():
    ok = True; srv = start(); errs = []
    async with async_playwright() as p:
        bw = await p.chromium.launch(**ARGS); bs = await p.chromium.launch(**ARGS)
        wall = await (await bw.new_context(viewport={'width': 1920, 'height': 480})).new_page()
        st = await (await bs.new_context(viewport={'width': 1400, 'height': 800})).new_page()
        for pg, n in ((wall, 'W'), (st, 'S')): pg.set_default_timeout(120000); pg.on('pageerror', lambda e, n=n: errs.append(n + ':' + str(e)[:200]))
        await wall.goto(BASE + '/?type=view&demo=0'); await st.goto(BASE + '/')
        await wall.wait_for_function("document.documentElement.dataset.relay==='on'"); await st.wait_for_function("document.documentElement.dataset.relay==='on'")
        before = await wall.evaluate(gids)
        gid = await build(st, 'Leave the porch light on for a stranger.')
        await wall.wait_for_timeout(5000); after = await wall.evaluate(gids)
        r1 = gid and gid in after and gid not in before
        print('1. controller -> wall (separate browsers):', 'PASS' if r1 else 'FAIL', gid); ok &= bool(r1)
        await wall.screenshot(path='test/shots/sync_wall_after_add.png'); await st.screenshot(path='test/shots/sync_controller.png')
        saved = json.loads(urllib.request.urlopen(BASE + '/homes.json').read())
        r2 = any(h['id'] == gid for h in saved); print('2. saved on server:', 'PASS' if r2 else 'FAIL', len(saved), 'homes'); ok &= r2
        b3 = await p.chromium.launch(**ARGS); w2 = await (await b3.new_context(viewport={'width': 1920, 'height': 480})).new_page(); w2.set_default_timeout(120000)
        await w2.goto(BASE + '/?type=view&demo=0'); await w2.wait_for_function("document.documentElement.dataset.relay==='on'"); await w2.wait_for_timeout(1500)
        r3 = gid in await w2.evaluate(gids); print('3. brand-new wall gets saved homes:', 'PASS' if r3 else 'FAIL'); ok &= r3
        await w2.screenshot(path='test/shots/sync_new_wall.png'); await b3.close()
        srv.terminate(); srv.wait(); await wall.wait_for_function("document.documentElement.dataset.relay==='off'")
        print('   server stopped, wall shows relay off; restarting…'); srv = start()
        await wall.wait_for_function("document.documentElement.dataset.relay==='on'", timeout=30000); await st.wait_for_function("document.documentElement.dataset.relay==='on'", timeout=30000)
        await st.click('#nx')  # Next person
        await st.wait_for_timeout(1500)
        gid2 = await build(st, 'Share the last dumpling.')
        await wall.wait_for_timeout(5000); r4 = gid2 in await wall.evaluate(gids)
        print('4. after server restart, auto-reconnect + sync:', 'PASS' if r4 else 'FAIL', gid2); ok &= r4
        await wall.screenshot(path='test/shots/sync_wall_after_restart.png')
        print('page errors:', errs[:5]); ok &= not errs
        await bw.close(); await bs.close()
    srv.terminate(); print('ALL PASS' if ok else 'SOME FAILED'); raise SystemExit(0 if ok else 1)
asyncio.run(main())
