"""Adds Sled Hill to a copy of the Play Indie site. Usage: python3 scripts/site.py path/to/site"""
import hashlib, re, shutil, subprocess, sys
from pathlib import Path
from PIL import Image
site = Path(sys.argv[1]); media = Path("site"); media.mkdir(exist_ok=True)
logo = Image.open(".shots/logo.png").convert("RGBA"); logo = logo.crop(logo.getbbox()); w = 900; logo = logo.resize((w, round(logo.height * w / logo.width)), Image.LANCZOS); logo.save(media / "logo.webp", quality=92, method=6)
Image.open(".shots/back.png").convert("RGB").save(media / "back.webp", quality=88, method=6)
Image.open(".shots/tile.png").convert("RGB").resize((416, 234), Image.LANCZOS).save(media / "tile.webp", quality=90, method=6)
share = Image.open(".shots/share.png").convert("RGB"); small = logo.resize((470, round(logo.height * 470 / 900)), Image.LANCZOS); share.paste(small, (44, 34), small); share.save(media / "share.jpg", quality=90)
out = site / "media/sled-hill"; out.mkdir(parents=True, exist_ok=True); v = {}
for f in ["logo.webp", "back.webp", "tile.webp", "share.jpg"]: shutil.copy(media / f, out / f); v[f] = f"/media/sled-hill/{f}?v={hashlib.md5((media / f).read_bytes()).hexdigest()[:8]}"
game = site / "sled-hill"; shutil.rmtree(game, ignore_errors=True); shutil.copytree("dist", game)
icon = logo.crop((0, 0, 0, 0)); pic = Image.open(".shots/tile.png").convert("RGB"); side = 620; pic.crop((820, 200, 820 + side, 200 + side)).resize((180, 180), Image.LANCZOS).save(game / "icon.png")
url, line = "https://playindie.netlify.app", "One sled. One hill. Far too many snowmen."
page = (game / "index.html").read_text(); page = re.sub(r'<meta name="claude:search"[^>]*>\n', "", page)
page = page.replace("</title>\n", f'</title>\n<meta name="description" content="{line}">\n<link rel="canonical" href="{url}/sled-hill/">\n<meta property="og:type" content="website">\n<meta property="og:title" content="Sled Hill">\n<meta property="og:description" content="{line}">\n<meta property="og:url" content="{url}/sled-hill/">\n<meta property="og:image" content="{url}{v["share.jpg"]}">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="icon" type="image/png" href="icon.png">\n<link rel="apple-touch-icon" href="icon.png">\n', 1)
stamp = lambda f: hashlib.md5((game / f).read_bytes()).hexdigest()[:8]
page = page.replace('src="game.js"', f'src="game.js?v={stamp("game.js")}"').replace('href="style.css"', f'href="style.css?v={stamp("style.css")}"'); (game / "index.html").write_text(page)
room = game / "models/index.html"; room.write_text(room.read_text().replace('src="room.js"', f'src="room.js?v={stamp("models/room.js")}"'))
home = (site / "index.html").read_text()
# The helper that lets two players find each other goes next to the public folder, not in it.
up = site.parent; (up / "netlify/lib").mkdir(parents=True, exist_ok=True); (up / "netlify/functions").mkdir(exist_ok=True); shutil.copy("netlify/lib/rooms.mjs", up / "netlify/lib/rooms.mjs"); shutil.copy("netlify/functions/sled-room.mjs", up / "netlify/functions/sled-room.mjs"); shutil.copy("netlify/lib/daily.mjs", up / "netlify/lib/daily.mjs"); shutil.copy("netlify/functions/sled-daily.mjs", up / "netlify/functions/sled-daily.mjs")
subprocess.run(["node_modules/.bin/esbuild", "node_modules/@netlify/blobs/dist/main.js", "--bundle", "--platform=node", "--format=esm", "--minify", f"--outfile={up}/netlify/lib/blobs.mjs", "--log-level=error", "--banner:js=import{createRequire}from'module';const require=createRequire(import.meta.url);"], check=True)
(up / "netlify.toml").write_text('[build]\n  publish = "' + site.name + '"\n  command = ""\n\n[functions]\n  directory = "netlify/functions"\n  node_bundler = "esbuild"\n')
i = home.find('id="sled-hill"')
if i > 0: home = home[:i] + home[i:].replace("1 player, keyboard", "1 or 2 players, keyboard", 1); (site / "index.html").write_text(home)
if 'id="sled-hill"' not in home:
    home = home.replace("Moving Day, Going Down.", "Moving Day, Going Down, Sled Hill.")
    home = home.replace("</main>", f'<section class="game" id="sled-hill">\n<div class="back"><img src="{v["back.webp"]}" alt=""></div>\n<h2><img class="logo" src="{v["logo.webp"]}" alt="Sled Hill"></h2>\n<p class="tag">{line}</p>\n<p class="facts">1 or 2 players, keyboard, touch or gamepad</p>\n<a class="play" href="/sled-hill/" aria-label="Play Sled Hill">Play</a>\n</section>\n</main>', 1)
    home = home.replace("</nav>", f'<button type="button" aria-pressed="false"><img src="{v["tile.webp"]}" width="416" height="234" alt="">Sled Hill</button>\n</nav>', 1)
    (site / "index.html").write_text(home)
