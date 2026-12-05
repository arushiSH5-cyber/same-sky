# Projector performance: frame times on the wall at 1920x480, 3840x960 and the real 8640x2160, with the fps counter on.
# Then a slow software-GPU run to prove auto-quality steps down without breaking the picture.
# Run with the server on: python3 test/perf.py
import asyncio, os, json
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8780')
GPU = dict(channel='chromium', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
SW = dict(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
MEASURE = '''()=>new Promise(res=>{const t=[];let l=performance.now();function f(n){t.push(n-l);l=n;if(t.length<180)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);const avg=t.reduce((a,b)=>a+b)/t.length;res({avg_ms:+avg.toFixed(1),p50_ms:+t[90].toFixed(1),p95_ms:+t[171].toFixed(1),fps:Math.round(1000/avg),level:E2.PERF.level,render:Math.round(innerWidth*E2.PERF.pr)+'x'+Math.round(innerHeight*E2.PERF.pr)})}}requestAnimationFrame(f)})'''
async def run(p, kw, w, h, q, tag, wait=8000):
    b = await p.chromium.launch(**kw); pg = await b.new_page(viewport={'width': w, 'height': h}); pg.set_default_timeout(300000)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await pg.goto(f'{BASE}/?type=view&demo=0&fps=1{q}'); await pg.wait_for_timeout(wait)
    r = await pg.evaluate(MEASURE); r['errors'] = errs
    await pg.screenshot(path=f'test/shots/perf_{tag}.png'); await b.close(); return r
async def main():
    async with async_playwright() as p:
        for w, h in ((1920, 480), (3840, 960), (8640, 2160)):
            print(f'GPU {w}x{h} full quality (auto off):', json.dumps(await run(p, GPU, w, h, '&auto=0', f'{w}_full')))
            print(f'GPU {w}x{h} auto quality          :', json.dumps(await run(p, GPU, w, h, '', f'{w}_auto', 12000)))
        for q in (1, 3, 5): print(f'GPU 3840x960 forced quality {q}  :', json.dumps(await run(p, GPU, 3840, 960, f'&auto=0&q={q}', f'q{q}')))
        b = await p.chromium.launch(**SW); pg = await b.new_page(viewport={'width': 1920, 'height': 480}); pg.set_default_timeout(300000)
        await pg.goto(f'{BASE}/?type=view&demo=0&fps=1'); await pg.wait_for_timeout(60000)
        print('software GPU, auto quality: steps =', await pg.evaluate('()=>JSON.stringify(E2.PERF.log)'), 'now level', await pg.evaluate('()=>E2.PERF.level'))
        await pg.screenshot(path='test/shots/perf_software_auto.png'); await b.close()
asyncio.run(main())
