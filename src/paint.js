// One plain material for everything: flat facets, one light, no shadows.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./util.js";
export const HUE = { snow: "#ffffff", ice: "#e2fbff", ice2: "#cdeaff", rock: "#6e748c", rock2: "#5d6279", bark: "#8d635a", bark2: "#7a534b", cut: "#c08a5c", pine: "#4a8a6b", pine2: "#3f7a5d", plank: "#b08a57", roof: "#d3a25d", log: "#7d5247", carrot: "#e07a35", coal: "#1d2030", bolt: "#9db6e6", red: "#e2452f", yellow: "#e9c62d", flame: "#f07a1c", flame2: "#ffab3d", bone: "#b9d2f2" };
import { KNOTS, STEP, bend, middle } from "./hill.js";
export const curved = { uBend: { value: bend.at }, uFrom: { value: new THREE.Vector4() }, uOn: { value: 0 } };
// Called before each picture: bends the valley round the camera that is taking it.
export const facing = (cam) => { curved.uOn.value = bend.on ? 1 : 0; if (bend.on) { const s = -cam.matrixWorld.elements[14], [x, z, a] = middle(s); curved.uFrom.value.set(x, z, a, s); } };
export const CURL = `uniform vec4 uBend[${KNOTS}];uniform vec4 uFrom;uniform float uOn;
  void curl(inout vec4 p,inout vec3 n){if(uOn<.5)return;float f=-p.z+60.;int i=int(clamp(f/${STEP}.,0.,${KNOTS - 1}.));vec4 q=uBend[i];float t=f-float(i)*${STEP}.,a=q.z+q.w*t,m=q.z+q.w*t*.5,l=t*(1.-q.w*q.w*t*t/24.),x=q.w*p.x>.8?.8/q.w:p.x;
    vec2 w=vec2(q.x+sin(m)*l+cos(a)*x,q.y-cos(m)*l+sin(a)*x)-uFrom.xy;float c=cos(uFrom.z),s=sin(uFrom.z);p.x=c*w.x+s*w.y;p.z=c*w.y-s*w.x-uFrom.w;n=vec3(n.x*cos(a)-n.z*sin(a),n.y,n.x*sin(a)+n.z*cos(a));}
  `;
// uNight, uDusk: how dark it is, and how red. uLamp, uTint: the lamps nearest to you (place and reach, colour). uHead, uAim: the lamp on the sled. uCave: from where to where it is dark. uWash, uSea: the light of a world, and the light that plays on the bottom of the sea.
export const LAMPS = 10, uni = { ...curved, uTime: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 }, uLit: { value: 0 }, uMid: { value: 0 }, uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uTint: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uHead: { value: new THREE.Vector4() }, uAim: { value: new THREE.Vector2(0, -1) }, uSky: { value: new THREE.Vector3(0.663, 0.725, 0.769) }, uFar: { value: new THREE.Vector2(150, 285) }, uCave: { value: new THREE.Vector2(-1e6, -1e6) }, uWash: { value: new THREE.Vector3(1, 1, 1) }, uSea: { value: new THREE.Vector2(0, 0) } };
export const material = (side = THREE.FrontSide) => new THREE.ShaderMaterial({ side, uniforms: uni, vertexShader: `${CURL}attribute vec3 hue;varying vec3 h,n,glow,at;varying float d,dark;uniform vec2 uCave;uniform vec4 uLamp[${LAMPS}];uniform vec3 uTint[${LAMPS}];uniform float uLit,uMid;
  void main(){
    #ifdef USE_INSTANCING
    mat4 m=modelMatrix*instanceMatrix;
    #else
    mat4 m=modelMatrix;
    #endif
    h=hue;n=mat3(m)*normal;vec4 g=m*vec4(position,1.);at=g.xyz;dark=smoothstep(uCave.x-2.,uCave.x+16.,-g.z)*(1.-smoothstep(uCave.y-16.,uCave.y+2.,-g.z));glow=vec3(0.);
    if(uLit>.5&&abs(at.z+uMid)<92.){vec3 N=normalize(n);for(int i=0;i<${LAMPS};i++){if(float(i)>=uLit)break;vec3 L=uLamp[i].xyz-at;float r=length(L),q=max(0.,1.-r/uLamp[i].w);glow+=uTint[i]*q*q*(.45+.75*abs(dot(N,L/max(r,.01))));}}
    curl(g,n);vec4 p=viewMatrix*g;d=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec3 h,n,glow,at;varying float d,dark;uniform vec3 uSky,uWash;uniform vec2 uFar,uAim,uSea;uniform vec4 uHead;uniform float uNight,uDusk;
  void main(){vec3 h=h;float lit=step(1.5,h.r),pane=step(3.5,h.r);h.r-=2.*(lit+pane);lit=mix(lit,uNight,pane);h=mix(h,vec3(1.,.80,.42),pane*uNight);vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
    float k=clamp((dot(N,normalize(vec3(.55,.74,.40)))+.28)/.95,0.,1.);
    float w=smoothstep(.72,.86,min(h.r,h.b));
    vec3 shade=mix(vec3(.37,.40,.50),vec3(.47,.56,.75),w);
    if(h.r>.93&&h.b<.3)shade=vec3(.80,.66,.6);
    vec3 sun=mix(shade,vec3(1.),k)*mix(mix(vec3(1.),vec3(1.,.82,.76),uDusk),mix(vec3(.38,.46,.74),vec3(.52,.60,.92),w),uNight)*mix(vec3(1.),vec3(.29,.39,.60),dark)*uWash+glow;
    if(uHead.w>0.){vec3 L=at-uHead.xyz;float r=length(L);sun+=uHead.w*mix(.72,1.,w)*vec3(.92,.76,.36)*(smoothstep(.72,.96,dot(L.xz,uAim)/max(length(L.xz),.01))*(1.-smoothstep(12.,85.,r))*smoothstep(0.,5.,r)+.5*max(0.,1.-r/6.))*(.55+.45*abs(dot(N,L/max(r,.01))));}
    if(uSea.x>0.){vec2 q=at.xz*.42;float t=uSea.y,c=sin(q.x*1.7+t+sin(q.y*1.3+t*.8)*1.6)+sin(q.y*2.1-t*1.2+sin(q.x*1.1-t*.6)*1.7);sun+=uSea.x*max(0.,N.y)*smoothstep(.55,1.75,abs(c))*vec3(.20,.30,.28);}
    sun=mix(sun,vec3(1.),lit);vec3 c=h*sun;c/=max(1.,max(c.r,max(c.g,c.b)));
    gl_FragColor=vec4(mix(c,mix(mix(uSky,vec3(.80,.56,.52),uDusk),vec3(.15,.20,.35),uNight),smoothstep(uFar.x,uFar.y,d)*.85),1.);}` });
