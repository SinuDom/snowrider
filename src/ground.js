// The shape of the hill, written twice: once for the physics and once for the graphics card.
// The two must stay identical. s = metres downhill, u = metres right of the middle of the run.
import { smooth } from "./util.js";
export const MAXF = 12;
export const KICK = 1, CHASM = 2, ROLL = 3, RAVINE = 4, ICE = 5;
export const features = []; // { t, a, b, c, d }

export const centre = (s) => 34 * Math.sin(s / 173) + 13 * Math.sin(s / 71 + 1);
export const heading = (s) => (34 / 173) * Math.cos(s / 173) + (13 / 71) * Math.cos(s / 71 + 1);
export const bend = (s) => (-34 / 173 ** 2) * Math.sin(s / 173) - (13 / 71 ** 2) * Math.sin(s / 71 + 1);
export const width = (s) => 7.9 + 1.5 * Math.sin(s / 47) + 1.2 * Math.sin(s / 19 + 2);
const env = (a, b, s) => smooth(a, a + 22, s) * (1 - smooth(b - 22, b, s));

export function height(u, s, solid = false) {
  let y = -0.22 * s + 3 * Math.sin(s / 53) + 5 * Math.sin(s / 131);
  const a = Math.abs(u) - width(s), p = Math.max(a, 0);
  y += (0.05 * p * p) / (1 + 0.12 * p) + smooth(0, 12, a) * (1.2 * Math.sin(u * 0.21 + s * 0.05) + 0.9 * Math.sin(s * 0.11 - u * 0.13)) + 0.07 * Math.sin(u * 0.5 + s * 0.16);
  for (const f of features) {
    if (f.t === KICK) { const x = (s - f.a + 11) / 11; if (x > 0 && s < f.a + 3) y += f.d * (x < 1 ? x * x : 1 - smooth(0, 3, s - f.a)) * (1 - smooth(f.c, f.c + 1.8, Math.abs(u - f.b))); }
    else if (f.t === CHASM) { if (!solid) y -= f.d * smooth(f.a - 0.8, f.a + 0.4, s) * (1 - smooth(f.b - 0.4, f.b + 0.8, s)); }
    else if (f.t === ROLL) y += env(f.a, f.b, s) * f.d * Math.sin((s - f.a) * 0.137);
    else if (f.t === RAVINE) y += env(f.a, f.b, s) * f.d * smooth(1.2, 7.5, a + 0.9 * Math.sin(s * 0.31 + Math.sign(u)) + 0.6 * Math.sin(s * 0.83 + u * 0.4)) + env(f.a, f.b, s) * smooth(4, 9, a) * 1.6 * Math.sin(s * 0.19 + Math.sign(u) * 2);
  }
  return y;
}
export const iceAt = (s) => { let k = 0; for (const f of features) if (f.t === ICE) k = Math.max(k, env(f.a, f.b, s)); return k; };
export const chasmAt = (s) => features.find((f) => f.t === CHASM && s > f.a - 0.4 && s < f.b + 0.4);

export const GROUND = `
uniform vec4 uF[${MAXF}];uniform float uT[${MAXF}];
float centre(float s){return 34.*sin(s/173.)+13.*sin(s/71.+1.);}
float widthAt(float s){return 7.9+1.5*sin(s/47.)+1.2*sin(s/19.+2.);}
float env(float a,float b,float s){return smoothstep(a,a+22.,s)*(1.-smoothstep(b-22.,b,s));}
float heightAt(float u,float s){
  float y=-.22*s+3.*sin(s/53.)+5.*sin(s/131.);
  float a=abs(u)-widthAt(s),p=max(a,0.);
  y+=.05*p*p/(1.+.12*p)+smoothstep(0.,12.,a)*(1.2*sin(u*.21+s*.05)+.9*sin(s*.11-u*.13))+.07*sin(u*.5+s*.16);
  for(int i=0;i<${MAXF};i++){vec4 f=uF[i];float t=uT[i];
    if(t<.5)continue;
    if(t<1.5){float x=(s-f.x+11.)/11.;if(x>0.&&s<f.x+3.)y+=f.w*(x<1.?x*x:1.-smoothstep(0.,3.,s-f.x))*(1.-smoothstep(f.z,f.z+1.8,abs(u-f.y)));}
    else if(t<2.5)y-=f.w*smoothstep(f.x-.8,f.x+.4,s)*(1.-smoothstep(f.y-.4,f.y+.8,s));
    else if(t<3.5)y+=env(f.x,f.y,s)*f.w*sin((s-f.x)*.137);
    else if(t<4.5)y+=env(f.x,f.y,s)*f.w*smoothstep(1.2,7.5,a+.9*sin(s*.31+sign(u))+.6*sin(s*.83+u*.4))+env(f.x,f.y,s)*smoothstep(4.,9.,a)*1.6*sin(s*.19+sign(u)*2.);
  }
  return y;}
float iceMask(float s){float k=0.;for(int i=0;i<${MAXF};i++)if(uT[i]>4.5)k=max(k,env(uF[i].x,uF[i].y,s));return k;}
`;
