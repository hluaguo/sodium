import { type Cue, type MusicBrief, TAU } from "../shared/frame.ts"
import { noise, path, rule, set, stock } from "../shared/studio.ts"
import { clock, degrees, framework } from "../shared/music.ts"

/** Fold a single degree into a repeatable bass register. The chords above
 * this pedal can change independently, even through a key change. */
export function pedal(plan:MusicBrief){
  let key=degrees(plan,plan.motif[0]??0)
  while(key>46)key-=12
  while(key<30)key+=12
  return key
}
export default framework({
  id:"pedal-point",name:"Pedal Point",role:"bass",
  description:"Hold a fixed bass note through changing chords. Release it just before each edit, then let the same pitch return on the other side.",
  tags:["drone","sustain","pedal","root","bass","tonic","tension","continuity"],
  inputs:["A fixed degree at the start of the motif","Cut times","Tempo and release space"],
  voices:["sub","bass","organ","pad","strings"],
  prompt:"Give the film a single bass note that links changing shots. Use Pedal Point, choose the held scale degree with the first member of the motif, and supply the picture edits. Adjust density to leave a small breath before the next attack. Keep the progression free to move above the pedal.",
  defaults: { title: "Organo pleno", subtitle: "Pedale sempre", paper: "#e5d3ac", ink: "#3a2310", accent: "#7b2d1a" },
  samples:[[.01,"Set the pedal"],[.154,"Hold the tone"],[.353,"Release"],[.383,"Same note"],[.745,"Make space"],[.771,"Return"]],
  poster:.51,
  write(plan){
    const {beat}=clock(plan)
    const events=[...new Set([0,...plan.cuts,plan.duration])]
    const note=pedal(plan)
    const line:Cue[]=[]
    for(let j=1;j<events.length;j++){
      const at=events[j-1],gap=events[j]-at
      const length=gap-Math.min(gap*.43,beat*(.49-.445*plan.density))
      if(length<.055)continue
      line.push({at,note,sound:"sub",length,gain:.61,room:.029})
    }
    return line
  },
  diagram(c, t, p, cues) {
    c.drawImage(stock(p.paper, 34, 11), 0, 0, 1600, 900)
    const gap = 17,
      tops = [150, 312, 520, 682]
    c.lineCap = "round"
    for (const [j, top] of tops.entries()) {
      for (let i = 0; i < 5; i++)
        path(c, Array.from({ length: 70 }, (_, k) => [150 + k * 19, top + i * gap + 4 * (noise(k / 11, i * 0.2 + j * 7) - 0.5)] as const), p.ink + "b0", 1.7)
      if (j % 2 === 0) rule(c, 146, top - 4, 144, top + 162 + 4 * gap + 6, p.ink, 5)
    }
    const X = (u: number) => 270 + ((u * 2) % 1) * 1150,
      row = (u: number) => (u < 0.5 ? 0 : 2)
    const head = (x: number, y: number) => {
      c.beginPath()
      c.ellipse(x, y, 11.5, 8, -0.45, 0, TAU)
      c.fillStyle = p.ink
      c.fill()
    }
    for (let g = 0; g < 8; g++) {
      if (t < g / 8) break
      const base = [0, 2, 3, 1, 4, 2, 1, 0][g],
        top = tops[row(g / 8)],
        shown = Math.min(4, Math.floor((t - g / 8) * 32) + 1),
        notes = Array.from({ length: shown }, (_, k) => [X(g / 8 + k / 32), top + 4 * gap - (base + [1, 3, 5, 3][k]) * (gap / 2)] as const)
      for (const [x, y] of notes) {
        head(x, y)
        rule(c, x + 10, y - 3, x + 13, top - 24, p.ink, 2.4)
      }
      if (shown > 1)
        for (const drop of [0, 13]) {
          c.beginPath()
          c.moveTo(notes[0][0] + 13, top - 24 + drop)
          c.quadraticCurveTo((notes[0][0] + notes.at(-1)![0]) / 2, top - 40 + drop, notes.at(-1)![0] + 13, top - 22 + drop)
          c.strokeStyle = p.ink
          c.lineWidth = 7
          c.stroke()
        }
    }
    for (const q of cues) {
      if (t < q.at) continue
      const end = Math.min(t, q.at + q.length! / 4)
      for (const [a, b] of [[q.at, Math.min(end, 0.4999)], [Math.max(q.at, 0.5), end]]) {
        if (b <= a) continue
        const top = tops[row(a) + 1],
          y = top + 4 * gap + gap / 2
        c.beginPath()
        c.ellipse(X(a), y, 15, 9.5, -0.35, 0, TAU)
        c.strokeStyle = p.accent
        c.lineWidth = 5
        c.stroke()
        c.beginPath()
        c.moveTo(X(a) + 20, y + 14)
        c.quadraticCurveTo((X(a) + X(b)) / 2, y + 46, X(b), y + 12)
        c.lineWidth = 3.2
        c.stroke()
      }
    }
    set(c, p.title, 150, 82, 36, p.ink, { font: "fell", italic: true })
    set(c, p.subtitle, 150, 832, 27, p.accent, { font: "fell", italic: true })
  },
})
