import { type Cue, type MusicBrief, clamp } from "../shared/frame.ts"
import { at, disc, ground, measure, rule, set } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Choose the closest octave of the next scale degree. When both bars have
 * the same root, a short neighbour excursion keeps the final approach alive. */
export function rootWalk(plan:MusicBrief,bar:number,count:number){
  const {chord,bar:span}=clock(plan)
  const here=chord(bar*span),there=chord((bar+1)*span)
  const scale=plan.scale.length
  const delta=there-here-Math.round((there-here)/scale)*scale
  return Array.from({length:count},(_,i)=>{
    const u=i/count
    const step=delta===0?Math.round(Math.sin(u*Math.PI)*Math.min(2,count-1)):
      i===count-1&&count>1?delta-Math.sign(delta):Math.trunc(u*delta)
    return degrees(plan,here+step-scale)
  })
}


export default framework({
  id:"walking-root",name:"Walking Root",role:"bass",
  description:"Walk from this chord’s root to the next in scale steps. Thin the attacks to leave the start of every bar easy to hear.",
  tags:["walking bass","approach","bar","stride","footstep","root","bassline"],
  inputs:["Root and scale","Chord roots as scale degrees, one per bar","Beats per bar and step density"],
  voices:["bass","sub","pluck","marimba","keys"],
  prompt:"Use Walking Root on the repeating motion in my film. Supply the chord roots as scale degrees and choose a meter that matches one cycle. Set density to choose how many steps happen in each bar. Keep the low end underneath the product sounds and listen for a clear landing at the next chord.",
  defaults: { title: "The Walking Bass", subtitle: "Six steps, and turn", paper: "#f7efdf", ink: "#1f2f55", accent: "#cf4730" },
  poster:.533,
  samples:[[.01,"Plant the root"],[.18,"Left"],[.34,"Approach"],[.5,"New root"],[.696,"Right"],[.884,"Walk back"]],
  write(plan){
    const {bar,bars}=clock(plan)
    const count=Math.round(plan.density*(plan.meter-1))+1
    const cues:Cue[]=[]
    for(let i=0;i<bars;i++){
      const row=rootWalk(plan,i,count)
      for(const [j,key]of row.entries()){
        let note=key
        while(note<32)note+=12
        while(note>54)note-=12
        cues.push({at:bar*(i+j/count),note,sound:"bass",length:bar/count*(j===0?.87:.68),gain:j===0?.78:.54,room:.087})
      }
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const spot = (q: Cue, i: number) => [250 + q.at * 1270, 600 - (q.note! - 48) * 58 + (i % 2 ? 58 : -26)] as const
    const now = cues.filter((q) => q.at <= t).length - 1
    c.setLineDash([3, 11])
    c.lineCap = "round"
    for (let i = 1; i <= now; i++) {
      const [a, b] = spot(cues[i - 1], i - 1),
        [u, v] = spot(cues[i], i)
      c.strokeStyle = p.ink
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(a + 70, b)
      c.quadraticCurveTo((a + u) / 2 + 10, (b + v) / 2 - 40, u - 84, v)
      c.stroke()
    }
    c.setLineDash([])
    for (const [i, q] of cues.entries()) {
      const [x, y] = spot(q, i),
        placed = clamp((t - q.at) / 0.03),
        left = i % 2 === 0,
        color = i === now ? p.accent : p.ink
      at(c, x, y, 1.05 + 0.25 * (1 - placed), left ? -0.1 : 0.1, () => {
        c.scale(1, left ? 1 : -1)
        const sole = new Path2D("M-8-17C16-27 50-31 68-20 83-11 82 12 66 20 46 29 20 16-6 15-18 14-20-12-8-17Z"),
          heel = new Path2D("M-30-15C-44-19-68-17-72-3-75 12-60 19-46 18-36 17-28 14-28 0Z")
        for (const part of [sole, heel]) {
          c.lineWidth = 2.6
          c.strokeStyle = p.ink + (placed ? "00" : "50")
          c.stroke(part)
          c.fillStyle = color
          if (placed) c.fill(part)
        }
      })
      if (placed) {
        disc(c, x - 6, y + (left ? -64 : 64), 17, p.paper)
        set(c, String(i + 1), x - 6, y + (left ? -56 : 72), 26, color, { font: "geometric", weight: 600, align: "center" })
      }
    }
    set(c, p.title.toUpperCase(), 180, 172, 44, p.ink, { font: "geometric", weight: 600, track: 7 })
    rule(c, 180, 200, 180 + measure(c, p.title.toUpperCase(), 44, { font: "geometric", weight: 600, track: 7 }) - 7, 200, p.accent, 4)
    set(c, p.subtitle, 180, 786, 28, p.ink, { font: "geometric" })
  },
})
