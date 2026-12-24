// Photographs a run with the autopilot. Usage: node scripts/shots.mjs seed 0 100 200 ...
import { browser, close, errors, open } from "./lib.mjs";
const [seed, ...list] = process.argv.slice(2).map(Number), p = await open({ viewport: { width: 1000, height: 625 } });
for (const t of list) { const f = `.shots/${String(t).padStart(4, "0")}.png`; if (t === 0) { await p.evaluate(() => { for (let i = 0; i < 30; i++) game.step(1 / 60); game.draw(); }); await p.screenshot({ path: f }); continue; }
  const r = await p.evaluate(([t, seed]) => { if (game.mode !== "ride") { game.play(); game.begin(seed); game.slide = 1; game.auto = true; } let n = 0; while (game.P.s < t && game.mode === "ride" && n++ < 9000) game.step(1 / 60); game.draw(); const q = [...game.sections].reverse().find((q) => q.a <= game.P.s); return [game.mode, game.P.s | 0, game.P.v.toFixed(1), q.kind, document.getElementById("why").textContent, game.R.info.render.triangles, game.R.info.render.calls]; }, [t, seed]); console.log(t, r.join(" ")); await p.screenshot({ path: f }); if (r[0] !== "ride") break; }
console.log([...new Set(errors)].slice(0, 4).join("\n")); await close();
