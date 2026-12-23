import { type Cue, mix } from "../shared/frame.ts"
import { clipped, disc, ground, hash, pill, random, rule, set } from "../shared/studio.ts"
import { clock, framework } from "../shared/music.ts"

/** Reduce a noisy edit list to independent anchors. The first cut always wins. */
export function anchors(times:readonly number[],minimumGap:number) {
  const result:number[]=[]
  for(const t of times)if(!result.length||t-result.at(-1)!>=minimumGap)result.push(t)
  return result
}

export default framework({
  id:"cut-accents",name:"Cut Accents",role:"drums",tags:["transients","sync","edit","anchor","hit","cue"],
  description:"Translate picture edits into percussion. Keep a full hit at the cut and thin the pattern where two gestures happen close together.",
  inputs:["Cut times in seconds","Tempo and density for the minimum gap","A short attack that matches the material"],
  voices:["clap","snare","kick","brush","switch","tick"],
  prompt:"Use Cut Accents to mark attention shifts in my product film. Read the actual edit and collect only the moments that change the viewer’s focus. Pass those times in seconds as cuts. Choose one percussion sound that fits the product. Increase density only when a close pair of edits should both sound.",
  defaults: { title: "reel 4, sound married", subtitle: "cut on the loud ones", paper: "#e4e3dd", ink: "#131211", accent: "#e8472c" },
  samples:[[.01,"Impact"],[.13,"Let it decay"],[.312,"Clear space"],[.375,"Next cut"],[.69,"Rest"],[.75,"Lock the hit"]],
  poster:.397,
  write(plan){
    const {beat,random}=clock(plan)
    const times=anchors(plan.cuts,beat*(1.4-1.34*plan.density))
    return times.map((at,i):Cue=>{
      const gap=(times[i+1]??plan.duration)-at
      return {at,sound:"clap",length:Math.min(.32,gap*.65),pitch:-3+random()*4,pan:i%2?.17:-.12,gain:.48+.33*Math.min(1,gap/beat),room:.14}
    })
  },
  diagram(c, t, p, cues) {
    ground(c, p.paper)
    const speed = 2300,
      X = (u: number) => 800 + (u - t) * speed,
      looks = [["#3a6ea5", "#f3c04b"], ["#d9774f", "#23303d"], ["#7a9a5b", "#f2ead8"]]
    c.fillStyle = p.ink
    c.fillRect(0, 150, 1600, 600)
    const frame = speed / 24
    for (let i = Math.floor((-800 / speed + t) * 24) - 1; X(i / 24) < 1600; i++) {
      const u = (((i / 24) % 1) + 1) % 1,
        shot = cues.filter((q) => q.at <= u + 1e-6).length - 1,
        [sky, thing] = looks[Math.max(0, shot) % 3],
        x = X(i / 24),
        inside = (u - cues[Math.max(0, shot)].at) / 0.3
      for (let k = 0; k < 2; k++) {
        pill(c, x + 14 + k * 48, 172, 26, 34, 6, p.paper)
        pill(c, x + 14 + k * 48, 694, 26, 34, 6, p.paper)
      }
      clipped(c, x + 3, 232, frame - 6, 310, 5, () => {
        c.fillStyle = sky
        c.fillRect(x, 232, frame, 310)
        if (shot === 0) disc(c, x + 48, 470 - inside * 170, 24, thing)
        else if (shot === 1) {
          c.fillStyle = thing
          c.fillRect(x + mix(70, -30, inside), 400, 60, 142)
        } else {
          c.fillStyle = thing
          c.beginPath()
          c.moveTo(x - 10, 542)
          c.lineTo(x + 48, mix(470, 300, inside))
          c.lineTo(x + 110, 542)
          c.fill()
        }
      })
    }
    c.fillStyle = "#f0ede2"
    for (let x = 0; x < 1600; x += 3) {
      const u = ((((x - 800) / speed + t) % 1) + 1) % 1
      let h = 3
      for (const q of cues) if (u >= q.at) h += 46 * Math.exp(-(u - q.at) * 34) * (0.55 + 0.45 * hash(Math.round(u * 700), 3))
      c.fillRect(x, 618 - h, 2, h * 2)
    }
    for (const loop of [-1, 0, 1])
      for (const q of cues) {
        const x = X(q.at + loop)
        if (x < -80 || x > 1680) continue
        c.lineCap = "round"
        rule(c, x + 3, 238, x - 4, 536, "#f7e94e", 9)
        set(c, (q.at * 4).toFixed(1), x + 16, 122, 34, p.ink, { font: "hand" })
      }
    rule(c, 800, 120, 800, 780, p.accent, 3)
    set(c, p.title, 80, 838, 32, p.ink, { font: "hand" })
  },
})
