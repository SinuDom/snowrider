// On snow you hear a deep, rough grind with crunches in it. In the air it cuts dead, leaving the wind. Then you land.
import hit1 from "./wood/hit1.mp3"; import hit2 from "./wood/hit2.mp3"; import hit3 from "./wood/hit3.mp3"; import hit4 from "./wood/hit4.mp3"; import knock1 from "./wood/knock1.mp3"; import knock2 from "./wood/knock2.mp3"; import knock3 from "./wood/knock3.mp3";
let C, out, tone, side, on = true, white, wood, L = {}; const hz = (n) => 440 * 2 ** ((n - 69) / 12);
// The long snow sounds take a second or more to work out on a phone, so they are made bit by bit while the start screen is up.
const SR = 44100, SEC = 11, made = {}; function* stereo(sec, f, fade = 0) { const n = Math.floor(SR * sec), both = []; for (let c = 0; c < 2; c++) { const d = new Float32Array(n); yield* f(d); for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * Math.sqrt(t) + d[n - fade + i] * Math.sqrt(1 - t); } both.push(d.subarray(0, n - fade)); } return both; }
function* cook() {
  const sr = SR, r = Math.random, bumps = [], patch = []; for (let t = 0.02; t < SEC; t += -Math.log(1 - r()) / 46) bumps.push([t, 0.1 + r() ** 5 * 1.1, 165 * 3.8 ** r(), 0.012 + r() * 0.04]); for (let t = 0; t < SEC;) { const l = 0.12 + r() * 0.75; patch.push([t, 0.72 + r() * 0.56]); t += l; }
      made.hush = yield* stereo(SEC, function* (d) { let p0 = 0, p1 = 0, p2 = 0, g = 1, k = 0; for (let i = 0; i < d.length; i++) { if (!(i & 8191)) yield; const w = r() * 2 - 1; p0 = 0.99765 * p0 + w * 0.099; p1 = 0.963 * p1 + w * 0.2965; p2 = 0.57 * p2 + w * 1.0527; if (k + 1 < patch.length && i > patch[k + 1][0] * sr) k++; g += (patch[k][1] - g) * 0.0012; d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.2 * g; } }, 3000);
      made.body = yield* stereo(SEC, function* (d) { let k = 0; for (const [t, v, f, len] of bumps) { if (!(k++ & 3)) yield; const q = Math.exp(-Math.PI * f / 1.3 / sr), c = 2 * q * Math.cos(6.283 * f / sr), i = Math.floor(t * sr), n1 = Math.floor(len * 7 * sr), g = v * (0.85 + r() * 0.3) * Math.sqrt(f / sr) * 6.283 * Math.sqrt(f / sr); let y1 = 0, y2 = 0; for (let n = 0; n < n1; n++) { const y = (r() * 2 - 1) * Math.min(1, n / 110) * Math.exp(-n / sr / len) * g + c * y1 - q * q * y2; y2 = y1; y1 = y; d[(i + n) % d.length] += y; } } });
      made.crunch = yield* stereo(SEC, function* (d) { let k = 0; for (const [t, v] of bumps) { if (!(k++ & 7)) yield; if (v < 0.22) continue; for (let m = 0; m < 3; m++) { const i = Math.floor((t + m * r() * 0.016) * sr), len = sr * (0.002 + r() * 0.007), soft = 0.12 + r() * 0.35; let lp = 0; for (let n = 0; n < len * 6; n++) { lp += (r() * 2 - 1 - lp) * soft; d[(i + n) % d.length] += lp * v * Math.min(1, n / 20) * Math.exp(-n / len); } } } });
}
let pot = cook(), busy = false; const stir = () => { const end = performance.now() + 7; while (pot && performance.now() < end) if (pot.next().done) pot = null; if (pot) setTimeout(stir, 9); else hook(); };
const buffer = (sec, f) => { const b = C.createBuffer(1, C.sampleRate * sec, C.sampleRate), d = b.getChannelData(0); f(d, C.sampleRate); return b; };
// Start the loops, silent, as soon as there is both a sound system and something to play.
function hook() { if (!C || side) return; const wrap = (l) => { const b = C.createBuffer(2, l[0].length, SR); l.forEach((d, c) => b.copyToChannel(d, c)); return b; }, hush = wrap(made.hush), body = wrap(made.body), crunch = wrap(made.crunch);
  const loop = (b, ...chain) => { const s = C.createBufferSource(), g = C.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; [s, ...chain, g].reduce((x, y) => (x.connect(y), y)).connect(out); s.start(0, Math.random() * b.duration); return { s, g: g.gain }; }, filter = (type, f, q = 0.7) => { const x = C.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  side = C.createStereoPanner(); L.hush = loop(hush, filter("highpass", 420, 0.5), (tone = filter("highshelf", 6500))); L.body = loop(body, filter("highpass", 85, 0.6)); L.crunch = loop(crunch, filter("highpass", 350)); L.carve = loop(hush, filter("bandpass", 1100, 0.5), side); L.carve.s.playbackRate.value = 0.8; L.wind = loop(hush, filter("bandpass", 260, 0.5), filter("lowpass", 700)); L.wind.s.playbackRate.value = 0.6;
}
export const sound = {
  warm() { if (pot && !busy) { busy = true; setTimeout(stir, 60); } },
  // Phones only let sound begin when a finger comes up, and take it away again after a call.
  wake() { if (C && C.state !== "running") C.resume()?.catch?.(() => {}); },
  start() {
    if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A(); out = C.createGain(); out.gain.value = on ? 1 : 0; const c = C.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 14; c.attack.value = 0.002; const calm = C.createGain(); calm.gain.value = 0.32; const lid = C.createWaveShaper(); lid.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.15) * 0.95); out.connect(c).connect(lid).connect(calm).connect(C.destination);
      white = buffer(1.5, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
      wood = { smash: [], knock: [] }; for (const [list, all] of [[wood.smash, [hit1, hit2, hit3, hit4]], [wood.knock, [knock1, knock2, knock3]]]) for (const b of all) C.decodeAudioData(b.slice().buffer, (d) => list.push(d), () => {});
      // Snow under wood: a deep, uneven grinding body, crunches that ride on its bumps, and a soft hush that shifts as the snow changes.
      if (!pot) hook(); else this.warm(); }
    this.wake();
  },
  toggle(v = !on) { on = v; if (out) out.gain.setTargetAtTime(on ? 1 : 0, C.currentTime, 0.02); return on; },
  ride(v, air, turn, rush = 0) { if (!side) return; const t = C.currentTime, k = Math.min(1.25, v / 38), w = Math.abs(turn), hold = 1 - (this.broke?.k ?? 0) * Math.exp(-Math.max(0, t - (this.broke?.t ?? 0)) / 0.32), snow = air ? 0 : hold, set = (n, g, q = 0.03) => L[n].g.setTargetAtTime(g, t, q); set("hush", snow * (0.2 + k * 0.36), 0.022); set("body", snow * (0.15 + k * 0.19) * (1 + rush * 0.5), 0.02); set("crunch", snow * (0.3 + k * 0.42), 0.012); set("carve", snow * w * (0.15 + k * 0.4), 0.05); set("wind", (air ? 1.3 : 0.2) * (0.3 + k * 0.7) + rush * 2.6, 0.08); L.wind.s.playbackRate.setTargetAtTime(0.6 + rush * 0.75, t, 0.15); L.body.s.playbackRate.setTargetAtTime(0.8 + k * 0.25, t, 0.1); L.hush.s.playbackRate.setTargetAtTime(0.8 + k * 0.3, t, 0.1); tone.gain.setTargetAtTime(-4 + k * 4, t, 0.1); side.pan.setTargetAtTime(-turn * 0.45, t, 0.05); },
  quiet() { if (side) for (const [n, l] of Object.entries(L)) l.g.setTargetAtTime(n === "wind" ? 0.1 : 0, C.currentTime, 0.04); },
  jump() { hiss(0.13, 3400, 1700, 0.22); }, land(k) { hit(82, 38, 0.2, 0.45 + k * 0.4); hiss(0.13, 520, 260, 0.5 + k * 0.4); hiss(0.4, 3000, 1500, 0.22 + k * 0.3); hiss(0.16, 5200, 3600, 0.12 + k * 0.15, 0.03); },
  gift() { [79, 84, 88].forEach((n, i) => bell(hz(n), 0.42, 0.22, i * 0.065)); }, point() { hit(880, 1320, 0.07, 0.10, "triangle"); },
