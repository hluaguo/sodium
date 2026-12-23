import { type Cue } from "../shared/frame.ts"
import { blend, disc, ground, hash, pill, random, rule, set, shade } from "../shared/studio.ts"
import { clock, framework } from "../shared/music.ts"

/** Offbeat displacement leaves every downbeat and the bar length unchanged.
 * The ratio is the fraction of one pair occupied by its first step. */
export function swingGrid(steps:number,ratio=.6){
  return Array.from({length:2*steps},(_,i)=>Math.floor(i/2)+(i%2)*Math.max(.5,Math.min(.75,ratio)))
}
export default framework({
  id:"swing-grid",name:"Swing Grid",role:"drums",
  description:"Delay the second tap of each pair without moving the downbeat. Turn straight eighth notes into a long and a short step.",
  tags:["swing","shuffle","syncopation","swing ratio","metronome","percussion"],
  inputs:["Tempo and beats per bar","Swing ratio from 0.50 to 0.75","Offbeat strength and percussion voice"],
  voices:["hat","shaker","tick","switch","conga"],
  prompt:"Use Swing Grid to make the repeating motion in my shot feel loose while keeping its downbeats exact. Set swing to 0.5 for straight pairs, about 0.667 for a triplet feel, and increase density for more audible replies. Choose a short percussion voice.",
  defaults: { title: "Shuffle", subtitle: "64%", paper: "#2a2927", ink: "#efe9da", accent: "#ff4a26" },
  samples:[[.005,"Downbeat"],[.078,"Wait"],[.087,"Offbeat"],[.126,"Return"],[.447,"Hold the pair"],[.83,"Short step"]],
  poster:.347,
  write(plan){
    const {beat,bars,random}=clock(plan)
    const pairs=swingGrid(bars*plan.meter,plan.swing)
    return pairs.map((at,i):Cue=>({
      at:at*beat,sound:"hat",pitch:i%2?1+random()*2:-2,
      gain:i%2?.12+plan.density*.45:i%(2*plan.meter)===0?.72:.49,
      length:beat*(i%2?.151:.29),room:.093,pan:i%2?.233:-.186,
    }))
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    for (let y = 0; y < 900; y += 6) rule(c, 0, y, 1600, y, "#ffffff05", 1)
    const colors = ["#d8392b", "#ee7d2b", "#f1c232", "#efe9da"],
      now = cues.filter((q) => q.at <= t).length - 1
    set(c, p.title, 92, 210, 128, p.accent, { font: "condensed" })
    for (let i = 0; i < 7; i++) {
      const x = 640 + i * 132,
        amount = i === 6 ? 0.64 : 0.2 + 0.6 * hash(i, 5)
      for (let j = 0; j <= 10; j++) {
        const a = -2.4 + (j / 10) * 4.8
        rule(c, x + 44 * Math.sin(a), 160 - 44 * Math.cos(a), x + 51 * Math.sin(a), 160 - 51 * Math.cos(a), p.ink + "a0", 2)
      }
      shade(c, "#000000", 14, 8, () => disc(c, x, 160, 34, "#141312"))
      disc(c, x, 160, 27, i === 6 ? p.accent : "#4b4945")
      const a = -2.4 + amount * 4.8
      c.lineCap = "round"
      rule(c, x + 6 * Math.sin(a), 160 - 6 * Math.cos(a), x + 24 * Math.sin(a), 160 - 24 * Math.cos(a), p.ink, 4)
      set(c, ["TUNE", "DECAY", "SNAP", "TONE", "ACCENT", "LEVEL", "SWING"][i], x, 244, 17, p.ink, { font: "swiss", weight: 600, align: "center", track: 1 })
    }
    set(c, p.subtitle, 1498, 170, 27, p.accent, { font: "mono" })
    for (const [i, q] of cues.entries()) {
      const x = 92 + i * 88.5 + (i % 2 ? 12 : 0),
        w = i % 2 ? 66 : 78,
        on = i === now ? Math.exp(-(t - q.at) * 22) : 0
      disc(c, x + w / 2, 372, 9, "#120c0a")
      if (on > 0.05) shade(c, p.accent, 30, 0, () => disc(c, x + w / 2, 372, 9, blend("#3a0f08", "#ff6a4a", on)))
      set(c, String(i + 1), x + w / 2, 418, 20, p.ink + "b0", { font: "swiss", weight: 600, align: "center" })
      shade(c, "#000000b0", 14, 10 * (1 - on), () => pill(c, x, 446 + on * 7, w, 290, 7, colors[i >> 2]))
      pill(c, x + 6, 452 + on * 7, w - 12, 12, 5, "#ffffff50")
      pill(c, x, 700 + on * 7, w, 36, 7, "#00000026")
    }
    for (let i = 0; i < 4; i++) set(c, String(i + 1), 92 + i * 354 + 160, 812, 30, colors[i], { font: "condensed", align: "center" })
  },
})
