# Walking test: the visitor's walker and the strollers never stand inside a house.
# Run with the server on (npm start): python3 test/walk.py
import asyncio, os
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8780')
CHECK = '''()=>{const out={walkerInside:0,strollerInside:0,samples:0};
 const homes=E.S.homes.filter(h=>h.slot&&h.mesh&&h.mesh.parent);
 const W=E2.WK; if(W.on){for(const h of homes){if(W.p.angleTo(h.slot.d)<.04*(h.mesh.scale.x||1))out.walkerInside++;}}
 const L=E2.LIFE; if(L) for(const w of L.walkers){const d=w.m.position.clone().normalize(); for(const h of homes){ if(d.angleTo(h.slot.d)<.035*(h.mesh.scale.x||1)) out.strollerInside++; }}
 out.samples=1; return out;}'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chromium', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1400, 'height': 800}); pg.set_default_timeout(120000)
        await pg.goto(BASE + '/'); await pg.wait_for_timeout(2500)
        await pg.click('#walk0'); await pg.wait_for_timeout(1500)
        tot = {'walkerInside': 0, 'strollerInside': 0, 'samples': 0}
        for i in range(120):   # ~24 s of walking with turns
            await pg.evaluate(f"()=>{{E2.WK.keys.up=true; E2.WK.keys.left={'true' if (i//15)%3==1 else 'false'}; E2.WK.keys.right={'true' if (i//15)%3==2 else 'false'};}}")
            await pg.wait_for_timeout(200)
            r = await pg.evaluate(CHECK); [tot.__setitem__(k, tot[k] + r[k]) for k in tot]
            if i == 60: await pg.screenshot(path='test/shots/walk_mid.png')
        await pg.screenshot(path='test/shots/walk_end.png')
        print(tot, 'PASS' if tot['walkerInside'] == 0 and tot['strollerInside'] == 0 else 'FAIL'); await b.close()
asyncio.run(main())
