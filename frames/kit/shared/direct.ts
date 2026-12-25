import { clamp, cover, isStaticImage, mix, smooth, type Cue, type FrameProps, type Motion, type MusicBrief } from "./frame.ts"
import { present, type Format, type Ratio } from "./framing.ts"
import { resolveCaptions, type Caption } from "./captions.ts"
import { arrange } from "./music.ts"
import { pointerTrack, type CursorTrack } from "./cursor.ts"
import { captureMedia } from "./footage.ts"
import { clip } from "./sequence.ts"
import { isMusic } from "./sound.ts"

export type Time = number | string
export type SourceFrame = number | string
type Art = Partial<Omit<FrameProps,"images"|"span">>
export type Camera = { at:Time; zoom:number; focus?:[number,number]; ease?:"linear"|"smooth" }
export type Plate = SourcePlate | {
  /** Capture the framed shot at an absolute mark, or its final instant.
   * Captures include local time, camera, props and images, excluding overlays. */
  capture:string
  at?:Time
}
export type SourcePlate = {
  use:string
  /** A still by default. Supply play instead to run a clock shared by all uses. */
  frame?:SourceFrame
  play?:Pick<FilmShot,"at"|"from"|"to"|"pins"|"gain"> & {until:Time}
  props?:Art
  images?:string[]
}
export type Product = {
  /** A second kit sculpture posed in the shot's named holder. */
  use:string
  frame?:SourceFrame
  to?:SourceFrame
  props?:Art
  turn?:number
  scale?:number
}
export type FilmShot = {
  object?:Product
  id:string
  name?:string
  /** A registry ID, or @ followed by a plate or media name. */
  use:string
  at:Time
  from?:SourceFrame
  to?:SourceFrame
  /** Bind a named source frame to a moment in the film. */
  pins?:{frame:SourceFrame;on:Time}[]
  /** A transition straddles the cut and samples both moving shots. */
  enter?:{use:string;length:Time;props?:Art;gain?:number}
  /** Read a named input or the frozen frame of another piece. */
  images?:string[]
  props?:Art
  camera?:Camera[]
  cursor?:CursorTrack<Time>
  gain?:number
}
export type Placement = {
  at:Time
  /** Center coordinates, width and height are fractions of the film. */
  x:number
  y:number
  width:number
  height?:number
  /** Rotation in degrees. Radius as a fraction of the smaller dimension. */
  rotate?:number
  radius?:number
  opacity?:number
}
export type FilmLayer = Omit<FilmShot,"camera"|"enter"|"cursor"> & {
  until:Time
  poses:Placement[]
  mask?:"oval"|"rect"
  blend?:"source-over"|"multiply"|"screen"|"overlay"|"difference"|"lighter"
}
export type RecordedTake = {
  /** Placement in film time. Source offsets are always seconds. */
  at?:Time
  until?:Time
  from?:number
  to?:number
  pins?:{on:Time;second:number}[]
}
export type FilmPlan = {
  $schema?:string
  version:1
  id:string
  name:string
  description?:string
  duration:Time
  fps?:number
  bpm?:number
  defaults?:Art
  marks?:Record<string,Time>
  media?:string[]
  takes?:Record<string,RecordedTake>
  formats?:Partial<Record<Ratio,Format>>
  captions?:Caption[]
  plates?:Record<string,Plate>
  shots:FilmShot[]
  /** Independently timed, back-to-front layers that can span a cut. */
  layers?:FilmLayer[]
  poster?:Time
  samples?:[Time,string][]
  /** Final gain for production sound and for musical cues already in the source. */
  sounds?:(Omit<Cue,"at"> & {at:Time})[]
  effects?:number
  musicGain?:number
  music?:Omit<Partial<MusicBrief>,"duration"|"bpm"|"cuts"> & {rules:string[];cuts?:Time[];level?:number}
}

type Pin = { time:number; point:number; label:string }
type Position = {x:number;y:number;zoom:number}
type Texture = (width:number, paint:(c:CanvasRenderingContext2D)=>void)=>HTMLCanvasElement
type Prepared = {
  info:FilmShot
  piece:Motion
  start:number
  at:number
  end:number
  pins:Pin[]
  camera:(time:number)=>Position
  cursor?:ReturnType<typeof pointerTrack<Time>>
  transition?: Motion
}
type Box = Required<Omit<Placement,"at">>
type Instant = {
  object?:Product
  shot:string
  use:string
  seconds:number
  progress:number
  camera:Position
  cursor?:{x:number;y:number;down:boolean}
}
export type DirectedFilm = Motion & {
  plan:FilmPlan
  parts:string[]
  fps:number
  marks:Record<string,number>
  timeline:{id:string;use:string;start:number;cut:number;end:number;pins:Pin[];transition?:string}[]
  trace:(at:Time)=>{seconds:number;frame:number;shots:Instant[];captions:string[];takes:{name:string;seconds:number}[];plates:{name:string;use:string;progress:number;capture?:{shot:string;seconds:number;camera:Position}}[];layers:{id:string;use:string;placement:Box;progress:number}[];transition?:{use:string;progress:number}}
  time:(at:Time)=>number
}

