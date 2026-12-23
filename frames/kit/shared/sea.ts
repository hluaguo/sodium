import type { RGB } from "./studio.ts"
import { shader, type Pen } from "./studio.ts"

const run = shader(`
uniform vec3 LOW,MID,HIGH,GLOW,DEEP,SCATTER;uniform float SX,SY,SWELL,SIZE,ZOOM,TILT,EV,GRAIN;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float sea(vec2 p,int n){float h=0.,a=SWELL,f=.72;vec2 q=p;for(int i=0;i<n;i++){float an=.5+float(i)*2.399;vec2 d=normalize(vec2(sin(an)*.8,cos(an)*.6+.55));float x=dot(q,d)*f+T*sqrt(f)*1.15;float e=exp(sin(x)-1.);q-=d*e*cos(x)*a*.55;h+=e*a;a*=.79;f*=1.24;}return h;}
vec3 sky(vec3 r,vec3 s){float y=max(r.y,0.);vec3 c=mix(LOW,MID,smoothstep(0.,.16,y));c=mix(c,HIGH,smoothstep(.08,.55,y));float g=max(dot(r,s),0.);c+=GLOW*(pow(g,18.)*.34+pow(g,140.)*.4);float cl=smoothstep(.46,.78,fb(vec2(r.x/(y+.16)*1.15+T*.01,2.3/(y+.12))));c=mix(c,mix(LOW*1.1,MID*.86,smoothstep(.02,.3,y)),cl*.62*smoothstep(.015,.1,y));c+=vec3(9.,6.6,4.4)*smoothstep(1.-SIZE,1.-SIZE*.62,g);return c;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec3 ro=vec3(0,.86+.05*sin(T*.5),T*.35),s=normalize(vec3(SX,SY,1.));vec3 r=normalize(vec3(u.x,u.y+TILT,ZOOM));vec3 c;
if(r.y<-.0008){float t0=(ro.y-.6)/-r.y,t1=ro.y/-r.y,t=max(t0,.1);for(int i=0;i<44;i++){vec3 p=ro+r*t;float d=p.y-sea(p.xz,9);if(d<.0015*t)break;t+=d*.62/max(.32,-r.y+.3);if(t>t1){t=t1;break;}}
vec3 p=ro+r*t;float e=.0025+.0011*t;int N=22;float h=sea(p.xz,N);vec3 n=normalize(vec3(h-sea(p.xz+vec2(e,0),N),e,h-sea(p.xz+vec2(0,e),N)));n=normalize(mix(n,vec3(0,1,0),clamp(t/70.,0.,.86)));float fr=.02+.98*pow(1.-max(dot(n,-r),0.),5.);vec3 q=reflect(r,n);q.y=abs(q.y);vec3 sc=SCATTER*smoothstep(.12,.62,h)*.55;c=mix(DEEP+sc,min(sky(q,s),vec3(5.)),fr);c+=GLOW*pow(max(dot(q,s),0.),420.)*3.2;float haze=1.-exp(-t*.019);c=mix(c,sky(normalize(vec3(r.x,.004,r.z)),s)*.96,haze*haze);}
else c=sky(r,s);
c*=EV;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./1.55));c+=(hs(gl_FragCoord.xy+fract(T)*91.)-.5)*GRAIN;c*=1.-.22*dot(u,u);o=vec4(c,1);}`)

export type Weather = {
  low: RGB
  mid: RGB
  high: RGB
  glow: RGB
  deep: RGB
  scatter: RGB
  sun: [x: number, y: number, size: number]
  swell: number
  zoom: number
  tilt: number
  exposure: number
  grain: number
}
export const dusk: Weather = {
  low: [237, 168, 140],
  mid: [179, 168, 184],
  high: [87, 112, 153],
  glow: [255, 158, 92],
  deep: [3, 19, 24],
  scatter: [13, 69, 66],
  sun: [0.34, 0.052, 0.00007],
  swell: 0.115,
  zoom: 1.55,
  tilt: -0.075,
  exposure: 1.02,
  grain: 0.035,
}
/** A lit sea with a real horizon. Change the weather to change the hour. */
export function sea(c: Pen, seconds: number, weather: Partial<Weather> = {}, width = 1280) {
  const w = { ...dusk, ...weather }
  return run(
    c,
    seconds,
    { LOW: w.low, MID: w.mid, HIGH: w.high, GLOW: w.glow, DEEP: w.deep, SCATTER: w.scatter, SX: w.sun[0], SY: w.sun[1], SIZE: w.sun[2], SWELL: w.swell, ZOOM: w.zoom, TILT: w.tilt, EV: w.exposure, GRAIN: w.grain },
    width,
  )
}
