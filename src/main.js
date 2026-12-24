import * as THREE from "three";
import { NAMES, World } from "./world.js";
import { GEYSER, GRAVITY, HALF, EDGE, bend, centre, heading, speedAt } from "./track.js";
import { Tub } from "./tub.js";
import { TUBS } from "./props.js";
import { Sky } from "./look.js";
import { Dust } from "./dust.js";
import { sound } from "./audio.js";
import { clamp, damp, lerp, smooth } from "./util.js";

const $ = (id) => document.getElementById(id), debug = /[?&]debug/.test(location.search), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FOAM = 12; // bars of soap for one foam shield
const store = { get() { try { return JSON.parse(localStorage.getItem("slippery-slope")) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem("slippery-slope", JSON.stringify(v)); } catch { /* private window */ } } };
const save = { best: 0, soap: 0, runs: 0, tub: "avocado", sound: true, ...store.get() };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $("view"), antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: debug }); }
catch { document.body.className = "broken"; throw new Error("WebGL is not available"); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, 0.08, 420);
const sky = new Sky(scene), world = new World(scene), tub = new Tub(scene), dust = new Dust(scene);
let ratio = Math.min(devicePixelRatio || 1, 2), wide = 1, H = 800;
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; wide = w / h; H = h * ratio; }
addEventListener("resize", size); size();

/* ---------- state ---------- */
const P = { s: 0, u: 0, y: 0, v: 0, vu: 0, vy: 0, air: false, steer: 0, coyote: 0, want: 0, soap: 0, fill: 0, shield: false, safe: 0, combo: 0, comboT: 0, airT: 0, big: false, launched: 0, shaves: 0 };
let mode = "title", time = 0, t0 = 0, shake = 0, cause = "", endT = 0, skyTo = 0, look = 0, camY = 0, blend = 0, tilt = 0, auto = false, slow = 1;
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eye2 = new THREE.Vector3(), aim2 = new THREE.Vector3();

function begin(seed = (Math.random() * 1e9) | 0) {
  world.reset(seed); tub.reset(); dust.clear();
  Object.assign(P, { s: 0, u: 0, v: 0, vu: 0, vy: 0, air: false, steer: 0, coyote: 0, want: 0, soap: 0, fill: 0, shield: false, safe: 0, combo: 0, comboT: 0, airT: 0, shaves: 0 });
  P.y = world.track.ground(0, 0); skyTo = 0; sky.set(0); camY = P.y; slow = 1; cause = "";
}
function title() { mode = "title"; begin(7); blend = 0; ui(); sound.mood(0.3); }
function play() { sound.start(); if (mode !== "title") { begin(); blend = 1; } else { const s = (Math.random() * 1e9) | 0; begin(s); blend = 0; } mode = "ride"; t0 = time; P.v = 7; sound.mood(0.3); ui(); $("view").focus({ preventScroll: true }); if (!save.runs) say("Steer with ← →  Jump with space", 4, "hint"); }
function pause(v = mode === "ride") { if (v && mode === "ride") { mode = "pause"; sound.hush(); sound.mood(0.1); } else if (!v && mode === "pause") { mode = "ride"; sound.mood(0.3); } ui(); }

