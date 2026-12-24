// A flat figure from a sheet of video frames, given a thick white edge like a cardboard standee. He dances on the second crossbar, low enough to see over.
import * as THREE from "three";
import { damp } from "./util.js";
const LAYERS = 9, DEEP = 0.075, TALL = 0.86, vert = "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
// In the sheet, alpha is the distance to his outline: above .5 is him, .2 to .5 is the white edge.
const frag = `varying vec2 u;uniform sampler2D map;uniform vec4 cell;uniform float face;
  void main(){vec4 c=texture2D(map,cell.xy+u*cell.zw);float w=max(fwidth(c.a),.004),a=clamp((c.a-.2)/w+.5,0.,1.);if(a<.02)discard;
    vec3 h=mix(vec3(.62,.69,.80),mix(vec3(1.),c.rgb,clamp((c.a-.5)/w+.5,0.,1.)),face);gl_FragColor=vec4(h,a);}`;
export class Dancer {
  constructor(image, sheet) {
    [this.cols, this.rows, this.count, this.fps] = sheet; const t = (this.tex = new THREE.Texture(image)); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true;
    const wide = (TALL * (image.width / this.cols)) / (image.height / this.rows), geo = new THREE.PlaneGeometry(wide, TALL).translate(0, TALL / 2, 0); this.cell = { value: new THREE.Vector4(0, 0, 1 / this.cols, 1 / this.rows) }; const map = { value: t };
    this.root = new THREE.Group(); this.sway = new THREE.Group(); this.root.add(this.sway); for (let i = 0; i < LAYERS; i++) { const face = i === LAYERS - 1 ? 1 : 0, o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { map, cell: this.cell, face: { value: face } }, side: THREE.DoubleSide, alphaToCoverage: true })); o.position.z = (i / (LAYERS - 1) - 1) * DEEP; o.frustumCulled = false; this.sway.add(o); }
    this.lean = this.turn = 0;
  }
  sit(tip) { tip.add(this.root); this.root.position.set(0, 0.265, -0.56); this.root.rotation.set(0, 0, 0); this.root.scale.setScalar(1); }
  // After a crash he stands beside the wreck and carries on.
  hop(scene, x, y, z, look) { scene.add(this.root); this.root.position.set(x, y, z); this.root.rotation.set(look * 0.8, 0, 0); this.root.scale.setScalar(2.2); }
  frame(t) { return Math.floor(t * this.fps) % this.count; }
  update(dt, time, rate) { const i = this.frame(time); this.cell.value.x = (i % this.cols) / this.cols; this.cell.value.y = 1 - (Math.floor(i / this.cols) + 1) / this.rows; this.lean = damp(this.lean, rate * 0.13, 6, dt); this.turn = damp(this.turn, rate * 0.3, 5, dt); this.sway.rotation.set(0, Math.sin(time * 1.7) * 0.16 - this.turn, this.lean); }
}
