// Bundles the game into dist/. With --serve it rebuilds as you edit.
import esbuild from "esbuild"; import { cpSync, mkdirSync, rmSync } from "node:fs";
rmSync("dist", { recursive: true, force: true }); mkdirSync("dist/fonts", { recursive: true }); cpSync("public", "dist", { recursive: true });
for (const w of [300, 600]) cpSync(`node_modules/@fontsource/josefin-sans/files/josefin-sans-latin-${w}-normal.woff2`, `dist/fonts/josefin-${w}.woff2`);
const o = { entryPoints: ["src/main.js"], bundle: true, format: "iife", target: "es2021", outfile: "dist/game.js", legalComments: "none" };
if (process.argv.includes("--serve")) { const c = await esbuild.context(o); await c.watch(); const { port } = await c.serve({ servedir: "dist", port: 5173 }); console.log(`http://localhost:${port}/`); }
else { await esbuild.build({ ...o, minify: true }); console.log("built dist/"); }
