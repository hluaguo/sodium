import type { Stereo } from "../shared/sound.ts"
import type { MovieAudio } from "./mp4.ts"

/** The original mixes ship as AAC. New arrangements use an in-browser encoder
 * so neither the score nor any uploaded artwork leaves this device. */
export async function encodeAudio(track:Stereo,signal?:AbortSignal):Promise<MovieAudio> {
  if(typeof AudioEncoder==="undefined") throw new Error("Use the local render command to include this mix, or export the WAV separately.")
  const config:AudioEncoderConfig={codec:"opus",numberOfChannels:2,sampleRate:48000,bitrate:192000}
  if(track.rate!==48000||!(await AudioEncoder.isConfigSupported(config)).supported) {
    throw new Error("This browser cannot encode the new mix. Use the local MP4 command or export the WAV separately.")
  }
  const units:Uint8Array<ArrayBuffer>[]=[]
  let priming=312
  let failure:Error|undefined
  const encoder=new AudioEncoder({
    output(chunk,metadata) {
      const data=new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      units.push(data)
      const header=metadata?.decoderConfig?.description
      if(header){
        const view=ArrayBuffer.isView(header)
          ? new DataView(header.buffer,header.byteOffset,header.byteLength)
          : new DataView(header)
        if(view.byteLength>=19&&view.getUint32(0)===0x4f707573) priming=view.getUint16(10,true)
      }
    },
    error(e){failure=e},
  })
  try {
    encoder.configure(config)
    const frames=960
    const chunk=new Float32Array(frames*2)
    for(let start=0;start<track.left.length;start+=frames){
      signal?.throwIfAborted()
      if(failure) throw failure
      chunk.fill(0)
      chunk.set(track.left.subarray(start,start+frames))
      chunk.set(track.right.subarray(start,start+frames),frames)
      const data=new AudioData({
        format:"f32-planar",sampleRate:48000,numberOfFrames:frames,numberOfChannels:2,
        timestamp:Math.round(start/48000*1e6),data:chunk,
      })
      try {encoder.encode(data)} finally {data.close()}
      if(encoder.encodeQueueSize>32) await new Promise<void>(resolve=>encoder.ondequeue=()=>resolve())
    }
    await encoder.flush()
    if(failure) throw failure
    if(!units.length)throw new Error("The soundtrack encoder returned no samples.")
    return {units,priming,codec:"opus"}
  } finally {
    if(encoder.state!=="closed")encoder.close()
  }
}
