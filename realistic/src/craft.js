// Tools the fancier sleds are built with: boards that follow the curl of the nose, soft shapes, faces, and putting it all together.
import * as THREE from "three"; import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Tris, facet, finish, join, made, material, rgb } from "./paint.js";
import { LONG, along, board, knots } from "./plank.js";
export const soft = (w, h, d, k = 0.2) => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * k);
export const INK = "#2b2430", at = (s, x, up) => (s < 0 ? [x, 0.1 + up, 1.05 - s] : along(s, x, up)); // behind the tail it just goes straight on
// A board from s to e along the sled, following the curl. bulk() is the box the physics sees for it.
export function slab(s, e, x0, x1, lo, hi, hue, side = hue, under = side, gap = 0.004) { const g = facet(board((q, k, u) => at(q, (x0 + x1) / 2 + (k * (x1 - x0 - 2 * gap)) / 2, lo + (hi - lo) * u), s + gap, e - gap, { w: x1 - x0, h: hi - lo, round: 0.012, step: 0.07 }), hue); void side; void under; return g; }
export const bulk = (s, e, x0, x1, lo, hi) => { const m = (lo + hi) / 2, p = at(s, 0, m), q = at(e, 0, m), dz = q[2] - p[2], dy = q[1] - p[1]; return { c: [(x0 + x1) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], h: [Math.abs(x1 - x0) / 2 - 0.006, (hi - lo) / 2, Math.hypot(dz, dy) / 2 - 0.006], tilt: Math.atan2(dy, -dz) }; };
export const lump = (c, h, tilt = 0) => ({ c, h, tilt });
// Simple shapes. ball: p where, s stretched how, r turned how, d how round.
export const box = (w, h, d, hue, p = [0, 0, 0], r = [0, 0, 0]) => facet(soft(w, h, d), hue, { p, r });
export const ball = (size, hue, p = [0, 0, 0], { s = [1, 1, 1], r = [0, 0, 0], d = 1 } = {}) => facet(new THREE.IcosahedronGeometry(size, size < 0.03 ? 2 : size < 0.1 ? 4 : 7), hue, { p, r, s });
export const cone = (rad, h, hue, p = [0, 0, 0], r = [0, 0, 0], n = 7) => facet(new THREE.ConeGeometry(rad, h, 22, 3), hue, { p, r }) ;
export const disc = (rad, h, hue, p = [0, 0, 0], r = [0, 0, 0], n = 12, top = rad) => facet(new THREE.CylinderGeometry(top, rad, h, Math.max(28, n)), hue, { p, r });
export const ring = (R, tube, hue, p = [0, 0, 0], r = [0, 0, 0], n = 16, m = 6, arc = Math.PI * 2) => facet(new THREE.TorusGeometry(R, tube, m * 2, n * 2, arc), hue, { p, r });
// A stick from a to b.
export function rod(a, b, w, hue, w2 = w) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new RoundedBoxGeometry(w, w2, A.distanceTo(B) + w * 0.5, 2, Math.min(w, w2) * 0.48), m = new THREE.Matrix4().lookAt(A, B, Math.abs(B.y - A.y) > Math.abs(B.x - A.x) + Math.abs(B.z - A.z) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)); m.setPosition(A.add(B).multiplyScalar(0.5)); return facet(g.applyMatrix4(m), hue); }
// A thick round-ended limb lying flat in the plane of a picture.
export const limb = (x0, y0, x1, y1, w, thick, hue) => { const a = Math.atan2(y1 - y0, x1 - x0); return [disc(w, thick, hue, [x0, y0, 0], [Math.PI / 2, 0, 0], 10), disc(w, thick, hue, [x1, y1, 0], [Math.PI / 2, 0, 0], 10), box(Math.hypot(x1 - x0, y1 - y0), w * 2 * 0.95, thick * 0.98, hue, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, a])]; };
// Colour the triangles of a shape by where their middle is.
export function paint(g, hue) { const P = g.attributes.position, H = g.attributes.hue, ix = g.index, id = (i) => (ix ? ix.getX(i) : i); for (let i = 0, n = ix ? ix.count : P.count; i < n; i += 3) { const [a, b, d] = [id(i), id(i + 1), id(i + 2)], h = hue((P.getX(a) + P.getX(b) + P.getX(d)) / 3, (P.getY(a) + P.getY(b) + P.getY(d)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(d)) / 3); if (!h) continue; const c = rgb(h), q = finish.of ? made(h) : null, M = g.attributes.mat; for (const k of [a, b, d]) { H.setXYZ(k, ...c); if (q) M.setXYZW(k, q.layer, q.scale, q.snow, q.kind); } } return g; }
export const flat = (l) => [l].flat(Infinity).filter(Boolean);
// Stand something up at p, leaning towards the nose; or lay it on the board s along it.
export const stand = (geos, p, lean = 0, turn = 0) => join(flat(geos)).applyMatrix4(new THREE.Matrix4().makeRotationX(lean).multiply(new THREE.Matrix4().makeRotationY(turn)).setPosition(...p));
export const lay = (geos, s, x, up, spin = 0) => { const a = at(s - 0.02, 0, 0), b = at(s + 0.02, 0, 0); return join(flat(geos)).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.atan2(b[1] - a[1], a[2] - b[2])).multiply(new THREE.Matrix4().makeRotationY(spin)).setPosition(...at(s, x, up))); };
export function eyes(z, x, y, r, hue = INK) { return [-1, 1].map((k) => [ball(r, hue, [k * x, y, z(k * x, y)], { s: [1, 1.18, 0.5] }), ball(r * 0.36, "#ffffff", [k * x + r * 0.3, y + r * 0.48, z(k * x, y) + r * 0.42], { s: [1, 1, 0.6], d: 0 })]); }
export function smile(z, y, w, drop, t = 0.024, hue = INK) { const n = 6, p = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1, x = (u * w) / 2, Y = y - drop * (1 - u * u); return [x, Y, z(x, Y) + 0.006]; }); return p.slice(1).map((q, i) => rod(p[i], q, t, hue)); }
export const cheeks = (z, x, y, r, hue = "#ff9db0") => [-1, 1].map((k) => ball(r, hue, [k * x, y, z(k * x, y)], { s: [1, 0.72, 0.2] }));
/* A sled from its pieces. piece: { geo, boxes, live }. live parts can move while you ride; pet is an animal of its own. */
export const piece = (geos, boxes, live = []) => ({ geo: join(flat(geos)), boxes: flat(boxes), live });
const skin = material(THREE.DoubleSide);
export const live = (geos, p = [0, 0, 0], kids = []) => { const o = new THREE.Mesh(join(flat(geos)), skin); o.position.set(...p); o.userData = { c: new THREE.Vector3(...p), feet: true }; for (const k of kids) o.add(k); return o; };
export function assemble(all, { update, pet, plastic, h, up = 0, mass = 2 } = {}) {
  const parts = [new THREE.Mesh(join(all.map((b) => b.geo)), skin), ...all.flatMap((b) => b.live)]; if (pet) parts.push(pet);
  return { plastic, kit: { planks: [], bars: [], loose: [], bricks: all, ...(pet && { bird: { mesh: pet, c: [0, up, 0], h, mass } }) }, parts, update: update && ((time, rate, air, still, v) => still || update(time, rate, air, v)) };
}
// One shape out of a mesh and everything hanging on it, as it stands right now.
export function bake(o) { const l = [], go = (q, M) => { q.updateMatrix(); const N = M.clone().multiply(q.matrix); l.push(q.geometry.clone().applyMatrix4(N)); for (const k of q.children) go(k, N); }; go(o, new THREE.Matrix4()); return join(l); }
export { LONG, THREE, join };
