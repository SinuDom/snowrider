// Photographs the run with the autopilot. Usage: node scripts/shots.mjs 0 300 900 ...
import { browser, close, errors, open } from "./lib.mjs";
const list = process.argv.slice(2).map(Number), p = await open({ viewport: { width: 1280, height: 800 } });
for (const t of list) {
  if (t === 0) { await p.evaluate(() => { for (let i = 0; i < 60; i++) game.step(1 / 60); game.draw(); }); await p.waitForTimeout(900); await p.screenshot({ path: ".shots/0000.png" }); continue; }
  const r = await p.evaluate((t) => { if (game.mode !== "ride") { game.play(); game.begin(11); game.P.v = 17; game.intro = 1; game.auto = true; } let n = 0; while (game.P.s < t && game.mode === "ride" && n++ < 9000) game.step(1 / 60); const a = performance.now(); game.draw(); return [game.mode, Math.floor(game.P.s), game.cause, game.P.v.toFixed(1), game.course.sections.find((q) => game.P.s < q.b)?.kind, Math.round(performance.now() - a) + "ms", game.R.info.render.triangles, game.R.info.render.calls]; }, t);
  console.log(t, r.join(" ")); await p.screenshot({ path: `.shots/${String(t).padStart(4, "0")}.png` }); if (r[0] !== "ride") break;
}
console.log([...new Set(errors)].slice(0, 4).join("\n")); await close();
