// Sky, clouds, stars, northern lights and the far mountains.
import * as THREE from "three";
import { AIR, U } from "./light.js";
export function makeSky(scene) {
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}",
    fragmentShader: `${AIR} uniform float uStar,uAur;varying vec3 d;
    float n2(vec2 p){return texture2D(uNoise,p).z;}
    float range(float a,float k,float o){return n2(vec2(a*k+o,o*.37))*.7+n2(vec2(a*k*3.1+o,o*.71))*.3;}
    float peak(float a,float k,float o){float h=0.,w=.55;for(int i=0;i<5;i++){h+=w*(1.-min(1.,abs(n2(vec2(a*k*.11+o,o*.61+float(i)*.17))-.47)*5.5));k*=2.13;w*=.46;}return h;}
    vec3 mount(vec3 c,vec3 mist,float a,float e,float base,float tall,float k,float o,float haze){
      float h=base+tall*pow(peak(a,k,o),1.25);float m=smoothstep(-.0012,.0012,h-e);if(m<=0.)return c;
      float dn=h-e;vec2 p=vec2(a*k*.8+o,dn*k*1.1);p.x+=(n2(p*.7)-.5)*.35;
      float r0=n2(p)*.6+n2(p*2.7)*.3+n2(p*6.3)*.16,r1=n2(p+vec2(.016,-.012))*.6+n2(p*2.7+vec2(.02,-.012))*.3+n2(p*6.3+vec2(.02,-.01))*.16;
      float side=uKeyDir.x>0.?1.:-1.;float d2=peak(a+side*.012,k,o)-peak(a-side*.012,k,o);
      float li=smoothstep(-.12,.16,(r0-r1)*side*2.2-d2*.9);
      float rock=smoothstep(.50,.62,n2(p*3.1+4.)+(1.-li)*.10-dn*.4);
      vec3 sn=uAmb*.62+uKey*li*.42;vec3 col=mix(sn,uAmb*.16+uKey*li*.06,rock*.75);
      return mix(c,mix(col,mist,clamp(haze+smoothstep(.0,tall*.95,dn)*(1.-haze),0.,1.)),m);}
    void main(){
      vec3 r=normalize(d);float e=r.y,a=atan(r.x,-r.z);vec3 c=skyBase(r);
      float disc=smoothstep(.99945,.9997,dot(r,uSun))*smoothstep(-.06,.02,uSun.y);c+=uGlow*disc*26.+vec3(1.,.9,.7)*disc*14.;
      float md=dot(r,uMoon);float mo=smoothstep(.99968,.99978,md)*uMoonK;vec2 mu=(r.xy-uMoon.xy)*11.;c=mix(c,vec3(1.9,2.1,2.5)*(.72+.5*n2(mu*.6)),mo);
      // Thin high cloud, lit from below at sunset.
      vec2 q=r.xz/(max(e,.0)+.16);float cl=n2(q*vec2(.05,.11)+vec2(uTime*.0006,0.))*.62+n2(q*vec2(.17,.33)+3.)*.38;cl=smoothstep(.47,.78,cl)*smoothstep(.015,.16,e)*smoothstep(1.2,.3,e);
      vec3 cc=uHor*.75+uGlow*(.25+1.1*pow(max(dot(r,uSun),0.),3.))*smoothstep(-.2,.05,uSun.y)+uTop*.5;c=mix(c,cc,cl*.62);
      if(uStar>.01&&e>0.){vec3 g=r*150.;vec3 id=floor(g);float h=fract(sin(dot(id,vec3(12.9,78.2,37.7)))*43758.5);float s=step(.9935,h)*smoothstep(.5,.0,length(fract(g)-.5));c+=vec3(.8,.9,1.)*s*uStar*(.5+3.*fract(h*913.))*(.7+.3*sin(uTime*2.+h*400.))*smoothstep(.02,.25,e)*(1.-cl);}
      if(uAur>.01&&e>.03){vec3 A=vec3(0.);for(int i=0;i<14;i++){float hh=.55+float(i)*.055;vec2 p=r.xz/(e+.12)*hh;float w=n2(p*.045+vec2(uTime*.0011,uTime*.0007));float band=pow(1.-min(1.,abs(w-.5)*9.),3.)*(.35+.9*n2(p*vec2(.6,.05)+uTime*.004));A+=band*mix(vec3(.08,.95,.48),vec3(.42,.18,.85),float(i)/13.)*exp(-float(i)*.13);}c+=A*.21*uAur*smoothstep(.03,.2,e)*smoothstep(.95,.35,e);}
      // Three ranges: snow faces turned to the light, rock and blue shade turned away.
      vec3 mist=skyBase(normalize(vec3(r.x,.015,r.z)));
      c=mount(c,mist,a,e,.02,.27,.55,.13,.50);c=mount(c,mist,a,e,-.035,.19,.95,.57,.30);
      float h3=-.075+.11*range(a,.22,.83)*1.5+.006*n2(vec2(a*9.,.3));c=mix(c,mix(uAmb*.05+uKey*.006,mist,.22+.75*smoothstep(h3,h3-.10,e)),smoothstep(-.0015,.0015,h3-e));
      c=mix(c,mist*.92,smoothstep(.0,-.16,e));
      gl_FragColor=vec4(c,1.);}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m); o.frustumCulled = false; o.renderOrder = -10; scene.add(o); return o;
}
