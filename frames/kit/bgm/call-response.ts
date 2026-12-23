import { type Cue, clamp } from "../shared/frame.ts"
import { alpha, at, disc, ground, hash, pill, set, step } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Keep the first pitch fixed and invert all the intervals around it. */
export function reply(motif:readonly number[]){
  if(!motif.length)return []
  return motif.map(value=>motif[0]*2-value)
}

export default framework({
  id:"call-response",name:"Call & Response",role:"melody",
  description:"Play your phrase on one side of the picture. Invert its intervals around the opening pitch and answer from the opposite side.",
  inputs:["A short motif in scale degrees","A scale and a root per bar","Beat grid, space between phrases and voice"],
  tags:["answer","inversion","dialogue","echo","stereo","motif","phrase"],
  voices:["marimba","flute","reed","pluck","arcade","keys"],
  prompt:"Pair two actions in my film as a call and an answer. Write a short motif from the main gesture and pass its scale degrees to Call & Response. Choose a one-bar duration that fits the question, then let the next bar mirror its intervals. Keep the answer quieter if it shares a shot with speech.",
  defaults: { title: "Ada", subtitle: "Delivered", paper: "#ffffff", ink: "#17181c", accent: "#2f7cf6" },
  poster:.672,
  samples:[[.012,"Ask"],[.135,"Move up"],[.26,"Complete the phrase"],[.509,"Answer"],[.642,"Reflect the step"],[.756,"Resolve"]],
  write(plan){
    const {bar,bars,chord}=clock(plan)
    const cues:Cue[]=[]
    if(!plan.motif.length)return cues
    const response=reply(plan.motif)
    const slots=Math.max(plan.meter,plan.motif.length+1)
    for(let b=0;b<bars;b++){
      const offset=bar*b
      const row=b%2?response:plan.motif
      const root=chord(bar*(b+.01))
      for(const [j,value]of row.entries()){
        const hop=bar/slots
        cues.push({at:offset+hop*j,note:degrees(plan,value+root),length:hop*(.57+.76*plan.density),
          gain:(b%2?.63:.74)*(j===0?1:.81),sound:"marimba",pan:b%2?.58:-.58,endPan:b%2?.37:-.37,room:.21})
      }
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const half = (from: number) => clamp((t - from) / 0.42)
    const note = (x: number, y: number, right: boolean, from: number, show: number) =>
      at(c, x + (right ? 440 : 0), y + 74, 0.7 + 0.3 * show, 0, () =>
        alpha(c, show * 2, () => {
          c.translate(right ? -440 : 0, -74)
          pill(c, 0, 0, 440, 74, 37, right ? p.accent : "#eeeff3")
          const ink = right ? "#ffffff" : p.ink,
            go = half(from)
          disc(c, 38, 37, 23, right ? "#ffffff" : p.ink)
          const mark = right ? p.accent : "#ffffff"
          if (go > 0 && go < 1) for (const k of [31, 40]) pill(c, k, 28, 5, 18, 1.5, mark)
          else {
            c.fillStyle = mark
            c.fill(new Path2D("M32 26 48 37 32 48Z"))
          }
          const tones = cues.filter((q) => q.at >= from && q.at < from + 0.45)
          for (let i = 0; i < 44; i++) {
            const u = i / 44,
              tone = tones.filter((q) => (q.at - from) / 0.42 <= u).at(-1) ?? tones[0],
              age = u - (tone.at - from) / 0.42,
              h = 5 + (12 + (tone.note! - 60) * 4) * Math.exp(-age * 7) * (0.55 + 0.45 * hash(i, tone.note!)) * 1.6
            pill(c, 78 + i * 6.7, 37 - h / 2, 3.4, h, 1.7, ink + (u < go ? "ff" : "48"))
          }
          set(c, "0:0" + Math.ceil((1 - (go < 1 ? go : 0)) * 2), 418, 44, 19, ink + "b0", { align: "right" })
        }),
      )
    const answer = step(t, 0.4, 0.46)
    set(c, p.title, 800, 268, 22, p.ink, { align: "center", weight: 600 })
    note(480, 326, false, 0, 1)
    const typing = step(t, 0.12, 0.16) - step(t, 0.37, 0.4)
    alpha(c, typing, () => {
      pill(c, 1024, 436, 96, 56, 28, "#eeeff3")
      for (let i = 0; i < 3; i++) disc(c, 1052 + i * 20, 464 - 5 * Math.max(0, Math.sin(t * 60 - i)), 5.5, "#8d919c")
    })
    note(680, 430, true, 0.5, answer)
    alpha(c, step(t, 0.94, 0.98), () => set(c, p.subtitle, 1110, 534, 18, "#8d919c", { align: "right" }))
  },
})