/* ---------- riding ---------- */
function ride(dt) {
  const k = world.track, zone = k.zoneAt(P.s), ice = zone.ice && P.s > zone.from + 20 && P.s < zone.to - 14;
  if (auto) pilot();
  const push = clamp(input.x, -1, 1); P.steer = damp(P.steer, push, 14, dt);
  P.v = damp(P.v, speedAt(P.s), P.s < 60 ? 1.1 : 0.7, dt);
  const s0 = P.s; P.s += P.v * dt;
  // Sideways: skis carve, ice slides, banks push you back to the middle.
  const grip = P.air ? 1.6 : ice ? 2.1 : 7, reach = 9 + P.v * 0.17, a = Math.abs(P.u) - HALF;
  P.vu = damp(P.vu, push * reach, grip, dt);
  if (!P.air && a > 0) P.vu -= Math.sign(P.u) * a * 3.1 * dt;
  P.vu -= bend(P.s) * P.v * P.v * 0.25 * dt; P.u += P.vu * dt;
  if (Math.abs(P.u) > EDGE - 1) { P.u = Math.sign(P.u) * (EDGE - 1); P.vu *= -0.15; }

  // Up and down.
  P.want = Math.max(0, P.want - dt); P.coyote = P.air ? Math.max(0, P.coyote - dt) : 0.1; P.safe = Math.max(0, P.safe - dt);
  const g = k.ground(P.u, P.s), before = k.ground(P.u, s0), lipVy = P.vy;
  const fall = P.vy - GRAVITY * dt, y = P.y + (P.air ? (P.vy + fall) / 2 * dt : P.vy * dt - GRAVITY * dt * dt);
  if (!P.air) {
    if (g === null || g < y - 0.16) { P.air = true; P.airT = 0; P.top = P.y; P.vy = clamp(lipVy, -20, 16); P.y += P.vy * dt; }
    else { P.vy = clamp((g - (before ?? g)) / dt, -26, 17); P.y = g; }
  } else {
    P.vy = fall; if (!input.jump && P.launched > 0 && P.vy > P.launched * 0.5) P.vy -= 26 * dt;
    P.airT += dt; P.y = y; P.top = Math.max(P.top, y);
    if (g !== null && P.y <= g) {
      if (P.y < g - 1.15 && P.inGap) return crash(P.inGap.deck ? "the far side" : "the ice");
      const hit = clamp((g - before) / dt - P.vy, 0, 30); P.air = false; P.y = g; P.launched = 0; tub.squash = clamp(hit / 16, 0.15, 1.1); shake = Math.max(shake, hit * 0.012); sound.land(clamp(hit / 26, 0, 1)); splat(hit);
      if (P.airT > 1.45) { say(P.airT > 1.9 ? "Enormous air" : "Big air"); gain(3); if (P.airT > 1.7) sound.quack(); }
      P.vy = clamp((g - (before ?? g)) / dt, -26, 17);
    }
  }
  P.inGap = k.gapAt(P.s) || (P.air ? P.inGap : null); if (!P.air) P.inGap = null;
  const here = k.gapAt(P.s); if (here && P.y < k.base(here.from) - (here.deck ? 5 : 1.5)) return crash(here.deck ? "the gorge" : "the lake", !here.deck);
  if (P.want > 0 && (!P.air || P.coyote > 0)) { P.vy = Math.max(P.vy, k.slope(P.s) * P.v) + 9.4; P.launched = P.vy; P.air = true; P.airT = 0; P.top = P.y; P.y += 0.05; P.want = P.coyote = 0; sound.jump(); puffs(8, 2.4); }

  for (const v of world.vents) if (!v.done && P.s > v.s - v.r && P.s < v.s + v.r && Math.abs(P.u - v.u) < v.r && P.y < k.base(v.s) + 1.6) { v.done = true; P.vy = k.slope(P.s) * P.v + GEYSER; P.air = true; P.airT = 0; P.launched = 0; P.y += 0.1; P.top = P.y; sound.geyser(); shake = 0.35; const q = tub.root.position; dust.burst(q.x, q.y, q.z, 40, 7, { size: 0.9, life: 1.1, grow: 1.4, alpha: 0.55, pull: -2 }, -P.v * 0.6); }
  for (const q of world.gates) if (!q.done && P.s >= q.s) { q.done = true; if (q.slalom) { if (Math.abs(P.u - q.u) < q.w) { gain(1); sound.close(); } } else { say(q.z.name, 1.5, "zone"); sound.gate(); if (q.z.n && q.z.n % 2 === 0) skyTo++; } }

  // Soap.
  P.comboT -= dt; if (P.comboT <= 0) P.combo = 0;
  for (const b of world.soaps) if (b.item.on && Math.abs(b.s - P.s) < 1.9 && Math.abs(b.u - P.u) < 1.55 && Math.abs(b.y - (P.y + 0.9)) < 1.9) { b.item.on = false; world.pools.touch(b.item); sound.soap(P.combo++); P.comboT = 1.1; gain(1); const w = b.item; dust.burst(w.x, w.y, w.z, 7, 3, { size: 0.16, life: 0.5, pull: 3 }, -P.v); }

  // Things that hurt.
  for (const o of world.solid) {
    if (o.gone || Math.abs(o.s - P.s) > 6) continue;
    const du = Math.abs(o.u - P.u) - o.w - 0.62, ds = Math.abs(o.s - P.s) - o.d - 1.05, up = P.y - (o.item.y - (o.lift || 0));
    if (du < 0 && ds < 0 && up < o.h * 0.88) {
      if (P.safe > 0 || P.shield) { if (P.shield) { P.shield = false; P.fill = 0; P.safe = 1.3; sound.pop(); shake = 0.5; say("Saved by the foam"); const q = tub.root.position; dust.burst(q.x, q.y + 1, q.z - 1, 60, 8, { size: 0.35, life: 1 }, -P.v * 0.8); } o.gone = true; o.item.on = false; world.pools.touch(o.item); dust.burst(o.item.x, o.item.y + 1, o.item.z, 26, 7, { size: 0.45, life: 0.9 }, -P.v * 0.5); continue; }
      return crash(NAMES[o.kind]);
    }
    if (!o.passed && P.s > o.s + o.d + 0.6) { o.passed = true; if (P.safe <= 0 && P.v > 15 && du < 0.75) { P.shaves++; say("Close shave"); sound.close(); gain(1); } }
  }
  if (!P.air) spray(dt, push, ice);
  sound.ride(P.v, !P.air, P.steer, ice);
}
function gain(n) { P.soap += n; if (!P.shield) { P.fill += n; if (P.fill >= FOAM) { P.fill = FOAM; P.shield = true; sound.shield(); say("Foam shield ready"); } } bump(); }
function pilot() { // for tests: look ahead, pick the clearest line, jump the gaps
  const s = P.s, line = world.safe(s + P.v * 0.4); let bestU = line, best = 1e9;
  for (let u = -9.5; u <= 9.5; u += 0.5) {
    let c = Math.abs(u - line) * 1.2 + Math.abs(u - P.u) * 0.3;
    for (const o of world.solid) { if (o.gone) continue; const m = world.movers.find((q) => q.o === o), t = (o.s - s) / (P.v - (m?.type === "chair" ? m.v : 0)); if (t < -0.08 || t > 1.5) continue; const ou = o.u + (m?.type === "goat" ? m.v * t : 0), at = lerp(P.u, u, Math.min(1, t / 0.5)); if (Math.abs(at - ou) < o.w + 1) c += 60 * (1.6 - t); }
    if (c < best) { best = c; bestU = u; }
  }
  input.x = clamp((bestU - P.u) * 0.6 - P.vu * 0.04, -1, 1); input.jump = P.air;
  const g = world.track.gaps.find((q) => q.from > s && q.from - s < P.v * 0.16 + 1); if (g && !world.track.bridgeAt(g, P.u) && !P.air) P.want = 0.1;
}
function crash(what, wet = false) {
  if (mode !== "ride") return; mode = "crash"; endT = 0; cause = what; slow = 0.35; shake = 1; P.air = false;
  const hd = heading(P.s), vel = { x: P.vu + hd * P.v, z: -P.v }, q = tub.root.position; crash.wet = wet; crash.deep = what === "the gorge"; crash.at = q.clone();
  tub.smash(vel, wet); wet ? sound.splash() : sound.crash(); if (crash.deep) sound.quack(); sound.hush(); sound.mood(0.12);
  dust.burst(q.x, q.y + 0.8, q.z - 1, 90, 9, { size: 0.4, life: 1.3, color: wet ? [0.75, 0.93, 0.92] : [1, 0.97, 0.9] }, -4);
  const m = Math.floor(P.s); save.runs++; crash.best = m > save.best && save.runs > 1; const had = save.soap; save.best = Math.max(save.best, m); save.soap += P.soap; crash.won = TUBS.find((t) => t.cost > had && t.cost <= save.soap); store.set(save);
}

