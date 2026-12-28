// What everything is made of: photographed surfaces under a real sky. One shader for the lot, so a whole wood is a handful of draws.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./util.js";
import { KNOTS, STEP, bend, middle } from "./hill.js";
export const HUE = { snow: "#ffffff", ice: "#ffffff", ice2: "#ffffff", rock: "#ffffff", rock2: "#e4e6ee", bark: "#ffffff", bark2: "#d8d0c8", cut: "#ffffff", pine: "#ffffff", pine2: "#ffffff", plank: "#ffffff", roof: "#efe6da", log: "#e6dacb", carrot: "#e06a1c", coal: "#16161a", bolt: "#8d949e", red: "#b3161b", yellow: "#d9a520", flame: "#f07a1c", flame2: "#ffab3d", bone: "#e8e2d2" };
// The surfaces, in the order of public/tex. Each name: which one, how often it repeats in a metre.
export const LAYER = { snow: 0, rock: 1, cliff: 2, bark: 3, plank: 4, fine: 5, cut: 6, ice: 7, fir: 8, plain: 9, stump: 10, lantern: 11, barrel: 12 }, LAYERS = 13;
const MADE = { snow: [0, 0.5], ice: [0, 0.5], ice2: [0, 0.5], rock: [1, 0.36], rock2: [1, 0.36], bark: [3, 0.62], bark2: [3, 0.62], log: [3, 0.62], cut: [9, 1], plank: [4, 0.55], roof: [4, 0.55] };
export const curved = { uBend: { value: bend.at }, uFrom: { value: new THREE.Vector4() }, uOn: { value: 0 } };
// Called before each picture: bends the valley round the camera that is taking it.
export const facing = (cam) => { if (!cam.isPerspectiveCamera) return; /* the sun's own camera sees the valley as the last one did */ curved.uOn.value = bend.on ? 1 : 0; if (bend.on) { const s = -cam.matrixWorld.elements[14], [x, z, a] = middle(s); curved.uFrom.value.set(x, z, a, s); } };
export const CURL = `uniform vec4 uBend[${KNOTS}];uniform vec4 uFrom;uniform float uOn;
  void curl(inout vec4 p,inout vec3 n){if(uOn<.5)return;float f=-p.z+60.;int i=int(clamp(f/${STEP}.,0.,${KNOTS - 1}.));vec4 q=uBend[i];float t=f-float(i)*${STEP}.,a=q.z+q.w*t,m=q.z+q.w*t*.5,l=t*(1.-q.w*q.w*t*t/24.),x=q.w*p.x>.8?.8/q.w:p.x;
    vec2 w=vec2(q.x+sin(m)*l+cos(a)*x,q.y-cos(m)*l+sin(a)*x)-uFrom.xy;float c=cos(uFrom.z),s=sin(uFrom.z);p.x=c*w.x+s*w.y;p.z=c*w.y-s*w.x-uFrom.w;n=vec3(n.x*cos(a)-n.z*sin(a),n.y,n.x*sin(a)+n.z*cos(a));n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}
  `;
export const LAMPS = 10, V3 = (...a) => ({ value: new THREE.Vector3(...a) }), uni = { ...curved, uTime: { value: 0 }, uNight: { value: 0 }, uLit: { value: 0 }, uMid: { value: 0 }, uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uTint: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uHead: { value: new THREE.Vector4() }, uAim: { value: new THREE.Vector2(0, -1) },
  uA: { value: new THREE.DataArrayTexture() }, uN: { value: new THREE.DataArrayTexture() }, uSky: { value: null }, uSun: V3(0.4, 0.4, -0.8), uSunC: V3(3, 2.8, 2.5), uUp: V3(0.4, 0.5, 0.8), uDown: V3(0.3, 0.3, 0.35), uGlow: V3(), uShade0: { value: null }, uShade1: { value: null }, uSM0: { value: new THREE.Matrix4() }, uSM1: { value: new THREE.Matrix4() }, uFar: { value: new THREE.Vector2(150, 288) }, uHaze: { value: 0.0021 } };
// Looking up the sky in any direction, and the air between you and what you see.
export const SKYAT = `uniform sampler2D uSky;vec2 skyAt(vec3 d){return vec2(atan(d.x,-d.z)*.15915494+.5,.5+.5*sign(d.y)*sqrt(abs(d.y)));}
  vec3 heaven(vec3 d){return texture(uSky,skyAt(d)).rgb;}
  uniform vec2 uFar;uniform float uHaze;
  vec3 airy(vec3 c,vec3 v,float deep){float r=length(v);vec3 d=v/r;float f=1.-exp(-r*uHaze*(1.+.012*r));f=max(f,smoothstep(uFar.x,uFar.y,deep));return mix(c,heaven(normalize(vec3(d.x,max(d.y,0.)+.04,d.z))),f);}
  `;
