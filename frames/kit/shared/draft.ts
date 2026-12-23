import type { FilmPlan, FilmShot, Product, Time } from "./direct.ts"
import type { FrameProps, Motion } from "./frame.ts"
import { settings } from "./recipes.ts"
import { backbone, backboneInfo } from "./backbone.ts"
import type { Mix } from "./sound.ts"

type Source = Motion & { plan?:FilmPlan }
export type DraftOptions = {
  id?:string
  name?:string
  duration?:number
  fps?:number
  bpm?:number
  props?:Partial<FrameProps>
  mix?:Mix
  /** Place a posed sculpture in the first shot. */
  object?:Product
}
const stamp=(value:number)=>Number(value.toFixed(7))
const slug=(label:string)=>label.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")

/** Make an editable starting brief from an ordered selection. Every labelled
 * source gesture stays addressable even if its duration changes. Transition
 * pieces between shots consume handles on both sides of their edit. */
export function draft(items:readonly Source[],options:DraftOptions={}):FilmPlan {
  const visuals=items.filter(item=>!item.music)
  if(!visuals.length)throw new Error("Choose a visual piece. To write music alone, use arrange() and a music brief.")
  const rules=[...new Set([...items.filter(item=>item.music),...(options.mix?.rules??[])].map(r=>r.id))]
  const first=visuals[0]
  if(options.object&&!first.model?.slot)throw new Error("Choose a stage with a replaceable object as your first shot. Try sodium frames find --object.")
  const props=settings({...first.defaults,...options.props})
  const level=options.mix?.level
  const effects=options.mix?.effects
  const defaults={...props}
  const original=visuals.length===1?first.plan:undefined
  const mix=rules.length?{rules,level:level??.57}:undefined
  if(visuals.length===1&&backboneInfo(first)){
    const plan=backbone(first,{...options,id:options.id??original?.id??first.id+"-cut"})
    return {...plan,bpm:options.bpm??plan.bpm??120,
      ...(mix?{music:{...mix,cuts:[0,...Object.keys(plan.marks!).filter(name=>name!=="end")]}}:{}),
      ...(effects!==undefined&&effects!==1?{effects}:{}),
      ...(level!==undefined&&level!==1&&!mix?{musicGain:level}:{}),
    }
  }
  if(original&&options.duration===undefined&&options.bpm===undefined&&options.fps===undefined) {
    return {...original,id:options.id??original.id,name:options.name??original.name,defaults,
      ...(mix?{music:{...mix,cuts:(first.chapters??first.samples).map(([t])=>stamp(t*first.duration))}}:{}),
      ...(effects!==undefined&&effects!==1?{effects}:{}),
      ...(level!==undefined&&level!==1&&!mix?{musicGain:level}:{}),
    }
  }
  const clips:{source:Source;bridge?:Source}[]=[]
  for(let i=0;i<visuals.length;i++){
    const source=visuals[i]
    if(i>0 && i<visuals.length-1 && source.layer==="Transitions"){
      if((source.media?.length??0)<2)throw new Error(source.name+" needs two live media slots to connect shots.")
      clips.push({source:visuals[++i],bridge:source})
    }else clips.push({source})
  }
  const seconds=clips.reduce((sum,{source})=>sum+source.duration,0)
  const duration=options.duration??stamp(seconds)
  if(!Number.isFinite(duration)||!(duration>0))throw new Error("Choose a positive film duration in seconds.")
  const scale=duration/seconds
  const marks:Record<string,Time>={}
  const shots:FilmShot[]=[]
  const media:string[]=[]
  const samples:[Time,string][]=[]
  const handles=clips.map(({source,bridge},i)=>bridge?stamp(scale*Math.min(bridge.duration,source.duration*.68,clips[i-1].source.duration*.68)):0)
  let cursor=0
  let poster:Time=0
  for(const [index,{source,bridge}] of clips.entries()){
    const single=clips.length===1
    const key=single?"":(index+1)+"-"
    const id=key+source.id
    const cut=stamp(cursor*scale)
    const start=cut-handles[index]/2
    cursor+=source.duration
    const end=stamp(cursor*scale)+(handles[index+1]??0)/2
    const moment=(t:number)=>stamp(start+(end-start)*t)
    const anchor=key+"cut"
    if(index)marks[anchor]=cut
    const pins:NonNullable<FilmShot["pins"]>=[]
    const prior=new Set<number>()
    for(const [t,name] of source.samples){
      let label=key+(slug(name)||"cue")
      while(Object.hasOwn(marks,label))label+="-2"
      const at=moment(t)
      marks[label]=at
      samples.push([label,name])
      if(t>0&&t<1&&!prior.has(at)&&at>start&&at<end){
        const unambiguous=source.samples.filter(s=>s[1].toLowerCase()===name.toLowerCase()).length===1
        pins.push({on:label,frame:unambiguous&&!/^(start|end|poster)$/i.test(name)?name:t})
        prior.add(at)
      }
    }
    if(!index)poster=moment(source.poster)
    const images=source.media?.map(label=>single?label:(index+1)+" · "+label)
    if(images)media.push(...images)
    shots.push({
      id,use:source.id,name:source.name,at:index?anchor:0,
      ...(!index&&options.object?{object:options.object}:{}),
      ...(bridge?{enter:{use:bridge.id,length:handles[index]}}:{}),
      ...(!index?{props:{title:"$title",subtitle:"$subtitle",ink:"$ink",paper:"$paper",accent:"$accent",...(defaults.target?{target:defaults.target}:{})}}:{}),
      ...(images?{images}:{}),pins,
    })
  }
  const six=Array.from({length:6},(_,i)=>samples[Math.round(i*(samples.length-1)/5)])
  const cuts=clips.length===1?(first.chapters??first.samples).map(([t])=>stamp(t*duration)):shots.map(s=>s.at)
  return {
    version:1,id:options.id??first.id+"-cut",name:options.name??clips.map(c=>c.source.name).join(" / "),
    description:clips.length===1?first.description:clips.map(c=>c.source.description).join(" "),
    fps:options.fps??30,bpm:options.bpm??120,duration,defaults,marks,poster,
    ...(media.length?{media}:{}),shots,samples:six,
    ...(mix?{music:{...mix,cuts}}:{}),
    ...(effects!==undefined&&effects!==1?{effects}:{}),
    ...(level!==undefined&&level!==1&&!mix?{musicGain:level}:{}),
  }
}
