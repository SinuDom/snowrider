// The Christmas sled: red planks, candy-cane rails, snowed-over bars with fairy lights, a bow and garland where the rider can see them, and an animal (pets.js).
import * as THREE from "three";
import { CURL, Tris, curved, facet, join, material } from "./paint.js";
import { LONG, along, plank } from "./plank.js";
import { MOVE, PETS } from "./pets.js";
import { rng } from "./util.js";
const SNOW = "#f3f1fb", RED = "#c22a33", DEEP = "#a3202b", EDGE = "#7f1722", LEAF = ["#2f7a45", "#276a3b", "#3a8a50"];
const box = (w, h, d, hue, p, r = [0, 0, 0], o = {}) => facet(new THREE.BoxGeometry(w, h, d), hue, { p, r, ...o });
// A box that narrows towards the top.
const block = (w, h, d, top, hue, p, r = [0, 0, 0]) => { const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * top); P.setZ(i, P.getZ(i) * top); } return facet(g, hue, { p, r }); };
/* candy-cane rail along one side, following the curl of the planks */
function rail(side) {
  const t = new Tris(), IN = side * 0.5, OUT = side * 0.572, LO = -0.045, HI = 0.105, step = LONG / 60, slant = step * 3, put = (a, b, c, d, hue) => (side > 0 ? t.quad(a, b, c, d, hue) : t.quad(a, d, c, b, hue));
  for (let i = -8; i < 62; i++) { const hue = ((i + 64) >> 2) % 2 ? RED : SNOW, a = i * step, b = a + step; put(along(a, OUT, LO), along(b, OUT, LO), along(b + slant, OUT, HI), along(a + slant, OUT, HI), hue); put(along(a + slant, OUT, HI), along(b + slant, OUT, HI), along(b + slant * 1.6, IN, HI), along(a + slant * 1.6, IN, HI), hue); put(along(a + slant * 1.6, IN, HI), along(b + slant * 1.6, IN, HI), along(b + slant * 2, IN, 0.05), along(a + slant * 2, IN, 0.05), hue); }
  for (const s of [0, LONG]) t.quad(along(s, IN, LO), along(s, OUT, LO), along(s, OUT, HI), along(s, IN, HI), SNOW); return t.build();
}
/* a bar under snow, with an uneven lip */
function snowbar(z, y, w, seed) {
  const R = rng(seed), t = new Tris(), D = 0.135, n = 11; for (const e of [-1, 1]) { let last = R.range(0.02, 0.05); for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = a + w / n, now = R.range(0.012, 0.062), Z = z + e * D, y0 = y - 0.05; t.quad([a, y0 - last, Z], [b, y0 - now, Z], [b, y0 + 0.004, Z], [a, y0 + 0.004, Z], SNOW); last = now; } }
  return join([box(w, 0.115, D * 2, SNOW, [0, y + 0.005, z], [0, 0, 0], { jit: 0.007, seed }), t.build()]);
}
/* bow and garland, hung on the inside of the nose */
function trim() {
  const R = rng(5), out = []; for (let i = 0; i <= 15; i++) { const u = i / 15 - 0.5, x = u * 0.98, y = 0.665 - 0.075 * Math.sin(Math.min(1, Math.abs(u) * 2) * Math.PI); for (let k = 0; k < 3; k++) out.push(facet(new THREE.ConeGeometry(0.066, 0.17, 5), LEAF[(i + k) % 3], { p: [x + R.range(-0.015, 0.015), y - k * 0.062, -1.25 + k * 0.022], r: [R.range(-0.5, 0.1), R.range(0, 3), Math.PI + R.range(-0.7, 0.7)] })); if (i % 3 === 1) out.push(facet(new THREE.IcosahedronGeometry(0.036, 0), i % 2 ? "#e9b52f" : RED, { p: [x, y - 0.075, -1.15] })); }
  const x = -0.2, y = 0.6, z = -1.1, loop = (e) => { const t = new Tris(), p = (a, b, c) => [x + e * a, y + b, z + c], q = (a, b, c, d, h) => (e > 0 ? t.quad(a, b, c, d, h) : t.quad(a, d, c, b, h)), A = [p(0.03, -0.035, 0.03), p(0.2, -0.11, 0.045), p(0.215, 0.115, 0.045), p(0.03, 0.035, 0.03)], B = [p(0.03, -0.035, -0.04), p(0.2, -0.11, -0.05), p(0.215, 0.115, -0.05), p(0.03, 0.035, -0.04)]; q(...A, "#f04a4f"); q(A[3], A[2], B[2], B[3], "#ff6a68"); q(A[1], B[1], B[2], A[2], DEEP); q(A[0], B[0], B[1], A[1], DEEP); return t.build(); };
  out.push(loop(1), loop(-1), box(0.085, 0.095, 0.1, "#f2c14a", [x, y, z + 0.01])); for (const e of [-1, 1]) out.push(block(0.1, 0.2, 0.03, 0.5, "#ee464c", [x + e * 0.058, y - 0.125, z + 0.02], [-0.1, 0, e * 0.42]), box(0.104, 0.03, 0.034, SNOW, [x + e * 0.103, y - 0.225, z + 0.03], [-0.1, 0, e * 0.42])); return out;
}
/* fairy lights: a warm bulb with a soft pool of light round it */
const glow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...curved, t: { value: 0 } }, vertexShader: CURL + "varying vec2 u;varying float k;uniform float t;void main(){u=uv*2.-1.;k=.82+.18*sin(t*2.6+position.x*9.);vec4 g=modelMatrix*vec4(position,1.);vec3 n=vec3(0.);curl(g,n);gl_Position=projectionMatrix*viewMatrix*g;}", fragmentShader: "varying vec2 u;varying float k;void main(){float d=length(u),a=pow(max(0.,1.-d),1.5)*.85*k;gl_FragColor=vec4(1.,.80,.30,a);}" }), bulb = new THREE.ShaderMaterial({ vertexColors: true, uniforms: { ...curved }, vertexShader: CURL + "varying vec3 c;void main(){c=color;vec4 g=modelMatrix*vec4(position,1.);vec3 n=vec3(0.);curl(g,n);gl_Position=projectionMatrix*viewMatrix*g;}", fragmentShader: "varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}" });
export function lights(z, y, xs = [-0.36, 0, 0.36]) { const pools = xs.map((x) => new THREE.PlaneGeometry(0.3, 0.25).rotateX(-Math.PI / 2).translate(x, y + 0.07, z)), bulbs = xs.map((x) => { const g = new THREE.IcosahedronGeometry(0.036, 0).scale(1, 0.85, 1).translate(x, y + 0.077, z), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(Math.floor(i / 3) % 3 ? [1, 0.95, 0.62] : [1, 0.85, 0.36], i * 3); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; }); return [new THREE.Mesh(join(pools), glow), new THREE.Mesh(join(bulbs), bulb)]; }
export function xmas() {
  const m = material(THREE.DoubleSide), part = (geos, extra = []) => { const o = new THREE.Mesh(join([].concat(geos)), m); for (const e of extra) o.add(e); return o; }, W = 1.2, tint = { top: ["#b5262f", "#c02d35"], under: DEEP, edge: EDGE };
  const made = {}, bird = new THREE.Mesh(undefined, m), bit = new THREE.Mesh(undefined, m); let who = ""; bird.add(bit); /* the one riding along, and the part of it that moves by itself */
  const pet = (k) => { who = k; const g = (made[k] ??= (() => { const g = PETS[k](); for (const q of [g.body, g.more]) q?.scale(0.94, 0.94, 0.94); return g; })()); bird.geometry = g.body; if (g.more) { bit.geometry = g.more; bit.position.fromArray(g.at).multiplyScalar(0.94); bit.rotation.set(0, 0, g.rest || 0); bird.add(bit); } else bit.removeFromParent(); }; pet("penguin"); Object.assign(bird.userData, { c: new THREE.Vector3(0.25, 0.275, -0.56), feet: true });
  const kit = { planks: [-1, 0, 1].map((k) => ({ x: k * 0.35, w: 0.335, seed: k ? 0 : 1, tint, rail: k, stripes: [RED, SNOW] })), bars: [[-1.4, 0.75], [-0.58, 0.215], [0.12, 0.2], [0.82, 0.2]].map(([z, y]) => ({ z, y: y - 0.01, w: W, h: 0.14, d: 0.27, hue: SNOW, under: "#dfe6f7", lights: [z, y] })), loose: [{ geo: join(trim()), c: [0, 0.6, -1.18], h: [0.48, 0.13, 0.08], mass: 0.8 }], bird: { mesh: bird, c: [0, 0.31, 0], h: [0.14, 0.3, 0.11], mass: 2.2 } };
  return { kit, pet, parts: [part([plank(-0.35, 0.335, 0, tint), rail(-1)]), part([plank(0, 0.335, 1, tint), plank(0, 1, 0, { top: [EDGE, EDGE], under: DEEP, edge: EDGE }).translate(0, -0.014, -0.014)]), part([plank(0.35, 0.335, 0, tint), rail(1)]), part([snowbar(-1.4, 0.75, W, 1), ...trim()], lights(-1.4, 0.75)), part(snowbar(-0.58, 0.215, W, 2), lights(-0.58, 0.215)), part(snowbar(0.12, 0.2, W, 3), lights(0.12, 0.2)), part(snowbar(0.82, 0.2, W, 4), lights(0.82, 0.2)), bird],
    update(time, rate, air, still) { glow.uniforms.t.value = time; if (still) return; const up = MOVE[who](bird, bit, time, rate, air); bird.position.y = bird.userData.c.y + (air ? 0.05 : up); } };
}