/* ---------- effects ---------- */
const puffs = (n, p) => { const q = tub.root.position; for (let i = 0; i < n; i++) dust.add(q.x + (Math.random() - 0.5) * 1.2, q.y + 0.1, q.z + Math.random(), (Math.random() - 0.5) * p * 2, Math.random() * p, -P.v * 0.7, { size: 0.26, life: 0.5 }); };
function splat(hit) { const q = tub.root.position, n = Math.min(46, hit * 2); for (let i = 0; i < n; i++) { const k = Math.random() < 0.5 ? -1 : 1; dust.add(q.x + k * 0.6, q.y + 0.1, q.z - 0.6 + Math.random() * 1.6, k * (1.5 + Math.random() * 4), 1 + Math.random() * 3.5, -P.v * (0.75 + Math.random() * 0.25), { size: 0.18 + Math.random() * 0.3, life: 0.7 }); } if (hit > 9) for (let i = 0; i < 14; i++) dust.add(q.x + (Math.random() - 0.5), q.y + 1, q.z - 0.6, (Math.random() - 0.5) * 3, 2.5 + Math.random() * 2, -P.v, { size: 0.12, life: 0.8 }); }
function spray(dt, push, ice) { const q = tub.root.position, rate = (ice ? 14 : 38) * dt * (P.v / 25) * (0.5 + Math.abs(P.steer) * 2.6); for (let n = rate; n > 0; n--) if (Math.random() < n) { const k = Math.random() < 0.5 - P.steer * 0.4 ? 1 : -1; dust.add(q.x + k * 0.72, q.y + 0.05, q.z - 1.2 + Math.random() * 1.4, k * (1.2 + Math.random() * 2.6), 0.8 + Math.random() * (1.4 + Math.abs(P.steer) * 2), -P.v * (0.62 + Math.random() * 0.25), { size: 0.09 + Math.random() * 0.17, life: 0.5, color: ice ? [0.85, 0.97, 0.97] : [1, 0.97, 0.9] }); } }
function ambient(dt) {
  const near = (s, d) => s > P.s - 6 && s < P.s + d;
  for (const v of world.vents) if (near(v.s, 100)) { const i = v.item, strong = v.s - P.s < 45 || v.done; if (Math.random() < dt * (strong ? 40 : 14)) dust.add(i.x + (Math.random() - 0.5) * 0.9, i.y + 0.3, i.z, (Math.random() - 0.5) * 0.7, strong ? 6 + Math.random() * 4 : 1.5, 0, { size: 0.5, grow: 1.6, life: 1.0, alpha: 0.45, pull: 1.5 }); }
  for (const v of world.steam) if (near(v.s, 90) && Math.random() < dt * 7) dust.add(centre(v.s) + v.u + (Math.random() - 0.5) * 3, world.track.base(v.s) + world.track.bank(v.u, v.s) + 0.4, -v.s + (Math.random() - 0.5) * 3, 0.3, 0.9 + Math.random(), 0, { size: 0.5, grow: 0.9, life: 1.5, alpha: 0.3, pull: 0 });
  for (const g of world.guns) if (near(g.o.s, 90) && Math.random() < dt * 34) { const i = g.o.item; dust.add(i.x - g.k * 0.8, i.y + 2.2, i.z + 0.4, -g.k * (6 + Math.random() * 2), 4.5 + Math.random() * 1.5, 3, { size: 0.22, grow: 0.9, life: 1.3, alpha: 0.6, pull: 7 }); }
}

