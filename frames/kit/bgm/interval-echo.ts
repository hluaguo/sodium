import { type Cue, TAU } from "../shared/frame.ts"
import { alpha, at, disc, ground, rule, set, shade } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Echoes are transposed scale degrees. Do not let a delayed attack spill
 * past the next gesture, even when the picture cuts between two beats. */
export function echoTaps(gap:number,spacing:number,limit:number){
  return Array.from({length:limit},(_,i)=>spacing*i).filter(value=>value<gap-.00001)
}
export default framework({
  id:"interval-echo",name:"Interval Echo",role:"melody",
  description:"Send one pitch across the stereo field. Each echo moves by a chosen interval and disappears before the next gesture.",
  inputs:["Gesture times","A starting degree and an answer degree","Tempo, echo density and scale"],
  voices:["pluck","glass","bell","marimba","keys","arcade","flute"],
  tags:["delay","repeat","echo","stereo","interval","steps","ricochet","ping pong"],
  prompt:"Use Interval Echo to let my action answer itself. Set the first two motif degrees to the starting note and its answer. The difference is the step between echoes. Supply cuts at real contacts and pick a tempo that leaves a little room for the tail. Use density to limit the number of repeats.",
  defaults: { title: "Range 4 s", subtitle: "Bearing", paper: "#03110a", ink: "#8dffb0", accent: "#e9fff0" },
  samples:[[.007,"Make contact"],[.065,"Answer"],[.13,"Change sides"],[.379,"Reset the echo"],[.565,"Last return"],[.767,"Start again"]],
  poster:.552,
  write(plan){
    if(!plan.motif.length)return []
    const {beat,chord}=clock(plan)
    const start=plan.motif[0],interval=(plan.motif[1]??start)-start
    const cues:Cue[]=[]
    const length=Math.round(1+5*plan.density)
    for(const [i,at]of plan.cuts.entries()){
      const gap=(plan.cuts[i+1]??plan.duration)-at
      const taps=echoTaps(gap,beat*.5,length)
      for(const [j,time]of taps.entries()){
        const side=(j+i)%2?1:-1
        cues.push({at:at+time,note:degrees(plan,chord(at)+start+interval*j),length:Math.min(gap-time,beat*1.24),
          sound:"glass",gain:.65*.64**j,pan:side*.68,endPan:side*.23,room:.27})
      }
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const [x, y, r] = [800, 450, 396]
    c.strokeStyle = p.ink + "3a"
    c.lineWidth = 1.4
    for (let k = 1; k <= 4; k++) {
      c.beginPath()
      c.arc(x, y, (r * k) / 4, 0, TAU)
      c.stroke()
    }
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU,
        s = Math.sin(a),
        k = -Math.cos(a)
      rule(c, x + r * s, y + r * k, x + (r + (i % 6 ? 7 : 15)) * s, y + (r + (i % 6 ? 7 : 15)) * k, p.ink + "90", 1.4)
      if (i % 6 === 0) set(c, String(i * 5).padStart(3, "0"), x + (r + 36) * s, y + (r + 34) * k + 7, 21, p.ink + "a0", { font: "teletext", align: "center" })
      if (i % 18 === 0) rule(c, x, y, x + r * s, y + r * k, p.ink + "2c", 1.2)
    }
    const angle = t * TAU
    const glow = c.createConicGradient(angle - Math.PI / 2, x, y)
    glow.addColorStop(0, p.ink + "00")
    glow.addColorStop(0.72, p.ink + "00")
    glow.addColorStop(1, p.ink + "58")
    disc(c, x, y, r, glow)
    rule(c, x, y, x + r * Math.sin(angle), y - r * Math.cos(angle), p.accent, 2.4)
    for (const q of cues) {
      const since = (t - q.at + 1) % 1,
        a = q.at * TAU,
        d = r * (0.28 + (q.note! - 60) * 0.058),
        level = Math.exp(-since * 3.4) * (0.35 + q.gain!)
      at(c, x + d * Math.sin(a), y - d * Math.cos(a), 1, a, () =>
        alpha(c, level * 1.4, () =>
          shade(c, p.ink, 26, 0, () => {
            c.fillStyle = since < 0.05 ? p.accent : p.ink
            c.beginPath()
            c.ellipse(0, 0, 12 + 26 * q.gain!, 4 + 9 * q.gain!, 0, 0, TAU)
            c.fill()
          }),
        ),
      )
    }
    set(c, p.title.toUpperCase(), 60, 842, 30, p.ink + "c0", { font: "teletext" })
    set(c, p.subtitle.toUpperCase() + " " + String(Math.floor(t * 360)).padStart(3, "0"), 1540, 842, 30, p.ink + "c0", { font: "teletext", align: "right" })
  },
})
