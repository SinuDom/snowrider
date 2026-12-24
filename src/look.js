// Colours, materials and the sky.
import * as THREE from "three";
import { lerp } from "./util.js";

export const C = {
  cream: "#f6e8c8", gold: "#ffb52e", orange: "#f4631e", red: "#d42f2a", dark: "#2a1210", brown: "#7a4526", wood: "#b9793f",
  teal: "#12a08f", deep: "#0c6b68", mint: "#a9e3cd", olive: "#7fa02c", snow: "#ffffff", stone: "#8a4a4c", stoneDark: "#5b2b3b",
  pink: "#ff8f9e", plum: "#6d3350", steel: "#c9c2b2", water: "#54b7ae", fur: "#d5e9dc", furDark: "#a8cdbf", skin: "#d98a5b",
};

// Time of day. The run starts at golden hour and drifts through these as zones go by.
export const SKIES = [
  { top: "#1f6fb0", mid: "#6db9d8", low: "#ffd9a8", mist: "#bfe0ee", sun: "#fffbe6", ring: ["#ffd76a", "#ff9d4d", "#ef6a45"], light: "#fff1d6", power: 3.0, fill: "#9cc4f7", under: "#9aaee0", fillPower: 1.5, stars: 0, ridge: "#6f8fc4" },
  { top: "#3a3f8f", mid: "#e0708a", low: "#ffb35c", mist: "#f3b3a8", sun: "#fff0bd", ring: ["#ffb84d", "#fb7340", "#d63f4a"], light: "#ffd2a0", power: 3.1, fill: "#a59aec", under: "#a878c0", fillPower: 1.3, stars: 0.1, ridge: "#8a5a9c" },
  { top: "#0a1238", mid: "#1e3f7f", low: "#4f86b8", mist: "#40679f", sun: "#fffbe8", ring: ["#9cc9e6", "#5f93cf", "#3a63ab"], light: "#cfe2ff", power: 2.3, fill: "#4a78d0", under: "#34489a", fillPower: 1.35, stars: 1, ridge: "#26427f" },
  { top: "#2f8fb8", mid: "#a8e0dc", low: "#ffc6b0", mist: "#d3ebea", sun: "#fffdf0", ring: ["#ffe08a", "#ffb47c", "#f98a7c"], light: "#fff3da", power: 3.0, fill: "#9cd0f0", under: "#b0b5e4", fillPower: 1.5, stars: 0, ridge: "#7fa8cf" },
];
const COLOURS = ["top", "mid", "low", "mist", "sun", "light", "fill", "under", "ridge"];
const PARSED = SKIES.map((s) => { const o = { ...s }; for (const k of COLOURS) o[k] = new THREE.Color(s[k]); o.ring = s.ring.map((c) => new THREE.Color(c)); return o; });

