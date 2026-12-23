import { clamp, mix, type Motion } from "../shared/frame.ts"
import { ground, measure, props, rgb, set, shader, soft } from "../shared/studio.ts"

const length = 10
const cloud = shader(`uniform vec3 A,B,C;
void main(){vec2 q=gl_FragCoord.xy/R.y;float s=T*.22;
 vec2 a=vec2(.35+.35*sin(s*1.1),.75+.25*cos(s*.9)),b=vec2(1.35+.3*cos(s*.8),.35+.3*sin(s*1.3)),d=vec2(.8+.5*sin(s*.7+2.),.1+.2*cos(s));
 float x=exp(-dot(q-a,q-a)*2.1),y=exp(-dot(q-b,q-b)*1.8),z=exp(-dot(q-d,q-d)*2.6);
 vec3 col=(A*x+B*y+C*z)/(x+y+z+.22);
 float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);
 o=vec4(col+(n-.5)*.012,1);}`)
const motion: Motion = {
  id: "lyric-lines",
  name: "Lyric Lines",
  layer: "Motions",
  description: "Large lines rise into place and light up word by word over slow colour. Works for lyrics, captions and speeches.",
  tags: ["music", "lyrics", "captions", "speech", "gradient", "modern", "big type", "app", "words", "karaoke", "subtitle"],
  duration: length,
  poster: 0.5,
  fields: ["title", "ink", "paper", "accent"],
  defaults: props("Leave the kitchen light on / I'll be home before the rain / Save me the end of the story / And tell it to me again", "", "#5a1f3d", "#ffffff", "#c2703d"),
  samples: [
    [0.03, "Start the first line"],
    [0.18, "Light each word"],
    [0.32, "Bring up the second"],
    [0.55, "Dim what was said"],
    [0.8, "Reach the last line"],
    [0.97, "Hold it"],
  ],
  cues: [0, 0.25, 0.5, 0.75].map((at, i) => ({ at, sound: "pad" as const, note: [50, 53, 48, 55][i], length: 2.6, gain: 0.2, room: 0.6 })),
  draw(c, t, p) {
    const s = t * length,
      lines = p.title.split("/").map((line) => line.trim()),
      span = length / lines.length,
      now = Math.min(lines.length - 1, Math.floor(s / span)),
      roll = now + soft((s - now * span) / 0.55) - 1,
      type = { font: "sans", weight: 700, track: -2.6 } as const
    if (!cloud(c, s, { A: rgb(p.paper), B: rgb(p.accent), C: [40, 44, 92] }, 640)) ground(c, p.paper)
    for (const [i, line] of lines.entries()) {
      const y = 420 + (i - roll) * 158,
        near = clamp(1 - Math.abs(i - roll) * 0.9)
      if (y < -80 || y > 1000) continue
      const words = line.split(" "),
        size = 104 * Math.min(1, 1380 / measure(c, line, 104, type)) * mix(0.94, 1, near)
      let x = 96
      for (const [k, word] of words.entries()) {
        const said = i < now ? 1 : i === now ? clamp((s - now * span - 0.3 - (k / words.length) * (span - 0.9)) / 0.3) : 0
        c.globalAlpha = mix(0.32, 1, said * near) * clamp(1.4 - Math.abs(i - roll) * 0.45)
        x += set(c, word + " ", x, y - 6 * said * near, size, p.ink, type)
      }
    }
    c.globalAlpha = 1
  },
}
export default motion
