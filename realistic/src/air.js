// The sky as light scattered in air: blue overhead, gold and red when the sun is low. Worked out once for the picture (on the graphics chip, into a small map of the whole sky) and once for the light that falls on things (here).
import * as THREE from "three";
import { uni } from "./paint.js";
const RE = 6360e3, RT = 6420e3, BR = [5.8e-6, 13.5e-6, 33.1e-6], BM = 3.4e-6, HR = 8000, HM = 1300, OZ = [0.65e-6, 1.88e-6, 0.085e-6], G = 0.78, UP = RE + 900;
const hit = (h, mu, R) => { const b = h * mu, d = b * b - h * h + R * R; return d < 0 ? -1 : -b + Math.sqrt(d); };
const depthOf = (r, m, o) => [0, 1, 2].map((i) => Math.exp(-(BR[i] * r + BM * 1.1 * m + OZ[i] * o)));
function through(h, mu, n = 8) { const L = hit(h, mu, RT); let r = 0, m = 0, o = 0; for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) ** 2 * L, w = ((2 * (i + 0.5)) / n / n) * L, a = Math.sqrt(h * h + t * t + 2 * h * t * mu) - RE; r += Math.exp(-a / HR) * w; m += Math.exp(-a / HM) * w; o += Math.max(0, 1 - Math.abs(a - 25e3) / 15e3) * w; } return [r, m, o]; }
// What is left of sunlight when it arrives from this height in the sky.
export function sunlight(e) { const h = UP, mu = Math.sin(e), low = Math.max(mu, -0.02), k = Math.min(1, Math.max(0, (mu + 0.035) / 0.05)); return depthOf(...through(h, low)).map((v) => v * k); }
// How bright the sky is in direction d (y up) with the sun at u.
export function radiance(d, u, n = 14) {
  const mu = d[0] * u[0] + d[1] * u[1] + d[2] * u[2], pr = 0.0597 * (1 + mu * mu), pm = (0.1194 * (1 - G * G) * (1 + mu * mu)) / ((2 + G * G) * (1 + G * G - 2 * G * mu) ** 1.5), dy = Math.max(d[1], 0.004), L = hit(UP, dy, RT), out = [0, 0, 0]; let r = 0, m = 0, o = 0;
  for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) ** 2 * L, w = ((2 * (i + 0.5)) / n / n) * L, h = Math.sqrt(UP * UP + t * t + 2 * UP * t * dy), a = h - RE, er = Math.exp(-a / HR) * w, em = Math.exp(-a / HM) * w; r += er; m += em; o += Math.max(0, 1 - Math.abs(a - 25e3) / 15e3) * w; const c = (UP * u[1] + t * mu) / h, dark = Math.sqrt(Math.max(0, 1 - (RE / h) ** 2)), see = Math.min(1, Math.max(0, (c + dark) / 0.06 + 0.5)), q = see > 0 ? through(h, c, 5) : [0, 0, 0], T = depthOf(r + q[0], m + q[1], o + q[2]), S = depthOf(r, m, o); for (let k = 0; k < 3; k++) out[k] += T[k] * see * (BR[k] * er * pr + BM * em * pm) + S[k] * (BR[k] * er + BM * em) * 0.021 * Math.min(1, Math.max(0, c * 3 + 0.35)); }
  return [out[0] * 1.05, out[1] * 0.95, out[2] * 1.07];
}
const GL = `const float RE=6360e3,RT=6420e3,UP=6360900.;const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6),OZ=vec3(.65e-6,1.88e-6,.085e-6);
  float hit(float h,float mu){float b=h*mu;return -b+sqrt(max(0.,b*b-h*h+RT*RT));}
  vec3 dens(float a){return vec3(exp(-a/8000.),exp(-a/1300.),max(0.,1.-abs(a-25e3)/15e3));}
  vec3 keep(vec3 q){return exp(-(BR*q.x+3.74e-6*q.y+OZ*q.z));}
  vec3 through(float h,float mu){float L=hit(h,mu);vec3 q=vec3(0.);for(int i=0;i<5;i++){float f=(float(i)+.5)/5.,t=f*f*L;q+=dens(sqrt(h*h+t*t+2.*h*t*mu)-RE)*(2.*f/5.*L);}return q;}
  vec3 air(vec3 d,vec3 u){float mu=dot(d,u),pr=.0597*(1.+mu*mu),pm=.1194*.3916*(1.+mu*mu)/(2.6084*pow(1.6084-1.56*mu,1.5)),dy=max(d.y,.004),L=hit(UP,dy);vec3 q=vec3(0.),o=q;
    for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,t=f*f*L,w=2.*f/14.*L,h=sqrt(UP*UP+t*t+2.*UP*t*dy);vec3 e=dens(h-RE)*w;q+=e;float c=(UP*u.y+t*mu)/h,k=sqrt(max(0.,1.-RE*RE/h/h)),see=clamp((c+k)/.06+.5,0.,1.);
      if(see>0.)o+=keep(q+through(h,c))*see*(BR*e.x*pr+3.4e-6*e.y*pm);o+=keep(q)*(BR*e.x+3.4e-6*e.y)*.021*clamp(c*3.+.35,0.,1.);}return o;}`;
