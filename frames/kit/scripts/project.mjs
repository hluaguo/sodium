import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { parseArgs } from "node:util"
import { recipe } from "../shared/recipes.ts"
import { screenBounds } from "../shared/focus.ts"
import { cli } from "../shared/command.ts"
import { draft } from "../shared/draft.ts"
import { present } from "../shared/framing.ts"
import { subtitles } from "../shared/captions.ts"
import { loadFilm } from "./direct.mjs"
import { pageFor, readProps, read, root, typefaces, graph, stock, filmFile, optionValues } from "./portable.mjs"

const json=data=>JSON.stringify(data,null,2)+"\n"
export const skill="skills/sodium-frames/SKILL.md"
export const scripts=["shoot.mjs","project.mjs","direct.mjs","frames.mjs","portable.mjs","preview.html","render.mjs"].map(name=>"kit/scripts/"+name)

export const node="node --disable-warning=ExperimentalWarning "
export const assets=()=>({
  ...typefaces().assets,
  ...Object.fromEntries(scripts.map(path=>[path,read(path)])),
  "LICENSE":read(existsSync(resolve(root,"LICENSE"))?"LICENSE":"../LICENSE"),
  [skill]:read(skill),
  "kit/film.schema.json":read("kit/film.schema.json"),
  "package.json":json({name:"sodium-frames-kit",private:true,type:"module",
    scripts:{frames:node+"kit/scripts/frames.mjs",render:node+"kit/scripts/render.mjs"}}),
})

export function manifest(items,extra={}){
  const counts=new Map()
  for(const item of items)counts.set(item.layer,1+(counts.get(item.layer)??0))
  return json({
    name:"Sodium Frames",version:2,
    timebase:"Normalized progress from 0 to 1. Duration in seconds.",
    size:[1600,900],sampleRate:48000,
    direction:{version:1,schema:"kit/film.schema.json",skill,cli,local:"node kit/scripts/frames.mjs",
      time:"Seconds, named marks, beats (3b), frames (24f), or offsets (hit+6f).",
      sourceFrame:"Normalized 0..1 or a label from samples. Pins bind source frames to marks."},
    layers:[...counts].map(([name,count])=>({name,count})),
    ...extra,
    pieces:items.map(({draw,...piece})=>({...piece,add:cli+" add "+piece.id+" --to ./src",init:cli+" init "+piece.id})),
  })
}

function guide(film,file,media,options,parts){
  const exportOptions=" --props inputs.json"
  const cli="node kit/scripts/frames.mjs "
  const marks=Object.entries(film.marks).sort((a,b)=>a[1]-b[1])
  const landmark=marks[Math.floor(marks.length/2)]?.[0]??"0"
  const render=cli+"render "+file+" "
  return [
    "# "+film.name,"",film.description,"",
    "Open [index.html](./index.html) to watch the cut offline. Click the picture to play it. Press Sound to hear the cues.","",
    "## Make a new cut","",
    "Edit the [film brief](./"+file+") to move a mark, change the text or redirect a shot. Use Node 22.18 or newer. Run npm run preview from this folder to rebuild index.html, or render a separate copy below.","",
    "~~~sh",cli+"inspect "+file+" --at "+JSON.stringify(landmark),
    render+"remix.html"+options,cli+"init "+file+" --to ../next-edition"+options,"~~~","",
    ...(film.media?.length?[
      "## Media","",
      "Set the paths in [inputs.json](./inputs.json) in this order. Leave an entry null to keep its illustration. Paths are relative to your working directory. Screen recordings supply the picture only.","",
      ...film.media.map((label,i)=>(i+1)+". "+label+" · "+(media.get(i)?.path??"built-in artwork")),"",
    ]:[]),
    ...(film.objects?[
      "## Replace the product","",
      "Set the object in [inputs.json](./inputs.json) to a local GLB path. The original product returns when you set it to null. The rig fits the new mesh inside its moving holder, preserving proportions.","",
      ...Object.entries(film.objects).map(([id,slot])=>"- "+id+" · "+slot.name+" · "+slot.size.join(" × ")+" units"),"",
      "~~~sh",render+"replacement.html --object "+Object.keys(film.objects)[0]+"=product.glb --turn 30 --scale 1","~~~","",
    ]:[]),
    "## Deliver","",
    "HTML, captions, WAV and MIDI run in Node alone. For PNG or MP4, install playwright-core and set CHROME_PATH to Chromium. MP4 also needs FFmpeg with libx264 and AAC.","",
    "~~~sh",render+"cover.png --at "+JSON.stringify(landmark)+options,render+"board.png --board"+options,
    render+"film.mp4 --no-captions"+exportOptions,render+"vertical.mp4 --ratio 9:16"+exportOptions,
    render+"captions.vtt"+exportOptions,
    ...(film.plan.music?[render+"parts.mid"+exportOptions]:[]),"~~~","",
    "## Timing","",
    film.duration+" seconds · "+film.fps+" fps · "+(film.plan.bpm??120)+" BPM","",
    ...marks.map(([name,t])=>"- "+t.toFixed(3)+"s · "+name),
    "","## Source","",...parts.map(piece=>"- ["+piece.name+"](./"+piece.path+") · "+piece.layer),"",
    "The [agent skill](./"+skill+") explains how to direct shots, transitions and sound. [kit/index.ts](./kit/index.ts) exports the TypeScript API. Code is MIT licensed. Font licenses are included in the fonts folder.","",
  ].join("\n")
}

