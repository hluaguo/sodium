import { createHash, randomUUID } from "node:crypto"
import { readFileSync, existsSync, readdirSync } from "node:fs"
import { mkdir, rename, writeFile } from "node:fs/promises"
import { stripTypeScriptTypes } from "node:module"
import { dirname, resolve, posix, extname } from "node:path"
import { fileURLToPath } from "node:url"
import { objectSlots } from "../shared/objects.ts"
import { faces, fontFile, fontPackage } from "../shared/fonts.ts"
import { folders } from "../shared/layers.ts"
import { cli } from "../shared/command.ts"

export const root = fileURLToPath(new URL("../../",import.meta.url))
export const read = (relative) => readFileSync(resolve(root,relative))
export const text = (relative) => read(relative).toString("utf8")
export const dataURL = (type, file) => "data:"+type+";base64,"+Buffer.from(file).toString("base64")
export const lookup = (id) => folders.map(folder=>"kit/"+folder+"/"+id+".ts")
  .find(path=>existsSync(resolve(root,path)))

export function filmFile(name) {
  if(name?.endsWith(".json"))return name
  if(!/^[a-z0-9-]+$/.test(name)||lookup(name))return
  const path=resolve(root,"kit/films/"+name+".json")
  if(existsSync(path))return path
}

export function films(){
  const dir=resolve(root,"kit/films")
  if(!existsSync(dir))return []
  return readdirSync(dir).filter(name=>/^[a-z0-9-]+\.json$/.test(name)).map(name=>{
    const file="kit/films/"+name
    const {id,description,media,fps,marks,...plan}=JSON.parse(text(file))
    return {id,name:plan.name,description,file,media:media??[],fps,marks:Object.keys(marks??{}),init:cli+" init "+id}
  })
}

// Restrict rewriting to top-level module declarations. Recipes and briefs
// can contain examples of imports as plain text, including local file names.
const imports = /^((?:import|export)\s+(?:[\w$*, \t]+)?(?:\{[^}]*\}\s*)?from\s*)["'](\.\.?\/[^"'\n]+\.(?:ts|mjs))["']/gm


const artwork = /new URL\(\s*["'](\.\.?\/[^"']+\.(webp|svg|png))["']\s*,\s*import\.meta\.url\s*,?\s*\)/g
const three = "kit/vendor/three.mjs"

function artPath(file,relative){
  const path=posix.join(posix.dirname(file),relative)
  if(!path.startsWith("kit/assets/")) throw new Error("Artwork must live under kit/assets/.")
  return path
}

/** Walk only relative imports, so the same graph works on disk, in a project or in Chromium. */
function modules(entries,virtual=new Map()) {
  const files = new Map()
  function visit(file) {
    if(files.has(file)) return
    const source = virtual.get(file)??text(file)
    if(file===three){
      files.set(file,{source,code:source})
      return
    }
    const code = stripTypeScriptTypes(source,{mode:"strip"}).replace(imports,(_,prefix,relative)=>{
      const target = posix.join(posix.dirname(file),relative)
      if(!target.startsWith("kit/")) throw new Error("Import outside kit: "+relative)
      visit(target)
      return prefix + JSON.stringify(target)
    })
    files.set(file,{source,code})
  }
  for(const entry of entries) visit(entry)
  return files
}

export function graph(entries,virtual=new Map()) {
  const files = modules(entries,virtual)
  const assets = new Map()
  if(files.has(three))for(const name of ["README.md","three.d.mts","three-LICENSE.txt"])assets.set("kit/vendor/"+name,read("kit/vendor/"+name))
  for(const [file,item] of files){
    if(virtual.has(file)||file===three)continue
    item.code=item.code.replace(artwork,(_,relative,extension)=>{
      const path=artPath(file,relative)
      const type=extension==="svg"?"image/svg+xml":"image/"+extension
      const bytes=read(path)
      assets.set(path,bytes)
      const notes=posix.join(posix.dirname(path),"ART.md")
      if(!assets.has(notes)&&existsSync(resolve(root,notes)))assets.set(notes,read(notes))
      return "new URL("+JSON.stringify(dataURL(type,bytes))+")"
    })
  }
  return Object.assign(files,{assets})
}

