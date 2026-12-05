// the page a visitor's phone opens: their postcard, ready to keep (no names, no tracking)
export function cardPage(id) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your Same Sky postcard</title>
<meta property="og:title" content="A postcard from Same Sky"><meta property="og:image" content="${id}.jpg"><link rel="icon" href="data:,">
<style>body{margin:0;background:#1c2340;color:#fff6e4;font:17px/1.45 Georgia,serif;text-align:center;padding:22px 16px 40px}
h1{font-weight:400;font-size:30px;margin:6px 0 4px}p{margin:6px 0 18px;color:#d9d2c0}img{width:100%;max-width:900px;border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.5)}
a{display:inline-block;margin-top:20px;background:#d6463a;color:#fff;text-decoration:none;padding:14px 26px;border-radius:14px;font:600 17px system-ui,sans-serif}
small{display:block;margin-top:26px;color:#9a97b0;font-size:14px}</style></head><body>
<h1>Your postcard</h1><p>Different homes. Same sky.</p><img src="${id}.jpg" alt="Your Same Sky postcard: your home, its neighbours and your kind words">
<br><a href="${id}.jpg" download="same-sky-postcard.jpg">Save postcard</a><small>Or press and hold the picture to save it to your photos.</small></body></html>`;
}
