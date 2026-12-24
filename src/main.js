import * as THREE from "three";
import { Course, NAME, speedAt } from "./course.js";
import { bend, centre, chasmAt, features, heading, height, iceAt, width } from "./ground.js";
import { Fx } from "./fx.js";
import { Scenery } from "./scenery.js";
import { Sled } from "./sled.js";
import { Snow } from "./snow.js";
import { Post } from "./post.js";
import { U, bakeNoise, setTime } from "./light.js";
import { makeSky } from "./sky.js";
import { sound } from "./audio.js";
import { clamp, damp, lerp, smooth } from "./util.js";
const $ = (id) => document.getElementById(id), debug = /[?&]debug/.test(location.search), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, G = 32;
const store = { get() { try { return JSON.parse(localStorage.getItem("down-by-dark")) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem("down-by-dark", JSON.stringify(v)); } catch { /* private window */ } } }, save = { best: 0, runs: 0, sound: true, ...store.get() };
let R; try { R = new THREE.WebGLRenderer({ canvas: $("view"), antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: debug }); } catch { document.body.className = "broken"; throw new Error("WebGL is not available"); }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.info.autoReset = false; bakeNoise(); setTime(0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(82, 1, 0.12, 620), sun = new THREE.DirectionalLight("#fff", 1), post = new Post(R), sky = makeSky(scene), snow = new Snow(scene), scenery = new Scenery(scene), course = new Course(scenery), sled = new Sled(scene), fx = new Fx(scene);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 34, bottom: -34, near: 1, far: 260 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06; scene.add(sun, sun.target);
let ratio = Math.min(devicePixelRatio || 1, 1.5), wide = 1; function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(ratio); R.setSize(w, h, false); post.size(w * ratio, h * ratio); cam.aspect = wide = w / h; cam.updateProjectionMatrix(); } addEventListener("resize", size); size();

const P = {}, vel = new THREE.Vector3(), eye = new THREE.Vector3(), rot = new THREE.Euler(0, 0, 0, "YXZ");
let mode = "title", time = 0, day = 0, shake = 0, kick = 0, slow = 1, endT = 0, cause = "", fade = 0, hurt = 0, auto = false, intro = 0, roll = 0, yaw = 0, pitch = 0, bob = 0, fall = { r: 0, y: 0 };
function begin(seed = (Math.random() * 1e9) | 0) { course.reset(seed); sled.reset(); fx.clear(); Object.assign(P, { s: 0, u: 0, y: height(0, 0), v: 0, w: 0, vy: 0, a: 0, air: false, airT: 0, coyote: 0, want: 0, light: 1, embers: 0, chain: 0, chainT: 0, near: 0, bump: 0 }); day = 0; setTime(0); slow = 1; hurt = 0; shake = kick = 0; endT = 0; yaw = -heading(0); roll = 0; pitch = -0.2; bob = 0; }
function title() { mode = "title"; begin(3); intro = 0; ui(); }
function play() { sound.start(); const first = mode === "title"; begin(); if (!first) { intro = 1; fade = 0.15; } mode = "ride"; P.v = first ? 8 : 17; ui(); $("view").focus({ preventScroll: true }); if (!save.runs) tip(matchMedia("(pointer: coarse)").matches ? "Drag to steer. Tap to jump." : "← → to steer. Space to jump."); }
function pause(v = mode === "ride") { if (v && mode === "ride") { mode = "pause"; sound.hush(); } else if (!v && mode === "pause") mode = "ride"; ui(); }

