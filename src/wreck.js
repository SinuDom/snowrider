// The sled breaking up. Every plank snaps clean in two, the bars come off whole, and a physics engine (cannon-es, MIT) does the rest.
import { force } from "./worlds.js";
import * as THREE from "three";
import { Body, Box, ContactMaterial, Cylinder, Heightfield, LockConstraint, Material, Plane, Quaternion, Sphere, Vec3, World } from "cannon-es";
import { Tris, join, material } from "./paint.js";
import { LONG, along, bit } from "./plank.js";
import { lights } from "./xmas.js";
import { bake } from "./craft.js";
const WOOD = ["#8f665c", "#966c61"], r = (a, b) => a + (b - a) * Math.random();
// A straight or curled length of board from a to b, square at both ends.
function piece(pos, a, b, top, under, edge) {
  const t = new Tris(), K = Math.max(1, Math.ceil((b - a) / 0.14)), V = (k, e, up) => pos(a + ((b - a) * k) / K, e, up);
  for (let k = 0; k < K; k++) { t.quad(V(k, -1, 1), V(k, 1, 1), V(k + 1, 1, 1), V(k + 1, -1, 1), top(a + ((b - a) * (k + 0.5)) / K)); t.quad(V(k, -1, 0), V(k + 1, -1, 0), V(k + 1, 1, 0), V(k, 1, 0), under); for (const e of [-1, 1]) t.quad(V(k, e, 0), V(k, e, 1), V(k + 1, e, 1), V(k + 1, e, 0), edge); }
  for (const k of [0, K]) t.quad(V(k, -1, 0), V(k, 1, 0), V(k, 1, 1), V(k, -1, 1), edge); return t.build();
}
// The box a stretch of plank fills, for the physics.
function slab(x, w, a, b, thick = 0.07) { const p = along(a, x, thick / 2), q = along(b, x, thick / 2), dz = q[2] - p[2], dy = q[1] - p[1]; return { c: [x, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], h: [w / 2, thick / 2, Math.hypot(dz, dy) / 2], tilt: Math.atan2(dy, -dz) }; }
export class Wreck {
  // ground(x, s) is the height of the snow, solids what stands near by, crackle() and knock(force) are told about it.
  constructor(scene, kit, M, { v, spin, at, ground, solids, balls, walls, crackle, knock }) {
    this.o = new THREE.Group(); scene.add(this.o); this.scene = scene; this.mat = material(THREE.DoubleSide); this.t = 0; this.crackle = crackle; const w = (this.w = new World({ gravity: new Vec3(0, -9.9 * force(-new THREE.Vector3().setFromMatrixPosition(M).z).pull, 0) })); w.solver.iterations = 14; w.defaultContactMaterial.friction = 0.3; w.defaultContactMaterial.restitution = 0.38; w.allowSleep = true; this.wood = new Material("wood"); this.snow = new Material("snow"); w.addContactMaterial(new ContactMaterial(this.wood, this.snow, { friction: 0.2, restitution: 0.24 }));
    this.rot = new THREE.Quaternion(); this.off = new THREE.Vector3(); this.M = M.clone(); M.decompose(this.off, this.rot, new THREE.Vector3()); this.bits = []; this.joints = []; this.v = v; this.spin = spin; this.knock = knock;
    const rows = kit.planks.map((p) => { const T = p.tint?.top || WOOD, ends = [0, r(1.05, 1.65), LONG], row = [];
      for (let i = 0; i < ends.length - 1; i++) { const [a, b] = [ends[i], ends[i + 1]], geo = [piece((s, u, up) => along(s, p.x + (u * p.w) / 2, up * 0.07), a, b, (s) => T[(bit(s) + p.seed + 1) % 2], p.tint?.under || "bark2", p.tint?.edge || "#6d4a43")]; if (p.rail) geo.push(piece((s, u, up) => along(s, p.rail * 0.536 + u * 0.036, -0.045 + up * 0.15), a, b, (s) => p.stripes[Math.floor(s / 0.186) % 2], p.stripes[1], p.stripes[0]));
        const boxes = []; for (let s = a; s < b - 0.02;) { const e = Math.min(b, s < 1.55 ? Math.max(1.6, s + 0.1) : s + 0.26); boxes.push(slab(p.x, p.w, s, e)); s = e; } row.push(this.add(join(geo), boxes, 0, { a, b, x: p.x })); }
      for (let i = 1; i < row.length; i++) this.tie(row[i - 1], row[i], along(ends[i], p.x, 0.03)); return row; }).flat();
    for (const b of kit.bars) { const low = b.y - b.h / 2, xs = [-0.36, 0, 0.36], bar = this.add(piece((x, u, up) => [x, low + up * b.h, b.z + (u * b.d) / 2], -b.w / 2, b.w / 2, () => b.hue, b.under || "#6f4a43", b.under || "#7a534b"), [{ c: [0, b.y, b.z], h: [b.w / 2, b.h / 2, b.d / 2], tilt: 0 }], 0, {}, b.lights ? lights(...b.lights, xs) : []);
      for (const x of xs) { const far = (q) => Math.min(...[q.a, (q.a + q.b) / 2, q.b].map((s) => { const k = along(s, x, 0); return Math.hypot(k[2] - b.z, k[1] - b.y); })); this.tie(rows.filter((q) => Math.abs(q.x - x) < 0.1).sort((p, q) => far(p) - far(q))[0], bar, [x, low, b.z], 0.03); } }
    for (const l of kit.loose) this.tie(this.bits.find((q) => q.x === 0 && q.b === LONG), this.add(l.geo.clone(), [{ c: l.c, h: l.h, tilt: 0 }], l.mass, {}), l.c, 0.05);
    // Toy bricks: each one hangs on its nearest neighbour until it lets go.
    if (kit.bricks) { const all = kit.bricks.map((b) => this.add(join([b.geo, ...(b.live || []).map(bake)]), b.boxes, 0, { mid: b.boxes[0].c })), done = [all[0]]; for (const b of all.slice(1)) { const far = (q) => Math.hypot(...q.mid.map((v, i) => v - b.mid[i])); this.tie(done.reduce((p, q) => (far(q) < far(p) ? q : p)), b, b.mid); done.push(b); } }
    if (kit.bird) { const m = kit.bird.mesh, c = m.userData.c, g = bake(m); const bird = this.add(g, [{ c: [c.x, c.y + kit.bird.c[1], c.z], h: kit.bird.h, tilt: 0 }], kit.bird.mass, {}); bird.body.velocity.y += 2.2; }
    this.ground = ground; this.wide = walls.length ? Math.min(...walls.map((q) => Math.abs(q[1]))) - 0.3 : 1e9; this.world(at, ground, solids, balls, walls);
  }
  add(geo, boxes, mass, info, extra = []) {
    const vol = boxes.map((b) => b.h[0] * b.h[1] * b.h[2] * 8), all = vol.reduce((a, b) => a + b), c = [0, 1, 2].map((k) => boxes.reduce((a, b, i) => a + b.c[k] * vol[i], 0) / all), mesh = new THREE.Mesh(geo, this.mat); for (const o of [mesh, ...extra]) { o.geometry.translate(-c[0], -c[1], -c[2]); o.frustumCulled = false; } for (const o of extra) mesh.add(o); this.o.add(mesh);
    const body = new Body({ material: this.wood, mass: mass || Math.max(0.25, all * 420), linearDamping: 0.03, angularDamping: 0.12, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.4 }); for (const b of boxes) { const q = new Quaternion(); q.setFromAxisAngle(new Vec3(1, 0, 0), b.tilt); body.addShape(new Box(new Vec3(...b.h)), new Vec3(...b.c.map((v, k) => v - c[k])), q); }
    const p = new THREE.Vector3(...c).applyMatrix4(this.M), arm = p.clone().sub(this.off); body.position.set(p.x, p.y, p.z); body.quaternion.set(this.rot.x, this.rot.y, this.rot.z, this.rot.w); const turn = new THREE.Vector3(0, this.spin, 0).cross(arm); body.velocity.set(this.v.x + turn.x, this.v.y, this.v.z + turn.z); body.angularVelocity.set(0, this.spin, 0); this.w.addBody(body);
    body.addEventListener("collide", (e) => this.knock(Math.abs(e.contact.getImpactVelocityAlongNormal()) * Math.min(2, body.mass))); const bit = { ...info, mesh, body, c }; this.bits.push(bit); return bit;
  }
  // Nails and wood fibres hold for a moment, and give way from the nose backwards.
  tie(a, b, p, late = 0) { const c = new LockConstraint(a.body, b.body, { maxForce: 420 }); c.collideConnected = false; this.w.addConstraint(c); this.joints.push({ c, a, b, t: 0.004 + late * 0.7 + (p[2] + 1.45) * 0.02 + r(0, 0.012) }); }
  world(at, ground, solids, balls, walls) {
    const N = 34, x0 = at.x - N / 2, s0 = at.s - 9, H = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: 43 }, (_, j) => ground(x0 + i, s0 + j))), field = new Body({ mass: 0, material: this.snow, shape: new Heightfield(H, { elementSize: 1 }) }); field.position.set(x0, 0, -s0); field.quaternion.setFromEuler(-Math.PI / 2, 0, 0); this.w.addBody(field);
    for (const o of solids) { if (o.span) { for (const [x, w, low, top] of o.boxes) { const b = new Body({ mass: 0, shape: new Box(new Vec3(w, (top - low) / 2, 5.2)) }); b.position.set(x, (top + low) / 2, -o.s); this.w.addBody(b); } continue; } const base = o.low ?? ground(o.x, o.s) - 0.4, h = Math.max(0.5, o.top - (o.deck?.pitch ? o.deck.pitch * o.deck.a * 0.5 : 0) - base), b = new Body({ mass: 0, shape: o.half ? new Box(new Vec3(o.half, h / 2, o.deep)) : o.deck ? new Box(new Vec3(o.deck.a * 0.86, h / 2, o.deck.b * 0.9)) : new Cylinder(o.r * 0.72, o.r * 0.85, h, 9) }); b.position.set(o.x, base + h / 2, -o.s); this.w.addBody(b); }
    for (const o of balls) { const b = new Body({ mass: 0, shape: new Sphere(0.75) }); b.position.set(o.x, o.y, -o.s); this.w.addBody(b); }
    for (const [k, x] of walls) { const b = new Body({ mass: 0, shape: new Plane() }); b.position.set(x, 0, 0); b.quaternion.setFromEuler(0, (-k * Math.PI) / 2, 0); this.w.addBody(b); }
  }
  update(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.0045)); for (let i = 0; i < n; i++) { this.t += dt / n; this.joints = this.joints.filter((j) => { if (this.t < j.t) return true; this.w.removeConstraint(j.c); for (const q of [j.a, j.b]) { const v = q.body.velocity, a = q.body.angularVelocity; v.x += r(-1.5, 1.5); v.y += r(0.3, 2.4); v.z += r(-1, 1); a.x += r(-7, 4); a.y += r(-5, 5); a.z += r(-6, 6); q.body.wakeUp(); } if (j.a.mesh !== this.last) this.crackle(); this.last = j.a.mesh; return false; }); this.w.step(dt / n); for (const { body } of this.bits) { const v = body.velocity, p = body.position; const g = Math.abs(p.x) < this.wide ? this.ground(p.x, -p.z) : null; if (g !== null && p.y < g - 0.06 && p.y > g - 1.2) { p.y = g + 0.04; v.y = v.y < -1.5 ? -v.y * 0.24 : 0; v.x *= 0.7; v.z *= 0.7; body.angularVelocity.scale(0.7, body.angularVelocity); if (Math.hypot(v.x, v.y, v.z) < 0.7) body.sleep(); } /* small pieces can slip through the snow, or past the patch of it made for the crash: back up they come, and to rest */ v.y = Math.min(v.y, 4.6); const f = Math.hypot(v.x, v.z); if (f > 9 && this.t > 0.12) { v.x *= 9 / f; v.z *= 9 / f; } } } // nothing gets shot off out of sight
    for (const b of this.bits) { b.mesh.position.copy(b.body.position); b.mesh.quaternion.copy(b.body.quaternion); }
  }
  clear() { this.scene.remove(this.o); for (const b of this.bits) { b.mesh.geometry.dispose(); for (const e of b.mesh.children) e.geometry.dispose(); } this.mat.dispose(); }
}
