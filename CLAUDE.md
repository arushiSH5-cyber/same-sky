# Same Sky — project guide for Claude Code

**What it is:** an interactive art piece for the NODE "Human in the Loop" creative hackathon (Track 3 Interactive, Exhibition 2).
A tiny 3D planet where every visitor adds a home, lights it with festival lights, gives it a pet and a dish to share,
and leaves **a kind word for the world**. Then they explore everyone else's homes, walk the roads to festivals,
look at the same constellations, and take a postcard of their home and its neighbours.

Theme: people of every background coming together — different houses, shared food, the same sky.

## The venue (design for THIS, always)
- **Big wall:** projector, **8640×2160 (4:1)**. Shows `?type=view`. It must ALWAYS look beautiful and wide. **The wall never zooms in.**
  When someone is building, a side panel on the wall shows their house big (`startWallBuild`).
- **Controller:** a laptop under the wall. Default URL (no `type`). Side panel on the right (`#st`, width `--stw`), world view on the left.
- **Two LED floor pools, 1600×1600:** `?type=river` (Lantern River) and `?type=table`.
- A line of **100–200 people**, one after another. Each visit should take ~1 minute. Fast, clear questions. Typing OR speaking.
- Screens sync three ways at once: BroadcastChannel `glow-tell-4` + localStorage `gt4-bus`/`gt4-added` (same browser), and a WebSocket relay at `/bus` when the page is served by `server.mjs` (separate computers). The server saves every `add` to `data/homes.json` and sends all saved homes (`sync` message) to any screen that joins. Messages are de-duplicated by `mid`; the socket auto-reconnects; with no server it still works on one machine. `?relay=ws://host:8780/bus` points a page served from elsewhere (e.g. Netlify) at a relay.

## Hard rules from the artist (do not break)
1. **No system emoji anywhere** in the UI or the scene. Everything is a hand-drawn doodle (`doodle(name, size)` SVGs / `doodleTex` for sprites).
2. **Privacy:** no names, no countries on screen. Only "a home in <continent>". No "Mom/Dad/who is this for".
3. **Neutral:** house styles and lights are illustrations, not tied to any culture or country. Nothing should feel like a stereotype.
4. **Standard 7 continents:** North America, South America, Europe, Africa, Asia, Australia, Antarctica (the key is `OC` but the name is Australia).
5. **The AI never writes the displayed words.** Words come from people. (`looksAI()` warns if text sounds machine-written.) No paid APIs. If AI is added: free tiers only (Groq → Gemini → local rules), see `netlify/functions/house.mjs`.
6. **Never ugly close-ups.** Labels fade when the camera is close. Captions/tags must not cover the visitor's own house on the controller.
7. **Build on what exists.** The worlds (Lantern River, Sakura Dusk, Origami Moon, Pastel Paper, Cotton Candy, Cosmic Clay) and the tiny-planet look are loved. Don't reinvent; improve.
8. Things she explicitly removed — do not bring back: translated phrases ("Khana kha liya"), a static dinner plate, "memory lane", "pool 1/pool 2" labels, "scan the code", the ⋯ menu of floor links.