export const digest=bytes=>createHash("sha256").update(bytes).digest("hex")

export async function stock(entries){
  if(!existsSync(resolve(root,"download.json")))return
  const {base,media}=JSON.parse(text("download.json"))
  const art=[...modules(entries)].flatMap(([file,{code}])=>file===three?[]:[...code.matchAll(artwork)].map(([,relative])=>artPath(file,relative)))
  const wanted=[...new Set([...art,...Object.keys(media).filter(path=>path.startsWith("fonts/"))])].filter(path=>!existsSync(resolve(root,path)))
  await Promise.all(wanted.map(async path=>{
    const item=media[path]
    if(!item)throw new Error("The published kit has no "+path+".")
    const url=base+item.url
    const response=await fetch(url,{signal:AbortSignal.timeout(60_000)}).catch(cause=>{
      throw new Error("Could not download "+url+". Check your connection and run the command again.",{cause})
    })
    if(!response.ok)throw new Error("Could not download "+url+" ("+response.status+").")
    const bytes=Buffer.from(await response.arrayBuffer())
    if(digest(bytes)!==item.sha256)throw new Error("The download of "+url+" is damaged. Run the command again.")
    const file=resolve(root,path)
    const partial=file+"."+randomUUID()
    await mkdir(dirname(file),{recursive:true})
    await writeFile(partial,bytes)
    await rename(partial,file)
  }))
}

const all=Object.keys(faces)
const core=["sans","mono","display"]
const cached=new Map()
export function facesIn(files){
  const source=[...files].filter(([path])=>path!=="kit/shared/fonts.ts"&&path!==three).map(([,item])=>item.source??item).join("\n")
  return all.filter(key=>core.includes(key)||source.includes(faces[key].family)||
    new RegExp("\\bfonts\\."+key+"\\b|\\b(?:font|type)\"?\\s*[:=]\\s*[^,}\\n]*[\"']"+key+"[\"']").test(source))
}
export function typefaces(keys=all) {
  const name=keys.join()
  if(cached.has(name)) return cached.get(name)
  const assets = {}
  let css = ""
  let inline = ""
  for(const key of keys) {
    const {slug,family,weights,italic} = faces[key]
    const base = "../node_modules/"+fontPackage(faces[key])+"/"
    const license = "fonts/"+slug+"-LICENSE.txt"
    assets[license] = read(existsSync(resolve(root,license)) ? license : base+"LICENSE")
    for(const style of italic?["normal","italic"]:["normal"]) {
      const filename = "fonts/"+slug+(style==="italic"?"-italic":"")+".woff2"
      const file = read(existsSync(resolve(root,filename)) ? filename : base+"files/"+fontFile(faces[key],style))
      assets[filename] = file
      const rule = '@font-face{font-family:"'+family+'";font-style:'+style+';font-weight:'+weights.join(" ")+';font-display:swap;src:url("'+filename+'") format("woff2")}\n'
      css += rule
      inline += rule.replace(filename, dataURL("font/woff2",file))
    }
  }
  assets["fonts.css"] = css
  const result = {assets,inline}
  cached.set(name,result)
  return result
}

export function pageFor(entry, options = {}, files, mix = {}, framing = {}) {
  const { rules=[], ...settings } = mix
  files ??= graph([entry,"kit/shared/objects.ts", "kit/shared/playback.ts","kit/shared/board.ts","kit/shared/framing.ts", ...rules])
  const imports = Object.fromEntries([...files].map(([file,item])=>[file,dataURL("text/javascript",item.code)]))
  const values = {
    IMPORTS: JSON.stringify({imports}),
    ENTRY: JSON.stringify(entry),
    MUSIC: rules.map((file,i)=>"import rule"+i+" from "+JSON.stringify(file)).join("\n")+
      "\nconst rules=["+rules.map((_,i)=>"rule"+i).join(",")+"]",
    MIX: JSON.stringify(settings).replaceAll("<","\\u003c"),
    PROPS: JSON.stringify(options).replaceAll("<","\\u003c"),
    VIEW: JSON.stringify(framing).replaceAll("<","\\u003c"),
    FONTS: typefaces(facesIn(files)).inline,
  }
  return text("kit/scripts/preview.html").replace(/\{\{([A-Z]+)\}\}/g,(_,key)=>values[key])
}

