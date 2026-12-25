import { spawn, spawnSync } from "node:child_process"
import { crc32 } from "node:zlib"
import { mkdir, writeFile, readFile } from "node:fs/promises"
import { join } from "node:path"
import { once } from "node:events"
import { score, waveFile } from "../shared/sound.ts"
import type { Motion } from "../shared/frame.ts"
import { root, text } from "./portable.mjs"

const timbre=crc32(text("kit/shared/sound.ts"))
const cache=join(root,"node_modules",".frames-audio")

export function levelled(pcm:Uint8Array) {
  const { stderr }=spawnSync(process.env.FFMPEG_PATH || "ffmpeg",[
    "-hide_banner","-nostats","-i","pipe:0","-af","ebur128","-f","null","-",
  ],{input:pcm,encoding:"utf8"})
  const loudness=Number(stderr.match(/I:\s+(-?[\d.]+) LUFS\s+Threshold/)?.[1])
  if(!Number.isFinite(loudness))throw new Error("FFmpeg could not measure the loudness")
  return `volume=${(-14-loudness).toFixed(1)}dB,alimiter=limit=-1.5dB:attack=2:release=80:level=false`
}

export async function aac(piece:Motion,level=false) {
  const dir=join(cache,piece.id)
  const name=crc32(JSON.stringify([piece.cues,piece.duration,timbre,160,level]))
  const file=join(dir,String(name)+".aac")
  try {return await readFile(file)} catch {}
  const pcm=waveFile(score(piece))
  const job=spawn(process.env.FFMPEG_PATH || "ffmpeg",[
    "-loglevel","error","-f","wav","-i","pipe:0",...(level?["-af",levelled(pcm)]:[]),"-c:a","aac","-b:a","160k","-f","adts","pipe:1",
  ],{stdio:["pipe","pipe","inherit"]})
  const buffers:Buffer[]=[]
  job.stdout.on("data",chunk=>buffers.push(chunk))
  const done=once(job,"close")
  job.stdin.end(pcm)
  const [status]=await done
  if(status!==0)throw new Error("FFmpeg could not encode "+piece.id+" (exit "+status+")")
  const result=Buffer.concat(buffers)
  await mkdir(dir,{recursive:true})
  await writeFile(file,result)
  return result
}

/** A local script also loads from a file: URL, where browsers disallow fetch. */
export async function soundtrack(piece:Motion) {
  const audio=await aac(piece)
  return 'document.currentScript.dataset.aac="'+audio.toString("base64")+'"'
}

export async function tracks(pieces:Motion[],save:(id:string,audio:string)=>void) {
  const queue=pieces.slice()
  async function work(){
    for(let piece=queue.shift();piece;piece=queue.shift()){
      save(piece.id,await soundtrack(piece))
    }
  }
  await Promise.all([work(),work(),work()])
}
