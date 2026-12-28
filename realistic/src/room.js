// The model room: every model of the game stands here with its code, and you ride round between them. Only for making the game: F9 brings you here and back.
import * as THREE from "three";
import { DECK, DOOR, Run, SPAN, STEP, barrier, deckTop, jag, onDeck, ridge, within } from "./run.js";
import { check, crowd, ease, phone, plain, renderer, softer } from "./gfx.js"; import { Film } from "./film.js"; import { drift, gorge, isle, rugged, side } from "./terrain.js";
import { CELL, inside, level, sections, shelf, valley, wallAt } from "./hill.js";
import { FROM, GATES, GROUPS, HALF, LIST, PIT, POND, TO } from "./exhibits.js";
import { NARROW, arrow, line, pad, rail } from "./race.js";
import { Tris, dress, facet, facing, join, material, rgb, sheet, surfaces } from "./paint.js";
import { clock, inks, shine } from "./night.js";
import { light, sparks } from "./fire.js";
import { Props } from "./models.js";
import { Sled } from "./sled.js";
import { Fx } from "./fx.js";
import { blue } from "./ghost.js";
import { MOVE, PETS } from "./pets.js";
import { board, sky } from "./scenery.js";
import { sound } from "./audio.js";
import { clamp, damp, lerp, rng, smooth } from "./util.js";
const $ = (id) => document.getElementById(id), debug = /[?&]debug/.test(location.search), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, SKINS = ["plank", "ginger", "donut", "frog", "brick", "xmas"];
const BACK = 3, GRAV = 9.9, LIFT = 6.7, BOOST = 18, MID = (FROM + TO) / 2; // BACK: seconds until a broken fence stands again
let save = { best: 0, plays: 0, sound: true, skin: "plank" }; try { Object.assign(save, JSON.parse(localStorage.getItem("snowrider"))); } catch { /* private window */ }
const R = renderer($("view"), debug); R.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.1, 600), props = new Props(scene), run = new Run(scene, props), sled = new Sled(scene), fx = new Fx(scene), mat = material(THREE.DoubleSide); cam.rotation.order = "YXZ"; scene.onBeforeRender = (r, s, c) => facing(c); sky(scene); light(R);
window.BASE = new URL("../", document.baseURI); const quality = ease(), film = new Film(R, { soft: plain || softer() || phone }); let looks = false; const dressed = surfaces(R, phone).then(() => { looks = true; });
let ratio = quality.now.ratio; function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(ratio); R.setSize(w, h, false); film.level = props.level = quality.now.level; film.size(w * ratio, h * ratio); cam.aspect = w / h; cam.fov = w < h ? 78 : 62; cam.updateProjectionMatrix(); } addEventListener("resize", size); size();

/* ---------- the room ---------- */
const flat = { kind: "room", a: -1e6, b: 1e6, y: 0, drop: 0, at: 0, run: 1 }; level(true); valley(HALF); sections.push(flat); Object.assign(run, { R: rng(7), solid: [], planks: [], line: [{ s: 0, x: 0 }] });
const show = (geo, x = 0, s = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, 0, -s); scene.add(o); return o; }, cast = (f) => { const t = new Tris(); f(t); return t.build(); }, stony = (f) => { const t = new Tris(); f(t); return join(rugged(t)); };
// Puts a shape's middle at the origin.
const middle = (g) => { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); return g.translate(-c.x, 0, -c.z); };
const onPond = (x, s, more = 0) => { const u = (x - POND[0]) / (POND[2] - more), v = (s - POND[1]) / (POND[3] - more); return u * u + v * v < 1 + 0.07 * Math.sin(Math.atan2(v, u) * 5); }, inPit = (x, s) => x > PIT[0] && x < PIT[1] && s > PIT[2] && s < PIT[3];
{ // the snow, with the ice in it and the hole for the gap
  const RR = rng(3), N = HALF / CELL + 1, D = 2, wet = (x, z) => { let n = 0; for (const [a, b] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) n += onPond(x + a, z + b) ? 0.2 : 0; return n; };
  for (let a = FROM / CELL - 1; a <= TO / CELL; a += 60) { const e = Math.min(a + 60, TO / CELL + 1), P = [], I = [], U = [], w = 2 * N * D + 1, m = (e - a) * D; for (let j = 0; j <= m; j++) for (let i = 0; i < w; i++) { const x = (i / D - N) * CELL, z = (a + j / D) * CELL, k = wet(x, z), edge = x >= PIT[0] - 0.1 && x <= PIT[1] + 0.1 && z >= PIT[2] - 0.1 && z <= PIT[3] + 0.1 ? 0 : 1; P.push(x, drift(x, z) * (1 - k) * edge * 0.8 - k * 0.03, -z); U.push(k, 0); } for (let j = 0; j < m; j++) for (let i = 0; i < w - 1; i++) { if (inPit(((i + 0.5) / D - N) * CELL, (a + (j + 0.5) / D) * CELL)) continue; const A = j * w + i; I.push(A, A + 1, A + w + 1, A, A + w + 1, A + w); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); show(dress(g, { layer: 0, scale: 0.5, snow: 1, kind: 3 })); }
  // The cliffs of the valley all the way round, with trees on top. DOWN: on the hill the snow rises to meet them, here it doesn't.
  const DOWN = 1.6, tree = (x, y, s) => props.add(RR.pick(["pineA", "pineB", "pineC"]), x, y - 0.35 - DOWN, s, { ry: RR() * 6, k: RR.range(0.9, 1.2) });
  for (const k of [-1, 1]) { for (let a = FROM - 30; a < TO + 30; a += 175) show(join(side(k, a, Math.min(a + 175, TO + 30), () => false))).position.y = -DOWN; for (let s = FROM; s < TO; s += RR.range(6, 12)) { const x = k * (HALF + RR.range(5, 14)); tree(x, shelf(x, s), s); } }
  valley(TO - MID); for (const k of [-1, 1]) { show(join(side(1, -HALF - 30, HALF + 30, () => false)).rotateY((k * Math.PI) / 2), 0, MID).position.y = -DOWN; for (let u = -HALF; u < HALF; u += RR.range(6, 12)) { const x = TO - MID + RR.range(5, 14); tree(-k * u, shelf(x, u), MID + k * x); } } valley(HALF);
}

