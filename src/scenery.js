// Trees, rocks, logs, cabins, lantern posts. Smooth shapes with real surface detail.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { material } from "./light.js";
import { rng, lerp } from "./util.js";
const PI = Math.PI;

/* ---------- a fir branch, painted needle by needle, with snow lying on it ---------- */
function branchTexture() {
  const W = 512, R = rng(11), mk = () => { const c = document.createElement("canvas"); c.width = c.height = W; return c.getContext("2d", { willReadFrequently: true }); }, g = mk();
  const twigs = [], X = (x) => W / 2 + x * W, Y = (y) => W - 6 - y * (W - 16);
  for (let i = 0; i < 15; i++) { const t = 0.05 + (i / 15) * 0.9; for (const k of [-1, 1]) { const L = 0.47 * Math.pow(1 - t, 0.62) * Math.min(1, 0.55 + t * 3) * R.range(0.82, 1.08), a = R.range(0.72, 0.95) - t * 0.2; twigs.push({ t: t + R.range(-0.015, 0.015), k, L, a }); } }
  twigs.push({ t: 0.0, k: 0, L: 0.97, a: 0 });
  const pt = (w, q) => (w.k ? [w.k * Math.sin(w.a) * w.L * q, w.t + Math.cos(w.a) * w.L * q * 0.86 - q * q * 0.03] : [Math.sin(q * 5) * 0.004, q * w.L]);
  const needles = (n, len, lo, hi) => { for (const w of twigs) { const c = Math.ceil(n * w.L); for (let i = 0; i < c; i++) { const q = i / c, [x, y] = pt(w, q), [x2, y2] = pt(w, Math.min(1, q + 0.02)), dir = Math.atan2(y2 - y, x2 - x) + (R.chance(0.5) ? 1 : -1) * R.range(0.35, 1.05), l = len * R.range(0.6, 1.1) * (1 - q * 0.35); g.strokeStyle = `hsl(${R.range(135, 172)} ${R.range(18, 38)}% ${R.range(lo, hi)}%)`; g.lineWidth = R.range(1.3, 2.4); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + Math.cos(dir) * l), Y(y + Math.sin(dir) * l)); g.stroke(); } } };
  g.lineCap = "round"; g.strokeStyle = "#2b1e17";
  for (const w of twigs) { g.lineWidth = w.k ? 3 : 7; g.beginPath(); for (let q = 0; q <= 1; q += 0.1) { const [x, y] = pt(w, q); q ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.stroke(); }
  needles(560, 0.05, 5, 13); needles(420, 0.045, 10, 22);
  const snow = (dx, dy, k, col, p) => { const Q = rng(5); g.fillStyle = col; for (const w of twigs) for (let q = 0.04; q < 0.97; q += 0.021) { const keep = Math.sin(q * 23 + w.t * 40 + w.k) * 0.5 + Q() * 0.9; const r = Q.range(0.55, 1) * (1 - q * 0.6) * k * (w.k ? 1 : 1.25), jx = Q.range(-0.007, 0.007), jy = Q.range(-0.007, 0.007); if (keep < p) continue; const [x, y] = pt(w, q); g.beginPath(); g.ellipse(X(x + jx) + dx, Y(y + jy) + dy, r * 1.15, r, Q() * 3, 0, 7); g.fill(); } };
  snow(1.5, 3, 12.5, "rgba(120,146,184,.95)", 0.18); snow(0, 0, 11.4, "rgba(206,221,240,1)", 0.18); snow(-1, -2, 7.6, "rgba(247,250,255,1)", 0.3);
  needles(60, 0.05, 12, 26);
  const d = g.getImageData(0, 0, W, W), a = new Uint8Array(d.data.buffer.slice(0)); for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 12) { a[i] = 58; a[i + 1] = 76; a[i + 2] = 78; }
  const t = new THREE.DataTexture(a, W, W); t.flipY = true; for (let y = 0; y < W / 2; y++) { const p = y * W * 4, q = (W - 1 - y) * W * 4, tmp = a.slice(p, p + W * 4); a.copyWithin(p, q, q + W * 4); a.set(tmp, q); } t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// uv.x beyond 1 marks bark, so one draw covers a whole tree.
