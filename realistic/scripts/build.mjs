// Bundles the game into dist/. With --serve it rebuilds as you edit.
import esbuild from "esbuild"; import { cpSync, rmSync } from "node:fs";
rmSync("dist", { recursive: true, force: true }); cpSync("public", "dist", { recursive: true });
const o = { entryPoints: { game: "src/main.js", ...(process.env.NOROOM ? {} : { "models/room": "src/room.js" }) }, bundle: true, format: "iife", target: "es2021", outdir: "dist", legalComments: "none", loader: { ".mp3": "binary", ".bin": "binary" } };
if (process.argv.includes("--serve")) { const c = await esbuild.context(o); await c.watch(); const { port } = await c.serve({ servedir: "dist", port: 5173 }); console.log(`http://localhost:${port}/`); }
else { await esbuild.build({ ...o, minify: true }); console.log("built dist/"); }
