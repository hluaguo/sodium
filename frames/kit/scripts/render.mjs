#!/usr/bin/env node
import { spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { once } from "node:events"
import { existsSync, readFileSync } from "node:fs"
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, extname } from "node:path"
import { parseArgs } from "node:util"
import { pathToFileURL } from "node:url"
import { readProps, lookup, stock, pageFor, root, filmFile, optionValues } from "./portable.mjs"
import { score, waveFile, musicFor } from "../shared/sound.ts"
import { loadFilm } from "./direct.mjs"
import { backboneInfo } from "../shared/backbone.ts"
import { frameCount } from "../shared/cadence.ts"
import { timebase } from "../shared/direct.ts"
import { dimensions, present } from "../shared/framing.ts"
import { subtitles } from "../shared/captions.ts"
import { midi } from "../shared/midi.ts"

const help = `Sodium Frames
  sodium frames render <piece|campaign|film.ts|film.json> <output.mp4|png|wav|mid|html|vtt|srt|glb> [options]

  --title TEXT       Replace the title
  --subtitle TEXT    Replace the secondary line
  --accent COLOR     Hex color, e.g. "#ff5725"
  --ink COLOR        Hex color
  --paper COLOR      Hex color
  --image PATH       Add an image or silent screen recording in slot order.
  --media NAME=PATH  Fill a named slot with PNG, WebP, JPEG, AVIF, MP4 or WebM.
                     Repeat for more inputs. Video uses the film's takes clock.
  --object PATH      Replace a product with a self-contained GLB. For several
                     products use --object piece-id=object.glb for each.
  --turn N           Turn the replacement around its vertical axis, in degrees
  --scale N          Multiply the replacement fit, default 1
  --props PATH       Read a JSON object with the same props
  --fps FPS          Video frame rate, default to the piece clock or 30
  --ratio RATIO      16:9 (default), 1:1, 4:5 or 9:16. Reads the matching film format.
  --fit MODE         Choose poster, cover or matte for social formats.
  --width PX         Output width, default 1920 in landscape and 1080 otherwise
  --no-captions      Deliver clean picture. Write .vtt or .srt separately.
  --at TIME          PNG or GLB time, action mark or poster (e.g. glaze-2f)
  --animate          Export the mechanism and camera as animation in GLB
  --board            Render the six labelled key frames together as a PNG
  --silent           Omit the stereo score from MP4
  --cache FOLDER     Keep numbered PNG frames and resume interrupted MP4 renders
  --bgm RULE         Use a BGM framework with this shot. Repeat to layer rules.
  --level N          Music level from 0 to 1
  --fx N             Effects level from 0 to 1
  --plan PATH        JSON music brief with tempo, cuts, scale degrees and voices
  --stem NAME        Isolate drums, bass, harmony, melody or texture. Repeatable.

HTML, stereo WAV and MIDI use Node alone. PNG and MP4 use playwright-core
and Chromium. MP4 also uses FFmpeg on your PATH. Set
CHROME_PATH or FFMPEG_PATH to point to a specific installation.`

const string = {type:"string"}
const flag = {type:"boolean"}
const { values, positionals:[id,output] } = parseArgs({
  args:optionValues(process.argv.slice(2)),
  options:{
    cache:string, help:flag, board:flag, silent:flag, animate:flag, fps:string, width:string, at:string, props:string,
    ratio:string,fit:string,"no-captions":flag,
    title:string, subtitle:string, ink:string, paper:string, accent:string,
    image:{type:"string", multiple:true},media:{type:"string", multiple:true},
    object:{type:"string",multiple:true},turn:string,scale:string,
    bgm:{type:"string",multiple:true},level:string,fx:string,plan:string,stem:{type:"string",multiple:true},
  },
  allowPositionals:true,
})

function numeric(name, value, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n) || n<min || n>max) throw new Error(name+" must be between "+min+" and "+max)
  return n
}

async function openChromium() {
  if(process.env.SODIUM_BROWSER)return (await import(process.env.SODIUM_BROWSER)).launchBrowser()
  const {chromium} = await import("playwright-core").catch(()=>{
    throw new Error("Install playwright-core in the kit folder, then point CHROME_PATH at your Chromium executable.")
  })
  const executablePath = [process.env.CHROME_PATH, "/usr/bin/chromium", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p=>p && existsSync(p))
  return chromium.launch({executablePath})
}

async function importPiece(path) {
  return (await import(pathToFileURL(join(root,path)).href)).default
}