const SHADOW = `uniform highp sampler2DShadow uShade0,uShade1;uniform mat4 uSM0,uSM1;
  float shadow(vec3 p,vec3 N){vec3 a=(uSM0*vec4(p+N*.035,1.)).xyz;vec2 e=abs(a.xy-.5);float m=max(e.x,e.y),s=1.,q=0.;
    if(m<.49){float t=1./float(textureSize(uShade0,0).x);q=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)q+=texture(uShade0,vec3(a.xy+vec2(i,j)*t*1.15,a.z-.0004));q/=9.;if(m<.42)return q;}
    vec3 b=(uSM1*vec4(p+N*.16,1.)).xyz;vec2 g=abs(b.xy-.5);float k=max(g.x,g.y);
    if(k<.495){float t=1./float(textureSize(uShade1,0).x);s=0.;for(int i=0;i<4;i++)s+=texture(uShade1,vec3(b.xy+(vec2(i&1,i>>1)-.5)*t*1.3,b.z-.0007));s=mix(s*.25,1.,smoothstep(.44,.495,k));}
    return m<.49?mix(q,s,smoothstep(.42,.49,m)):s;}
  `;
const VERT = `${CURL}attribute vec4 hue,mat;varying vec4 vHue;varying vec3 vN,vW,vC,vO,vON,vGlow;varying vec2 vUv;flat varying vec4 vMat;flat varying mat3 vR;uniform vec4 uLamp[${LAMPS}];uniform vec3 uTint[${LAMPS}];uniform float uLit,uMid;
  void main(){
    #ifdef USE_INSTANCING
    mat4 m=modelMatrix*instanceMatrix;
    #else
    mat4 m=modelMatrix;
    #endif
    vHue=hue;vMat=mat;vUv=uv;vO=position;vON=normal;mat3 r=mat3(m);float k=1./length(r[0]);r*=k;vec3 n=r*normal;vec4 g=m*vec4(position,1.);vW=g.xyz;vGlow=vec3(0.);
    if(uLit>.5&&abs(g.z+uMid)<92.){for(int i=0;i<${LAMPS};i++){if(float(i)>=uLit)break;vec3 L=uLamp[i].xyz-vW;float d=length(L),q=max(0.,1.-d/uLamp[i].w);vGlow+=uTint[i]*q*q*(1./(1.+d*.5))*(.3+.9*max(0.,dot(n,L/max(d,.01))+.25));}}
    vec4 c=g;vec3 a=r[0],b=r[1],e=r[2];curl(c,n);if(uOn>.5){vec4 o=g;curl(o,a);o=g;curl(o,b);o=g;curl(o,e);}vR=mat3(a,b,e);vN=n;vC=c.xyz;gl_Position=projectionMatrix*viewMatrix*c;}`;
