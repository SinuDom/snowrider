// Bundles the game into play-indie/slippery-slope/, laid out the way playindie.netlify.app serves its games.
import esbuild from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";
const out = "play-indie/slippery-slope";
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); cpSync("public", out, { recursive: true });
const opts = { entryPoints: ["src/main.js"], bundle: true, format: "iife", minify: true, target: "es2021", outfile: `${out}/game.js`, legalComments: "none" };
if (process.argv.includes("--serve")) { const c = await esbuild.context({ ...opts, minify: false }); await c.watch(); const { port } = await c.serve({ servedir: "play-indie", port: 5173 }); console.log(`http://localhost:${port}/slippery-slope/`); }
else { const r = await esbuild.build({ ...opts, metafile: true }); console.log(Object.entries(r.metafile.outputs).map(([k, v]) => `${k} ${(v.bytes / 1024).toFixed(0)} kB`).join("\n")); }
