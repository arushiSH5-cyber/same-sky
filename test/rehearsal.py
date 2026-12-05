# Show-night rehearsal: 15 visitors in a row on the controller (wall + controller in two separate browsers, like two computers).
# Each picks a random continent, house, colour, lights, pet, food and kind word, then "Next person". Some only explore.
# Wall screenshot after every 5 visitors. Checks: every home reaches the wall, no page errors, memory, fps, free spots.
# Starts its own server on port 8782 with a throwaway data folder, so your real saved homes are untouched.
# Run: python3 test/rehearsal.py
import asyncio, os, random, subprocess, tempfile, time, json, urllib.request
from playwright.async_api import async_playwright
os.makedirs('test/shots', exist_ok=True)
PORT = 8782; BASE = f'http://localhost:{PORT}'; DATA = tempfile.mkdtemp()
WORDS = ['You are welcome at my table.', 'Call your grandmother this week.', 'Someone out there is rooting for you.', 'Share the last bite.',
         'Your laugh makes rooms warmer.', 'Be gentle with yourself today.', 'Leave the porch light on.', 'Dance badly, dance often.',
         'Ask the new kid to sit with you.', 'Water the plants and the people.', 'Say thank you to the bus driver.', 'Hold the door, hold the hand.']
CONTS = ['NA', 'SA', 'EU', 'AF', 'AS', 'OC', 'AN']
EXPLORE_ONLY = {3, 8, 12}
ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc']
STATS = '''()=>{try{gc()}catch(_){} return {heapMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(1), fps:E2.PERF.fps, level:E2.PERF.level,
  homes:E.S.homes.length, visitorHomes:E.S.homes.filter(h=>h.gid&&!String(h.gid).startsWith('demo')).length, free:E2.slotsAll.filter(s=>!s.used).length,
  nodes:document.getElementsByTagName('*').length}}'''
async def pick(pg, sel):
    n = await pg.locator(sel).count(); await pg.locator(sel).nth(random.randrange(n)).click()
async def main():
    random.seed(7)
    srv = subprocess.Popen(['node', 'server.mjs'], env={**os.environ, 'PORT': str(PORT), 'SAMESKY_DATA': DATA}, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    for _ in range(50):
        try: urllib.request.urlopen(BASE + '/health'); break
        except Exception: time.sleep(.2)
    errs = []; rows = []; missing = []
    async with async_playwright() as p:
        bw = await p.chromium.launch(channel='chromium', args=ARGS); bs = await p.chromium.launch(channel='chromium', args=ARGS)
        wall = await (await bw.new_context(viewport={'width': 1920, 'height': 480})).new_page()
        st = await (await bs.new_context(viewport={'width': 1400, 'height': 800})).new_page()
        for pg, n in ((wall, 'WALL'), (st, 'CONTROLLER')):
            pg.set_default_timeout(60000); pg.on('pageerror', lambda e, n=n: errs.append(f'{n}: {str(e)[:200]}'))
            pg.on('console', lambda m, n=n: m.type == 'error' and errs.append(f'{n} console: {m.text[:200]}'))
        await wall.goto(BASE + '/?type=view&fps=1'); await st.goto(BASE + '/')
        await wall.wait_for_function("document.documentElement.dataset.relay==='on'"); await st.wait_for_function("document.documentElement.dataset.relay==='on'")
        await wall.wait_for_timeout(4000)
        start = {'wall': await wall.evaluate(STATS), 'controller': await st.evaluate(STATS)}; print('start', json.dumps(start))
        t0 = time.time()
        for v in range(1, 16):
            tv = time.time()
            if v in EXPLORE_ONLY:
                await st.click('#walk0'); await st.wait_for_timeout(1000)
                await st.evaluate('()=>{E2.WK.keys.up=true}'); await st.wait_for_timeout(4000); await st.evaluate('()=>{E2.WK.keys.up=false}')
                await st.click('#wexit'); await st.wait_for_timeout(1500); kind = 'explored only'
            else:
                c = random.choice(CONTS)
                await st.click('#go'); await st.click(f'.ct[data-k="{c}"]'); await st.wait_for_timeout(2600)
                await st.click('#nx'); await pick(st, '#hs .opt'); await pick(st, '.sw button'); await st.wait_for_timeout(600)
                await st.click('#nx'); await pick(st, '#lt .opt'); await pick(st, '#pt .opt'); await pick(st, '#ds .opt'); await st.wait_for_timeout(500)
                await st.click('#nx'); w = random.choice(WORDS)
                await st.fill('#tx', w); await st.evaluate("()=>document.querySelector('#tx').oninput()")
                await st.click('#nx'); await st.wait_for_timeout(1200)
                gid = await st.evaluate('()=>E.S.you&&E.S.you.gid')
                await st.wait_for_timeout(5500)
                ok = await wall.evaluate(f"()=>E.S.homes.some(h=>h.gid==='{gid}')")
                if not ok: missing.append((v, gid))
                await st.click('#nx')   # Next person
                await st.wait_for_timeout(1200); kind = f'built in {c}: “{w}” → on wall: {"yes" if ok else "NO"}'
            ws = await wall.evaluate(STATS); cs = await st.evaluate(STATS)
            rows.append({'visitor': v, 'what': kind, 'secs': round(time.time() - tv, 1), 'wall': ws, 'controller': cs})
            print(f'{v:2d}. {kind} | wall {ws["fps"]}fps heap {ws["heapMB"]}MB homes {ws["homes"]} free {ws["free"]} | controller heap {cs["heapMB"]}MB free {cs["free"]}')
            if v % 5 == 0: await wall.screenshot(path=f'test/shots/rehearsal_wall_after_{v}.png'); await st.screenshot(path=f'test/shots/rehearsal_controller_after_{v}.png')
        saved = json.loads(urllib.request.urlopen(BASE + '/homes.json').read())
        end = rows[-1]
        print('\n=== rehearsal summary ===')
        print('homes saved on server:', len(saved), '(expected', 15 - len(EXPLORE_ONLY), ')')
        print('missing on wall:', missing or 'none')
        print('page errors:', errs or 'none')
        print('wall heap MB start→end:', start['wall']['heapMB'], '→', end['wall']['heapMB'], '| controller:', start['controller']['heapMB'], '→', end['controller']['heapMB'])
        print('wall DOM nodes start→end:', start['wall']['nodes'], '→', end['wall']['nodes'], '| controller:', start['controller']['nodes'], '→', end['controller']['nodes'])
        print('wall fps per visitor:', [r['wall']['fps'] for r in rows], 'quality level', end['wall']['level'])
        print('free spots at end: wall', end['wall']['free'], 'controller', end['controller']['free'])
        print('total minutes:', round((time.time() - t0) / 60, 1))
        json.dump({'start': start, 'rows': rows, 'errors': errs, 'missing': missing}, open('test/shots/rehearsal.json', 'w'), indent=1)
        await bw.close(); await bs.close()
    srv.terminate()
asyncio.run(main())