function fail(message:string):never {throw new Error("Frames direction · "+message)}

/** Resolve named events, seconds, zero-based frame numbers and musical beats.
 * Names may refer to other names. E.g. a logo lands at "press+2b". */
export function timebase(plan:Partial<Pick<FilmPlan,"fps"|"bpm"|"marks"|"takes"|"duration">>) {
  const fps=plan.fps??30, bpm=plan.bpm??120
  if(!Number.isInteger(fps)||fps<=0||fps>120)fail("Choose a frame rate from 1 to 120.")
  if(!Number.isFinite(bpm)||bpm<20||bpm>360)fail("Choose a tempo from 20 to 360 BPM.")
  const defined=plan.marks??{}
  const recordings=new Map<string,Pin[]>()
  const pending=new Set<string>()
  const cache=new Map<string,number>()
  function read(value:Time):number {
    if(typeof value==="number"&&Number.isFinite(value))return value
    if(typeof value!=="string")return fail("A time must be seconds, a beat, a frame or a named event.")
    const s=value.trim()
    if(cache.has(s))return cache.get(s)!
    if(pending.has(s))fail("Circular timing reference at “"+s+"”.")
    if(Object.hasOwn(defined,s)){
      pending.add(s)
      const result=read(defined[s])
      pending.delete(s)
      cache.set(s,result)
      return result
    }
    const source=/^([\w-]+)@(\d+(?:\.\d+)?)s(?:#(\d+))?$/.exec(s)
    if(source){
      const [,label,second,segment]=source
      let pins=recordings.get(label)
      if(!pins){
        const take=plan.takes?.[label]
        if(!take)fail("Unknown recording “"+label+"”.")
        pending.add(s)
        pins=takePins(label,take,plan.duration,read)
        pending.delete(s)
        recordings.set(label,pins)
      }
      return presentationTime(pins,Number(second),s,segment===undefined?undefined:Number(segment))
    }
    const relative=/^(.+?)\s*([+-])\s*((?:\d+(?:\.\d+)?|\.\d+)[bfs]?)$/.exec(s)
    if(relative) return read(relative[1])+(relative[2]==="+"?1:-1)*read(relative[3])
    const token=/^((?:\d+(?:\.\d+)?|\.\d+))([bfs]?)$/.exec(s)
    if(!token)return fail("Unknown time “"+s+"”. Define it in marks or use 1.2s, 36f or 3b.")
    const valueInUnits=Number(token[1])
    return token[2]==="f"?valueInUnits/fps:token[2]==="b"?valueInUnits*60/bpm:valueInUnits
  }
  return {fps,bpm,read,marks:Object.fromEntries(Object.keys(defined).map(key=>[key,read(key)]))}
}

export function sources(plan:FilmPlan){
  const ids=new Set<string>()
  for(const plate of Object.values(plan.plates??{}))if("use" in plate)ids.add(plate.use)
  for(const shot of [...plan.shots,...(plan.layers??[])]){
    if(!shot.use.startsWith("@"))ids.add(shot.use)
    if(shot.object)ids.add(shot.object.use)
    if("enter" in shot&&shot.enter)ids.add(shot.enter.use)
  }
  for(const id of plan.music?.rules??[])ids.add(id)
  return [...ids]
}

export function sourceFrame(piece:Motion,frame:SourceFrame) {
  if(typeof frame==="number"&&frame>=0&&frame<=1)return frame
  if(frame==="start")return 0
  if(frame==="end")return 1
  if(frame==="poster")return piece.poster
  const key=String(frame).toLowerCase()
  const point=piece.samples.find(([,label])=>label.toLowerCase()===key)
  if(point)return point[0]
  const {fps,marks}=piece.timing??{}
  if(marks&&Object.hasOwn(marks,frame))return clamp(timebase({fps,marks}).read(frame)/piece.duration)
  return fail("Unknown frame “"+frame+"” on "+piece.id+". Choose start, poster, end, 0–1 or "+[...piece.samples.map(([,label])=>label),...Object.keys(marks??{})].join(", ")+".")
}

function interpolate(pins:Pin[],at:number) {
  if(at<=pins[0].time)return pins[0].point
  for(let i=1;i<pins.length;i++){
    const a=pins[i-1],b=pins[i]
    if(at===b.time)return b.point
    if(at<b.time)return mix(a.point,b.point,(at-a.time)/(b.time-a.time))
  }
  return pins.at(-1)!.point
}

/** One source gesture can be played forward, held, or run in reverse.
 * A held event fires once on arrival, even at a section boundary. */
function mapSound(piece:Motion,pins:Pin[],volume:number,duration:number,omitMusic:boolean) {
  if(!volume)return []
  const mapped:Cue[]=[]
  for(const event of piece.cues){
    if(omitMusic&&isMusic(event))continue
    let previous=-Infinity
    for(let i=1;i<pins.length;i++){
      const a=pins[i-1],b=pins[i]
      if(a.point===b.point)continue
      const k=(event.at-a.point)/(b.point-a.point)
      if(k<0||k>1||k===0&&i>1)continue
      const at=mix(a.time,b.time,k)
      if(at-previous<.00001||at>=duration)continue
      previous=at
      mapped.push({...event,at:at/duration,gain:(event.gain??.78)*volume})
    }
  }
  return mapped
}

function lens(keys:Camera[],time:(v:Time)=>number) {
  const controls=keys.map(key=>{
    const [x,y]=key.focus??[.5,.5]
    if(!(key.zoom>=1&&Number.isFinite(key.zoom)))fail("A camera zoom must be at least one.")
    if(!(x>=0&&x<=1&&y>=0&&y<=1))fail("Camera focus uses coordinates from zero to one.")
    return {time:time(key.at),x,y,zoom:key.zoom,ease:key.ease}
  }).sort((a,b)=>a.time-b.time)
  return (t:number):Position=>{
    if(!controls.length)return {x:.5,y:.5,zoom:1}
    const next=controls.findIndex(k=>k.time>t)
    const a=controls[next===-1?controls.length-1:Math.max(0,next-1)]
    const b=next<0?a:controls[next]
    const k=a===b?0:clamp((t-a.time)/(b.time-a.time))
    const weight=b.ease==="linear"?k:smooth(k)
    return {x:mix(a.x,b.x,weight),y:mix(a.y,b.y,weight),zoom:mix(a.zoom,b.zoom,weight)}
  }
}

function texture():Texture {
  let canvas:HTMLCanvasElement|undefined
  return (width,draw)=>{
    canvas??=document.createElement("canvas")
    if(canvas.width!==width){
      canvas.width=width
      canvas.height=Math.round(width*9/16)
    }
    const c=canvas.getContext("2d")!
    c.save()
    try{
      c.setTransform(width/1600,0,0,canvas.height/900,0,0)
      c.clearRect(0,0,1600,900)
      draw(c)
    }finally{c.restore()}
    return canvas
  }
}

function placement(layer:FilmLayer,read:(v:Time)=>number) {
  if(!layer.poses?.length)fail("Give layer "+layer.id+" at least one placement.")
  const keys=layer.poses.map(pose=>({
    at:read(pose.at),x:pose.x,y:pose.y,width:pose.width,height:pose.height??pose.width,
    radius:clamp(pose.radius??0,0,.5),opacity:clamp(pose.opacity??1),rotate:pose.rotate??0,
  })).sort((a,b)=>a.at-b.at)
  for(const key of keys)if(!Object.values(key).every(Number.isFinite)||key.width<0||key.height<0)fail("Invalid placement on "+layer.id+".")
  return (time:number):Box=>{
    let index=keys.length-1
    while(index>0&&keys[index].at>time)index--
    const a=keys[index],b=keys[index+1]??a
    const t=b.at===a.at?0:smooth(clamp((time-a.at)/(b.at-a.at)))
    return {
      x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),width:mix(a.width,b.width,t),height:mix(a.height,b.height,t),
      radius:mix(a.radius,b.radius,t),opacity:mix(a.opacity,b.opacity,t),rotate:mix(a.rotate,b.rotate,t),
    }
  }
}

