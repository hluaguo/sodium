import { mkdtemp, rm } from "node:fs/promises"
import { existsSync } from "node:fs"
import { execFile } from "node:child_process"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { parseArgs, promisify } from "node:util"
import { fromCapture } from "../shared/take.ts"
import { root } from "./portable.mjs"
import { project, saveProject } from "./project.mjs"

const run=promisify(execFile)
const instructions='sodium frames shoot <url> --click "#save" --name "First save" --to ./demo\n'+
  "Actions include --click, --focus, --hover, --key and --idle. Choose one.\n"+
  "Record with --width 1600 --height 900 --duration 3500. Duration is milliseconds.\n"+
  "Direct with --open button-to-player --bridge paper-tear --close phone-screen.\n"+
  "The default cut stays on the app. --still-camera disables the push in.\n"+
  "Set --cursor arrow|dot|ring|none, --lead and --tail (seconds), --title, --accent or --ratio."

async function capture(args){
  const entry=process.env.SODIUM_CLI_ENTRY??resolve(root,"../sodium-mcp/src/cli.ts")
  const local=existsSync(entry)
  try{
    const {stdout}=await run(local?process.execPath:"sodium",[...local?[entry]:[],"capture",...args],{maxBuffer:32*1024*1024})
    return JSON.parse(stdout)
  }catch(error){
    if(error.code==="ENOENT")throw new Error("Use a local Sodium CLI with capture --video support.")
    throw new Error(error.stderr?.trim()||error.message)
  }
}

export async function shoot(args,catalog){
  const opts=["id","name","to","width","height","duration","click","hover","key","focus","region","theme",
    "lead","tail","cursor","open","close","bridge","title","subtitle","paper","ink","accent","ratio","fit"]
  const options=Object.fromEntries(opts.map(key=>[key,{type:"string"}]))
  for(const key of ["help","idle","still-camera","json","reduced-motion"])options[key]={type:"boolean"}
  const {values:v,positionals}=parseArgs({args,allowPositionals:true,options})
  if(v.help)return console.log(instructions)
  const actions=["click","focus","hover","key","idle"].filter(k=>v[k]!==undefined)
  if(positionals.length!==1||actions.length!==1)throw new Error(instructions)
  if(v.cursor&&!["arrow","dot","ring","none"].includes(v.cursor))throw new Error("Choose arrow, dot, ring or none for --cursor.")
  const width=v.width??"1600",height=v.height??"900"
  const part=(id,slots)=>{
    if(id==="none")return
    const item=catalog.find(item=>item.id===id)
    if((item?.media?.length??0)<slots)throw new Error("Choose a visual with "+slots+" media slot"+(slots>1?"s":"")+" for "+id+".")
    return item
  }
  const open=part(v.open??"none",1)
  const close=part(v.close??"none",1)
  if(!close&&v.bridge&&v.bridge!=="none")throw new Error("Use --bridge with a --close piece.")
  const bridge=close&&part(v.bridge??"none",2)
  const name=v.name??v.title??"Screen Take"
  const id=v.id??(name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"screen-take")
  if(!/^[a-z0-9-]+$/.test(id))throw new Error("Use lowercase letters, digits and dashes for --id.")
  const folder=await mkdtemp(join(tmpdir(),"sodium-frames-shoot-"))
  try{
    const video=join(folder,"screen.mp4")
    const args=[positionals[0],"--width",width,"--height",height,"--duration",v.duration??"3500","--video",video]
    for(const key of [...actions,"region","theme","reduced-motion"]){
      if(v[key]!==undefined)args.push("--"+key,...v[key]===true?[]:[v[key]])
    }
    const report=await capture(args)
    const plan=fromCapture(report.report??report,{
      id,name,open,close,bridge,cursor:v.cursor,viewport:[Number(width),Number(height)],follow:!v["still-camera"],
      lead:v.lead===undefined?undefined:Number(v.lead),tail:v.tail===undefined?undefined:Number(v.tail),
    })
    // Only the picture, coordinates and timing above are part of the project.
    const result=await project(plan,catalog,{...v,media:["screen="+video]})
    saveProject(result,v.to??id,v.json)
  }finally{
    await rm(folder,{recursive:true,force:true})
  }
}
