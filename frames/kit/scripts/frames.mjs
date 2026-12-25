#!/usr/bin/env node
import { readFileSync, realpathSync, existsSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import { directions } from "../shared/styles.ts"
import { discover, summary } from "../shared/search.ts"
import { folders } from "../shared/layers.ts"
import { fromCapture } from "../shared/take.ts"
import { focus, screenBounds } from "../shared/focus.ts"
import { draft } from "../shared/draft.ts"
import { backbone, backboneInfo } from "../shared/backbone.ts"
import { direct, sources } from "../shared/direct.ts"
import { blueprint, describe, loadFilm } from "./direct.mjs"
import { casting, init, library, skill, writeFiles, project, saveProject } from "./project.mjs"
import { sourceOf, stock, lookup, typefaces, root, read, filmFile, films, inCode, listed, optionValues } from "./portable.mjs"

const [command="help",...args]=process.argv.slice(2)
const help=`Sodium Frames · sodium frames <command>
  styles [style or family]   Read visual directions and source edits
  find [description]         Rank a shortlist by purpose, inputs and duration
  list [search terms]         Find pieces by name, layer, tag or technique
  show <piece>               Show the timeline, media slots and file path
  films                      Browse ready-to-edit campaigns
  init <id|film> [--to dir]  Start a folder with a campaign, a piece or your own film
  preview <film> [--port n]  Watch a film.ts or film.json while you edit it
  add <piece...> [--to dir]  Copy film(), the pieces and their fonts to ./src or dir
  skill [--to dir]           Read the agent skill or copy it into a skills folder
  focus [move]               Direct a target on a screen or live piece
  backbone [piece]           List timing patterns or write a film with movable action marks
  brief <piece...|film.ts>   Write a film as JSON to stdout
  shoot <url> --click <css>  Record a real gesture and start a product film\n  take <capture.json>        Import recorded timing, pointer and gestures
  inspect <id|film> [--at t] Show the cut list or trace a named moment
  render <id|film> <output>  Render MP4, PNG, GLB, WAV, MIDI, captions or HTML

A film is one TypeScript file, film.ts, that exports film({ ... }).
Try sodium frames init release-day, then npm run preview in release-day.
Use --json with find, films, list, init, add or show for a machine-readable result.
Try styles "Art Deco" --json or find --style "Retro & Mid-Century" --json
Try find --model --json for Three.js sculptures or find --object for replaceable products.\nUse init or render with --object product.glb --turn 25 --scale 1.
Try init kiln-turn --cast dive-timer --pose Surface --turn 4 --scale 1.2
Try find "photo becomes a paper print" --inputs 1 --max 6 --limit 4 --json
Try focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --at poster --to ./year
Try backbone --json to see action names and recording slots.
Try backbone verb-director --mark revolve=36f --fill Trace=curve-editor --to ./wheel
Use --fill slot=piece for live artwork, --media slot=file with --to for a recording.
Try focus focus-push --viewport 1440x900 --target 75,380,1110,128 --screen app.mp4 --to ./read
With no --to, focus prints the film brief. Run focus --json to list screen moves.
Try brief playbill paper-tear loudhailer cut-accents --duration 9 > shot.json
Options for brief include --id --name --duration --fps --bpm --title --subtitle.
Try shoot http://localhost:5173 --click "#save" --name "First save" --to ./proof\nTry take report.json --viewport 1600x900 --open button-to-player --close phone-screen
Options for take include --cursor arrow|dot|ring|none, --lead, --tail, --bridge and --follow.
Supply the recording at render time with --media screen=recording.mp4.`

export async function entries(){
  const registryPath=resolve(root,"kit/registry.ts")
  if(!existsSync(registryPath)) return JSON.parse(read("registry.json").toString()).pieces
  const {registry}=await import(pathToFileURL(registryPath).href)
  const parts={}
  for(const category of folders){
    const folder="kit/"+category+"/"
    for(const file of readdirSync(resolve(root,folder))){
      if(!file.endsWith(".ts")) continue
      const path=folder+file
      try{parts[path]=(await import(pathToFileURL(resolve(root,path)).href)).default}
      catch(cause){throw new Error(path+" cannot load outside a browser: "+cause.message+". Create Path2D, canvas and image objects inside draw.",{cause})}
    }
  }
  return registry(parts)
}

async function artDirection(query){
  const path=resolve(root,"kit/collections.ts")
  if(!existsSync(path))throw new Error("Open the full kit for the style index.")
  const {collections}=await import(pathToFileURL(path).href)
  return directions(collections,query)
}

const seconds=value=>Number(value.toFixed(2))+"s"

async function add(){
  const {values,positionals}=parseArgs({args,allowPositionals:true,options:{to:{type:"string"},json:{type:"boolean"}}})
  if(!positionals.length)throw new Error("Choose pieces, e.g. sodium frames add sea-chart --to ./src")
  const folder=resolve(values.to??"src")
  const virtual=new Map()
  const shots=[]
  const paths=positionals.map(id=>{
    const plan=filmFile(id)
    if(inCode(plan)){
      shots.push(plan)
      return plan
    }
    if(plan){
      const {entry,source,files}=blueprint(plan)
      shots.push(...files)
      virtual.set(entry,source)
      return entry
    }
    const file=/^[a-z0-9-]+$/.test(id) && lookup(id)
    if(!file) throw new Error("Unknown piece: "+id)
    shots.push(file)
    return file
  })
  await stock(shots)
  const bundle=sourceOf([...paths,...library],virtual)
  const names=paths.map(path=>path.startsWith(root)?path.slice(root.length):path)
  const files=new Map(bundle)
  for(const [path,asset] of bundle.assets)files.set(path,asset)
  for(const [path,value] of Object.entries(typefaces().assets)) files.set("kit/"+path,value)
  files.set("kit/LICENSE",existsSync(resolve(root,"LICENSE"))?read("LICENSE"):read("../LICENSE"))
  const added=writeFiles(folder,files)
  if(values.json)return console.log(JSON.stringify({folder,added,entries:names,css:"kit/fonts.css"},null,2))
  console.log("Added "+added.length+" files in "+resolve(folder,"kit"))
  console.log('Load "./kit/fonts.css", then import film and mount from "./kit/index.ts" and the pieces from')
  for(const path of names)console.log("  ./"+path)
}

async function cli(){
  if(command==="render"){
    process.argv.splice(2,1)
    await import("./render.mjs")
    return
  }
  if(command==="preview")return (await import("./preview.mjs")).preview(args)
  if(command==="init")return init(args,await entries())
  if(command==="films"){
    const result=listed(await films())
    if(args.includes("--json"))return console.log(JSON.stringify(result,null,2))
    for(const {id,name,description} of result)console.log(id.padEnd(20)+name+"\n  "+description)
    if(result.length)console.log("\nStart an edit with "+result[0].init)
    return
  }
  if(command==="skill"){
    const {values}=parseArgs({args,options:{to:{type:"string"}}})
    if(!values.to)return process.stdout.write(read(skill))
    const folder=resolve(values.to)
    const path="sodium-frames/SKILL.md"
    writeFiles(folder,[[path,read(skill)]])
    return console.log(resolve(folder,path))
  }
  if(command==="add") return add()
  if(command==="styles"){
    const {positionals,values}=parseArgs({args,options:{json:{type:"boolean"}},allowPositionals:true})
    const result=await artDirection(positionals.join(" "))
    if(values.json)return console.log(JSON.stringify(result,null,2))
    if(!result.length)throw new Error("Choose a style or family. Run frames styles for the full index.")
    for(const group of result){
      console.log(group.name+" · "+group.id)
      if(positionals.length)console.log("  "+group.prompt)
      for(const {style,piece,move}of group.directions)console.log("  "+style+" · "+piece+(positionals.length?"\n    "+move:""))
    }
    return
  }
  if(command==="find"){
    const sel={type:"string"},flag={type:"boolean"}
    const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
      limit:sel,style:sel,layer:sel,inputs:sel,max:sel,role:sel,json:flag,editable:flag,model:flag,object:flag,
    }})
    const numeric=(key,base)=>{
      if(!(key in values))return base
      const n=Number(values[key])
      if(!Number.isFinite(n)||n<0)throw new Error("Use a nonnegative number for --"+key+".")
      return n
    }
    const all=await entries()
    const styles=values.style?await artDirection(values.style):null
    const edit=new Map(styles?.flatMap(group=>group.directions.map(frame=>[frame.piece,frame])))
    const presets=styles?[...new Set(styles.flatMap(group=>group.pieces))].flatMap(id=>all.find(item=>item.id===id)??[]):all
    const items=discover(presets,{
      query:positionals.join(" "),layer:values.layer,inputs:numeric("inputs",0),editable:values.editable, model:values.model,object:values.object,
      duration:numeric("max",undefined),limit:numeric("limit",8),role:values.role,
    })
    if(values.json)return console.log(JSON.stringify(items.map(match=>({...summary(match),direction:edit.get(match.item.id)})),null,2))
    if(!items.length)return console.log("No matches. Try fewer terms or filters.")
    for(const {item,evidence}of items){
      console.log([item.id,item.layer,seconds(item.duration),...item.media?.length?[item.media.length+" input"+(item.media.length>1?"s":"")]:[]].join(" · "))
      console.log("  "+item.description)
      if(edit.has(item.id))console.log("  "+edit.get(item.id).move)
      if(evidence.length)console.log("  Matched "+evidence.join(", "))
    }
    return
  }
  if(command==="backbone"){
    const value={type:"string"},list={type:"string",multiple:true}
    const {values:v,positionals}=parseArgs({args:optionValues(args),allowPositionals:true,options:{
      to:value,mark:list,fill:list,media:list,id:value,name:value,title:value,subtitle:value,ink:value,paper:value,accent:value,
      duration:value,fps:value,json:{type:"boolean"},ratio:value,
    }})
    const all=await entries()
    if(!positionals.length){
      const options=all.map(backboneInfo).filter(Boolean)
      if(v.json)return console.log(JSON.stringify(options,null,2))
      for(const item of options)console.log(item.id.padEnd(21)+Object.keys(item.marks).join(" · "))
      return console.log("\nTry sodium frames backbone verb-director --mark revolve=36f --to ./wheel")
    }
    const piece=all.find(m=>m.id===positionals[0])
    if(!piece||positionals.length!==1)throw new Error("Pick one visual. Run sodium frames backbone for the list.")
    if(v.media&&!v.to)throw new Error("Use --to to include local media, or supply --media at render time.")
    const pairs=(args,option,transform)=>Object.fromEntries((args??[]).map(arg=>{
      const i=arg.indexOf("=")
      if(i<1||i===arg.length-1)throw new Error("Use --"+option+" name=value.")
      return [arg.slice(0,i),transform(arg.slice(i+1))]
    }))
    const plan=backbone(piece,{
      id:v.id,name:v.name,fps:v.fps===undefined?undefined:Number(v.fps),duration:v.duration===undefined?undefined:Number(v.duration),
      props:Object.fromEntries(["title","subtitle","ink","paper","accent"].filter(k=>v[k]!==undefined).map(k=>[k,v[k]])),
      marks:pairs(v.mark,"mark",s=>s),
      fill:pairs(v.fill,"fill",id=>{
        const source=all.find(m=>m.id===id)
        if(!source)throw new Error("Unknown fill piece “"+id+"”.")
        return source
      }),
    })
    if(v.to)return saveProject(await project(plan,all,{media:v.media,ratio:v.ratio}),v.to,v.json)
    await loadFilm(plan)
    return console.log(JSON.stringify(plan,null,2))
  }
  if(command==="focus"){
    const value={type:"string"},flag={type:"boolean"},list={type:"string",multiple:true}
    const {values:v,positionals}=parseArgs({args:optionValues(args),allowPositionals:true,options:{
      to:value,id:value,name:value,target:value,viewport:value,over:value,at:value,screen:value,media:list,
      title:value,subtitle:value,duration:value,fps:value,json:flag,ratio:value,mark:list,
    }})
    const all=await entries()
    const moves=all.filter(item=>item.defaults.target)
    if(!positionals.length){
      const choices=moves.map(({id,description,defaults,samples,duration})=>({id,description,target:screenBounds(defaults.target),samples,duration}))
      if(v.json)return console.log(JSON.stringify(choices,null,2))
      for(const {id,description} of choices)console.log(id.padEnd(19)+description)
      return console.log("\nTry sodium frames focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --to ./year")
    }
    const move=moves.find(m=>m.id===positionals[0])
    if(!move||positionals.length>1)throw new Error("Pick one screen move. Run sodium frames focus to list the choices.")
    const over=v.over&&all.find(item=>item.id===v.over)
    if(v.over&&!over)throw new Error("Unknown source "+v.over+".")
    if(v.screen&&over)throw new Error("Use --over with a piece or --screen with your recording.")
    if((v.screen||v.media)&&!v.to)throw new Error("Provide --to folder to include media, or omit the files and bind them at render time.")
    const viewport=v.viewport?.split(/[x×]/).map(Number)
    if(viewport&&(viewport.length!==2||!v.target))throw new Error("Use --viewport 1440x900 with --target x,y,width,height.")
    const timing=Object.fromEntries((v.mark??[]).map(spec=>{
      const i=spec.indexOf("=")
      if(i<1)throw new Error("Use --mark gesture=time, e.g. --mark read=1.4s.")
      return [spec.slice(0,i),spec.slice(i+1)]
    }))
    const plan=focus(move,{
      over,target:v.target?screenBounds(v.target,viewport):undefined,frame:v.at===undefined?undefined:/^(?:0|1|0?\.\d+)$/.test(v.at)?Number(v.at):v.at,
      title:v.title,subtitle:v.subtitle,name:v.name,id:v.id,timing,
      duration:v.duration!==undefined?Number(v.duration):undefined,fps:v.fps!==undefined?Number(v.fps):undefined,
    })
    if(v.to){
      const result=await project(plan,all,{media:[...v.media??[],...v.screen?[move.media[0]+"="+v.screen]:[]],ratio:v.ratio})
      return saveProject(result,v.to,v.json)
    }
    await loadFilm(plan)
    return console.log(JSON.stringify(plan,null,2))
  }
  if(command==="shoot"){
    const {shoot}=await import("./shoot.mjs")
    return shoot(args,await entries())
  }
  if(command==="take"){
    const options=Object.fromEntries(["id","name","viewport","lead","tail","cursor","open","close","bridge"].map(k=>[k,{type:"string"}]))
    options.follow={type:"boolean"}
    const {values,positionals:[input]}=parseArgs({args,options,allowPositionals:true})
    if(!input)throw new Error("Provide the JSON report from a Sodium capture.")
    const report=JSON.parse(readFileSync(input,"utf8"))
    const data=report.report??report
    if(values.viewport){
      const match=/^(\d+)[x×](\d+)$/.exec(values.viewport)
      if(!match||!Number(match[1])||!Number(match[2]))throw new Error("Specify the captured viewport, e.g. --viewport 1600x900")
      values.viewport=match.slice(1).map(Number)
    }
    if(values.cursor&&!["arrow","dot","ring","none"].includes(values.cursor))throw new Error("Choose arrow, dot, ring or none for --cursor.")
    if(!values.viewport&&!data.viewport&&!data.captureRegion&&values.cursor!=="none")console.error("Add --viewport WIDTHxHEIGHT to position a cursor over this uncropped take.")
    for(const k of ["lead","tail"])if(values[k]!==undefined)values[k]=Number(values[k])
    const items=await entries()
    for(const k of ["open","close","bridge"])if(values[k]){
      const id=values[k]
      values[k]=items.find(item=>item.id===id)
      if(!values[k])throw new Error("Unknown piece “"+id+"”.")
    }
    const plan=fromCapture(data,values)
    return console.log(JSON.stringify(plan,null,2))
  }
  const input=(["inspect","show"].includes(command)||command==="brief"&&inCode(args[0]))&&filmFile(args[0])
  if(command==="brief" || command==="inspect"&&!input){
    const options=Object.fromEntries(["id","name","duration","fps","bpm","title","subtitle","at","cast","pose","turn","scale"].map(k=>[k,{type:"string"}]))
    const {values,positionals}=parseArgs({args:optionValues(args),options:{...options,json:{type:"boolean"}},allowPositionals:true})
    const all=await entries()
    const library=new Map(all.map(entry=>[entry.id,entry]))
    const resolveItem=id=>{
      const item=library.get(id)
      if(!item)throw new Error("Unknown piece “"+id+"”. Run frames list to see the available IDs.")
      return item
    }
    const items=positionals.map(resolveItem)
    const props=Object.fromEntries(["title","subtitle"].filter(key=>values[key]!==undefined).map(key=>[key,values[key]]))
    const config={...values,props,object:casting(values)}
    for(const key of ["duration","bpm","fps"])if(key in values)config[key]=Number(values[key])
    const plan=draft(items,config)
    const parts=await Promise.all(sources(plan).map(async id=>{
      const file=/^[a-z0-9-]+$/.test(id)&&lookup(id)
      if(!file)throw new Error("Add source “"+id+"” to the kit first.")
      return (await import(pathToFileURL(resolve(root,file)).href)).default
    }))
    const film=direct(plan,parts)
    return console.log(JSON.stringify(command==="brief"?plan:describe(film,values.at),null,2))
  }
  if(input){
    const {film,plan}=await loadFilm(input)
    if(command==="brief")return console.log(JSON.stringify(plan,null,2))
    const i=args.indexOf("--at")
    const at=i!==-1?args[i+1]:undefined
    const report=describe(film,at)
    return console.log(JSON.stringify(report,null,2))
  }
  if(["help","--help","-h"].includes(command))return console.log(help)
  if(command!=="show" && command!=="list") throw new Error("Unknown command “"+command+"”. Run sodium frames --help.")
  const json=args.includes("--json")
  const words=args.filter(word=>word!=="--json").map(word=>word.toLowerCase())
  const matches=(await entries()).filter(entry=>{
    if(command==="show") return entry.id===words[0]
    const fields=[entry.id,entry.name,entry.layer,entry.description,...entry.tags].join(" ").toLowerCase()
    return words.every(word=>fields.includes(word))
  })
  if(!matches.length) throw new Error("No match. Try a shorter name or a different layer.")
  if(json) return console.log(JSON.stringify(command==="show"?matches[0]:matches,null,2))
  if(command==="list"){
    for(const piece of matches) console.log([piece.id.padEnd(22),piece.layer.padEnd(13),seconds(piece.duration).padEnd(8),piece.music ? piece.name+" · "+piece.music.role : piece.defaults.title].join(" "))
    return
  }
  const piece=matches[0]
  console.log(piece.name+" · "+piece.layer+" · "+seconds(piece.duration)+"\n"+piece.description+"\n"+piece.path+"\n")
  if(piece.music) console.log(piece.music.role+" · "+piece.music.inputs.join(", ")+"\n"+piece.music.prompt)
  if(piece.media) console.log("Images in order · "+piece.media.join(" / "))
  if(piece.backbone) console.log("Action marks · "+Object.keys(piece.backbone.marks).join(" / ")+"\n"+piece.backbone.command)
  if(piece.model?.slot)console.log("Replaceable GLB · "+piece.model.slot.name+" · "+piece.model.slot.size.join(" × ")+" units")
  if(piece.parts) console.log("Built from · "+piece.parts.join(", "))
  for(const [at,label] of piece.samples) console.log((piece.duration*at).toFixed(2).padStart(6)+"s  "+label)
  console.log("\n"+JSON.stringify(piece.defaults,null,2))
}

if(process.argv[1] && import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  cli().catch(error=>{console.error(error.message);process.exitCode=1})
}
