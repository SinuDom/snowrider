// Snow spray, foam, steam, splashes and the falling snow.
import * as THREE from "three";
const MAX = 900;
export class Dust {
  constructor(scene) {
    this.p = new Float32Array(MAX * 3); this.c = new Float32Array(MAX * 4); this.z = new Float32Array(MAX); this.v = new Float32Array(MAX * 3); this.life = new Float32Array(MAX); this.full = new Float32Array(MAX); this.grow = new Float32Array(MAX); this.pull = new Float32Array(MAX); this.a = new Float32Array(MAX); this.i = 0;
    const g = (this.g = new THREE.BufferGeometry()); g.setAttribute("position", new THREE.BufferAttribute(this.p, 3)); g.setAttribute("tint", new THREE.BufferAttribute(this.c, 4)); g.setAttribute("size", new THREE.BufferAttribute(this.z, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } }, vertexShader: "attribute vec4 tint;attribute float size;varying vec4 t;uniform float h;void main(){t=tint;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;t.a*=smoothstep(1.2,3.,-m.z);gl_PointSize=min(size*h/max(.2,-m.z),h*.06+size*h*.05);}", fragmentShader: "varying vec4 t;void main(){vec2 q=abs(gl_PointCoord-.5);if(max(q.x*.87+q.y*.5,q.y)>.43)discard;gl_FragColor=vec4(t.rgb*(.86+.14*step(gl_PointCoord.y,gl_PointCoord.x*.6+.3)),t.a);\n#include <colorspace_fragment>\n}" });
    const m = new THREE.Points(g, this.mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    const N = 700, s = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) s[i] = Math.random();
    const f = new THREE.BufferGeometry(); f.setAttribute("position", new THREE.BufferAttribute(s, 3));
    this.snow = new THREE.Points(f, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: this.mat.uniforms.h, cam: { value: new THREE.Vector3() }, off: { value: new THREE.Vector3() }, tint: { value: new THREE.Color("#fffaf0") } },
      vertexShader: "uniform vec3 cam,off;uniform float h;varying float a;void main(){vec3 b=vec3(44.,26.,60.);vec3 p=mod(position*b+off-cam,b)-b*vec3(.5,.45,.92);vec4 m=viewMatrix*vec4(cam+p,1.);gl_Position=projectionMatrix*m;float d=-m.z;a=smoothstep(.8,4.,d)*smoothstep(56.,30.,d)*.85;gl_PointSize=(.035+.05*fract(position.x*37.))*h/max(.5,d);}",
      fragmentShader: "uniform vec3 tint;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,a*smoothstep(.5,.3,r));\n#include <colorspace_fragment>\n}" }));
    this.snow.frustumCulled = false; this.snow.renderOrder = 4; scene.add(this.snow);
  }
  add(x, y, z, vx, vy, vz, { size = 0.2, life = 0.7, color = [1, 0.97, 0.9], alpha = 0.9, grow = 0, pull = 12 } = {}) {
    const i = this.i = (this.i + 1) % MAX; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([...color, alpha], i * 4); this.z[i] = size * 0.62; this.life[i] = this.full[i] = life; this.grow[i] = grow; this.pull[i] = pull; this.a[i] = alpha;
  }
  burst(x, y, z, n, power, opt = {}, vz = 0) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, e = Math.random(), q = power * (0.4 + Math.random() * 0.6); this.add(x, y, z, Math.cos(a) * q * (1 - e * 0.5), e * q * 1.2, Math.sin(a) * q * (1 - e * 0.5) + vz, { ...opt, size: (opt.size || 0.25) * (0.5 + Math.random()) }); } }
  clear() { this.life.fill(0); this.c.fill(0); }
  update(dt, cam, time, h) {
    this.mat.uniforms.h.value = h;
    for (let i = 0; i < MAX; i++) if (this.life[i] > 0) {
      this.life[i] -= dt; const j = i * 3; this.v[j + 1] -= this.pull[i] * dt; for (let k = 0; k < 3; k++) this.p[j + k] += this.v[j + k] * dt;
      this.z[i] += this.grow[i] * dt; this.c[i * 4 + 3] = this.life[i] <= 0 ? 0 : this.a[i] * Math.min(1, (this.life[i] / this.full[i]) * 1.6);
    }
    for (const k of ["position", "tint", "size"]) this.g.attributes[k].needsUpdate = true;
    this.snow.material.uniforms.cam.value.copy(cam.position); this.snow.material.uniforms.off.value.set(time * 1.6 + Math.sin(time * 0.6), -time * 2.6, time * 0.8);
  }
}
