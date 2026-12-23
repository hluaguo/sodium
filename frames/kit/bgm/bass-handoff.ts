import { type Cue, clamp, mix } from "../shared/frame.ts"
import { disc, ground, noise, path, rule, set } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Minimize the first pitch jump after the edit. Keep the destination in a
 * useful register for bass and interpolate the last note into that pitch. */
export function bassTarget(note:number,previous=42){
  const possible=Array.from({length:4},(_,i)=>note%12+24+12*i).filter(n=>n>=30&&n<=54)
  return possible.reduce((a,b)=>Math.abs(previous-a)<Math.abs(previous-b)?a:b)
}

export default framework({
  id:"bass-handoff",name:"Bass Handoff",role:"bass",
  description:"Join adjacent shots with a low note that slides into the next pitch. Alternate the stereo position on each pass.",
  tags:["pitch bend","slide","handoff","legato","cut","transition","bridge","glissando"],
  inputs:["Entry times in cuts","One motif degree per shot","Root, scale and room for the glide"],
  voices:["bass","sub","organ","reed","saw"],
  prompt:"Use Bass Handoff where a moving object crosses an edit. Set a motif degree for each shot and supply the actual cut times, including the first frame. Choose the same bass timbre on both sides. Let density determine how long the pitch can travel before the cut. Use WAV to preserve the exact bend.",
  defaults: { title: "Pass it on", subtitle: "slide, don't pluck", paper: "#f6e88f", ink: "#24358c", accent: "#c4412f" },
  poster:.344,samples:[[.015,"Open the lane"],[.26,"Begin the slide"],[.377,"Change hands"],[.55,"Hold"],[.715,"Slide again"],[.81,"Carry the bass"]],
  write(plan){
    const {beat}=clock(plan)
    if(!plan.motif.length)return []
    const cuts=[...new Set([0,...plan.cuts])]
    const notes:number[]=[]
    for(let j=0;j<cuts.length;j++)notes.push(bassTarget(degrees(plan,plan.motif[j%plan.motif.length]),notes.at(-1)))
    const cues:Cue[]=[]
    for(const [j,at]of cuts.entries()){
      const length=(cuts[j+1]??plan.duration)-at
      const note=notes[j],next=notes[j+1]
      const pan=j%2?.24:-.24
      const travel=next===undefined?0:Math.min(length*.62,beat*(.23+plan.density*.74))
      cues.push({at,note,sound:"sub",length:length-travel+.009,gain:.59,pan,room:.039})
      if(travel>0)cues.push({at:at+length-travel,note,sound:"sub",length:travel,bend:next-note,gain:.47,pan,endPan:-pan,room:.061})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    for (let y = 64; y < 900; y += 46) rule(c, 0, y, 1600, y, "#7fb0c455", 1.6)
    for (const x of [172, 180]) rule(c, x, 0, x, 900, "#d9705f90", 1.8)
    const X = (u: number) => 350 + 1040 * u,
      strings = [43, 38, 33, 28],
      Y = (i: number) => 372 + i * 46
    set(c, p.title, 236, 196, 50, p.ink, { font: "hand" })
    set(c, p.subtitle, 236, 720, 28, p.ink, { font: "hand" })
    for (let i = 0; i < 4; i++) {
      path(c, Array.from({ length: 60 }, (_, k) => [240 + k * 20.4, Y(i) + 3 * (noise(k / 7, i * 9) - 0.5)] as const), p.ink + "d0", 2)
      set(c, "GDAE"[i], 204, Y(i) + 10, 26, p.ink, { font: "typewriter" })
    }
    for (const u of [0.35, 0.725]) rule(c, X(u), Y(0) - 3, X(u) + 2, Y(3) + 3, p.ink, 2.2)
    for (const q of cues) {
      if (t < q.at) continue
      const k = strings.findIndex((s) => q.note! >= s),
        fret = q.note! - strings[k],
        x = X(q.at)
      const label = (n: number, at: number) => {
        disc(c, at + 2, Y(k), 20, p.paper)
        set(c, String(n), at, Y(k) + 13, 38, p.ink, { font: "typewriter", align: "center" })
      }
      if (q.bend) {
        const go = clamp((t - q.at) / 0.075)
        rule(c, x + 6, Y(k) + 17, mix(x + 6, X(q.at + 0.075) - 12, go), Y(k) + 17 - 34 * go, p.accent, 4)
        set(c, "sl.", x + 22, Y(k) - 32, 22, p.accent, { font: "typewriter" })
        label(fret, x - 12)
      } else label(fret, x)
    }
    const now = cues.filter((q) => !q.bend && q.at <= t).at(-1)!
    const x = X(now.at),
      near = clamp((t - now.at) * 16)
    c.strokeStyle = p.accent
    c.lineWidth = 3.4
    c.lineCap = "round"
    c.beginPath()
    c.ellipse(x, Y(0), 34, 30, -0.3, 0.4, 0.4 + near * 6.7)
    c.stroke()
  },
})
