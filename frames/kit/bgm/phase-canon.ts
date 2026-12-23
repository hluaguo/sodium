import { type Cue } from "../shared/frame.ts"
import { ground, multiply, set } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Let the answer fall behind by one subdivision over the requested number
 * of bars. Neither line has to be re-quantized when the tempo changes. */
export function phases(beat:number,meter:number,cycle:number){
  const step=beat/2
  return [step,step*(1+1/(2*meter*Math.max(1,cycle)))]
}
export default framework({
  id:"phase-canon",name:"Phase Canon",role:"melody",
  description:"Play the same motif on two slightly different clocks. The second gradually falls behind until the two parts make a new pattern.",
  tags:["canon","phase","polymeter","drift","repetition","double","clock"],
  inputs:["A short repeating motif","Bars per subdivision of drift in pulses","Density and stereo voice"],
  voices:["marimba","keys","pluck","bell","arcade","flute"],
  prompt:"Give Phase Canon a motif from a repeating product action. Start with two copies in unison and set pulses to the number of bars the second copy should take to drift one eighth note behind. Choose a crisp sound and use density to bring in the second voice gradually.",
  defaults: { title: "One", subtitle: "Two", paper: "#f6f2e8", ink: "#1f4bd8", accent: "#ff5a3a" },
  samples:[[.006,"Start together"],[.139,"Separate"],[.273,"Hear the delay"],[.501,"Halfway"],[.764,"Widen the gap"],[.937,"Offset the loop"]],
  poster:.687,
  write(plan){
    const {beat}=clock(plan)
    const steps=phases(beat,plan.meter,plan.pulses??3)
    const cues:Cue[]=[]
    if(!plan.motif.length)return cues
    for(const [j,step]of steps.entries()){
      for(let i=0;i*step<plan.duration;i++){
        const note=degrees(plan,plan.motif[i%plan.motif.length])
        cues.push({at:i*step,note,sound:"marimba",length:step*1.36,pan:j?.69:-.69,room:.14,
          gain:j?.18+.34*plan.density:.43})
      }
    }
    return cues.sort((a,b)=>a.at-b.at)
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const scroll = t * 900
    const comb = (from: number, stretch: number, color: string, y: number, dir: number) => {
      const notes = cues.filter((_, i) => i % 2 === from)
      c.fillStyle = color
      for (let i = -1; i < 58; i++) {
        const x = 30 * i * stretch - ((scroll * stretch) % (90 * stretch)) + 60,
          note = notes[((i % 3) + 3) % 3].note!
        const h = 300 + (note - 60) * 62
        c.fillRect(x, dir > 0 ? y : y - h, 15, h)
      }
    }
    multiply(c, () => {
      comb(0, 1, p.ink, 900 - 120, -1)
      comb(1, 1 + 0.02 + 0.045 * t, p.accent, 120, 1)
    })
    set(c, p.title, 34, 858, 40, p.ink, { font: "geometric", weight: 600 })
    set(c, p.subtitle, 34, 78, 40, p.accent, { font: "geometric", weight: 600 })
  },
})
