import { clamp, paint, type Motion } from "../shared/frame.ts"
import { screenBounds, type Bounds } from "../shared/focus.ts"
import type { Player } from "../shared/playback.ts"
import { el } from "./ui.ts"

/** Work on an undistorted first frame. The playing picture may already
 * be magnified or masked, so it cannot supply accurate source coordinates. */
export function regionPicker(form:HTMLElement,piece:Motion,player:Player,changed:()=>void){
  if(!piece.defaults.target)return ()=>{}
  const root=document.createElement("details")
  root.className="screen-region"
  root.innerHTML='<summary>Screen region</summary><p>Drag around a control on the source, or enter its left, top, width and height as fractions of the screen.</p>'+
    '<canvas width="960" height="540" aria-label="Screen region selection"></canvas>'+
    '<form><input type="text" aria-label="Normalized screen bounds" spellcheck="false"><button>Apply</button></form><p role="status"></p>'
  form.append(root)
  const canvas=el<HTMLCanvasElement>("canvas",root)
  const c=canvas.getContext("2d")!
  const input=el<HTMLInputElement>("input",root)
  const status=el('[role="status"]',root)
  function fit(){
    const source=player.props.images?.[0]
    const aspect=source instanceof HTMLVideoElement?source.videoWidth/source.videoHeight:
      source instanceof HTMLImageElement?source.naturalWidth/source.naturalHeight:
      source instanceof HTMLCanvasElement||source instanceof ImageBitmap?source.width/source.height:16/9
    const w=Math.min(960,540*aspect),h=Math.min(540,960/aspect)
    return {w,h,x:(960-w)/2,y:(540-h)/2}
  }
  function draw(target:Bounds){
    if(!root.open)return
    const box=fit()
    const x=box.x+target[0]*box.w,y=box.y+target[1]*box.h,w=box.w*target[2],h=box.h*target[3]
    paint(c,piece,0,player.props)
    c.fillStyle="#06081380"
    c.beginPath()
    c.rect(0,0,960,540)
    c.rect(x,y,w,h)
    c.fill("evenodd")
    c.strokeStyle="#111827";c.lineWidth=7;c.strokeRect(x,y,w,h)
    c.strokeStyle="#f1ff6b";c.lineWidth=4;c.strokeRect(x,y,w,h)
  }
  const refresh=()=>{
    const target=screenBounds(player.props.target??piece.defaults.target!)
    input.value=target.map(v=>Number(v.toFixed(6))).join(", ")
    status.textContent=""
    draw(target)
  }
  root.ontoggle=refresh
  function apply(value:string){
    try{
      const bounds=screenBounds(value)
      player.update({target:bounds.join(",")})
      refresh()
      changed()
    }catch{
      status.textContent="Enter four numbers. Keep the whole region inside the screen."
    }
  }
  el<HTMLFormElement>("form",root).onsubmit=e=>{e.preventDefault();apply(input.value)}
  const position=(e:PointerEvent)=>{
    const box=fit(),r=canvas.getBoundingClientRect()
    const round=(n:number)=>Math.round(clamp(n)*10000)
    return {x:round(((e.clientX-r.left)/r.width*960-box.x)/box.w),y:round(((e.clientY-r.top)/r.height*540-box.y)/box.h)}
  }
  let start:ReturnType<typeof position>|undefined
  function select(e:PointerEvent):Bounds|undefined{
    if(!start||!canvas.hasPointerCapture(e.pointerId))return
    const end=position(e)
    return [Math.min(start.x,end.x)/10000,Math.min(start.y,end.y)/10000,Math.abs(start.x-end.x)/10000,Math.abs(start.y-end.y)/10000]
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    player.pause()
    canvas.setPointerCapture(e.pointerId)
    start=position(e)
  }
  canvas.onpointermove=e=>{
    const box=select(e)
    if(box)draw(box)
  }
  canvas.onpointerup=e=>{
    const box=select(e)
    if(!box)return
    start=undefined
    if(box[2]>.003&&box[3]>.003)apply(box.join(","))
    else refresh()
  }
  canvas.onpointercancel=()=>{start=undefined;refresh()}
  refresh()
  return refresh
}