/* ---------- camera ---------- */
function camera(dt) {
  const hd = heading(P.s), x = centre(P.s) + P.u, z = -P.s, ground = world.track.slope(P.s);
  if (mode === "crash" || mode === "over") {
    const r = tub.rider.o.position, a = 0.75 + endT * 0.14, floor = world.track.base(-r.z) + world.track.bank(r.x - centre(-r.z), -r.z);
    if (crash.wet || crash.deep) { eye.set(crash.at.x + Math.sin(a) * 5, world.track.base(P.s - 6) + 3.6, crash.at.z + 6.5); aim.set(crash.at.x, world.track.base(P.s) - (crash.deep ? Math.min(5, endT * 4) : 0.3), crash.at.z); }
    else { eye.set(r.x + Math.sin(a) * 4.6, 0, r.z + Math.cos(a) * 4.9); const f2 = world.track.base(-eye.z) + world.track.bank(eye.x - centre(-eye.z), -eye.z); eye.y = Math.max(floor + 2.1, f2 + 1.4); aim.set(r.x, lerp(r.y, floor + 0.8, 0.5) - (wide < 1 ? 1.9 : 0), r.z); }
    cam.position.x = damp(cam.position.x, eye.x, 3.2, dt); cam.position.y = damp(cam.position.y, eye.y, 3.2, dt); cam.position.z = damp(cam.position.z, eye.z, 3.2, dt);
    look3.x = damp(look3.x, aim.x, 7, dt); look3.y = damp(look3.y, aim.y, 7, dt); look3.z = damp(look3.z, aim.z, 7, dt); cam.up.set(0, 1, 0); cam.lookAt(look3); setFov(62, dt, 3);
  } else {
    // In the bath: just behind the yeti's knees, looking over the taps.
    const yaw = Math.atan(hd) * 0.9 + Math.atan2(P.vu, P.v + 8) * 0.34, y0 = P.y + 2.05 - tub.squash * 0.16;
    look = damp(look, yaw, 9, dt); camY = P.air ? damp(camY, y0, 26, dt) : damp(camY, y0, 38, dt); if (Math.abs(camY - y0) > 0.7) camY = y0 + Math.sign(camY - y0) * 0.7;
    tilt = damp(tilt, ground * 0.72 + (P.air ? clamp(P.vy * 0.006, -0.1, 0.05) : 0), 6, dt);
    const bz = 0.62; eye.set(x - Math.sin(look) * bz * -1 * 0 + bz * -Math.sin(look), camY, z + bz * Math.cos(look));
    const d = 10; aim.set(eye.x + Math.sin(look) * d, eye.y + (tilt - 0.07) * d, eye.z - Math.cos(look) * d);
    let fov = lerp(70, 84, smooth(20, 50, P.v)) + (P.air ? 2 : 0);
    if (blend < 1) {
      // The title shot, which swings round into the ride.
      const w = time * 0.12, shift = wide > 1 ? 1 : 0; eye2.set(x - shift * 0.9 + Math.sin(w) * 0.3, P.y + 1.75 + Math.sin(w * 1.3) * 0.1, z + 5.6); aim2.set(x - shift * 1.75, P.y + (wide > 1 ? 1.45 : 1.55), z); if (wide < 1) eye2.z += 1.9;
      const b = blend * blend * (3 - 2 * blend), m = Math.sin(b * Math.PI);
      eye.lerpVectors(eye2, eye, b); eye.y += m * 1.1; aim.lerpVectors(aim2, aim, smooth(0.15, 0.85, b)); fov = lerp(wide > 1 ? 50 : 62, fov, b);
    }
    cam.position.copy(eye); look3.copy(aim); cam.up.set(-tub.lean * 0.055, 1, 0); cam.lookAt(aim); setFov(fov, dt, blend < 1 ? 40 : 4);
  }
  shake = Math.max(0, shake - dt * 1.9); const q = calm ? 0 : shake * shake * 0.1 + (mode === "ride" && !P.air ? smooth(25, 50, P.v) * 0.005 : 0); cam.position.x += Math.sin(time * 71) * q; cam.position.y += Math.sin(time * 87 + 1) * q;
}
const look3 = new THREE.Vector3(); let fovNow = 60;
function setFov(f, dt, k) { fovNow = damp(fovNow, f, k, dt); const v = wide < 1 ? clamp(fovNow * lerp(1.28, 1, wide), 0, 100) : fovNow; if (Math.abs(cam.fov - v) > 0.01 || cam.last !== wide) { cam.fov = v; cam.last = wide; cam.updateProjectionMatrix(); } }

