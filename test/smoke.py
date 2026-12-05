# Smoke test: opens the big wall + the controller side by side and walks the whole visitor flow.
# Run: npm start  (in another terminal), then: python3 test/smoke.py   (needs: pip install playwright && playwright install chromium)
# Uses the real GPU (Metal on a Mac) so animation runs at normal speed; SWIFT=1 forces the slow software renderer.
# Screenshots land in test/shots/. Look at them — the bugs that matter here are visual.
import asyncio
from playwright.async_api import async_playwright
import os; os.makedirs('test/shots', exist_ok=True)
BASE=os.environ.get('BASE','http://localhost:8780')
async def main():
    async with async_playwright() as p:
        b = await (p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']) if os.environ.get('SWIFT') else p.chromium.launch(channel='chromium', args=['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']))
        ctx=await b.new_context(viewport={'width':1400,'height':800}); ctx.set_default_timeout(180000); ctx.set_default_navigation_timeout(180000); errs=[]
        wall=await ctx.new_page(); await wall.set_viewport_size({'width':1920,'height':480})
        wall.on('pageerror', lambda e: errs.append('W:'+str(e)[:250]))
        await wall.goto(BASE+'/index.html?type=view&demo=0')
        st=await ctx.new_page(); st.on('pageerror', lambda e: errs.append('S:'+str(e)[:250]))
        await st.goto(BASE+'/index.html'); await st.wait_for_timeout(6000)
        await st.screenshot(path='test/shots/n_start.png'); await wall.screenshot(path='test/shots/n_wall0.png')
        await st.click('#go'); await st.click('.ct[data-k="SA"]'); await st.wait_for_timeout(900); await st.screenshot(path='test/shots/n_drop.png')
        await st.wait_for_timeout(5000); await st.screenshot(path='test/shots/n_landed.png'); await wall.screenshot(path='test/shots/n_wall1.png')
        await st.click('#nx'); await st.click('#hs .opt >> nth=2'); await st.wait_for_timeout(4000); await st.screenshot(path='test/shots/n_style.png')
        await st.click('#nx'); await st.click('#lt .opt >> nth=0'); await st.click('#pt .opt >> nth=2'); await st.click('#nx'); await st.click('#stbody .chips .chip >> nth=1'); await st.click('#nx'); await st.wait_for_timeout(3000)
        await st.click('#lookgo'); await st.wait_for_timeout(5000); await st.screenshot(path='test/shots/n_angled.png')
        await st.click('.vb[data-a=top]'); await st.wait_for_timeout(5000); await st.screenshot(path='test/shots/n_top.png')
        await st.click('.vb[data-a=side]'); await st.wait_for_timeout(5000); await st.screenshot(path='test/shots/n_side.png')
        await st.click('.vb[data-a=street]'); await st.wait_for_timeout(5000); await st.screenshot(path='test/shots/n_street.png')
        await st.click('.vb[data-a=ride]'); await st.wait_for_timeout(6000); await st.screenshot(path='test/shots/n_ride.png')
        print(errs[:10]); await b.close()
asyncio.run(main())
