# Demo check: all four screens at once, each in its OWN browser (like four computers):
# controller, big wall (4:1), river floor, table floor. One visitor builds a home; every screen must get it.
#   python3 test/demo.py <controller url> <screens url>
#   laptop:  python3 test/demo.py http://localhost:8780/ http://<laptop-ip>:8780/
#   online:  python3 test/demo.py <site>/ <site>/          (uses a throwaway room)
import asyncio, sys, time
from playwright.async_api import async_playwright
CTRL = sys.argv[1].rstrip('/') + '/'; SCR = (sys.argv[2] if len(sys.argv) > 2 else sys.argv[1]).rstrip('/') + '/'
ROOM = '' if ':8780' in CTRL else 'demo' + str(int(time.time()))
Q = lambda extra: '?' + '&'.join(x for x in [extra, f'room={ROOM}' if ROOM else ''] if x)
ARGS = dict(channel='chromium', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
async def main():
    ok = True; errs = []
    async with async_playwright() as p:
        def page(b, w, h): return b.new_page(viewport={'width': w, 'height': h})
        bs = [await p.chromium.launch(**ARGS) for _ in range(4)]
        st, wall, riv, tbl = [await page(b, w, h) for b, (w, h) in zip(bs, [(1400, 800), (1920, 480), (800, 800), (800, 800)])]
        names = {id(st): 'controller', id(wall): 'wall', id(riv): 'river', id(tbl): 'table'}
        for pg in (st, wall, riv, tbl):
            pg.set_default_timeout(90000); n = names[id(pg)]
            pg.on('pageerror', lambda e, n=n: errs.append(f'{n}: {str(e)[:160]}'))
        await st.goto(CTRL + Q('')); await wall.goto(SCR + Q('type=view&demo=0')); await riv.goto(SCR + Q('type=river')); await tbl.goto(SCR + Q('type=table'))
        for pg in (st, wall, riv, tbl):
            await pg.wait_for_function("document.documentElement.dataset.relay==='on'")
        print('1. all 4 screens connected: PASS')
        # the wall follows the kiosk's world
        wk = await st.evaluate("[...document.querySelectorAll('#worldbar button')].map(b=>b.dataset.w).find(k=>k!==E.curStyle)")
        await st.click(f'#worldbar button[data-w="{wk}"]'); await wall.wait_for_timeout(4000)
        r_world = await wall.evaluate('E.curStyle') == wk
        print('1b. wall switches world with the kiosk:', 'PASS' if r_world else 'FAIL'); ok &= r_world
        await st.click('#go'); await st.click('.ct[data-k="AF"]'); await st.wait_for_timeout(2500)
        await st.click('#nx'); await st.click('#hs .opt >> nth=4'); await st.click('.sw button >> nth=3'); await wall.wait_for_timeout(1500)
        g = await wall.evaluate('E.ghost'); ks = await st.evaluate('E.S.you.style')
        r_ghost = bool(g) and g['cont'] == 'AF' and g['style'] == ks
        sd = await st.evaluate('E.S.you.slot.d.toArray()'); wd = await wall.evaluate('E.focusDir')
        r_cam = bool(wd) and sum((a-b)**2 for a, b in zip(sd, wd)) < .05
        print('1c. house being built shows on the wall planet, same style:', 'PASS' if r_ghost else 'FAIL', g)
        print('1d. wall camera on the same spot as the kiosk:', 'PASS' if r_cam else 'FAIL'); ok &= r_ghost and r_cam
        await st.click('#nx'); await st.click('#lt .opt >> nth=3'); await st.click('#pt .opt >> nth=2'); await st.click('#ds .opt >> nth=5')
        await st.click('#nx'); await st.fill('#tx', 'There is always room for one more.'); await st.evaluate("()=>document.querySelector('#tx').oninput()"); await riv.wait_for_timeout(1500); await riv.screenshot(path='test/shots/demo_river_typing.png')
        await st.click('#nx'); await st.wait_for_timeout(1500); gid = await st.evaluate('()=>E.S.you&&E.S.you.gid')
        await wall.wait_for_timeout(5000)
        r_wall = gid in await wall.evaluate("()=>E.S.homes.filter(h=>h.gid).map(h=>h.gid)")
        r_riv = (await riv.evaluate("window.__floorGot||0")) >= 1
        r_tbl = (await tbl.evaluate("window.__floorGot||0")) >= 1
        print('2. new home on the wall:', 'PASS' if r_wall else 'FAIL'); print('3. kind word on the river floor:', 'PASS' if r_riv else 'FAIL')
        print('4. crystal grows in the Light Garden floor:', 'PASS' if r_tbl else 'FAIL')
        ok &= r_wall and r_riv and r_tbl
        for pg in (wall, riv, tbl): await pg.screenshot(path=f'test/shots/demo_{names[id(pg)]}.png')
        await st.wait_for_timeout(3000); await st.click('#tk4')
        await st.wait_for_function("document.querySelector('#take4') && document.querySelector('#take4').dataset.url", timeout=60000)
        print('5. take-home postcard QR:', 'PASS', await st.evaluate("document.querySelector('#take4').dataset.url"))
        await st.screenshot(path='test/shots/demo_controller.png')
        await st.click('#exx, .exclose, #explore .x', timeout=3000) if await st.locator('#exx, .exclose').count() else None
        print('page errors:', errs or 'none'); ok &= not errs
        for b in bs: await b.close()
    print('ALL PASS' if ok else 'SOME FAILED'); raise SystemExit(0 if ok else 1)
asyncio.run(main())
