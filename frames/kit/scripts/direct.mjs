import { existsSync, readFileSync } from "node:fs"
import { basename, dirname, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { direct, sources } from "../shared/direct.ts"
import { frameCount } from "../shared/cadence.ts"
import { graph, inCode, lookup, modules, root } from "./portable.mjs"

/** Resolve local registry IDs only. A film is plain JSON and never an
 * interpolated expression, even when its title contains markup or quotes. */
export function blueprint(path) {
  const plan=typeof path==="object" ? path : JSON.parse(readFileSync(path,"utf8"))
  if(!/^[a-z0-9-]+$/.test(plan.id)||!Array.isArray(plan.shots))throw new Error("Give the film a lowercase id and shots array.")
  const ids=sources(plan)
  if(ids.some(id=>id.startsWith("scene:")))throw new Error("“"+plan.name+"” draws its own scenes, so its JSON cannot run alone. Use the .ts file.")
  const files=ids.map(id=>{
    const source=/^[a-z0-9-]+$/.test(id)&&lookup(id)
    if(!source)throw new Error("Missing piece “"+id+"”. Run frames list to see the installed pieces.")
    return source
  })
  const entry="kit/films/"+plan.id+".ts"
  const source=[
    'import { direct, type FilmPlan } from "../shared/direct.ts"',
    ...files.map((file,i)=>'import part'+i+' from "../'+file.slice(4)+'"'),
    "",
    "const plan:FilmPlan = "+JSON.stringify(plan,null,2),
    "",
    "export default direct(plan, ["+ids.map((_,i)=>"part"+i).join(", ")+"])",
    "",
  ].join("\n")
  return {plan,entry,source,files}
}

export const runtime=["kit/shared/objects.ts","kit/shared/playback.ts","kit/shared/board.ts","kit/shared/framing.ts"]
const local=file=>file instanceof URL?file.protocol==="file:"?fileURLToPath(file):file.href:file

async function loadCode(path){
  const file=resolve(path)
  if(!existsSync(file))throw new Error("No film at "+file+".")
  const film=(await import(pathToFileURL(file).href)).default
  if(!film?.plan||!film.time)throw new Error("End "+basename(file)+" with export default film({ ... }).")
  const files=film.files?.map(item=>{
    const name=local(item)
    if(name&&/^https?:/.test(name))throw new Error("Films render offline. Save "+name+" beside the film and use its file name.")
    return !name||name.startsWith("data:")?name:resolve(dirname(file),name)
  })
  const bundle=(extra=[])=>graph([file,...runtime,...extra])
  return {plan:film.plan,film:{...film,files},files:[file],bundle,entry:modules([file]).entry}
}

export async function loadFilm(path) {
  if(inCode(path))return loadCode(path)
  const {plan,entry,source,files}=blueprint(path)
  const modules=await Promise.all(files.map(async file=>(await import(pathToFileURL(resolve(root,file)).href)).default))
  const film=direct(plan,modules)
  return {
    plan,entry,film,files,pieces:files,
    bundle(extra=[]){
      return graph([entry,...runtime,...extra],new Map([[entry,source]]))
    },
  }
}

export function describe(film,at) {
  if(at!==undefined)return film.trace(at)
  return {
    id:film.id,name:film.name,duration:film.duration,fps:film.fps,frameCount:frameCount(film.duration,film.fps),
    media:film.media??[],objects:film.objects??{},formats:film.plan.formats??{},captions:film.plan.captions??[],parts:film.parts,timeline:film.timeline,
    marks:Object.fromEntries(Object.keys(film.marks).map(label=>[label,film.trace(label)])),
    samples:film.samples.map(([point,label])=>({label,...film.trace(point*film.duration)})),
    cues:film.cues.map(({at,...event})=>({seconds:at*film.duration,...event})),
  }
}