function fir(H, W, skirt, seed, tiers, far) {
  if (far) tiers = Math.round(tiers * 0.6);
  const R = rng(seed), P = [], N = [], T = [], I = [];
  const rows = far ? 2 : 9, sides = far ? 4 : 9; for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) { const y = lerp(-1.2, H * 0.93, i / rows), a = (j / sides) * PI * 2, r = lerp(0.34, 0.03, i / rows) * (H / 11) * (y < 0.4 ? 1.25 : 1); P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a), 0, Math.sin(a)); T.push(2 + (j / sides) * 0.99, y / H); if (i < rows && j < sides) { const k = i * (sides + 1) + j; I.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2); } }
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), y = lerp(skirt, H * 0.95, Math.pow(f, 0.9)), len = W * Math.pow(1 - f, 0.8) + 0.42, n = Math.round(far ? lerp(6, 4, f) : lerp(9, 5, f)), off = R() * 6;
    for (let b = 0; b < n; b++) {
      const a = off + (b / n) * PI * 2 + R.range(-0.22, 0.22), L = len * R.range(0.8, 1.12), wd = L * R.range(0.76, 0.95) * (far ? 1.3 : 1) + 0.24, c = Math.cos(a), s = Math.sin(a), up = lerp(-0.3, 0.32, f) + R.range(-0.08, 0.08), roll = R.range(-0.22, 0.22), base = P.length / 3, seg = far ? 1 : 3, y0 = y + R.range(-0.18, 0.18);
      for (let i = 0; i <= seg; i++) { const q = i / seg, out = q * L * 0.93, dy = up * out - 0.36 * q * q * L; for (const k of [-0.5, 0, 0.5]) { const x = k * wd, fold = -Math.abs(k) * wd * 0.42; P.push(c * out - s * x, y0 + dy + fold + x * roll, s * out + c * x); const nx = c * 0.75 - s * k * 0.9, nz = s * 0.75 + c * k * 0.9, m = Math.hypot(nx, 0.72, nz); N.push(nx / m, 0.72 / m, nz / m); T.push(k + 0.5, q); } }
      for (let i = 0; i < seg; i++) for (let k = 0; k < 2; k++) { const j = base + i * 3 + k; I.push(j, j + 1, j + 3, j + 1, j + 4, j + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}

/* ---------- everything solid shares one surface shader; `kind` picks the surface ---------- */
export const K = { wood: 0, snow: 1, window: 2, rock: 3, steel: 4, bark: 5, rope: 6, flame: 7, dark: 8, red: 9, end: 10 };
export function piece(geo, kind, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  let g = geo.clone(); const sc = Array.isArray(s) ? s : [s, s, s]; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...sc))); if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  const n = g.attributes.position.count; if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute("kind", new THREE.Float32BufferAttribute(new Float32Array(n).fill(kind), 1)); return g;
}
export const join = (l) => mergeGeometries(l);
export const solidMaterial = (extra = {}) => material({ vars: "varying float vK;", vert: "attribute float kind;", vertPos: "vK=kind;", ...extra, frag: `
  void main(){
    vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uEye-vP);float sh=getShadowMask();int k=int(vK+.5);
    vec4 a=texture2D(uNoise,vO.xz*.23+vO.y*.31),b=texture2D(uNoise,vO.xy*.9+vO.z*.7);vec3 alb=vec3(.3);float cap=0.,spec=0.;vec3 em=vec3(0.);
    if(k==0){float g=texture2D(uNoise,vec2(vUv.x*.9,vUv.y*.045)).z,h=texture2D(uNoise,vec2(vUv.x*3.1,vUv.y*.11)).z;alb=mix(vec3(.115,.07,.045),vec3(.31,.21,.135),smoothstep(.25,.75,g*.6+h*.4));N=bump(N,h*.004,.8);spec=.14;}
    else if(k==1){alb=vec3(.9,.925,.96);N=normalize(N+vec3(a.x-.5,0.,a.y-.5)*.5);}
    else if(k==2){vec2 w=abs(fract(vUv*vec2(2.,2.))-.5);float bar=step(.44,max(w.x,w.y));alb=vec3(.05);em=mix(vec3(3.4,1.55,.42)*(.75+.5*a.z),vec3(.03,.02,.015),bar);}
    else if(k==3){float h=a.z*.8+b.z*.5;alb=mix(vec3(.085,.09,.11),vec3(.25,.24,.25),h)*mix(.7,1.15,b.z);N=normalize(N+vec3(a.x-.5,b.y-.5,a.y-.5)*1.3+vec3(b.x-.5,0.,b.y-.5)*.6);cap=smoothstep(.45,.72,normalize(vN).y+(a.z-.5)*.7);}
    else if(k==4){alb=vec3(.16,.17,.19);spec=1.1;}
    else if(k==5){float h=texture2D(uNoise,vec2(vUv.x*1.4,vUv.y*.3)).z;alb=mix(vec3(.045,.032,.027),vec3(.20,.145,.11),smoothstep(.3,.7,h));N=bump(N,h*.03,.9);cap=smoothstep(.42,.66,normalize(vN).y+(a.z-.5)*.5);}
    else if(k==6){alb=vec3(.42,.33,.21)*(.6+.5*step(.5,fract(vUv.x*3.+vUv.y*40.)));}
    else if(k==7){em=vec3(9.,4.1,1.1);}
    else if(k==8){alb=vec3(.035,.035,.04);spec=.4;}
    else if(k==9){alb=vec3(.42,.035,.03);spec=.5;}
    else {float r=length(vUv-.5)*2.;alb=mix(vec3(.46,.32,.19),vec3(.27,.17,.09),step(.5,fract(r*7.+a.z)));}
    if(cap>0.)alb=mix(alb,vec3(.9,.925,.96),cap),N=normalize(mix(N,normalize(vN),cap));
    vec3 c=glow(alb,N,sh,.05)+em;vec3 R=reflect(-V,N);float fr=.05+.95*pow(1.-max(dot(N,V),0.),5.);
    if(spec>0.){c+=spec*(skyBase(normalize(vec3(R.x,abs(R.y)+.02,R.z)))*fr*.7+uKey*pow(max(dot(R,uKeyDir),0.),60.)*sh*.5);vec3 l=normalize(uLamp-vP);c+=uLampCol*spec*pow(max(dot(R,l),0.),40.)*.35/(5.+dot(uLamp-vP,uLamp-vP)*.05);}
    c+=uKey*alb*pow(1.-max(dot(N,V),0.),3.)*pow(max(dot(-V,uKeyDir),0.),2.)*sh*.4;
    gl_FragColor=vec4(air(c,vP),1.);
  }` });