/* ---------- riding ---------- */
function ride(dt) {
  if (auto) pilot();
  const push = clamp(input.x, -1, 1), ice = iceAt(P.s) > 0.6;
  // Edges bite at once. Turning hard costs a little speed, letting it run wins it back.
  P.a = damp(P.a, push, push === 0 ? 24 : Math.sign(push) !== Math.sign(P.a) ? 32 : 22, dt);
  const slope = (height(P.u, P.s + 1, true) - height(P.u, P.s - 1, true)) / 2, goal = speedAt(P.s) - (slope + 0.22) * 26 - Math.abs(P.a) * 2.6; P.v = damp(P.v, goal, P.v < goal ? 0.75 : 0.5, dt); kick = Math.max(0, kick - dt * 1.4);
  const grip = P.air ? 4 : ice ? 3.6 : push === 0 ? 20 : 15, reach = 7.6 + P.v * 0.17; P.w = damp(P.w, P.a * reach, grip, dt); P.w -= bend(P.s) * P.v * P.v * 0.22 * dt;
  const wall = Math.abs(P.u) - width(P.s); if (!P.air && wall > 0) P.w -= Math.sign(P.u) * wall * 3 * dt;
  const s0 = P.s; P.s += (P.v + kick * 5) * dt; P.u += P.w * dt;
  P.want = Math.max(0, P.want - dt); P.coyote = P.air ? Math.max(0, P.coyote - dt) : 0.09;
  const g = height(P.u, P.s), y = P.y + P.vy * dt - (G / 2) * dt * dt;
  if (!P.air) { if (g < y - 0.03) { P.air = true; P.airT = 0; P.y = y; P.vy -= G * dt; } else { const nv = (g - P.y) / dt; P.bump = damp(P.bump, clamp((nv - P.vy) * 0.02, -0.3, 0.3), 20, dt); P.vy = clamp(nv, -30, 24); P.y = g; } }
  else { P.airT += dt; P.vy -= G * dt; if (P.jumped && !input.jump && P.vy > P.rel) P.vy -= 45 * dt; P.y = y;
    if (P.y <= g) { const base = height(P.u, P.s, true); if (chasmAt(P.s) && base - P.y > 0.9) return crash("the river", true); const hit = Math.max(0, (g - height(P.u, s0)) / dt - P.vy); P.air = false; P.jumped = false; P.y = g; P.vy = clamp((g - height(P.u, s0)) / dt, -30, 24); if (P.airT > 0.16) { const k = clamp(hit / 20, 0, 1); P.bump = -k * 0.42; shake = Math.max(shake, k * 0.7); sound.land(k); plume(10 + k * 46, 1.2 + k * 3.4); if (P.airT > 0.9) kick = Math.min(1.2, kick + 0.5); } } }
  const hole = chasmAt(P.s); if (hole && P.y < height(P.u, P.s, true) - 1.1) return crash("the river", true);
  if (P.want > 0 && (!P.air || P.coyote > 0)) { P.rel = slope * P.v; P.vy = Math.max(P.vy, P.rel) + 9.4; P.rel = P.vy - 6.5; P.air = P.jumped = true; P.airT = 0; P.y += 0.04; P.want = P.coyote = 0; sound.jump(); plume(9, 1.4); }
  // Embers feed the lantern.
  P.light = Math.max(0.16, P.light - dt * 0.022); P.chainT -= dt; if (P.chainT < 0) P.chain = 0;
  for (const e of course.embers) if (e.on && Math.abs(e.s - P.s) < 1.7 && Math.abs(e.u - P.u) < 1.35 && Math.abs(e.y - P.y - 0.7) < 1.7) { e.on = false; P.embers++; P.light = Math.min(1.25, P.light + 0.05); sound.ember(P.chain++); P.chainT = 1.2; }
  for (const o of course.solid) { const ds = o.s - P.s; if (ds > 5 || ds < -5) continue; const du = Math.abs(o.u - P.u) - o.w - 0.34;
    if (du < 0 && Math.abs(ds) < o.d + 0.75 && P.y - o.y < o.h) return crash(NAME[o.kind]);
    if (!o.past && ds < 0.2) { o.past = true; if (du < 3.2) { const n = 1 - du / 3.2; sound.pass(Math.sign(o.u - P.u) * 0.85, clamp(n, 0, 1)); if (du < 0.7 && P.v > 20) { P.near++; kick = Math.min(1.2, kick + 0.45); shake = Math.max(shake, 0.28); $("near").classList.remove("on"); void $("near").offsetWidth; $("near").classList.add("on"); } } } }
}
function pilot() { const s = P.s, v = P.v, line = course.safe(s + v * 0.35); let bu = line, best = 1e9; for (let u = -10; u <= 10; u += 0.4) { let c = Math.abs(u - line) + Math.abs(u - P.u) * 0.25; if (Math.abs(u) > width(s + v * 0.4) - 0.5) c += 30; for (const o of course.solid) { const t = (o.s - s) / v; if (t < -0.03 || t > 1.4 || o.hop) continue; const at = lerp(P.u, u, Math.min(1, t / 0.38)); if (Math.abs(at - o.u) < o.w + 0.75) c += 70 * (1.5 - t); } if (c < best) { best = c; bu = u; } } input.x = clamp((bu - P.u) * 0.75 - P.w * 0.05, -1, 1); const ch = features.find((f) => f.t === 2 && f.a > s && f.a - s < v * 0.1 + 1), lg = course.solid.find((o) => o.hop && o.s > s + 1 && o.s - s < v * 0.24 && Math.abs(o.u - P.u) < o.w + 1); if ((ch || lg) && !P.air) P.want = 0.05; input.jump = P.air; }
function crash(what, wet = false) { if (mode !== "ride") return; mode = "over"; endT = 0; cause = what; slow = 0.22; shake = 1.3; hurt = 1; input.x = 0; sled.break({ x: P.w + heading(P.s) * P.v, z: -P.v }); wet ? sound.fall() : sound.crash(); sound.hush(0.5); plume(70, 6); fall = { r: (Math.random() < 0.5 ? -1 : 1) * 0.32, y: 0, wet, s: P.s, u: P.u, v: wet ? 7 : P.v * 0.2, h: eye.y - height(P.u, P.s, true) }; const m = Math.floor(P.s); save.runs++; const rec = m > save.best && save.runs > 1; save.best = Math.max(save.best, m); store.set(save); $("why").textContent = `You hit ${what}.`; if (wet) $("why").textContent = "You went into the river."; $("far").textContent = m; $("best").textContent = rec ? "Your furthest yet" : `Furthest ${save.best} m`; ui(); }

