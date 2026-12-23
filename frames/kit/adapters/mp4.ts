/**
 * Flat, seekable ISO base media files for a single short film.
 * Input is H.264 in length-prefixed AVC form (no B frames), plus optional AAC-LC or Opus.
 * All media here fits in a 32-bit chunk and all tracks start at movie time 0.
 */
type Bytes = Uint8Array<ArrayBuffer>
const u8=(...n:number[])=>new Uint8Array(n)
const u16=(n:number)=>u8(n>>>8,n)
const u24=(n:number)=>u8(n>>>16,n>>>8,n)
const u32=(n:number)=>u8(n>>>24,n>>>16,n>>>8,n)
const chars=(str:string)=>new TextEncoder().encode(str)
const pad=(n:number)=>new Uint8Array(n)
const length=(blocks:Bytes[])=>blocks.reduce((total,block)=>total+block.byteLength,0)
const join=(...blocks:Bytes[])=>{
  const data=pad(length(blocks))
  let offset=0
  for(const block of blocks) {
    data.set(block,offset)
    offset+=block.length
  }
  return data
}
const box=(id:string,...body:Bytes[])=>join(u32(8+length(body)),chars(id),...body)
const full=(id:string,flags:number,...body:Bytes[])=>box(id,u8(0),u24(flags),...body)
const matrix=join(u32(65536),pad(12),u32(65536),pad(12),u32(0x40000000))

export type MovieVideo={
  width:number
  height:number
  fps:number
  duration:number
  avcC:Bytes
  frames:Bytes[]
  keys:number[]
}

export type MovieAudio={
  codec?:"aac"|"opus"
  /** Raw AAC-LC (without ADTS) or 20 ms stereo Opus packets. */
  units:Bytes[]
  priming:number
}
const audioRate=48000

/** The browser download uses the original stereo score encoded by FFmpeg. */
export function readAAC(stream:Bytes, priming=1024):MovieAudio {
  let offset=0
  const units:Bytes[]=[]
  while(offset<stream.length) {
    const h=stream.subarray(offset,offset+7)
    const channels=((h[2]&1)<<2)+(h[3]>>>6)
    const header=(h[1]&1)?7:9
    const size=((h[3]&3)<<11)+(h[4]<<3)+(h[5]>>>5)
    if(h.length!==7 || h[0]!==255 || (h[1]&246)!==240 || (h[2]>>>6)!==1 || ((h[2]>>2)&15)!==3 ||
      channels!==2 || (h[6]&3)!==0 || size<=header || offset+size>stream.length) {
      throw new Error("Expected stereo AAC-LC at 48 kHz")
    }
    units.push(stream.subarray(offset+header,offset+size))
    offset+=size
  }
  return {units,priming}
}

function sampleEntry(track:MovieVideo|MovieAudio){
  if("frames" in track) {
    return box("avc1",pad(6),u16(1),pad(16),u16(track.width),u16(track.height),
      u32(72<<16),u32(72<<16),pad(4),u16(1),u8(13),chars("Sodium Frames"),pad(18),u16(24),u16(65535),
      box("avcC",track.avcC))
  }
  if(track.codec==="opus") {
    const config=box("dOps",u8(0,2),u16(track.priming),u32(audioRate),u16(0),u8(0))
    return box("Opus",pad(6),u16(1),pad(8),u16(2),u16(16),pad(4),u16(audioRate),u16(0),config)
  }
  const desc=(tag:number,...parts:Bytes[])=>join(u8(tag,length(parts)),...parts)
  const config=desc(0x04,u8(0x40,0x15),u24(0x2000),u32(256000),u32(160000),desc(0x05,u8(0x11,0x90)))
  const info=full("esds",0,desc(0x03,u16(2),u8(0),config,desc(0x06,u8(2))))
  return box("mp4a",pad(6),u16(1),pad(8),u16(2),u16(16),pad(4),u16(audioRate),u16(0),info)
}

function trackBox(track:MovieVideo|MovieAudio,offset:number,duration:number) {
  const video="frames" in track
  const id=video?1:2
  const samples=video?track.frames:track.units
  const timescale=video?track.fps*1000:audioRate
  const cadence=video?1000:track.codec==="opus"?960:1024
  const header=full("tkhd",7,pad(8),u32(id),pad(4),u32(duration),pad(8),pad(4),
    u16(video?0:256),pad(2),matrix,u32(video?track.width*65536:0),u32(video?track.height*65536:0))
  const edit=box("edts",full("elst",0,u32(1),u32(duration),u32(video?0:track.priming),u16(1),u16(0)))
  const timing=full("mdhd",0,pad(8),u32(timescale),u32(samples.length*cadence),u16(0x55c4),pad(2))
  const handler=full("hdlr",0,pad(4),chars(video?"vide":"soun"),pad(12),chars(video?"Picture\0":"Stereo\0"))
  const mediaHeader=video?full("vmhd",1,pad(8)):full("smhd",0,pad(4))
  const dataInfo=box("dinf",full("dref",0,u32(1),full("url ",1)))
  const table=box("stbl",
    full("stsd",0,u32(1),sampleEntry(track)),
    full("stts",0,u32(1),u32(samples.length),u32(cadence)),
    ...(video?[full("stss",0,u32(track.keys.length),...track.keys.map(u32))]:[]),
    full("stsc",0,u32(1),u32(1),u32(samples.length),u32(1)),
    full("stsz",0,u32(0),u32(samples.length),...samples.map(sample=>u32(sample.length))),
    full("stco",0,u32(1),u32(offset)))
  return box("trak",header,edit,box("mdia",timing,handler,box("minf",mediaHeader,dataInfo,table)))
}

export function mp4(video:MovieVideo,audio?:MovieAudio) {
  const duration=Math.round(video.duration*audioRate)
  const videoLength=length(video.frames)
  const audioLength=audio?length(audio.units):0
  const ftyp=box("ftyp",chars("isom"),u32(512),chars("isomiso2avc1mp41"))
  const header=full("mvhd",0,pad(8),u32(audioRate),u32(duration),u32(65536),u16(256),
    pad(10),matrix,pad(24),u32(audio?3:2))
  const movie=(offset:number)=>box("moov",header,trackBox(video,offset,duration),
    ...(audio?[trackBox(audio,offset+videoLength,duration)]:[]))
  const moov=movie(ftyp.length+movie(0).length+8)
  const mdat=join(u32(videoLength+audioLength+8),chars("mdat"))
  return new Blob([ftyp,moov,mdat,...video.frames,...(audio?.units??[])],{type:"video/mp4"})
}