function rock(r, seed) { const g = new THREE.SphereGeometry(r, 40, 26), a = g.attributes.position, v = new THREE.Vector3(), R = rng(seed), cut = Array.from({ length: 11 }, () => [new THREE.Vector3(R() - 0.5, R() * 0.8 - 0.25, R() - 0.5).normalize(), R.range(0.62, 0.92)]); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).divideScalar(r); for (const [n, d] of cut) { const q = v.dot(n) - d; if (q > 0) v.addScaledVector(n, -q * 0.86); } v.multiplyScalar(r); v.y = v.y * 0.85 + r * 0.22; a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return join([piece(g, K.rock)]); }
function log(L, r) { const g = new THREE.CylinderGeometry(r, r * 1.08, L, 22, 14, true), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = Math.atan2(a.getZ(i), a.getX(i)), m = 1 + 0.05 * Math.sin(t * 5 + y) + 0.05 * Math.sin(y * 1.7); a.setX(i, a.getX(i) * m); a.setZ(i, a.getZ(i) * m); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * L * 0.6); const q = { p: [0, r * 0.72, 0], r: [0, 0, PI / 2] };
  return join([piece(g, K.bark, q), ...[-1, 1].map((k) => piece(new THREE.CircleGeometry(r * 1.05, 24), K.end, { p: [k * L / 2, r * 0.72, 0], r: [0, k * PI / 2, 0] })), ...[[-0.31, 0.5], [0.22, -0.4], [0.36, 0.2]].map(([x, z]) => piece(new THREE.CylinderGeometry(0.03, 0.075, 0.6, 8), K.bark, { p: [x * L, r * 1.55, z * r], r: [z, 0, x] }))]); }
