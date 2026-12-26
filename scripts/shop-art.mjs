// Draws the shop pictures from the real models into public/. Build first, then build again to ship them.
import { writeFileSync } from "node:fs"; import { close, open } from "./lib.mjs"; const p = await open({ viewport: { width: 1200, height: 800 } });
for (const k of ["plank", "xmas", "brick", "ginger", "donut", "frog", "bee", "rainbow", "puppy", "hamster"]) {
  const d = await p.evaluate((k) => {
    const g = game, r = g.sled.root, view = document.getElementById("view"); g.sled.wear(k); g.sled.update(0.4, 0, false); for (const o of g.scene.children) o.visible = o === r; r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); g.sled.tip.position.set(0, 0, 0); const tall = !["plank", "xmas", "brick"].includes(k); g.cam.fov = tall ? 34.5 : k === "brick" ? 33 : 30; g.cam.aspect = 1.5; g.cam.updateProjectionMatrix(); g.cam.position.set(2.6, 2.3, 4.1); g.cam.lookAt(0, tall ? 0.46 : 0.38, -0.25); g.cam.updateMatrixWorld();
    // Drawn on white and on black: the difference is how see-through each pixel is.
    const shot = (hue) => { g.R.setClearColor(hue, 1); g.draw(); const c = document.createElement("canvas"); c.width = view.width; c.height = view.height; const x = c.getContext("2d"); x.drawImage(view, 0, 0); return [c, x, x.getImageData(0, 0, c.width, c.height)]; };
    const [, , w] = shot(0xffffff), [c, x, b] = shot(0x000000); for (let i = 0; i < b.data.length; i += 4) { const a = 255 - (w.data[i + 1] - b.data[i + 1]); b.data[i + 3] = a; if (a) for (let j = 0; j < 3; j++) b.data[i + j] = Math.min(255, (b.data[i + j] * 255) / a); }
    x.putImageData(b, 0, 0); const o = document.createElement("canvas"); o.width = 480; o.height = 320; const y = o.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(c, c.width * 0.16, c.height * 0.16, c.width * 0.68, c.height * 0.68, 0, 0, 480, 320); return o.toDataURL("image/webp", 0.9);
  }, k); writeFileSync(`public/${k}.webp`, Buffer.from(d.split(",")[1], "base64"));
}
await close();