/* ---------- what stands in it ---------- */
const gates = [], pets = [], sleds = [], gifts = [], puffs = [], fires = [], islands = []; let ball, bridge, strip, best, time = 0; const EMBER = rgb("lit:#ffab4d"); props.every = true;
// A fence that stands again a little after you have been through it.
function gate(x, s, o = {}) { const k = o.k || 1, g = { x, s, o, k, back: 0 }; run.bar("fence", x, s, 1.55 * k, 1.05 * k, o); g.solid = run.solid.at(-1); gates.push(g); }
const add = {
  start: () => show(cast((t) => { valley(NARROW); line(t, 0, false); valley(HALF); })),
  finish: ([x, s]) => { show(middle(cast((t) => { valley(NARROW); line(t, 0, true); valley(HALF); })), x, s); for (const k of [-1, 1]) run.solid.push({ kind: "arch", x: x + k * (NARROW - 3.2), s, r: 0.5, top: 7 }); },
  roll: ([x, s]) => { ball = { x, s, v: 4.5, it: props.add("ball", x, 0.75, s, { k: 0.7 }) }; run.solid.push((ball.solid = { kind: "ball", x, s, r: 0.9, top: 1.6 })); },
  bridge: ([x, s]) => { const xs = [-12, 0, 12]; bridge = { kind: "bridge", span: true, x, s, r: 0, top: SPAN.up, gates: xs.map((x) => ({ x, k: 0 })), deck: { a: 32, b: SPAN.half, lean: 0 } }; run.solid.push(bridge); show(stony((t) => { const { front, back, top } = ridge(t, bridge, rng(4)); for (const [i, e] of [[0, 1], [front.length - 1, -1]]) { const F = front[i], B = back[i], q = (a, b, c, d, hue) => (e > 0 ? t.quad(a, b, c, d, hue) : t.quad(b, a, d, c, hue)); for (let k = 0; k < 4; k++) q(B[k], F[k], F[k + 1], B[k + 1], k === 3 ? "ice" : k % 2 ? "rock" : "rock2"); q(B[4], F[4], top[1][i], top[2][i], "snow"); } })); for (const g of xs) gate(g, s - SPAN.half - jag(s, g) - 1, { k: 1.5 }); const RR = rng(2); for (let x = -27; x < 28; x += RR.range(4, 7)) { const d = RR.range(-4, 4); props.add(RR.pick(["bareA", "bareB", "pineA", "pineB"]), x, deckTop(bridge, s + d, x) - 0.1, s + d, { ry: x, k: RR.range(0.75, 1) }); } },
  pond: () => {},
  pit: ([x, s]) => { const [x0, x1, v0, v1] = PIT, w = (x1 - x0) / 2; run.R = rng(12); valley(w); islands.push(...run.plates({ rows: 2, long: 11, gap: 7.6, v0 }, 0).filter((f) => Math.abs(f.x) + f.wide < w - 1)); valley(HALF); const q = { ...flat, void: [v0, v1] }, l = [...gorge(q, v0, v1 + 1, w), ...islands.flatMap((f) => isle(f, flat))]; for (const k of [-1, 1]) l.push(sheet(Math.round((v1 - v0) * 2), 14, (u, v) => { const z = v0 + (v1 - v0) * u, y = -13.2 * v; return [k * (w + (v < 0.02 ? 0.02 : -0.25 * Math.sin(Math.min(1, v * 9) * Math.PI) + 0.3 * Math.sin(z * 0.9 + y * 0.6) * v - 1.4 * v)), y, -z]; }, { flip: k < 0, layer: 2, scale: 0.21, snow: 0.5, shade: (x, y) => 1 + y * 0.045 })); show(join(l), x); },
  score: ([x, s]) => { const { sign, letter } = board(scene); sign.position.set(x, 0, -s); best = letter; run.solid.push({ kind: "sign", x, s, half: 2, deep: 0.3, r: 0, top: 4 }); },
  pad: ([x, s]) => { strip = [x, s]; show(cast((t) => pad(t, { x: 0, s: 0, k: 0 })), x, s); },
  wall: ([x, s]) => { const g = stony((t) => barrier(t, { k: 1, s: 0 }, rng(5))), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - shelf(p.getX(i), -p.getZ(i))); show(middle(g), x, s); run.solid.push({ kind: "crag", x, s, half: 15.5, deep: 2.4, r: 0, top: 5 }); },
  bend: ([x, s]) => { show(middle(cast((t) => arrow(t, { a: 0, turn: 1 }, 0))), x, s); for (const k of [-1, 1]) run.solid.push({ kind: "arrow", x: x + k * 2.2, s, r: 0.3, top: 5 }); },
  flags: ([x, s]) => show(middle(cast((t) => rail(t, 0))), x, s),
  cliff: () => {},
};
function animal(k, x, s) {
  const g = PETS[k](), l = g.parts || (g.more ? [{ geo: g.more, at: g.at }] : []), o = new THREE.Mesh(g.body, mat), bits = l.map((p) => { const b = new THREE.Mesh(p.geo, mat); b.position.fromArray(p.at); o.add(b); return b; }), root = new THREE.Group(); root.scale.setScalar(2.82); root.position.set(x, 0, -s); root.add(o); scene.add(root); pets.push({ k, o, bits, x, s });
}
const see = blue();
for (const e of LIST) {
  const [x, s] = e.at;
  if (e.make) add[e.make](e.at);
  else if (e.pet) { animal(e.pet, x, s); run.solid.push({ kind: "pet", x, s, r: 0.5, top: 1.8 }); }
  else if (e.sled) { const q = new Sled(scene); q.wear(e.sled); q.root.position.set(x, 0.03, -s); q.root.rotation.y = 2.55; if (e.ghost) q.root.traverse((m) => { if (m.isMesh) m.material = see.mat; }); sleds.push({ q, x, s }); run.solid.push({ kind: "sled", x, s, r: 1.15, top: 0.5 }); }
  else if (e.puff) puffs.push({ x, s, how: e.puff, t: 0 });
  else if (e.kind === "fence") gate(x, s);
  else if (e.kind === "fallen") run.bar("fallen", x, s, 2.3, 1.05);
  else if (e.kind === "gift" || e.kind === "giftB") gifts.push({ x, s, kind: e.kind, back: 0, it: props.add(e.kind, x, 0, s, { k: 1.1 }) });
  else if (e.kind === "double") { const it = props.add("double", x, -0.05, s); for (const [kind, k] of [["doubleA", -1], ["doubleB", 1]]) { const [a, b, h] = DECK[kind]; run.solid.push({ kind, x, s: s + k * STEP, r: 3, top: it.y + h, it, deck: { a, b, lean: 0 } }); } }
  else if (e.kind === "post" || e.kind === "board") props.add(e.kind, x, e.kind === "post" ? 0.42 : 0.3, s);
  else if (e.kind) { run.put(e.kind, x, s, { ry: 0 }); if (run.solid.at(-1).deck) run.solid.at(-1).deck.lean = 0; if (e.kind === "fire") fires.push(props.add("flames", x, 0, s)); }
}
for (const s of GATES) for (let i = -2; i <= 2; i++) gate(i * 3, s);

