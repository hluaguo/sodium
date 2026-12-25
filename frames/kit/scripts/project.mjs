import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { basename, dirname, extname, relative, resolve } from "node:path"
import { parseArgs } from "node:util"
import { filmCode, pieceFilm, recipe } from "../shared/recipes.ts"
import { screenBounds } from "../shared/focus.ts"
import { cli } from "../shared/command.ts"
import { film } from "../shared/film.ts"
import { present } from "../shared/framing.ts"
import { subtitles } from "../shared/captions.ts"
import { loadFilm, runtime } from "./direct.mjs"
import { dataURL, mimeOf, pageFor, readProps, sourceOf, read, text, root, typefaces, graph, stock, filmFile, inCode, optionValues } from "./portable.mjs"

const json=data=>JSON.stringify(data,null,2)+"\n"
export const skill="skills/sodium-frames/SKILL.md"
export const scripts=["shoot.mjs","project.mjs","direct.mjs","frames.mjs","portable.mjs","preview.html","preview.mjs","render.mjs"].map(name=>"kit/scripts/"+name)

const tools=scripts.filter(name=>name.endsWith(".mjs"))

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

export const library=["index","draw","plan","player","music"].map(name=>"kit/"+name+".ts")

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

function guide(film,file,media,options,parts,moments){
  const cli="node kit/scripts/frames.mjs "
  const marks=Object.entries(film.marks).sort((a,b)=>a[1]-b[1])
  const landmark=marks[Math.floor(marks.length/2)]?.[0]??"0"
  const render=cli+"render "+file+" "
  const code=inCode(file)
  return [
    "# "+film.name,"",film.description,"",
    "Open [index.html](./index.html) to watch the film offline. Edit ["+file+"](./"+file+"), then run one of these with Node 22.18 or newer.","",
    "~~~sh","npm run preview   # watch the film while you edit it","npm run build     # write index.html again","npm run movie     # write film.mp4","~~~","",
    "The preview needs Node alone. Run npm install once for MP4, PNG"+(code?" and npm run check, which finds misspelled names":"")+". They use Chromium, and MP4 also uses FFmpeg with libx264 and AAC. Set CHROME_PATH or FFMPEG_PATH to choose an installation.","",
    ...(code?["## Put it in a page","",
      "~~~ts",'import { mount } from "./kit/index.ts"','import film from "./'+basename(file,extname(file))+'.ts"',"",
      "const stop = mount(canvas, film)","~~~","",
      "Import kit/fonts.css once. Call stop when the canvas leaves the page. The [Frames guide](./"+skill+") has the full film syntax.","",
    ]:[]),
    ...(film.media?.length?[
      "## Media","",
      "Replace an input from the command line with --media.","",
      ...film.media.map((label,i)=>"- "+label+" · "+(media.get(i)?.path??"built-in artwork")),"",
    ]:[]),
    ...(film.objects?[
      "## Replace the product","",
      ...Object.entries(film.objects).map(([id,slot])=>"- "+id+" · "+slot.name+" · "+slot.size.join(" × ")+" units"),"",
      "~~~sh",render+"replacement.html --object "+Object.keys(film.objects)[0]+"=product.glb --turn 30 --scale 1","~~~","",
    ]:[]),
    "## Deliver","",
    "~~~sh",cli+"inspect "+file+" --at "+JSON.stringify(landmark),
    render+"cover.png --at "+JSON.stringify(landmark)+options,render+"board.png --board"+options,
    render+"vertical.mp4 --ratio 9:16"+options,render+"captions.vtt"+options,
    ...(film.plan.music?[render+"parts.mid"+options]:[]),"~~~","",
    "## Timing","",
    film.duration+" seconds · "+film.fps+" fps · "+(film.plan.bpm??120)+" BPM","",
    ...marks.map(([name,t])=>"- "+t.toFixed(3)+"s · "+name),"",
    ...(moments?["## Moments to pin","","Each name works in pins, from, to and frame.","",...moments.map(name=>"- "+name),""]:[]),
    "## Source","",...parts.map(piece=>"- ["+piece.name+"](./"+piece.path+") · "+piece.layer),"",
    "Code is MIT licensed. Font licenses are included in the fonts folder.","",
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

function pieceSource(piece,mix,catalog,values){
  const cast=casting(values)
  const guest=cast&&catalog.find(item=>item.id===cast.use)
  if(cast&&!guest)throw new Error("Unknown piece “"+cast.use+"”.")
  const media=new Map()
  const {images,objects,...props}=readProps(piece,{...values,object:undefined,turn:undefined,scale:undefined},media)
  if(values.target)props.target=screenBounds(values.target).join(",")
  const options={description:piece.description,...pieceFilm(piece,{props,mix,object:cast&&{...cast,use:guest},
    media:Object.fromEntries([...media].map(([i,{path}])=>[piece.media[i],path]))})}
  const {imports,code}=filmCode(options)
  return {film:film(options),code:[...imports,"",code,""].join("\n"),art:[piece,guest,...mix.rules??[]].filter(Boolean).map(item=>item.path),
    media:[...media.values()],rest:{object:values.object,turn:cast?undefined:values.turn,scale:cast?undefined:values.scale}}
}

const tsconfig=json({
  compilerOptions:{module:"ESNext",moduleResolution:"Bundler",target:"ES2022",lib:["ES2022","DOM","DOM.Iterable"],types:[],
    strict:true,noEmit:true,allowImportingTsExtensions:true,skipLibCheck:true},
  include:["*.ts"],
})

/** A folder with one film, the source it uses, its media and a preview. */
export async function project(input,catalog,values={}){
  const source=catalog.find(item=>item.id===input)
  if(!source&&typeof input==="string"&&!input.endsWith(".json")&&!inCode(input))throw new Error("Choose a piece, a campaign, a film.ts or a film.json.")
  if(source?.music){
    await stock(musicFiles(source))
    return musicProject(source)
  }
  const rules=values.bgm?.map(id=>{
    const rule=catalog.find(item=>item.id===id&&item.music)
    if(!rule)throw new Error("Choose a BGM framework. Run sodium frames list bgm.")
    return rule
  })
  if(rules&&!source)throw new Error("Set music.rules in your film, or use --bgm with a single visual piece.")
  if(values.cast&&!source)throw new Error("Use --cast with a stage ID. In a film, set object.use on the shot.")
  const mix={rules}
  for(const [name,property]of [["level","level"],["fx","effects"]]){
    if(values[name]===undefined)continue
    const level=Number(values[name])
    if(!(level>=0&&level<=1))throw new Error("Use a number between 0 and 1 for --"+name+".")
    mix[property]=level
  }
  if(values.target&&!source?.defaults.target)throw new Error("Choose a screen move with sodium frames focus to use --target.")
  const own=!source&&inCode(input)
  const campaign=own&&resolve(input).startsWith(resolve(root,"kit/films"))
  const loaded=source?undefined:await loadFilm(input)
  const made=source?pieceSource(source,mix,catalog,values):
    campaign?{film:loaded.film,code:readFileSync(input,"utf8").replaceAll('from "../','from "./kit/')}:undefined
  const film=made?.film??loaded.film
  const file=made?"film.ts":own?basename(input):"film.json"
  const virtual=new Map(made?[["film/film.ts",made.code]]:[])
  await stock(made?.art??loaded.files)
  const main=made?resolve(root,"film.ts"):own?resolve(input):loaded.entry
  const drawn=made||own?virtual:new Map([[loaded.entry,""]])
  const files=made?graph([main,...runtime,...library],virtual):loaded.bundle(library)
  const sources=sourceOf([main,...runtime,...library,...loaded?.pieces??[],...tools],drawn)
  if(own&&!made)for(const path of sources.keys())if(/^kit\/(?:shared\/)?[^/]+\.ts$/.test(path)&&existsSync(resolve(root,path)))sources.set(path,text(path))
  const changes=made?.rest??values
  const media=new Map()
  const given=readProps({...film,files:undefined},changes,media)
  const homemade=new Map((film.files??[]).flatMap((item,i)=>{
    if(!item||item.startsWith("data:"))return []
    if(source)return [[item,made.media.find(({path})=>path===item).bytes]]
    const path=relative(dirname(resolve(input)),item)
    if(path.startsWith(".."))throw new Error("Move "+item+" beside "+file+" first, so the folder can include it.")
    return [[path,readFileSync(item)]]
  }))
  const pictures=(film.files??[]).map(item=>source&&item?dataURL(mimeOf(item),homemade.get(item)):item)
  const props=readProps({...film,files:pictures},changes)
  const {images,objects,...look}=given
  const inputs={
    ...look,
    ...(images?{images:images.map((_,i)=>media.get(i)?.path??null)}:{}),
    ...(objects?{objects:Object.fromEntries(Object.entries(objects).map(([id,item])=>[id,{...item,file:media.get(id).path}]))}:{}),
  }
  const changed=Object.keys(inputs).length>0
  const format={ratio:values.ratio??"16:9",...(values.fit?{fit:values.fit}:{}),...(values["no-captions"]?{captions:false}:{})}
  present(film,format)
  const options=(changed?" --props inputs.json":"")+(values.fit?" --fit "+values.fit:"")+(values.ratio?" --ratio "+format.ratio:"")+(values["no-captions"]?" --no-captions":"")
  const parts=catalog.filter(item=>files.has(item.path))
  const config=assets()
  const pkg=JSON.parse(config["package.json"])
  const run=node+"kit/scripts/frames.mjs "
  pkg.scripts.preview=run+"preview "+file+options
  pkg.scripts.build=run+"render "+file+" index.html"+options
  if(made||own)pkg.scripts.check="tsc -p ."
  pkg.devDependencies={"playwright-core":"^1.50.0",...(made||own?{typescript:">=5.8"}:{}),...(sources.has("kit/vendor/three.mjs")?{"@types/three":"0.180.0"}:{})}
  pkg.scripts.movie=run+"render "+file+" film.mp4"+options
  return {
    ...config,...Object.fromEntries(files.assets),
    "package.json":json(pkg),
    ...Object.fromEntries([...sources].filter(([path])=>made||own||path!==loaded.entry).map(([path,source])=>[path.replace(/^film\//,""),source])),
    ...(made||own?{"tsconfig.json":tsconfig}:{[file]:json({...loaded.plan,$schema:"kit/film.schema.json"})}),
    ...Object.fromEntries(homemade),
    ...Object.fromEntries([...media.values()].map(({path,bytes})=>[path,bytes])),
    ...(changed?{"inputs.json":json(inputs)}:{}),
    "index.html":pageFor(files.entry,props,files,{},format),
    "captions.vtt":subtitles(film,"vtt",props),
    "captions.srt":subtitles(film,"srt",props),
    "registry.json":manifest(parts,{film:file,id:film.id,format}),
    "README.md":guide(film,file,media,options,parts,source&&[...source.samples.map(([,name])=>name),...Object.keys(source.timing?.marks??{})]),
  }
}

const musicFiles=piece=>[piece.path,...library,...runtime]

function musicProject(piece){
  const files=graph(musicFiles(piece))
  const sources=sourceOf([...musicFiles(piece),...tools])
  return {
    ...assets(),
    ...Object.fromEntries(sources),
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
  const {id:made}=JSON.parse(result["registry.json"])
  return saveProject(result,values.to??(/^[a-z0-9-]+$/.test(id)?id:made),values.json)
}

export function saveProject(result,to,report){
  const {film}=JSON.parse(result["registry.json"])
  const folder=resolve(to)
  const added=writeFiles(folder,Object.entries(result))
  const preview=resolve(folder,"index.html")
  const brief=resolve(folder,film??"brief.json")
  if(report)return console.log(json({folder,added,preview,brief}))
  console.log("Created "+added.length+" files in "+folder+"\nOpen  "+preview+"\nEdit  "+brief)
  if(film)console.log("Run npm run preview in that folder to watch the film while you edit.")
}
