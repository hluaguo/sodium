import { type Cue, clamp, mix } from "../shared/frame.ts"
import { disc, ground, random, rule, set } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Reserve a pocket of silence on either side of each cut. A pad can only
 * enter in the remaining space. Break particularly long shots into breaths. */
export function breathingRoom(duration:number,cuts:readonly number[],quiet:number,maximum:number){
  const points=[...new Set([0,...cuts,duration])].sort((a,b)=>a-b)
  const result:{start:number;length:number}[]=[]
  for(let i=1;i<points.length;i++){
    const a=points[i-1]+(i===1?0:quiet)
    const b=points[i]-(i+1===points.length?0:quiet)
    const count=Math.ceil((b-a)/Math.max(.1,maximum))
    const length=(b-a)/count
    if(!count||length<.12)continue
    for(let k=0;k<count;k++)result.push({start:a+k*length,length})
  }
  return result
}
export default framework({
  id:"air-bed",name:"Air Bed",role:"texture",
  description:"Measure the quiet space between edits. Fit a slow stereo breath into each gap and pull it out of the way before the next cut.",
  inputs:["Edit times and duration","Root, scale and chord changes","Breath length and stereo seed"],
  voices:["pad","flute","strings","reed","organ"],
  tags:["duck","room","swell","air","drone","soft","negative space","ambient","chord"],
  prompt:"Leave the important product sounds clear. Pass their onsets to Air Bed as cut times. Pick a root, scale and the space you need on either side of each cut. Reduce density for wider gaps. Choose one sustained voice that suits the scene and keep it quiet.",
  defaults: { title: "Air", subtitle: "Leave every cut clear", paper: "#fbfaf6", ink: "#15130f", accent: "#15130f" },
  samples:[[.052,"Open the room"],[.195,"Breathe"],[.38,"Clear the cut"],[.58,"Open the middle"],[.75,"Leave a gap"],[.868,"Last breath"]],
  poster:.567,
  write(plan){
    const {beat,bar,chord,random}=clock(plan)
    const spans=breathingRoom(plan.duration,plan.cuts,beat*(.54-.49*plan.density),2*bar)
    return spans.map(({start,length},i):Cue=>{
      const pan=(.29+.41*random())*(i%2?-1:1)
      return {at:start,length,sound:"pad",note:degrees(plan,chord(start)),gain:.235+plan.density*.19,pan,endPan:-pan,room:.17}
    })
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const time = (u: number) => 170 + 1260 * u
    c.lineCap = "round"
    for (const [i, q] of cues.entries()) {
      const a = time(q.at),
        b = time(q.at + q.length! / 4),
        y = [470, 440, 330][i % 3],
        live = clamp((t - q.at) / (q.length! / 4)),
        swell = 0.28 + 0.72 * Math.sin(Math.PI * live)
      for (let k = -17; k <= 17; k++) {
        c.beginPath()
        c.moveTo(a, y)
        c.bezierCurveTo(mix(a, b, 0.32), y + k * 15 * swell, mix(a, b, 0.6), y + k * 11 * swell, b, y)
        c.strokeStyle = p.ink + (live > 0 && live < 1 ? "ff" : "8c")
        c.lineWidth = k % 6 ? 0.9 : 1.7
        c.stroke()
      }
    }
    for (const u of [0.375, 0.75]) {
      rule(c, time(u), 232, time(u), 262, p.ink, 1.4)
      set(c, (u * 4).toFixed(1), time(u), 220, 21, p.ink, { font: "book", italic: true, align: "center" })
    }
    rule(c, 170, 710, 1430, 710, p.ink, 0.9)
    for (let i = 0; i <= 16; i++) rule(c, time(i / 16), 710, time(i / 16), i % 4 ? 716 : 724, p.ink, 0.9)
    disc(c, time(t), 710, 5, p.ink)
    set(c, p.title, 170, 140, 40, p.ink, { font: "book", italic: true })
    set(c, p.subtitle, 170, 772, 23, p.ink, { font: "book", italic: true })
  },
})