const GRAIN = `
float gh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

// Painted cardboard: vertex colours with a dry-brush grain that sticks to the object.
export function painted(opts = {}) {
  const { grain = 0.2, scale = 5, ...rest } = opts;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...rest });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vObj;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj=position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vObj;" + GRAIN)
      .replace("#include <color_fragment>", `#include <color_fragment>
      float g1=gn(vObj*vec3(${(scale * 2.2).toFixed(2)},${(scale * 0.55).toFixed(2)},${(scale * 2.2).toFixed(2)})), g2=gn(vObj*${(scale * 5).toFixed(2)});
      diffuseColor.rgb*=1.+${grain.toFixed(3)}*(g1*.65+g2*.35-.5);`);
  };
  m.customProgramCacheKey = () => `paint${grain}-${scale}`;
  return m;
}

// Snow: corduroy where the groomer has been, drifts where it has not, and a few glints.
export function snowMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 lane;varying vec3 vLane;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLane=lane;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLane;")
      .replace("#include <color_fragment>", `#include <color_fragment>
      if(vLane.y>.5){float b=mod(vLane.z*.62+sin(vLane.x*.7)*.12,5.);
        vec3 r=b<1.3?vec3(.30,.075,.10):b<2.1?vec3(.62,.15,.08):b<3.2?vec3(.22,.06,.13):b<3.7?vec3(.80,.36,.12):vec3(.40,.10,.10);
        diffuseColor.rgb*=r;}`);
  };
  return m;
}

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.uniforms = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, mist: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, r0: { value: new THREE.Color() }, r1: { value: new THREE.Color() }, r2: { value: new THREE.Color() }, ridge: { value: new THREE.Color() }, stars: { value: 0 }, time: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,mist,sun,r0,r1,r2,ridge;uniform float stars,time;${GRAIN}
      float ridgeline(float a,float k,float o){return gn(vec3(a*k+o,o,1.))*.62+gn(vec3(a*k*2.7+o,o,4.))*.26+gn(vec3(a*k*7.+o,2.,o))*.12;}
      void main(){vec3 n=normalize(d);float e=asin(n.y),a=atan(n.x,-n.z);
        vec3 c=mix(low,mid,smoothstep(-.06,.2,e));c=mix(c,top,smoothstep(.12,.75,e));
        vec2 q=vec2(a,e-.115);float r=length(q);
        float w=.004;
        c=mix(c,mix(c,r2,.55),1.-smoothstep(.40-w,.40+w,r));c=mix(c,mix(c,r1,.75),1.-smoothstep(.30-w,.30+w,r));
        c=mix(c,r0,(1.-smoothstep(.205-w,.205+w,r))*.95);c=mix(c,sun,1.-smoothstep(.115-w,.115+w,r));
        vec3 cell=floor(n*90.);float st=gh(cell);float tw=.6+.4*sin(time*2.+st*90.);
        c+=stars*step(.992,st)*tw*smoothstep(.16,.4,e)*smoothstep(.55,.1,length(fract(n*90.)-.5));
        float b=gn(vec3(a*3.+time*.004,e*26.,2.))*gn(vec3(a*7.,e*60.,5.));c=mix(c,mix(sun,mid,.4),smoothstep(.36,.5,b)*.35*smoothstep(.05,.2,e)*smoothstep(.62,.35,e));
        float h1=-.03+.17*ridgeline(a,4.2,3.)*smoothstep(.0,.55,abs(a)+.12), h2=-.075+.13*ridgeline(a,6.,11.), h3=-.13+.10*ridgeline(a,9.,23.);
        vec3 k1=mix(ridge,mid,.5),k2=mix(ridge,mist,.18),k3=mix(ridge,mist,.5);
        if(e<h1)c=mix(k1,mist,smoothstep(h1,h1-.13,e)*.8);
        if(e<h1&&e>h1-.02-.02*gn(vec3(a*60.,1.,1.))&&h1>.03)c=mix(c,sun,.4);
        if(e<h2)c=mix(k2,mist,smoothstep(h2,h2-.12,e)*.85);
        if(e<h3)c=mix(k3,mist,smoothstep(h3,h3-.1,e));
        c=mix(c,mist,smoothstep(-.12,-.24,e));
        c*=1.+.035*(gn(n*140.)-.5);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat);
    this.mesh.renderOrder = -10; this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    scene.fog = new THREE.Fog("#fff", 110, 345);
    this.hemi = new THREE.HemisphereLight("#fff", "#fff", 1);
    this.lamp = new THREE.DirectionalLight("#fff", 1);
    this.lamp.castShadow = true;
    const cam = this.lamp.shadow.camera; cam.left = -34; cam.right = 34; cam.top = 46; cam.bottom = -34; cam.near = 1; cam.far = 170;
    this.lamp.shadow.mapSize.set(2048, 2048); this.lamp.shadow.bias = -0.0006; this.lamp.shadow.normalBias = 0.05;
    scene.add(this.hemi, this.lamp, this.lamp.target);
    this.phase = 0; this.set(0);
  }
  set(phase) {
    this.phase = phase;
    const n = PARSED.length, i = Math.floor(phase) % n, f = phase - Math.floor(phase), t = f * f * (3 - 2 * f), a = PARSED[i], b = PARSED[(i + 1) % n], u = this.uniforms;
    for (const k of ["top", "mid", "low", "mist", "sun", "ridge"]) u[k].value.copy(a[k]).lerp(b[k], t);
    ["r0", "r1", "r2"].forEach((k, j) => u[k].value.copy(a.ring[j]).lerp(b.ring[j], t));
    u.stars.value = lerp(a.stars, b.stars, t);
    this.lamp.color.copy(a.light).lerp(b.light, t); this.lamp.intensity = lerp(a.power, b.power, t);
    this.hemi.color.copy(a.fill).lerp(b.fill, t); this.hemi.groundColor.copy(a.under).lerp(b.under, t); this.hemi.intensity = lerp(a.fillPower, b.fillPower, t);
    this.scene.fog.color.copy(u.mist.value);
    this.night = u.stars.value;
  }
  follow(cam, focus, time) {
    this.mesh.position.copy(cam.position); this.uniforms.time.value = time;
    // Snap to whole texels so shadows do not shimmer as the tub moves.
    const q = 0.5, x = Math.round(focus.x / q) * q, y = Math.round(focus.y / q) * q, z = Math.round((focus.z - 16) / q) * q;
    this.lamp.target.position.set(x, y, z); this.lamp.position.set(x - 58, y + 58, z - 22);
  }
}