const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, v = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 1, 2].filter((k) => k !== L); uv.setXY(i, v[o[0]] + v[o[1]], v[L] * 1.0 + n.getX(i)); } return g; };
function cabin() {
  const w = 5.4, d = 7, h = 2.7, l = []; for (let i = 0; i < 10; i++) { const y = 0.05 + i * 0.29; for (const k of [-1, 1]) { const a = new THREE.CylinderGeometry(0.17, 0.17, d + 0.5, 12), b = new THREE.CylinderGeometry(0.17, 0.17, w + 0.5, 12); for (const g of [a, b]) { const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) + i * 0.7, uv.getY(q) * 6); } l.push(piece(a, K.wood, { p: [k * w / 2, y, 0], r: [PI / 2, 0, 0] }), piece(b, K.wood, { p: [0, y + 0.12, k * d / 2], r: [0, 0, PI / 2] })); } }
  const rise = 2.1, half = w / 2 + 0.75, L = Math.hypot(half, rise), an = Math.atan2(rise, half); const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
  for (const k of [-1, 1]) { l.push(piece(new THREE.ShapeGeometry(tri), K.wood, { p: [0, h + 0.1, k * d / 2], r: [0, k > 0 ? 0 : PI, 0] }), piece(box(L, 0.12, d + 1.3), K.dark, { p: [k * half / 2, h + rise / 2, 0], r: [0, 0, -k * an] }));
    const s = new THREE.CapsuleGeometry(0.3, L * 0.86, 8, 20); l.push(piece(s, K.snow, { p: [k * half / 2, h + rise / 2 + 0.2, 0], r: [0, 0, PI / 2 - k * an], s: [0.85, 1, 12.6] })); l.push(piece(new THREE.PlaneGeometry(1.1, 1), K.window, { p: [-1.3 * k, 1.5, k * (d / 2 + 0.2)], r: [0, k > 0 ? 0 : PI, 0] }), piece(new THREE.PlaneGeometry(1.1, 1), K.window, { p: [k * (w / 2 + 0.2), 1.5, 1.3], r: [0, k * PI / 2, 0] }), piece(new THREE.PlaneGeometry(1.1, 1), K.window, { p: [k * (w / 2 + 0.2), 1.5, -1.5], r: [0, k * PI / 2, 0] })); }
  l.push(piece(box(0.7, 2.2, 0.7), K.rock, { p: [1.3, h + 1.9, -1.4] }), piece(new THREE.SphereGeometry(0.5, 16, 10), K.snow, { p: [1.3, h + 3.02, -1.4], s: [1, 0.35, 1] }), piece(box(1, 1.95, 0.1), K.dark, { p: [0.9, 0.95, d / 2 + 0.18] })); return join(l);
}
const post = () => join([piece(new THREE.CylinderGeometry(0.06, 0.08, 2.9, 10), K.bark, { p: [0, 1.1, 0] }), piece(box(0.75, 0.07, 0.07), K.wood, { p: [0.28, 2.45, 0] }), piece(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 10), K.flame, { p: [0.55, 2.1, 0] }), piece(new THREE.ConeGeometry(0.19, 0.16, 12), K.dark, { p: [0.55, 2.31, 0] }), piece(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), K.dark, { p: [0.55, 1.96, 0] }), piece(new THREE.SphereGeometry(0.16, 12, 8), K.snow, { p: [0.55, 2.4, 0], s: [1.2, 0.5, 1.2] }), piece(new THREE.SphereGeometry(0.13, 12, 8), K.snow, { p: [0, 2.56, 0], s: [1, 0.7, 1] })]);
function fence() { const l = []; for (const x of [-1.5, 0, 1.5]) l.push(piece(box(0.13, 1.25, 0.13), K.bark, { p: [x, 0.4, 0], r: [0, 0, x * 0.03] }), piece(new THREE.SphereGeometry(0.12, 10, 8), K.snow, { p: [x, 1.05, 0], s: [1, 0.6, 1] })); for (const y of [0.42, 0.82]) l.push(piece(box(3.4, 0.11, 0.06), K.wood, { p: [0, y, 0.09], r: [0, 0, 0.02] }), piece(new THREE.CapsuleGeometry(0.045, 3.2, 4, 10), K.snow, { p: [0, y + 0.07, 0.09], r: [0, 0, PI / 2 + 0.02] })); return join(l); }

