import { clamp, cover, mix, smooth, type FrameProps, type Motion } from "./frame.ts"
import { lettering, phrase, pigment, resolveCaptions, type TimedMotion } from "./captions.ts"
import { slide, surfaceRect as rect, title, type Font, type Pen } from "./layout.ts"
import { fitted } from "./studio.ts"
import type { Camera } from "./direct.ts"

export const ratios=["16:9","1:1","4:5","9:16"] as const
export type Ratio=typeof ratios[number]
export const fits=["poster","cover","matte"] as const
export type Fit=typeof fits[number]
export type Format={
  fit?:Fit
  /** Fill moves between the whole 16:9 frame and an edge-to-edge crop. */
  camera?:(Camera & {fill?:number})[]
  /** Print layout. Values can refer to the film's title, subtitle or ink. */
  title?:string
  subtitle?:string
  eyebrow?:string
  ink?:string
  paper?:string
  /** Any typeface in the kit. */
  type?:Font
  italic?:boolean
  weight?:number
  /** Headline size as a share of the width. */
  size?:number
  /** Set false when the captions will be delivered separately. */
  captions?:boolean
}
export type Framing = Format & {ratio?:Ratio}
export type Framed<T extends Motion> = T & {ratio:Ratio;picture:Motion["draw"]}
export function dimensions(ratio:Ratio="16:9",width?:number){
  if(!ratios.includes(ratio))throw new Error("Choose a ratio of "+ratios.join(", ")+".")
  const [x,y]=ratio.split(":").map(Number)
  const w=width??(x>y?1920:1080)
  return {width:w,height:Math.round(w*y/x)}
}

function energy(hex:string){
  if(!/^#[a-f0-9]{6}$/i.test(hex))return 0
  return [1,3,5].reduce((total,start,i)=>{
    const v=parseInt(hex.slice(start,start+2),16)/255
    return total+[.2126,.7152,.0722][i]*(v<.04045?v/12.92:((v+.055)/1.055)**2.4)
  },0)
}
function printInk(paper:string,ink:string){
  const bg=energy(paper)+.05,fg=energy(ink)+.05
  return Math.max(bg/fg,fg/bg)>3.2?ink:bg>.183?"#191718":"#fffcf1"
}
const notation=(text:string)=>/\s[/|]|[/|]\s|\[/.test(text)
const band=(custom:string|undefined,copy:string,p:FrameProps)=>custom===undefined?notation(copy)?"":copy:phrase(custom,p)
function poster(c:Pen,w:number,h:number,t:number,p:FrameProps,style:Format,fill:number){
  const paper=pigment(style.paper??p.paper,p)
  const ink=style.ink?pigment(style.ink,p):printInk(paper,p.ink)
  const headline=band(style.title,p.title,p)
  const sub=headline||style.subtitle!==undefined?band(style.subtitle,p.subtitle,p):""
  const motto=phrase(style.eyebrow??"",p)
  const font=style.type??"swiss"
  const italic=style.italic??false
  const field=mix(w*9/16,h,fill)
  const space=(h-field)*.5
  const x=w*.06
  const max=w-2*x
  const large=Math.min(space*.62,w*(style.size??.085))
  const small=Math.min(space*.2,w*.036)
  rect(c,0,0,w,h,paper)
  if(space<small*2.4)return
  const rise=slide(t,0,.1)
  c.save()
  c.globalAlpha*=rise
  if(motto)title(c,motto,x,x+small*.8,small,ink,{font,italic,weight:500,max,tracking:0})
  const weight=style.weight??600
  title(c,headline,x,space-large*.42,fitted(c,headline,large,max,{font,italic,weight}),ink,{font,italic,weight,tracking:font==="swiss"||font==="display"?-.045:-.01,max})
  title(c,sub,x,space+field+small*1.95,fitted(c,sub,small,max,{font,italic,weight:450}),ink,{font,italic,weight:450,max,tracking:0})
  c.restore()
}
function matte(c:Pen,shot:HTMLCanvasElement,w:number,h:number){
  c.save()
  const z=Math.max(.3,Math.abs(c.getTransform().a))
  c.filter="blur("+z*40+"px)"
  cover(c,shot,-127,-127,w+254,h+254)
  c.restore()
  rect(c,0,0,w,h,"#08041061")
}
function cameraPath(motion:TimedMotion,keys:Format["camera"]=[],defaultFill=0){
  const points=keys.map(k=>{
    const at=motion.time?motion.time(k.at):Number(k.at)
    const [x,y]=k.focus??[.5,.5]
    if(!Number.isFinite(at)||!(k.zoom>=1)||!Number.isFinite(x+y+k.zoom))throw new Error("Each format camera needs a film time, a focus point and a zoom of at least one.")
    return {at,zoom:k.zoom,x,y,ease:k.ease,fill:clamp(k.fill??defaultFill)}
  }).sort((a,b)=>a.at-b.at)
  return (t:number)=>{
    if(!points.length)return {zoom:1,x:.5,y:.5,fill:defaultFill}
    let i=0
    while(points[i+1]&&points[i+1].at<=t)i++
    const a=points[i],b=points[i+1]??a
    const u=b.at>a.at?clamp((t-a.at)/(b.at-a.at)):0
    const f=b.ease==="linear"?u:smooth(u)
    return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),zoom:mix(a.zoom,b.zoom,f),fill:mix(a.fill,b.fill,f)}
  }
}

