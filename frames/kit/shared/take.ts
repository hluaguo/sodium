import type { FilmPlan, FilmShot, Time } from "./direct.ts"
import type { Motion } from "./frame.ts"

/** Only timing and geometry are read. The brief never embeds the URL,
 * selectors, DOM text, machine paths or the rest of a capture report. */
type Event = {type:string;ms:number;x?:number;y?:number;buttons?:number}
type VisualChange = {frameIndex?:number;ms:number;changedPixels:number}
type Report = {
  captureEndedMs?:number
  actionStartedMs?:number|null
  frameTimesMs?:number[]
  recordedFrameTimesMs?:number[]
  pointerTrace?:Event[]
  events?:Event[]
  visualMotion?:{
    firstChangeMs?:number|null
    lastChangeMs?:number|null
    peak?:{ms:number;frameIndex?:number;changedPixels?:number}|null
    changes?:VisualChange[]
  }
  captureRegion?:{x:number;y:number;width:number;height:number}|null
  viewport?:{width:number;height:number}
  samples?:{rect?:number[]}[]
}
export type TakeOptions = {
  id?:string
  name?:string
  /** Viewport size for a compact report without a capture region. */
  viewport?:[number,number]
  lead?:number
  tail?:number
  follow?:boolean
  cursor?:"arrow"|"dot"|"ring"|"none"
  open?:Motion
  close?:Motion
  bridge?:Motion
}
const rounded=(seconds:number)=>Number(seconds.toFixed(6))
const sourceSecond=(ms:number)=>Math.round(ms*1000)/1_000_000
const recordingTime=(seconds:number)=>"screen@"+rounded(seconds)+"s"

function peakTime(motion:Report["visualMotion"]){
  if(motion?.peak)return motion.peak.ms
  let peak:VisualChange|undefined
  for(const change of motion?.changes??[]){
    if(!peak||change.changedPixels>peak.changedPixels||
      change.changedPixels===peak.changedPixels&&change.ms<peak.ms)peak=change
  }
  return peak?.ms
}

