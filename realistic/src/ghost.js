// The ghost race: alone on one of six fixed tracks, against a see-through copy of your own best run there.
import * as THREE from "three";
import { Sled } from "./sled.js";
import { material } from "./paint.js";
import { sound } from "./audio.js";
import { FINISH, layout } from "./race.js";
import { course, sketch } from "./map.js";
import { clamp, lerp, smooth } from "./util.js";
const $ = (id) => document.getElementById(id), KEY = "snowrider-ghosts", COURSE = 2, EVERY = 0.1, N = 8, WAIT = 3.4; // COURSE: raise it when the tracks change, so old ghosts don't ride through trees. N: numbers in one moment of a recording
export const TRACKS = [101, 202, 303, 404, 505, 606];
// What a ghost is made of: blue, and you can see through it.
export function blue() { const M = material(), faint = { value: 0.5 }, mat = new THREE.ShaderMaterial({ side: M.side, uniforms: { ...M.uniforms, uFaint: faint }, defines: { ...M.defines }, vertexShader: M.vertexShader, fragmentShader: M.fragmentShader, transparent: true }); mat.fragmentShader = mat.fragmentShader.replace("void main(){", "uniform float uFaint;void main(){").replace("gl_FragColor=vec4(airy(col,v,far),alpha);", "gl_FragColor=vec4(airy(mix(col,vec3(.05,.22,.85)*(dot(uUp,vec3(.5))+.12)*2.,.7),v,far),uFaint);"); return { mat, faint }; }
export function ghosts({ scene, P, begin, go, title }) {
  let all = { course: COURSE, runs: {} }; try { const l = JSON.parse(localStorage.getItem(KEY)); if (l?.course === COURSE && l.runs) all = l; } catch { /* private window */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* no room: it still counts until you leave */ } }, sec = (v) => `${v.toFixed(2)} s`;
  // The ghost: a plain sled in pale blue you can see through, fainter when you are inside it.
  const sled = new Sled(scene), { mat: ghostly, faint } = blue(); sled.root.traverse((m) => { if (m.isMesh) m.material = ghostly; }); sled.root.visible = false;
  let view = "", track = 0, t = 0, next = 0, rec = [], best = null, count = 0, lamp = "", after = 0, drawn = false, said = "";
  const light = (c) => { if (c === lamp) return; lamp = c; if (c) document.body.dataset.light = c; else delete document.body.dataset.light; };
  const show = (v) => { view = v; if (v) document.body.dataset.ghost = v; else delete document.body.dataset.ghost; for (const [id, k] of [["ghosts", "pick"], ["gsum", "sum"]]) $(id).inert = v !== k; };
  const times = () => TRACKS.forEach((s, i) => ($("gt" + i).textContent = all.runs[s] ? `Your best: ${sec(all.runs[s].time)}` : "No time yet"));
  // The little maps are worked out one after the other, so nothing stutters.
  const maps = (i = 0) => { if (view !== "pick" || i >= TRACKS.length) return; layout(TRACKS[i], () => sketch($("gm" + i))); drawn = i === TRACKS.length - 1; setTimeout(() => maps(i + 1), 30); };
  function pick() { sound.start(); show("pick"); times(); if (!drawn) setTimeout(maps, 30); $("g" + track).focus(); }
  function start(i) { track = i; const seed = TRACKS[i]; best = all.runs[seed] || null; t = next = after = 0; rec = []; said = ""; count = WAIT; show("count"); begin(seed, 0, 0, true); course.draw(); document.body.dataset.race = ""; for (const e of document.querySelectorAll("#race-pal .pn")) e.textContent = "Ghost"; $("race-pal").hidden = !best; $("left-pal").textContent = ""; light("wait"); place(0); }
  function off() { sled.root.visible = false; if (!view) return; delete document.body.dataset.race; $("race-pal").hidden = false; light(""); show(""); }
  // Called for every little step of the ride, so the time is exact and stands still while the game is paused.
  function tick(dt) { if (view !== "run" || P.done) return; if (t >= next) { note(); next += EVERY; } t += dt; }
  const note = () => rec.push(Math.round(t * 1000), Math.round(P.x * 100), Math.round(P.y * 100), Math.round(P.s * 100), Math.round(P.yaw * 1000), Math.round(P.pitch * 1000), Math.round(P.roll * 1000), P.out > 0 || P.ghost > 0 ? 1 : 0);
  function finish(over) { if (view !== "run") return; t -= over; note(); after = 1.3; sound.cheer(); }
  // Where the ghost is at this moment, and how long it took to get where you are.
  function place(at) {
    const d = best?.d, ms = at * 1000; let i = 0; if (d) while (i + N < d.length && d[i + N] < ms) i += N; const on = d && i + N < d.length; sled.root.visible = !!on && Math.abs(d[i + 3] / 100 - P.s) < 260; if (!on) return null;
    const k = clamp((ms - d[i]) / (d[i + N] - d[i]), 0, 1), q = (j) => lerp(d[i + j], d[i + N + j], k), x = q(1) / 100, s = q(3) / 100, r = sled.root; r.position.set(x, q(2) / 100 + 0.03, -s); r.rotation.set(q(5) / 1000, -q(4) / 1000, q(6) / 1000); sled.tip.visible = !(d[i + 7] && Math.floor(at * 8) % 2); faint.value = lerp(0.14, 0.78, smooth(0.8, 4, Math.hypot(x - P.x, s - P.s))); return [s, x];
  }
  const took = (s) => { const d = best.d, want = s * 100; for (let i = N; i < d.length; i += N) if (d[i + 3] >= want) return lerp(d[i - N], d[i], clamp((want - d[i - N + 3]) / Math.max(1, d[i + 3] - d[i - N + 3]), 0, 1)) / 1000; return best.time; };
  function move(real) {
    if (view !== "count" && view !== "run") return; const g = place(view === "count" ? 0 : t); course.move(P.s, P.x, g ? g[0] : null, g?.[1]); $("left").textContent = Math.max(0, Math.ceil(FINISH - P.s));
    if (view === "count") { count -= real; const c = count > 2.4 ? "wait" : count > 1.2 ? "red" : count > 0 ? "yellow" : "green"; if (c !== lamp) { light(c); if (c === "red" || c === "yellow") sound.tick(); } if (count <= 0) { show("run"); sound.point(); go(); } return; }
    if (t > 1) light(""); if (best && !P.done && P.s > 20) { const gap = Math.round((t - took(P.s)) * 10) / 10, say = Math.abs(gap) < 0.05 ? "level" : `${Math.abs(gap).toFixed(1)} s ${gap < 0 ? "behind you" : "ahead"}`; if (say !== said) $("left-pal").textContent = said = say; }
    if (after > 0 && (after -= real) <= 0) sum();
  }
  function sum() {
    const time = +t.toFixed(2), won = !best || time < best.time; $("gsay").textContent = !best ? "Your first time here!" : won ? "You beat your ghost!" : time === best.time ? "Exactly the same!" : "Your ghost was faster!"; $("g-you").textContent = sec(time); $("g-him").textContent = best ? sec(best.time) : "–"; $("g-more").textContent = won ? "This run is your ghost now." : `${(time - best.time).toFixed(2)} s slower than your ghost.`; if (won) { all.runs[TRACKS[track]] = { time, d: rec }; keep(); } sled.root.visible = false; sound.quiet(); show("sum"); $("gagain").focus();
  }
  $("tracks").innerHTML = TRACKS.map((_, i) => `<button type="button" class="card" id="g${i}"><svg class="mini" id="gm${i}" aria-hidden="true"></svg><b>Track ${i + 1}</b><span id="gt${i}"></span></button>`).join(""); TRACKS.forEach((_, i) => ($("g" + i).onclick = () => start(i)));
  $("ghostopen").onclick = pick; $("gshut").onclick = () => { show(""); document.activeElement?.blur(); }; $("gagain").onclick = () => start(track); $("gother").onclick = () => { title(); pick(); }; $("gout").onclick = title; show("");
  return { start, off, tick, move, finish, sled, escape: () => view === "pick" && $("gshut").click(), get all() { return all; }, get time() { return t; }, get on() { return view !== ""; }, get panel() { return view === "pick" || view === "sum"; }, get racing() { return ["count", "run", "sum"].includes(view); }, get view() { return view; } };
}