export function readProps(piece, values, media) {
  const props = values.props ? JSON.parse(readFileSync(values.props,"utf8")) : {}
  for (const key of ["title","subtitle","ink","paper","accent"]) {
    if (key in values) props[key] = values[key]
    if (!(key in props)) continue
    if (typeof props[key] !== "string") throw new Error(key+" must be a string")
    if (key!=="title" && key!=="subtitle" && !/^#[0-9a-f]{6}$/i.test(props[key])) throw new Error(key+" must be a six-digit hex color")
  }
  const slots=objectSlots(piece)
  const ids=Object.keys(slots)
  const objects=new Map(Object.entries(props.objects??{}).filter(([,value])=>value))
  for(const spec of values.object??[]){
    const index=spec.indexOf("=")
    const id=index>0&&ids.includes(spec.slice(0,index))?spec.slice(0,index):ids.length===1?ids[0]:undefined
    if(!id){
      if(!ids.length)throw new Error("Choose a scene with a product slot. Run sodium frames find --object.")
      throw new Error("Name the scene, e.g. --object "+ids[0]+"=product.glb.")
    }
    const path=spec.startsWith(id+"=")?spec.slice(id.length+1):spec
    objects.set(id,{file:path})
  }
  if(values.turn!==undefined||values.scale!==undefined){
    if(objects.size!==1)throw new Error("Use --turn and --scale with one GLB. Set each pose in inputs.json for multiple objects.")
  }
  if(objects.size){
    props.objects={}
    for(const [id,value] of objects){
      if(!ids.includes(id))throw new Error("Unknown product slot “"+id+"”. Choose "+ids.join(", ")+".")
      const item=typeof value==="string"?{file:value}:value
      const turn=Number(values.turn??item.turn??0),scale=Number(values.scale??item.scale??1)
      if(!Number.isFinite(turn)||!Number.isFinite(scale)||scale<=0)throw new Error("Use degrees for --turn and a positive --scale.")
      if(extname(item.file).toLowerCase()!==".glb")throw new Error("Supply a binary .glb file with embedded textures.")
      const bytes=readFileSync(item.file)
      if(bytes.length<20||bytes.toString("ascii",0,4)!=="glTF"||bytes.readUInt32LE(4)!==2)throw new Error("Expected a glTF 2.0 binary model.")
      if(media)media.set(id,{path:"media/"+id+".glb",bytes})
      props.objects[id]={file:dataURL("model/gltf-binary",bytes),turn,scale}
    }
  }else delete props.objects
  const images = [...values.image??props.images??[]]
  const labels=piece.media??[]
  for(const file of values.media??[]){
    const equals=file.indexOf("=")
    if(equals<=0)throw new Error("Write --media 'slot=path' using a media name from the brief.")
    const label=file.slice(0,equals)
    const i=labels.indexOf(label)
    if(i<0)throw new Error("Unknown input “"+label+"”. Choose "+labels.join(", ")+".")
    images[i]=file.slice(equals+1)
  }
  if(images.length){
    const types={".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".png":"image/png",".avif":"image/avif",
      ".mp4":"video/mp4",".m4v":"video/mp4",".webm":"video/webm"}
    props.images=images.map((file,index)=>{
      if(!file)return null
      const mime=types[extname(file).toLowerCase()]
      if(!mime)throw new Error("Use PNG, WebP, JPEG, AVIF, MP4 or WebM for "+file)
      const bytes=readFileSync(file)
      if(media)media.set(index,{path:"media/"+String(index+1).padStart(2,"0")+extname(file).toLowerCase(),bytes})
      return dataURL(mime,bytes)
    })
  }
  return props
}


// Node treats a separate negative argument as another flag in strict mode.
export const optionValues=args=>args.flatMap((arg,i)=>{
  if(arg==="--turn"&&/^-\d/.test(args[i+1]))return ["--turn="+args[i+1]]
  if(args[i-1]==="--turn"&&/^-\d/.test(arg))return []
  return [arg]
})
