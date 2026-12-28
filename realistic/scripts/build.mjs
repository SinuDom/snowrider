// Bundles the game into dist/. With --serve it rebuilds as you edit.
import esbuild from "esbuild"; import { cpSync, rmSync } from "node:fs";
const D = process.env.DIST || "dist"; rmSync(D, { recursive: true, force: true }); cpSync("public", D, { recursive: true });
const o = { entryPoints: { game: "src/main.js", ...(process.env.NOROOM ? {} : { "models/room": "src/room.js" }) }, bundle: true, format: "iife", target: "es2021", outdir: D, legalComments: "none", loader: { ".mp3": "binary", ".bin": "binary" } };
if (process.argv.includes("--serve")) { const c = await esbuild.context(o); await c.watch(); const { port } = await c.serve({ servedir: D, port: 5173 }); console.log(`http://localhost:${port}/`); }
else { await esbuild.build({ ...o, minify: true }); console.log(`built ${D}/`); }
