import { clamp, mix, paint, type Cue, type FrameProps, type Motion } from "./frame.ts"

type Ctx = CanvasRenderingContext2D
export type Shot = {
  /** Absolute start time, in seconds. The next shot defines the end. */
  at: number
  name: string
  /** progress is local to this shot, seconds is absolute film time. */
  draw: (c: Ctx, progress: number, props: FrameProps, seconds: number) => void
}
export type Cut = Omit<Motion,"layer"|"draw"|"parts"> & {
  parts: Motion[]
  shots: Shot[]
}

/**
 * A cut is authored in seconds, including poster, samples, shots and cues.
 * The resulting Motion is normalized just like any other piece in the kit.
 */
export function compose({parts, shots, poster, samples, cues, ...info}: Cut): Motion {
  const fraction = (s: number) => clamp(s / info.duration)
  return {
    ...info,
    layer:"Sequences",
    prepare: parts.some(part=>part.prepare) ? async()=>{await Promise.all(parts.map(part=>part.prepare?.()))} : undefined,
    parts:[...new Set(parts.map(part=>part.id))],
    chapters:shots.map(({at,name})=>[fraction(at),name]),
    poster:fraction(poster),
    samples:samples.map(([at,label])=>[fraction(at),label]),
    cues:cues.map(event=>({...event,at:fraction(event.at)})).sort((a,b)=>a.at-b.at),
    draw(c,t,p){
      const seconds=t*info.duration
      let index=0
      while(index+1<shots.length && shots[index+1].at<=seconds+1e-9) index++
      const shot=shots[index]
      const end=shots[index+1]?.at ?? info.duration
      const progress=clamp((seconds-shot.at)/(end-shot.at))
      c.save()
      try { shot.draw(c,progress,p,seconds) } finally { c.restore() }
    },
  }
}

/** Place a piece inside the current camera transform. t is normalized. */
export function clip(
  c:Ctx, motion:Motion, t:number, props:Partial<FrameProps>={},
  x=0, y=0, w=1600, h=900,
) {
  if (w<=0 || h<=0) return
  c.save()
  try {
    c.translate(x,y)
    c.scale(w/1600,h/900)
    c.beginPath()
    c.rect(0,0,1600,900)
    c.clip()
    c.beginPath()
    motion.draw(c,clamp(t),{...motion.defaults,...props})
  } finally {
    c.restore()
    c.beginPath()
  }
}

/** Reuse a canvas as a texture, for example to pass one shot into a transition's images. */
export function surface(width=1600) {
  let canvas:HTMLCanvasElement|undefined
  return (motion:Motion,t:number,props:Partial<FrameProps>={}) => {
    if(!canvas) {
      canvas=document.createElement("canvas")
      canvas.width=width
      canvas.height=Math.round(width*9/16)
    }
    paint(canvas.getContext("2d")!,motion,t,props)
    return canvas
  }
}

/** Map cues to the same trim, speed and direction as the picture. Returns seconds. */
export function rescore(
  motion:Motion, start:number, end:number,
  {from=0, to=1, gain=1, pitch=0}: {from?:number;to?:number;gain?:number;pitch?:number}={},
): Cue[] {
  if(from===to) return []
  return motion.cues.flatMap(event=>{
    const t=(event.at-from)/(to-from)
    if(t<0 || t>1) return []
    return [{ ...event, at:mix(start,end,t), gain:(event.gain ?? .78)*gain, pitch:(event.pitch ?? 0)+pitch }]
  })
}
