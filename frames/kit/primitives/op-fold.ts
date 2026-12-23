import { mix, type Motion } from "../shared/frame.ts"
import { ground, pill, props, rgb, set, shader, soft } from "../shared/studio.ts"

const length = 10
const fold = shader(`uniform float A,B,W;uniform vec3 P,K;
void main(){vec2 q=gl_FragCoord.xy/R.y;float x=q.x,y=q.y;
 float sway=.05*sin(y*3.2+T*.63)*W;
 float a=x-A-sway,b=x-B+sway;
 float u=2.35*asinh(a/.05)+1.9*asinh(b/.075)+x*1.5+T*.4;
 float v=y*12.;
 vec2 g=vec2(u,v),w=max(fwidth(g),1e-4);
 vec2 h=abs(fract(g*.5)-.5)*2.-.5;
 vec2 e=clamp(h/w+.5,0.,1.);
 float k=mix(e.x,1.-e.x,e.y);
 k=mix(k,.5,smoothstep(.6,1.4,max(w.x,w.y)));
 o=vec4(pow(mix(pow(K,vec3(2.2)),pow(P,vec3(2.2)),k),vec3(1./2.2)),1);}`)
const motion: Motion = {
  id: "op-fold",
  name: "Op Fold",
  layer: "Primitives",
  description: "A flat checkerboard that seems to fold into two deep creases. Only the widths of the squares change.",
  tags: ["posters", "op art", "1961", "checkerboard", "black and white", "optical", "illusion", "loop", "loud", "pattern", "background", "geometric"],
  duration: length,
  poster: 0.35,
  fields: ["title", "paper", "ink"],
  defaults: props("The Responsive Room", "", "#f5f4ef", "#0c0c0c", "#0c0c0c"),
  samples: [
    [0, "Flatten the board"],
    [0.18, "Press the first crease"],
    [0.35, "Press the second"],
    [0.55, "Let them travel"],
    [0.78, "Bring them close"],
    [0.98, "Open the board again"],
  ],
  cues: [0.02, 0.27, 0.52, 0.77].map((at, i) => ({ at, sound: "sub" as const, note: 36 + [0, 5, 3, 7][i], length: 3.2, gain: 0.2, room: 0.5 })),
  draw(c, t, p) {
    const s = t * length,
      wave = Math.sin(t * Math.PI * 2)
    if (!fold(c, s, { A: mix(0.42, 0.78, soft(0.5 + wave / 2)), B: mix(1.5, 1.08, soft(0.5 - Math.cos(t * Math.PI * 2) / 2)), W: Math.sin(Math.PI * t) ** 2, P: rgb(p.paper), K: rgb(p.ink) }, 1920)) ground(c, p.paper)
    if (!p.title) return
    pill(c, 0, 825, 262, 75, 0, p.paper)
    set(c, p.title, 24, 870, 22, p.ink, { font: "swiss", weight: 600, track: -0.3 })
  },
}
export default motion