async function readMix(piece) {
  const mix={}
  if(values.level!==undefined)mix.level=numeric("--level",values.level,0,1)
  if(values.fx!==undefined)mix.effects=numeric("--fx",values.fx,0,1)
  if(values.plan)mix.plan=JSON.parse(readFileSync(values.plan,"utf8"))
  if(values.bgm)mix.rules=await Promise.all(values.bgm.map(async id=>{
    const file=/^[a-z0-9-]+$/.test(id)&&lookup(id)
    if(!file)throw new Error("BGM rule not found. Use the full kit or add its source first.")
    const rule=await importPiece(file)
    if(!rule.music)throw new Error(id+" is not a BGM framework.")
    return rule
  }))
  if(values.stem){
    const options=new Set([piece,...mix.rules??[]].map(rule=>rule.music?.role).filter(Boolean))
    if(!mix.rules?.length)for(const cue of piece.cues)if(cue.stem)options.add(cue.stem)
    if(!options.size)throw new Error("Choose a BGM rule before selecting stems.")
    if(values.stem.some(stem=>!options.has(stem)))throw new Error("Available stems: "+[...options].join(", "))
    mix.stems=values.stem
  }
  return mix
}

async function frame(page,at) {
  const encoded = await page.evaluate(async t=>{
    const {canvas,paint,motion,player,seekMedia}=window.framesPiece
    await seekMedia(player.props.images,t*motion.duration)
    paint(canvas.getContext("2d"),motion,t,player.props)
    return canvas.toDataURL("image/png").split(",")[1]
  },at)
  return Buffer.from(encoded,"base64")
}

async function video(page, dir, piece, mix, html, width, height) {
  const duration=piece.duration
  const fps = numeric("--fps",values.fps ?? piece.fps ?? backboneInfo(piece)?.fps ?? 30,1,120)
  const count = frameCount(duration,fps)
  // Each folder identifies one exact picture, its inputs and its timebase.
  // Write a complete PNG before making it visible to a second render.
  const key=values.cache&&createHash("sha256").update(html).update([fps,width,height,count].join("/")).digest("hex").slice(0,24)
  const folder=key&&join(values.cache,key)
  if(folder)await mkdir(folder,{recursive:true})
  async function pixels(i){
    const location=folder&&join(folder,String(i).padStart(6,"0")+".png")
    if(location&&existsSync(location))return readFile(location)
    const bytes=await frame(page,i/(duration*fps))
    if(location){
      const tmp=location+"."+process.pid+".tmp"
      await writeFile(tmp,bytes)
      await rename(tmp,location)
    }
    return bytes
  }
  const input = ["-f","image2pipe","-framerate",String(fps),"-c:v","png","-i","pipe:0"]
  if(!values.silent){
    const soundtrack = join(dir,"sound.wav")
    await writeFile(soundtrack,waveFile(score(piece,48000,mix)))
    input.push("-i",soundtrack,"-c:a","aac","-b:a","192k")
  }
  const encoder=spawn(process.env.FFMPEG_PATH ?? "ffmpeg",[
    "-y","-hide_banner","-loglevel","error",...input,
    "-c:v","libx264","-threads","4","-crf","16",
    "-vf","scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709",
    "-color_range","tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-movflags","+faststart","-t",String(duration),output,
  ],{stdio:["pipe","inherit","inherit"]})
  let failure
  const done=once(encoder,"close").catch(error=>{failure=error;return [-1]})
  encoder.stdin.on("error",error=>{failure ??= error})
  try {
    for(let i=0;i<count;i++){
      const bytes=await pixels(i)
      if(failure) throw failure
      if(!encoder.stdin.write(bytes)) await once(encoder.stdin,"drain")
      if(i%Math.ceil(fps)===0) process.stderr.write("\r"+id+" · "+(i+1)+" / "+count)
    }
    encoder.stdin.end()
    const [code]=await done
    if(failure) throw failure
    if(code!==0) throw new Error("FFmpeg exited with code "+code)
    process.stderr.write("\r"+id+" · "+count+" / "+count+"\n")
  } finally {
    if(encoder.exitCode===null) encoder.kill()
  }
}

