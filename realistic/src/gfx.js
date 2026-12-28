// Getting a picture on every phone. Some graphics chips crash or draw nothing at all with the usual way of drawing, so this watches the picture and falls back to a plainer way ("plain"), and says what is wrong if even that fails.
import * as THREE from "three";
const KEY = "snowrider-plain", $ = (id) => document.getElementById(id), WEEK = 6048e5; export const phone = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
const chipOf = (g) => { try { const e = g.getExtension("WEBGL_debug_renderer_info"); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return "unknown"; } };
export const softer = () => soft; export let plain = /[?&]plain/.test(location.search), chip = "no graphics"; try { plain ||= Date.now() - Number(localStorage.getItem(KEY)) < WEEK; } catch { /* private window */ }
let over = false, soft = plain;
export function fail(text, why) { if (over) return; over = true; $("nogl").replaceChildren(text, Object.assign(document.createElement("small"), { textContent: `${why} · ${chip} · ${navigator.userAgent}` })); document.body.dataset.broken = 1; }
// The picture is gone: start again the plain way, or own up if that is what we were doing.
function trouble(why) { if (over) return; if (plain) return fail("Your phone's graphics stopped working here. Close the browser completely, open it again and come back.", why); over = true; const u = new URL(location.href); try { localStorage.setItem(KEY, Date.now()); } catch { /* private window */ } u.searchParams.set("plain", ""); location.replace(u); }
addEventListener("error", (e) => { if (e.message && !document.body.dataset.ready) fail("The game couldn't start in this browser. Updating the browser usually helps.", e.message); });
if (phone) { const g = document.createElement("canvas").getContext("webgl2", { antialias: false }); if (g) { chip = chipOf(g); if (/PowerVR|Imagination|DXT-/i.test(chip)) soft = true; if (/PowerVR D|DXT-/i.test(chip)) plain = true; g.getExtension("WEBGL_lose_context")?.loseContext(); } }
export function renderer(canvas, debug) {
  let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: plain ? "default" : "high-performance", preserveDrawingBuffer: debug }); } catch (e) { fail("This browser isn't giving the game any 3D graphics. Close the browser completely, open it again and come back.", e.message); throw e; }
  const g = R.getContext(); chip = chipOf(g); let lost = 0; const look = () => { if (!document.hidden && g.isContextLost()) trouble("graphics lost"); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (document.hidden) return; lost++; if (phone || lost > 1) setTimeout(() => document.hidden || trouble("graphics crashed"), 300); else setTimeout(look, 2500); }); document.addEventListener("visibilitychange", () => document.hidden || setTimeout(look, 2500));
  R.debug.onShaderError = (g, p, v, f) => g.isContextLost() || trouble("shader: " + [g.getProgramInfoLog(p), g.getShaderInfoLog(v), g.getShaderInfoLog(f)].join(" ").slice(0, 300)); return R;
}
// Is there really a picture? Called straight after drawing. A few dots all over the screen can't all have one colour.
let frames = 0, blank = 0; const dot = new Uint8Array(4);
export function check(R, title) {
  frames++; if (over || !(frames === 6 || frames === 30 || (phone && frames % 150 === 0) || (blank && frames % 15 === 0))) return; const g = R.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight; if (g.isContextLost() || w < 8 || h < 8) return; let lo = 255, hi = 0, top = 0;
  for (const x of [0.12, 0.35, 0.5, 0.66, 0.9]) for (const y of [0.06, 0.28, 0.45, 0.6, 0.93]) { g.readPixels(Math.floor(x * w), Math.floor(y * h), 1, 1, g.RGBA, g.UNSIGNED_BYTE, dot); const v = dot[0] + dot[1] + dot[2]; lo = Math.min(lo, dot[0]); hi = Math.max(hi, dot[0]); top = Math.max(top, v); }
  blank = top < 12 || (title && hi - lo < 4) ? blank + 1 : 0; if (blank > 2) trouble("blank picture");
}
// Many copies of one shape: in one go where the chip can take it, or one by one. tint: each copy has its own colour.
export function crowd(scene, geo, mat, size, tint) {
  if (!plain) {
    const o = new THREE.InstancedMesh(geo, mat, size), M = o.instanceMatrix; o.frustumCulled = false; o.count = 0; M.setUsage(THREE.DynamicDrawUsage); let H; if (tint) { H = new THREE.InstancedBufferAttribute(new Float32Array(size * 4).fill(1), 4); H.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("hue", H); } scene.add(o);
    return { o, size, put(i, m, hue) { o.setMatrixAt(i, m); if (H) H.array.set(hue, i * 4); }, show(n) { o.count = n; o.visible = n > 0; if (n) for (const [a, k] of H ? [[M, 16], [H, 4]] : [[M, 16]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; } } };
  }
  const all = [], dyes = new Map(), dyed = (hue) => { const k = hue.join(); if (!dyes.has(k)) { const g = geo.clone(), n = g.attributes.position.count, h = new Float32Array(n * 4).fill(1); for (let i = 0; i < n; i++) h.set(hue, i * 4); g.setAttribute("hue", new THREE.BufferAttribute(h, 4)); dyes.set(k, g); } return dyes.get(k); }; let shown = 0;
  return { size, put(i, m, hue) { let o = all[i]; if (!o) { o = all[i] = new THREE.Mesh(geo, mat); o.matrixAutoUpdate = false; o.visible = false; scene.add(o); } if (hue) o.geometry = dyed(hue); o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; }, show(n) { for (let i = 0; i < Math.max(n, shown); i++) all[i].visible = i < n; shown = n; } };
}
// How much this machine is asked to draw: level (3 everything, 2 less smoothing, 1 no blur or sunbeams) and how many dots. Starts with a guess from the name of the chip and goes down while it is too slow.
const SAVE = "snowrider-ease", weak = () => phone || /Intel|Mali|Adreno|UHD|Iris|HD Graphics|Vega \d|Radeon\(TM\) Graphics|SwiftShader|llvmpipe|Basic Render/i.test(chip);
export function ease() {
  const r = Math.min(devicePixelRatio || 1, weak() ? 1.25 : 2), S = [[3, r], [2, r], [2, r * 0.82], [1, r * 0.82], [1, r * 0.66], [0, r * 0.6], [0, r * 0.48]].map(([level, k]) => ({ level, ratio: Math.max(0.42, k) })); let i = soft || plain ? 4 : weak() ? 1 : 0, was = null, rest = 0; try { const [k, t] = JSON.parse(localStorage.getItem(SAVE)); if (Date.now() - t < WEEK && k < S.length) i = Math.max(i, k); } catch { /* first time, or a private window */ }
  /* Called every second or so. Fewer dots only stay if they help: a phone that saves power never goes above 30. */
  return { get now() { return S[i]; }, look(fps) { if (document.hidden) return false; const t = was; was = null; if (t && fps < t.fps * 1.07 && fps > 24) { i = t.i; rest = 15; return true; } if (fps < 50 && i < S.length - 1 && rest-- <= 0) { was = { fps, i }; i = Math.min(S.length - 1, i + (fps < 28 ? 2 : 1)); try { localStorage.setItem(SAVE, JSON.stringify([i, Date.now()])); } catch { /* private window */ } return true; } return false; } };
}