/* ---------- a sign with the code for each ---------- */
const COLS = 8, CW = 384, CH = 224, art = document.createElement("canvas"); art.width = COLS * CW; art.height = Math.ceil(LIST.length / COLS) * CH; const tex = new THREE.CanvasTexture(art); tex.anisotropy = 8; const ink = new THREE.MeshBasicMaterial({ map: tex }); inks.push(ink); const W = 2.5, HI = (W * CH) / CW;
const boards = crowd(scene, join([facet(new THREE.BoxGeometry(0.2, 2.2, 0.2), "bark", { p: [0, 0.9, -0.1] }), facet(new THREE.BoxGeometry(W + 0.24, HI + 0.24, 0.12), "bark2", { p: [0, 2.25, 0] })]), mat, LIST.length), spin = new THREE.Matrix4();
const signs = LIST.map((e, i) => { const [x, s] = e.at, g = new THREE.PlaneGeometry(W, HI).translate(0, 2.25, 0.075), u = g.attributes.uv, c = i % COLS, r = Math.floor(i / COLS); for (let n = 0; n < 4; n++) u.setXY(n, (c + u.getX(n)) / COLS, 1 - ((r + 1 - u.getY(n)) * CH) / art.height); const o = new THREE.Mesh(g, ink); const D = e.deep ?? e.r; if (e.r > 8) o.position.set(x - (Math.sign(x) || -1) * 4.5, 0, -(s - D - 1.8)); /* a wide one has it in front */ else o.position.set(x ? x - Math.sign(x) * (e.r + 1.7) : 5, 0, -(s - (x ? D : 1) - 0.8)); if (e.make === "cliff") o.position.set(HALF - 4, 0, -(s - 4)); scene.add(o); return o; });
function write() {
  const g = art.getContext("2d"); g.textAlign = "center"; LIST.forEach((e, i) => {
    const X = (i % COLS) * CW, Y = Math.floor(i / COLS) * CH, fit = (t, px) => { for (g.font = `600 ${px}px "Barlow Condensed"`; g.measureText(t).width > CW - 30; g.font = `600 ${--px}px "Barlow Condensed"`); return px; }, put = (t, y, px, hue) => { g.font = `600 ${px}px "Barlow Condensed"`; g.fillStyle = hue; g.fillText(t, X + CW / 2, Y + y); };
    g.fillStyle = "#3a2a1c"; g.fillRect(X, Y, CW, CH); put(e.code, 116, fit(e.code, 112), "#f4e3c4"); const w = e.name.split(" "); let a = ""; while (w.length && (a + w[0]).length < 19) a += w.shift() + " "; const b = w.join(" "), px = Math.min(fit(a.trim(), b ? 34 : 42), fit(b, 34 + (b ? 0 : 8))); if (b) { put(a.trim(), 160, px, "#ffffff"); put(b, 200, px, "#ffffff"); } else put(a.trim(), 176, px, "#ffffff");
  }); tex.needsUpdate = true;
}

