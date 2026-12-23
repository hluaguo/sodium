import { type Cue, TAU } from "../shared/frame.ts"
import { disc, ground, path, rule, set } from "../shared/studio.ts"
import { clock, framework } from "../shared/music.ts"

/** Distribute a fixed number of attacks across equal subdivisions. Rotating
 * the origin changes the downbeat without moving any picture edits. */
export function pulse(steps:number,hits:number,rotation=0) {
  const n=Math.max(1,Math.round(steps))
  const k=Math.min(n,Math.max(0,Math.round(hits)))
  return Array.from({length:n},(_,i)=>((((i-rotation)*k)%n)+n)%n<k)
}

export default framework({
  id:"euclidean-pulse",name:"Euclidean Pulse",role:"drums",
  tags:["circular","rhythm","repetition","percussion","meter","subdivision"],
  description:"Space a chosen number of hits as evenly as possible across a bar. Rotate the pattern to change which motion gets the downbeat.",
  inputs:["Meter and tempo","Hit density from zero to one","Rotation seed and percussion voice"],
  voices:["conga","kick","shaker","hat","clap"],
  prompt:"Generate one rhythmic part with Euclidean Pulse. Count the repeating gestures in the shot. Set meter and bpm so a bar spans that group. Use density for the number of attacks across four subdivisions per beat. Use the seed to rotate the accents away from the loudest product sound. Keep the other parts open.",
  defaults: { title: "Fig. 9", subtitle: "Nine strokes in sixteen, spaced as evenly as sixteen allows.", paper: "#fffdf7", ink: "#16140f", accent: "#c22f23" },
  poster:.39,
  samples:[[.01,"Set the clock"],[.12,"Split the beat"],[.254,"Space the hits"],[.372,"Count the rests"],[.51,"Repeat"],[.936,"Close the cycle"]],
  write(plan){
    const {beat,bars,bar}=clock(plan)
    const n=plan.meter*4
    const active=pulse(n,Math.round(n*plan.density),plan.seed-1)
    const cues:Cue[]=[]
    for(let b=0;b<bars;b++)for(let i=0;i<n;i++){
      if(!active[i])continue
      cues.push({at:b*bar+i*beat/4,sound:"conga",pitch:i%4?3:-1,gain:i%4?.49:.82,pan:Math.sin(i*TAU/n)*.28,room:.17})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const [x, y, r, n] = [800, 400, 226, 16],
      now = (t * 2) % 1,
      point = (i: number, radius = r) => [x + radius * Math.sin((i / n) * TAU), y - radius * Math.cos((i / n) * TAU)] as const,
      hits = Array.from({ length: n }, (_, i) => i).filter((i) => cues.some((q) => Math.abs(q.at - i / 32) < 1e-6))
    c.strokeStyle = p.ink
    c.lineWidth = 1.6
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.stroke()
    path(c, [...hits, hits[0]].map((i) => point(i)), p.ink, 1.6)
    for (let i = 0; i < n; i++) {
      const [a, b] = point(i),
        on = hits.includes(i),
        since = (now - i / n + 1) % 1
      disc(c, a, b, 9, p.ink)
      if (!on) disc(c, a, b, 7.2, p.paper)
      if (on && since < 0.1) {
        c.strokeStyle = p.accent
        c.lineWidth = 2.4
        c.beginPath()
        c.arc(a, b, 12 + since * 220, 0, TAU)
        c.stroke()
        disc(c, a, b, 10, p.accent)
      }
      const [u, v] = point(i, r + 40)
      set(c, String(i), u, v + 7, 22, p.ink, { font: "times", italic: true, align: "center" })
    }
    const [u, v] = point(now * n, r - 24)
    rule(c, x, y, u, v, p.accent, 2)
    disc(c, x, y, 4, p.accent)
    set(c, p.title + ".", 800 - 12, 760, 25, p.ink, { font: "times", weight: 700, align: "right" })
    set(c, p.subtitle.split(", ")[0] + ",", 800, 760, 25, p.ink, { font: "times" })
    set(c, p.subtitle.split(", ").slice(1).join(", "), 800, 794, 25, p.ink, { font: "times" })
  },
})
