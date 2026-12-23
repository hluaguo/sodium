import { clamp, type Cue, type FrameProps, type Motion, type Music, type MusicBrief, type Sound } from "./frame.ts"

export type Brief = Partial<MusicBrief> & Pick<MusicBrief,"duration">
export type Arrangement = { duration:number; cues:Cue[]; bpm:number; meter:number }
export type Rule = Pick<Motion,"id"|"name"|"tags"|"description"|"defaults"|"samples"|"poster"> & Music & {
  diagram:(c: CanvasRenderingContext2D,t:number,p:FrameProps,cues:readonly Cue[])=>void
}
const numbers=(input:readonly number[]|undefined,fallback:number[],floor:number,ceiling:number)=>{
  if(input===undefined)return fallback
  return input.filter(n=>Number.isFinite(n)).map(n=>clamp(Math.round(n),floor,ceiling))
}

/** This small diagnostic input exercises intervals and two cuts. A product
 * score should take its motif, harmony and timing from the actual brief. */
export function brief(input:Brief):MusicBrief {
  const {duration}=input
  if(!Number.isFinite(duration)||duration<=0)throw new Error("Provide a positive duration in seconds.")
  const scale=numbers(input.scale,[0,2,4,5,7,9,11],0,11)
  if(!scale.length)throw new Error("The scale needs at least one semitone offset.")
  const bpm=input.bpm??120
  if(!Number.isFinite(bpm)||bpm<20||bpm>360)throw new Error("Use a tempo between 20 and 360 BPM.")
  const cuts=[...new Set(input.cuts??[0,duration*.375,duration*.75])]
    .filter(n=>n>=0&&n<duration).sort((a,b)=>a-b)
  return {
    duration,bpm,cuts,
    root:clamp(Math.round(input.root??60),24,96),
    scale:[...new Set(scale)].sort((a,b)=>a-b),
    motif:numbers(input.motif,[0,1,2],-28,28),
    progression:numbers(input.progression,[0,3],-21,21),
    density:clamp(input.density??.55),
    seed:Math.trunc(input.seed??1),
    swing:clamp(input.swing??.64,.5,.75),
    pulses:clamp(Math.round(input.pulses??3),1,32),
    meter:clamp(Math.round(input.meter??4),1,16),
    voices:input.voices??{},
  }
}

export function sceneBrief(shot:Pick<Motion,"duration"|"chapters"|"samples">,params:Partial<MusicBrief>={}):MusicBrief {
  const marks=shot.chapters??shot.samples
  return brief({cuts:marks.map(([at])=>at*shot.duration),...params,duration:shot.duration})
}

export function degrees(plan:MusicBrief,degree:number) {
  const count=plan.scale.length
  return clamp(plan.root+Math.floor(degree/count)*12+plan.scale[(degree%count+count)%count],0,127)
}

export function clock(plan:MusicBrief) {
  const beat=60/plan.bpm
  const bar=beat*plan.meter
  const bars=Math.ceil(plan.duration/bar)
  const chord=(seconds:number)=>plan.progression[Math.floor(seconds/bar)%plan.progression.length]??0
  let seed=plan.seed>>>0
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  return {beat,bar,bars,chord,random}
}

/** Within a rule all onset times are in seconds. Only here do they become
 * normalized cue positions. No framework contains a finished soundtrack. */
export function framework(rule:Rule):Motion {
  const {id,name,tags,description,defaults,samples,poster,role,voices,inputs,prompt}=rule
  const music:Music={role,voices,inputs,prompt,write(plan){
    const voice:Sound|undefined=plan.voices[role]
    if(voice&&!voices.includes(voice))throw new Error(name+" accepts "+voices.join(", ")+".")
    return rule.write(plan).filter(cue=>cue.at>=0&&cue.at<plan.duration).map(cue=>({
      ...cue,stem:role,at:cue.at/plan.duration,sound:voice??cue.sound,
    }))
  }}
  // A short, isolated illustration of the rule. It is never packaged as audio.
  const duration=4
  let model:Cue[]|undefined
  return {
    id,name,description,defaults,poster,samples,music,layer:"BGM",duration,cues:[],
    tags:["bgm","framework",role,...voices,...inputs,...tags],
    draw(c,t,p) {
      model??=music.write(brief({duration}))
      rule.diagram(c,t,p,model)
    },
  }
}

/** Stack only the rules the brief calls for. Leave room for product sounds. */
export function arrange(input:Brief,rules:readonly Pick<Motion,"music"|"name">[]):Arrangement {
  const plan=brief(input)
  const cues=rules.flatMap(rule=>{
    if(!rule.music)throw new Error(rule.name+" is not a music framework.")
    return rule.music.write(plan)
  }).sort((a,b)=>a.at-b.at)
  return {duration:plan.duration,bpm:plan.bpm,meter:plan.meter,cues}
}
