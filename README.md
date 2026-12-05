# Same Sky

An interactive 3D art piece for the NODE "Human in the Loop" creative hackathon (Track 3 Interactive, Exhibition 2).

A tiny planet. Each visitor picks a continent, a house and its colour, festival lights, a pet and a food to share,
and leaves a kind word for the world. Their home lands on the globe with a beam of light. Then they explore everyone
else's homes, walk the roads to the festivals, and look up at the same constellations.
Different homes. Same sky.

- **Screens:** no parameter = controller · `?type=view` big wall · `?type=river` / `?type=table` floor screens
- **At the venue:** `npm i && npm run fresh` runs the show server on the laptop (no internet needed). See [VENUE.md](VENUE.md).
- **Online sync:** the online version runs on Cloudflare Pages and syncs between computers through a small relay ([relay/](relay/)); its address is set at build time and isn't stored here. `?room=<name>` starts a separate, empty planet.
- **Take-home postcard:** at the end, each visitor gets a postcard of their home with its own QR code. Pointing a phone camera at it opens that one postcard to keep. Cards are stored online on the relay, or on the laptop if the internet is down.

Built with three.js. One self-contained `dist/index.html`; no paid APIs; the AI never writes the words on screen.
