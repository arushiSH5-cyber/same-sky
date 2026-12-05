# Take-home postcard + live sync on the published site.
#   python3 test/postcard.py <site url>
# Builds a home on the controller (separate browser from the wall), opens the postcard, checks the QR link
# works on a "phone" (a third browser at phone size) and that the image loads. Screenshots in test/shots/.
import asyncio, sys, time, os
from playwright.async_api import async_playwright
SITE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8780/').rstrip('/') + '/'
ROOM = 'test' + str(int(time.time()))
ARGS = dict(channel='chromium', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
async def main():
    ok = True; errs = []
    async with async_playwright() as p:
        bw = await p.chromium.launch(**ARGS); bs = await p.chromium.launch(**ARGS)
        wall = await (await bw.new_context(viewport={'width': 1920, 'height': 480})).new_page()
        st = await (await bs.new_context(viewport={'width': 1400, 'height': 800})).new_page()
        for pg, n in ((wall, 'W'), (st, 'S')): pg.set_default_timeout(90000); pg.on('pageerror', lambda e, n=n: errs.append(n + ':' + str(e)[:200]))
        await wall.goto(f'{SITE}?type=view&demo=0&room={ROOM}'); await st.goto(f'{SITE}?room={ROOM}')
        await wall.wait_for_function("document.documentElement.dataset.relay==='on'"); await st.wait_for_function("document.documentElement.dataset.relay==='on'")
        await st.click('#go'); await st.click('.ct[data-k="EU"]'); await st.wait_for_timeout(2500)
        await st.click('#nx'); await st.click('#hs .opt >> nth=7'); await st.click('#nx'); await st.click('#lt .opt >> nth=1'); await st.click('#nx')
        await st.fill('#tx', 'Save a seat for someone new.'); await st.evaluate("()=>document.querySelector('#tx').oninput()"); await st.click('#nx')
        await st.wait_for_timeout(1500); gid = await st.evaluate('()=>E.S.you&&E.S.you.gid'); await wall.wait_for_timeout(4000)
        r1 = gid in await wall.evaluate("()=>E.S.homes.filter(h=>h.gid).map(h=>h.gid)"); ok &= r1; print('1. home reached the wall (live):', 'PASS' if r1 else 'FAIL')
        await st.wait_for_timeout(4000); await st.click('#tk4')
        await st.wait_for_function("document.querySelector('#take4') && document.querySelector('#take4').dataset.url", timeout=60000)
        url = await st.evaluate("document.querySelector('#take4').dataset.url"); qr = await st.evaluate("!!document.querySelector('#take4 .qr svg')")
        print('2. postcard uploaded, QR shown:', 'PASS' if url and qr else 'FAIL', url); ok &= bool(url and qr)
        await st.screenshot(path='test/shots/postcard_controller.png')
        ph = await (await bs.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)).new_page()
        resp = await ph.goto(url); await ph.wait_for_timeout(1500)
        size = await ph.evaluate("(()=>{const i=document.querySelector('img');return i&&i.complete?i.naturalWidth+'x'+i.naturalHeight:''})()")
        r3 = resp.ok and size.startswith('1200'); ok &= r3; print('3. phone opens the postcard:', 'PASS' if r3 else 'FAIL', resp.status, size)
        await ph.screenshot(path='test/shots/postcard_phone.png', full_page=True)
        print('page errors:', errs or 'none'); ok &= not errs
        await bw.close(); await bs.close()
    print('ALL PASS' if ok else 'SOME FAILED'); raise SystemExit(0 if ok else 1)
asyncio.run(main())