/* ---------- the loop ---------- */
function step(dt) {
  if (mode === "pause") return;
  time += dt; const d = dt * slow;
  if (mode === "title") { P.y = world.track.ground(P.u, P.s); }
  if (mode === "ride") { blend = Math.min(1, blend + dt / 1.25); const n = Math.ceil(d / 0.0085); for (let i = 0; i < n && mode === "ride"; i++) ride(d / n); }
  if (mode === "ride" || mode === "title") {
    const hd = heading(P.s), r = tub.root; r.position.set(centre(P.s) + P.u, P.y, -P.s);
    const e = 0.5, tr = world.track, roll = P.air ? 0 : Math.atan((tr.bank(P.u + e, P.s) - tr.bank(P.u - e, P.s)) / (2 * e)), pitch = P.air ? clamp(P.vy / Math.max(P.v, 12), -0.5, 0.45) * 0.55 : Math.atan(tr.slope(P.s) + (P.launched ? 0 : rampSlope()));
    r.rotation.order = "YXZ"; r.rotation.set(damp(r.rotation.x, pitch, 14, dt), -Math.atan(hd) - Math.atan2(P.vu, P.v + 10) * 0.55 - (1 - smooth(0, 0.75, blend)) * 2.55, damp(r.rotation.z, roll * 0.8, 12, dt));
    tub.pose({ air: P.air, vy: P.vy, steer: P.steer, fill: P.fill / FOAM, shield: P.shield, time, inside: blend > 0.72 }, dt); tub.yeti.visible = blend < 0.62;
  } else {
    endT += dt; slow = damp(slow, 1, 2.2, dt);
    tub.tumble(d, (x, s) => { const u = x - centre(s); return world.track.gapAt(s) ? null : world.track.base(s) + world.track.bank(u, s); }, crash.wet && endT < 0.01);
    const rd = tub.rider; if (rd.landed && !rd.puffed) { rd.puffed = true; const p = rd.o.position; dust.burst(p.x, p.y - 0.7, p.z, 40, 5, { size: 0.4, life: 1 }); sound.land(0.8); }
    if (mode === "crash" && endT > 1.7) { mode = "over"; result(); }
  }
  sky.set(damp(sky.phase, skyTo, 0.35, dt)); world.update(P.s, d || 0.0001); ambient(d); camera(dt); sky.follow(cam, tub.root.position, time); dust.update(d, cam, time, H); hud();
}
const rampSlope = () => { for (const r of world.track.ramps) if (P.s > r.s0 && P.s < r.s1 && Math.abs(P.u - r.u) < r.w) return (r.rise * 1.35 * Math.pow((P.s - r.s0) / 7, 0.35)) / 7; return 0; };
let last = 0, acc = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  // If the machine cannot keep up, draw fewer pixels.
  acc += dt; if (++frames === 90) { const fps = frames / acc; if (fps < 45 && ratio > 0.75 && !document.hidden) { ratio = Math.max(0.75, ratio * 0.8); size(); } acc = frames = 0; }
  step(dt); renderer.render(scene, cam);
}

