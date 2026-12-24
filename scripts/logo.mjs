// Draws the logo in the Play Indie house style: striped 70s strokes with a dark drop.
import { createRequire } from "node:module"; import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const L = {
  S: [70, "M66 24C58 -4 6 -4 6 30C6 62 66 56 66 90C66 124 10 124 3 96"], L: [62, "M6 0V118H58"], I: [12, "M6 0V118"], P: [70, "M6 118V2H34A31 31 0 0 1 34 64H6"],
  E: [62, "M58 2H6V118H58M6 60H50"], R: [72, "M6 118V2H34A31 31 0 0 1 34 64H6M36 64L66 118"], Y: [70, "M2 0L35 54L68 0M35 54V118"], O: [84, "M42 2C16 2 4 28 4 60S16 118 42 118S80 92 80 60S68 2 42 2Z"],
};
const word = (t, gap) => { let x = 0; return t.split("").map((c) => { const [w, d] = L[c]; const g = [x, d]; x += w + gap; return g; }).concat([[x - gap]]); };
const line = (t, gap, sw, tx, ty, sc, extra = "") => {
  const g = word(t, gap), d = g.slice(0, -1).map(([x, p]) => `<path transform="translate(${x} 0)" d="${p}"/>`).join("") + extra, at = (dx, dy, c, w) => `<g transform="translate(${tx + dx} ${ty + dy}) scale(${sc})" stroke="${c}" stroke-width="${w / sc}">${d}</g>`;
  let o = ""; for (let i = 14; i > 0; i--) o += at(i, i, "#120706", sw * 1.24);
  return [o, [["#2a1210", 1.24], ["#b93226", 1], ["#e2632a", 0.79], ["#e6a63a", 0.57], ["#f6e8c8", 0.32]].map(([c, k]) => at(0, 0, c, sw * k)).join("")];
};
const [a0, a1] = line("SLIPPERY", 36, 38, 34, 172, 0.98), [b0, b1] = line("SLOPE", 47, 48, 118, 346, 1.24, `<path transform="translate(${70 + 47 + 62 + 47 + 84 + 47 + 70 + 47} 0)" d="M58 118H112C142 118 156 104 154 78"/>`);
const tub = `<g transform="translate(622 46) rotate(4) scale(.95)" stroke="#2a1210" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M-6 118H176C200 118 208 108 206 92" fill="none" stroke-width="21"/><path d="M-6 118H176C200 118 208 108 206 92" fill="none" stroke="#e6a63a" stroke-width="9"/>
<path d="M34 100L28 116M134 100L142 116" stroke-width="13"/>
<path d="M30 46C22 30 28 6 50 0C74 -8 98 4 100 28L106 60H26Z" fill="#cfe6da"/><path d="M66 16C84 10 100 20 98 34C94 46 74 46 66 36Z" fill="#d98a5b" stroke-width="5"/><circle cx="84" cy="21" r="5.5" fill="#2a1210" stroke="none"/><ellipse cx="101" cy="31" rx="10" ry="8" fill="#b8573a" stroke-width="5"/>
<path d="M28 8C28 -34 96 -38 100 4Z" fill="#e6a63a"/><path d="M24 9C48 0 80 -2 104 5" stroke-width="16"/><path d="M24 9C48 0 80 -2 104 5" stroke="#e2632a" stroke-width="7"/><g fill="#f6e8c8" stroke="none"><circle cx="50" cy="-9" r="5"/><circle cx="68" cy="-17" r="5"/><circle cx="84" cy="-7" r="5"/></g>
<path d="M4 50H166C164 84 146 106 114 106H56C24 106 6 84 4 50Z" fill="#8c9440"/><path d="M9 72H161C158 80 155 86 150 91H20C15 86 11 80 9 72Z" fill="#e6d9a2" stroke="none"/><path d="M4 50H166C164 84 146 106 114 106H56C24 106 6 84 4 50Z" fill="none"/>
<path d="M-2 48H172" stroke-width="22"/><path d="M-2 48H172" stroke="#f8efda" stroke-width="10"/><path d="M146 38V14C146 0 166 0 166 14" fill="none" stroke-width="16"/><path d="M146 38V14C146 0 166 0 166 14" fill="none" stroke="#e6a63a" stroke-width="6"/></g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" width="900" height="560"><g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(12 14) scale(.93) rotate(7 450 300)">${a0}${b0}${a1}${b1}</g>${tub}</svg>`;
mkdirSync("art", { recursive: true }); writeFileSync("art/logo.svg", svg);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 560 } });
await p.setContent(`<style>*{margin:0}</style>${svg}`); await p.screenshot({ path: "art/logo.png", omitBackground: true });
await p.setContent(`<style>*{margin:0;background:#4f6b80}</style>${svg}`); await p.screenshot({ path: ".shots/logo-check.png" }); await b.close();
