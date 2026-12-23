import { type Cue, TAU } from "../shared/frame.ts"
import { blend, disc, ground, rule, set, soft } from "../shared/studio.ts"
import { clock, framework } from "../shared/music.ts"

/** Use independent rational grids, meeting exactly at each bar boundary.
 * A shared hit is deliberately kept as two individually panned gestures. */
export function crossRhythm(against:number,pulses:number){
  return [against,pulses].flatMap((length,side)=>Array.from({length},(_,i)=>({time:i/length,side,index:i})))
    .sort((a,b)=>a.time-b.time||a.side-b.side)
}
export default framework({
  id:"polyrhythm",name:"Polyrhythm",role:"drums",
  description:"Drive two independent meters through the same bar. The left and right hands drift apart, then arrive together on the downbeat.",
  inputs:["Beats per bar","A second pulse count in pulses","Tempo, balance and percussion timbre"],
  voices:["conga","shaker","switch","gear","hat","snare"],
  tags:["cross rhythm","ratio","three against four","sync","meter","counterpoint","phase"],
  prompt:"Choose two repeated actions of different lengths. Set meter to the first count and pulses to the second. Use Polyrhythm to align the start and end of both cycles. Pan the responses apart and tune density for the balance of the second line. Choose tempo so the cycles meet at the reveal.",
  defaults: { title: "Four against three", subtitle: "", paper: "#14231f", ink: "#f4a261", accent: "#f1e7d0" },
  samples:[[.006,"Together"],[.128,"Left hand"],[.171,"Right hand"],[.252,"Left again"],[.336,"Right again"],[.502,"Come together"]],
  poster:.414,
  write(plan){
    const {bar,bars}=clock(plan)
    const pattern=crossRhythm(plan.meter,plan.pulses??3)
    const cues:Cue[]=[]
    for(let j=0;j<bars;j++)for(const point of pattern){
      const second=point.side>0
      cues.push({at:bar*(j+point.time),sound:"conga",pitch:second?5:-7,
        gain:(second?.31+.51*plan.density:.68)*(point.index?.79:1),
        pan:second?.56:-.56,room:.16,length:.19})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const [x, y, r, n] = [800, 450, 372, 168],
      nail = (i: number, radius = r) => [x + radius * Math.sin((i / n) * TAU), y - radius * Math.cos((i / n) * TAU)] as const,
      wound = Math.round(n * (0.25 + 0.75 * soft(t * 1.15)))
    for (let i = 0; i < wound; i++) {
      const [a, b] = nail(i * 3),
        [u, v] = nail(i * 4 + n / 2)
      rule(c, a, b, u, v, blend(p.ink, p.accent, i / n) + "", 1.3)
    }
    const bar = (t * 2) % 1
    for (let i = 0; i < n; i++) {
      const [a, b] = nail(i),
        left = i % (n / 4) === 0,
        right = i % (n / 3) === 0,
        since = (bar - i / n + 1) % 1,
        hit = (left || right) && since < 0.12 ? 1 - since / 0.12 : 0
      disc(c, a + 1, b + 2.5, 3.4, "#00000070")
      disc(c, a, b, 3 + (left || right ? 3 : 0) + hit * 13, left && right ? "#ffffff" : left ? p.ink : right ? p.accent : "#a99c7f")
    }
    const [u, v] = nail(bar * n, r + 26)
    disc(c, u, v, 5, "#ffffff")
    set(c, p.title, 56, 846, 25, p.accent, { font: "geometric" })
  },
})
