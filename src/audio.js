// All sound is made on the spot: the slide, the splashes, and a small lounge band.
let ctx, master, music, slide, wind, on = true, started = false;
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
let noiseBuf;
export const sound = {
  get on() { return on; },
  start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ctx = new A(); master = ctx.createGain(); master.gain.value = on ? 0.8 : 0; const comp = ctx.createDynamicsCompressor(); master.connect(comp).connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      slide = loop("bandpass", 700, 0.7); wind = loop("lowpass", 400, 0.4);
      music = ctx.createGain(); music.gain.value = 0.3; music.connect(master);
    }
    if (ctx.state !== "running") ctx.resume();
    if (!started) { started = true; next = ctx.currentTime + 0.1; setInterval(band, 60); }
  },
  toggle(v = !on) { on = v; if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.03); return on; },
  ride(speed, ground, carve, ice) {
    if (!ctx) return; const t = ctx.currentTime;
    slide.g.gain.setTargetAtTime(ground ? (ice ? 0.05 : 0.07) + speed * 0.0017 + Math.abs(carve) * 0.09 : 0, t, 0.05); slide.f.frequency.setTargetAtTime((ice ? 1900 : 520) + speed * 16 + Math.abs(carve) * 500, t, 0.08);
    wind.g.gain.setTargetAtTime(speed * 0.0035 + (ground ? 0 : 0.07), t, 0.15); wind.f.frequency.setTargetAtTime(250 + speed * 14 + (ground ? 0 : 300), t, 0.15);
  },
  hush() { if (ctx) for (const k of [slide, wind]) k.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); },
  mood(v) { if (music) music.gain.setTargetAtTime(v, ctx.currentTime, 0.4); },
  soap(n) { const f = N([76, 78, 81, 83, 85, 88, 90, 93][Math.min(n, 7)]); tone("sine", f, f, 0.18, 0.16); tone("sine", f * 2.01, f * 2.4, 0.07, 0.05); },
  jump() { tone("sine", 210, 520, 0.2, 0.16); puff(0.16, 1400, 0.12); },
  land(k) { tone("sine", 120, 46, 0.2, 0.2 + k * 0.25); puff(0.28, 700, 0.12 + k * 0.2); if (k > 0.35) puff(0.4, 2600, k * 0.12, 0.05); },
  close() { tone("triangle", 660, 990, 0.12, 0.11); tone("triangle", 990, 1320, 0.14, 0.09, 0.07); },
  gate() { [64, 69, 73, 76].forEach((n, i) => tone("triangle", N(n), N(n), 0.25, 0.09, i * 0.07)); },
  shield() { [69, 73, 76, 81, 85].forEach((n, i) => tone("sine", N(n), N(n) * 1.02, 0.3, 0.1, i * 0.05)); },
  pop() { tone("sine", 900, 160, 0.14, 0.3); puff(0.35, 3000, 0.25); },
  geyser() { puff(0.9, 900, 0.4); tone("sawtooth", 70, 190, 0.5, 0.08); },
  quack() { for (const d of [0, 0.17]) { tone("sawtooth", 620, 430, 0.12, 0.09, d); tone("square", 310, 210, 0.11, 0.05, d); } },
  crash() { puff(0.5, 1800, 0.55); tone("square", 180, 55, 0.3, 0.16); [523, 789, 1174, 1530].forEach((f, i) => { tone("sine", f, f * 0.995, 1.3 - i * 0.2, 0.11 / (i * 0.5 + 1)); tone("sine", f * 1.21, f * 1.2, 0.5, 0.05, 0.22 + i * 0.09); }); },
  splash() { puff(0.9, 1100, 0.55); puff(1.3, 2600, 0.22, 0.1); for (let i = 0; i < 6; i++) tone("sine", 260 + i * 40, 520 + i * 60, 0.09, 0.09, 0.7 + i * 0.16); },
};
function loop(type, f, q) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(master); s.start(); return { f: fl, g }; }
function tone(type, a, b, len, vol, delay = 0, out = master, at) { if (!ctx) return; const t = (at ?? ctx.currentTime) + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); }
function puff(len, f, vol, delay = 0, out = master, at, type = "lowpass") { if (!ctx) return; const t = (at ?? ctx.currentTime) + delay, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (type === "lowpass") fl.frequency.exponentialRampToValueAtTime(Math.max(80, f * 0.25), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(fl).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len); }

// Eight bars of easy-going lounge funk, written for this game. Sixteenths at 108 bpm.
let step = 0, next = 0;
const BAR = 60 / 108 / 4;
const CHORDS = [[57, 60, 64, 67, 71], [62, 66, 69, 72, 76], [55, 59, 62, 66, 69], [60, 64, 67, 71, 74], [57, 60, 64, 67, 71], [59, 63, 66, 69, 72], [52, 59, 62, 67, 71], [52, 56, 62, 65, 71]];
const ROOT = [45, 38, 43, 36, 45, 47, 40, 40];
const BASS = [0, , , 0, , , 12, , 7, , , 5, , 7, , 10], STAB = [, , , , 1, , , , , , 1, , , 1, , ,];
const TUNE = { 0: [76, 2], 3: [79, 1], 4: [81, 5], 12: [79, 1], 14: [76, 2], 18: [78, 3], 22: [74, 6], 32: [74, 2], 35: [78, 1], 36: [79, 5], 44: [78, 1], 46: [74, 2], 50: [76, 8], 64: [76, 2], 67: [79, 1], 68: [83, 5], 76: [81, 1], 78: [79, 2], 82: [78, 3], 86: [75, 6], 96: [74, 2], 98: [76, 2], 100: [79, 4], 106: [78, 2], 108: [76, 6], 118: [71, 2], 120: [74, 2], 122: [77, 4] };
function band() {
  if (!ctx || ctx.state !== "running") return;
  if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.2) {
    const i = step % 128, bar = i >> 4, k = i & 15, swing = k % 2 ? BAR * 0.22 : 0, t = next + swing, M = music;
    if (BASS[k] !== undefined) { const f = N(ROOT[bar] + BASS[k]); tone("triangle", f, f, 0.21, 0.42, 0, M, t); tone("sine", f, f, 0.24, 0.3, 0, M, t); }
    if (STAB[k]) for (const n of CHORDS[bar]) { tone("sine", N(n), N(n), 0.34, 0.085, 0, M, t); tone("triangle", N(n + 12), N(n + 12), 0.12, 0.022, 0, M, t); }
    if (k === 0 || k === 7 || k === 10) tone("sine", 130, 42, 0.16, 0.55, 0, M, t);
    if (k === 4 || k === 12) { puff(0.13, 2400, 0.2, 0, M, t, "bandpass"); tone("triangle", 230, 140, 0.07, 0.16, 0, M, t); }
    puff(k % 4 === 2 ? 0.09 : 0.035, 8200, k % 4 === 2 ? 0.1 : 0.06, 0, M, t, "highpass");
    const n = TUNE[i]; if (n && (step >> 7) % 2) { const f = N(n[0]); tone("sine", f, f, n[1] * BAR * 1.1, 0.17, 0, M, t); tone("sine", f * 2, f * 2, n[1] * BAR * 0.5, 0.035, 0, M, t); }
    step++; next += BAR;
  }
}