/* ---------- instanced pools with fixed room, so nothing is allocated mid-run ---------- */
export class Scenery {
  constructor(scene) {
    this.scene = scene; const tex = branchTexture(), m = { value: tex }, solid = solidMaterial();
    const leaf = material({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: m }, vertPos: "float sw=max(position.y-1.,0.);worldPosition.x+=sin(uTimeV*1.3+worldPosition.z*.3)*.0035*sw;", vert: "uniform float uTimeV;", frag: `uniform sampler2D map;
      void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);float sh=getShadowMask();vec3 alb;float A=1.;float tr=0.;
        if(vUv.x>1.5){float h=texture2D(uNoise,vec2(vUv.x*1.4,vUv.y*2.2)).z;alb=mix(vec3(.04,.03,.026),vec3(.19,.14,.11),smoothstep(.3,.7,h));N=bump(N,h*.03,.9);float w=smoothstep(.35,.75,dot(N,normalize(vec3(.7,.1,.6)))+(h-.5));alb=mix(alb,vec3(.85,.89,.95),w*.55);}
        else{vec4 t=texture2D(map,vUv);A=clamp((t.a-.36)/max(fwidth(t.a),.0001)+.5,0.,1.);if(A<.02)discard;alb=t.rgb;float white=smoothstep(.25,.7,min(alb.r,alb.b));
          if(!gl_FrontFacing){alb=mix(alb,vec3(.018,.028,.026),.86);N=normalize(N*vec3(1.,-.4,1.));}
          alb*=mix(.38,1.,smoothstep(.0,.55,vUv.y));tr=(1.-white*.5);}
        vec3 c=glow(alb,N,sh,.3);float back=pow(max(dot(-V,uKeyDir),0.),6.);c+=uKey*(alb*.8+.012)*back*tr*sh*.55;
        gl_FragColor=vec4(air(c,vP),A);}` });
    leaf.map = tex; leaf.uniforms.uTimeV = { value: 0 }; this.leaf = leaf;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4, side: THREE.DoubleSide });
    depth.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "if(vMapUv.x<1.5)diffuseColor*=texture2D(map,vMapUv);"); };
    const make = (geo, mat, n, dep, cast = true) => { const o = new THREE.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = true; if (dep) o.customDepthMaterial = dep; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) o.setMatrixAt(i, z); scene.add(o); return { mesh: o, free: Array.from({ length: n }, (_, i) => n - 1 - i), used: [] }; };
    // Firs come in two levels of detail; which one a tree uses is sorted out every few metres.
    const tree = (n, ...a) => { const near = make(fir(...a), leaf, n, depth), far = make(fir(...a, true), leaf, n, null, false); return { ...near, far: far.mesh, all: new Float32Array(n * 16), tree: true }; };
    this.pools = {
      firA: tree(230, 13, 3.1, 1.6, 3, 21), firB: tree(230, 9.5, 2.5, 1.4, 8, 17), firC: tree(230, 16.5, 3.4, 2.3, 21, 24), young: tree(110, 3.4, 1.3, 0.3, 5, 10),
      rockA: make(rock(1, 4), solid, 60), rockB: make(rock(1.7, 9), solid, 40), log: make(log(6.4, 0.42), solid, 24), cabin: make(cabin(), solid, 10), post: make(post(), solid, 40), fence: make(fence(), solid, 40),
    };
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.m = new THREE.Matrix4(); this.sc = new THREE.Vector3(); this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  add(kind, pos, ry, scale, s, rx = 0, rz = 0) { const p = this.pools[kind]; if (!p.free.length) return null; const i = p.free.pop(), it = { kind, i, s, x: pos.x, y: pos.y, z: pos.z }; this.m.compose(pos, this.q.setFromEuler(this.e.set(rx, ry, rz)), this.sc.setScalar(scale)); if (p.tree) { this.m.toArray(p.all, i * 16); this.stale = true; } else { p.mesh.setMatrixAt(i, this.m); p.mesh.instanceMatrix.needsUpdate = true; } p.used.push(it); return it; }
  sort(s) { if (!this.stale && Math.abs(s - this.at) < 5) return; this.stale = false; this.at = s; for (const p of Object.values(this.pools)) if (p.tree) { let n = 0, f = 0; const A = p.mesh.instanceMatrix.array, B = p.far.instanceMatrix.array; for (const it of p.used) { const k = it.i * 16, near = it.s < s + 58; for (let j = 0, o = (near ? n++ : f++) * 16, T = near ? A : B; j < 16; j++) T[o + j] = p.all[k + j]; } p.mesh.count = n; p.far.count = f; p.mesh.instanceMatrix.needsUpdate = p.far.instanceMatrix.needsUpdate = true; } }
  sweep(s) { for (const p of Object.values(this.pools)) { let hit = false; for (let j = p.used.length - 1; j >= 0; j--) if (p.used[j].s < s) { if (!p.tree) p.mesh.setMatrixAt(p.used[j].i, this.zero); p.free.push(p.used[j].i); p.used[j] = p.used[p.used.length - 1]; p.used.pop(); hit = true; } if (hit) { if (p.tree) this.stale = true; else p.mesh.instanceMatrix.needsUpdate = true; } } }
  clear() { this.sweep(1e12); }
}
