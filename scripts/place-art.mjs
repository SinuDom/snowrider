// Takes the pictures of the places for the shop from the game itself into public/. Build first, then build again to ship them. Usage: node scripts/place-art.mjs [a place…]
import { writeFileSync } from "node:fs"; import { close, open } from "./lib.mjs"; const p = await open({ viewport: { width: 960, height: 640 } });
// Where to stand: how far into the place or into a stretch only it has, and how high.
const AT = { lake: ["", 40, 5], night: ["", 70, 6], market: ["", 60, 5], cave: ["", 150, 6], desert: ["", 170, 6], jungle: ["", 170, 6], moon: ["", 170, 6], sea: ["", 170, 6], candy: ["", 170, 6], newyork: ["traffic", 16, 6], volcano: ["bombs", 30, 7], dino: ["herd", 8, 6], haunt: ["ghosts", 16, 4], pirate: ["shallows", 26, 7], japan: ["gates", 8, 5], castle: ["dragon", 30, 5], park: ["rollercoaster", 34, 6], room: ["toy race", 50, 6] };
for (const k of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(AT)) {
  const d = await p.evaluate(([k, [own, dd, up]]) => {
    const g = game, P = g.P; let q; for (let seed = 1; seed < 30 && !q; seed++) { g.play(); g.begin(seed, false, [k]); g.slide = 1; for (let n = 0; n < 90 && !q; n++) { g.run.section(); const w = g.worlds.find((w) => w.kind === k && w.b < 1e8); if (own ? !w : g.run.tour.at < g.run.end - 400 && !w) continue; q = own ? g.sections.find((s) => s.own === own && s.a >= w.a) : w || g.sections.find((s) => s.kind === k); if (!q && w) break; } } if (!q) return null;
    const s = q.a + dd; for (let i = 0; i < 60; i++) { Object.assign(P, { v: 9, s, x: g.run.clear(s), air: false, go: 0, yaw: 0 }); P.y = g.snow(P.x, s); g.step(1 / 60); }
    g.sled.root.visible = false; g.cam.fov = 52; g.cam.aspect = 1.5; g.cam.updateProjectionMatrix(); g.cam.position.set(P.x, g.snow(P.x, s) + up, -s + 4); g.cam.lookAt(g.run.clear(s + 40), g.snow(0, s + 40) + 4.5, -s - 40); g.cam.updateMatrixWorld(); g.draw();
    const v = document.getElementById("view"), c = document.createElement("canvas"); c.width = 480; c.height = 320; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(v, 0, 0, 480, 320); g.sled.root.visible = true; return c.toDataURL("image/webp", 0.82);
  }, [k, AT[k]]); if (!d) { console.log(k, "not found"); continue; } const b = Buffer.from(d.split(",")[1], "base64"); writeFileSync(`public/place-${k}.webp`, b); console.log(k, b.length);
}
await close();