export function fromCapture(source:Report,options:TakeOptions={}):FilmPlan{
  const {open,close,bridge,lead=.55,tail=.5}=options
  const width=source.captureRegion?.width??options.viewport?.[0]??source.viewport?.width
  const height=source.captureRegion?.height??options.viewport?.[1]??source.viewport?.height
  const offsetX=source.captureRegion?.x??0,offsetY=source.captureRegion?.y??0
  const length=sourceSecond(source.captureEndedMs??source.recordedFrameTimesMs?.at(-1)??source.frameTimesMs?.at(-1)??0)
  if(!(length>0&&Number.isFinite(length)))throw new Error("Supply a Sodium capture report with a recorded duration.")
  if(!(lead>=0&&tail>=0))throw new Error("Use nonnegative lead and tail lengths in seconds.")
  for(const item of [open,close])if(item&&(!item.media?.length||item.music)){
    throw new Error(item.name+" needs a media slot to carry the recording. Try button-to-player or phone-screen.")
  }
  if(bridge&&(!close||(bridge.media?.length??0)<2))throw new Error("A bridge connects the recording to a closing piece. Give it two image slots and choose --close.")
  const first=rounded(open?.duration??0)
  const start=rounded(first+lead)
  const finish=rounded(start+length)
  const overlap=bridge&&close?rounded(Math.min(bridge.duration,close.duration*.8,(length+tail)*.63)):0
  const leave=rounded(finish+tail+overlap/2)
  const duration=rounded(leave+(close?.duration??0))
  const marks:Record<string,Time>={screen:first,begin:start}
  const pins:{on:string;second:number}[]=[]
  const shots:FilmShot[]=[]
  const plates:FilmPlan["plates"]={}
  const samples:[Time,string][]=[]
  if(open){
    plates.before={capture:"recording",at:"screen"}
    shots.push({at:0,id:"opening",name:open.name,use:open.id,images:["before"],
      ...open.splice?.open})
    samples.push([rounded(open.duration*open.poster),"Set the scene"])
  }
  const shot:FilmShot={id:"recording",at:open?"screen":0,use:"@screen",name:"Play the recording"}
  shots.push(shot)
  const candidates=source.events??[]
  const events=candidates.filter(e=>["pointerdown","pointerup","click","keydown"].includes(e.type)&&e.ms>=0&&sourceSecond(e.ms)<length)
  const firstContact=events.find(e=>e.type==="click")??events.find(e=>e.type==="pointerdown")??events[0]
  const contactTime=sourceSecond(firstContact?.ms??0)
  const labels=new Map<number,string>()
  function moment(ms:number,name:string){
    let key=name,i=2
    while(Object.hasOwn(marks,key))key=name+"-"+i++
    const seconds=sourceSecond(ms)
    if(labels.has(seconds)){marks[key]=labels.get(seconds)!;return key}
    const at=rounded(start+seconds)
    labels.set(seconds,key)
    marks[key]=at
    if(at>start&&at<finish)pins.push({on:key,second:seconds})
    return key
  }
  const eventKeys=new Map<Event,string>()
  const pinOrder=[...events].sort((a,b)=>
    sourceSecond(a.ms)-sourceSecond(b.ms)||Number(b.type==="click")-Number(a.type==="click"))
  for(const event of pinOrder){
    const name=moment(event.ms,({pointerdown:"press",pointerup:"release",click:"click",keydown:"key"})[event.type]!)
    eventKeys.set(event,name)
  }
  // Preserve the recorded button dwell when the agent moves a click.
  let anchor:Event|undefined
  for(const event of [...events].reverse()){
    if(event.type==="click"){anchor=event;continue}
    if(event.type==="keydown"){anchor=undefined;continue}
    if(!anchor)continue
    const key=eventKeys.get(event),match=eventKeys.get(anchor)
    if(key&&match&&anchor.ms>event.ms&&typeof marks[key]==="number"&&typeof marks[match]==="number"){
      marks[key]=match+"-"+rounded(sourceSecond(anchor.ms)-sourceSecond(event.ms))+"s"
    }
    if(event.type==="pointerdown")anchor=undefined
  }
  function observation(name:string,ms:number|null|undefined){
    if(ms==null||!Number.isFinite(ms)||ms<0)return
    const second=sourceSecond(ms)
    if(second>length)return
    marks[name]=recordingTime(second)
    return second
  }
  observation("input",source.actionStartedMs)
  observation("change",source.visualMotion?.firstChangeMs)
  const peak=observation("peak",peakTime(source.visualMotion))
  marks.finish=finish
  if(close)marks.result=leave
  const points=source.pointerTrace?.filter(e=>e.type==="pointermove"&&e.ms>=0&&sourceSecond(e.ms)<=length)??[]
  const borders=events.filter(e=>e.type==="pointerup"||e.type==="pointerdown")
  const trace=[...points,...(borders.length?borders:events.filter(e=>e.type==="click"))].sort((a,b)=>a.ms-b.ms)
  const keys:NonNullable<FilmShot["cursor"]>["keys"]=[]
  if(options.cursor!=="none"&&width&&height){
    const scale=Math.max(1600/width,900/height)
    for(const e of trace){
      if(e.x===undefined||e.y===undefined)continue
      const x=rounded(.5+((e.x-offsetX)-width/2)*scale/1600)
      const y=rounded(.5+((e.y-offsetY)-height/2)*scale/900)
      const at=eventKeys.get(e)??recordingTime(sourceSecond(e.ms))
      const down=e.type==="pointerdown"||e.type==="click"?true:e.type==="pointerup"?false:undefined
      keys.push({at,x,y,...(down===undefined?{}:{down})})
    }
    if(keys.length)shot.cursor={style:options.cursor??"arrow",color:"#f34d27",size:.84,gain:.4,keys}
  }
  if(options.follow&&width&&height){
    const [x,y,w,h]=source.samples?.find(sample=>sample.rect?.length===4)?.rect??[]
    const scale=Math.max(1600/width,900/height)
    const target:[number,number]|undefined=w>0&&h>0?[
      .5+((x-offsetX+w/2)-width/2)*scale/1600,
      .5+((y-offsetY+h/2)-height/2)*scale/900,
    ]:undefined
    const contact=keys.find(k=>k.down)??keys[0]
    const center=target??(contact?[contact.x,contact.y]:undefined)
    if(center){
      const focus:[number,number]=[rounded(Math.max(0,Math.min(1,center[0]))),rounded(Math.max(0,Math.min(1,center[1])))]
      const aim=firstContact?eventKeys.get(firstContact)??"begin":"begin"
      const targetWidth=w*scale/1600,targetHeight=h*scale/900
      const zoom=target?Math.max(1.04,Math.min(1.72,.94/Math.max(targetWidth,targetHeight))):1.32
      // Reach the action on contact and ease out to the full product.
      // The camera and recording follow the same named click when retimed.
      const focusTime=Math.min(length*.63,Math.max(length*.33,contactTime+.12))
      shot.camera=[{at:"screen",zoom:1},{at:aim,focus,zoom:rounded(1+(zoom-1)*.74)}]
      if(focusTime>contactTime)shot.camera.push({at:recordingTime(focusTime),focus,zoom:rounded(zoom)})
      shot.camera.push({at:"finish",zoom:1})
      if(contact&&shot.cursor&&start-first>.05&&keys.length&&keys[0].at!==first){
        const dx=contact.x>.58?-.13:.13
        const dy=contact.y>.65?-.14:.14
        keys.unshift({at:"screen",x:rounded(contact.x+dx),y:rounded(contact.y+dy),
          outgoing:[rounded(contact.x+dx*.86),rounded(contact.y+dy*.15)]})
      }
    }
  }
  if(close){
    plates.after={capture:"recording",at:"result"}
    const enter=bridge?{use:bridge.id,length:overlap}:undefined
    shots.push({at:"result",id:"closing",use:close.id,name:close.name,images:["after"],...(enter?{enter}:{}),
      ...close.splice?.close})
  }
  const contact=firstContact&&eventKeys.get(firstContact)
  if(!open)samples.push([0,"Before the action"])
  samples.push([contact??"begin",contact?"Contact":"Begin"])
  const observed=peak!==undefined&&peak>=contactTime
  const pivot=observed?peak:Math.max(contactTime,length*.44)
  const middle=observed?"peak":recordingTime(pivot)
  samples.push([middle,observed?"See the change":"See the change (estimate)"],
    [recordingTime((pivot+length)*.5),"Follow through"],["finish","Recorded result"])
  samples.push(close?[rounded(leave+close.poster*close.duration),"Carry it forward"]:[duration,"Hold the result"])
  const defaults={title:options.name??"Replay",subtitle:"Recorded in Sodium",ink:"#16161a",paper:"#fff8eb",accent:"#f34d27"}
  return {
    version:1,id:options.id??"screen-take",name:options.name??"Screen Take",
    description:"A captured interface action with editable timing and an independent pointer track.",
    defaults,fps:60,duration,media:["screen"],marks,
    takes:{screen:{at:"begin",until:"finish",from:0,to:rounded(length),...(pins.length?{pins}:{})}},
    ...(Object.keys(plates).length?{plates}:{}),shots,samples,poster:middle,
  }
}