/* ---------- riding ---------- */
const P = { x: 0, s: -14, y: 0, vx: 0, vs: 0, vy: 0, yaw: 0, rate: 0, air: false, airT: 0, want: 0, coyote: 0, deck: null, ice: false, rush: 0, safe: [0, -14], look: 0, tip: 0, pitch: 0, roll: 0, lean: 0, spit: 0, v: 0 }, input = { x: 0, y: 0, fast: false }, view = { far: 0, x: 0, y: 0, held: false }, r1 = () => Math.random() * 2 - 1;
let bump = 0, bumpV = 0, here = null;
const mine = (k) => { sled.wear(SKINS.includes(k) ? k : "plank"); const all = Object.keys(PETS); sled.pet(all[Math.floor(Math.random() * all.length)]); }; mine(save.skin);
const shards = (n, up = 3) => { for (let i = 0; i < n; i++) fx.shard(P.x + r1() * 0.8, P.y + 0.1, -P.s + r1() * 0.8, P.vx * 0.6 + r1() * 4, 1 + Math.random() * up, -P.vs * 0.6 + r1() * 4, 0.03 + Math.random() * 0.07, 0.35 + Math.random() * 0.45); };
const on = (o, x, s) => onDeck(o, x, s) && (!o.span || Math.abs(x - o.x) < 32);
// How high the ground is under you, or null over the gap.
function floor(x, s) { if (!inPit(x, s)) return 0; const cx = (PIT[0] + PIT[1]) / 2; let y = null; for (const f of islands) if (inside(f, x - cx, s)) y = Math.max(y ?? -9, f.up); return y; }
const near = (o) => clamp(1.12 - Math.hypot(cam.position.x - o.x, cam.position.z + o.s) / 55, 0, 1); run.thud = (o, k) => sound.plank(k * near(o));
// Push the sled back out of something, and take away the speed that went into it.
function shove(nx, ns, dx, ds) { const l = Math.hypot(nx, ns) || 1, into = -(P.vx * nx + P.vs * ns) / l; P.x += dx; P.s += ds; if (into <= 0) return; P.vx += (nx / l) * into * 1.35; P.vs += (ns / l) * into * 1.35; if (into > 1.5) { sound.knock(Math.min(1, into / 15), sled.plastic); bumpV -= Math.min(2.5, into * 0.15); shards(Math.min(16, into), 2); } }
function hit(o) {
  const dx = P.x - o.x, ds = P.s - o.s, m = 0.55; if (Math.abs(ds) > 12 || (o.span ? Math.abs(dx) > 33 : Math.abs(dx) > 20)) return;
  const top = o.deck ? deckTop(o, P.s, P.x) : o.top; if (P.y > top - 0.35 || P.deck === o) return;
  if (o.half) { const a = o.half + m - Math.abs(dx), b = o.deep + m - Math.abs(ds); if (a <= 0 || b <= 0) return; if (o.kind === "fence") return P.v > 2 ? through(o) : shove(0, Math.sign(ds) || -1, 0, (Math.sign(ds) || -1) * b); return a < b ? shove(Math.sign(dx), 0, Math.sign(dx) * a, 0) : shove(0, Math.sign(ds), 0, Math.sign(ds) * b); }
  if (o.span) { const deep = o.deck.b + jag(o.s, P.x) * Math.sign(ds) + m - Math.abs(ds), side = o.deck.a + m - Math.abs(dx); if (deep <= 0 || side <= 0 || within(o, P.x, P.s, P.y, 0.45)) return; const g = o.gates.find((g) => Math.abs(P.x - g.x) < DOOR[0] + 0.4); if (g && deep > 0.6) return shove(Math.sign(g.x - P.x), 0, Math.sign(g.x - P.x) * 0.05, 0); return side < deep ? shove(Math.sign(dx), 0, Math.sign(dx) * side, 0) : shove(0, Math.sign(ds), 0, Math.sign(ds) * Math.min(deep, 0.6)); }
  if (o.deck?.pitch) { const a = o.deck.a + m - Math.abs(dx), b = o.deck.b + m - Math.abs(ds); if (a <= 0 || b <= 0) return; return a < b ? shove(Math.sign(dx), 0, Math.sign(dx) * a, 0) : shove(0, Math.sign(ds), 0, Math.sign(ds) * b); }
  const A = (o.deck?.a ?? o.r) + m * 0.8, B = (o.deck?.b ?? o.r) + m * 0.8, q = Math.hypot(dx / A, ds / B); if (q >= 1) return;
  if (o.kind === "doubleB" && ds < 0 && P.vs > 6 && P.y > 0.6) return boost(); // the edge where a double rock's two halves meet throws you, as on the hill
  const k = q < 0.01 ? 1 : 1 / q - 1; shove(dx / (A * A) || 0, ds / (B * B) || -1e-3, (dx || 0.01) * k, ds * k);
}
function boost() { P.vy = BOOST; P.y += 1; P.air = true; P.airT = 0.3; P.deck = null; bumpV -= 3; sound.boost(); shards(50, 6); }
function through(o) { const g = gates.find((g) => g.solid === o), v = P.v, gx = P.vx / v, gs = P.vs / v; run.smash(o, gx, gs, v); g.solid = null; g.back = time + BACK; sound.fence(near(o)); for (let i = 0; i < 12; i++) fx.shard(o.x + r1() * 1.3, Math.random(), -o.s, P.vx * 0.6 + r1() * 3, 1 + Math.random() * 3, -P.vs * 0.6 + r1() * 3, 0.03 + Math.random() * 0.05, 0.5 + Math.random() * 0.4); }
// Free steering: push, brake and go backwards, turn on the spot. The runners hold the snow, so you mostly go where you point; on ice you slide.
function ride(dt) {
  P.rate = damp(P.rate, input.x * lerp(2.8, 1.9, smooth(4, 30, P.v)), 11, dt); P.yaw += P.rate * dt * (P.air ? 0.8 : 1);
  const S = Math.sin(P.yaw), C = Math.cos(P.yaw); let go = P.vx * S + P.vs * C, side = P.vx * C - P.vs * S; const hold = P.ice ? 0.3 : 1; P.rush = Math.max(0, P.rush - dt);
  if (!P.air) { const top = P.rush ? 42 : input.fast ? 33 : 21; if (input.y > 0) go = go < top * input.y ? Math.min(top * input.y, go + (P.rush ? 40 : 16) * hold * dt) : damp(go, top * input.y, 1.5, dt); else if (input.y < 0) go = go > 0 ? Math.max(0, go + 28 * hold * input.y * dt) : Math.max(-8, go + 12 * hold * input.y * dt); else go = damp(go, 0, P.v < 3 ? 1.4 : 0.4, dt); side = damp(side, 0, P.ice ? 0.45 : 5.5, dt); }
  P.vx = go * S + side * C; P.vs = go * C - side * S; P.x += P.vx * dt; P.s += P.vs * dt; P.v = Math.hypot(P.vx, P.vs); P.go = go; P.side = side;
  for (const o of run.solid) hit(o); // fences drop out of the list while it runs: smash() makes a new one
  for (const k of [-1, 1]) { const w = wallAt(P.s, k) - 0.8; if (P.x * k > w) shove(-k, 0, k * w - P.x, 0); } if (P.s < FROM + 1.2) shove(0, 1, 0, FROM + 1.2 - P.s); if (P.s > TO - 1.2) shove(0, -1, 0, TO - 1.2 - P.s);
  let y = floor(P.x, P.s); P.deck = null; for (const o of run.solid) if (o.deck && Math.abs(o.s - P.s) < 12 && on(o, P.x, P.s)) { const h = deckTop(o, P.s, P.x); if (h <= P.y + 0.4 && h > (y ?? -99)) { y = h; P.deck = o; } }
  P.want = Math.max(0, P.want - dt); P.coyote = P.air ? Math.max(0, P.coyote - dt) : 0.1;
  if (P.want && P.coyote) { P.vy = LIFT; P.air = true; P.airT = P.want = P.coyote = 0; P.y += 0.02; P.deck = null; sound.jump(); shards(10); }
  if (P.air || y === null || P.y > y + 0.3) { if (!P.air) { P.air = true; P.airT = 0; P.vy = 0; } P.airT += dt; P.vy -= GRAV * dt; P.y += P.vy * dt; if (y !== null && P.vy <= 0 && P.y <= y && P.y > y - 0.45) { const k = clamp(-P.vy / 14, 0, 1); P.y = y; P.air = false; if (P.airT > 0.15) { bumpV -= 1.5 + 3 * k; sound.land(k); shards(10 + 40 * k); } P.vy = 0; } if (P.y < -9) again(); }
  else P.y = y;
  if (!P.air && !P.deck && (P.x < PIT[0] - 2 || P.x > PIT[1] + 2 || P.s < PIT[2] - 2 || P.s > PIT[3] + 2)) P.safe = [P.x, P.s];
  P.ice = !P.air && !P.deck && onPond(P.x, P.s); if (!P.air && strip && Math.abs(P.x - strip[0]) < 2.9 && Math.abs(P.s - strip[1]) < 5.5 && input.y > 0) { if (!P.rush) sound.boost(0.5); P.rush = 0.7; }
}
// Down the gap: back to where you last stood on the snow.
function again() { sound.land(1); Object.assign(P, { x: P.safe[0], s: P.safe[1], y: 0, vx: 0, vs: 0, vy: 0, air: false }); shards(30); }
// Straight to a model: in front of it, looking at it.
function visit(code) { const e = LIST.find((e) => e.code === code); if (!e) return false; const [x, s] = e.at; Object.assign(P, { x, s: s - (e.deep ?? e.r) - 4 - Math.min(6, e.r * 0.6) - (/pine|bare/.test(e.kind) ? 6 : 0), y: 0, vx: 0, vs: 0, vy: 0, yaw: 0, rate: 0, air: false, deck: null, look: 0 }); if (e.make === "cliff") Object.assign(P, { x: HALF - 14, s, yaw: Math.PI / 2, look: Math.PI / 2 }); P.safe = [P.x, P.s]; return true; }