function composite(c:CanvasRenderingContext2D,layer:FilmLayer,box:Box,frame:HTMLCanvasElement) {
  const w=1600*box.width,h=900*box.height
  if(w<=0||h<=0||box.opacity<=0)return
  const scale=Math.max(box.width,box.height)
  c.save()
  try {
    c.translate(1600*box.x,900*box.y)
    c.rotate(box.rotate*Math.PI/180)
    c.globalAlpha*=box.opacity
    c.globalCompositeOperation=layer.blend??"source-over"
    c.beginPath()
    if(layer.mask==="oval")c.ellipse(0,0,w/2,h/2,0,0,Math.PI*2)
    else c.roundRect(-w/2,-h/2,w,h,box.radius*Math.min(w,h))
    c.clip()
    c.drawImage(frame,-800*scale,-450*scale,1600*scale,900*scale)
  } finally {c.restore()}
}

/** Keep the image index stable when an earlier optional input is empty.
 * Leave absent slots sparse so each piece can draw its own fallback. */
function slotsFor(names:readonly string[]|undefined,images:Map<string,CanvasImageSource>) {
  if(!names)return
  const slots:CanvasImageSource[]=[]
  names.forEach((key,i)=>{
    const image=images.get(key)
    if(image)slots[i]=image
  })
  return slots.length?slots:undefined
}

