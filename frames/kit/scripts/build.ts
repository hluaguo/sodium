import { chmodSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { manifest, skill } from "./project.mjs"
import { kitFiles } from "./release.mjs"
import { type Entry, layerNames, intro } from "../registry.ts"
import { collections } from "../collections.ts"
import { entries } from "./frames.mjs"
import { tracks, soundtrack } from "./record.ts"
import { briefs, films, listed, read, root, text } from "./portable.mjs"

const output = (path: string, data: Uint8Array | string) => {
  const file = resolve(root,"dist",path)
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,data)
}
const catalog: Entry[] = await entries()
const campaigns = await films()
const registry=manifest(catalog,{
  layers:layerNames.map(layer=>({name:layer,intro:intro[layer],count:catalog.filter(entry=>entry.layer===layer).length})),
  collections,films:listed(campaigns),
})

function offlineCatalog(){
  const offline="node_modules/.frames-offline/"
  const source = (path: string) => text(offline+path.replace(/^\.?\//,""))
  return text(offline+"index.html")
    .replace(/<link\s+rel="icon"[^>]*?href="([^"]+)"[^>]*>/g,(_,href)=>
      href.startsWith("data:")?_:'<link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(source(href))+'">')
    .replace(/<link\s+rel="stylesheet"[^>]*?href="([^"]+)"[^>]*>/g,(_,href)=>'<style>'+source(href)+'</style>')
    .replace(/<script\s+type="module"[^>]*?src="([^"]+)"[^>]*><\/script>/g,(_,src)=>
      '<script type="module">'+source(src).replace(/<\/script/gi,"<\\/script")+'</script>')
}

const selected=process.argv[2]
if(selected?.startsWith("audio/")){
  const id=selected.slice(6)
  const piece=catalog.find(item=>item.id===id)
  if(!piece||piece.music)throw new Error("No pre-rendered audio for "+id)
  output("audio/"+id+".js",await soundtrack(piece))
}else if(selected==="registry.json"){
  output("registry.json",registry)
}else{
  output("registry.json",registry)
  output("open.html",offlineCatalog())
  output(skill,read(skill))
  output("kit/film.schema.json",read("kit/film.schema.json"))
  for(const [file,brief] of briefs(campaigns))output(file,brief)
  for(const entry of catalog)if("plan" in entry){
    output("kit/films/"+entry.id+".json",JSON.stringify({$schema:"../film.schema.json",...entry.plan as object},null,2)+"\n")
  }

  const files=kitFiles().set("registry.json",registry)
  for(const [path,content] of files)output("cli/"+path,content)
  chmodSync(resolve(root,"dist/cli/kit/scripts/frames.mjs"),0o755)
  await tracks(catalog.filter(item=>!item.music),(id,audio)=>output("audio/"+id+".js",audio))
  console.log("Sodium Frames · "+catalog.length+" pieces · "+campaigns.length+" campaigns · dist/cli")
}
