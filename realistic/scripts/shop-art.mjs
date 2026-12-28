// Takes the shop pictures in the game itself, into public/. Build first, then build again to ship them.
import { writeFileSync } from "node:fs"; import { close, open } from "./lib.mjs"; const p = await open({ viewport: { width: 960, height: 640 } });
for (const k of ["plank", "xmas", "brick", "ginger", "donut", "frog"]) {
  const d = await p.evaluate((k) => {
    const g = game, c = g.cam, view = document.getElementById("view"); g.clock.hold = 0.13; g.title(); g.sled.wear(k); for (let i = 0; i < 20; i++) g.step(1 / 60); const r = g.sled.root.position, tall = !["plank", "brick"].includes(k); c.fov = 38; c.position.set(r.x + 2.1, r.y + 1.55, r.z + 2.5); c.lookAt(r.x + 0.05, r.y + (tall ? 0.42 : 0.26), r.z - 0.2); c.updateProjectionMatrix(); c.updateMatrixWorld(); g.sled.root.updateMatrixWorld(true); g.film.first = true; g.film.shoot(g.scene, c, {});
    const o = document.createElement("canvas"); o.width = 480; o.height = 320; const y = o.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(view, 0, 0, 480, 320); return o.toDataURL("image/webp", 0.86);
  }, k); writeFileSync(`public/${k}.webp`, Buffer.from(d.split(",")[1], "base64"));
}
await close();
