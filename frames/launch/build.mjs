import { createHash } from "node:crypto"
import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, mkdtempSync, renameSync, rmSync } from "node:fs"
import { basename, join, resolve } from "node:path"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { setBoards } from "./boards.mjs"
import { posts,copySheet } from "./posts.mjs"
import { read,root,typefaces } from "../kit/scripts/portable.mjs"
import { loadFilm } from "../kit/scripts/direct.mjs"
import { subtitles } from "../kit/shared/captions.ts"
import { timebase } from "../kit/shared/direct.ts"

const cache=join(root,"node_modules/.frames-launch")
const output=join(root,"dist/launch")
const requested=process.argv.slice(2)
const selected=requested.length?posts.filter(row=>requested.includes(row.id)):posts
const base=process.env.FRAMES_PUBLIC_URL?.replace(/\/?$/,"/")
if(!selected.length)throw new Error("Choose a launch name from "+posts.map(row=>row.id).join(", ")+".")
mkdirSync(cache,{recursive:true})
mkdirSync(output,{recursive:true})
const render=async(...args)=>{
  const task=spawn(process.execPath,["kit/scripts/render.mjs",...args],{cwd:root,stdio:"inherit"})
  const [code]=await once(task,"close")
  if(code)throw new Error("Could not produce "+basename(args[1])+".")
}

async function deliver(row){
  const {id,hero,ratio,fps}=row
  const dir=join(output,id)
  mkdirSync(dir,{recursive:true})
  const input=resolve(root,"kit/films/"+id+".json")
  const {plan,film,bundle}=await loadFilm(input)
  const files=bundle()
  const cli=["--ratio",ratio,"--no-captions"]
  const stamp=createHash("sha256").update(JSON.stringify([hero,fps,ratio,plan]))
  for(const name of ["preview.html","render.mjs","portable.mjs","direct.mjs"])stamp.update(read("kit/scripts/"+name))
  for(const entry of files.values())stamp.update(entry.code)
  stamp.update(typefaces().inline)
  const folder=join(cache,id+"-"+stamp.digest("hex").slice(0,18))
  const path=join(dir,"film.json")
  writeFileSync(path,JSON.stringify({...plan,$schema:"./film.schema.json"},null,2)+"\n")
  writeFileSync(join(dir,"film.schema.json"),read("kit/film.schema.json"))
  writeFileSync(join(dir,"post.md"),copySheet(row,film,base))
  for(const ext of ["vtt","srt"])writeFileSync(join(dir,"captions."+ext),subtitles(film,ext))
  if(!existsSync(folder)){
    const partial=folder+".partial"
    const temp=mkdtempSync(join(cache,"export-"))
    try{
      await render(path,join(temp,"cover.png"),"--at",hero,...cli)
      await render(path,join(temp,"board.png"),"--board",...cli)
      await render(path,join(temp,id+".mp4"),"--fps",String(fps),...cli,"--cache",partial)
      renameSync(temp,folder)
      rmSync(partial,{recursive:true,force:true})
    }finally{if(existsSync(temp))rmSync(temp,{recursive:true,force:true})}
  }
  for(const name of ["cover.png","board.png",id+".mp4"])copyFileSync(join(folder,name),join(dir,name))
  console.log("Ready · "+film.name)
}
const jobs=selected.slice()
async function worker(){
  while(jobs.length)await deliver(jobs.shift())
}
await Promise.all(Array.from({length:Math.min(selected.length,2)},worker))
const films=posts.filter(({id})=>existsSync(join(output,id,id+".mp4"))&&existsSync(join(output,id,"film.json")))
if(films.length===posts.length){
  const intro=films.map(({id,audience,ratio})=>{
    const plan=JSON.parse(readFileSync(join(output,id,"film.json"),"utf8"))
    const duration=timebase(plan).read(plan.duration)
    return "- ["+plan.name+"](./"+id+"/post.md) · "+audience+" · "+ratio+" · "+Number(duration.toFixed(3))+"s"
  })
  const boards=await setBoards(output)
  const sheet=[
    "# Sodium Frames launch materials","",
    "Use each original MP4 with sound. The six-frame board shows the change in a reply. Include the exact Sodium CLI command under each post so viewers can start their own edit.","",
    ...intro,"",
    "## Collections","",boards,"",
    "Use the ID under a frame with `sodium frames show` or `sodium frames add`.","",
    "Each film has a cover, two caption formats, the brief and schema, post copy and a video description. Run sodium frames init with the film ID to create a working folder with source and local media.","",
    "Every scene is illustrated. Read the production notes beside each post.","",
  ].join("\n")
  writeFileSync(join(output,"README.md"),sheet)
  console.log("Launch · "+posts.length+" films → "+output)
}
