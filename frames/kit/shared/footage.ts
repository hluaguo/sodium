import { clamp, type FrameProps, type Motion } from "./frame.ts"

type MediaFile=File|URL|string|null|undefined
type Movie = {
  seek:(seconds:number)=>Promise<void>
  hold:(at:number)=>HTMLCanvasElement|undefined
  close:()=>void
}

// A canvas is the synchronous view of a decoded video. It can be passed to
// texture mappers, read by filters and drawn twice at different cut times.
const movies=new WeakMap<CanvasImageSource,Movie>()
export function moving(images?:FrameProps["images"]){
  return !!images?.some(image=>movies.has(image))
}
export async function seekMedia(images:FrameProps["images"],seconds:number){
  if(!images)return
  await Promise.all(images.map(image=>movies.get(image)?.seek(seconds)))
}
export function captureMedia(image:CanvasImageSource,at:number){
  return movies.get(image)?.hold(at)??image
}
export function releaseMedia(images:FrameProps["images"]){
  images?.forEach(image=>{movies.get(image)?.close();movies.delete(image)})
}
function wait(video:HTMLVideoElement,event:"loadeddata"|"seeked",signal:AbortSignal){
  return new Promise<void>((resolve,reject)=>{
    const stop=()=>{
      video.removeEventListener(event,ready)
      video.removeEventListener("error",fail)
      signal.removeEventListener("abort",fail)
    }
    const ready=()=>{stop();resolve()}
    const fail=()=>{
      stop()
      reject(signal.aborted?signal.reason:new Error("The browser could not decode this clip. Try H.264 MP4 or VP9 WebM."))
    }
    video.addEventListener(event,ready)
    video.addEventListener("error",fail)
    signal.addEventListener("abort",fail,{once:true})
    if(video.error||signal.aborted)fail()
  })
}

/** Load local files or URLs in media-slot order. A supplied movie is picture
 * only. Its physical seconds can be pinned independently of the film rate.
 * Call releaseMedia on teardown. Empty slots keep the art in the piece. */
export async function openMedia(motion:Motion,files:readonly MediaFile[]){
  const images:CanvasImageSource[]=[]
  try {
    for(const [i,given]of files.entries()){
      if(!given)continue
      const file=given instanceof URL?given.href:given
      const local=typeof file!=="string"
      const src=local?URL.createObjectURL(file):file
      const clip=local?file.type.startsWith("video/")||/\.(mp4|webm|m4v)$/i.test(file.name):
        /^data:video\//.test(src)||/\.(mp4|webm|m4v)(?:[?#]|$)/i.test(src)
      if(!clip){
        const image=new Image()
        try {
          image.src=src
          await image.decode()
          images[i]=image
        }finally{if(local)URL.revokeObjectURL(src)}
        continue
      }
      const video=document.createElement("video")
      const abort=new AbortController()
      video.muted=true
      video.playsInline=true
      video.preload="auto"
      const sheet=document.createElement("canvas")
      const canvas=sheet.getContext("2d")!
      const held=new Map<number,HTMLCanvasElement>()
      const label=motion.media?.[i]??String(i+1)
      let last=-1
      let queue=Promise.resolve()
      async function sample(at:number){
        abort.signal.throwIfAborted()
        const position=motion.sourceTime?.(label,at)??at
        const end=Math.max(0,video.duration-.0001)
        const time=clamp(position,0,end)
        if(last===time)return
        if(Math.abs(video.currentTime-time)>.000001||video.seeking){
          const changed=wait(video,"seeked",abort.signal)
          video.currentTime=time
          await changed
        }
        canvas.clearRect(0,0,sheet.width,sheet.height)
        canvas.drawImage(video,0,0)
        last=time
      }
      movies.set(sheet,{
        close(){
          abort.abort()
          video.removeAttribute("src")
          video.load()
          if(local)URL.revokeObjectURL(src)
          held.clear()
        },
        hold:at=>held.get(at),
        seek(at){
          const ready=queue.then(()=>sample(at))
          queue=ready.catch(()=>{})
          return ready
        },
      })
      images[i]=sheet
      const loaded=wait(video,"loadeddata",abort.signal)
      video.src=src
      await loaded
      if(!Number.isFinite(video.duration)||!video.videoWidth)throw new Error("Supply a seekable recording with a finite duration.")
      sheet.width=video.videoWidth
      sheet.height=video.videoHeight
      // A later shot may show the live clip and an earlier capture of the
      // same UI together. Resolve only the distinct capture instants once.
      for(const at of new Set(motion.captureTimes)){
        await sample(at)
        const still=document.createElement("canvas")
        still.width=sheet.width;still.height=sheet.height
        still.getContext("2d")!.drawImage(sheet,0,0)
        held.set(at,still)
      }
      await sample(motion.poster*motion.duration)
    }
    return images
  }catch(error){
    releaseMedia(images)
    throw error
  }
}
