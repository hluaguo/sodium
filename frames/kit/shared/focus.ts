import type { FilmPlan, SourceFrame, Time } from "./direct.ts"
import { draft } from "./draft.ts"
import type { Motion } from "./frame.ts"

export type Bounds = [left:number,top:number,width:number,height:number]
export type Viewport = [width:number,height:number]
export type FocusOptions = {
  target?:Bounds
  /** Omit this when supplying normalized coordinates. */
  viewport?:Viewport
  /** Run a live source motion in the screen, or freeze it at a named frame. */
  over?:Motion
  frame?:SourceFrame
  duration?:number
  name?:string
  id?:string
  title?:string
  subtitle?:string
  fps?:number
  /** Move the effect's named gestures without having to edit individual pins. */
  timing?:Record<string,Time>
}

export function screenBounds(target:Bounds|string,viewport:Viewport=[1,1]):Bounds {
  const [w,h]=viewport
  const row=typeof target==="string"?target.split(",").map(x=>x.trim()?Number(x):NaN):target
  if(row.length!==4||!(w>0&&h>0)||![...row,w,h].every(Number.isFinite))
    throw new Error("Give a target as left,top,width,height and a positive viewport.")
  const [x,y,width,height]=row
  if(x<0||y<0||width<=0||height<=0||x+width>w+1e-8||y+height>h+1e-8)
    throw new Error("Keep the full target inside the screen. Use a viewport for pixel bounds.")
  return [x/w,y/h,width/w,height/h]
}

/** A target lives in source coordinates. Screen moves map it through the
 * fitted input before animating. No camera arithmetic is needed in a brief. */
export function focus(move:Motion,options:FocusOptions={}):FilmPlan {
  if(!move.defaults.target)throw new Error(move.name+" is not a screen move. Run sodium frames focus for choices.")
  if(options.frame!==undefined&&!options.over)throw new Error("Choose a motion with --over to use a named source frame.")
  if(options.over?.music)throw new Error("Choose a visual piece for the screen.")
  const target=options.target?screenBounds(options.target,options.viewport):screenBounds(move.defaults.target)
  const plan=draft([move],{
    id:options.id??move.id+"-demo",name:options.name??move.name,fps:options.fps??60,
    duration:options.duration,props:{title:options.title??move.defaults.title,subtitle:options.subtitle??move.defaults.subtitle},
  })
  const shot=plan.shots[0]
  shot.props={...shot.props,target:target.join(",")}
  for(const [name,time] of Object.entries(options.timing??{})){
    if(!plan.marks||!Object.hasOwn(plan.marks,name))throw new Error("Unknown gesture “"+name+"”. Select a mark from this move.")
    plan.marks[name]=time
  }
  if(options.over){
    const source=options.over
    if(source.media?.length)plan.media=[...source.media]
    else delete plan.media
    const slot=plan.media?.includes("surface")?"software-surface":"surface"
    plan.plates={[slot]:{use:source.id,...(source.media?.length?{images:[...source.media]}:{}),
      ...(options.frame===undefined?{play:{at:0,until:plan.duration}}:{frame:options.frame})}}
    shot.images=[slot]
    plan.name=options.name??source.name+" / "+move.name
  }
  return plan
}