/* ---------- each frame ---------- */
const eye = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3(), aim = new THREE.Euler(0, 0, 0, "YXZ"), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion();
function live(real) {
  run.fall(real);
  for (const g of gates) { if (!g.solid && time > g.back && Math.hypot(P.x - g.x, P.s - g.s) > 3.5) { run.bar("fence", g.x, g.s, 1.55 * g.k, 1.05 * g.k, g.o); g.solid = run.solid.at(-1); g.grow = 0; } if (g.grow < 1 && g.solid) { g.grow = Math.min(1, g.grow + real * 4); g.solid.it.k = g.k * lerp(0.2, 1, smooth(0, 1, g.grow)); props.touch(g.solid.it); } }
  for (const g of gifts) { if (g.it) { g.it.ry += real * 1.4; props.touch(g.it); if (Math.hypot(P.x - g.x, P.s - g.s) < 1.5 && P.y < 1.4) { props.drop(g.it); g.it = null; g.back = time + BACK; sound.gift(); if (g.kind === "giftB") fx.blue({ x: g.x, y: 0, s: g.s }); } } else if (time > g.back && Math.hypot(P.x - g.x, P.s - g.s) > 2.5) g.it = props.add(g.kind, g.x, 0, g.s, { k: 1.1 }); }
  { const b = ball, x = LIST.find((e) => e.make === "roll").at[0]; b.x += b.v * real; if (Math.abs(b.x - x) > 5) { b.x = x + Math.sign(b.v) * 5; b.v *= -1; } b.it.x = b.solid.x = b.x; b.it.rz -= b.v * real; props.touch(b.it); }
  sparks(fires, real, P.s, fx, EMBER);
  const close = (o, d) => Math.hypot(P.x - o.x, P.s - o.s) < d;
  for (const a of pets) if (close(a, 90)) a.o.position.y = MOVE[a.k](a.o, a.bits[0], time + a.x, 0, false, a.bits[1]) || 0; for (const { q, x, s } of sleds) if (close({ x, s }, 90)) q.update(time, 0, false, 0);
  for (const p of puffs) if (close(p, 60) && (p.t += real) > (p.how === "blue" ? 0.9 : 0.03)) { p.t = 0; if (p.how === "blue") fx.blue({ x: p.x, y: 0.4, s: p.s }); else fx[p.how](p.x + r1() * 0.3, 0.2, -p.s + r1() * 0.3, r1() * 1.6, 4 + Math.random() * 3, r1() * 1.6, 0.04 + Math.random() * 0.06, 1.1 + Math.random() * 0.6); }
}
function label() {
  let best = null, least = 15; const S = Math.sin(P.yaw), C = Math.cos(P.yaw); for (const e of LIST) { const dx = e.at[0] - P.x, ds = e.at[1] - P.s, l = Math.hypot(dx, ds) || 1, D = e.deep ?? e.r, wide = e.make === "bridge" ? 32 : e.make === "start" || e.make === "finish" ? 14 : e.r, d = Math.max(0, Math.hypot(Math.max(0, Math.abs(dx) - wide), Math.max(0, Math.abs(ds) - D))) + 5 * (1 - (dx * S + ds * C) / l) + Math.min(l, 40) * 0.05; if (d < least) { least = d; best = e; } }
  if (best === here) return; here = best; $("here").hidden = !best; if (best) { $("here").querySelector("b").textContent = best.code; $("here").querySelector("span").textContent = best.name; }
}
function step(real) {
  time += real; const n = Math.ceil(real / 0.008); for (let i = 0; i < n; i++) ride(real / n); live(real);
  P.pitch = damp(P.pitch, P.air ? clamp(P.vy / 22, -0.3, 0.3) : 0, P.air ? 2.6 : 13, real); P.roll = damp(P.roll, P.deck?.deck.pitch ? Math.atan(-P.deck.deck.pitch * clamp((P.x - P.deck.x) / 0.6, -1, 1) * Math.cos(P.yaw)) : 0, 9, real); P.lean = damp(P.lean, -P.rate * 0.05 * smooth(1, 10, P.v), 12, real);
  sled.root.position.set(P.x, P.y + 0.03, -P.s); sled.root.rotation.set(P.pitch, -P.yaw, P.roll); sled.tip.rotation.z = P.lean; sled.tip.position.y = !P.air && P.v > 1 ? Math.abs(Math.sin(time * 29)) * 0.012 : 0;
  if (!P.air && !P.ice) { P.spit += real * (P.v * 2.5 + Math.abs(P.side) * 14); while (P.spit > 1) { P.spit--; const k = Math.random() < 0.5 ? -1 : 1, z = Math.random() * 1.7 - 1.05, c = Math.cos(P.yaw), s = Math.sin(P.yaw), w = k * 0.58; fx.chunk(P.x + w * c - z * s, P.y + 0.04, -P.s + w * s + z * c, P.vx * 0.8 + k * c, 0.4 + Math.random() * 1.1, -P.vs * 0.8 + r1(), 0.03 + Math.random() * 0.06, 0.18 + Math.random() * 0.25); } }
  // The camera of the game, except that you can turn all the way round, look about and move further away.
  if (!view.held && P.v > 3) { view.x = damp(view.x, 0, 3, real); view.y = damp(view.y, 0, 3, real); }
  bumpV += (-bump * 150 - bumpV * 15) * real; bump = clamp(bump + bumpV * real, -0.4, 0.4); P.look = damp(P.look, P.yaw, 8, real); P.tip = damp(P.tip, calm ? 0 : -0.09 * P.rate * smooth(3, 18, P.v), 10, real); const f = view.far; q4.setFromEuler(aim.set(P.pitch * 0.6, -P.look + view.x, 0)); up.set(0, 1, 0); back.set(0, 0, 1).applyQuaternion(q4); eye.copy(sled.root.position).addScaledVector(up, 1.5 + bump * 0.75 + f * 0.42).addScaledVector(back, 1.45 + f); q4.multiply(q5.setFromEuler(aim.set(-0.08 + bump * 0.14 - Math.min(f, 6) * 0.03 + view.y, 0, P.tip))); eye.y = Math.max(eye.y, 0.3); cam.position.copy(eye); cam.quaternion.copy(q4); cam.updateMatrixWorld();
  sled.update(time, P.rate / 2.8, P.air, P.v); fx.update(real, cam.position, time); if (P.v > 1 || P.air) sound.ride(P.v, P.air, clamp(P.rate / 2.8 + P.side * 0.06, -1, 1) * smooth(1, 8, P.v), 0, P.ice); else sound.quiet();
  signs.forEach((o, i) => { const a = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); o.rotation.y = a; o.visible = o.position.distanceTo(cam.position) < 170; boards.put(i, spin.makeRotationY(a).setPosition(o.position)); }); boards.show(signs.length);
  label(); shine(time, P, P.s, props, fires, R); props.at(P.s); props.draw();
}
let last = 0, raw = 0, cnt = 0; const draw = () => { if (looks) film.shoot(scene, cam, { time, blur: calm ? 0 : 0.4 }); };
function frame(now) { requestAnimationFrame(frame); const gap = (now - last) / 1000; last = now; raw += gap; cnt++; if (raw > 1.5) { if (looks && quality.look(cnt / raw)) { ratio = quality.now.ratio; size(); } raw = cnt = 0; } step(clamp(gap, 0.001, 0.05)); draw(); if (looks) check(R); }