/* ---------- input ---------- */
const input = { x: 0, jump: false }, keys = new Set(), LEFT = ["ArrowLeft", "KeyA"], RIGHT = ["ArrowRight", "KeyD"], JUMP = ["Space", "ArrowUp", "KeyW"];
const steer = () => { input.x = (RIGHT.some((k) => keys.has(k)) ? 1 : 0) - (LEFT.some((k) => keys.has(k)) ? 1 : 0); };
const hop = () => { P.want = 0.14; input.jump = true; };
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const go = JUMP.includes(e.code) || e.code === "Enter";
  if ([...LEFT, ...RIGHT, ...JUMP, "ArrowDown"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === "KeyM") return mute();
  if (mode === "ride") { keys.add(e.code); steer(); if (JUMP.includes(e.code)) hop(); if (e.code === "Escape" || e.code === "KeyP") pause(true); }
  else if (mode === "pause") { if (go || e.code === "Escape" || e.code === "KeyP") { e.preventDefault(); pause(false); } }
  else if (mode === "title" || (mode === "over" && endT > 2)) { if (go && !(e.target instanceof HTMLButtonElement && e.target !== $("play") && e.target !== $("again"))) { e.preventDefault(); play(); } else if (mode === "over" && e.code === "Escape") title(); }
});
addEventListener("keyup", (e) => { keys.delete(e.code); if (mode === "ride") steer(); if (JUMP.includes(e.code)) input.jump = false; });
// Touch: drag to steer, tap, flick up or use a second finger to jump. A mouse click jumps.
let drag = null;
$("view").addEventListener("pointerdown", (e) => { if (mode !== "ride") return; e.preventDefault(); if (e.pointerType === "mouse") return hop(); if (drag) return hop(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, t: performance.now(), far: 0 }; });
addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x, w = 62; if (Math.abs(d) > w) drag.x = e.clientX - Math.sign(d) * w; input.x = clamp((e.clientX - drag.x) / w, -1, 1); drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x0)); if (drag.y - e.clientY > 38) { hop(); drag.y = e.clientY; } else if (e.clientY > drag.y) drag.y = e.clientY; });
const up = (e) => { if (e.pointerType === "mouse") { input.jump = false; return; } if (drag && e.pointerId === drag.id) { if (performance.now() - drag.t < 230 && drag.far < 14 && mode === "ride") { hop(); setTimeout(() => (input.jump = false), 220); } else input.jump = false; drag = null; input.x = 0; } else input.jump = false; };
addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("blur", () => { keys.clear(); input.x = 0; if (!debug) pause(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
let padWas = false, padSteer = false;
setInterval(() => { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) return; const x = (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0) || (Math.abs(p.axes[0]) > 0.16 ? p.axes[0] : 0); if (x || padSteer) input.x = x; padSteer = !!x; const j = p.buttons[0]?.pressed; if (j && !padWas) { if (mode === "ride") hop(); else if (mode === "pause") pause(false); else if (mode === "title" || (mode === "over" && endT > 2)) play(); } if (!j && padWas) input.jump = false; padWas = j; }, 12);

/* ---------- words and buttons ---------- */
let sayT;
function say(text, secs = 1.3, kind = "") { const b = $("say"); b.textContent = text; b.className = ""; void b.offsetWidth; b.className = "show " + kind; clearTimeout(sayT); sayT = setTimeout(() => (b.className = kind), secs * 1000); }
function bump() { const b = $("bar"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
const shown = {}; const set = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud() { set("metres", Math.floor(P.s)); set("soaps", P.soap); const f = P.fill / FOAM; if (shown.f !== f) { shown.f = f; $("bar").style.setProperty("--fill", f); $("bar").classList.toggle("full", P.shield); } }
function result() { $("why").textContent = cause; $("far").textContent = Math.floor(P.s); $("got").textContent = P.soap; $("best").textContent = save.best; $("record").hidden = !crash.best; $("won").hidden = !crash.won; if (crash.won) $("won").textContent = `New tub: ${crash.won.name}`; ui(); $("again").focus({ preventScroll: true }); }
function ui() { document.body.className = mode; set("titleBest", save.best ? `Best ${save.best} m` : "No runs yet"); tubs(); }
function mute() { save.sound = sound.toggle(); store.set(save); $("mute").setAttribute("aria-pressed", !save.sound); $("mute").title = save.sound ? "Sound is on" : "Sound is off"; }
function tubs() {
  $("tubs").replaceChildren(...TUBS.map((t) => { const b = document.createElement("button"), open = save.soap >= t.cost; b.type = "button"; b.style.setProperty("--a", t.a); b.style.setProperty("--b", t.b); b.setAttribute("aria-pressed", save.tub === t.id); b.disabled = !open; b.innerHTML = `<i></i><span></span>`; b.lastChild.textContent = open ? t.name : `${t.cost} soap`; b.setAttribute("aria-label", open ? `${t.name} tub` : `${t.name} tub, needs ${t.cost} soap`); b.onclick = () => { save.tub = t.id; store.set(save); tub.setTub(t); tubs(); }; return b; }));
}
$("play").onclick = play; $("again").onclick = play; $("home").onclick = title; $("resume").onclick = () => pause(false); $("quit").onclick = title; $("mute").onclick = mute; $("hold").onclick = () => pause(true);

sound.toggle(save.sound); $("mute").setAttribute("aria-pressed", !save.sound);
tub.setTub((TUBS.find((t) => t.id === save.tub && save.soap >= t.cost)) || TUBS[0]);
if (debug) window.slope = { P, world, tub, cam, scene, sky, renderer, dust, step, play, title, begin, input, save, crash, get mode() { return mode; }, set auto(v) { auto = v; }, set blend(v) { blend = v; }, set skyTo(v) { skyTo = v; }, get cause() { return cause; }, draw: () => renderer.render(scene, cam) };
document.fonts.load("40px Righteous").catch(() => {}).then(() => { title(); renderer.compile(scene, cam); if (!/[?&]still/.test(location.search)) requestAnimationFrame(frame); document.body.dataset.ready = 1; });