function bind(props:Art|undefined,film:FrameProps):Art {
  if(!props)return {}
  const values:Art={}
  for(const [name,value] of Object.entries(props)){
    const key=value.startsWith("$")?value.slice(1):""
    values[name as keyof Art]=key&&Object.hasOwn(film,key)&&key!=="images"&&key!=="span"?film[key as keyof Art]:value
  }
  return values
}

function pinsFor(info:FilmShot,piece:Motion,start:number,end:number,time:(v:Time)=>number){
  const pin=(value:SourceFrame,t:number):Pin=>({time:t,point:sourceFrame(piece,value),label:String(value)})
  const pins=[
    pin(info.from??0,start),
    ...(info.pins??[]).map(p=>pin(p.frame,time(p.on))).sort((a,b)=>a.time-b.time),
    pin(info.to??1,end),
  ]
  for(let i=1;i<pins.length;i++){
    if(pins[i].time<=pins[i-1].time)fail("Give “"+info.id+"” unique pin times strictly between "+start.toFixed(3)+"s and "+end.toFixed(3)+"s.")
  }
  return pins
}

/** A plate may itself sample other plates. Resolve sources in dependency
 * order, independently of the order in which the agent wrote the JSON. */
function orderedPlates(plan:FilmPlan){
  const pending=new Set<string>()
  const ready=new Map<string,Plate>()
  const collection=new Map(Object.entries(plan.plates??{}))
  function visit(name:string){
    if(ready.has(name))return
    const plate=collection.get(name)
    if(!plate){
      if(!plan.media?.includes(name))fail("Unknown plate or media input “"+name+"”.")
      return
    }
    if(pending.has(name))fail("Circular plate input at “"+name+"”.")
    pending.add(name)
    if("capture" in plate){
      const source=plan.shots.find(s=>s.id===plate.capture)
      if(!source)fail("No shot named “"+plate.capture+"” to capture for "+name+".")
      if(source.use.startsWith("@"))visit(source.use.slice(1))
      else for(const input of source.images??[])visit(input)
    }else for(const input of plate.images??[])visit(input)
    pending.delete(name)
    ready.set(name,plate)
  }
  for(const name of collection.keys())visit(name)
  return ready
}

function pictureSource(name:string,defaults:FrameProps):Motion {
  return {
    id:"@"+name,name,defaults,layer:"Motions",description:name,tags:[],duration:0,poster:0,samples:[],cues:[],
    draw(c,_,props){
      const frame=props.images?.[0]
      if(!frame)fail("Supply the media input “"+name+"” or define a fallback plate of the same name.")
      cover(c,frame)
    },
  }
}

function takePins(label:string,take:RecordedTake,duration:Time|undefined,read:(value:Time)=>number){
  const start=read(take.at??0),end=read(take.until??duration??fail("Give “"+label+"” an end time."))
  const keys=[
    {time:start,point:take.from??0,label:"start"},
    ...(take.pins??[]).map(({on,second})=>({time:read(on),point:second,label:String(on)})).sort((a,b)=>a.time-b.time),
  ]
  const previous=keys.at(-1)!
  keys.push({time:end,point:take.to??previous.point+(end-previous.time),label:"end"})
  for(const [i,key]of keys.entries()){
    if(i&&key.time<=keys[i-1].time)fail("Place each recording pin inside “"+label+"” at a distinct film time.")
    if(!Number.isFinite(key.point)||key.point<0)fail("Use nonnegative source seconds for “"+label+"”.")
  }
  return keys
}

