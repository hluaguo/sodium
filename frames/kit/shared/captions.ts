import { clamp, smooth, type FrameProps, type Motion } from "./frame.ts"
import type { Time, FilmPlan } from "./direct.ts"
import { fade, group, surfaceRect as rect, type Pen } from "./layout.ts"

export type Caption = {
  at:Time
  until?:Time
  text:string
  /** Use speech for dialogue, label for a small tag, type for a title or
   * pulse to highlight successive words at the supplied absolute marks. */
  style?:"speech"|"type"|"label"|"pulse"
  words?:Time[]
  position?:"top"|"center"|"bottom"
  x?:number
  y?:number
  size?:number
  color?:string
  background?:string
  accent?:string
}
type Resolved = Omit<Caption,"at"|"until"|"words"> & {at:number;until:number;words:number[]}
export type TimedMotion = Motion & {plan?:FilmPlan;time?:(at:Time)=>number}
export const phrase=(text:string,p:FrameProps)=>text.replace(/\$(title|subtitle)\b/g,(_,key:"title"|"subtitle")=>p[key])
export const pigment=(color:string,p:FrameProps)=>color==="$paper"?p.paper:color==="$ink"?p.ink:color==="$accent"?p.accent:color

export function resolveCaptions(motion:TimedMotion):Resolved[]{
  const time=(t:Time)=>motion.time?motion.time(t):Number(t)
  const list=(motion.plan?.captions??[]).map(c=>({...c,at:time(c.at)})).sort((a,b)=>a.at-b.at)
  return list.map((line,i)=>{
    const until=line.until===undefined?(list[i+1]?.at??motion.duration):time(line.until)
    if(!(until>line.at))throw new Error("Give caption "+(i+1)+" time to appear before it ends.")
    const words=line.words?.map(time)??[]
    for(const [j,t]of words.entries()){
      if(t<line.at||t>=until||j>0&&t<words[j-1])throw new Error("Keep word marks in order inside caption "+(i+1)+".")
    }
    return {...line,until,words}
  })
}

function stamp(seconds:number,decimal:string){
  let left=Math.round(seconds*1000)
  const take=(base:number,digits=2)=>{
    const d=String(Math.floor(left/base)).padStart(digits,"0")
    left%=base
    return d
  }
  return take(3600000)+":"+take(60000)+":"+take(1000)+decimal+take(1,3)
}

/** Return text sidecars from the same marks as the picture. Without authored
 * captions, export a descriptive chapter track based on the shot names. */
export function subtitles(motion:TimedMotion,format:"vtt"|"srt"="vtt",props:Partial<FrameProps>={}){
  const p={...motion.defaults,...props}
  const captions=resolveCaptions(motion)
  const beats=motion.chapters?.length?motion.chapters:motion.samples
  const cues=captions.length?captions:beats.map(([t,label],i)=>({
    at:(i?t:0)*motion.duration,until:(beats[i+1]?.[0]??1)*motion.duration,text:label,
  }))
  const vtt=format==="vtt"
  const render=(t:number)=>stamp(t,vtt?".":",")
  const result=cues.map(({at,until,text},i)=>{
    const line=phrase(text,p).trim().replace(/\n{2,}/g,"\n")
    const escaped=line.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    return (i+1)+"\n"+render(at)+" --> "+render(until)+"\n"+escaped+"\n"
  }).join("\n")
  return (vtt?"WEBVTT\n\n":"")+result
}
function lines(c:Pen,text:string,max:number){
  const rows:string[][]=[]
  for(const para of text.split("\n")){
    let row:string[]=[]
    for(const word of para.trim().split(/\s+/)){
      if(row.length&&c.measureText([...row,word].join(" ")).width>max){rows.push(row);row=[]}
      row.push(word)
    }
    if(row.length)rows.push(row)
  }
  return rows
}
export function lettering(c:Pen,w:number,h:number,t:number,p:FrameProps,sheet:Resolved[]){
  for(const caption of sheet){
    const {at,until,position,style="speech"}=caption
    if(t<at||t>=until)continue
    const message=phrase(caption.text,p)
    const large=style==="type"
    const tag=style==="label"
    const pulse=style==="pulse"
    const size=(caption.size??(large?.095:tag?.041:.057))*Math.min(w,h)
    const paper=pigment(caption.color??(tag?"#201e21":"#ffffff"),p)
    const fill=pigment(caption.background??(large?"transparent":tag?"#ffefd4":"#0d0c11e6"),p)
    const bright=pigment(caption.accent??"#ffdd55",p)
    const center=(caption.x??.5)*w
    const top=caption.y===undefined
      ?(position==="top"?h*.119:position==="center"?h*.5:h*(w<h?.812:.86))
      :caption.y*h
    const margin=size*(large?.18:.485),high=size*(large?1.086:1.31)
    const show=smooth(clamp((t-at)/.119))
    const end=smooth(clamp((until-t)/.079))
    fade(c,Math.min(show,end),()=>{
      group(c,center,top+size*.3*(1-show),1,0,()=>{
        c.font=(tag?"650 ":large?"850 ":"660 ")+size+'px "'+(tag?"Geist Mono Variable":large?"Archivo Variable":"Geist Variable")+'",sans-serif'
        c.textAlign="left";c.textBaseline="alphabetic"
        c.letterSpacing=size*(tag?.048:large?-.055:-.028)+"px"
        const max=w*.868-2*margin
        const rows=lines(c,tag?message.toUpperCase():message,max)
        const text=rows.map(row=>row.join(" "))
        const widths=text.map(line=>c.measureText(line).width)
        const box=Math.min(max,Math.max(...widths))
        if(fill!=="transparent")rect(c,-box/2-margin,-rows.length*high/2-size*.137,box+2*margin,rows.length*high+size*.274,fill,tag?size:.31*size)
        let index=0
        const count=rows.reduce((s,row)=>s+row.length,0)
        const active=caption.words.length?caption.words.filter(mark=>mark<=t).length-1:Math.floor((t-at)/(until-at)*count)
        for(const [n,row]of rows.entries()){
          const y=(n-(rows.length-1)*.5)*high+size*.343
          const zoom=Math.min(1,max/Math.max(1,widths[n]))
          c.save()
          c.scale(zoom,1)
          const start=-widths[n]/2
          for(const [j,word]of row.entries()){
            const x=start+(j===0?0:c.measureText(row.slice(0,j).join(" ")+" ").width)
            c.fillStyle=pulse&&index===active?bright:paper
            if(large){c.shadowBlur=9;c.shadowColor="#0003";c.shadowOffsetY=2}
            c.fillText(word,x,y)
            index++
          }
          c.restore()
        }
      })
    })
  }
}
