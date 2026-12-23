import { type Cue, type MusicBrief, TAU, mix } from "../shared/frame.ts"
import { alpha, rule, set, soft, stock } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Invert each chord above a common register. Score every candidate by how
 * far its individual voices have to move. Keep the voices in height order. */
export function leading(plan:MusicBrief,root:number,previous:readonly number[]){
  const size=plan.scale.length
  const values=[root,root+2,root+4].map(d=>degrees(plan,d))
  const base=Math.min(84,Math.max(44,plan.root))
  const targets=previous.length?previous:[base,base+4,base+7]
  let best:number[]=[],cost=Infinity
  for(let i=0;i<3;i++){
    const keys=[values[i],values[(i+1)%3],values[(i+2)%3]]
    keys[0]=base+((keys[0]-base)%12+12)%12
    for(let j=1;j<3;j++)keys[j]=keys[j-1]+((keys[j]-keys[j-1]-1)%12+12)%12+1
    for(const shift of [-24,-12,0,12]){
      const row=keys.map(x=>x+shift)
      const movement=row.reduce((s,n,k)=>s+(n-targets[k])**2,0)
      const center=(row[1]-base-4)**2
      const penalty=movement+.09*center+(size>2?Math.max(0,row[2]-row[0]-12)**2:0)
      if(penalty<cost){best=row;cost=penalty}
    }
  }
  return best
}

export default framework({
  id:"close-voices",name:"Close Voices",role:"harmony",
  description:"Find the closest inversion of each three-note chord. Hold common notes and move the other voices by the shortest route.",
  tags:["voice leading","voicing","legato","chords","inversion","common tones","harmony"],
  inputs:["Tonic and the scale’s semitone offsets","One root degree for each bar","Tempo and chord duration"],
  voices:["strings","keys","pad","organ","reed"],
  prompt:"Use Close Voices for a continuous material or lighting change. Compose a progression in scale degrees with one root per bar. Let the rule minimize individual jumps, and choose a sustained voice so shared notes can carry across a cut. Use density to set the length of each chord.",
  defaults: { title: "Nearest Way", subtitle: "Common Metre", paper: "#f1e9d4", ink: "#1c1713", accent: "#b23a24" },
  poster:.566,samples:[[.017,"Stack three notes"],[.21,"Hold"],[.411,"Find the inversion"],[.5,"Change chord"],[.588,"Keep common notes"],[.96,"Release"]],
  write(plan){
    if(!plan.progression.length)return []
    const {bar,bars,chord}=clock(plan)
    let previous:number[]=[]
    const cues:Cue[]=[]
    const recent:Cue[]=[]
    for(let i=0;i<bars;i++){
      const next=leading(plan,chord((i+.02)*bar),previous)
      for(const [j,note]of next.entries()){
        const at=i*bar
        const length=Math.min(plan.duration-at,bar*(.51+.48*plan.density))
        if(previous[j]===note&&plan.density>.45){
          recent[j].length=at+length-recent[j].at
          continue
        }
        const cue:Cue={at,note,sound:"strings",length,pan:(j-1)*.43,gain:.345,room:.31}
        cues.push(cue);recent[j]=cue
      }
      previous=next
    }
    return cues
  },
  diagram(c, t, p, cues) {
    c.drawImage(stock(p.paper, 12, 8), 0, 0, 1600, 900)
    const gap = 15,
      staff = (v: number) => 640 - v * 165,
      X = [600, 1030],
      later = soft((t - 0.42) / 0.1)
    set(c, p.title.toUpperCase(), 800, 172, 42, p.ink, { font: "times", weight: 700, track: 5, align: "center" })
    set(c, p.subtitle, 320, 218, 23, p.ink, { font: "times", italic: true })
    set(c, "Harmonia Rustica, 1844", 1280, 218, 23, p.ink, { font: "times", italic: true, align: "right" })
    const shape = (degree: number, x: number, y: number) => {
      c.beginPath()
      if (degree === 0 || degree === 5) {
        c.moveTo(x - 17, y - 13)
        c.lineTo(x + 17, y - 13)
        c.lineTo(x + 17, y + 13)
        c.closePath()
      } else if (degree === 7) c.ellipse(x, y, 18, 13, -0.3, 0, TAU)
      else if (degree === 4 || degree === 9) c.rect(x - 16, y - 12, 32, 24)
      else {
        c.moveTo(x, y - 16)
        c.lineTo(x + 18, y)
        c.lineTo(x, y + 16)
        c.lineTo(x - 18, y)
        c.closePath()
      }
      c.lineWidth = 4
      c.strokeStyle = p.ink
      c.stroke()
    }
    const first = cues.filter((q) => q.at === 0).map((q) => q.note!),
      moved = cues.filter((q) => q.at > 0).map((q) => q.note!),
      second = first.map((n, i) => (i ? (moved[i - 1] ?? n) : n)),
      degrees7 = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]
    for (let v = 0; v < 3; v++) {
      for (let i = 0; i < 5; i++) rule(c, 320, staff(v) + i * gap, 1280, staff(v) + i * gap, p.ink, 1.5)
      for (const x of [815, 1280]) rule(c, x, staff(v), x, staff(v) + 4 * gap, p.ink, x === 815 ? 2 : 6)
      set(c, ["Bass", "Tenor", "Treble"][v], 300, staff(v) + 38, 22, p.ink, { font: "times", italic: true, align: "right" })
      const pitch = (n: number) => staff(v) + 4 * gap - degrees7[(((n - 60) % 12) + 12) % 12] * (gap / 2)
      const [a, b] = [pitch(first[v]), pitch(second[v])]
      shape(first[v] % 12, X[0], a)
      if (later > 0) {
        c.strokeStyle = p.accent
        c.lineWidth = 2.6
        c.setLineDash([])
        c.beginPath()
        c.moveTo(X[0] + 36, a)
        c.lineTo(mix(X[0] + 36, X[1] - 36, later), mix(a, b, later))
        c.stroke()
      }
      alpha(c, (later - 0.8) * 5, () => {
        shape(second[v] % 12, X[1], b)
        set(c, second[v] === first[v] ? "stay" : "up " + ["", "a half step", "a whole step"][second[v] - first[v]], 1070, staff(v) - 16, 21, p.accent, { font: "times", italic: true })
      })
    }
    rule(c, 320, staff(2), 320, staff(0) + 4 * gap, p.ink, 4)
  },
})