function presentationTime(pins:Pin[],second:number,source:string,segment?:number){
  let result:number|undefined
  for(let i=1;i<pins.length;i++){
    if(segment!==undefined&&segment!==i)continue
    const a=pins[i-1],b=pins[i]
    if(second<Math.min(a.point,b.point)||second>Math.max(a.point,b.point))continue
    if(a.point===b.point)fail("Ambiguous time “"+source+"” during a hold. Choose a film time.")
    const at=second===a.point?a.time:second===b.point?b.time:mix(a.time,b.time,(second-a.point)/(b.point-a.point))
    if(result!==undefined&&result!==at)fail("Ambiguous time “"+source+"” during reverse playback. Append # and a segment number starting at 1, or choose a film time.")
    result=at
  }
  return result??fail("Source time “"+source+"” falls outside the recording segment.")
}

export function takeClock(plan:Pick<FilmPlan,"media"|"takes">,duration:number,read:(value:Time)=>number){
  const clocks=new Map<string,(s:number)=>number>()
  for(const [label,take]of Object.entries(plan.takes??{})){
    if(!plan.media?.includes(label))fail("Add recording “"+label+"” to media.")
    const keys=takePins(label,take,duration,read)
    clocks.set(label,t=>interpolate(keys,t))
  }
  return (label:string,t:number)=>clocks.get(label)?.(t)??t
}

