import { mix, type Motion } from "../shared/frame.ts"
import { ground, props, rgb, set, shader, soft } from "../shared/studio.ts"

const length = 12
const field = shader(`uniform vec3 P,A,B;uniform float U;
float h(vec2 p){uvec2 q=uvec2(ivec2(p))*uvec2(1597334677u,3812015801u);uint k=(q.x^q.y)*1597334677u;return float(k>>8)/16777215.;}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float m(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.;a*=.5;}return v;}
float box(vec2 q,vec4 b,float e){vec2 w=vec2(m(q*7.+3.),m(q*7.+19.))-.5;q+=w*.045;vec2 d=abs(q-b.xy)-b.zw;return smoothstep(e,-e,max(d.x,d.y));}
void main(){vec2 q=gl_FragCoord.xy/R.y;float b=sin(T*.5)*.006;
 float dry=m(vec2(q.x*4.+3.*m(q*5.),q.y*24.+5.*m(q*4.+9.))),wash=m(q*2.4+.8*m(q*3.+4.)+T*.02);
 vec3 c=P*(.93+.14*m(q*5.));
 float one=box(q,vec4(.889,.665+b,.71,.235-U*.05),.035),two=box(q,vec4(.889,.23+b*.6,.7,.15+U*.05),.03);
 c=mix(c,A*(.86+.3*wash),one*(.84+.16*dry));
 c=mix(c,B*(.84+.34*wash),two*(.8+.2*dry));
 c+=(h(gl_FragCoord.xy)-.5)*.022;
 o=vec4(c,1);}`)
const motion: Motion = {
  id: "color-field",
  name: "Colour Field",
  layer: "Primitives",
  description: "Two soft-edged fields of paint hang on a third. The border between them moves so slowly you only notice afterwards.",
  tags: ["posters", "painting", "1957", "abstract", "colour", "calm", "background", "museum", "loop", "large", "texture", "slow"],
  duration: length,
  poster: 0.5,
  defaults: props("", "", "#6b2430", "#d9793f", "#2b2147"),
  fields: ["title", "paper", "ink", "accent"],
  samples: [
    [0, "Stand in front"],
    [0.2, "Let your eyes adjust"],
    [0.4, "See the edge move"],
    [0.6, "Watch it breathe"],
    [0.8, "Look at the border"],
    [0.98, "Stay a little longer"],
  ],
  cues: [0, 0.5].map((at, i) => ({ at, sound: "pad" as const, note: [38, 41][i], length: 6.4, gain: 0.24, room: 0.8 })),
  draw(c, t, p) {
    if (!field(c, t * length, { P: rgb(p.paper), A: rgb(p.ink), B: rgb(p.accent), U: soft(0.5 - 0.5 * Math.cos(t * Math.PI * 2)) }, 1280)) ground(c, p.paper)
    if (p.title) set(c, p.title, 1540, 862, mix(20, 20, t), "#f4e6d2", { font: "book", italic: true, align: "right" })
  },
}
export default motion
