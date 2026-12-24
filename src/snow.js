// The snow. One grid that rides along with the sled and is shaped on the graphics card, so nothing is ever built mid-run.
import * as THREE from "three";
import { GROUND, centre, height } from "./ground.js";
import { material } from "./light.js";
export class Snow {
  constructor(scene) {
    const S = [], X = [];
    for (let s = -24; s < 60; s += 0.5) S.push(s); for (let s = 60; s < 150; s += 1.5) S.push(s); for (let s = 150; s <= 470; s += 4) S.push(s);
    for (let u = 0, d = 0.55; u < 190; u += d) { X.push(u); if (u > 14) d *= 1.13; }
    const U = [...X.slice(1).reverse().map((v) => -v), ...X], nS = S.length, nU = U.length, pos = new Float32Array(nS * nU * 3), idx = [];
    for (let i = 0; i < nS; i++) for (let j = 0; j < nU; j++) { pos.set([U[j], 0, S[i]], (i * nU + j) * 3); if (i < nS - 1 && j < nU - 1) { const a = i * nU + j; idx.push(a, a + 1, a + nU, a + 1, a + nU + 1, a + nU); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nS * nU * 2), 2)); g.setIndex(idx);
    this.off = { value: 0 };
    const place = `float s=position.z+uOff,u=position.x;float y0=heightAt(u,s);worldPosition=vec4(centre(s)+u,y0,-s,1.);`;
    const m = material({
      uniforms: { uOff: this.off }, vars: "varying vec4 vS;", vert: GROUND + "uniform float uOff;",
      vertPos: `${place}
        float e=.35;float du=(heightAt(u+e,s)-heightAt(u-e,s))/(2.*e),ds=(heightAt(u,s+e)-heightAt(u,s-e))/(2.*e),hd=centre(s+.5)-centre(s-.5);
        wN=normalize(vec3(-du,1.,ds-du*hd));vS=vec4(u,s,iceMask(s)*smoothstep(3.,-1.5,abs(u)-widthAt(s)),abs(du)+max(0.,abs(ds+.22)-.3));`,
      frag: `
      void main(){
        vec3 N=normalize(vN),V=normalize(uEye-vP);float dist=length(uEye-vP);
        vec2 p=vec2(vS.x,vS.y);
        vec4 a=texture2D(uNoise,p*vec2(.021,.034)),b=texture2D(uNoise,p*vec2(.115,.21)+a.xy*.05),c=texture2D(uNoise,p*.61);
        float fade=exp(-dist*.02),ice=smoothstep(.25,.75,vS.z+(a.z-.5)*.5);
        vec2 slope=((a.xy-.5)*.62+(b.xy-.5)*.55*exp(-dist*.012)+(c.xy-.5)*.34*fade)*(1.-ice*.9);
        N=normalize(N+vec3(-slope.x,0.,slope.y));
        float sh=getShadowMask();
        // Wind ripples and old sled tracks down the run.
        float rp=texture2D(uNoise,vec2(p.x*.05+a.z*.12,p.y*.19)).z;N=normalize(N+vec3((rp-.5)*.10,0.,(rp-.47)*.42*exp(-dist*.018)*(1.-ice)));
        float tk=0.;for(int i=0;i<3;i++){float c0=(texture2D(uNoise,vec2(.13+float(i)*.29,p.y*.0021)).z-.47)*22.;for(int j=0;j<2;j++){float x=(p.x-c0-float(j)*.72+.36)/.075;tk+=clamp(x,-1.5,1.5)*exp(-x*x)*(.6+.5*a.z);}}
        N=normalize(N+vec3(tk*.55*exp(-dist*.022)*(1.-ice),0.,0.));
        float rock=smoothstep(1.15,1.75,vS.w+(b.z-.5)*.7+(a.z-.5)*.8);
        // Snow lets light through a little: soft wrap, blue in the shade, warm at the edge of the light.
        vec3 snow=vec3(.86,.89,.93)*mix(.82,1.06,a.z*.6+b.z*.4);
        vec3 col=glow(snow,N,sh,.12);
        float back=pow(max(dot(-V,uKeyDir),0.),4.);col+=uKey*snow*back*sh*.10*(1.-N.y*.3);
        // Glitter.
        vec2 q=p*58.;vec2 id=floor(q);vec4 r=texture2D(uNoise,(id+.5)/512.);float r2=fract(r.a*91.7+r.x*13.);
        vec3 fl=normalize(N+(vec3(r.a,r2,fract(r2*57.))-.5)*1.1);float sp=pow(max(dot(fl,normalize(V+uKeyDir)),0.),180.)*smoothstep(.45,.1,length(fract(q)-.5));
        col+=uKey*sp*sh*7.*exp(-dist*.13);
        vec3 toL=normalize(uLamp-vP);col+=uLampCol*pow(max(dot(fl,normalize(V+toL)),0.),120.)*smoothstep(.45,.1,length(fract(q)-.5))*.9*exp(-dist*.16);
        if(rock>.01){vec2 w=vec2(p.y*.5+p.x*.2,vP.y+p.y*.22);vec4 q1=texture2D(uNoise,w*vec2(.035,.045)),q2=texture2D(uNoise,w*vec2(.12,.16)+q1.z*.15);float r1=q1.z,r2=q2.z,r3=texture2D(uNoise,w*.7).z;
          float bed=smoothstep(.35,.65,texture2D(uNoise,vec2(w.y*.13+r1*.12,.37)).z);vec3 st=mix(vec3(.075,.08,.10),vec3(.215,.20,.205),r1*.5+r2*.35+bed*.3)*mix(.55,1.25,r3);vec3 G=normalize(vN);vec3 RN=normalize(G+vec3(0.,-1.,0.)*((q1.y-.5)*1.5+(q2.y-.5)*1.3)+vec3(0.,0.,1.)*((q1.x-.5)*1.5+(q2.x-.5)*1.3));
          float ledge=smoothstep(.40,.68,RN.y+(r1-.5)*.7);rock*=1.-ledge*.95;col=mix(col,glow(st,RN,sh,.0),rock);}
        if(ice>.01){
          vec3 I=normalize(vec3((a.x-.5)*.05+(c.x-.5)*.03,1.,.22+(a.y-.5)*.05));vec3 R=reflect(-V,I);float fr=.05+.95*pow(1.-max(dot(I,V),0.),4.);
          float cr=smoothstep(.030,.0,abs(texture2D(uNoise,p*.017).z-.5))+smoothstep(.022,.0,abs(texture2D(uNoise,p*.043+.3).z-.47))*.7;
          vec3 body=mix(vec3(.05,.17,.24),vec3(.17,.36,.44),b.z)+cr*vec3(.45,.55,.6);
          vec3 ic=glow(body,I,sh,.0)*.8+skyBase(normalize(vec3(R.x,abs(R.y)+.02,R.z)))*fr*.9+uKey*pow(max(dot(R,uKeyDir),0.),260.)*sh*2.;
          vec4 dr=texture2D(uNoise,p*vec2(.05,.02)+.4);ic=mix(ic,col,smoothstep(.55,.72,dr.z)*.85);col=mix(col,ic,ice);}
        gl_FragColor=vec4(air(col,vP),1.);
      }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; scene.add(this.mesh);
  }
  update(s) { this.off.value = Math.floor(s / 12) * 12; }
}
export const at = (u, s, lift = 0, solid) => new THREE.Vector3(centre(s) + u, height(u, s, solid) + lift, -s);