const FRAG = `precision highp sampler2DArray;varying vec4 vHue;varying vec3 vN,vW,vC,vO,vON,vGlow;varying vec2 vUv;flat varying vec4 vMat;flat varying mat3 vR;
  uniform sampler2DArray uA,uN;uniform vec3 uSun,uSunC,uUp,uDown,uGlow;uniform vec2 uAim;uniform vec4 uHead;uniform float uNight,uTime;
  ${SKYAT}${SHADOW}
  float rnd(vec2 v){vec3 q=fract(vec3(v.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec4 S(sampler2DArray t,vec2 u,float l,vec2 x,vec2 y){return textureGrad(t,vec3(u,l),x,y);}
  void main(){
    vec3 v=vC-cameraPosition;float far=length(v);vec3 V=-v/far,dx=dFdx(vC),dy=dFdy(vC),Ng=normalize(cross(dx,dy)),N=normalize(vN);if(dot(Ng,V)<0.)Ng=-Ng;
    float layer=floor(vMat.x+.5),scale=vMat.y,cover=vMat.z,kind=floor(vMat.w+.001),part=vMat.w-kind;vec3 wx=dFdx(vW),wy=dFdy(vW),ox=dFdx(vO)*scale,oy=dFdy(vO)*scale;vec2 ux=dFdx(vUv),uy=dFdy(vUv);
    vec3 alb,Nf;float rough,ao,alpha=1.,snow=0.,thru=0.,c0=.19;
    #ifdef LEAF
    vec4 c=texture(uA,vec3(vUv,layer)),q=texture(uN,vec3(vUv,layer));float lod=max(0.,.5*log2(max(dot(ux,ux),dot(uy,uy))*1048576.));bool under=dot(N,V)<0.;
    if(layer>7.5&&layer<8.5){alpha=c.a*(1.+lod*.22);alpha=clamp((alpha-.42)/max(fwidth(alpha),.0001)+.5,0.,1.);if(alpha<.02)discard;}
    vec3 T=normalize(dx*uy.y-dy*ux.y),B=normalize(dy*ux.x-dx*uy.x);if(dot(T,T)<.5){T=vec3(1.,0.,0.);B=vec3(0.,0.,1.);}vec2 b=(q.xy*2.-1.);snow=under?0.:q.b*cover*step(.0001,vHue.a);alb=c.rgb*vHue.rgb*(under?.62:1.);Nf=normalize(N+(T*b.x+B*b.y)*mix(.75,.55,snow));if(under)Nf=normalize(-Nf+N*.8);rough=.62;ao=q.a*vHue.a;thru=.35*(1.-snow);
    #else
    if(dot(N,Ng)<0.)N=-N;
    if(cover>.995){alb=vec3(1.);Nf=N;rough=.6;ao=vHue.a;snow=1.;}
    else{vec4 c,q;vec2 b;vec3 No=normalize(vON);
      if(scale==0.){c=S(uA,vUv,layer,ux,uy);q=S(uN,vUv,layer,ux,uy);b=q.xy*2.-1.;vec3 T=dx*uy.y-dy*ux.y,B=dy*ux.x-dx*uy.x;float h=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20))*sign(ux.x*uy.y-ux.y*uy.x);Nf=normalize(N+(T*b.x+B*b.y)*h);}
      else{vec3 p=(vO)*scale,w=pow(abs(No),vec3(5.));w/=w.x+w.y+w.z;vec4 cx=vec4(0.),qx=cx;vec3 bn=vec3(0.);
        /* along the grain: up a thing that stands, along one that lies */
        if(w.x>.08){vec4 e=S(uN,p.zy,layer,ox.zy,oy.zy);cx+=S(uA,p.zy,layer,ox.zy,oy.zy)*w.x;qx+=e*w.x;bn+=vec3(0.,e.y*2.-1.,e.x*2.-1.)*w.x;}
        if(w.y>.08){vec4 e=S(uN,p.xz,layer,ox.xz,oy.xz);cx+=S(uA,p.xz,layer,ox.xz,oy.xz)*w.y;qx+=e*w.y;bn+=vec3(e.x*2.-1.,0.,e.y*2.-1.)*w.y;}
        if(w.z>.08){vec4 e=S(uN,p.xy,layer,ox.xy,oy.xy);cx+=S(uA,p.xy,layer,ox.xy,oy.xy)*w.z;qx+=e*w.z;bn+=vec3(e.x*2.-1.,e.y*2.-1.,0.)*w.z;}
        c=cx/cx.a;q=qx/cx.a;Nf=normalize(N+vR*bn*1.15);}
      c0=c.g;alb=c.rgb*vHue.rgb;rough=q.b;ao=q.a*vHue.a;
      if(cover>0.){float h=(1.-q.a)*.35+c.g*.4+rnd(floor(vW.xz*.7))*0.;float up=mix(Nf.y,N.y,.55);snow=smoothstep(.62-.42*cover,.74-.42*cover,up+h*.28-.05);}}
    #endif
    vec3 F0=vec3(.04);float gloss=0.;
    if(kind==5.){rough=.2+.12*rough;gloss=1.;Nf=normalize(mix(N,Nf,layer>8.5?.22:.7));}else if(kind==6.){rough=.85;thru=.25;}else if(kind==8.){float g=c0/(layer<1.5?.13:.19);alb=vHue.rgb*mix(.62,1.22,clamp(g*.5,0.,1.));rough=.9;thru=.3;}else if(kind==7.){F0=vec3(.62,.60,.57);rough=.34;alb*=.3;gloss=1.;}
    /* the frozen lake: dark, clear ice with cracks deep in it, and snow blown over it in patches */
    float icy=kind==4.?1.:kind==3.?smoothstep(.38,.62,vUv.x+(rnd(floor(vW.xz*5.))-.5)*.05):0.;
    if(icy>0.){vec2 p=vW.xz*.16,p2=p-V.xz/max(V.y,.25)*.045;vec4 c=S(uA,p,7.,wx.xz*.16,wy.xz*.16),e=S(uA,p2*1.7+.3,7.,wx.xz*.27,wy.xz*.27);vec3 deep=kind==4.?vec3(.50,.68,.76)*(.75+c.rgb*1.1)*vHue.rgb:c.rgb*.75+e.rgb*.55;float dust=kind==4.?0.:smoothstep(.46,.74,S(uN,vW.xz*.045,0.,wx.xz*.045,wy.xz*.045).a*.55+.32*sin(vW.x*.7+sin(vW.z*.31)*2.)*sin(vW.z*.23+vW.x*.1)-.02);
      alb=mix(alb,deep,icy);snow=mix(snow,max(dust*.92,kind==4.?smoothstep(.55,.85,N.y)*.8:0.),icy);vec3 w=vec3((S(uN,p,7.,wx.xz*.16,wy.xz*.16).xy*2.-1.)*.5,0.).xzy;Nf=normalize(mix(Nf,N+w,icy));rough=mix(rough,.07,icy);gloss=max(gloss,icy*(1.-snow));F0=mix(F0,vec3(.035),icy);thru=kind==4.?.5:thru;}
    if(snow>0.){float f1=clamp(1.-far/60.,0.,1.),z=smoothstep(.35,.75,abs(N.y));vec2 a=mix(vW.xy+vW.zy,vW.xz,step(.5,abs(N.y)))*.42,ax=mix(wx.xy+wx.zy,wx.xz,step(.5,abs(N.y)))*.42,ay=mix(wy.xy+wy.zy,wy.xz,step(.5,abs(N.y)))*.42;vec4 e=S(uN,a,0.,ax,ay),g=S(uN,a*.17+.37,0.,ax*.17,ay*.17);vec2 b=(e.xy*2.-1.)*.55*f1+(g.xy*2.-1.)*.95;
      vec3 Ns=normalize(N+vec3(b.x,0.,b.y)*(abs(N.y)*.85+.15));Nf=normalize(mix(Nf,Ns,snow));alb=mix(alb,vec3(.90,.925,.955),snow);rough=mix(rough,.62,snow);ao=mix(ao,min(1.,vHue.a*1.05)*mix(1.,e.a,.6),snow);thru=mix(thru,.18,snow);}
    float sun=shadow(vC,Ng),nl=dot(Nf,uSun),w=mix(.0,.32,max(snow,thru*2.)),dif=max(0.,(nl+w)/((1.+w)*(1.+w)));
    vec3 lit=uSunC*sun*dif;
    vec3 amb=mix(uDown,uUp,Nf.y*.5+.5)+uGlow*pow(max(0.,dot(normalize(vec3(Nf.x,.25,Nf.z)),normalize(vec3(uSun.x,.25,uSun.z)))),2.);amb*=ao;
    if(thru>0.){float back=pow(max(0.,dot(-V,uSun)),4.);lit+=uSunC*sun*thru*(max(0.,-nl)*.35+back*.7);}
    vec3 lamp=vGlow;
    if(uHead.w>0.){vec3 L=vW-uHead.xyz;float r=length(L);L/=max(r,.01);float cone=smoothstep(.55,1.,dot(normalize(L.xz+1e-4),uAim));lamp+=uHead.w*vec3(1.15,.88,.52)*(cone*(1.-smoothstep(18.,95.,r))*smoothstep(.6,5.,r)*(9./(9.+r*.55))*.62+.22*max(0.,1.-r/5.))*(.3+.8*max(0.,-dot(Nf,normalize(vec3(L.x,L.y-.12,L.z)))+.12));}
    vec3 col=alb*(lit+amb+lamp*mix(ao,1.,.5));
    /* shine */
    vec3 H=normalize(V+uSun);float nv=max(dot(Nf,V),.04),nh=max(dot(Nf,H),0.),a2=rough*rough;a2*=a2;float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.));vec3 F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);float G=.25/mix(max(nl,.001)*nv,1.,.35+.5*rough);
    col+=uSunC*sun*max(nl,0.)*min(D*G,12.)*F*(1.-snow*.75);
    vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);vec3 Rf=reflect(-V,Nf);
    if(gloss>0.){Rf.y=abs(Rf.y);col+=mix(amb,heaven(Rf),gloss*(1.-rough*.6))*Fe*ao;}else col+=amb*Fe*(1.-snow)*.8;if(kind==8.||kind==6.)col+=alb*(amb+uSunC*sun*.35)*pow(1.-nv,3.)*.9;
    /* grains of snow that catch the sun */
    if(snow>.3&&far<70.){float z=exp2(floor(log2(max(1.,far*.42))));vec2 g=vW.xz*(78./z),i=floor(g);float a=rnd(i),b=rnd(i+17.3);vec3 f=normalize(vec3(a-.5,.62,b-.5));float s=smoothstep(.9975,.9998,dot(f,H))*(1.-smoothstep(.10,.34,length(fract(g)-.5)));col+=(uSunC*sun*9.+lamp*2.5*step(.985,a))*s*snow*(1.-far/70.);}
    float self=kind==1.?1.:kind==2.?uNight:0.;if(self>0.){vec3 c=kind==2.?vec3(1.,.55,.20)*(.75+.25*vUv.y):vHue.rgb*vHue.rgb;col=mix(col,c*(kind==2.?2.4:5.5),self);}
    gl_FragColor=vec4(airy(col,v,far),alpha);
  }`;
