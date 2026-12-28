"""Makes the folder that goes to Netlify. Build first. Usage: python3 scripts/site.py path/to/folder"""
import hashlib, re, shutil, subprocess, sys
from pathlib import Path
up = Path(sys.argv[1]); site = up / "public"; shutil.rmtree(up, ignore_errors=True); up.mkdir(parents=True); shutil.copytree("dist", site)
for f in ["icon.png", "share.jpg"]: shutil.copy(Path("site") / f, site / f)
url, line = "https://snowrider-35wa.netlify.app", "One sled, one mountain, from dawn to starlight."
stamp = lambda f: hashlib.md5((site / f).read_bytes()).hexdigest()[:8]
page = (site / "index.html").read_text(); page = re.sub(r'<meta name="claude:search"[^>]*>\n', "", page)
page = page.replace("</title>\n", f'</title>\n<meta name="description" content="{line}">\n<link rel="canonical" href="{url}/">\n<meta property="og:type" content="website">\n<meta property="og:title" content="Snowrider">\n<meta property="og:description" content="{line}">\n<meta property="og:url" content="{url}/">\n<meta property="og:image" content="{url}/share.jpg">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="icon" type="image/png" href="icon.png">\n<link rel="apple-touch-icon" href="icon.png">\n', 1)
page = page.replace('src="game.js"', f'src="game.js?v={stamp("game.js")}"').replace('href="style.css"', f'href="style.css?v={stamp("style.css")}"'); (site / "index.html").write_text(page)
room = site / "models/index.html"; room.write_text(room.read_text().replace('src="room.js"', f'src="room.js?v={stamp("models/room.js")}"'))
shutil.copytree("netlify", up / "netlify")
subprocess.run(["../node_modules/.bin/esbuild", "../node_modules/@netlify/blobs/dist/main.js", "--bundle", "--platform=node", "--format=esm", "--minify", f"--outfile={up}/netlify/lib/blobs.mjs", "--log-level=error", "--banner:js=import{createRequire}from'module';const require=createRequire(import.meta.url);"], check=True)
(up / "netlify.toml").write_text('[build]\n  publish = "public"\n  command = ""\n\n[functions]\n  directory = "netlify/functions"\n  node_bundler = "esbuild"\n')
