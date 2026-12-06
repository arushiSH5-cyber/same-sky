# Same Sky

**Different homes. Same sky.**

An interactive 3D art piece for **NODE "Human in the Loop"**, Track 3 · Interactive Experiences, Exhibition 2.
Team **Nodes Before Bros**.

![The projector wall the moment a new home lands](docs/img/wall-arrival.jpg)

Same Sky is one tiny shared planet. The AI builds the houses; only people can turn the lights on.
A visitor walks up to the touch kiosk, picks where they're from, a house, its colour, festival lights, a pet and a food
to share, and leaves one kind word for the world. Their home lands on the planet on the big wall with a beam of light,
their word is written live onto a lantern on one floor pool, and a glowing crystal grows for them in the Light Garden on the other.
Then they explore everyone else's homes, walk the roads to the festivals, and leave with a postcard of their home on their phone.

Every light on the planet was switched on by a person. The AI never writes the words on screen.

## Live demo

Open each link on its own screen. They sync live.

| Screen | Link |
|---|---|
| Touch kiosk (controller) | https://same-sky-relay.pages.dev/ |
| Projector wall | https://same-sky-relay.pages.dev/?type=view |
| LED pool 1 · Lantern River | https://same-sky-relay.pages.dev/?type=river |
| LED pool 2 · Light Garden | https://same-sky-relay.pages.dev/?type=table |

To try it on one computer, open the controller in one window and the wall in another, then build a home.
Add `&room=yourname` to every link for a private, empty planet.

## How it uses the room

![Exhibition 2 layout: projector wall, two LED pools, touch kiosk](docs/exhibit.svg)

One self-contained web page drives every screen. Each screen opens the same page with its own `?type=` setting,
and they stay in sync live.

| Screen | Setting | Size | What it shows |
|---|---|---|---|
| Projector wall | `?type=view` | 8,640 × 2,160 · 4:1 | The shared planet. Follows the kiosk live: the same world, the same view, and the visitor's house appearing on the planet as they tap, then its beam of light as it lands and the two homes it connects to |
| LED pool 1 | `?type=river` | 1,600 × 1,600 · 1:1 | Lantern River: the kind word appears on a lantern while the visitor types it, then floats down the river with everyone else's |
| LED pool 2 | `?type=table` | 1,600 × 1,600 · 1:1 | Light Garden: a 3D garden where every visitor grows a glowing crystal in their colour; crystals ring like chimes, and touching the pool rings the nearest one |
| Touch kiosk | no setting | any landscape screen | The controller, where visitors build and explore |
| Second kiosk (optional) | no setting | any landscape screen | The same controller page, for exploring while someone else builds |
| Visitor's phone | QR at the end | phone | Their own take-home postcard |

The wall layout is made for 4:1 (not a stretched 16:9), the pools are drawn for a square, and the wall renders at
60 fps up to 3,840 × 960 on a laptop GPU. At full 8,640 × 2,160 it caps the pixel count and steps quality down smoothly if
the frame rate drops.

## The visitor's journey

| 1. Welcome | 2. Build |
|---|---|
| ![Controller welcome screen](docs/img/controller-welcome.jpg) | ![Picking a house, with "your home" marked on the planet](docs/img/controller-build.jpg) |
| **3. Light it up** | **4. Lit, now explore** |
| ![Festival lights and a pet at the door](docs/img/controller-lights.jpg) | ![Your home is lit; explore everyone's world](docs/img/controller-done.jpg) |

While they build, the wall shows the home taking shape:

![The wall while a home is being built](docs/img/wall-building.jpg)

And the two floor pools get their word and their crystal:

| Lantern River (pool 1) | Light Garden (pool 2) |
|---|---|
| ![Kind words floating as lanterns](docs/img/pool-river.jpg) | ![One glowing crystal for every visitor](docs/img/pool-table.jpg) |

After building, visitors can:
- **Walk the roads** from their door to every festival and home
- **Look around** from the top, the side, street level, or ride along with someone walking
- **Visit homes** and read other people's kind words
- **Festival tour** of every festival on the planet, plus a **Rave** (neon laser tunnel, DJ, sweeping lasers) and an **Open-air concert** (band, spotlights, crowd) for anyone who'd rather dance than celebrate a festival
- **Same sky**: look up at the constellations everyone shares
- **Take a postcard home**: a QR code made for that one postcard opens it on their phone

Six worlds take turns every few minutes (Lantern River, Sakura Dusk, Origami Moon, Pastel Paper, Cotton Candy,
Cosmic Clay), so the room keeps changing all evening.

## How it meets the judging criteria

**Conceptual thinking.** "Human in the Loop" is taken literally: the machine builds every house, but a house stays a
dark lantern until a person gives it a kind word. The planet only lights up because people were there. No names or
countries are shown, only continents and kind words, so strangers meet as neighbours.

**Execution.**
- One self-contained page, built with three.js; no paid APIs.
- Every screen is in sync, and a screen that joins late gets every home made so far.
- Screens reconnect on their own if the network drops.
- Neighbouring houses shrink to make room for a new one, and the glow stays readable on a full planet.
- Tested end to end: all four screens in separate browsers, 15 visitors in a row at 60 fps, a full planet of 139 homes,
  the server restarting mid-show, and 40 screens at once on the online version.

**Interactivity & hardware.**
- The touch kiosk is the visitor's own studio: big touch targets, building step by step, a mic for saying the kind word out loud.
- The projector wall and both LED pools each react to what the visitor makes, in real time.
- The visitor's phone becomes the last screen of the piece, holding their postcard.

## Run it

```bash
npm install
npm run fresh      # build, then start the show server with an empty planet
```

The server prints the address for every screen. Open the controller on the kiosk and `?type=view`, `?type=river`,
`?type=table` on the wall and pools. `npm start` keeps the homes from earlier.

The online version runs the same page on Cloudflare Pages with a small relay for live sync ([relay/](relay/)).
`?room=<name>` opens a separate, empty planet. Venue checklist: [VENUE.md](VENUE.md).

## Tests

Browser tests in [test/](test/) run on Playwright:
- `demo.py`: all four screens in separate browsers
- `sync.py` and `sync_cloud.py`: live sync, laptop and online
- `walk.py`: walkers stay out of houses
- `worlds.py`: your house is clear in all six worlds
- `perf.py`: frame times at wall sizes
- `rehearsal.py`: 15 visitors in a row
- `postcard.py`: take-home postcard
- `load.mjs`: 40 screens at once

## Built with

Sound effects and music loop made with ElevenLabs (bundled in [vendor/sounds/](vendor/sounds/), no key needed at show time).
three.js, esbuild, Node + ws for the show server, Cloudflare Pages + Durable Objects for online sync, qrcode-generator.
Fonts: Gloock, Atkinson Hyperlegible, Nanum Pen Script (all open licence, bundled in [vendor/](vendor/)).
