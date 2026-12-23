import { type Cue, TAU, mix } from "../shared/frame.ts"
import { clipped, disc, ground, noise, path, pill, set, shade, stock } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Index into thirds, including negative indices and octave extensions. */
export function chordStep(index:number,scaleSize:number){
  return [0,2,4][((index%3)+3)%3]+Math.floor(index/3)*scaleSize
}
export default framework({
  id:"broken-chords",name:"Broken Chords",role:"harmony",
  description:"Read a motif as positions inside a chord. Walk the notes one at a time, then carry the same picking pattern to the next root.",
  tags:["arpeggio","picking","triplet","sequence","harp","steps","pluck","pattern"],
  inputs:["Picking order as zero-based chord positions","Progression and scale","Note density and beats per bar"],
  voices:["pluck","keys","marimba","organ","arcade","bell"],
  prompt:"Turn a stepped reveal into Broken Chords. Set the progression to the root degree of each bar. Write motif as the order to visit the chord’s root, third and fifth using 0, 1 and 2. Add 3 for the octave or a negative index below. Let density set the picking rate.",
  defaults: { title: "Broken Chords", subtitle: "Hand played, 1911", paper: "#dcc698", ink: "#3a2a1a", accent: "#a33524" },
  poster:.632,samples:[[.006,"Root"],[.088,"Third"],[.171,"Fifth"],[.504,"New chord"],[.595,"Keep the shape"],[.938,"Let it ring"]],
  write(plan){
    const {bar,bars,chord}=clock(plan)
    const count=Math.max(1,Math.round(plan.meter*(.5+plan.density*2)))
    const cues:Cue[]=[]
    if(!plan.motif.length||!plan.progression.length)return cues
    for(let b=0;b<bars;b++)for(let j=0;j<count;j++){
      const at=bar*(b+j/count)
      const x=plan.motif[j%plan.motif.length]
      const note=degrees(plan,chord(at+1e-6)+chordStep(x,plan.scale.length))
      cues.push({at,note,sound:"pluck",gain:j===0?.77:.54,length:Math.min(bar/count*2.22,1.24),pan:.364*Math.sin(TAU*j/count),room:.227})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, "#1d110b")
    const [L, R, bar, speed] = [330, 1270, 560, 1180],
      key = (n: number) => mix(L + 90, R - 90, (n - 48) / 36)
    clipped(c, L, 0, R - L, 900, 0, () => c.drawImage(stock(p.paper, 14, 8), 0, 0, 1600, 900))
    for (let y = ((t * speed) % 26) - 26; y < 900; y += 26) {
      disc(c, L + 19, y, 4.5, "#1d110b")
      disc(c, R - 19, y, 4.5, "#1d110b")
    }
    for (const loop of [-1, 0, 1]) {
      const shift = bar + (t - loop) * speed
      path(c, Array.from({ length: 60 }, (_, k) => [mix(L + 90, R - 90, 0.12 + 0.2 * noise(k / 8, 4) + 0.1 * Math.sin((k / 60) * TAU)), shift - (k / 59) * speed] as const), p.accent + "90", 2)
      for (const q of cues) {
        const y = shift - q.at * speed
        for (let k = 0; k < 7; k++) pill(c, key(q.note!) - 7, y - 14 - k * 14, 14, 11, 5, "#1d110b")
        for (let k = 0; k < (q.gain! > 0.7 ? 11 : 0); k++) pill(c, key(q.note! - 12) - 7, y - 14 - k * 14, 14, 11, 5, "#1d110b")
      }
      set(c, p.title, 1060, shift + 40, 40, p.ink, { font: "fell", align: "center" })
      set(c, p.subtitle, 1060, shift + 74, 23, p.ink, { font: "fell", italic: true, align: "center" })
    }
    const brass = c.createLinearGradient(0, bar - 22, 0, bar + 22)
    brass.addColorStop(0, "#7d5a1f")
    brass.addColorStop(0.3, "#f4dc92")
    brass.addColorStop(0.55, "#c79b3f")
    brass.addColorStop(1, "#6b4a17")
    shade(c, "#00000080", 16, 7, () => pill(c, L - 60, bar - 21, R - L + 120, 42, 3, brass))
    for (let n = 48; n <= 84; n++) {
      const on = cues.some((q) => q.note === n && t >= q.at && t < q.at + 0.085)
      pill(c, key(n) - 5, bar - 6, 10, 12, 2, on ? "#fff3c4" : "#2b1b0a")
    }
  },
})
