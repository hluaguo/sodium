import { readdirSync } from "node:fs"
import { extname, resolve } from "node:path"
import { folders } from "../shared/layers.ts"
import { digest, read, root } from "./portable.mjs"
import { assets, library, node } from "./project.mjs"

const binary=new Set([".webp",".png",".woff2"])

export function kitFiles(){
  const files=new Map(Object.entries({
    ...assets(),
    "README.md":read("kit/README.md"),
    "package.json":JSON.stringify({
      name:"sodium-frames",private:true,type:"module",license:"MIT",engines:{node:">=22.18"},
      bin:{"sodium-frames":"kit/scripts/frames.mjs"},
      scripts:{frames:node+"kit/scripts/frames.mjs",render:node+"kit/scripts/render.mjs"},
    },null,2)+"\n",
  }))
  for(const path of ["kit/registry.ts","kit/collections.ts",...library])files.set(path,read(path))
  for(const folder of [...folders,"shared","adapters","assets","films","vendor"]){
    for(const item of readdirSync(resolve(root,"kit",folder),{recursive:true,withFileTypes:true})){
      if(!item.isFile())continue
      const path=resolve(item.parentPath,item.name).slice(resolve(root).length+1).replaceAll("\\","/")
      files.set(path,read(path))
    }
  }
  return files
}

export function download(){
  const source={},media={},files=new Map()
  const publish=(bytes,extension)=>{
    const sha256=digest(bytes)
    const url="/frames/cli/"+sha256.slice(0,20)+extension
    files.set(url,bytes)
    return {url,sha256}
  }
  for(const [path,data] of kitFiles()){
    const extension=extname(path)
    if(binary.has(extension))media[path]=publish(data,extension)
    else source[path]=data.toString()
  }
  const index={format:1,source:publish(Buffer.from(JSON.stringify(source)),".json"),media}
  files.set("/frames/cli/index.json",Buffer.from(JSON.stringify(index)))
  return files
}
