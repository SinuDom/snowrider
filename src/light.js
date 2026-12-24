// Time of day, and the one lighting model that everything in the game shares.
import * as THREE from "three";
import { MAXF, features } from "./ground.js";
import { lerp } from "./util.js";
const c = (h) => new THREE.Color(h);
// Evening, dusk, blue hour, night, deep night, first light. Then round again.
const KEYS = [
  { top: c("#35639f"), hor: c("#ffcf9a"), glow: c("#ff9d45"), key: c("#ffb06a"), power: 3.5, amb: c("#7ea6e6"), ap: 0.62, el: 0.21, star: 0, aur: 0, moon: 0, exp: 1.0 },
  { top: c("#2a3676"), hor: c("#f79a80"), glow: c("#ff5b2e"), key: c("#ff7d48"), power: 3.6, amb: c("#7a7fd0"), ap: 0.6, el: 0.13, star: 0.05, aur: 0, moon: 0, exp: 1.05 },
  { top: c("#122557"), hor: c("#6f8dc4"), glow: c("#c9788c"), key: c("#ff8f7a"), power: 0.0, amb: c("#5f86d6"), ap: 0.74, el: -0.05, star: 0.4, aur: 0, moon: 0.2, exp: 1.15 },
  { top: c("#050c20"), hor: c("#23426f"), glow: c("#5f86b8"), key: c("#a9c6ff"), power: 0.8, amb: c("#3a62b4"), ap: 0.4, el: -0.3, star: 1, aur: 0.55, moon: 1, exp: 1.0 },
  { top: c("#040a1a"), hor: c("#1d3f60"), glow: c("#5f86b8"), key: c("#a9c6ff"), power: 0.8, amb: c("#3569a8"), ap: 0.4, el: -0.3, star: 1, aur: 1, moon: 1, exp: 1.0 },
  { top: c("#1c3266"), hor: c("#b490b0"), glow: c("#ff9a86"), key: c("#ff9a80"), power: 0.0, amb: c("#7488cc"), ap: 0.7, el: -0.04, star: 0.3, aur: 0.1, moon: 0.2, exp: 1.15 },
  { top: c("#4577b4"), hor: c("#ffd3b0"), glow: c("#ffb070"), key: c("#ffc48e"), power: 3.4, amb: c("#8fb2ea"), ap: 0.85, el: 0.16, star: 0, aur: 0, moon: 0, exp: 1.0 },
];
const V = (v) => ({ value: v });
export const U = {
  uSun: V(new THREE.Vector3()), uKeyDir: V(new THREE.Vector3(0, 1, 0)), uKey: V(new THREE.Color()), uAmb: V(new THREE.Color()), uTop: V(new THREE.Color()), uHor: V(new THREE.Color()), uGlow: V(new THREE.Color()),
  uMoon: V(new THREE.Vector3(-0.4, 0.42, -0.8).normalize()), uStar: V(0), uAur: V(0), uMoonK: V(0), uTime: V(0), uLamp: V(new THREE.Vector3()), uLampCol: V(new THREE.Color()), uEye: V(new THREE.Vector3()), uFog: V(0.0046),
  uF: V(Array.from({ length: MAXF }, () => new THREE.Vector4())), uT: V(new Array(MAXF).fill(0)), uNoise: V(null), exposure: V(1),
};
U.uShiftDir = U.uKeyDir;
export function setTime(p) {
  const n = KEYS.length, i = Math.floor(p) % n, f = p - Math.floor(p), t = f * f * (3 - 2 * f), a = KEYS[i], b = KEYS[(i + 1) % n], g = (k) => lerp(a[k], b[k], t);
  U.uTop.value.copy(a.top).lerp(b.top, t); U.uHor.value.copy(a.hor).lerp(b.hor, t); U.uGlow.value.copy(a.glow).lerp(b.glow, t);
  const el = g("el"); U.uSun.value.set(Math.sin(0.4) * Math.cos(el), Math.sin(el), -Math.cos(0.4) * Math.cos(el));
  const moon = i === 2 ? true : i === 3 || i === 4; const d = moon ? U.uMoon.value : U.uSun.value;
  U.uKeyDir.value.copy(d); if (!moon) { U.uKeyDir.value.y = Math.max(0.12, d.y); U.uKeyDir.value.normalize(); }
  U.uKey.value.copy(a.power === 0 ? b.key : b.power === 0 ? a.key : a.key.clone().lerp(b.key, t)).multiplyScalar(g("power"));
  U.uAmb.value.copy(a.amb).lerp(b.amb, t).multiplyScalar(g("ap")); U.uStar.value = g("star"); U.uAur.value = g("aur"); U.uMoonK.value = g("moon"); U.exposure.value = g("exp");
  return { dark: U.uStar.value };
}
export function syncFeatures() { for (let i = 0; i < MAXF; i++) { const f = features[i]; U.uT.value[i] = f ? f.t : 0; if (f) U.uF.value[i].set(f.a, f.b, f.c || 0, f.d || 0); } }

