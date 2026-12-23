import { type Cue } from "../shared/frame.ts"
import { blend, disc, ground, pill, random, set, shade } from "../shared/studio.ts"
import { clock, framework } from "../shared/music.ts"

/** Test the whole attack window. A note that starts safely before a cut
 * may still extend into a protected action. Return only clear intervals. */
export function spaceFor(at:number,length:number,cuts:readonly number[],margin:number){
  return !cuts.some(cut=>at+length>cut-margin&&at<cut+margin)
}
export default framework({
  id:"negative-space",name:"Negative Space",role:"drums",
  tags:["rest","silence","duck","rhythm","subdivision","space","speech","gaps"],
  description:"Cut pockets of silence around the important onsets. Fit short percussion taps only where their full length will clear the picture edits.",
  inputs:["Product sounds to keep clear, as cut times","Tempo and step density","A short, quiet percussion voice"],
  voices:["shaker","tick","switch","hat","brush"],
  prompt:"Prioritize the real product action. Pass its sound onsets to Negative Space as cuts, then use the framework to fill only the intervening spaces. Decrease density for wider quiet margins and fewer taps. Choose a dry sound that supports the product material.",
  defaults: { title: "Leave room", subtitle: "for the picture", paper: "#eae7e1", ink: "#b9b3a8", accent: "#ffffff" },
  samples:[[.038,"Protect the cut"],[.126,"Fill the space"],[.274,"Stop early"],[.382,"Second gap"],[.543,"Resume"],[.76,"Let it breathe"]],
  poster:.386,
  write(plan){
    const {beat,bars,bar,random}=clock(plan)
    const length=Math.min(.116,beat*.24)
    const margin=beat*(1.42-.98*plan.density)
    const cues:Cue[]=[]
    for(let i=0;i<bars*plan.meter*4;i++){
      const at=beat*i/4
      if(!spaceFor(at,length,plan.cuts,margin)||random()>.24+.76*plan.density)continue
      cues.push({at,sound:"shaker",length,pitch:3.2*random(),gain:.28+(i%2?.11:.25),pan:.48*Math.sin(at/bar*Math.PI*2),room:.025})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const cell = 118,
      X = (i: number) => 387 + (i % 8) * cell,
      Y = (i: number) => 215 + Math.floor(i / 8) * cell
    for (let i = 0; i < 32; i++) {
      const cue = cues.find((q) => Math.abs(q.at - i / 32) < 1e-6),
        x = X(i),
        y = Y(i),
        quiet = [0, 0.375, 0.75].some((u) => Math.abs(u - i / 32) < 1e-6)
      if (quiet) {
        pill(c, x - 34, y - 2, 68, 5, 2.5, p.ink + "90")
        pill(c, x - 34, y + 2, 68, 3, 1.5, p.accent)
      }
      if (!cue) continue
      const since = t - cue.at,
        pressed = since > 0 ? Math.exp(-since * 26) : 0,
        r = 36,
        h = 1 - 0.75 * pressed
      shade(c, "#8d8473", 16 * h, 9 * h, () => disc(c, x + 2 * h, y + 3 * h, r, p.paper))
      shade(c, "#ffffff", 14 * h, -8 * h, () => disc(c, x - 2 * h, y - 3 * h, r - 1, p.paper))
      const dome = c.createRadialGradient(x - 13 * h, y - 15 * h, 4, x, y, r)
      dome.addColorStop(0, p.accent)
      dome.addColorStop(0.55, p.paper)
      dome.addColorStop(1, blend(p.paper, p.ink, 0.42 * h))
      disc(c, x, y, r, dome)
    }
    for (const [dy, color] of [[1.4, p.accent], [0, p.ink]] as const) {
      set(c, p.title, 352, 740 + dy, 26, color, { font: "geometric", weight: 500, track: 1 })
      set(c, p.subtitle, 1248, 740 + dy, 26, color, { font: "geometric", weight: 500, track: 1, align: "right" })
    }
  },
})
