import type { Motion } from "./frame.ts"

type Item=Motion & {path?:string;backbone?:{command:string;marks:Record<string,unknown>}}
export type Search = {
  /** Natural-language concept or a small set of terms. */
  query?:string
  layer?:string
  role?:string
  /** Minimum number of usable visual slots. */
  inputs?:number
  duration?:number
  limit?:number
  model?:boolean
  object?:boolean
  editable?:boolean
}
const common=new Set("a an it its into from your my our me you their about of up with and then the to on in for using for through make from by to as how what or with has that some like use new get give short video product".split(" "))
const family=[
  "screen ui interface app software control screenshot",
  "poster printed print ink paper halftone book press",
  "type typography text letters headline title word lettering typeface",
  "metal chrome brass machined mechanical aluminum mechanism",
  "food snack kitchen fruit beverage drink coffee tea",
  "handoff transition wipe swap switch before after",
  "sneaker sports athletic sport streetwear apparel fashion",
  "nature plants mountain landscape coast travel outdoor",
  "music audio sound beat bgm rhythm musical foley",
  "launch reveal announce publish release",
  "photo photography photograph lens camera",
  "space planet orbit moon astronaut spacecraft rocket",
  "map navigation train travel trip journey transit",
  "price commerce checkout shopping cart order",
  "light glow neon lamp illumination bright",
  "swipe drag pointer click tap press button cursor",
].map(group=>new Set(group.split(" ")))
const split=(s:string)=>s.toLowerCase().match(/[\p{Letter}\p{Number}]+/gu)??[]
const words=(s:string)=>new Set(split(s))
const singular=(s:string)=>s.endsWith("s")?s.slice(0,-1):s

/** Rank local registry metadata. Return terms that actually matched so an
 * agent can tell why a result fits without fetching every full source file. */
export function discover<T extends Item>(pieces:readonly T[],options:Search={}){
  const query=options.query??""
  const terms=[...words(query)].filter(term=>!common.has(term))
  const wanted=terms.map(token=>({
    token,root:singular(token),
    similar:new Set(family.filter(set=>set.has(token)).flatMap(set=>[...set])),
  }))
  const ranked=pieces.flatMap((item,index)=>{
    const {layer,description,tags,defaults,samples,media=[],music}=item
    if(options.layer&&singular(layer.toLowerCase())!==singular(options.layer.toLowerCase()))return []
    if(options.role&&music?.role!==options.role)return []
    if(options.inputs!==undefined&&media.length<options.inputs)return []
    if(options.duration!==undefined&&item.duration>options.duration)return []
    if(options.model&&!item.model)return []
    if(options.object&&!item.model?.slot&&!item.objects)return []
    if(options.editable&&!("plan" in item))return []
    const names=words(item.id+" "+item.name+" "+defaults.title+" "+defaults.subtitle)
    const labels=words([...tags,layer,...media,music?.role??""].join(" "))
    const copy=words(description+" "+samples.map(([,label])=>label).join(" "))
    const all=new Set([...names,...labels,...copy])
    const roots=new Set([...all].map(singular))
    const matched:string[]=[]
    let score=0
    for(const {token,root,similar}of wanted){
      const exact=names.has(token)?8:labels.has(token)?6:copy.has(token)?4:roots.has(root)?3:0
      if(exact){
        score+=exact
        matched.push(token)
      }else if(similar.size&&[...similar].some(alias=>all.has(alias)))score+=.565
    }
    if(query.trim().toLowerCase()===item.id||query.trim().toLowerCase()===item.name.toLowerCase())score+=100
    if(!score&&wanted.length)return []
    const evidence=matched.length?matched:[...all].filter(word=>wanted.some(q=>q.similar.has(word))).slice(0,3)
    return [{item,score:score+matched.length**2*2,evidence,index}]
  })
  return ranked.sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,options.limit??12)
}

/** A compact result for model context. Fetch the full piece only once chosen. */
export function summary({item,evidence}:{item:Item;evidence:string[]}){
  const {id,name,layer,duration,description,media,poster,music,samples}=item
  const frameTime=(progress:number)=>Number((progress*duration).toFixed(4))
  return {
    id,name,layer,duration,description,...(media?.length?{inputs:media}:{}),
    ...(item.model?{geometry:item.model.format}:{}),
    ...(item.model?.slot?{object:{name:item.model.slot.name,size:item.model.slot.size}}:{}),
    ...(music?{role:music.role,voices:music.voices}:{}),
    ...(item.backbone?{backbone:item.backbone.command,actions:Object.keys(item.backbone.marks)}:{}),
    ...(evidence.length?{matched:evidence}:{}),
    poster:frameTime(poster),moments:samples.map(([t,label])=>[frameTime(t),label]),
  }
}
