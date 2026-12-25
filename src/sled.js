// A plank toboggan with a curled nose. It comes apart in pieces.
import * as THREE from "three";
import { facet, join, material } from "./paint.js";
import { plank } from "./plank.js";
import { xmas } from "./xmas.js";
const bar = (z, y, w, tilt = 0) => join([facet(new THREE.BoxGeometry(w, 0.1, 0.22), "#8a6057", { p: [0, y, z], r: [tilt, 0, 0] }), ...[-0.36, 0, 0.36].map((x) => facet(new THREE.IcosahedronGeometry(0.032, 0), "bolt", { p: [x, y + 0.055 * Math.cos(tilt), z + 0.055 * Math.sin(tilt)] }))]);
const wood = () => { const m = material(THREE.DoubleSide); return { parts: [plank(-0.35, 0.335, 0), plank(0, 0.335, 1), plank(0.35, 0.335, 0), bar(-1.4, 0.74, 1.12), bar(-0.58, 0.215, 1.16), bar(0.12, 0.2, 1.16), bar(0.82, 0.2, 1.16)].map((g) => new THREE.Mesh(g, m)) }; }, MAKE = { plank: wood, xmas };
export class Sled {
  constructor(scene) { this.scene = scene; this.root = new THREE.Group(); this.root.rotation.order = "YXZ"; this.tip = new THREE.Group(); this.root.add(this.tip); scene.add(this.root); this.made = {}; this.skin = "plank"; this.parts = []; this.reset(); }
  // Each part turns about its own middle when the sled comes apart.
  build(k) { const set = MAKE[k](); for (const o of set.parts) { o.frustumCulled = false; for (const e of o.children) e.frustumCulled = false; if (o.userData.feet) continue; o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()); for (const e of [o, ...o.children]) e.geometry.translate(-c.x, -c.y, -c.z); o.userData.c = c; } return set; }
  wear(k) { this.skin = k; if (!this.bits) this.reset(); } // a broken sled changes when it is whole again
  reset() { this.bits = null; for (const o of this.parts) o.removeFromParent(); this.set = this.made[this.skin] ??= this.build(this.skin); this.parts = this.set.parts; for (const o of this.parts) { this.tip.add(o); o.position.copy(o.userData.c); o.rotation.set(0, 0, 0); o.scale.setScalar(1); } this.tip.rotation.set(0, 0, 0); this.tip.position.set(0, 0, 0); }
  update(time, rate, air) { this.set.update?.(time, rate, air, !!this.bits); }
  smash(vx, vz) { this.root.updateMatrixWorld(true); const r = () => Math.random() * 2 - 1; this.bits = this.parts.map((o) => { this.scene.attach(o); return { o, v: o.userData.feet ? new THREE.Vector3(innerWidth > innerHeight ? 2.5 : 0.7, 3.2, 0.5) : new THREE.Vector3(r() * 2.4 + vx * 0.07, 1.4 + Math.random() * 2.6, r() * 2.2 + vz * 0.07), w: o.userData.feet ? new THREE.Vector3() : new THREE.Vector3(r() * 4, r() * 5, r() * 4) }; }); }
  settle(dt, floor) { for (const b of this.bits || []) { b.v.y -= 9.8 * dt; const p = b.o.position; p.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt; if (b.o.userData.feet) { const f = Math.exp(-5 * dt), q = b.o.rotation; q.set(-0.8 + (q.x + 0.8) * f, q.y * f, 0.3 + (q.z - 0.3) * f); b.o.scale.setScalar(1.7 + (b.o.scale.x - 1.7) * f); } // he flops back into the snow and looks up at the camera
      const y = floor(p.x, -p.z), lift = b.o.userData.feet ? 0.08 : 0.12; if (y !== null && p.y < y + lift && p.y > y - 2) { p.y = y + lift; b.v.y = Math.abs(b.v.y) * 0.25; const f = Math.exp(-7 * dt); b.v.x *= f; b.v.z *= f; b.w.multiplyScalar(f); } } }
}
