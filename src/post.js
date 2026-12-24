// The picture after the scene: light shafts, bloom, speed blur, film curve.
import * as THREE from "three";
import { U } from "./light.js";
const VS = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const H = { type: THREE.HalfFloatType, depthBuffer: false }, M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: "varying vec2 v;" + f, depthTest: false, depthWrite: false });
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4);
    this.b = [0, 1, 2, 3].map(() => [new THREE.WebGLRenderTarget(4, 4, H), new THREE.WebGLRenderTarget(4, 4, H)]); this.ray = new THREE.WebGLRenderTarget(4, 4, H); this.ray2 = new THREE.WebGLRenderTarget(4, 4, H);
    this.bright = M({ t: { value: null } }, "uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.4,l),1.);}");
    this.blur = M({ t: { value: null }, d: { value: new THREE.Vector2() } }, "uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}");
    this.mask = M({ t: { value: null }, z: { value: null }, sun: { value: new THREE.Vector2() }, asp: { value: 1 } }, "uniform sampler2D t,z;uniform vec2 sun;uniform float asp;void main(){float sky=step(.99999,texture2D(z,v).r);vec2 q=(v-sun)*vec2(asp,1.);gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(4.))*sky*exp(-dot(q,q)*7.),1.);}");
    this.shaft = M({ t: { value: null }, sun: { value: new THREE.Vector2() } }, "uniform sampler2D t;uniform vec2 sun;void main(){vec2 d=(sun-v)*.92/28.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);vec2 p=v+d*j;vec3 c=vec3(0.);float w=1.;for(int i=0;i<28;i++){c+=texture2D(t,p).rgb*w;w*=.955;p+=d;}gl_FragColor=vec4(c/17.,1.);}");
    this.out = M({ t: { value: null }, z: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, ray: { value: null }, rays: { value: 0 }, exposure: U.exposure, speed: { value: 0 }, time: { value: 0 }, fade: { value: 1 }, hurt: { value: 0 }, vp: { value: new THREE.Vector2(0.5, 0.6) } }, `
      uniform sampler2D t,z,b0,b1,b2,b3,ray;uniform float rays,exposure,speed,time,fade,hurt;uniform vec2 vp;
      vec3 aces(vec3 x){x*=.62;vec3 a=x*(x*2.51+.03),b=x*(x*2.43+.59)+.14;return clamp(a/b,0.,1.);}
      void main(){
        float near=1.-texture2D(z,v).r;vec3 c;vec2 q=v-vp;
        float k=speed*smoothstep(.22,.95,length(q))*step(near,.045);
        if(k>.002){c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);for(int i=0;i<7;i++)c+=texture2D(t,vp+q*(1.-k*.06*(float(i)+j)/7.)).rgb;c/=7.;}else c=texture2D(t,v).rgb;
        c+=texture2D(b0,v).rgb*.16+texture2D(b1,v).rgb*.15+texture2D(b2,v).rgb*.14+texture2D(b3,v).rgb*.13+texture2D(ray,v).rgb*rays;
        c=aces(c*exposure);
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.04-hurt*.7);c=mix(c,c*c*(3.-2.*c),.22);
        vec2 e=v-.5;c*=1.-dot(e,e)*(.55+hurt*.9);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(52.98*fract(dot(gl_FragCoord.xy+floor(time*60.)*5.3,vec2(.0671,.00584))))-.5)*.016;gl_FragColor=vec4(c*fade,1.);}`);
  }
  size(w, h) { w = Math.max(8, w | 0); h = Math.max(8, h | 0); this.main.setSize(w, h); let a = w >> 1, b = h >> 1; for (const [p, q] of this.b) { a >>= 1; b >>= 1; p.setSize(Math.max(2, a), Math.max(2, b)); q.setSize(Math.max(2, a), Math.max(2, b)); } this.ray.setSize(w >> 2, h >> 2); this.ray2.setSize(w >> 2, h >> 2); this.asp = w / h; }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, o) {
    const r = this.r, B = this.blur.uniforms; r.setRenderTarget(this.main); r.render(scene, cam);
    let src = this.main.texture; this.bright.uniforms.t.value = src; this.pass(this.bright, this.b[0][0]);
    for (let i = 0; i < 4; i++) { const [p, q] = this.b[i]; if (i) { B.t.value = this.b[i - 1][0].texture; B.d.value.set(0.7 / p.width, 0.7 / p.height); this.pass(this.blur, p); } B.t.value = p.texture; B.d.value.set(1 / p.width, 0); this.pass(this.blur, q); B.t.value = q.texture; B.d.value.set(0, 1 / p.height); this.pass(this.blur, p); }
    const s = U.uKeyDir.value.clone().multiplyScalar(300).add(cam.position).project(cam), on = s.z < 1 && Math.abs(s.x) < 1.7 && Math.abs(s.y) < 1.7 ? Math.min(1, U.uKey.value.r * 0.2) : 0;
    if (on > 0.01) { this.mask.uniforms.t.value = src; this.mask.uniforms.z.value = this.main.depthTexture; this.mask.uniforms.asp.value = this.asp; this.mask.uniforms.sun.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); this.pass(this.mask, this.ray); this.shaft.uniforms.sun.value.copy(this.mask.uniforms.sun.value); this.shaft.uniforms.t.value = this.ray.texture; this.pass(this.shaft, this.ray2); }
    const u = this.out.uniforms; u.t.value = src; u.z.value = this.main.depthTexture; this.b.forEach(([p], i) => (u["b" + i].value = p.texture)); u.ray.value = this.ray2.texture; u.rays.value = on * 0.4; u.speed.value = o.speed; u.time.value = o.time % 10; u.hurt.value = o.hurt || 0; u.fade.value = o.fade ?? 1; this.pass(this.out, null);
  }
}
