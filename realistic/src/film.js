// Taking the picture: the sun's shadows first, then the scene in full brightness, then what a camera and film make of it.
import * as THREE from "three";
import { uni } from "./paint.js";
import { paper } from "./air.js";
import { look, sunAt } from "./night.js";
const V = "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}", mat = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: V, fragmentShader, defines });
const sheet = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
export class Film {
  constructor(R, { soft = false } = {}) {
    this.R = R; this.soft = soft; this.level = soft ? 1 : 3; this.n = 0; R.autoClear = true; const N = soft ? 1024 : 2048;
    this.sun = [[13, N], [105, N]].map(([half, n], i) => { const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const t = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType }), cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 420); uni["uShade" + i].value = d; return { half, n, t, cam, m: uni["uSM" + i].value }; });
    this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.B = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); this.now = new THREE.Matrix4(); this.was = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.first = true;
    const T = () => ({ value: null }); this.down = mat({ t: T(), px: { value: new THREE.Vector2() }, cut: { value: 0 } }, "varying vec2 q;uniform sampler2D t;uniform vec2 px;uniform float cut;void main(){vec3 c=texture(t,q).rgb*4.;for(int i=0;i<4;i++){vec3 s=texture(t,q+(vec2(i&1,i>>1)*2.-1.)*px).rgb;c+=s;}c/=8.;if(cut>0.){float l=max(c.r,max(c.g,c.b));c=min(c,vec3(24.))*smoothstep(cut*.6,cut*1.8,l);}gl_FragColor=vec4(c,1.);}");
    this.rise = mat({ t: T(), b: T(), px: { value: new THREE.Vector2() }, k: { value: 0.8 } }, "varying vec2 q;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)*2.-1.;c+=texture(t,q+e*px).rgb*2.;c+=texture(t,q+vec2(e.x*(1.-float(i>>1)),e.y*float(i>>1))*px*2.).rgb;}gl_FragColor=vec4(c/12.*k+texture(b,q).rgb,1.);}");
    this.rays = mat({ t: T(), d: T(), at: { value: new THREE.Vector2() } }, "varying vec2 q;uniform sampler2D t,d;uniform vec2 at;float n(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){vec2 s=(at-q)/28.,p=q+s*n(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.;for(int i=0;i<26;i++){float far=step(.99999,texture(d,p).r);c+=min(texture(t,p).rgb,vec3(5.))*far*w;w*=.955;p+=s;}gl_FragColor=vec4(c/26.,1.);}");
    this.last = mat({ t: T(), d: T(), g: T(), r: T(), uBright: { value: 1 }, uRay: { value: 0 }, uBlur: { value: 0 }, uTime: { value: 0 }, uAgo: { value: new THREE.Matrix4() }, uNight: uni.uNight, uGrain: { value: 1 } }, `varying vec2 q;uniform sampler2D t,d,g,r;uniform float uBright,uRay,uBlur,uTime,uNight,uGrain;uniform mat4 uAgo;
      float n(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      /* bright things roll off softly, the way film takes them */
      vec3 tone(vec3 x){x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
      void main(){float z=texture(d,q).r;vec3 c=texture(t,q).rgb;
        if(uBlur>0.&&z<1.){vec4 p=uAgo*vec4(q*2.-1.,z*2.-1.,1.);vec2 s=(q-(p.xy/p.w*.5+.5))*uBlur;float l=length(s);s*=min(1.,.045/max(l,1e-5));float near=smoothstep(.9635,.985,z);s*=near;if(l*near>.0012){float o=n(gl_FragCoord.xy)-.5,w=1.;for(int i=0;i<7;i++){vec2 u=q+s*((float(i)+.5+o)/7.-.5);float k=step(.9635,texture(d,u).r);c+=texture(t,u).rgb*k;w+=k;}c/=w;}}
        c+=texture(g,q).rgb*.075;c+=texture(r,q).rgb*uRay;c*=uBright;vec2 e=q-.5;c*=1.-dot(e,e)*.62;
        c=tone(c*1.02);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*mix(vec3(.93,.98,1.09),vec3(1.045,1.0,.95),smoothstep(.12,.8,l)),.75);c=mix(vec3(l),c,1.09);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.20);
        c+=(h(gl_FragCoord.xy+fract(uTime)*431.)-.5)*.022*uGrain;gl_FragColor=vec4(c,1.);}`);
    this.dot = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.dot.needsUpdate = true; this.hide = []; this.size(4, 4);
  }
  size(w, h) { w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h)); if (this.w0 === w && this.h0 === h && this.lv === this.level) return; this.w0 = w; this.h0 = h; this.lv = this.level; for (const t of [this.main, ...(this.mips || []), ...(this.ups || []), this.beam]) t?.dispose(); const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.main = sheet(w, h, { depthBuffer: true, depthTexture: d, samples: this.level > 2 ? 4 : this.level > 1 ? 2 : 0 }); this.mips = []; this.ups = []; let a = w, b = h; for (let i = 0; i < (this.level > 1 ? 6 : 5); i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(sheet(a, b)); if (i) this.ups.push(sheet(this.mips[i - 1].width, this.mips[i - 1].height)); } this.beam = sheet(Math.max(2, w >> 2), Math.max(2, h >> 2)); this.first = true; }
  // The scene as the sun sees it: close by in detail, and everything as far as shadows matter.
  shade(scene, cam) {
    const R = this.R, D = uni.uSun.value, list = [], F = this.v.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize().clone(); this.n++;
    for (const [i, s] of this.sun.entries()) {
      if (i && this.n % (this.level > 1 ? 2 : 4) && !this.first) continue; const c = this.w.copy(cam.position).addScaledVector(F, s.half * (i ? 0.78 : 0.7)); c.y -= i ? 12 : 1; s.cam.up.set(0, 1, 0); s.cam.position.copy(D).multiplyScalar(i ? 230 : 120).add(c); s.cam.lookAt(c); s.cam.updateMatrixWorld();
      /* move in whole dots of the shadow map, or the edges crawl */ const px = (2 * s.half) / s.n; s.cam.matrixWorldInverse.copy(s.cam.matrixWorld).invert(); const o = new THREE.Vector3(0, 0, 0).applyMatrix4(s.cam.matrixWorldInverse), fx = o.x - Math.round(o.x / px) * px, fy = o.y - Math.round(o.y / px) * px; const e = s.cam.matrixWorld.elements; s.cam.position.x += e[0] * fx + e[4] * fy; s.cam.position.y += e[1] * fx + e[5] * fy; s.cam.position.z += e[2] * fx + e[6] * fy; s.cam.updateMatrixWorld(); s.cam.matrixWorldInverse.copy(s.cam.matrixWorld).invert();
      s.m.multiplyMatrices(this.B, s.cam.projectionMatrix).multiply(s.cam.matrixWorldInverse); if (!list.length) scene.traverseVisible((o) => { if (o.isMesh || o.isPoints) list.push([o, o.material]); });
      const full = []; for (const [o, m] of list) { const k = m.userData?.casts; if (k && !o.userData.pale && !(i === 0 && (o.userData.far || o.userData.close === 0))) { o.material = k; if (i === 0 && o.userData.close) { full.push([o, o.count]); o.count = Math.min(o.count, o.userData.close); } } else o.visible = false; }
      R.setRenderTarget(s.t); R.render(scene, s.cam); for (const [o, m] of list) { o.material = m; o.visible = true; } for (const [o, n] of full) o.count = n;
    }
    this.first = false; R.setRenderTarget(null);
  }
  // A quick picture for the mirror.
  glance(scene, cam, to) { const R = this.R, L = this.last.uniforms, w = to.width, h = to.height; if (!this.small) { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.small = sheet(w, h, { depthBuffer: true, depthTexture: d, samples: this.level > 1 ? 2 : 0 }); } R.setRenderTarget(this.small); R.render(scene, cam); L.uBlur.value = 0; L.t.value = this.small.texture; L.d.value = this.small.depthTexture; L.g.value = L.r.value = this.dot; L.uRay.value = 0; L.uBright.value = look.bright; paper(R, this.last, to); R.setRenderTarget(null); }
  // to: another sheet to draw on instead of the screen. blur: how much of the movement between two pictures shows.
  shoot(scene, cam, { to = null, blur = 0, time = 0 } = {}) {
    const R = this.R, fresh = this.first; this.shade(scene, cam); R.setRenderTarget(this.main); R.render(scene, cam); let from = this.main; this.down.uniforms.cut.value = 1.15 / look.bright;
    for (const m of this.mips) { this.down.uniforms.t.value = from.texture; this.down.uniforms.px.value.set(1 / from.width, 1 / from.height); paper(R, this.down, m); this.down.uniforms.cut.value = 0; from = m; } for (let i = this.ups.length - 1; i >= 0; i--) { this.rise.uniforms.t.value = from.texture; this.rise.uniforms.b.value = this.mips[i].texture; this.rise.uniforms.px.value.set(1 / from.width, 1 / from.height); paper(R, this.rise, this.ups[i]); from = this.ups[i]; }
    const L = this.last.uniforms, s = this.v.copy(sunAt).applyQuaternion(cam.quaternion.clone().invert()), n = uni.uNight.value; let ray = 0; if (this.level > 1 && s.z < -0.15 && sunAt.y > -0.03 && n < 0.9) { const x = s.x / -s.z / (Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), y = s.y / -s.z / Math.tan((cam.fov * Math.PI) / 360); ray = 0.34 * Math.max(0, 1 - Math.max(0, Math.hypot(x, y) - 0.7) / 1.1); if (ray > 0) { this.rays.uniforms.t.value = this.main.texture; this.rays.uniforms.d.value = this.main.depthTexture; this.rays.uniforms.at.value.set(x * 0.5 + 0.5, y * 0.5 + 0.5); paper(R, this.rays, this.beam); } }
    this.now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); if (fresh) this.was.copy(this.now); L.uAgo.value.copy(this.was).multiply(this.inv.copy(this.now).invert()); this.was.copy(this.now); L.uBlur.value = this.level > 1 ? blur : 0;
    L.t.value = this.main.texture; L.d.value = this.main.depthTexture; L.g.value = from.texture; L.r.value = ray ? this.beam.texture : this.dot; L.uRay.value = ray; L.uBright.value = look.bright; L.uTime.value = time; paper(R, this.last, to); R.setRenderTarget(null);
  }
}
