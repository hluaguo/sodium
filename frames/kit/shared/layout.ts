import { clamp, smooth, range } from "./frame.ts"
import { fonts, type Font } from "./fonts.ts"

export type Pen = CanvasRenderingContext2D
export type Fill = string | CanvasGradient | CanvasPattern
export type { Font }


export function title(c:Pen,text:string,x:number,y:number,size:number,color:Fill,{
  font="sans", align="left", weight=550, tracking=font==="display"?-.05:font==="mono"?0:-.028,
  italic=false, max=1600, baseline="alphabetic",
}: {font?:Font;align?:CanvasTextAlign;weight?:number;tracking?:number;italic?:boolean;max?:number;baseline?:CanvasTextBaseline}={}) {
  c.save()
  c.font=(italic?"italic ":"")+weight+" "+size+"px "+fonts[font]
  c.letterSpacing=size*tracking+"px"
  c.textAlign=align
  c.textBaseline=baseline
  c.fillStyle=color
  c.fillText(text,x,y,max)
  c.restore()
}

export function surfaceRect(c:Pen,x:number,y:number,width:number,height:number,fill:Fill,radius:number|number[]=0) {
  c.fillStyle=fill
  if(!radius) c.fillRect(x,y,width,height)
  else {
    c.beginPath()
    c.roundRect(x,y,width,height,radius)
    c.fill()
  }
}
export function circle(c:Pen,x:number,y:number,r:number,fill:Fill) {
  c.beginPath()
  c.arc(x,y,Math.max(0,r),0,Math.PI*2)
  c.fillStyle=fill
  c.fill()
}
export function line(c:Pen,x1:number,y1:number,x2:number,y2:number,color:Fill,width=1) {
  c.beginPath()
  c.moveTo(x1,y1)
  c.lineTo(x2,y2)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
export function group(c:Pen,x:number,y:number,k:number,angle:number,draw:()=>void) {
  if(k<=0)return
  c.save()
  try{
    c.translate(x,y)
    c.rotate(angle)
    c.scale(k,k)
    draw()
  } finally {c.restore()}
}
export function fade(c:Pen,level:number,draw:()=>void) {
  if(level<=0)return
  c.save()
  c.globalAlpha*=clamp(level)
  try{draw()}finally{c.restore()}
}
export const slide = (t:number,a:number,b:number) => smooth(range(t,a,b))