/* ---------- controls ---------- */
const keys = new Set(), any = (...l) => l.some((k) => keys.has(k)), steer = () => { input.x = any("KeyD", "ArrowRight") - any("KeyA", "ArrowLeft"); input.y = any("KeyW", "ArrowUp") - any("KeyS", "ArrowDown"); input.fast = any("ShiftLeft", "ShiftRight"); }, jump = () => { P.want = 0.13; }, leave = () => { location.href = "../"; };
const list = $("list"), code = $("code"), open = (v) => { $("find").hidden = !v; keys.clear(); steer(); if (v) { code.value = ""; sift(); code.focus(); } else document.activeElement?.blur(); }, go = (c) => { if (visit(c)) open(false); };
for (const [k, name] of Object.entries(GROUPS)) { const h = document.createElement("h2"), d = document.createElement("div"); h.textContent = `${k}: ${name}`; for (const e of LIST.filter((e) => e.code[0] === k).sort((a, b) => a.code.localeCompare(b.code))) { const b = document.createElement("button"), n = document.createElement("b"); b.type = "button"; n.textContent = e.code; b.append(n, e.name); b.onclick = () => go(e.code); d.append(b); } list.append(h, d); }
// Only the codes are searched, not the names.
function sift() { const t = code.value.trim().toLowerCase(); for (const d of list.querySelectorAll("div")) { let n = 0; for (const b of d.children) { b.hidden = !b.firstChild.textContent.toLowerCase().includes(t); n += !b.hidden; } d.hidden = d.previousSibling.hidden = !n; } } code.oninput = sift;
$("find").querySelector("form").onsubmit = (e) => { e.preventDefault(); const c = code.value.trim().toUpperCase(); if (LIST.some((e) => e.code === c)) return go(c); const first = [...list.querySelectorAll("div button")].find((b) => !b.hidden); if (code.value.trim() && first) first.click(); };
// It is always day in here, or always night, so you can look at things for as long as you like. At night every tree has its lights on.
function hours(night = clock.hold !== 0.7) { clock.hold = night ? 0.7 : 0.2; $("hour").textContent = night ? "Make it day" : "Make it night"; $("hour").blur(); } clock.hold ??= 0.2; if (clock.hold === 0.7) hours(true); $("hour").onclick = () => hours();
$("open").onclick = () => open(true); $("shut").onclick = () => open(false); $("back").onclick = leave;
let loud = save.sound; const say = () => { sound.toggle(loud); $("mute").textContent = loud ? "Sound off" : "Sound on"; }; say(); $("mute").onclick = () => { loud = !loud; say(); $("mute").blur(); };
addEventListener("keydown", (e) => { if (e.code === "F9") { e.preventDefault(); return leave(); } if (e.altKey || e.ctrlKey || e.metaKey) return; if (!$("find").hidden) { if (e.code === "Escape") open(false); return; } if (/^Arrow|^Space$/.test(e.code)) e.preventDefault(); if (e.repeat) return; sound.start(); keys.add(e.code); steer(); if (e.code === "Space") jump(); if (e.code === "KeyF") { e.preventDefault(); open(true); } if (e.code === "KeyN") hours(); if (/^Digit[1-6]$/.test(e.code)) mine(SKINS[e.code[5] - 1]); });
addEventListener("keyup", (e) => { keys.delete(e.code); steer(); }); addEventListener("blur", () => { keys.clear(); steer(); });
// Mouse: drag to look round. Finger: drag to ride, a tap or a second finger jumps.
let grab = null; const cv = $("view"); cv.addEventListener("pointerdown", (e) => { sound.start(); if (grab) { jump(); return; } grab = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), touch: e.pointerType === "touch" }; cv.setPointerCapture(e.pointerId); view.held = !grab.touch; });
cv.addEventListener("pointermove", (e) => { if (e.pointerId !== grab?.id) return; if (grab.touch) { const d = (v) => (Math.abs(v) < 0.12 ? 0 : clamp(v, -1, 1)); input.x = d((e.clientX - grab.x0) / 70); input.y = d((grab.y0 - e.clientY) / 70); } else { view.x -= (e.clientX - grab.x) * 0.005; view.y = clamp(view.y - (e.clientY - grab.y) * 0.004, -0.9, 0.9); } grab.x = e.clientX; grab.y = e.clientY; });
for (const k of ["pointerup", "pointercancel"]) cv.addEventListener(k, (e) => { sound.wake(); if (e.pointerId !== grab?.id) return; if (grab.touch && performance.now() - grab.at < 250 && Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 12) jump(); grab = null; view.held = false; steer(); });
cv.addEventListener("wheel", (e) => { e.preventDefault(); view.far = clamp(view.far + e.deltaY * 0.01, 0, 14); }, { passive: false });
if (debug) window.room = { clock, P, LIST, input, view, run, gates, gifts, islands, film, R, pets, sleds, signs, scene, cam, props, fx, step, draw, visit, floor, jump, sled, bridge, get here() { return here?.code; } };
Promise.all([document.fonts?.load('600 40px "Barlow Condensed"'), dressed]).catch(() => {}).then(() => { write(); best(save); step(0.001); document.body.dataset.ready = 1; sound.warm(); if (!/[?&]still/.test(location.search)) requestAnimationFrame((t) => { last = t; frame(t); }); });
