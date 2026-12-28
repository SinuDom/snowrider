// Real-looking flames: a film of burning gas (made by scripts/flames.py) on a sheet that always turns to you, and the glow round it.
import * as THREE from "three";
import { CURL, uni } from "./paint.js";
const COLS = 8, ROWS = 6, FPS = 24, W = 2.1, H = 3.5, film = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }; film.value.needsUpdate = true;
// Fetched and handed to the graphics chip at the very start, so the first campfire you meet causes no hitch.
export const light = (R) => new THREE.TextureLoader().load((/\/models\//.test(location.pathname) ? "../" : "") + "fire.webp", (t) => { t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; R.initTexture(t); film.value = t; });
export function flame() {
  const g = new THREE.BufferGeometry(), at = [], uv = [], part = []; for (const [k, a, b, c, d] of [[1, -3.4, -2.2, 3.4, 4.6], [0, -W / 2, -0.12, W / 2, H - 0.12]]) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { at.push(a + (c - a) * u, b + (d - b) * v, 0); uv.push(u, v); part.push(k); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("part", new THREE.Float32BufferAttribute(part, 1));
  return [g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...uni, film }, vertexShader: `${CURL}attribute float part;uniform float uTime;varying vec2 u;varying float k,f,d,b;
  void main(){
    #ifdef USE_INSTANCING
    mat4 m=modelMatrix*instanceMatrix;
    #else
    mat4 m=modelMatrix;
    #endif
    vec4 g=m*vec4(0.,0.,0.,1.);float r=fract(sin(g.x*12.9+g.z*7.7)*437.5);vec3 n=vec3(0.);curl(g,n);u=uv;if(part<.5&&r>.5)u.x=1.-u.x;k=part;f=uTime*${FPS}.+r*48.;b=.86+.08*sin(uTime*11.3-g.z)+.06*sin(uTime*23.);
    vec4 p=viewMatrix*g+viewMatrix*vec4(0.,position.y,0.,0.)+vec4(position.x,0.,0.,0.);p.xyz*=1.-1.45/max(3.,-p.z);d=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform sampler2D film;uniform float uNight;varying vec2 u;varying float k,f,d,b;
  vec4 shot(float i){i=mod(i,${COLS * ROWS}.);vec2 q=clamp(u,.004,.996);return texture2D(film,vec2((mod(i,${COLS}.)+q.x)/${COLS}.,1.-(floor(i/${COLS}.)+1.-q.y)/${ROWS}.));}
  void main(){float far=1.-smoothstep(130.,240.,d);if(k>.5){float r=length(u-.5)*2.,a=pow(max(0.,1.-r),2.2)*b*mix(.16,.5,uNight)*far;gl_FragColor=vec4(vec3(1.,.47,.13)*a,0.);return;}
    vec4 c=mix(shot(floor(f)),shot(floor(f)+1.),smoothstep(.3,.7,fract(f)));gl_FragColor=min(c*1.3,vec4(1.))*far;}` })];
}
// A spark now and then, carried up by the heat.
export function sparks(fires, real, here, fx, rgb) { for (const f of fires) if (Math.abs(f.s - here) < 55 && Math.random() < real * 9) { const a = Math.random() * 6.3; fx.spit(f.x + Math.cos(a) * 0.3, f.y + 0.9 + Math.random() * 0.9, -f.s + Math.sin(a) * 0.3, Math.cos(a) * 0.5, 1.6 + Math.random() * 1.6, Math.sin(a) * 0.5, 0.013 + Math.random() * 0.014, 0.7 + Math.random() * 1.1, rgb, -0.6); } }
