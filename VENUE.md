# Same Sky · show-night checklist

## Start (on the controller laptop, in the `same-sky` folder)
```bash
npm i            # once
npm run fresh    # empty planet for the show; prints the URLs below with this laptop's IP
```
Use `npm start` instead if you restart mid-show: it keeps every home already made.

## Which URL on which screen
| Screen | URL | Notes |
|---|---|---|
| Controller laptop (under the wall) | `http://localhost:8780/` | the side panel + world |
| Big wall projector (8640×2160) | `http://<laptop-ip>:8780/?type=view` | if it is the same laptop on a 2nd display, `http://localhost:8780/?type=view` |
| Floor LED, river (1600×1600) | `http://<laptop-ip>:8780/?type=river` | |
| Floor LED, table (1600×1600) | `http://<laptop-ip>:8780/?type=table` | |

Check: `http://<laptop-ip>:8780/health` shows how many homes and screens are connected.

## Each screen
1. Open the URL in Chrome, press **F11** (Windows) or **Ctrl+Cmd+F** (Mac) for fullscreen. Hide the mouse in a corner.
2. **Sound on**: click once anywhere on the page (browsers block sound until a click), and turn system volume up.
3. All computers on the **same Wi-Fi**. If the wall can't open the URL: on the laptop, allow "node" in System Settings → Network → Firewall.
4. Turn off sleep / screen saver on every computer. Keep the laptop plugged in.
5. Optional: add `&fps=1` to the wall URL during setup to see fps (remove it for the show).

## If something freezes
- **One screen frozen**: reload that page (Cmd+R / F5). It reconnects and gets every saved home back.
- **Nothing syncs**: look at the terminal on the laptop. If the server stopped, run `npm start` again (not `fresh`). Screens reconnect by themselves within a few seconds.
- **Wall is slow**: it lowers quality by itself. To force lighter quality, add `&q=3` to the wall URL.
- **Wi-Fi dies**: each screen keeps working on its own; new homes appear on the wall again once Wi-Fi is back (reload the wall if not).
- **Laptop restarts**: `cd same-sky && npm start`. Homes are saved in `data/homes.json`.

## Take-home postcard
At the end each visitor gets a postcard with its own QR code; every card gets a new one. Pointing a phone camera at it opens that postcard on the phone.
- With internet, the card is stored on the online relay, so any phone can open it.
- Without internet, it is stored on the laptop (`data/cards/` folder), and the phone must be on the **same Wi-Fi** as the laptop.
- If neither works, the screen says so: use **Save postcard** instead.

## Backup link (online)
The online version (Cloudflare Pages; the link is in your private notes, not in this repo) syncs between computers through the relay (needs internet). Same screen URLs: nothing, `?type=view`, `?type=river`, `?type=table`.
Add `&room=show2` (any new name) to every screen for a fresh, empty planet. All screens must use the same room.

## Background music on from the start

Browsers block sound until someone taps. To have the music playing from the moment a screen opens, start each
screen with the launcher (on a Mac with Chrome):

```bash
./screen.sh wall      # projector wall
./screen.sh river     # LED pool 1
./screen.sh table     # LED pool 2
./screen.sh kiosk     # touch kiosk
```

Add the laptop server address as a second argument to use it instead of the online site, e.g. `./screen.sh wall http://<laptop-ip>:8780/`.
Press Cmd+Q to leave full screen. In any other browser, one tap on the screen starts the music.
