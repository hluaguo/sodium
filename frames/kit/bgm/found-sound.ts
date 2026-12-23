import { type Cue, type Sound, clamp } from "../shared/frame.ts"
import { baked, hash, noise, pixels, random, rgb, rule, set } from "../shared/studio.ts"
import { clock, framework } from "../shared/music.ts"

const spectrum = baked((marks: string) => {
  const hits = marks.split(",").map((row) => row.split(":").map(Number))
  const heat = ["#0a0616", "#3b1060", "#a12a63", "#f0703a", "#ffe6a3"].map(rgb)
  return pixels(0.5, (x, y) => {
    const f = 1 - y / 900
    let v = 0.05 + 0.1 * noise(x / 3, y / 3) + 0.16 * Math.exp(-f * 9)
    for (const [at, kind] of hits) {
      const age = x - at * 1600
      if (age < 0) continue
      const gate = kind === 0 ? Math.exp(-age / 26) : kind === 1 ? Math.exp(-age / 90) * (Math.floor(age / 15) % 2 ? 0.25 : 1) : Math.exp(-age / 9) + 0.8 * Math.exp(-(((age - 54) / 7) ** 2))
      const ring = Math.exp(-(((f - [0.34, 0.56, 0.72][kind]) * 22) ** 2)) * Math.exp(-age / 100)
      v += gate * (0.4 + 0.55 * hash(Math.round(y / 5), Math.round(at * 99))) * (1.15 - f * [0.9, 0.5, 0.25][kind]) + 0.7 * ring
    }
    v = clamp(v) * 3.999
    const i = Math.floor(v)
    return heat[i].map((from, k) => from + (heat[i + 1][k] - from) * (v - i))
  })
})

const kit:Sound[]=["press","latch","gear","switch","shutter","pop"]
/** Map the contour of a motif to mechanical surfaces instead of pitches.
 * Repeating a degree repeats the gesture. Its register controls the weight. */
export function material(degree:number,offset:number,surfaces:readonly Sound[]=kit) {
  return surfaces[((offset+degree)%surfaces.length+surfaces.length)%surfaces.length]
}
export default framework({
  id:"found-sound",name:"Found Sound",role:"drums",
  description:"Turn steps in a motif into a rhythm of physical gestures. A key, a latch and a camera can each take one note’s place.",
  inputs:["A rhythm or motif in scale degrees","Seed to rotate the set of objects","Subdivisions and a dry percussion sound"],
  tags:["foley","industrial","lock","tap","mechanical","objects","non-pitched"],
  voices:kit,
  prompt:"Make percussion from product sounds. Use Found Sound to map my motif’s repeating degrees to repeating objects. Set seed to rotate the six surfaces. Omit the drums voice to use the whole set, or choose one material for every hit. Lower density around busy interfaces and keep the original clicks audible.",
  defaults: { title: "Kitchen, 07:41", subtitle: "latch, gear, switch", paper: "#0a0616", ink: "#ffe9c9", accent: "#ff8a3c" },
  samples:[[.01,"Choose the kit"],[.132,"Strike the gear"],[.245,"Hit the switch"],[.503,"Return to one"],[.753,"Step across"],[.922,"Lift the hand"]],
  poster:.306,
  write(plan){
    if(!plan.motif.length)return []
    const {beat,bars,random}=clock(plan)
    const cues:Cue[]=[]
    const density=plan.density>.72?2:1
    for(let i=0;i<bars*plan.meter*density;i++){
      if(i%(density*plan.meter)!==0&&random()>Math.min(1,.4+plan.density*1.25))continue
      const n=plan.motif[i%plan.motif.length]
      const sound=material(n,plan.seed)
      cues.push({at:i*beat/density,sound,length:Math.min(beat*.57/density,.19),gain:.48+random()*.25,pitch:clamp(n,-12,12),pan:-.45+.18*kit.indexOf(sound),room:.056})
    }
    return cues
  },
  diagram(c, t, p, cues) {
    c.drawImage(spectrum(cues.map((q) => q.at + ":" + (q.pitch ?? 0)).join()), 0, 0, 1600, 900)
    c.fillStyle = p.paper + "c4"
    c.fillRect(1600 * t, 0, 1600, 900)
    rule(c, 1600 * t, 0, 1600 * t, 900, p.ink, 2)
    for (const [i, hz] of ["16k", "8k", "4k", "2k", "1k", "500"].entries()) {
      rule(c, 0, 90 + i * 140, 12, 90 + i * 140, p.ink, 1.5)
      set(c, hz, 22, 96 + i * 140, 16, p.ink + "c0", { font: "mono" })
    }
    for (const q of cues) if (t > q.at) set(c, q.sound, 1600 * q.at + 14, 34, 18, p.ink, { font: "mono" })
    set(c, p.title, 1572, 866, 18, p.ink, { font: "mono", align: "right" })
  },
})
