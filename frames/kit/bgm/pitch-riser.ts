import { type Cue, type MusicBrief } from "../shared/frame.ts"
import { clipped, ground, rule, set } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Pick the nearest strictly higher destination of the requested degree.
 * The span is independent of tempo. One-note motifs rise an octave. */
export function riseInterval(plan:MusicBrief,first:number,last:number){
  const note=degrees(plan,first)
  let target=degrees(plan,last)
  while(target<=note)target+=12
  return {note,bend:Math.min(target-note,24,127-note)}
}
export default framework({
  id:"pitch-riser",name:"Pitch Riser",role:"texture",
  description:"Glide from one degree to a higher one and stop at a marked reveal. The pitch changes continuously, even if the length of the shot changes.",
  tags:["pitch","riser","glide","crescendo","anticipation","bend","transition","filter"],
  inputs:["Reveal times","Two scale degrees for the sweep","Duration from tempo and density"],
  voices:["saw","pad","strings","flute","brass","sub"],
  prompt:"Set one cut at each reveal worth anticipating. Choose a starting and ending scale degree with the first two motif entries. Use Pitch Riser to reach the upper degree exactly at the contact, and set density to change the run-up. Keep this part isolated so a sound designer can replace its instrument.",
  defaults: { title: "46 strings", subtitle: "arrive together", paper: "#fffaf0", ink: "#20222a", accent: "#ee9a5c" },
  samples:[[.011,"Set the destination"],[.156,"Engage"],[.294,"Climb"],[.376,"Peak"],[.584,"Next slope"],[.745,"Arrive"]],
  poster:.316,
  write(plan){
    const {beat,chord}=clock(plan)
    const first=plan.motif[0]??0
    const cues:Cue[]=[]
    for(const [i,cut]of plan.cuts.entries()){
      const length=Math.min(cut-(plan.cuts[i-1]??0),beat*(.45+3.125*plan.density))
      if(length<.091)continue
      const root=chord(cut)
      const {note,bend}=riseInterval(plan,root+first,root+(plan.motif[1]??first))
      if(!bend)continue
      cues.push({at:cut-length,length,note,bend,sound:"saw",gain:.45,pan:i%2?-.53:.53,endPan:0,room:.17})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    for (let i = 0; i <= 160; i++) rule(c, i * 10, 0, i * 10, 900, p.accent + (i % 10 ? "2e" : i % 50 ? "62" : "a8"), 1)
    for (let i = 0; i <= 90; i++) rule(c, 0, i * 10, 1600, i * 10, p.accent + (i % 10 ? "2e" : i % 50 ? "62" : "a8"), 1)
    const X = (u: number) => 100 + 1400 * u
    clipped(c, 0, 0, X(t), 900, 0, () => {
      for (const [k, q] of cues.entries()) {
        const a = X(q.at),
          b = X(q.at + q.length! / 4),
          top = 640 - (q.note! + q.bend! - 60) * 48
        for (let j = 0; j < 46; j++) {
          rule(c, a + (k ? j * 5 : 0), (k ? 700 : 780) - j * 9, b, top - j * 1.2, p.ink, 1.05)
        }
      }
    })
    for (const u of [0.375, 0.75]) {
      rule(c, X(u), 80, X(u), 830, p.ink, 1.6)
      set(c, (u * 4).toFixed(1) + '"', X(u) + 10, 104, 26, p.ink, { font: "hand" })
    }
    set(c, p.title, 122, 846, 27, p.ink, { font: "hand" })
    set(c, p.subtitle, X(0.75) + 24, 846, 27, p.ink, { font: "hand" })
  },
})
