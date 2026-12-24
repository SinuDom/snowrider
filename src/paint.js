// One plain material for everything: flat facets, one light, no shadows.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./util.js";
export const HUE = { snow: "#ffffff", ice: "#e2fbff", ice2: "#cdeaff", rock: "#6e748c", rock2: "#5d6279", bark: "#8d635a", bark2: "#7a534b", cut: "#c08a5c", pine: "#4a8a6b", pine2: "#3f7a5d", plank: "#b08a57", roof: "#d3a25d", log: "#7d5247", carrot: "#e07a35", coal: "#1d2030", bolt: "#9db6e6", red: "#e2452f", yellow: "#e9c62d", flame: "#f07a1c", flame2: "#ffab3d", bone: "#b9d2f2" };
const uni = { uSky: { value: new THREE.Color("#a9b9c4") }, uFar: { value: new THREE.Vector2(150, 285) } };
export const material = (side = THREE.FrontSide) => new THREE.ShaderMaterial({ side, uniforms: uni, vertexShader: `attribute vec3 hue;varying vec3 h,n;varying float d;
  void main(){
    #ifdef USE_INSTANCING
    mat4 m=modelMatrix*instanceMatrix;
    #else
    mat4 m=modelMatrix;
    #endif
    h=hue;n=mat3(m)*normal;vec4 p=viewMatrix*m*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec3 h,n;varying float d;uniform vec3 uSky;uniform vec2 uFar;
  void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
    float k=clamp((dot(N,normalize(vec3(.55,.74,.40)))+.28)/.95,0.,1.);
    float w=smoothstep(.72,.86,min(h.r,h.b));
    vec3 shade=mix(vec3(.37,.40,.50),vec3(.47,.56,.75),w);
    if(h.r>.93&&h.b<.3)shade=vec3(.80,.66,.6);
    gl_FragColor=vec4(mix(h*mix(shade,vec3(1.),k),uSky,smoothstep(uFar.x,uFar.y,d)*.85),1.);}` });
const col = new THREE.Color();
export const rgb = (h) => { col.setStyle(HUE[h] || h, THREE.LinearSRGBColorSpace); return [col.r, col.g, col.b]; };
// Turn any shape into loose facets, knocked about a little, in one colour or a mix.
export function facet(geo, hues, { jit = 0, seed = 1, p = [0, 0, 0], r = [0, 0, 0], s = 1, pick } = {}) {
  let g = geo.clone(); const R = rng(seed), P = g.attributes.position; if (jit) { const at = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(3)).join(); if (!at.has(k)) at.set(k, [R.range(-jit, jit), R.range(-jit, jit), R.range(-jit, jit)]); const j = at.get(k); P.setXYZ(i, P.getX(i) + j[0], P.getY(i) + j[1], P.getZ(i) + j[2]); } }
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])))); if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k); g.computeVertexNormals();
  const n = g.attributes.position.count, h = new Float32Array(n * 3), L = [].concat(hues).map(rgb), N = g.attributes.normal, Q = g.attributes.position; for (let i = 0; i < n; i += 3) { const c = pick ? rgb(pick(N.getY(i), (Q.getY(i) + Q.getY(i + 1) + Q.getY(i + 2)) / 3)) : L[Math.floor(R() * L.length)]; for (let k = 0; k < 3; k++) h.set(c, (i + k) * 3); } g.setAttribute("hue", new THREE.BufferAttribute(h, 3)); return g;
}
export const join = (l) => mergeGeometries(l);
// Loose triangles collected one at a time.
export class Tris { constructor() { this.p = []; this.h = []; } tri(a, b, c, hue) { this.p.push(...a, ...b, ...c); const q = Array.isArray(hue) ? hue : rgb(hue); this.h.push(...q, ...q, ...q); } quad(a, b, c, d, hue, hue2 = hue) { this.tri(a, b, c, hue); this.tri(a, c, d, hue2); } build() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("hue", new THREE.Float32BufferAttribute(this.h, 3)); g.computeVertexNormals(); return g; } }
