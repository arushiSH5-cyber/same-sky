# Online-link sync test: the page on a static host (GitHub Pages, or a local copy) + the Cloudflare relay.
# Wall and controller in two SEPARATE browsers, a fresh room each run so the show room is untouched.
#   python3 test/sync_cloud.py https://arushish5-cyber.github.io/same-sky/ https://same-sky-relay.<you>.workers.dev
import asyncio, sys, time, json, urllib.request, os
from playwright.async_api import async_playwright
PAGE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8790/'
RELAY = (sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8787').rstrip('/')
ROOM = 'test' + str(int(time.time())); SEP = '&' if '?' in PAGE else '?'
ARGS = dict(channel='chromium', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
gids = "()=>E.S.homes.filter(h=>h.gid).map(h=>h.gid)"
async def main():
    ok = True; errs = []
    async with async_playwright() as p:
        bw = await p.chromium.launch(**ARGS); bs = await p.chromium.launch(**ARGS)
        wall = await (await bw.new_context(viewport={'width': 1920, 'height': 480})).new_page()
        st = await (await bs.new_context(viewport={'width': 1400, 'height': 800})).new_page()
        for pg, n in ((wall, 'W'), (st, 'S')): pg.set_default_timeout(90000); pg.on('pageerror', lambda e, n=n: errs.append(n + ':' + str(e)[:200]))
        await wall.goto(f'{PAGE}{SEP}type=view&demo=0&room={ROOM}'); await st.goto(f'{PAGE}{SEP}room={ROOM}')
        await wall.wait_for_function("document.documentElement.dataset.relay==='on'"); await st.wait_for_function("document.documentElement.dataset.relay==='on'")
        print('both screens connected to the relay, room', ROOM)
        await st.click('#go'); await st.click('.ct[data-k="OC"]'); await st.wait_for_timeout(2500)
        await st.click('#nx'); await st.click('#hs .opt >> nth=3'); await st.click('#nx'); await st.click('#lt .opt >> nth=2'); await st.click('#nx')
        await st.fill('#tx', 'Wave at the neighbours.'); await st.evaluate("()=>document.querySelector('#tx').oninput()"); await st.click('#nx')
        await st.wait_for_timeout(1500); gid = await st.evaluate('()=>E.S.you&&E.S.you.gid')
        await wall.wait_for_timeout(5000); r1 = gid in await wall.evaluate(gids); ok &= r1
        print('1. controller -> wall through the relay:', 'PASS' if r1 else 'FAIL', gid)
        await wall.screenshot(path='test/shots/cloud_wall.png')
        req = urllib.request.Request(f'{RELAY}/homes.json?room={ROOM}', headers={'User-Agent': 'same-sky-test'})
        saved = json.loads(urllib.request.urlopen(req).read()); r2 = any(h['id'] == gid for h in saved); ok &= r2
        print('2. saved in the relay:', 'PASS' if r2 else 'FAIL', len(saved), 'homes')
        b3 = await p.chromium.launch(**ARGS); w2 = await b3.new_page(viewport={'width': 1920, 'height': 480}); w2.set_default_timeout(90000)
        await w2.goto(f'{PAGE}{SEP}type=view&demo=0&room={ROOM}'); await w2.wait_for_function("document.documentElement.dataset.relay==='on'"); await w2.wait_for_timeout(2000)
        r3 = gid in await w2.evaluate(gids); ok &= r3; print('3. brand-new wall gets saved homes:', 'PASS' if r3 else 'FAIL')
        await b3.close(); print('page errors:', errs or 'none'); ok &= not errs
        await bw.close(); await bs.close()
    print('ALL PASS' if ok else 'SOME FAILED'); raise SystemExit(0 if ok else 1)
asyncio.run(main())