/* ---------- powder ---------- */
const r1 = () => Math.random() - 0.5;
function plume(n, p) { const q = sled.root.position; for (let i = 0; i < n; i++) fx.puff(q.x + r1() * 1.4, q.y + 0.1, q.z - 0.8 + r1() * 1.6, r1() * p * 2.4, Math.random() * p, -P.v * (0.55 + Math.random() * 0.4), 0.25 + Math.random() * 0.5, 0.5 + Math.random() * 0.6, 0.3 + Math.random() * 0.25, 1.8, 4); }
function spray(dt) { const q = sled.root.position, c = P.a, h = Math.abs(c), base = P.v / 45; for (let n = dt * (26 * base + h * 165); n > 0; n--) { if (Math.random() > n) break; const k = h > 0.15 ? -Math.sign(c) : r1() > 0 ? 1 : -1, z = Math.random(); fx.puff(q.x + k * 0.42, q.y + 0.06, q.z - 1.15 + z * 1.5, k * (0.8 + h * (4 + Math.random() * 5.5)), 0.5 + h * (1 + Math.random() * 2.8), -P.v * (0.86 - h * 0.14) + r1() * 3, 0.12 + Math.random() * (0.16 + h * 0.34), 0.35 + Math.random() * 0.45, 0.16 + h * 0.3, 1.1 + h * 1.4, 5); } }

