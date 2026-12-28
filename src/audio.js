// On snow you hear a deep, rough grind with crunches in it. In the air it cuts dead, leaving the wind. Then you land.
// Everything short is a recording: wood, snow, sleigh bells (all CC0, see src/sfx/README.md).
import hit1 from "./sfx/hit1.mp3"; import hit2 from "./sfx/hit2.mp3"; import hit3 from "./sfx/hit3.mp3"; import hit4 from "./sfx/hit4.mp3"; import knock1 from "./sfx/knock1.mp3"; import knock2 from "./sfx/knock2.mp3"; import knock3 from "./sfx/knock3.mp3"; import crack1 from "./sfx/crack1.mp3"; import crack2 from "./sfx/crack2.mp3"; import crack3 from "./sfx/crack3.mp3"; import crack4 from "./sfx/crack4.mp3"; import crack5 from "./sfx/crack5.mp3"; import tap1 from "./sfx/tap1.mp3"; import tap2 from "./sfx/tap2.mp3"; import tap3 from "./sfx/tap3.mp3";
import jingle1 from "./sfx/jingle1.mp3"; import jingle2 from "./sfx/jingle2.mp3"; import jingle3 from "./sfx/jingle3.mp3"; import bells from "./sfx/bells.mp3"; import ting from "./sfx/ting.mp3"; import chip1 from "./sfx/chip1.mp3"; import chip2 from "./sfx/chip2.mp3"; import chip3 from "./sfx/chip3.mp3";
import snow0 from "./sfx/snow0.mp3"; import snow1 from "./sfx/snow1.mp3"; import snow3 from "./sfx/snow3.mp3"; import soft0 from "./sfx/soft0.mp3"; import soft1 from "./sfx/soft1.mp3"; import soft3 from "./sfx/soft3.mp3"; import spray from "./sfx/spray.mp3"; import wind from "./sfx/wind.mp3";
import brick1 from "./sfx/brick1.mp3"; import brick2 from "./sfx/brick2.mp3"; import brick3 from "./sfx/brick3.mp3"; import brick4 from "./sfx/brick4.mp3"; import brick5 from "./sfx/brick5.mp3"; import spill1 from "./sfx/spill1.mp3"; import spill2 from "./sfx/spill2.mp3";
const TAPES = { brick: [brick1, brick2, brick3, brick4, brick5], spill: [spill1, spill2], smash: [hit1, hit2, hit3, hit4], knock: [knock1, knock2, knock3], crack: [crack1, crack2, crack3, crack4, crack5], tap: [tap1, tap2, tap3], jingle: [jingle1, jingle2, jingle3], bells: [bells], ting: [ting], chip: [chip1, chip2, chip3], step: [snow0, snow1, snow3], soft: [soft0, soft1, soft3], spray: [spray], wind: [wind] }, S = {};
let C, out, mask, tone, side, on = true, L = {};
// The long snow sounds take a second or more to work out on a phone, so they are made bit by bit while the start screen is up.
const SR = 44100, SEC = 11, made = {}; function* stereo(sec, f, fade = 0) { const n = Math.floor(SR * sec), both = []; for (let c = 0; c < 2; c++) { const d = new Float32Array(n); yield* f(d); for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * Math.sqrt(t) + d[n - fade + i] * Math.sqrt(1 - t); } both.push(d.subarray(0, n - fade)); } return both; }
function* cook() {
  const sr = SR, r = Math.random, bumps = [], patch = []; for (let t = 0.02; t < SEC; t += -Math.log(1 - r()) / 46) bumps.push([t, 0.1 + r() ** 5 * 1.1, 165 * 3.8 ** r(), 0.012 + r() * 0.04]); for (let t = 0; t < SEC;) { const l = 0.12 + r() * 0.75; patch.push([t, 0.72 + r() * 0.56]); t += l; }
      made.hush = yield* stereo(SEC, function* (d) { let p0 = 0, p1 = 0, p2 = 0, g = 1, k = 0; for (let i = 0; i < d.length; i++) { if (!(i & 8191)) yield; const w = r() * 2 - 1; p0 = 0.99765 * p0 + w * 0.099; p1 = 0.963 * p1 + w * 0.2965; p2 = 0.57 * p2 + w * 1.0527; if (k + 1 < patch.length && i > patch[k + 1][0] * sr) k++; g += (patch[k][1] - g) * 0.0012; d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.2 * g; } }, 3000);
      made.body = yield* stereo(SEC, function* (d) { let k = 0; for (const [t, v, f, len] of bumps) { if (!(k++ & 3)) yield; const q = Math.exp(-Math.PI * f / 1.3 / sr), c = 2 * q * Math.cos(6.283 * f / sr), i = Math.floor(t * sr), n1 = Math.floor(len * 7 * sr), g = v * (0.85 + r() * 0.3) * Math.sqrt(f / sr) * 6.283 * Math.sqrt(f / sr); let y1 = 0, y2 = 0; for (let n = 0; n < n1; n++) { const y = (r() * 2 - 1) * Math.min(1, n / 110) * Math.exp(-n / sr / len) * g + c * y1 - q * q * y2; y2 = y1; y1 = y; d[(i + n) % d.length] += y; } } });
      made.crunch = yield* stereo(SEC, function* (d) { let k = 0; for (const [t, v] of bumps) { if (!(k++ & 7)) yield; if (v < 0.22) continue; for (let m = 0; m < 3; m++) { const i = Math.floor((t + m * r() * 0.016) * sr), len = sr * (0.002 + r() * 0.007), soft = 0.12 + r() * 0.35; let lp = 0; for (let n = 0; n < len * 6; n++) { lp += (r() * 2 - 1 - lp) * soft; d[(i + n) % d.length] += lp * v * Math.min(1, n / 20) * Math.exp(-n / len); } } } });
}
let pot = cook(), busy = false; const stir = () => { const end = performance.now() + 7; while (pot && performance.now() < end) if (pot.next().done) pot = null; if (pot) setTimeout(stir, 9); else hook(); };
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
    if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A(); out = C.createGain(); out.gain.value = on ? 1 : 0; const c = C.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 14; c.attack.value = 0.002; const calm = C.createGain(); calm.gain.value = 0.32; mask = C.createBiquadFilter(); mask.type = "lowpass"; mask.frequency.value = 20000; mask.Q.value = 0.4; /* under water and on the moon everything sounds dull */ const lid = C.createWaveShaper(); lid.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.15) * 0.95); { const d = C.createDelay(0.5), f = C.createGain(), low = C.createBiquadFilter(), wet = C.createGain(); d.delayTime.value = 0.13; f.gain.value = 0.45; low.type = "lowpass"; low.frequency.value = 1700; wet.gain.value = 0; out.connect(wet).connect(d).connect(low).connect(f).connect(d); low.connect(c); L.cave = wet.gain; } /* the echo in the cave */ out.connect(mask).connect(c).connect(lid).connect(calm).connect(C.destination);
      for (const [k, all] of Object.entries(TAPES)) { S[k] = []; for (const b of all) C.decodeAudioData(b.slice().buffer, (d) => S[k].push(d), () => {}); }
      // Snow under wood: a deep, uneven grinding body, crunches that ride on its bumps, and a soft hush that shifts as the snow changes.
      if (!pot) hook(); else this.warm(); }
    this.wake();
  },
  toggle(v = !on) { on = v; if (out) out.gain.setTargetAtTime(on ? 1 : 0, C.currentTime, 0.02); return on; },
  ride(v, air, turn, rush = 0, ice = false, cave = 0) { if (!side) return; const t = C.currentTime, k = Math.min(1.25, v / 38), w = Math.abs(turn), hold = 1 - (this.broke?.k ?? 0) * Math.exp(-Math.max(0, t - (this.broke?.t ?? 0)) / 0.32), snow = air ? 0 : hold, set = (n, g, q = 0.03) => L[n].g.setTargetAtTime(g, t, q); if (L.cave) L.cave.setTargetAtTime(cave * 0.42, t, 0.2); const hard = ice ? 0.3 : 1; /* on ice there is no snow to grind: it hums and scrapes */ set("hush", snow * hard * (0.2 + k * 0.36), 0.022); set("body", snow * (0.15 + k * 0.19) * (1 + rush * 0.5), 0.02); set("crunch", snow * (ice ? 0.12 : 1) * (0.3 + k * 0.42), 0.012); set("carve", snow * ((ice ? 0.16 : 0) + w * (ice ? 1.3 : 1) * (0.15 + k * 0.4)), 0.05); set("wind", (air ? 1.3 : 0.2) * (0.3 + k * 0.7) + rush * 2.6, 0.08); L.wind.s.playbackRate.setTargetAtTime(0.6 + rush * 0.75, t, 0.15); L.body.s.playbackRate.setTargetAtTime(0.8 + k * 0.25, t, 0.1); L.hush.s.playbackRate.setTargetAtTime(0.8 + k * 0.3, t, 0.1); tone.gain.setTargetAtTime(-4 + k * 4, t, 0.1); side.pan.setTargetAtTime(-turn * 0.45, t, 0.05); },
  quiet() { if (side) for (const [n, l] of Object.entries(L)) if (l.g) l.g.setTargetAtTime(n === "wind" ? 0.1 : 0, C.currentTime, 0.04); },
  jump() { play("step", 0.9, 1.25); play("spray", 0.35, 1.3); },
  land(k) { play("soft", 0.75 + k * 0.75); play("step", 0.8 + k * 0.6, 0.9); play("spray", 0.3 + k * 0.55); },
  gift() { play("jingle", 0.9); play("tap", 0.6, 1.2); }, point() { play("ting", 0.7, 0.62); },
  // The sled hits: one big blow of wood with weight behind it, then every crack and knock as it happens.
  crash(fell, plastic) { if (plastic) { play("spill", 1.5); play("brick", 1.2, 0.8); } else play("smash", 1.25, 0.86); play("soft", 1.3); play("spray", 0.8, 0.8); if (fell) play("wind", 0.6, 1.3); this.last = this.split = C ? C.currentTime : 0; },
  snap(plastic) { if (!C || C.currentTime - (this.split || 0) < 0.07) return; this.split = C.currentTime; if (plastic) play("brick", 0.8, 1.1); else play("crack", 0.75); },
  knock(k, plastic) { if (!C || C.currentTime - (this.last || 0) < 0.06) return; this.last = C.currentTime; if (plastic) return play("brick", 0.25 + 0.75 * k); play("knock", 0.15 + 0.6 * k); play("step", 0.4 * k); },
  // Through a fence. k: how near it is. Two rails side by side count as one.
  fence(k = 1) { if (!C || k < 0.05 || C.currentTime - (this.broke?.t ?? -9) < 0.12) return; this.broke = { t: C.currentTime, k: 0.7 * k }; /* the snow makes room for it */ play("smash", 1.15 * k); },
  // A plank coming down on the snow.
  ear(f) { if (mask && Math.abs(f - (this.heard || 20000)) > 5) { this.heard = f; mask.frequency.setTargetAtTime(f, C.currentTime, 0.08); } },
  gate() { play("wind", 0.9, 0.8); play("soft", 1.2, 0.7); play("spray", 0.6, 0.8); },
  boing() { play("soft", 1.1, 1.5); play("tap", 0.5, 0.55); }, 
  oof(k = 1) { if (k > 0.05) { play("soft", 1.5 * k, 1.25); play("step", 0.9 * k, 0.7); play("spray", 0.45 * k, 1.1); } }, flop(k) { if (k > 0.05) { play("soft", 0.9 * k, 1.1); play("step", 0.6 * k, 0.85); } },
  plank(k) { if (!C || k < 0.05 || C.currentTime - (this.fell || 0) < 0.06) return; this.fell = C.currentTime; play("knock", 0.5 * k); },
  // The start of a run: tipping over the edge, and the thump where it meets the flat.
  dive() { play("knock", 0.45, 0.85); play("wind", 0.8); }, whump(k) { play("soft", 1.5 * k, 0.8); play("step", 1.1 * k, 0.8); play("spray", 0.9 * k, 0.85); },
  // Off the edge of a rock.
  boost(k = 1) { play("soft", 1.3 * k); play("wind", k, 1.45); play("spray", 0.7 * k); },
  // Stars dropping onto the pile, quicker and brighter towards the end; then the bells.
  star(k) { play("chip", 1.1, 0.8 + 0.35 * k); play("tap", 0.8, 0.95 + 0.35 * k); }, tick() { play("tap", 1.3); }, cheer() { play("bells", 0.8); play("soft", 0.8); },
};
// One of the recordings of that kind, never the same twice in a row, at a slightly different speed each time.
const last = {}; function play(kind, v, speed = 1) { const list = S[kind]; if (!C || !list?.length || v <= 0) return; let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === last[kind]) i = (i + 1) % list.length; last[kind] = i; const s = C.createBufferSource(), g = C.createGain(); s.buffer = list[i]; s.playbackRate.value = speed * (0.95 + Math.random() * 0.1); g.gain.value = v; s.connect(g).connect(out); s.start(); }
