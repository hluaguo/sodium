import { clamp, range, smooth, TAU } from "./frame.ts"

type XY = [number,number]
export type CursorKey = {
  at: number
  x: number
  y: number
  down?: boolean
  incoming?: XY
  outgoing?: XY
}

/** A pointer track with cubic handles in design coordinates and explicit button edges. */
export function cursorAt(keys:readonly CursorKey[],time:number) {
  let i=0
  while(i<keys.length-1 && time>=keys[i+1].at) i++
  const start=keys[i], end=keys[i+1]??start
  const u=end.at===start.at?0:smooth(range(time,start.at,end.at))
  const a=start.outgoing??[start.x,start.y]
  const b=end.incoming??[end.x,end.y]
  function slice(x:number,h:number,k:number,y:number) {
    return x*(1-u)**3+3*h*u*(1-u)**2+3*k*u*u*(1-u)+y*u**3
  }
  let press=-Infinity,release=-Infinity,down=false
  for(let j=0;j<=i;j++){
    if(keys[j].at>time)break
    if(keys[j].down===false && down) release=keys[j].at
    if(keys[j].down===true && !down) press=keys[j].at
    down=keys[j].down??down
  }
  return {x:slice(start.x,a[0],b[0],end.x),y:slice(start.y,a[1],b[1],end.y),down,press,release,index:i}
}

export type CursorTrack<T> = {
  /** Point and handles are relative to the unzoomed shot. */
  keys:(Omit<CursorKey,"at"> & {at:T})[]
  style?:"arrow"|"dot"|"ring"
  color?:string
  size?:number
  gain?:number
}
export function pointerTrack<T>(data:CursorTrack<T>,time:(t:T)=>number){
  if(!data.keys?.length)throw new Error("Give the cursor at least one position.")
  const pixel=([x,y]:XY):XY=>[x*1600,y*900]
  const keys=data.keys.map(k=>({
    at:time(k.at),x:k.x*1600,y:k.y*900,down:k.down,
    incoming:k.incoming&&pixel(k.incoming),outgoing:k.outgoing&&pixel(k.outgoing),
  })).sort((a,b)=>a.at-b.at)
  const down:CursorKey[]=[],up:CursorKey[]=[]
  let pushed=false
  for(const key of keys){
    if(!Number.isFinite(key.x+key.y))throw new Error("Use numeric cursor coordinates.")
    if(key.down===undefined||pushed===key.down)continue
    pushed=key.down
    if(pushed)down.push(key)
    else up.push(key)
  }
  const size=data.size??1
  const style=data.style??"arrow"
  const before=keys[0].at
  const after=keys.at(-1)!.at
  function locate(t:number){
    if(t<before-.09||t>after+.44)return
    const state=cursorAt(keys,t)
    return {x:state.x/1600,y:state.y/900,down:state.down}
  }
  return {
    locate,down,up,
    paint(c:CanvasRenderingContext2D,t:number,accent:string){
      const sample=locate(t)
      if(!sample)return
      const {x,y,press,release,down}=cursorAt(keys,t)
      const color=data.color==="$accent"||!data.color?accent:data.color
      const age=t-press,elapsed=t-release
      const pop=down?-.162:.164*Math.sin(37*elapsed)*Math.exp(-12*elapsed)
      const k=size*(1+(Number.isFinite(pop)?pop:0))
      c.save()
      c.translate(x,y)
      c.scale(k,k)
      c.globalAlpha*=clamp((t-before+.09)/.09)*clamp((after+.44-t)/.23)
      if(age>=0&&age<.476){
        const d=1-age/.476
        c.save()
        c.globalAlpha*=d
        c.beginPath()
        c.arc(0,0,17+49*(1-d**3),0,TAU)
        c.lineWidth=2+5*d
        c.strokeStyle=color
        c.shadowBlur=4;c.shadowColor="#180f0d99"
        c.stroke()
        c.restore()
      }
      if(style!=="ring"){
        c.shadowColor="#150e199e";c.shadowBlur=9;c.shadowOffsetY=5
        c.beginPath()
        if(style==="arrow"){
          c.moveTo(0,0);c.lineTo(3,54);c.lineTo(16,42);c.lineTo(27,63)
          c.lineTo(39,57);c.lineTo(28,36);c.lineTo(47,35);c.closePath()
        }else c.arc(0,0,15,0,TAU)
        c.lineWidth=5;c.strokeStyle="#fff";c.lineJoin="round"
        c.stroke()
        c.shadowColor="transparent"
        c.fillStyle=color;c.fill()
      }
      c.restore()
    },
  }
}
