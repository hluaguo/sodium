import { type Cue, type MusicBrief, clamp } from "../shared/frame.ts"
import { baked, fbm, hash, multiply, noise, pixels, rgb, set, soft, stock } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

const wash = baked((notes: string, left: number, first: string) => {
  const tones = [first, "#c8506e", "#e0a13a"].map(rgb)
  const rows = notes.split(",").map((n) => 760 - (Number(n) - 58) * 52)
  return pixels(0.5, (x, y) => {
    let color = [255, 255, 255]
    for (const [i, row] of rows.entries()) {
      const wobble = 26 * (fbm(x / 90, y / 60 + i * 9, 3) - 0.5),
        edge = Math.min(46 - Math.abs(y - row - 18 * Math.sin(x / 210 + i) + wobble), x - left + wobble, left + 590 + 40 * noise(y / 12, i) - x)
      if (edge <= 0) continue
      const load = clamp(edge / 3) * (0.42 + 0.34 * Math.exp(-edge / 5) + 0.42 * (fbm(x / 120 + i * 5, y / 50, 3) - 0.4) + 0.1 * (hash(x, y) - 0.5))
      color = color.map((v, k) => v * (1 - load * (1 - tones[i % 3][k] / 255)))
    }
    return color
  })
})

/** Preserve exact semitone distances. A major third stays a major third
 * after a root move even when its new pitch sits outside the original scale. */
export function parallelShape(plan:MusicBrief,rootDegree:number) {
  if(!plan.motif.length)return []
  const intervals=[...new Set(plan.motif.map(d=>degrees(plan,d)-degrees(plan,plan.motif[0])))]
  const root=degrees(plan,rootDegree)
  return intervals.map(semitones=>root+semitones).filter(n=>n>=0&&n<=127)
}
export default framework({
  id:"parallel-color",name:"Parallel Color",role:"harmony",
  description:"Move a chord through the picture as one shape. Every voice travels by the same number of semitones, preserving its original color.",
  tags:["planing","parallel harmony","chord shape","harmonic color","voicing","transpose"],
  inputs:["Chord shape supplied as motif degrees","Root movement as a progression","Voice, tempo and density"],
  voices:["keys","strings","organ","brass","pad","marimba"],
  prompt:"Match repeated visual shapes with parallel harmony. Supply motif as the chord shape and progression as the changing roots. Parallel Color keeps the exact intervals of the first shape, so notes can move outside the scale. Choose a sparse voicing, and lower density when the product sound needs a longer gap.",
  defaults: { title: "Same distance, new place", subtitle: "after Debussy", paper: "#fbf9f3", ink: "#6b6660", accent: "#2d4fa8" },
  poster:.555,samples:[[.02,"Hold the spacing"],[.173,"Stack the shape"],[.355,"Rest"],[.504,"Transpose"],[.64,"Same intervals"],[.967,"Release"]],
  write(plan){
    const {bar,bars,chord}=clock(plan)
    const cues:Cue[]=[]
    if(!plan.progression.length)return cues
    for(let j=0;j<bars;j++){
      const notes=parallelShape(plan,chord((j+.01)*bar))
      for(const [i,note]of notes.entries())cues.push({at:j*bar,note,sound:"keys",length:bar*(.31+plan.density*.64),
        gain:.51/Math.sqrt(notes.length),pan:(i-(notes.length-1)/2)/notes.length,room:.26})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    c.drawImage(stock(p.paper, 5, 12), 0, 0, 1600, 900)
    for (const from of [0, 0.5]) {
      const notes = cues.filter((q) => q.at === from),
        go = clamp((t - from) / 0.3)
      if (go <= 0) continue
      const x = from ? 850 : 170,
        end = x + 40 + 600 * soft(go)
      multiply(c, () => {
        c.beginPath()
        c.moveTo(0, 0)
        for (let y = 0; y <= 900; y += 6) c.lineTo(end + 46 * (noise(y / 17, from * 9) - 0.5), y)
        c.lineTo(0, 900)
        c.clip()
        c.drawImage(wash(notes.map((q) => q.note!).join(), x, p.accent), 0, 0, 1600, 900)
      })
    }
    set(c, p.title, 172, 806, 27, p.ink, { font: "serif", italic: true })
    set(c, p.subtitle, 1430, 806, 27, p.ink, { font: "serif", italic: true, align: "right" })
  },
})