// A low thump, then every crack and thud as it happens.
  crash(fell) { hit(130, 38, 0.45, 0.95); hit(230, 70, 0.14, 0.5, "triangle"); hiss(0.35, 1300, 300, 0.9); hiss(0.7, 500, 160, 0.4, 0.05); if (fell) hit(300, 70, 0.6, 0.14, "triangle", 0.05); this.last = 0; },
  snap() { const f = 170 + Math.random() * 240; hit(f, f * 0.4, 0.11, 0.42, "square"); hiss(0.09, 1100 + Math.random() * 900, 420, 0.75); hiss(0.2, 500, 220, 0.4, 0.02); },
  knock(k) { if (!C || C.currentTime - (this.last || 0) < 0.045) return; this.last = C.currentTime; const f = 150 + Math.random() * 190; hit(f, f * 0.5, 0.09, 0.16 + 0.42 * k, "triangle"); hiss(0.07, 900, 350, 0.2 + 0.4 * k); },
  // Through a fence. k: how near it is. Two rails side by side count as one.
  fence(k = 1) { if (!C || k < 0.05 || C.currentTime - (this.broke?.t ?? -9) < 0.12) return; this.broke = { t: C.currentTime, k: 0.7 * k }; /* the snow makes room for it */ play(wood.smash, 1.15 * k); },
  // A plank coming down on the snow.
  plank(k) { if (!C || k < 0.05 || C.currentTime - (this.fell || 0) < 0.06) return; this.fell = C.currentTime; play(wood.knock, 0.5 * k); },
  // The start of a run: tipping over the edge, and the thump where it meets the flat.
  dive() { hit(150, 90, 0.16, 0.35, "square"); hiss(0.12, 700, 300, 0.4); hiss(1.9, 170, 900, 0.6, 0.05, out, undefined, 0.9); hit(38, 62, 1.8, 0.4, "sine", 0.05); },
  whump(k) { hit(92, 26, 0.55, 0.95 * k); hiss(0.45, 620, 130, 1.1 * k); hiss(0.9, 2300, 600, 0.6 * k, 0.03); for (let i = 0; i < 6; i++) hiss(0.06, 1400 + Math.random() * 1200, 600, 0.35 * k, 0.06 + i * 0.05 + Math.random() * 0.04); },
  boost() { hit(70, 30, 0.5, 0.8); hit(150, 900, 0.7, 0.4, "triangle"); hiss(1.6, 300, 3200, 0.9); [72, 79, 84, 91].forEach((n, i) => bell(hz(n), 0.6, 0.2, 0.05 + i * 0.07)); },
  star(k) { const l = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88]; bell(hz(l[Math.min(9, Math.floor(k * 10))] + 5), 0.3, 0.2); },
  tick() { hit(420, 300, 0.05, 0.22, "square"); }, cheer() { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => bell(hz(n), 0.5, 0.18, i * 0.085)); },
};
// Recorded wood (CC0, see src/wood/README.md): boards being hit hard, and planks knocking.
let turn = 0; const play = (list, v) => { if (!list.length) return; const s = C.createBufferSource(), g = C.createGain(); s.buffer = list[turn++ % list.length]; s.playbackRate.value = 0.93 + Math.random() * 0.14; g.gain.value = v; s.connect(g).connect(out); s.start(); };
function env(g, t, a, v, len) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); }
function hit(a, b, len, v, type = "sine", d = 0, to = out, at) { if (!C) return; const t = (at ?? C.currentTime) + d, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); env(g, t, 0.003, v, len); o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.02); }
function hiss(len, a, b, v, d = 0, to = out, at, q = 0.6) { if (!C) return; const t = (at ?? C.currentTime) + d, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = white; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); env(g, t, 0.003, v, len); s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + len + 0.02); }
function bell(f, len, v, d = 0, to = out, at) { if (!C) return; const t = (at ?? C.currentTime) + d; for (const [m, k, l] of [[1, 1, 1], [2.76, 0.32, 0.5], [5.4, 0.12, 0.25]]) { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = f * m; env(g, t, 0.002, v * k, len * l); o.connect(g).connect(to); o.start(t); o.stop(t + len); } }
