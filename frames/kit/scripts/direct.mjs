import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { direct, sources } from "../shared/direct.ts"
import { frameCount } from "../shared/cadence.ts"
import { graph, lookup, root } from "./portable.mjs"

/** Resolve local registry IDs only. A film is plain JSON and never an
 * interpolated expression, even when its title contains markup or quotes. */
export function blueprint(path) {
  const plan=typeof path==="object" ? path : JSON.parse(readFileSync(path,"utf8"))
  if(!/^[a-z0-9-]+$/.test(plan.id)||!Array.isArray(plan.shots))throw new Error("Give the film a lowercase id and shots array.")
  const ids=sources(plan)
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

export async function loadFilm(path) {
  const {plan,entry,source,files}=blueprint(path)
  const modules=await Promise.all(files.map(async file=>(await import(pathToFileURL(resolve(root,file)).href)).default))
  const film=direct(plan,modules)
  return {
    plan,entry,film,files,
    bundle(extra=[]){
      return graph([entry,"kit/shared/objects.ts","kit/shared/playback.ts","kit/shared/board.ts","kit/shared/framing.ts",...extra],new Map([[entry,source]]))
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