export function direct(plan:FilmPlan,items:readonly Motion[]):DirectedFilm {
  if(plan.version!==1||!plan.shots?.length)fail("Use version 1 and include a nonempty shots array.")
  const library=new Map(items.map(item=>[item.id,item]))
  const get=(id:string)=>library.get(id)??fail("Include source “"+id+"” in the kit passed to direct().")
  const visual=(id:string)=>{
    const piece=get(id)
    if(piece.music)fail("Place "+id+" in music.rules instead of a visual shot.")
    return piece
  }
  const subject=(info:FilmShot)=>{
    const scene=visual(info.use)
    const object=info.object
    if(!object)return scene
    const guest=visual(object.use)
    if(guest===scene)fail("Choose a different sculpture for "+scene.name+".")
    const cast=scene.model?.cast??fail(scene.name+" needs a replaceable object holder. Run sodium frames find --object.")
    if(!guest.model?.geometry)fail(guest.name+" needs Three.js geometry. Run sodium frames find --model.")
    if(object.scale!==undefined&&!(object.scale>0))fail("Use a positive scale for "+guest.name+".")
    const from=sourceFrame(guest,object.frame??"poster")
    const expose=cast(guest,{from,to:object.to===undefined?from:sourceFrame(guest,object.to),turn:object.turn,scale:object.scale})
    return {...scene,draw(ctx:CanvasRenderingContext2D,u:number,p:FrameProps){
      const art={...guest.defaults,...bind(object.props,p)}
      expose(u,art,()=>scene.draw(ctx,u,p))
    }}
  }
  const {fps,bpm,read:time,marks}=timebase(plan)
  // A cut belongs to the incoming shot. Recover the exact frame time after
  // normalized playback and relative expressions such as "index+2f".
  const onClock=(seconds:number)=>{
    const nearest=Math.round(seconds*fps)/fps
    return Math.abs(nearest-seconds)<1e-10?nearest:seconds
  }
  const duration=onClock(time(plan.duration))
  if(!(duration>0))fail("Give the film a positive duration.")
  const inFilm=(at:Time)=>{
    const t=onClock(time(at))
    if(t<0||t>duration)fail("Time “"+at+"” falls outside the film.")
    return t
  }
  for(const key of Object.keys(marks))inFilm(key)
  const media=plan.media??[]
  const sourceTime=takeClock(plan,duration,inFilm)
  const cues:Cue[]=[]
  const replace=!!plan.music?.rules.length
  const recipes=orderedPlates(plan)
  const fromSource=<T extends FilmShot>(info:T):T=>{
    if(!info.use.startsWith("@"))return info
    const key=info.use.slice(1)
    const plate=recipes.get(key)
    if(!plate&&!media.includes(key))fail("Define “"+key+"” in plates or media before using "+info.use+".")
    const defaults=plate&&"use" in plate?get(plate.use).defaults:{title:"",subtitle:"",ink:"#111111",paper:"#ffffff",accent:"#ff4400"}
    library.set(info.use,pictureSource(key,defaults))
    return {...info,images:[key],from:0,to:0}
  }
  const ids=new Set<string>()
  const starts=plan.shots.map(shot=>inFilm(shot.at))
  const half=plan.shots.map(shot=>shot.enter?time(shot.enter.length)/2:0)
  if(starts[0]!==0||plan.shots[0].enter)fail("Start the first shot at 0 with no incoming transition.")
  const shots:Prepared[]=plan.shots.map((source,i)=>{
    const info=fromSource(source)
    if(!info.id||ids.has(info.id))fail("Give every shot a distinct id. Found “"+info.id+"”.")
    ids.add(info.id)
    const piece=subject(info)
    const at=starts[i], start=at-half[i], end=(starts[i+1]??duration)+(half[i+1]??0)
    if(info.enter&&half[i]<=0)fail("Use a positive transition length for "+info.id+".")
    if(i&&start<starts[i-1]+half[i-1]||at+half[i]>=duration||i&&at<=starts[i-1])fail("Leave room for the cut into “"+info.id+"”. Check shot times and transition lengths.")
    const transition=info.enter?visual(info.enter.use):undefined
    if(transition&&(transition.media?.length??0)<2)fail(transition.name+" needs two image slots to bridge shots.")
    for(const key of info.images??[])if(!media.includes(key)&&!recipes.has(key))fail("Add “"+key+"” to media or plates before using it on "+info.id+".")
    const cursor=info.cursor?pointerTrack(info.cursor,inFilm):undefined
    if(cursor){
      const level=info.cursor?.gain??.5
      for(const [i,marks]of [cursor.down,cursor.up].entries())for(const key of marks){
        if(key.at<start||key.at>end)fail("Place the cursor action within shot “"+info.id+"”.")
        if(level>0)cues.push({at:key.at/duration,sound:i?"switch":"press",pitch:i?7:-1,pan:clamp(key.x/800-1,-1,1)*.71,gain:level*(i?.61:1)})
      }
    }
    return {info,piece,start,at,end,pins:pinsFor(info,piece,start,end,time),cursor,camera:lens(info.camera??[],inFilm),transition}
  })
  type CompiledPlate = {
    key:string
    piece:Motion
    position:(seconds:number)=>number
    inputs?:string[]
    props?:Art
    moving:boolean
    capture?:{shot:Prepared;time:number}
  }
  const plates:CompiledPlate[]=[]
  for(const [key,plate] of recipes){
    if("capture" in plate){
      const shot=shots.find(s=>s.info.id===plate.capture)!
      const at=plate.at===undefined?shot.end:inFilm(plate.at)
      if(at<shot.start||at>shot.end)fail("Capture "+key+" outside the time range of "+plate.capture+".")
      plates.push({key,piece:shot.piece,position:()=>interpolate(shot.pins,at),
        inputs:shot.info.images,moving:false,capture:{shot,time:at}})
      continue
    }
    const piece=visual(plate.use)
    const inputs=plate.images
    const props=plate.props
    if(!plate.play){
      const frame=sourceFrame(piece,plate.frame??"poster")
      const moving=plates.some(source=>source.moving&&inputs?.includes(source.key))
      plates.push({key,piece,inputs,props,position:()=>frame,moving})
      continue
    }
    if(plate.frame!==undefined)fail("Choose frame or play for plate “"+key+"”.")
    const info={...plate.play,id:key,use:piece.id}
    const start=inFilm(info.at),end=inFilm(info.until)
    if(end<=start)fail("Plate "+key+" must end after it starts.")
    const pins=pinsFor(info,piece,start,end,inFilm)
    cues.push(...mapSound(piece,pins,info.gain??0,duration,replace))
    plates.push({key,piece,inputs,props,position:seconds=>interpolate(pins,seconds),moving:true})
  }
  const overlays=(plan.layers??[]).map(source=>{
    const info=fromSource(source)
    if(!info.id||ids.has(info.id))fail("Give every layer a distinct id. Found “"+info.id+"”.")
    ids.add(info.id)
    const piece=subject(info)
    const start=inFilm(info.at),end=inFilm(info.until)
    if(end<=start)fail("Layer "+info.id+" must end after it starts.")
    for(const name of info.images??[])if(!media.includes(name)&&!recipes.has(name))fail("Missing image “"+name+"” for layer "+info.id+".")
    const pins=pinsFor(info,piece,start,end,inFilm)
    const position=placement(info,inFilm)
    cues.push(...mapSound(piece,pins,info.gain??0,duration,replace))
    return {info,piece,pins,position,start,end}
  })
  const visible=(t:number)=>overlays.filter(layer=>t>=layer.start&&(t<layer.end||t===duration&&t===layer.end))
  for(const shot of shots){
    cues.push(...mapSound(shot.piece,shot.pins,shot.info.gain??1,duration,replace))
    if(shot.transition){
      const pins=[{point:0,time:shot.start,label:"start"},{point:1,time:shot.at*2-shot.start,label:"end"}]
      cues.push(...mapSound(shot.transition,pins,shot.info.enter?.gain??.72,duration,replace))
    }
  }
  if(plan.music&&replace){
    const {rules,level=.57,cuts,...options}=plan.music
    const events=cuts?.map(inFilm)??[...shots,...overlays].flatMap(shot=>["at" in shot?shot.at:shot.start,...shot.pins.slice(1,-1).map(p=>p.time)])
    const part=arrange({...options,bpm,duration,cuts:events},rules.map(get))
    for(const event of part.cues)cues.push({...event,gain:(event.gain??.78)*level})
  }
  for(const cue of plan.sounds??[])cues.push({...cue,at:inFilm(cue.at)/duration})
  for(const cue of cues){
    const multiplier=isMusic(cue)?plan.musicGain:plan.effects
    if(multiplier!==undefined)cue.gain=(cue.gain??.78)*clamp(multiplier)
  }
  const main=shots[0].piece
  const defaults={...main.defaults,...plan.defaults}
  const left=texture(),right=texture(),foreground=texture()
  function paintShot(ctx:CanvasRenderingContext2D,shot:Prepared,at:number,props:FrameProps,images:Map<string,CanvasImageSource>){
    const {x,y,zoom}=shot.camera(at)
    const dx=clamp(.5-x*zoom,1-zoom,0),dy=clamp(.5-y*zoom,1-zoom,0)
    const slots=slotsFor(shot.info.images,images)
    ctx.save()
    try {
      ctx.translate(dx*1600,dy*900)
      ctx.scale(zoom,zoom)
      const art=bind(shot.info.props,props)
      clip(ctx,shot.piece,interpolate(shot.pins,at),{...art,images:slots,span:props.span})
      shot.cursor?.paint(ctx,at,art.accent??props.accent)
    }finally{ctx.restore()}
  }

  // Each captured instant has its own set of canvases. A live plate may
  // appear in a shot at t and, on the same frame, inside a print at t-2s.
  const platesByName=new Map(plates.map(plate=>[plate.key,plate]))
  const textures=new Map<string,Texture>()
  const stills=new Map<string,CanvasImageSource>()
  let identity="",inputs:readonly CanvasImageSource[]|undefined
  function resolveImages(props:FrameProps,width:number,seconds:number,visibleSources:FilmShot[]){
    const next=JSON.stringify([width,props.title,props.subtitle,props.paper,props.ink,props.accent,props.span])
    if(next!==identity||inputs!==props.images||props.images?.some(image=>image&&!isStaticImage(image))){
      stills.clear()
      inputs=props.images
      identity=next
    }
    const given=new Map<string,CanvasImageSource>()
    for(const [i,img]of (props.images??[]).entries())if(img&&media[i])given.set(media[i],img)
    const live=new Map<string,CanvasImageSource>()
    const collect=(names:readonly string[]|undefined,now:number,clock:string)=>{
      const images=new Map<string,CanvasImageSource>()
      for(const name of names??[]){
        const input=given.get(name)
        const image=input?(clock?captureMedia(input,now):input):materialize(name,now,clock)
        if(image)images.set(name,image)
      }
      return images
    }
    function materialize(key:string,now:number,clock:string):CanvasImageSource|undefined{
      const plate=platesByName.get(key)
      if(!plate)return
      const slot=JSON.stringify([key,plate.moving?clock:""])
      const memo=plate.moving&&!clock?live:stills
      const cached=memo.get(slot)
      if(cached)return cached
      const {capture}=plate
      const frame=capture?.time??now
      const images=collect(plate.inputs,frame,capture?key:clock)
      let draw=textures.get(slot)
      if(!draw){draw=texture();textures.set(slot,draw)}
      const surface=draw(width,ctx=>{
        if(capture)paintShot(ctx,capture.shot,frame,props,images)
        else clip(ctx,plate.piece,plate.position(frame),{...bind(plate.props,props),images:slotsFor(plate.inputs,images),span:props.span})
      })
      memo.set(slot,surface)
      return surface
    }
    return collect(visibleSources.flatMap(shot=>shot.images??[]),seconds,"")
  }
  function active(t:number){
    let index=shots.length-1
    while(index>0&&shots[index].start>t)index--
    const current=shots[Math.max(0,index)]
    const before=shots[index-1]
    const bridge=before&&current.transition&&t<before.end?current.transition:undefined
    const cross=bridge?(t-current.start)/(before.end-current.start):0
    return {current,before,bridge,cross}
  }
  function trace(at:Time) {
    const seconds=inFilm(at)
    const {current,before,bridge,cross}=active(seconds)
    const exposures=(bridge?[before,current]:[current]).map((shot):Instant=>{
      const progress=interpolate(shot.pins,seconds)
      return {shot:shot.info.id,use:shot.piece.id,object:shot.info.object,seconds:progress*shot.piece.duration,progress,camera:shot.camera(seconds),cursor:shot.cursor?.locate(seconds)}
    })
    const layers=visible(seconds).map(layer=>({
      id:layer.info.id,use:layer.piece.id,placement:layer.position(seconds),progress:interpolate(layer.pins,seconds),
    }))
    const references=plates.map(({key,piece,position,capture})=>({
      name:key,use:piece.id,progress:position(seconds),
      capture:capture?{shot:capture.shot.info.id,seconds:capture.time,camera:capture.shot.camera(capture.time)}:undefined,
    }))
    const captions=lettering.filter(line=>seconds>=line.at&&seconds<line.until).map(line=>line.text)
    const takes=media.map(name=>({name,seconds:sourceTime(name,seconds)}))
    return {seconds,frame:Math.round(seconds*fps),shots:exposures,captions,takes,plates:references,layers,transition:bridge?{use:bridge.id,progress:cross}:undefined}
  }
  const parts=sources(plan)
  const samples:[number,string][]=plan.samples?.map(([at,label])=>[inFilm(at)/duration,label])??
    Array.from({length:6},(_,i)=>{const t=(i+.25)/6;const shot=active(t*duration).current;return [t,shot.info.name??shot.piece.name]})
  if(samples.length!==6)fail("Choose six contact frames or omit samples for an automatic strip.")
  const products=Object.assign({},...parts.map(id=>{
    const target=get(id)
    return target.model?.slot?{[id]:target.model.slot}:target.objects
  }))
  const film:DirectedFilm={
    ...(Object.keys(products).length?{objects:products}:{}),
    id:plan.id,name:plan.name,layer:"Sequences",description:plan.description??plan.name,defaults,duration,parts,samples,
    tags:["directed film",...parts],poster:plan.poster===undefined?samples[2][0]:inFilm(plan.poster)/duration,
    sourceTime,captureTimes:plates.flatMap(({capture})=>capture?[capture.time]:[]),
    plan,fps,marks,time:inFilm,trace,media:media.length?media:undefined,cues:cues.sort((a,b)=>a.at-b.at),
    timeline:shots.map(({info,start,at,end,pins,transition})=>({id:info.id,use:info.use,start,cut:at,end,pins,transition:transition?.id})),
    chapters:shots.map(shot=>[shot.at/duration,shot.info.name??shot.piece.name]),
    prepare:async()=>{await Promise.all(parts.map(id=>get(id).prepare?.()))},
    draw(c,t,props){
      const seconds=onClock(t*duration)
      const {current,before,bridge,cross}=active(seconds)
      const width=Math.max(640,c.canvas.width)
      const layers=visible(seconds)
      const images=resolveImages(props,width,seconds,[current.info,...(bridge?[before.info]:[]),...layers.map(l=>l.info)])
      const expose=(ctx:CanvasRenderingContext2D,shot:Prepared)=>paintShot(ctx,shot,seconds,props,images)
      if(bridge){
        const a=left(width,ctx=>expose(ctx,before)),b=right(width,ctx=>expose(ctx,current))
        clip(c,bridge,cross,{...bind(current.info.enter?.props,props),images:[a,b]})
      }else expose(c,current)
      for(const layer of layers){
        const box=layer.position(seconds)
        if(!box.opacity||!box.width||!box.height)continue
        const slots=slotsFor(layer.info.images,images)
        const pixels=16*Math.ceil(width*clamp(Math.max(box.width,box.height),.25,1)/16)
        const frame=foreground(pixels,ctx=>clip(ctx,layer.piece,interpolate(layer.pins,seconds),{
          ...bind(layer.info.props,props),images:slots,
        }))
        composite(c,layer.info,box,frame)
      }
    },
  }
  const lettering=resolveCaptions(film)
  return present(film)
}