/* ---------- each frame ---------- */
const spot = (u, s) => height(u, s, false);
function step(real) {
  if (mode === "pause") return; time += real; U.uTime.value = time; const dt = real * slow;
  if (mode === "ride") { intro = Math.min(1, intro + real / 1.1); const n = Math.ceil(dt / 0.006); for (let i = 0; i < n && mode === "ride"; i++) ride(dt / n); }
  const hd = heading(P.s), x = centre(P.s) + P.u, z = -P.s, sl = (spot(P.u, P.s + 0.9) - spot(P.u, P.s - 0.9)) / 1.8, side = (spot(P.u + 0.4, P.s) - spot(P.u - 0.4, P.s)) / 0.8;
  if (mode !== "over") {
    const q = sled.root, yw = -Math.atan(hd) - Math.atan2(P.w, P.v + 9) * 0.85; q.position.set(x, P.y, z); q.rotation.y = yw; q.rotation.x = damp(q.rotation.x, P.air ? clamp(Math.atan2(P.vy, P.v + 4), -0.5, 0.5) * 0.7 : Math.atan(sl), P.air ? 5 : 26, real); q.rotation.z = damp(q.rotation.z, (P.air ? 0 : Math.atan(side) * 0.8) - P.a * 0.13, 15, real);
    vel.set((P.w + hd * P.v), P.vy, -P.v); sled.sway(Math.min(real, 0.03), -P.a * 26 + Math.sin(time * 23) * 3 * (P.v / 40), P.bump * 160 + Math.sin(time * 31) * 3 * (P.v / 40)); if (mode === "ride" && !P.air) spray(dt);
    // The camera is your head: it leads the turn, leans in, and takes the knocks.
    yaw = damp(yaw, -Math.atan(hd) - Math.atan2(P.w, P.v + 6) * 0.62, 13, real); roll = damp(roll, -P.a * (P.air ? 0.07 : 0.15) * (calm ? 0.3 : 1), 11, real); pitch = damp(pitch, Math.atan(sl) * 0.75 - 0.075 + (P.air ? clamp(P.vy * 0.007, -0.13, 0.06) : 0), P.air ? 5 : 9, real); bob = damp(bob, clamp(P.bump, -0.42, 0.25), 17, real); P.bump = damp(P.bump, 0, 9, real);
    eye.set(x + Math.sin(-yaw) * -0.25 - P.a * 0.12, P.y + 1.3 + bob, z + 0.32);
    if (intro < 1) { const e = 1 - intro * intro * (3 - 2 * intro), w = time * 0.1; eye.x -= e * (1.9 + Math.sin(w) * 0.15); eye.y += e * (0.02 + Math.sin(w * 1.7) * 0.05); eye.z += e * 2.3; rot.set(pitch + e * 0.1, yaw - e * (wide < 1 ? 0.5 : 0.12), roll); } else rot.set(pitch, yaw, roll);
  } else {
    // Thrown clear: slow motion, a roll, then lying in the snow looking at what is left.
    endT += real; slow = endT < 0.45 ? 0.22 : damp(slow, 1, 3, real); hurt = damp(hurt, 0.35, 1.2, real); fall.s += fall.v * dt; fall.v = damp(fall.v, 0, 1.6, dt); fall.h = damp(fall.h, fall.wet ? -3 : 0.85, fall.wet ? 0.7 : 3, dt); sled.scatter(dt, (X, S) => height(X - centre(S), S)); eye.set(centre(fall.s) + fall.u, height(fall.u, fall.s, fall.wet) + fall.h, -fall.s + 2.2); rot.set(damp(rot.x, -0.12, 2, real), damp(rot.y, yaw, 2, real), damp(rot.z, fall.r, 1.8, dt)); vel.set(0, 0, 0); if (endT > 0.35) $("over").classList.add("in");
  }
  shake = Math.max(0, shake - real * 2.4); const j = calm ? 0 : shake * shake, rum = calm || P.air || mode !== "ride" ? 0 : smooth(18, 50, P.v); cam.position.copy(eye); cam.position.y += Math.sin(time * 61) * (j * 0.06 + rum * 0.006); cam.rotation.set(rot.x + Math.sin(time * 53) * (j * 0.018 + rum * 0.0012), rot.y + Math.sin(time * 47 + 2) * j * 0.014, rot.z + Math.sin(time * 41 + 1) * (j * 0.03 + rum * 0.0016), "YXZ");
  const boost = clamp(kick, 0, 1.2), fv = lerp(72, 93, smooth(12, 50, P.v)) + boost * 7, f = wide < 1 ? Math.min(112, fv * lerp(1.22, 1, wide)) : fv; cam.fov = damp(cam.fov, mode === "ride" ? f : mode === "over" ? 74 : wide < 1 ? 80 : 66, 5, real); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uEye.value.copy(cam.position);
  if (mode === "ride") day = P.s / 900; const d = setTime(day), pow = (0.35 + P.light) * (0.1 + d.dark * 1.65) * (0.93 + 0.07 * Math.sin(time * 17) * Math.sin(time * 7.3)) * (mode === "over" ? Math.max(0.12, 1 - endT * 0.5) : 1); sled.flame(U.uLamp.value); U.uLampCol.value.setRGB(1, 0.5, 0.17).multiplyScalar(pow * 4.2);
  course.update(P.s); snow.update(P.s); scenery.sort(P.s); scenery.leaf.uniforms.uTimeV.value = time; fx.update(dt || 1e-4, course.embers, time, P.s, vel); if (mode === "ride") sound.ride(P.v, P.air, P.a, iceAt(P.s) > 0.6, d.dark);
  // Light follows in whole texels, so shadow edges hold still.
  const k = U.uKeyDir.value, tx = cam.position.x + Math.sin(-yaw) * 20, tz = cam.position.z - 22, ty = height(P.u, P.s + 20, true); sun.target.position.set(Math.round(tx * 2) / 2, Math.round(ty * 2) / 2, Math.round(tz * 2) / 2); sun.position.copy(sun.target.position).addScaledVector(k, 130); fade = Math.min(1, fade + real * 3.2);
  const m = Math.floor(P.s); if (m !== shown) { shown = m; $("m").textContent = m; }
}
let shown = -1; const draw = () => { R.info.reset(); post.render(scene, cam, { speed: mode === "ride" && !calm ? smooth(20, 50, P.v) * 0.8 + clamp(kick, 0, 1) * 0.5 : 0, time, hurt: mode === "over" ? hurt : 0, fade }); };
let last = 0, prev = 0, raw = 0, cnt = 0; function frame(now) { requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0.001, 0.05); last = now; raw += (now - prev) / 1000; prev = now; cnt++; if (raw > 0.8) { const fps = cnt / raw; if (fps < 50 && !document.hidden && ratio > 0.5) { ratio = Math.max(0.5, ratio * clamp(Math.sqrt(fps / 58), 0.6, 0.92)); if (ratio < 0.9 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } size(); } raw = cnt = 0; } step(dt); draw(); }

