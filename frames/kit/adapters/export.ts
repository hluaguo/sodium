import { moving, seekMedia } from "../shared/footage.ts"
import { frameCount } from "../shared/cadence.ts"
import { dimensions, present, type Framing, type Ratio } from "../shared/framing.ts"
import { paint, type FrameProps, type Motion } from "../shared/frame.ts"
import { mp4, readAAC, type MovieVideo, type MovieAudio } from "./mp4.ts"

export type MovieOptions={
  width?:1280|1920|3840
  fps?:24|25|30|60
  framing?:Framing
  /** Optional 48 kHz AAC-LC stereo in ADTS framing, or packets from encodeAudio. */
  audio?:Uint8Array<ArrayBuffer>|MovieAudio
  onProgress?:(fraction:number)=>void
  signal?:AbortSignal
}
const bytes=(input:AllowSharedBufferSource)=>ArrayBuffer.isView(input)
  ? new Uint8Array(input.buffer,input.byteOffset,input.byteLength).slice()
  : new Uint8Array(input).slice()

const videoConfig=(width:number,height:number,fps:number):VideoEncoderConfig=>({
  codec:width*height>1920*1080?"avc1.420034":"avc1.42002a",
  width,height,framerate:fps,
  bitrate:Math.round(width*height*(fps>30?10:7.5)),
  latencyMode:"realtime",
  avc:{format:"avc"},
})
const encodes=async(config:VideoEncoderConfig)=>
  typeof VideoEncoder!=="undefined"&&!!(await VideoEncoder.isConfigSupported(config)).supported
export async function canExport(ratio:Ratio="16:9",fps=30){
  const {width,height}=dimensions(ratio)
  try{return await encodes(videoConfig(width,height,fps))}catch{return false}
}
const turn=()=>new Promise<void>(resolve=>{
  const {port1,port2}=new MessageChannel()
  port1.onmessage=()=>{port1.close();resolve()}
  port2.postMessage(0)
})

/** Render at integer frame times, regardless of display refresh rate or CPU load. */
export async function exportMovie(motion:Motion,props:Partial<FrameProps>={},options:MovieOptions={}) {
  const {width:master=1920,fps=30,signal,onProgress}=options
  const movie=present(motion,options.framing)
  const {width,height}=dimensions(movie.ratio,movie.ratio==="16:9"?master:master*9/16)
  const config=videoConfig(width,height,fps)
  if(!await encodes(config)){
    throw new Error("H.264 encoding is unavailable in this browser. Try Chromium or use the MP4 command in Quick start.")
  }
  await motion.prepare?.()
  const audio=options.audio instanceof Uint8Array?readAAC(options.audio):options.audio
  const canvas=document.createElement("canvas")
  canvas.width=width
  canvas.height=height
  const c=canvas.getContext("2d",{alpha:false})!
  const frames=frameCount(motion.duration,fps)
  const video:MovieVideo={width,height,fps,duration:motion.duration,frames:[],keys:[],avcC:new Uint8Array()}
  let failure:Error | undefined
  let stamp=-Infinity
  const encoder=new VideoEncoder({
    output(chunk,meta) {
      if(stamp>=chunk.timestamp) {
        failure=new Error("The encoder reordered frames. Use the local MP4 command for this device.")
        return
      }
      stamp=chunk.timestamp
      const config=meta?.decoderConfig?.description
      if(config&&video.avcC.length===0)video.avcC=bytes(config)
      const data=new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      video.frames.push(data)
      if(chunk.type==="key")video.keys.push(video.frames.length)
    },
    error(error){failure=error},
  })
  try {
    encoder.configure(config)
    for(let i=0;i<frames;i++){
      signal?.throwIfAborted()
      if(failure)throw failure
      if(moving(props.images))await seekMedia(props.images,i/fps)
      paint(c,movie,i/fps/motion.duration,props)
      const us=(j:number)=>Math.round(j*1e6/fps)
      const frame=new VideoFrame(canvas,{timestamp:us(i),duration:us(i+1)-us(i),alpha:"discard"})
      try {encoder.encode(frame,{keyFrame:i%(fps*2)===0})}
      finally{frame.close()}
      if(encoder.encodeQueueSize>=5)await encoder.flush()
      if(i%4===0){
        onProgress?.(i/frames)
        await turn()
      }
    }
    await encoder.flush()
    signal?.throwIfAborted()
    if(failure)throw failure
    if(!video.avcC.length || video.frames.length!==frames)throw new Error("Incomplete picture track. Use the MP4 command in Quick start.")
    onProgress?.(1)
    return mp4(video,audio)
  } finally {
    if(encoder.state!=="closed")encoder.close()
    canvas.width=0
  }
}