const col = new THREE.Color();
// "lit:" shines by itself; "pane:" is a window, lit from inside once it is dark. Both are told to the picture by a red that is too big.
export const rgb = (h) => { const m = /^(lit|pane):(.*)/.exec(h); if (m) { const c = rgb(m[2]); c[0] += m[1] === "lit" ? 2 : 4; return c; } col.setStyle(HUE[h] || h, THREE.LinearSRGBColorSpace); return [col.r, col.g, col.b]; };
// Turn any shape into loose facets, knocked about a little, in one colour or a mix.
export function facet(geo, hues, { jit = 0, seed = 1, p = [0, 0, 0], r = [0, 0, 0], s = 1, pick } = {}) {
  let g = geo.clone(); const R = rng(seed), P = g.attributes.position; if (jit) { const at = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => +v.toFixed(3) + 0).join() /* + 0: where a round shape closes, -0 and 0 are one place, or it tears open there */; if (!at.has(k)) at.set(k, [R.range(-jit, jit), R.range(-jit, jit), R.range(-jit, jit)]); const j = at.get(k); P.setXYZ(i, P.getX(i) + j[0], P.getY(i) + j[1], P.getZ(i) + j[2]); } }
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])))); if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k); g.computeVertexNormals();
  const n = g.attributes.position.count, h = new Float32Array(n * 3), L = [].concat(hues).map(rgb), N = g.attributes.normal, Q = g.attributes.position; for (let i = 0; i < n; i += 3) { const c = pick ? rgb(pick(N.getY(i), (Q.getY(i) + Q.getY(i + 1) + Q.getY(i + 2)) / 3)) : L[Math.floor(R() * L.length)]; for (let k = 0; k < 3; k++) h.set(c, (i + k) * 3); } g.setAttribute("hue", new THREE.BufferAttribute(h, 3)); return g;
}
export const join = (l) => mergeGeometries(l);
// Loose triangles collected one at a time.
export class Tris { constructor() { this.p = []; this.h = []; } tri(a, b, c, hue) { if (this.skin && (typeof hue === "string" || hue.tag)) hue = this.skin(hue, (a[0] + b[0] + c[0]) / 3, -(a[2] + b[2] + c[2]) / 3); this.p.push(...a, ...b, ...c); const q = Array.isArray(hue) ? hue : rgb(hue); this.h.push(...q, ...q, ...q); } quad(a, b, c, d, hue, hue2 = hue) { this.tri(a, b, c, hue); this.tri(a, c, d, hue2); } build() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("hue", new THREE.Float32BufferAttribute(this.h, 3)); g.computeVertexNormals(); return g; } }