const depth = (leaf, side) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni, vertexShader: `${CURL}attribute vec4 mat;varying vec3 vT;void main(){
    #ifdef USE_INSTANCING
    vec4 g=modelMatrix*instanceMatrix*vec4(position,1.);
    #else
    vec4 g=modelMatrix*vec4(position,1.);
    #endif
    vec3 n=vec3(0.);curl(g,n);vT=vec3(uv,mat.x);gl_Position=projectionMatrix*viewMatrix*g;}`, fragmentShader: leaf ? "precision highp sampler2DArray;uniform sampler2DArray uA;varying vec3 vT;void main(){if(vT.z>7.5&&vT.z<8.5&&texture(uA,vT).a<.4)discard;gl_FragColor=vec4(1.);}" : "void main(){gl_FragColor=vec4(1.);}" });
let casts; const kept = new Map();
export function material(side = THREE.DoubleSide, { leaf = false } = {}) { casts ??= [depth(false), depth(true)]; const k = side + (leaf ? "l" : ""); if (kept.has(k)) return kept.get(k); const m = new THREE.ShaderMaterial({ side, uniforms: uni, defines: leaf ? { LEAF: 1 } : {}, vertexShader: VERT, fragmentShader: FRAG, alphaToCoverage: leaf }); m.userData.casts = casts[leaf ? 1 : 0]; m.dispose = () => {}; kept.set(k, m); return m; }
const col = new THREE.Color();
// A colour by name or number: red, green, blue. "lit:" shines by itself; "pane:" is a window, lit from inside once it is dark.
export const rgb = (h) => { const m = /^(lit|pane):(.*)/.exec(h); col.set(HUE[m ? m[2] : h] || (m ? m[2] : h)); return [col.r, col.g, col.b]; };
const glows = (h) => (h.startsWith("lit:") ? 1 : h.startsWith("pane:") ? 2 : 0);
// Give a shape its surface. hue: colour over it. layer, scale: which surface and how fine (0: by the shape's own map). snow: how readily snow lies on it. kind: 1 shines, 2 window, 4 ice, 5 polished, 6 soft, 7 metal.
export function dress(g, { hue = "#ffffff", layer = 9, scale = 1, snow = 0, kind = 0, shade } = {}) {
  const P = g.attributes.position, n = P.count, c = Array.isArray(hue) ? hue : rgb(hue), H = new Float32Array(n * 4), M = new Float32Array(n * 4); for (let i = 0; i < n; i++) { H.set([c[0], c[1], c[2], shade ? shade(P.getX(i), P.getY(i), P.getZ(i)) : 1], i * 4); M.set([layer, scale, snow, kind], i * 4); }
  g.setAttribute("hue", new THREE.BufferAttribute(H, 4)); g.setAttribute("mat", new THREE.BufferAttribute(M, 4)); if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "hue", "mat"].includes(k)) g.deleteAttribute(k); return g;
}
// What things of any colour are made of while something is being built: finish.of(colour) gives its surface. using(f, build) sets it for that one thing.
export const FUR = { layer: LAYER.fine, scale: 6.5, kind: 8 }, CLOTH = { layer: LAYER.plain, scale: 9, kind: 6 }, GLOSS = { layer: LAYER.plain, scale: 2, kind: 5 }, finish = { of: null }; export const using = (f, build) => (...a) => { const was = finish.of; finish.of = f; try { return build(...a); } finally { finish.of = was; } };
export const made = (h, o = {}) => { const [layer, scale] = MADE[h] || [9, 1.5]; return { hue: h, layer, scale, snow: layer === 0 ? 1 : 0, kind: glows(h), ...(MADE[h] || glows(h) ? {} : finish.of?.(h)), ...o }; };
// Any simple shape, turned and moved, with rounded light on it, in one colour or a mix.
export function facet(geo, hues, { jit = 0, seed = 1, p = [0, 0, 0], r = [0, 0, 0], s = 1, pick, crease = 0.75, ...o } = {}) {
  let g = geo.clone(); const R = rng(seed), P = g.attributes.position; if (jit) { const at = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => +v.toFixed(3) + 0).join(); if (!at.has(k)) at.set(k, [R.range(-jit, jit), R.range(-jit, jit), R.range(-jit, jit)]); const j = at.get(k); P.setXYZ(i, P.getX(i) + j[0], P.getY(i) + j[1], P.getZ(i) + j[2]); } }
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])))); g.deleteAttribute("normal"); g = toCreasedNormals(g.index ? g : g, crease);
  return dress(g, made([].concat(hues)[0], o));
}
export const join = (l) => mergeGeometries(l.map((g) => { if (g.index) return g; const c = g.clone(), n = g.attributes.position.count, i = new Uint32Array(n); for (let k = 0; k < n; k++) i[k] = k; c.setIndex(new THREE.BufferAttribute(i, 1)); return c; }));
// Loose triangles collected one at a time.
export class Tris { constructor(o = {}) { this.p = []; this.h = []; this.o = o; } tri(a, b, c, hue) { this.p.push(...a, ...b, ...c); this.h.push(hue); } quad(a, b, c, d, hue, hue2 = hue) { this.tri(a, b, c, hue); this.tri(a, c, d, hue2); }
  build(crease = 0.6) { let g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g = toCreasedNormals(g, crease); dress(g, {}); const H = g.attributes.hue, M = g.attributes.mat; this.h.forEach((h, t) => { const q = made(Array.isArray(h) ? "#ffffff" : h, this.o), c = Array.isArray(h) ? h : rgb(h); for (let k = 0; k < 3; k++) { H.setXYZW(t * 3 + k, c[0], c[1], c[2], 1); M.setXYZW(t * 3 + k, q.layer, q.scale, q.snow, q.kind); } }); return g; } }