export const SUN = 21, MOON = 0.5; // how strong
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), room = new THREE.Scene(); page.frustumCulled = false; room.add(page);
export const paper = (R, mat, to) => { page.material = mat; R.setRenderTarget(to); R.render(room, flat); };
const map = new THREE.WebGLRenderTarget(160, 96, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }), U = { uS: { value: new THREE.Vector3() }, uM: { value: new THREE.Vector3() }, uK: { value: new THREE.Vector2() } }; uni.uSky.value = map.texture;
const brush = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `varying vec2 q;uniform vec3 uS,uM;uniform vec2 uK;${GL}
  void main(){float a=(q.x-.5)*6.2831853,y=(q.y-.5)*2.;y=sign(y)*y*y;float c=sqrt(max(0.,1.-y*y));vec3 d=vec3(sin(a)*c,y,-cos(a)*c);vec3 o=air(d,uS)*uK.x;if(uK.y>0.)o+=air(d,uM)*uK.y*vec3(.62,.8,1.25)+uK.y*.0045*vec3(.45,.7,1.35);gl_FragColor=vec4(o*vec3(1.05,.95,1.07),1.);}` });
const mix = (a, b, k) => a.map((v, i) => v * k + b[i]);
let at = "";
// sun, moon: directions. k, m: how much of each there is.
export function heavens(R, sun, moon, k, m) {
  const key = [sun.x, sun.y, k, m].map((v) => v.toFixed(3)).join(); if (key === at) return; at = key; U.uS.value.copy(sun); U.uM.value.copy(moon); U.uK.value.set(k * SUN, m * MOON); const was = R.getRenderTarget(); paper(R, brush, map); R.setRenderTarget(was);
  const S = sun.toArray(), M = moon.toArray(), sky = (d) => { const l = Math.hypot(...d), e = d.map((v) => v / l); let o = radiance(e, S, 8).map((v) => v * k * SUN); if (m > 0) o = o.map((v, i) => v + radiance(e, M, 6)[i] * m * MOON * [0.62, 0.8, 1.25][i] + m * 0.0045 * [0.45, 0.7, 1.35][i]); return o; };
  let up = [0, 0, 0], side = [0, 0, 0]; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.3; up = mix(sky([Math.sin(a) * 0.8, 0.9, -Math.cos(a) * 0.8]), up, 0.11); side = mix(sky([Math.sin(a), 0.16, -Math.cos(a)]), side, 1 / 6); } up = mix(sky([0, 1, 0]), up, 0.34); up = mix(side, up.map((v) => v * 0.85), 0.15);
  const c = sunlight(Math.asin(sun.y)).map((v) => v * k * SUN * 0.2), l = [0.62, 0.8, 1.2].map((v) => v * m * MOON * 0.2), d = sun.y > -0.02 && k > 0.02 && c[0] > l[2]; uni.uSun.value.copy(d ? sun : moon); const dir = uni.uSun.value; const light = d ? c : l; uni.uSunC.value.set(...light);
  /* light that comes back up off all the snow */ const low = light.map((v, i) => (v * Math.max(0, dir.y) + up[i] * 2.4) * 0.27); const grey = (up[0] * 0.25 + up[1] * 0.6 + up[2] * 0.15), fill = up.map((v) => (v * 0.55 + grey * 0.45) * 2.3); uni.uUp.value.set(...fill); uni.uDown.value.set(...low.map((v, i) => v * 0.75 + (side[i] * 0.6 + grey * 0.4) * 0.5)); const g = sky([dir.x, 0.12, dir.z]); uni.uGlow.value.set(...g.map((v, i) => Math.min(1.2, Math.max(0, v - side[i]) * 0.35)));
}