/** Reframe the original composition once, then typeset captions in the
 * delivery coordinates. Calls can share a motion without mutating its clock. */
export function present<T extends Motion>(motion:T,settings:Framing={}):Framed<T>{
  const film=motion as TimedMotion&Partial<Framed<Motion>>
  const ratio=settings.ratio??"16:9"
  const style:Format={...film.plan?.formats?.[ratio],...settings}
  const fit=style.fit??(ratio==="16:9"?"cover":"poster")
  if(!fits.includes(fit))throw new Error("Choose poster, cover or matte for the fit.")
  const sheet=style.captions===false?[]:resolveCaptions(film)
  const view=cameraPath(film,style.camera,fit==="cover"?1:0)
  const picture=film.picture??motion.draw
  const {width:w,height:h}=dimensions(ratio,ratio==="16:9"?1600:1080)
  const original=ratio==="16:9"&&!style.camera?.length
  const span=fit==="cover"?Math.min(1600,900*w/h):1600
  let frame:HTMLCanvasElement|undefined
  return {
    ...motion,ratio,picture,
    draw(c,t,p){
      const time=t*motion.duration
      if(original)picture(c,t,p)
      else{
        const {x,y,zoom,fill}=view(time)
        const out=frame??=document.createElement("canvas")
        const raster=(fit==="cover"||style.camera?.some(key=>key.fill))?c.canvas.height*16/9:c.canvas.width
        const density=16*Math.ceil(clamp(raster,640,4096)/16)
        if(out.width!==density){out.width=density;out.height=density*9/16}
        const a=out.getContext("2d")!
        a.save()
        try{
          a.setTransform(density/1600,0,0,density/1600,0,0)
          a.clearRect(0,0,1600,900)
          picture(a,t,{...p,span})
        }finally{a.restore()}
        c.save()
        c.scale(1600/w,900/h)
        const open=fit==="cover"?1:fill
        const field=mix(w*9/16,h,open)
        const k=Math.max(w/1600,field/900)*zoom
        const top=(h-field)*.5
        if(fit==="matte"&&open<1)matte(c,out,w,h)
        if(fit==="poster"&&open<1)poster(c,w,h,t,p,style,open)
        c.beginPath();c.rect(0,top,w,field);c.clip()
        c.drawImage(out,clamp(w*.5-x*1600*k,w-1600*k,0),top+clamp(field*.5-y*900*k,field-900*k,0),1600*k,900*k)
        c.restore()
      }
      if(sheet.length){
        c.save();c.scale(1600/w,900/h)
        lettering(c,w,h,time,p,sheet)
        c.restore()
      }
    },
  }
}
