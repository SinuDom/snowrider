// The bathtub on skis and the yeti in it, plus what is left of them after a crash.
import * as THREE from "three";
import { PIECES, TUBS, part, arm, duck, foam, foot, join, ski, taps, tubPiece, yetiParts } from "./props.js";
import { painted } from "./look.js";
import { damp, clamp } from "./util.js";

export class Tub {
  constructor(scene) {
    this.scene = scene; this.paint = painted({ grain: 0.06, scale: 7 }); this.gloss = painted({ grain: 0.03, scale: 3, flatShading: false });
    const M = (g, m = this.paint) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); scene.add(this.root);
    this.pieces = Array.from({ length: PIECES }, () => M(new THREE.BufferGeometry(), this.gloss)); this.setTub(TUBS[0]);
    this.skis = [-1, 1].map((k) => { const o = M(ski()); o.position.set(k * 0.42, 0, 0); return o; });
    this.taps = M(taps()); this.taps.position.set(0, 0.99, -1.16);
    this.duck = M(duck()); this.duck.position.set(0.37, 1.0, -1.0); this.duck.rotation.y = 0.35;
    this.foam = M(join([part(new THREE.CylinderGeometry(1, 1, 0.04, 26), "#27b3c4", { s: [0.56, 1, 1.0] }), foam(3, 26, 0.5, 0.95, 0.7)])); this.foam.position.y = 0.72;
    this.heap = M(foam(9, 34, 0.46, 0.3, 0.9)); this.heap.position.set(0, 0.86, -0.42); this.heap.scale.setScalar(0.001);
    this.feet = [-1, 1].map((k) => { const o = M(foot()); o.position.set(k * 0.25, 0.94, -0.72); return o; });
    this.arms = [-1, 1].map((k) => { const o = M(arm()); o.userData.k = k; return o; });
    this.yeti = new THREE.Group(); this.yetiMesh = M(join(yetiParts())); this.yetiMesh.rotation.y = Math.PI; this.yeti.add(this.yetiMesh); this.yeti.position.set(0, 0.42, 0.42);
    this.spare = [-1, 1].map((k) => { const o = M(foot()); o.position.set(k * 0.24, -0.16, -0.05); o.rotation.x = Math.PI; o.visible = false; this.yeti.add(o); return o; });
    this.home = [...this.pieces, ...this.skis, this.taps, this.duck];
    this.body.add(...this.home, this.foam, this.heap, ...this.feet, ...this.arms, this.yeti);
    for (const o of this.home) o.userData.home = [o.position.clone(), o.rotation.clone()];
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { fade: { value: 1 }, k: { value: 0 }, time: { value: 0 } }, vertexShader: "varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}", fragmentShader: "uniform float k,time,fade;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);vec3 c=.5+.5*cos(6.28*(f*1.3+n.y*.3+time*.1)+vec3(0.,2.1,4.2));gl_FragColor=vec4(mix(vec3(1.),c,.55),(f*.6+.015)*k*fade);\n#include <colorspace_fragment>\n}" }));
    this.bubble.scale.set(1.35, 1.25, 1.9); this.bubble.position.y = 0.95; this.bubble.renderOrder = 6; this.body.add(this.bubble);
    this.slosh = 0; this.up = 0; this.lean = 0; this.foamK = 0; this.squash = 0; this.shieldK = 0; this.debris = []; this.wreck = false;
  }
  setTub(t) { this.kind = t; this.pieces.forEach((p, i) => { p.geometry.dispose(); p.geometry = tubPiece(i, t); }); }
  reset() {
    for (const o of this.home) { this.body.add(o); o.position.copy(o.userData.home[0]); o.rotation.copy(o.userData.home[1]); }
    this.body.add(this.yeti); this.yeti.position.set(0, 0.42, 0.42); this.yeti.rotation.set(0, 0, 0); this.spare.forEach((f) => (f.visible = false));
    for (const o of [this.foam, this.heap, ...this.feet, ...this.arms]) o.visible = true;
    this.debris = []; this.wreck = false; this.up = this.lean = this.slosh = this.squash = this.shieldK = 0; this.root.visible = true; this.body.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0);
  }
  // How it sits, leans and wobbles. st: { air, vy, steer, fill (0..1 foam), shield, time, seen }
  pose(st, dt) {
    if (this.wreck) return;
    const { time: t } = st;
    this.lean = damp(this.lean, st.steer, 7, dt); this.slosh = damp(this.slosh, -st.steer * 0.2 + Math.sin(t * 9) * 0.012, 5, dt);
    this.up = damp(this.up, st.air ? 1 : 0, st.air ? 9 : 12, dt); this.squash = damp(this.squash, 0, 9, dt); this.foamK = damp(this.foamK, st.fill, 5, dt); this.shieldK = damp(this.shieldK, st.shield ? 1 : 0, 6, dt);
    this.body.rotation.z = -this.lean * 0.13 + Math.sin(t * 21) * 0.004 * (st.air ? 0 : 1); this.body.position.y = -this.squash * 0.12;
    this.foam.rotation.z = this.slosh; this.foam.position.y = 0.72 + Math.abs(this.slosh) * 0.05 - this.squash * 0.05;
    this.heap.scale.setScalar(0.001 + this.foamK * 0.95); this.heap.rotation.z = this.slosh * 1.4; this.heap.position.y = 0.72 + this.foamK * 0.14;
    this.feet.forEach((f, i) => { const k = i ? 1 : -1; f.position.y = 0.94 + this.up * 0.13 + Math.sin(t * 2.2 + i) * 0.012 - this.squash * 0.07; f.rotation.set(0.12 - this.up * 0.35, 0, -k * 0.13 - this.lean * 0.2 - k * this.up * (0.2 + Math.sin(t * 17 + i) * 0.1)); });
    this.arms.forEach((a, i) => { const k = i ? 1 : -1, u = this.up; a.position.set(k * (0.53 + 0.08 * u), 1.27 + 0.12 * u, 0.42 - 0.12 * u); a.rotation.set(0.95 + u * 1.35 + Math.sin(t * 15 + i * 2) * 0.12 * u, 0, k * (0.2 + u * 0.5) + this.lean * 0.1); });
    this.duck.rotation.z = Math.sin(t * 8) * 0.05 - this.lean * 0.18; this.duck.position.y = this.duck.userData.home[0].y + this.up * 0.05 + this.squash * 0.06;
    this.bubble.material.uniforms.k.value = this.shieldK; this.bubble.material.uniforms.time.value = t; this.bubble.visible = this.shieldK > 0.02; this.bubble.material.uniforms.fade.value = 1; if (st.inside) this.bubble.visible = false; this.arms.forEach((a) => (a.visible = !st.inside));
  }
  smash(vel, soft) {
    this.wreck = true; this.bubble.visible = false; this.heap.visible = this.foam.visible = false; this.feet.forEach((f) => (f.visible = false)); this.arms.forEach((a) => (a.visible = false)); this.spare.forEach((f) => (f.visible = true)); this.yeti.visible = true;
    this.root.updateMatrixWorld(true);
    for (const o of [...this.home, this.yeti]) {
      const local = o === this.yeti ? new THREE.Vector3(0, 1, 0.3) : o.geometry.boundingSphere?.center.clone() ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere.center.clone());
      if (o !== this.yeti && this.pieces.includes(o)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); local.copy(o.geometry.boundingSphere.center); }
      this.scene.attach(o);
      const q = soft ? 0.35 : 1, r = () => (Math.random() - 0.5) * 2, main = o === this.yeti;
      this.debris.push({ o, main, v: new THREE.Vector3(main ? vel.x * 0.4 : (local.x * 5 + r() * 2.5) * q + vel.x * 0.1, main ? 8.5 * q : (4 + Math.random() * 5) * q, main ? vel.z * 0.42 : (vel.z * -0.02 + local.z * 2 + r() * 3) * q + vel.z * 0.08), w: main ? new THREE.Vector3(-6.4, 0.4, 0) : new THREE.Vector3(r() * 6, r() * 6, r() * 6), r: main ? 0.85 : 0.12, still: false });
    }
  }
  tumble(dt, floor, sink) {
    for (const d of this.debris) {
      const o = d.o; if (d.still) { if (d.main) this.spare.forEach((f, i) => (f.rotation.z = Math.sin(performance.now() / 130 + i * 2) * 0.35)); continue; }
      d.v.y -= 20 * dt; o.position.addScaledVector(d.v, dt); o.rotation.x += d.w.x * dt; o.rotation.y += d.w.y * dt; o.rotation.z += d.w.z * dt;
      const y = floor(o.position.x, -o.position.z); if (y === null || sink) { if (o.position.y < -1e6) d.still = true; continue; }
      if (d.main) { if (o.position.y < y + 0.95 && d.v.y < 0) { o.position.y = y + 0.92; o.rotation.set(Math.PI + 0.12, 0.3, 0.1); d.still = true; d.landed = true; } }
      else if (o.position.y < y + d.r && d.v.y < 0) { o.position.y = y + d.r; if (d.v.length() < 2.2) d.still = true; d.v.y *= -0.38; d.v.x *= 0.62; d.v.z *= 0.62; d.w.multiplyScalar(0.55); }
    }
  }
  get rider() { return this.debris.find((d) => d.main); }
}
