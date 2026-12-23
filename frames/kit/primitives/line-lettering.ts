import { type Motion } from "../shared/frame.ts"
import { baked, fitted, ground, props, rgb, set, shader, sheet } from "../shared/studio.ts"

const length = 6
const distance = baked((title: string) => {
  const w = 800,
    h = 450,
    [, c] = sheet(w, h)
  ground(c, "#000")
  c.lineJoin = c.lineCap = "round"
  const size = fitted(c, title, 176, 520, { font: "geometric", weight: 300, track: 26 })
  set(c, title, 400, 225 + size * 0.35, size, "#fff", { font: "geometric", weight: 300, align: "center", track: 26 * (size / 176) })
  c.strokeStyle = "#fff"
  c.lineWidth = 6
  c.letterSpacing = 26 * (size / 176) + "px"
  c.strokeText(title, 400 + 13 * (size / 176), 225 + size * 0.35)
  const ink = c.getImageData(0, 0, w, h).data
  const transform = (inside: boolean) => {
    const far = 1e9,
      d = Float32Array.from({ length: w * h }, (_, i) => (ink[i * 4] > 127 === inside ? 0 : far)),
      q = new Float32Array(w),
      v = new Int32Array(w),
      z = new Float32Array(w + 1)
    const line = (start: number, stride: number, n: number) => {
      let m = 0
      v[0] = 0
      z[0] = -far
      z[1] = far
      for (let i = 0; i < n; i++) q[i] = d[start + i * stride]
      for (let i = 1; i < n; i++) {
        let x: number
        do x = (q[i] + i * i - q[v[m]] - v[m] * v[m]) / (2 * i - 2 * v[m])
        while (x <= z[m] && --m > -1)
        v[++m] = i
        z[m] = x
        z[m + 1] = far
      }
      m = 0
      for (let i = 0; i < n; i++) {
        while (z[m + 1] < i) m++
        d[start + i * stride] = (i - v[m]) ** 2 + q[v[m]]
      }
    }
    for (let x = 0; x < w; x++) line(x, w, h)
    for (let y = 0; y < h; y++) line(y * w, 1, w)
    return d
  }
  const out = transform(true),
    into = transform(false)
  return { w, h, data: out.map((v, i) => (v > 0 ? Math.sqrt(v) - 0.5 : 0.5 - Math.sqrt(into[i]))) }
})
const lines = shader(`uniform vec3 A,B,C;void main(){vec2 u=gl_FragCoord.xy/R;float d=texture(M,u).r;float s=d/11.-T*smoothstep(0.,22.,d);float f=abs(fract(s)-.5)*2.;float w=min(fwidth(s)*2.,.6);float k=smoothstep(.5-w,.5+w,f);vec3 c=mix(B,A,k);o=vec4(mix(C,c,smoothstep(-.4,.4,d)),1);}`)
const motion: Motion = {
  id: "line-lettering",
  name: "Line Lettering",
  layer: "Primitives",
  description: "Letters send their own outline to the edges of the frame, ring after ring. The one loud piece in the set, so use it once.",
  tags: ["posters", "1968", "op", "radiant", "lettering", "psychedelic", "olympic", "stripes", "loud", "poster", "type"],
  duration: length,
  poster: 0.5,
  fields: ["title", "paper", "ink", "accent"],
  defaults: props("TIDE", "", "#f66b9e", "#0b4a3d", "#fdeedb"),
  samples: [
    [0.02, "Set the word"],
    [0.2, "Send the first ring"],
    [0.4, "Fill the frame"],
    [0.5, "Pass the corners"],
    [0.75, "Keep the beat"],
    [0.98, "Return to the start"],
  ],
  cues: Array.from({ length: 6 }, (_, i) => ({ at: i / 6, sound: (i % 2 ? "clap" : "kick") as "clap" | "kick", gain: 0.4 })),
  draw(c, t, p) {
    if (!lines(c, t * 3, { A: rgb(p.paper), B: rgb(p.ink), C: rgb(p.accent) }, 1600, distance(p.title))) ground(c, p.paper)
  },
}
export default motion
