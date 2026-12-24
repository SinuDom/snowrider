// Powder, falling snow and embers.
import * as THREE from "three";
import { AIR, U } from "./light.js";
const N = 620;
export class Fx {
  constructor(scene) {
    const quad = new THREE.PlaneGeometry(1, 1), inst = (n, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("uv", quad.attributes.uv); g.instanceCount = n; for (const [k, a, s] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); return g; };
    this.p = new Float32Array(N * 4); this.q = new Float32Array(N * 4); this.v = new Float32Array(N * 3); this.t = new Float32Array(N); this.T = new Float32Array(N); this.dr = new Float32Array(N); this.k = 0; this.gr = new Float32Array(N); this.al = new Float32Array(N);
    this.g = inst(N, [["ip", this.p, 4], ["iq", this.q, 4]]);
    const powder = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: "attribute vec4 ip,iq;varying vec2 w;varying vec4 q;varying vec3 P;void main(){w=uv;q=iq;P=ip.xyz;vec4 m=viewMatrix*vec4(ip.xyz,1.);float c=cos(iq.y),s=sin(iq.y);m.xy+=mat2(c,s,-s,c)*position.xy*ip.w;gl_Position=iq.x<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;}",
      fragmentShader: `${AIR} varying vec2 w;varying vec4 q;varying vec3 P;void main(){vec2 c=w-.5;float r=length(c)*2.;float n=texture2D(uNoise,w*.23+q.zw).z*.65+texture2D(uNoise,w*.6+q.wz).z*.35;float a=smoothstep(1.,.1,r+(n-.5)*1.5)*q.x;if(a<.004)discard;vec3 V=normalize(P-uEye);
        vec3 col=vec3(.92,.94,.97)*(uAmb*.85+uKey*(.11+.34*pow(max(dot(V,uKeyDir),0.),3.))+lampAt(P,vec3(0.,1.,0.),1.)*.6);gl_FragColor=vec4(air(col,P),a*smoothstep(1.1,3.,length(P-uEye)));}` });
    const m = new THREE.Mesh(this.g, powder); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
    // Falling snow, stretched by how fast you go through it.
    const F = 1100, f = new Float32Array(F * 4); for (let i = 0; i < f.length; i++) f[i] = Math.random(); this.flow = { value: new THREE.Vector3() }; this.off = { value: new THREE.Vector3() };
    const flakes = new THREE.Mesh(inst(F, [["r", f, 4]]), new THREE.ShaderMaterial({ uniforms: { ...U, flow: this.flow, off: this.off }, transparent: true, depthWrite: false, vertexShader: "attribute vec4 r;uniform vec3 uEye,flow,off;varying vec2 w;varying float a;varying vec3 P;void main(){w=uv;vec3 b=vec3(30.,17.,42.);vec3 p=mod(r.xyz*b+off-uEye,b)-b*vec3(.5,.42,.93);P=uEye+p;vec4 A=viewMatrix*vec4(P,1.),B=viewMatrix*vec4(P+flow,1.);vec2 d=B.xy/max(.2,-B.z)-A.xy/max(.2,-A.z);float L=length(d);vec2 t=L>1e-5?d/L:vec2(0.,1.),n=vec2(-t.y,t.x);float z=.010+.016*r.w;vec4 M=mix(A,B,uv.y);M.xy+=n*position.x*z*2.+t*(uv.y-.5)*z*2.;a=smoothstep(.7,2.4,-A.z)*smoothstep(38.,20.,-A.z)*(z*2.)/(z*2.+length(B.xyz-A.xyz)*.35);gl_Position=projectionMatrix*M;}", fragmentShader: `${AIR} varying vec2 w;varying float a;varying vec3 P;void main(){float e=(1.-abs(w.x-.5)*2.)*smoothstep(0.,.3,w.y)*smoothstep(1.,.7,w.y);vec3 V=normalize(P-uEye);gl_FragColor=vec4(vec3(1.)*(uAmb*.9+uKey*(.12+.5*pow(max(dot(V,uKeyDir),0.),4.))+lampAt(P,vec3(0.,1.,0.),1.)),e*min(1.,a*1.6));}` })); flakes.frustumCulled = false; flakes.renderOrder = 5; scene.add(flakes);
    // Embers.
    this.E = 90; this.ep = new Float32Array(this.E * 4); this.eg = inst(this.E, [["ip", this.ep, 4]]); const em = new THREE.Mesh(this.eg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "attribute vec4 ip;varying vec2 w;varying float k;void main(){w=uv-.5;k=ip.w;vec4 m=viewMatrix*vec4(ip.xyz,1.);float d=-m.z;m.xy+=position.xy*(1.15+d*.012);gl_Position=k<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;}", fragmentShader: "varying vec2 w;varying float k;void main(){float r=length(w)*2.;float c=smoothstep(.17,.09,r);vec3 h=vec3(1.,.44,.10)*pow(max(0.,1.-r),3.)*1.7+vec3(7.,3.6,1.2)*c;gl_FragColor=vec4(h*k,1.);}" })); em.frustumCulled = false; em.renderOrder = 7; scene.add(em);
  }
  puff(x, y, z, vx, vy, vz, size, life, alpha, grow = 1.5, drop = 3) { const i = (this.k = (this.k + 1) % N); this.p.set([x, y, z, size], i * 4); this.q.set([alpha, Math.random() * 6, Math.random(), Math.random()], i * 4); this.v.set([vx, vy, vz], i * 3); this.t[i] = this.T[i] = life; this.gr[i] = grow; this.dr[i] = drop; this.al[i] = alpha; }
  clear() { this.t.fill(0); this.q.fill(0); }
  update(dt, embers, time, s, vel) {
    for (let i = 0; i < N; i++) if (this.t[i] > 0) { this.t[i] -= dt; const f = Math.exp(-2.2 * dt); this.v[i * 3] *= f; this.v[i * 3 + 1] = this.v[i * 3 + 1] * f - this.dr[i] * dt; this.v[i * 3 + 2] *= f; for (let k = 0; k < 3; k++) this.p[i * 4 + k] += this.v[i * 3 + k] * dt; this.p[i * 4 + 3] += this.gr[i] * dt; const l = Math.max(0, this.t[i] / this.T[i]); this.q[i * 4] = this.al[i] * l * Math.min(1, (1 - l) * 9); }
    this.g.attributes.ip.needsUpdate = this.g.attributes.iq.needsUpdate = true;
    let n = 0; for (const e of embers) { if (!e.on || e.s < s - 2 || n >= this.E) continue; this.ep.set([e.x + Math.sin(time * 1.7 + e.ph) * 0.06, e.y + Math.sin(time * 2.3 + e.ph * 1.3) * 0.08, e.z, 0.85 + 0.15 * Math.sin(time * 9 + e.ph * 5)], n++ * 4); } this.eg.instanceCount = n; this.eg.attributes.ip.needsUpdate = true;
    this.flow.value.copy(vel).multiplyScalar(-0.022); this.off.value.set(Math.sin(time * 0.4) * 2 + time * 0.7, -time * 1.5, time * 0.4);
  }
}