// A sheet of points, f(u, v) for u, v from 0 to 1, with smooth light on it. round: its two sides meet.
export function sheet(nu, nv, f, { round = false, flip = false, ...o } = {}) {
  const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; P.push(...f(round && i === nu ? 0 : u, v)); U.push(u, v); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (round) { const N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let j = 0; j <= nv; j++) { const i = j * (nu + 1), k = i + nu; a.fromBufferAttribute(N, i).add(b.fromBufferAttribute(N, k)).normalize(); N.setXYZ(i, a.x, a.y, a.z); N.setXYZ(k, a.x, a.y, a.z); } } return dress(g, o);
}
// Photographs on their way from the server to the graphics chip. small: half the size, for phones.
export async function surfaces(R, small) {
  const g = R.getContext(), N = small ? 512 : 1024, T = [["a", g.SRGB8_ALPHA8], ["n", g.RGBA8]].map(([k, form]) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texStorage3D(g.TEXTURE_2D_ARRAY, Math.log2(N) + 1, form, N, N, LAYERS); return { k, t }; });
  await Promise.all(T.flatMap(({ k, t }) => Array.from({ length: LAYERS }, async (_, i) => { const r = await fetch(new URL(`tex/${String(i).padStart(2, "0")}_${k}.webp`, window.BASE || document.baseURI)); if (!r.ok) throw new Error("surface " + i); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none", ...(small ? { resizeWidth: N, resizeHeight: N, resizeQuality: "high" } : {}) }); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, N, N, 1, g.RGBA, g.UNSIGNED_BYTE, b); b.close(); })));
  const e = g.getExtension("EXT_texture_filter_anisotropic"); for (const { k, t } of T) { g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.generateMipmap(g.TEXTURE_2D_ARRAY); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_T, g.REPEAT); if (e) g.texParameterf(g.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, small ? 2 : 8); const x = uni[k === "a" ? "uA" : "uN"].value, q = R.properties.get(x); q.__webglTexture = t; q.__webglInit = true; x.version = 0; } R.resetState();
}