/* ---------- controls ---------- */
const input = { x: 0, jump: false }, keys = new Set(), LEFT = ["ArrowLeft", "KeyA"], RIGHT = ["ArrowRight", "KeyD"], JUMP = ["Space", "ArrowUp", "KeyW"]; let lastDir = 0;
const steer = () => { const l = LEFT.some((k) => keys.has(k)), r = RIGHT.some((k) => keys.has(k)); input.x = l && r ? lastDir : r ? 1 : l ? -1 : 0; }, hop = () => { P.want = 0.12; input.jump = true; }, ready = () => mode === "title" || (mode === "over" && endT > 0.4);
addEventListener("keydown", (e) => { if (e.altKey || e.ctrlKey || e.metaKey) return; if ([...LEFT, ...RIGHT, ...JUMP, "ArrowDown"].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (LEFT.includes(e.code)) lastDir = -1; if (RIGHT.includes(e.code)) lastDir = 1; keys.add(e.code); if (e.code === "KeyM") return mute(); if (mode === "ride") { steer(); if (JUMP.includes(e.code)) hop(); if (["Escape", "KeyP"].includes(e.code)) pause(true); } else if (mode === "pause") { if ([...JUMP, "Enter", "Escape", "KeyP"].includes(e.code)) { e.preventDefault(); pause(false); steer(); } } else if (ready() && ["Space", "Enter", "KeyR"].includes(e.code)) { e.preventDefault(); play(); steer(); } });
addEventListener("keyup", (e) => { keys.delete(e.code); if (mode === "ride") steer(); if (JUMP.includes(e.code)) input.jump = false; });
let drag = null; addEventListener("pointerdown", (e) => { if (e.target.closest?.("button")) return; if (mode !== "ride") { if (ready()) play(); return; } if (e.pointerType === "mouse") return hop(); if (drag) return hop(); drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; });
addEventListener("pointermove", (e) => { if (!drag || drag.id !== e.pointerId) return; const w = 46, d = e.clientX - drag.x; if (Math.abs(d) > w) drag.x = e.clientX - Math.sign(d) * w; input.x = clamp((e.clientX - drag.x) / w, -1, 1); drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x0)); if (drag.y - e.clientY > 34) { hop(); drag.y = e.clientY; } else drag.y = Math.max(drag.y, e.clientY); });
const lift = (e) => { if (drag && e.pointerId === drag.id) { if (performance.now() - drag.t < 220 && drag.far < 12 && mode === "ride") { hop(); setTimeout(() => (input.jump = false), 200); } else input.jump = false; drag = null; input.x = 0; } else input.jump = false; }; addEventListener("pointerup", lift); addEventListener("pointercancel", lift); addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("blur", () => { keys.clear(); input.x = 0; if (!debug) pause(); }); document.addEventListener("visibilitychange", () => document.hidden && pause());
let pad = false, padX = false; setInterval(() => { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) return; const x = (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0) || (Math.abs(p.axes[0]) > 0.14 ? p.axes[0] : 0); if (x || padX) input.x = x; padX = !!x; const b = p.buttons[0]?.pressed; if (b && !pad) { if (mode === "ride") hop(); else if (mode === "pause") pause(false); else if (ready()) play(); } if (!b && pad) input.jump = false; pad = b; }, 10);
let tipT; function tip(t) { $("tip").textContent = t; $("tip").classList.add("on"); clearTimeout(tipT); tipT = setTimeout(() => $("tip").classList.remove("on"), 4200); }
function ui() { document.body.className = mode; if (mode !== "over") $("over").classList.remove("in"); $("furthest").textContent = save.best ? `Furthest ${save.best} m` : ""; }
function mute() { save.sound = sound.toggle(); store.set(save); $("mute").setAttribute("aria-pressed", !save.sound); }
$("mute").onclick = mute; $("resume").onclick = () => pause(false); $("hold").onclick = () => pause(true); $("play").onclick = play; $("again").onclick = play;
sound.toggle(save.sound); $("mute").setAttribute("aria-pressed", !save.sound);
if (debug) window.game = { P, height, course, scenery, sled, fx, cam, scene, R, U, post, step, draw, play, begin, title, input, crash, save, THREE, sun, get mode() { return mode; }, get cause() { return cause; }, set auto(v) { auto = v; }, set intro(v) { intro = v; }, set fade(v) { fade = v; } };
title(); document.fonts.ready.then(() => { document.body.dataset.ready = 1; if (!/[?&]still/.test(location.search)) requestAnimationFrame(frame); });
