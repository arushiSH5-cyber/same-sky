# Building view in all 6 worlds: the visitor's house must sit big and clear in the middle of the controller's world view.
# Also screenshots the wall in each world. Run with the server on: python3 test/worlds.py [tag]
import asyncio, os, sys
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8780'); TAG = sys.argv[1] if len(sys.argv) > 1 else 'now'
WORLDS = ['lantern', 'sakura', 'origami', 'pastel', 'cotton', 'cosmic']
# where is your house on screen, and how big? (projects the house's bounding box)
PROBE = '()=>E2.youScreen()'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chromium', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
        st = await b.new_page(viewport={'width': 1400, 'height': 800}); st.set_default_timeout(120000)
        await st.goto(BASE + '/'); await st.wait_for_timeout(2000)
        bad = []
        for i, w in enumerate(WORLDS):
            await st.evaluate(f"()=>E.setStyle('{w}')"); await st.wait_for_timeout(2500)
            if i == 0:
                await st.click('#go'); await st.click('.ct[data-k="EU"]'); await st.wait_for_timeout(4000); await st.click('#nx'); await st.click('#hs .opt >> nth=0')
            await st.wait_for_timeout(3500)
            r = await st.evaluate(PROBE); await st.screenshot(path=f'test/shots/build_{w}_{TAG}.png')
            ok = r and abs(r['cx']) < .25 and abs(r['cy']) < .3 and r['hPct'] >= 12
            print(w, r, 'OK' if ok else 'CHECK'); ok or bad.append(w)
        wall = await b.new_page(viewport={'width': 1920, 'height': 480}); wall.set_default_timeout(120000)
        await wall.goto(BASE + '/?type=view&demo=0'); await wall.wait_for_timeout(2000)
        for w in WORLDS:
            await wall.evaluate(f"()=>E.setStyle('{w}')"); await wall.wait_for_timeout(3000); await wall.screenshot(path=f'test/shots/wall_{w}_{TAG}.png')
        print('needs a look:', bad); await b.close()
asyncio.run(main())