// Tiling noise, baked once: slope x, slope y, height, and white noise for glitter.
export function bakeNoise() {
  const N = 512, h = new Float32Array(N * N), rnd = new Float32Array(65536).map(() => Math.random()), lat = (x, y, p, o) => rnd[(((y % p) + p) % p * 257 + ((x % p) + p) % p + o * 4099) & 65535];
  for (let o = 0, f = 4, a = 0.5; o < 7; o++, f *= 2, a *= 0.53) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = (x / N) * f, Y = (y / N) * f, i = X | 0, j = Y | 0, u = X - i, v = Y - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); h[y * N + x] += a * lerp(lerp(lat(i, j, f, o), lat(i + 1, j, f, o), p), lerp(lat(i, j + 1, f, o), lat(i + 1, j + 1, f, o), p), q); }
  const d = new Uint8Array(N * N * 4), m = N - 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (a, b) => h[((y + b) & m) * N + ((x + a) & m)], k = (y * N + x) * 4; d[k] = Math.max(0, Math.min(255, 128 + (g(1, 0) - g(-1, 0)) * 1500)); d[k + 1] = Math.max(0, Math.min(255, 128 + (g(0, 1) - g(0, -1)) * 1500)); d[k + 2] = Math.max(0, Math.min(255, h[y * N + x] * 235)); d[k + 3] = Math.random() * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; U.uNoise.value = t;
}

export const AIR = `
uniform vec3 uSun,uKeyDir,uKey,uAmb,uTop,uHor,uGlow,uMoon,uLamp,uLampCol,uEye;uniform float uTime,uFog,uMoonK;uniform sampler2D uNoise;
vec3 skyBase(vec3 d){
  float e=max(d.y,0.);vec3 c=mix(uHor,uTop,1.-exp(-e*4.6));
  float m=max(dot(d,uSun),0.);float low=exp(-e*5.);
  c+=uGlow*(pow(m,5.)*.42*low+pow(m,40.)*.7+pow(m,400.)*1.5)*smoothstep(-.22,.06,uSun.y);
  float n=max(dot(d,uMoon),0.);c+=vec3(.35,.5,.8)*(pow(n,14.)*.10+pow(n,160.)*.35)*uMoonK;
  return c;}
vec3 air(vec3 col,vec3 P){vec3 v=P-uEye;float d=length(v);vec3 r=v/d;
  float f=1.-exp(-pow(d*uFog,1.7));
  return mix(col,skyBase(normalize(vec3(r.x,max(r.y,.0)*.4+.015,r.z)))*.92,f);}
vec3 lampAt(vec3 P,vec3 N,float wrap){vec3 l=uLamp-P;float d2=dot(l,l);l*=inversesqrt(d2);return uLampCol*max((dot(N,l)+wrap)/(1.+wrap),0.)/(5.+d2*.05);}
`;
const LIT = `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`;
// A material with our own light and air, and the engine's shadows.
export function material({ vert = "", vertPos, vars = "", frag, uniforms = {}, shift = 0, ...opts }) {
  return new THREE.ShaderMaterial({
    lights: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...U, ...uniforms },
    vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vP,vN,vO;varying vec2 vUv;uniform vec3 uShiftDir;${vars}
${vert}
void main(){
  vUv=uv;vO=position;vec3 objectNormal=normal;vec3 transformed=position;
  #ifdef USE_INSTANCING
  mat4 mm=modelMatrix*instanceMatrix;
  #else
  mat4 mm=modelMatrix;
  #endif
  vec4 worldPosition=mm*vec4(transformed,1.);vec3 wN=normalize(mat3(mm)*objectNormal);
  ${vertPos || ""}
  vP=worldPosition.xyz;vN=wN;
  vec3 transformedNormal=normalize((viewMatrix*vec4(wN,0.)).xyz);
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  worldPosition.xyz+=uShiftDir*float(${shift.toFixed(3)});
  #include <shadowmap_vertex>
}`,
    fragmentShader: `${LIT}${AIR}
varying vec3 vP,vN,vO;varying vec2 vUv;${vars}
vec3 bump(vec3 N,float h,float k){vec3 a=dFdx(vP),b=dFdy(vP);float x=dFdx(h),y=dFdy(h);vec3 r=cross(b,N),t=cross(N,a);float D=dot(a,r);return normalize(abs(D)*N-k*sign(D)*(x*r+y*t));}
vec3 glow(vec3 alb,vec3 N,float sh,float wrap){float d=(dot(N,uKeyDir)+wrap)/(1.+wrap);vec3 a=uAmb*mix(.42,1.,N.y*.5+.5)+uHor*.10*(1.-abs(N.y));return alb*(uKey*max(d,0.)*sh+a+lampAt(vP,N,wrap));}
${frag}`, ...opts });
}
