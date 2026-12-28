// A plank toboggan with a curled nose. How it breaks is in wreck.js.
import * as THREE from "three";
import { facet, join, material } from "./paint.js";
import { plank } from "./plank.js";
import { Wreck } from "./wreck.js";
import { xmas } from "./xmas.js";
import { brickSled } from "./brick.js";
import { donut, frog, ginger } from "./cute.js";
const bar = (z, y, w, tilt = 0) => join([facet(new THREE.BoxGeometry(w, 0.1, 0.22), "#8a6057", { p: [0, y, z], r: [tilt, 0, 0] }), ...[-0.36, 0, 0.36].map((x) => facet(new THREE.IcosahedronGeometry(0.032, 0), "bolt", { p: [x, y + 0.055 * Math.cos(tilt), z + 0.055 * Math.sin(tilt)] }))]);
const wood = () => { const m = material(THREE.DoubleSide); const kit = { planks: [-1, 0, 1].map((k) => ({ x: k * 0.35, w: 0.335, seed: k ? 0 : 1 })), bars: [[-1.4, 0.74, 1.12], [-0.58, 0.215, 1.16], [0.12, 0.2, 1.16], [0.82, 0.2, 1.16]].map(([z, y, w]) => ({ z, y, w, h: 0.1, d: 0.22, hue: "#8a6057" })), loose: [] }; return { kit, parts: [plank(-0.35, 0.335, 0), plank(0, 0.335, 1), plank(0.35, 0.335, 0), bar(-1.4, 0.74, 1.12), bar(-0.58, 0.215, 1.16), bar(0.12, 0.2, 1.16), bar(0.82, 0.2, 1.16)].map((g) => new THREE.Mesh(g, m)) }; }, MAKE = { plank: wood, xmas, brick: brickSled, ginger, donut, frog };
export class Sled {
  constructor(scene) { this.scene = scene; this.root = new THREE.Group(); this.root.rotation.order = "YXZ"; this.tip = new THREE.Group(); this.root.add(this.tip); scene.add(this.root); this.made = {}; this.skin = "plank"; this.animal = "penguin"; this.parts = []; this.reset(); }
  // Each part turns about its own middle when the sled comes apart.
  build(k) { const set = MAKE[k](); for (const o of set.parts) { o.frustumCulled = false; o.traverse((e) => (e.frustumCulled = false)); if (o.userData.feet) continue; o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()); for (const e of [o, ...o.children]) e.geometry.translate(-c.x, -c.y, -c.z); o.userData.c = c; } return set; }
  get plastic() { return !!this.set.plastic; }
  wear(k) { this.skin = k; if (!this.bits) this.reset(); } // a broken sled changes when it is whole again
  pet(k) { this.animal = k; if (!this.bits) this.set.pet?.(k); }
  reset() { this.bits?.clear(); this.next?.clear(); this.bits = this.next = null; this.tip.visible = true; for (const o of this.parts) o.removeFromParent(); this.set = this.made[this.skin] ??= this.build(this.skin); this.set.pet?.(this.animal); this.parts = this.set.parts; for (const o of this.parts) { this.tip.add(o); o.position.copy(o.userData.c); o.rotation.set(0, 0, 0); o.scale.setScalar(1); } this.tip.rotation.set(0, 0, 0); this.tip.position.set(0, 0, 0); }
  update(time, rate, air, v = 0) { this.set.update?.(time, rate, air, !!this.bits, v); }
  // Get the pieces ready where the sled will hit, then swap them in when it does.
  crack(o) { this.root.updateMatrixWorld(true); this.next = new Wreck(this.scene, this.set.kit, this.tip.matrixWorld, o); this.next.o.visible = false; }
  smash() { this.bits = this.next; this.next = null; this.bits.o.visible = true; this.tip.visible = false; }
}
