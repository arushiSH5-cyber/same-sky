Paste this into Claude Code from inside this folder:

---

You're working on **Same Sky**, my interactive 3D art piece for the NODE "Human in the Loop" hackathon. Read `CLAUDE.md` first — it has the venue sizes, my hard rules, the build/test commands and a map of the code. Follow those rules exactly.

Setup: run `npm i`, `npm run build`, `npm run serve`, then `python3 test/smoke.py` (install Playwright if needed) and look at the screenshots in `test/shots/` so you see what I see. Open `?type=view` (big wall, 4:1) and the controller side by side.

How I want you to work:
- Keep everything in one self-contained `dist/index.html` (three.js is bundled). No paid APIs.
- After every change: rebuild, run the smoke test, and actually look at the screenshots on BOTH the wall and the controller. Fix anything ugly before telling me it's done.
- The big wall must stay wide and beautiful and never zoom in. The controller can move closer.
- No emoji anywhere, no names/countries on screen, continents = the standard 7, houses/lights stay neutral illustrations.
- Don't redesign what works (the tiny planet, the 6 worlds, the houses, roads, people, constellations). Improve it.
- Tell me honestly what you tested and what you couldn't.

What I want next: [WRITE YOUR NEXT CHANGES HERE]