export function casting(values){
  if(!values.cast)return
  if(values.object)throw new Error("Use --cast with a kit sculpture or --object with a GLB file.")
  const turn=Number(values.turn??0),scale=Number(values.scale??1)
  if(!Number.isFinite(turn)||!(scale>0&&Number.isFinite(scale)))throw new Error("Use a turn in degrees and a positive scale.")
  const frame=values.pose??"poster"
  return {use:values.cast,frame:/^(?:0|1|0?\.\d+)$/.test(frame)?Number(frame):frame,turn,scale,props:{title:"$title"}}
}

/** Rebuild the source graph from the editable plan so the folder contains
 * exactly the parts and original artwork that its recipient will need. */
export async function project(input,catalog,values={}){
  const source=catalog.find(item=>item.id===input)
  if(!source&&typeof input==="string"&&!input.endsWith(".json"))throw new Error("Choose a piece ID or an editable film.json.")
  if(source?.music){
    await stock(musicFiles(source))
    return musicProject(source)
  }
  const rules=values.bgm?.map(id=>{
    const rule=catalog.find(item=>item.id===id&&item.music)
    if(!rule)throw new Error("Choose a BGM framework. Run sodium frames list bgm.")
    return rule
  })
  if(rules&&!source)throw new Error("Set music.rules on your film brief, or use --bgm with a single visual piece.")
  if(values.cast&&!source)throw new Error("Use --cast with a stage ID. In a film, set object.use on the shot.")
  const object=casting(values)
  const mix={rules}
  for(const [name,property]of [["level","level"],["fx","effects"]]){
    if(values[name]===undefined)continue
    const level=Number(values[name])
    if(!(level>=0&&level<=1))throw new Error("Use a number between 0 and 1 for --"+name+".")
    mix[property]=level
  }
  let overrides
  if(values.target){
    if(!source?.defaults.target)throw new Error("Choose a screen move with sodium frames focus to use --target.")
    overrides={target:screenBounds(values.target).join(",")}
  }
  const {film,entry,bundle,plan,files:shots}=await loadFilm(source?draft([source],{mix,object,props:overrides}):input)
  await stock([...shots,...source?[source.path]:[]])
  const files=bundle(["kit/index.ts",...source?[source.path]:[]])
  const parts=catalog.filter(item=>files.has(item.path))
  const media=new Map()
  const props=readProps(film,object?{...values,turn:undefined,scale:undefined}:values,media)
  const inputs={...props}
  if(film.media?.length)inputs.images=film.media.map((_,i)=>media.get(i)?.path??null)
  if(film.objects)inputs.objects=Object.fromEntries(Object.keys(film.objects).map(id=>{
    const asset=media.get(id)
    return [id,asset?{...props.objects[id],file:asset.path}:null]
  }))
  const format={ratio:values.ratio??"16:9",...(values.fit?{fit:values.fit}:{}),...(values["no-captions"]?{captions:false}:{})}
  present(film,format)
  const options=" --props inputs.json"+(values.fit?" --fit "+values.fit:"")+(values.ratio?" --ratio "+format.ratio:"")+(values["no-captions"]?" --no-captions":"")
  const file="kit/films/"+film.id+".json"
  const config=assets()
  const pkg=JSON.parse(config["package.json"])
  const run=node+"kit/scripts/frames.mjs render "+file+" "
  pkg.scripts.preview=run+"index.html"+options
  pkg.scripts.movie=run+"film.mp4"+options
  return {
    ...config,...Object.fromEntries(files.assets),
    "package.json":json(pkg),
    ...(source&&!object?{"example.ts":recipe(source,"Canvas",{...source.defaults,...overrides},[],mix)+"\n"}:{}),
    ...Object.fromEntries([...files].filter(([path])=>path!==entry).map(([path,value])=>[path,value.source])),
    ...Object.fromEntries([...media.values()].map(({path,bytes})=>[path,bytes])),
    [file]:json({...plan,$schema:"../film.schema.json"}),
    "inputs.json":json(inputs),
    "index.html":pageFor(entry,props,files,{},format),
    "captions.vtt":subtitles(film,"vtt",props),
    "captions.srt":subtitles(film,"srt",props),
    "registry.json":manifest(parts,{film:file,inputs:"inputs.json",format}),
    "README.md":guide(film,file,media,options,parts),
  }
}

