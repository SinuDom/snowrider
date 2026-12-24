// Checks the built game: many seeds with the autopilot, real keys, crash and restart, and a phone screen.
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFileSync, existsSync, mkdirSync } from "node:fs"; import { extname } from "node:path";
import { spawn } from "node:child_process";
const part = process.argv[2];
if (!part) { const run = (a) => new Promise((r) => { const c = spawn(process.execPath, ["scripts/test.mjs", ...a]); let o = ""; c.stdout.on("data", (d) => (o += d)); c.stderr.on("data", (d) => (o += d)); c.on("close", (code) => { console.log(o.trim()); r(code); }); }); const codes = await Promise.all([run(["seeds", "1"]), run(["seeds", "9"]), run(["seeds", "17"]), run(["play"])]); process.exit(codes.some(Boolean) ? 1 : 0); }
const first = +process.argv[3];
const pw = createRequire(import.meta.url)("playwright"); mkdirSync(".shots", { recursive: true });
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".ttf": "font/ttf" };
const srv = createServer((q, r) => { const f = "play-indie" + new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html"); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": type[extname(f)] || "text/plain" }); r.end(readFileSync(f)); }).listen(0);
const base = `http://localhost:${srv.address().port}/slippery-slope/`, bad = [], ok = (n, v, extra = "") => { console.log(v ? "ok  " : "FAIL", n, extra); if (!v) bad.push(n); };
const b = await pw.chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), errs = [];
const open = async (opt, q) => { const c = await b.newContext(opt), p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("response", (r) => r.status() >= 400 && !/favicon/.test(r.url()) && errs.push(r.status() + " " + r.url())); await p.goto(base + q); await p.waitForSelector("body[data-ready]", { timeout: 60000 }); return p; };
if (part === "seeds") {
  const p = await open({ viewport: { width: 640, height: 400 } }, "?debug&still");
  const r = await p.evaluate((first) => { const out = []; slope.play(); for (let seed = first; seed < first + 8; seed++) { slope.begin(seed * 77); if (slope.mode !== "ride") { slope.play(); slope.begin(seed * 77); } slope.P.v = 7; slope.auto = true; let n = 0; while (slope.mode === "ride" && slope.P.s < 6500 && n++ < 16000) { slope.step(1 / 60); if (!Number.isFinite(slope.P.y + slope.P.u + slope.cam.position.x)) return "NaN at " + slope.P.s; } out.push([Math.floor(slope.P.s), slope.mode === "ride" ? "-" : slope.cause]); } return out; }, first);
  console.log(JSON.stringify(r)); const d = Array.isArray(r) ? r.map((x) => x[0]).sort((a, c) => a - c) : []; ok("autopilot gets past every kind of zone on most seeds", d[4] > 2900, "median " + d[4]);
  const leak = await p.evaluate(() => [slope.world.solid.length, slope.world.soaps.length, slope.world.chunks.size, slope.renderer.info.memory.geometries, slope.renderer.info.render.calls]); ok("nothing piles up", leak[2] < 14 && leak[3] < 160, leak.join(" "));
}
if (part === "play") {
  const p = await open({ viewport: { width: 640, height: 400 } }, "?debug"); await p.click("#play"); await p.waitForTimeout(2500);
  const u0 = await p.evaluate(() => slope.P.u); await p.keyboard.down("ArrowRight"); await p.waitForTimeout(900); const u1 = await p.evaluate(() => slope.P.u); await p.keyboard.up("ArrowRight"); ok("right key steers right", u1 > u0 + 0.5, `${u0.toFixed(1)} to ${u1.toFixed(1)}`);
  const air = await p.evaluate(() => new Promise((r) => { if (slope.mode !== "ride") return r(slope.mode); dispatchEvent(new KeyboardEvent("keydown", { code: "Space" })); setTimeout(() => r(slope.P.air), 200); })); ok("space jumps", air === true, String(air));
  await p.keyboard.up("Space"); if ((await p.evaluate(() => slope.mode)) === "ride") { await p.keyboard.press("p"); ok("P pauses", (await p.evaluate(() => slope.mode)) === "pause"); await p.click("#resume"); }
  await p.evaluate(() => slope.mode === "ride" && slope.crash("a goat")); await p.waitForFunction(() => slope.mode === "over", null, { timeout: 60000 }); await p.waitForTimeout(1500);
  ok("result shows the distance", +(await p.textContent("#far")) > 5); const runs = await p.evaluate(() => JSON.parse(localStorage["slippery-slope"]).runs); ok("the run is saved", runs === 1); await p.click("#again"); ok("again starts a new run", (await p.evaluate(() => slope.mode)) === "ride");
}
if (part === "play") {
  const p = await open({ ...pw.devices["iPhone 13"] }, "?debug&still"); await p.evaluate(() => { for (let i = 0; i < 60; i++) slope.step(1 / 60); slope.draw(); }); await p.screenshot({ path: ".shots/p1-title.png" });
  await p.evaluate(() => { slope.play(); slope.begin(5); slope.auto = true; for (let i = 0; i < 1050; i++) slope.step(1 / 60); slope.draw(); }); await p.screenshot({ path: ".shots/p2-ride.png" });
  await p.evaluate(() => { slope.crash("a fir tree"); for (let i = 0; i < 170; i++) slope.step(1 / 60); slope.draw(); }); await p.waitForTimeout(400); await p.screenshot({ path: ".shots/p3-over.png" });
  ok("no sideways scroll on a phone", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
ok("no errors", !errs.length, errs.join("; ")); await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
