// Riding together: the lobby, your friend's sled on your hill, the mirror, and the stars adding up at the end.
import * as THREE from "three";
import { Link } from "./link.js";
import { Sled } from "./sled.js";
import { ground } from "./hill.js";
import { sound } from "./audio.js";
import { clamp, damp, lerp, smooth } from "./util.js";
const $ = (id) => document.getElementById(id), GAP = 18, LAG = 0.12, FAR = 400, VERSION = 2, SKINS = ["plank", "xmas"], num = (v) => typeof v === "number" && Number.isFinite(v), star = '<svg viewBox="0 0 64 62" aria-hidden="true"><path d="m32 4 8 19 21 2-16 14 5 20-18-11-18 11 5-20L3 25l21-2z" fill="#e6b552" stroke="#17191f" stroke-width="4.5" stroke-linejoin="round"/></svg>';
export function together({ scene, cam, save, keep, calm, run, fx, P, me, begin, go, title, solids, gifted, wake }) {
  for (const e of document.querySelectorAll(".st")) e.innerHTML = star; save.team ??= 0; let view = "", link = null, host = false, ready = false, n = 0, count = 0, shown = 0, sent = 0, filming = false, front = false, wait = 0, mine = null, face = 0, timers = [];
  const pal = new Sled(scene), F = {}, v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(); pal.root.visible = false;
  const clean = () => { pal.reset(); pal.root.visible = false; Object.assign(F, { buf: [], off: null, s: 0, x: 0, y: 0, v: 0, air: false, score: 0, out: false, gone: false, end: null, since: 0, heard: 0, spit: 0 }); }; clean();
  const show = (v) => { view = v; if (v) document.body.dataset.duo = v; else delete document.body.dataset.duo; $("duo").inert = !["start", "wait", "busy", "room"].includes(v); $("sum").inert = v !== "sum"; }, oops = (t = "") => ($("oops").textContent = t), tell = (t = "") => { $("tell").textContent = t; $("tell").classList.remove("in"); void $("tell").offsetWidth; $("tell").classList.toggle("in", !!t); };
  const later = (f, ms) => timers.push(setTimeout(f, ms)), hush = () => { timers.forEach(clearTimeout); timers = []; for (const e of document.querySelectorAll("#sum .fly")) e.remove(); };

  /* ---------- lobby ---------- */
  const why = { 404: "There is no room with that code. Check it with your friend.", 409: "Someone else is joining that room right now. Try again.", 429: "Too many tries. Wait a minute and try again.", blocked: "Your two networks won't connect directly. Try being on the same Wi-Fi.", asleep: "Your friend's game isn't answering. They need to keep it open on their screen." };
  const fresh = () => { const l = new Link({ up: () => { if (l !== link) return; F.skin = null; ready = F.ready = false; l.say({ t: "hi", v: VERSION, skin: save.skin }); }, down: (w) => l === link && left(w), talk: (m) => l === link && heard(m), quick: (m) => l === link && moved(m) }); return (link = l); };
  const fail = (l, e) => { if (l !== link) return; l.close(); link = null; oops(why[e?.status] || "Couldn't reach the server. Check your connection and try again."); show("start"); };
  const can = () => { if (typeof RTCPeerConnection === "function") return true; oops("This browser can't connect to a friend."); return false; };
  function make() { if (!can()) return; sound.start(); oops(); host = true; n = 0; const l = fresh(); $("mine").textContent = "·····"; show("wait"); l.host((c) => { if (l === link) { $("mine").textContent = c; } }).catch((e) => fail(l, e?.status === 404 ? { status: "old" } : e)); }
  function join() { const code = $("code").value.toUpperCase().replace(/[^A-Z]/g, ""); if (!can()) return; sound.start(); if (code.length !== 5) return oops("The code has five letters."); oops(); host = false; n = 0; const l = fresh(); show("busy"); l.join(code).catch((e) => fail(l, e)); }
  function room() { hush(); oops(); show("room"); marks(); $("set").focus(); }
  function marks() { const go = ready && F.ready; for (const [id, on] of [["me", ready], ["pal", F.ready]]) { $(id + "-card").classList.toggle("on", on); $(id + "-is").textContent = on ? "Ready!" : "Not ready yet"; } $("me-pic").src = save.skin + ".webp"; if (F.skin) $("pal-pic").src = F.skin + ".webp"; for (const b of ["set", "more"]) { $(b).textContent = ready ? "Waiting for your friend…" : b === "more" ? "Slide again" : "Ready!"; $(b).classList.toggle("idle", ready); } $("sumsay").textContent = !link ? "Your friend left." : F.ready && !go ? "Your friend is ready!" : ""; $("more").hidden = !link; $("teambest").textContent = save.team ? `Your best together: ${save.team} stars` : "Your stars add up at the end."; }
  function set() { if (!link?.live) return; sound.start(); ready = !ready; link.say({ t: "ready", on: ready }); sound.tick(); marks(); both(); }
  function both() { if (host && ready && F.ready) { const seed = (Math.random() * 1e9) | 0; link.say({ t: "go", seed, n: n + 1 }); start(seed, n + 1); } }
  function left(w) { link = null; ready = F.ready = false; if (view === "count" || view === "run") { if (!F.out) { F.gone = F.out = true; F.since = 0; pal.root.visible = false; } tell(w === "left" ? "Your friend left" : "Lost your friend"); } else if (view === "sum") marks(); else { oops(w === "left" ? "Your friend left." : "The connection to your friend was lost."); show("start"); } }
  function quit() { hush(); link?.close(); link = null; clean(); tell(); const was = view; show(""); filming = false; if (["count", "run", "sum"].includes(was)) title(); }
  function heard(m) {
    if (m.t === "hi") { if (m.v !== VERSION) { link.close(); link = null; oops("One of you has an older version of the game. Reload the page on both sides."); return show("start"); } F.skin = SKINS.includes(m.skin) ? m.skin : "plank"; room(); sound.gift(); }
    if (m.t === "ready") { F.ready = !!m.on; if (view === "room" || view === "sum") marks(); if (F.ready) sound.point(); both(); }
    if (m.t === "go" && !host && Number.isInteger(m.seed) && Number.isInteger(m.n) && (view === "room" || view === "sum")) start(m.seed, m.n);
    if (m.t === "over" && m.n === n && ["at", "rot", "vel"].every((k) => Array.isArray(m[k]) && m[k].length === 3 && m[k].every((q) => num(q) && Math.abs(q) < 1e6)) && num(m.spin) && num(m.time) && num(m.score)) { F.end = m; F.last = clamp(Math.floor(m.score), 0, 99999); }
  }

  /* ---------- on the hill ---------- */
  function start(seed, k) { hush(); n = k; clean(); ready = F.ready = false; filming = false; mine = null; wait = 0; front = (k % 2 === 1) === host; pal.wear(F.skin || "plank"); begin(seed, front ? GAP - 12 : -12); F.s = front ? -12 : GAP - 12; F.y = ground(0, F.s); pal.root.position.set(0, F.y, -F.s); pal.root.rotation.set(-0.1, 0, 0); pal.root.visible = true; count = 3; shown = 4; $("mate-n").textContent = 0; tell(); show("count"); }
  function moved(m) { if (m[0] !== n || !Array.isArray(m) || m.length !== 12 || !m.every((q) => num(q) && Math.abs(q) < 1e6)) return; const now = performance.now() / 1000, d = now - m[1]; F.off = F.off === null || d < F.off ? d : F.off + (d - F.off) * 0.01; F.heard = now; const b = F.buf; if (b.length && m[1] <= b[b.length - 1][1]) return; b.push(m); if (b.length > 40) b.shift(); }
  // How much to hurry or hold back, so one rides ahead and the other a little behind, in sight of each other.
  function hurry() { if (view !== "run" || F.out || F.end || F.off === null || performance.now() / 1000 - F.heard > 1.5) return 1; const e = P.s - F.s - (front ? GAP : -GAP); return 1 - (e > 0 ? Math.min(0.26, e * 0.02) : Math.max(-0.16, e * 0.016)); }
  function broke() { // your friend's crash, happening in front of you
    const m = F.end, near = () => clamp(1.15 - cam.position.distanceTo(pal.root.position) / 70, 0, 1); F.out = true; F.since = 0; F.score = F.last; $("mate-n").textContent = F.score; pop($("mate")); if (Math.abs(F.s - P.s) > 280 && !filming) { pal.root.visible = false; return; }
    pal.root.position.set(m.at[0], m.at[1], m.at[2]); pal.root.rotation.set(...m.rot); pal.root.updateMatrixWorld(true); const at = { x: m.at[0], s: -m.at[2] }; pal.crack({ v: new THREE.Vector3(...m.vel.map((q) => clamp(q, -40, 40))), spin: clamp(m.spin, -5, 5), at, ...solids(at), crackle: () => near() > 0.3 && sound.snap(), knock: (f) => near() > 0.3 && f > 1.6 && sound.knock(Math.min(1, f / 11) * near()) }); pal.smash(); if (near() > 0.15) sound.crash(false);
    const r = () => Math.random() * 2 - 1, y = Math.sin(m.rot[1]), c = Math.cos(m.rot[1]); for (let i = 0; i < 50; i++) fx.shard(m.at[0] - y * 1.4 + r() * 0.5, m.at[1] + Math.random() * 0.5, m.at[2] - c * 1.4 + r() * 0.5, m.vel[0] * 0.2 + r() * 4.5, 0.6 + Math.random() * 4.6, m.vel[2] * 0.2 + r() * 4.5, 0.02 + Math.random() * 0.07, 0.9 + Math.random() * 0.8); if (view === "run" && !mine) tell("Your friend crashed! Keep going!");
  }
  const pop = (e) => { e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); };
  function friend(real) {
    const now = performance.now() / 1000, b = F.buf, r = pal.root; if (F.out) { F.since += real; pal.bits?.update(real); return; }
    if (F.off !== null && b.length) {
      const t = now - F.off - LAG; while (b.length > 2 && b[1][1] <= t) b.shift(); const A = b[0], B = b[1] || A, k = B === A ? 0 : clamp((t - A[1]) / (B[1] - A[1]), 0, 1), q = (i) => lerp(A[i], B[i], k), on = clamp(t - B[1], 0, 0.2) * (F.end ? 0 : 1); if (t >= A[1] - 0.5) { r.position.set(q(2), q(3), q(4) - on * B[9]); r.rotation.set(q(5), q(6), q(7)); pal.tip.rotation.z = q(8); F.v = q(9); F.air = B[10] > 0; if (B[11] !== F.score && t >= B[1]) { F.score = clamp(Math.floor(B[11]), 0, 99999); $("mate-n").textContent = F.score; pop($("mate")); } }
      if (!F.air && F.v > 10) for (F.spit += real * 45; F.spit > 1; F.spit--) { const e = Math.random() < 0.5 ? -1 : 1, z = Math.random() * 1.8 - 0.9; fx.chunk(r.position.x + e * 0.58, r.position.y + 0.04, r.position.z + z, e * (0.4 + Math.random()), 0.4 + Math.random() * 1.2, -F.v * 0.8, 0.03 + Math.random() * 0.06, 0.2 + Math.random() * 0.25); }
    }
    const far = F.s; F.x = r.position.x; F.y = r.position.y; F.s = -r.position.z; if (view === "run" && F.s < 90) wake(F, r.position, -r.rotation.y, real, far); if (F.end && (F.off === null || now - F.off - LAG >= F.end.time)) broke();
  }
  // Before the hill is drawn: where your friend is, the countdown, and what you send them.
  function move(real) {
    if (view !== "run" && view !== "count" && view !== "sum") return; friend(real);
    if (view === "count") { count -= real / 0.8; const c = Math.ceil(count); if (c !== shown && c > 0) { shown = c; tell(String(c)); sound.tick(); } if (count <= 0) { show("run"); tell("Go!"); sound.point(); go(); } }
    if (view !== "run") return; if (!mine) { sent += real; if (sent > 0.045) { sent = 0; const m = me(); link?.send([n, +(performance.now() / 1000).toFixed(4), ...m.map((q) => +q.toFixed(3))]); } }
    else if (F.out && (wait += real) > (F.gone ? 1.2 : 0) && F.since > 1.7 && mine.t > 1.7) sum();
  }
  function crashed(o) { mine = { score: P.score, t: 0 }; link?.say({ t: "over", n, time: performance.now() / 1000, score: P.score, ...o }); tell(); }
  // You are out: after your own crash, ride along behind your friend.
  function film(real, since) {
    if (mine) mine.t = since; if (!filming) { if (!mine || view !== "run" || since < 1.9 || F.out || F.off === null) return false; filming = true; face = pal.root.rotation.y; tell("You're out! Watching your friend"); }
    const p = pal.root.position; if (!F.out) { face = damp(face, pal.root.rotation.y * 0.85, 6, real); cam.position.set(p.x + Math.sin(face) * 3.9, p.y + 2.15, p.z + Math.cos(face) * 3.9); v3.set(p.x - Math.sin(face) * 5, p.y + 0.35, p.z - Math.cos(face) * 5); sound.ride(F.v, F.air, 0); for (const g of run.gifts) if (g.on && Math.hypot(g.x - F.x, g.s - F.s) < 1.35) gifted(g); }
    else { sound.quiet(); if (pal.bits) { v4.set(0, 0, 0); for (const b of pal.bits.bits) v4.addScaledVector(b.mesh.position, 1 / pal.bits.bits.length); v3.lerp(v4, 1 - Math.exp(-5 * real)); } } m4.lookAt(cam.position, v3, up); cam.quaternion.setFromRotationMatrix(m4); return true;
  }
  // After the camera is set: the name over your friend, and whether to look back.
  function tags() {
    const el = $("tag"), on = (view === "run" || view === "count") && !F.out && !F.gone, quiet = on && view === "run" && F.off !== null && performance.now() / 1000 - F.heard > 1.5; v3.set(pal.root.position.x, pal.root.position.y + 1.35, pal.root.position.z); const d = v3.distanceTo(cam.position); v3.project(cam); const see = on && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05 && d > 2.5 && d < 160; el.hidden = !see; if (see) { el.style.transform = `translate(${((v3.x + 1) / 2) * innerWidth}px,${((1 - v3.y) / 2) * innerHeight}px) translate(-50%,-100%)`; el.textContent = quiet ? "Friend (paused)" : "Friend"; }
    $("mate").hidden = !["run", "count"].includes(view);
  }
  const rear = () => (view === "run" || view === "count") && !mine && !F.gone && pal.root.visible && P.s - F.s > 1.5 && P.s - F.s < 110 && (!F.out || F.since < 4);

  /* ---------- the stars add up ---------- */
  function sum() {
    hush(); tell(); sound.quiet(); show("sum"); const a = mine.score, b = F.score, total = a + b, best = total > save.team && total > 0; save.team = Math.max(save.team, total); keep(); const box = $("sum"), big = $("big"), T = $("st"), A = $("sa-n"), B = $("sb-n"); A.textContent = a; B.textContent = b; T.textContent = 0; box.className = ""; void box.offsetWidth; box.className = "in"; $("sumbest").textContent = best ? "New best together!" : `Best together: ${save.team}`; marks();
    const mid = (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, list = []; for (const [k, v, el] of [[-1, a, A], [1, b, B]]) { const c = Math.min(v, 20); for (let i = 1; i <= c; i++) list.push({ k, el, at: i / c, add: Math.round((v * i) / c) - Math.round((v * (i - 1)) / c), rest: v - Math.round((v * i) / c) }); } list.sort((p, q) => p.at - q.at || p.k - q.k);
    let got = 0, landed = 0; const every = clamp(2400 / Math.max(1, list.length), 65, 170), done = () => { T.textContent = total; A.textContent = a; B.textContent = b; box.classList.add("done"); if (total) sound.cheer(); if (!calm && total) { const [x, y] = mid(big); for (let i = 0; i < 26; i++) { const w = (i / 26) * 6.28, d = innerHeight * (0.22 + Math.random() * 0.2), e = piece(x, y, 0.5 + Math.random() * 0.5); e.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(w) * d}px), calc(-50% + ${Math.sin(w) * d}px)) rotate(${i % 2 ? 260 : -260}deg) scale(1)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${Math.cos(w) * d * 1.15}px), calc(-50% + ${Math.sin(w) * d * 1.15 + 60}px)) rotate(${i % 2 ? 360 : -360}deg) scale(0)`, opacity: 1 }], { duration: 900 + Math.random() * 350, easing: "cubic-bezier(.15,.7,.4,1)", fill: "forwards" }).onfinish = () => e.remove(); } } later(() => { box.classList.add("ask"); if (link) $("more").focus(); }, 650); };
    const piece = (x, y, z) => { const e = document.createElement("i"); e.className = "fly"; e.innerHTML = star; e.style.cssText = `left:${x}px;top:${y}px;--z:${z}`; box.append(e); return e; };
    const land = (s) => { got += s.add; landed++; T.textContent = got; sound.star(landed / list.length); if (!calm) big.animate([{ transform: "scale(1)" }, { transform: `scale(${1.1 + 0.12 * (landed / list.length)}) rotate(${s.k * 5}deg)`, offset: 0.35 }, { transform: "scale(1)" }], { duration: 190 }); if (landed === list.length) later(done, 260); };
    if (!list.length) return later(done, 1200); list.forEach((s, i) => later(() => { s.el.textContent = s.rest; if (calm) return land(s); const [x0, y0] = mid(s.el), [x1, y1] = mid(big), e = piece(x0, y0, 1), cx = lerp(x0, x1, 0.4), cy = Math.min(y0, y1) - innerHeight * (0.12 + 0.12 * Math.random()), f = []; for (let j = 0; j <= 12; j++) { const t = j / 12, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1; f.push({ transform: `translate(calc(-50% + ${x - x0}px), calc(-50% + ${y - y0}px)) rotate(${s.k * -300 * t}deg) scale(${0.5 + 0.9 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05))})` }); } let hit = false; const end = () => { if (hit) return; hit = true; e.remove(); land(s); }; e.animate(f, { duration: 560, easing: "cubic-bezier(.4,0,.7,1)", fill: "forwards" }); later(end, 560); }, 1150 + i * every));
  }

  $("duoopen").onclick = () => { oops(); show("start"); $("make").focus(); }; $("make").onclick = make; $("enter").onsubmit = (e) => { e.preventDefault(); $("code").blur(); join(); }; $("code").oninput = (e) => (e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5)); $("copy").onclick = async () => { const c = $("mine").textContent; let ok = true; try { await navigator.clipboard.writeText(c); } catch { ok = false; } $("copy").textContent = ok ? "Copied!" : `Write down ${c}`; setTimeout(() => ($("copy").textContent = "Copy code"), 1600); };
  $("set").onclick = $("more").onclick = set; $("duoshut").onclick = () => (view === "start" ? quit() : (hush(), link?.close(), (link = null), oops(), show("start"))); $("sumout").onclick = $("quit").onclick = quit; addEventListener("pagehide", () => link?.close()); show("");
  return { move, film, tags, hurry, crashed, rear, quit, F, pal, get view() { return view; }, get link() { return link; }, get on() { return view !== ""; }, get panel() { return !["", "count", "run"].includes(view); }, get riding() { return ["count", "run", "sum"].includes(view); }, get filming() { return filming; }, get focus() { return filming ? F.s : P.s; }, get tail() { return view === "run" && !F.gone ? Math.max(Math.min(F.s, P.s), P.s - FAR) : filming ? F.s : P.s; }, escape: () => (view === "sum" ? 0 : $("duoshut").click()) };
}