const musicFiles=piece=>[piece.path,"kit/index.ts","kit/shared/playback.ts","kit/shared/board.ts","kit/shared/framing.ts"]

function musicProject(piece){
  const files=graph(musicFiles(piece))
  return {
    ...assets(),
    ...Object.fromEntries([...files].map(([path,value])=>[path,value.source])),
    "registry.json":manifest([piece]),
    "example.ts":recipe(piece,"Canvas")+"\n",
    "index.html":pageFor(piece.path,{},files),
    "brief.json":json({duration:4,bpm:120,cuts:[],motif:[],progression:[],voices:{}}),
    "README.md":[
      "# "+piece.name+" · BGM framework","",piece.description,"",
      "Open index.html for an isolated diagram. This folder contains the rule for one musical part. Supply your own inputs in brief.json.","",
      "## Write the part","",piece.music.prompt,"",...piece.music.inputs.map(field=>"- "+field),"",
      "Supported voices include "+piece.music.voices.join(", ")+".","",
      "~~~sh","node kit/scripts/frames.mjs render "+piece.id+" part.wav --plan brief.json",
      "node kit/scripts/frames.mjs render "+piece.id+" notes.mid --plan brief.json","~~~","",
      "See [example.ts](./example.ts) for the TypeScript adapter and ["+piece.name+"](./"+piece.path+") for the rule.","",
    ].join("\n"),
  }
}

// Refuse conflicting edits before writing anything. Repeating a command is
// harmless and adding a second piece shares the existing runtime and fonts.
export function writeFiles(folder,files){
  const additions=[]
  const edits=[]
  for(const [path,data] of files){
    const file=resolve(folder,path)
    if(!existsSync(file)) additions.push([file,data])
    else if(!readFileSync(file).equals(Buffer.from(data))) edits.push(file)
  }
  if(edits.length) throw new Error("Local files differ. Choose another destination or reconcile these paths first.\n"+edits.join("\n"))
  for(const [file,data] of additions){
    mkdirSync(dirname(file),{recursive:true})
    writeFileSync(file,data,{flag:"wx"})
  }
  return additions.map(([file])=>file)
}

export async function init(args,catalog){
  const string={type:"string"},list={type:"string",multiple:true},flag={type:"boolean"}
  const {values,positionals}=parseArgs({args:optionValues(args),allowPositionals:true,options:{
    target:string,level:string,fx:string,cast:string,pose:string,object:list,turn:string,scale:string,bgm:list,image:list,media:list,props:string,title:string,subtitle:string,ink:string,paper:string,accent:string,
    ratio:string,fit:string,"no-captions":flag,to:string,json:flag,
  }})
  if(positionals.length>1)throw new Error("Choose a piece or campaign, then use --to folder for the destination.")
  const id=positionals[0]??"release-day"
  const result=await project(filmFile(id)??id,catalog,values)
  const {film}=JSON.parse(result["registry.json"])
  return saveProject(result,values.to??(id.endsWith(".json")?JSON.parse(result[film]).id:id),values.json)
}

export function saveProject(result,to,report){
  const {film}=JSON.parse(result["registry.json"])
  const folder=resolve(to)
  const added=writeFiles(folder,Object.entries(result))
  const preview=resolve(folder,"index.html")
  const brief=resolve(folder,film??"brief.json")
  if(report)return console.log(json({folder,added,preview,brief}))
  console.log("Created "+added.length+" files in "+folder+"\nOpen  "+preview+"\nEdit  "+brief)
  if(film)console.log("Run npm run preview in that folder to rebuild the preview.")
}
