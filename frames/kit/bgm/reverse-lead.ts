import { type Cue, TAU, mix } from "../shared/frame.ts"
import { at, disc, ground, pill, set } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Time the end of a cue, leaving a clean attack for the visual change. */
export function pickup(cut:number,previous:number,goal:number,margin=.012){
  const length=Math.max(0,Math.min(goal,cut-previous-margin))
  return {at:cut-margin-length,length}
}
export default framework({
  id:"reverse-lead",name:"Reverse Lead",role:"texture",
  description:"Turn a pluck, bell or key backwards. Its loudest edge arrives just before an edit, making room for the next impact.",
  inputs:["Target cut times","A degree for each pickup","Tempo and a naturally decaying voice"],
  voices:["keys","pluck","bell","marimba","glass","fuzz"],
  tags:["reverse","pick up","swell","upbeat","lead in","rewind","anticipation"],
  prompt:"Choose the reveals that need anticipation and supply their exact cut times. Use Reverse Lead with a bell or pluck and a short original motif. Density controls the run-up, capped by the space since the previous cut. The sound is reversed in the WAV renderer. Use the MIDI file as a timing guide when rebuilding it in a DAW.",
  defaults: { title: "Rewind", subtitle: "into the cut", paper: "#e07a2f", ink: "#3d1f14", accent: "#f5e2bd" },
  samples:[[.063,"Mark the landing"],[.174,"Start a pickup"],[.325,"Build energy"],[.375,"Cut"],[.633,"Reverse again"],[.749,"Leave the edge"]],
  poster:.33,
  write(plan){
    const {beat,chord}=clock(plan)
    const cues:Cue[]=[]
    if(!plan.motif.length)return cues
    for(const [i,cut]of plan.cuts.entries()){
      const {at,length}=pickup(cut,plan.cuts[i-1]??0,beat*(.64+2.34*plan.density))
      if(length<.047)continue
      const degree=plan.motif[cues.length%plan.motif.length]
      const note=degrees(plan,chord(cut)+degree)
      cues.push({at:Math.max(0,at),note,length,sound:"keys",reverse:true,gain:.675,room:.12,pan:i%2?-.62:.62,endPan:0})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const cuts = [0, 0.375, 0.75, 1.125],
      k = cuts.filter((u) => u <= t).length - 1,
      u = (t - cuts[k]) / 0.375,
      spin = -(k + u ** 2.6) * TAU * 1.5
    for (const [i, color] of ["#8e2f1c", "#c94f24", "#efb04a", p.accent].entries()) {
      c.strokeStyle = color
      c.lineWidth = 34
      c.beginPath()
      c.moveTo(1130 - 330 - (3 - i) * 34, 900)
      c.arc(1130, 420, 330 + (3 - i) * 34, Math.PI, 0)
      c.lineTo(1130 + 330 + (3 - i) * 34, 900)
      c.stroke()
    }
    const reel = (x: number, y: number, tape: number, phase: number) => {
      disc(c, x, y, 288, p.ink)
      disc(c, x, y, 276, p.accent)
      disc(c, x, y, tape, p.ink)
      at(c, x, y, 1, spin * phase, () => {
        for (let i = 0; i < 3; i++) {
          c.rotate(TAU / 3)
          c.beginPath()
          c.arc(0, 0, 238, -0.72, 0.72)
          c.arc(0, 0, 104, 0.5, -0.5, true)
          c.closePath()
          c.fillStyle = p.paper
          c.fill()
          c.save()
          c.clip()
          disc(c, 0, 0, tape, p.ink)
          c.restore()
        }
        disc(c, 0, 0, 62, p.accent)
        disc(c, 0, 0, 30, p.ink)
        for (let i = 0; i < 3; i++) {
          c.rotate(TAU / 3)
          pill(c, -5, -46, 10, 22, 2, p.ink)
        }
      })
    }
    c.strokeStyle = p.ink
    c.lineWidth = 7
    c.beginPath()
    c.moveTo(452 - 276, 440)
    c.lineTo(560, 846)
    c.lineTo(1040, 846)
    c.lineTo(1130 + 276, 440)
    c.stroke()
    reel(452, 420, mix(150, 212, t), 1)
    reel(1130, 420, mix(212, 150, t), 0.92)
    for (const x of [560, 1040]) disc(c, x, 834, 20, p.accent)
    pill(c, 738, 806, 124, 76, 12, p.ink)
    if (u < 0.12 && k) pill(c, 738, 806, 124, 76, 12, "#ffffff")
    set(c, p.title, 62, 116, 66, p.ink, { font: "geometric", weight: 700 })
  },
})