## Build & run
```bash
npm i
npm start              # build + server on port 8780; prints this laptop's IP and the exact URLs for the other computers
npm run fresh          # same, but starts with an empty planet (old homes are kept in data/homes-<time>.json)
                       # controller: http://localhost:8780/   wall: http://<ip>:8780/?type=view   floors: ?type=river  ?type=table
npm run build          # → dist/index.html (ONE self-contained file: three.js and the fonts are inlined, nothing loads from the internet)
```
Tests (need `pip install playwright && python -m playwright install chromium`; they use the Mac's real GPU, `SWIFT=1` forces software):
`test/smoke.py` (full flow, server on 8780) · `test/sync.py` (two separate browsers, own server on 8781) · `test/walk.py` · `test/worlds.py` (build view in all 6 worlds) · `test/perf.py` (frame times) · `test/rehearsal.py` (15 visitors, own server on 8782). Screenshots land in `test/shots/`.
Port 8765 is used by another local app on this Mac, so Same Sky uses 8780.
Performance URL options: `?fps=1` counter, `?q=0..5` start quality, `?auto=0` no auto-lowering, `?maxpx=8` render-size cap in megapixels.
Deploy: `npx netlify-cli deploy --prod --dir dist` (static only: no cross-computer sync there).

**Test like the visitor sees it.** After any change: build, run the smoke test, and LOOK at the screenshots
(wall at 1920×480 to mimic 4:1, controller at 1400×800). Headless Chromium uses SwiftShader and runs ~1 fps,
so all animation is time-based (`S.t`, `dt` capped at 0.05) — slow motion in tests is expected, not a bug.

## Code map (`src/app.js`, ~1900 lines; `src/template.html` = markup + CSS, bundle is injected at `/*BUNDLE*/`)
| Area | Where |
|---|---|
| Mode from URL (`TYPE4`, `FLOOR_MODE`, `IS_STATION`) | top of file, `IS_STATION` near camera section |
| Worlds / styles (colours, fog, bloom, props per world) | `STYLES` |
| Planet: continents `CONT`, land shape `landF`, height `surfR`, home spots `slots` (~210, ~105 free) | "planet math", `makeSlots` |
| State `S`, homes `makeHome`, seeding the world `seed()` | "state" |
| Building a world (terrain, ocean, props, cranes, boats…) | `buildWorld()` |
| Houses: 9 styles `buildStyled` (cottage, dome, stack, round, tiered, stilt, tower, aframe, snow), festival decor `makeDecor`/`decorTick` | after "debug hooks" |
| Visitor homes arriving from the controller | `homeFrom`, `arriveOn` |
| Camera: `updCamera`, `basePos`/`baseLook`, `frontDir` (puts a target at screen centre), `ZF` = controller-only zoom | "camera / controls" |
| Festival places (10, each with a plaza, label, ring+beam when visited) | `FEST`, `buildPlazas` |
| Roads graph (MST over festivals + continents), road meshes, lamp posts; walking mode + D-pad + "take me to" path-finding | `ROAD`, `buildRoads`, `walkStart`, `walkTick`, `walkCamera` |
| People strolling, festival crowds dancing, ponds, motto bubbles; People on/off | `buildLife`, `PEOPLE_ON` |
| Each world's own constellations (always on, in camera space) | `CON_SHAPES`, `WORLD_CONS`, `buildSkyCons` |
| "Same sky" big constellation moment (also shown on wall via bus `sky`) | `showConstellation` |
| Your home: emptiest spot + light beam drop-in | `emptiestSlot`, `dropIn` |
| Look around (Angled/Top/Side/Street view, turn/tilt/zoom/move, Ride along) | `VW`, `viewCamera`, `openLook` |
| Postcard (neighbourhood shot from the real scene + inset of your house) | `neighbourShot`, `drawCard4` |
| 3D house preview (controller panel + wall build panel) | `makePreview` |
| Wall build panel | `startWallBuild` |
| **Controller flow** (steps 0 start/explore → 1 continent → 2 house+colour → 3 lights+pet+food → 4 kind words/mic → 5 lit + explore) | `startStation()` → `render()` |
| Floor screens | `mountTable`, `mountRiver`, `startFloor` |
| Boot | `v4boot()` |

Note: older v3 code (phone flow, voice, finale, walkthrough) is still in the file and partly hidden; the live controller is `startStation`.

## Known issues / next ideas
- Festivals could look more like the artist's Pinterest references (ask her for 2–3 pins per festival).
- Performance on the real projector machine is untested (M4 laptop: 60 fps at 3840×960, ~38–41 fps at 8640×2160 with auto quality). Render size is capped at ~8.3 MP; auto quality steps bloom → walkers → lanterns → pixels.
- Home spots: ~213 total, ~112 free on a fresh planet. Spots never sit on roads. When all are taken, a new visitor's home replaces one of the starter houses (never another visitor's).
