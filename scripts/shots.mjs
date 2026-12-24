// Plays the game with the autopilot and saves a picture of every zone. Usage: node scripts/shots.mjs [outdir] [width] [height]
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFileSync, existsSync, mkdirSync } from "node:fs"; import { extname } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const out = process.argv[2] || ".shots", W = +(process.argv[3] || 1280), Hh = +(process.argv[4] || 800); mkdirSync(out, { recursive: true });
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".ttf": "font/ttf" };
const srv = createServer((q, r) => { const f = "play-indie" + decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": type[extname(f)] || "text/plain" }); r.end(readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: W, height: Hh } });
p.on("console", (m) => m.type() === "error" && console.log("console:", m.text())); p.on("pageerror", (e) => console.log("error:", e.message));
await p.goto(`http://localhost:${srv.address().port}/slippery-slope/?debug&still`); await p.waitForSelector("body[data-ready]", { timeout: 60000 });
const run = (fn, a) => p.evaluate(fn, a), snap = async (n) => { await run(() => slope.draw()); await p.screenshot({ path: `${out}/${n}.png` }); };
await run(() => { for (let i = 0; i < 90; i++) slope.step(1 / 60); }); await snap("00-title");
await run(() => { slope.play(); slope.begin(5); slope.P.v = 7; slope.auto = true; });
const targets = [60, 180, 470, 640, 820, 1010, 1240, 1290, 1360, 1500, 1700, 1860, 2060, 2280, 2500, 2700, 2900, 3100];
for (const t of targets) {
  const r = await run((t) => { let n = 0; while (slope.P.s < t && slope.mode === "ride" && n++ < 20000) slope.step(1 / 60); return [slope.mode, Math.floor(slope.P.s), slope.P.soap, slope.cause, slope.world.track.zoneAt(slope.P.s).kind, +slope.P.v.toFixed(1)]; }, t);
  console.log(t, r.join(" ")); await snap(String(t).padStart(4, "0") + "-" + r[4]); if (r[0] !== "ride") break;
}
await run(() => { if (slope.mode === "ride") slope.crash("a goat"); for (let i = 0; i < 20; i++) slope.step(1 / 60); }); await snap("90-crash");
await run(() => { for (let i = 0; i < 130; i++) slope.step(1 / 60); }); await p.waitForTimeout(500); await snap("91-over");
await b.close(); srv.close();
