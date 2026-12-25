import { execFile } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, watch } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { filmFile } from "./portable.mjs"

const client=`<script type="module">
const place="sodium-frames"
const note=document.createElement("pre")
note.setAttribute("role","alert")
note.style.cssText="position:fixed;inset:auto 24px 24px;margin:0;padding:16px 20px;border-radius:12px;background:#fff;color:#111;font:500 14px/1.5 monospace;white-space:pre-wrap"
new EventSource("/events").onmessage=({data})=>{
  const {error}=JSON.parse(data)
  if(error){
    note.textContent=error
    document.body.append(note)
    return
  }
  const state=window.framesPiece?.player.state
  if(state)sessionStorage[place]=JSON.stringify({progress:state.progress,playing:state.playing})
  location.reload()
}
const wait=setInterval(()=>{
  const player=window.framesPiece?.player
  if(!player)return
  clearInterval(wait)
  const {progress,playing}=JSON.parse(sessionStorage[place]??"{}")
  if(progress!==undefined)player.seek(progress)
  if(playing)player.play()
},30)
</script>`

export async function preview(args){
  const at=args.indexOf("--port")
  const port=at<0?4175:Number(args[at+1])
  if(!Number.isInteger(port)||port<0||port>65535)throw new Error("Use a port number, such as --port 4175.")
  const rest=at<0?args:args.toSpliced(at,2)
  const file=filmFile(rest[0])
  if(!file)throw new Error("Choose a film, such as sodium frames preview film.ts")
  const home=dirname(resolve(file))
  const dir=mkdtempSync(join(tmpdir(),"sodium-frames-"))
  const output=join(dir,"index.html")
  const script=fileURLToPath(new URL("./render.mjs",import.meta.url))
  const listeners=new Set()
  let html="",error=""
  let building=false,again=false
  function build(){
    if(building){again=true;return}
    building=true
    return new Promise(done=>{
      execFile(process.execPath,["--disable-warning=ExperimentalWarning",script,file,output,...rest.slice(1)],(failure,_,message)=>{
        building=false
        error=failure?message.trim()||failure.message:""
        if(!failure)html=readFileSync(output,"utf8")
        console.log(error||"Ready")
        for(const response of listeners)response.write("data: "+JSON.stringify({error})+"\n\n")
        if(again){again=false;done(build())}else done()
      })
    })
  }
  await build()
  let timer
  const watcher=watch(home,{recursive:true},(_,name)=>{
    if(!name||/(?:^|[\\/])(?:node_modules|\.git)[\\/]|\.(?:html|mp4)$/.test(name))return
    clearTimeout(timer)
    timer=setTimeout(build,80)
  })
  const server=createServer((request,response)=>{
    if(request.url==="/events"){
      response.writeHead(200,{"Content-Type":"text/event-stream","Cache-Control":"no-cache"})
      response.write(error?"data: "+JSON.stringify({error})+"\n\n":":\n\n")
      listeners.add(response)
      request.on("close",()=>listeners.delete(response))
      return
    }
    if(request.url!=="/"){response.writeHead(404).end();return}
    response.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"})
    response.end((html||"<!doctype html><html><body></body></html>").replace(/<\/body>(?![\s\S]*<\/body>)/,()=>client+"</body>"))
  })
  function stop(){
    watcher.close()
    rmSync(dir,{recursive:true,force:true})
    process.exit()
  }
  process.on("SIGINT",stop).on("SIGTERM",stop)
  server.on("error",cause=>{
    rmSync(dir,{recursive:true,force:true})
    console.error(cause.code==="EADDRINUSE"?"Port "+port+" is in use. Choose another with --port.":cause.message)
    process.exit(1)
  })
  server.listen(port,"127.0.0.1",()=>console.log("Watching "+relative(process.cwd(),file)+" at http://localhost:"+server.address().port))
}