async function render() {
  if(!id || !output || values.help) {
    console.log(help)
    if(!values.help) process.exitCode=1
    return
  }
  const input=filmFile(id)
  const authored=input?await loadFilm(input):undefined
  const file = authored?.entry ?? (/^[a-z0-9-]+$/.test(id) && lookup(id))
  if(!file) throw new Error("Piece not found: "+id)
  const type = extname(output).toLowerCase()
  if(values.animate&&type!==".glb")throw new Error("Use --animate with GLB output.")
  const piece=authored?.film??await importPiece(file)
  const mix=await readMix(piece)
  if(piece.music&&[".mid",".midi",".wav"].includes(type)&&!values.plan) {
    throw new Error("Supply --plan with your own music brief to render this framework.")
  }
  if(piece.music&&type===".mp4")throw new Error("Choose a visual piece and attach the framework with --bgm.")
  if(type===".wav")return writeFile(output,waveFile(score(piece,48000,mix)))
  if(type===".mid"||type===".midi"){
    const music=musicFor(piece,mix)??(piece.cues.some(cue=>cue.stem)?{
      duration:piece.duration,bpm:piece.plan?.bpm??120,meter:piece.plan?.music?.meter??4,
      cues:piece.cues.filter(cue=>cue.stem),
    }:undefined)
    if(!music)throw new Error("Use a BGM framework for MIDI.")
    if(mix.stems)music.cues=music.cues.filter(cue=>mix.stems.includes(cue.stem))
    return writeFile(output,midi(music,piece.name))
  }
  if(type===".vtt"||type===".srt")return writeFile(output,subtitles(piece,type.slice(1),readProps(piece,values)))
  if(type===".glb"&&!piece.model)throw new Error("Choose a Three.js sculpture for GLB export. Use frames find --model.")
  if(![".mp4",".png",".html",".glb"].includes(type)) throw new Error("Use .mp4, .png, .glb, .wav, .mid, .vtt, .srt or .html for the output.")
  const ratio=values.ratio??"16:9"
  const framing={ratio,...(values.fit?{fit:values.fit}:{}),...(values["no-captions"]?{captions:false}:{})}
  const {width,height}=dimensions(ratio,values.width===undefined?undefined:numeric("--width",values.width,16,7680))
  if(!Number.isInteger(width)||height>7680)throw new Error("Use whole pixel dimensions up to 7680.")
  if(type===".mp4"&&(width%2||height%2))throw new Error("H.264 requires even pixel dimensions. Try the default width for this ratio.")
  present(piece,framing)
  const rules=mix.rules?.map(rule=>lookup(rule.id))
  await stock(authored?.files??[file])
  const html = pageFor(file,readProps(piece,values),authored?.bundle(rules),{...mix,rules},framing)
  if(type===".html") {
    await writeFile(output,html)
    return
  }
  const dir=await mkdtemp(join(tmpdir(),"sodium-frames-"))
  let browser
  try {
    const screen=join(dir,"screen.html")
    await writeFile(screen,html)
    browser=await openChromium()
    const page=await browser.newPage({offline:true})
    const crashed=page.waitForEvent("pageerror",{timeout:0}).then(error=>{throw error})
    crashed.catch(()=>{})
    await page.goto(pathToFileURL(screen).href)
    await Promise.race([crashed,page.waitForFunction(()=>!!window.framesPiece||!!window.framesError)])
    page.on("pageerror",e=>console.error(e.message.slice(0,240)))
    const issue=await page.evaluate(()=>window.framesError)
    if(issue)throw new Error(issue)
    const {duration,poster}=await page.evaluate(({width,height})=>{
      const {canvas,motion}=window.framesPiece
      canvas.width=width
      canvas.height=height
      return {duration:motion.duration,poster:motion.poster}
    },{width,height})
    const position=()=>{
      if(values.at===undefined||values.at==="poster")return poster
      const at=piece.time?piece.time(values.at):timebase(backboneInfo(piece)??{}).read(values.at)
      return numeric("--at",at,0,duration)/duration
    }
    if(type===".glb"){
      const t=position()
      const animated=values.animate?{duration,name:piece.name,fps:numeric("--fps",values.fps??backboneInfo(piece)?.fps??30,1,120)}:undefined
      const encoded=await page.evaluate(async ({t,animated})=>{
        const {motion,player,seekMedia}=window.framesPiece
        await seekMedia(player.props.images,t*motion.duration)
        const data=new Uint8Array(await motion.model.binary(t,player.props,animated))
        const chunks=[]
        for(let i=0;i<data.length;i+=16383)chunks.push(btoa(String.fromCharCode(...data.subarray(i,i+16383))))
        return chunks.join("")
      },{t,animated})
      await writeFile(output,Buffer.from(encoded,"base64"))
    }else if(type===".png"&&values.board){
      const data=await page.evaluate(async()=>{
        const {motion,player,contactSheet}=window.framesPiece
        return (await contactSheet(motion,player.props)).toDataURL("image/png").split(",")[1]
      })
      await writeFile(output,Buffer.from(data,"base64"))
    }else if(type===".png"){
      await writeFile(output,await frame(page,position()))
    } else await video(page,dir,piece,mix,html,width,height)
  } finally {
    await browser?.close()
    await rm(dir,{recursive:true,force:true})
  }
}
render().catch(error=>{console.error(error.message);process.exitCode=1})
