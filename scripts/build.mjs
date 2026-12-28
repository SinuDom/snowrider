// Bundles the game into dist/. With --serve it rebuilds as you edit.
import esbuild from "esbuild"; import { cpSync, mkdirSync, rmSync } from "node:fs";
rmSync("dist", { recursive: true, force: true }); mkdirSync("dist/fonts", { recursive: true }); cpSync("public", "dist", { recursive: true });
cpSync("node_modules/@fontsource/open-sans/files/open-sans-latin-800-normal.woff2", "dist/fonts/open-sans-800.woff2");
const o = { entryPoints: { game: "src/main.js", "models/room": "src/room.js" }, bundle: true, format: "iife", target: "es2021", outdir: "dist", legalComments: "none", loader: { ".mp3": "binary" } };
if (process.argv.includes("--serve")) { const c = await esbuild.context(o); await c.watch(); const { port } = await c.serve({ servedir: "dist", port: 5173 }); console.log(`http://localhost:${port}/`); }
else { await esbuild.build({ ...o, minify: true }); console.log("built dist/"); }
