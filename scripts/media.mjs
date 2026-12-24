// Takes the site pictures from the real game: backdrop, tile, and share card, in the sizes Play Indie uses.
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFileSync, existsSync, mkdirSync } from "node:fs"; import { extname } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright"); mkdirSync(".shots", { recursive: true });
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".ttf": "font/ttf" };
const srv = createServer((q, r) => { const f = "play-indie" + new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html"); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": type[extname(f)] || "text/plain" }); r.end(readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(`http://localhost:${srv.address().port}/slippery-slope/?debug&still`); await p.waitForSelector("body[data-ready]"); await p.addStyleTag({ content: "body>*:not(canvas){display:none!important}#view{opacity:1!important;transition:none!important}" });
const pose = (o) => p.evaluate((o) => {
  const S = slope; if (S.mode !== "ride") { S.play(); S.begin(5); S.auto = true; let n = 0; while (S.P.s < 452 && n++ < 9000) S.step(1 / 60); }
  const r = S.tub.root, t = S.world.track, u = o.u, s = S.P.s + o.ahead, base = t.base(s) + t.bank(u, s), x0 = r.position.x - S.P.u;
  r.position.set(x0 + u, base + o.lift, -s); r.rotation.set(o.pitch, o.yaw, o.roll); S.tub.yeti.visible = true; S.tub.shieldK = 0;
  for (let i = 0; i < 40; i++) S.tub.pose({ air: o.lift > 0.3, vy: 0, steer: 0, fill: 0.45, shield: false, time: 0.1 + i * 0.001, inside: false }, 0.05);
  S.dust.clear(); if (o.lift > 0.3) for (let i = 0; i < 90; i++) { const k = Math.random(); S.dust.add(r.position.x + (Math.random() - 0.5) * (1 + k * 2.4), base + 0.1 + Math.random() * o.lift * (1 - k * 0.6), r.position.z + 0.4 + k * 3, 0, 0, 0, { size: 0.06 + Math.random() * 0.14, life: 5 }); }
  for (const q of S.world.solid) if (q.s < s + 7) { q.item.on = false; S.world.pools.touch(q.item); } for (const q of S.world.decor) if (q.at < s + 5 && Math.abs(q.u ?? 0) < 24) { q.on = false; S.world.pools.touch(q); } S.world.banners.forEach((m) => (m.visible = false)); for (const q of S.world.soaps) if (Math.abs(q.s - s) < 6) { q.item.on = false; S.world.pools.touch(q.item); } S.world.pools.flush();
  const c = S.cam; c.fov = o.fov; c.updateProjectionMatrix(); c.up.set(0, 1, 0); c.position.set(r.position.x + o.cam[0], base + o.cam[1], r.position.z + o.cam[2]); c.lookAt(r.position.x + o.aim[0], base + o.aim[1], r.position.z + o.aim[2]); c.updateMatrixWorld(); S.sky.follow(c, r.position, 1); S.dust.update(0.001, c, 1, innerHeight); S.draw();
}, o);
await pose({ u: 0.5, ahead: 6, lift: 1.55, yaw: -2.35, pitch: 0.16, roll: 0.1, fov: 46, cam: [-0.7, 1.5, 6.6], aim: [-1.35, 1.95, 0] }); await p.screenshot({ path: ".shots/back.png" });
await b.close(); srv.close();
