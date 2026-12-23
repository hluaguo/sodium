import "./cli.css"
import { action, copy, el, esc, icon } from "./ui.ts"
import { byId, storage } from "./catalog.ts"
import { fields } from "../shared/recipes.ts"
import type { FrameProps, Motion } from "../shared/frame.ts"

const paths=[
  {label:"Sodium",command:"sodium frames",note:"Use the Sodium CLI with a local Frames kit. Choose Repository to run directly from the Sodium checkout."},
  {label:"Repository",command:"node sodium-mcp/src/cli.ts frames",note:"Run from the Sodium repository root with the frames folder present and Node 24.3 or newer."},
  {label:"Kit folder",command:"node kit/scripts/frames.mjs",note:"Run from the root of the standalone CLI folder with Node 24.3 or newer."},
]
export const quote=(value:string)=>"'"+value.replaceAll("'","'\\''")+"'"

export function options(item:Motion,props:FrameProps,files:string[]){
  const overrides=fields.flatMap(key=>props[key]!==item.defaults[key]?["--"+key+" "+quote(props[key])]:[])
  if(props.target&&item.defaults.target&&props.target!==item.defaults.target)overrides.push("--target "+quote(props.target))
  for(const [i,name] of files.entries())if(name&&item.media?.[i])overrides.push("--media "+quote(item.media[i]+"="+name))
  return overrides
}

type Selection={ids:string[];name:string;campaign?:boolean;flags?:string[];rules?:string[];at?:string}
type Line=[label:string,command:string,tip:string]

export function showCLI({ids,name,campaign,flags=[],rules=[],at}:Selection){
  const first=byId.get(ids[0])
  const actors=flags.flatMap(flag=>flag.startsWith("--cast ")?[flag.slice(7)]:[])
  const chosen=[...new Set([...ids,...rules,...actors])].join(" ")
  const many=ids.length>1
  const init:Line=[first?.music?"Start a music rule":"Start an editable film",
    ["init",ids[0],...flags,...rules.map(rule=>"--bgm "+rule)].join(" "),
    first?.music?"Open the diagram in index.html. Supply tempo, timing and musical material in brief.json.":
      "Open "+ids[0]+"/index.html. Edit the brief, source and inputs in that folder, then run npm run preview."]
  const add:Line=["Add to an existing app","add "+chosen+" --to ./src",
    "Copy the selected TypeScript, artwork and dependencies into src/kit. Load src/kit/fonts.css in the app."]
  const lines:Line[]=many?[add]:campaign||flags.length?[init,add]:[add,init]
  if(!many&&first?.backbone){
    const marks=first.backbone.marks
    const edit=at??Object.keys(marks)[0]
    const overrides=flags.filter(flag=>/^--(media|title|subtitle|ink|paper|accent) /.test(flag))
    lines.splice(1,0,["Direct the timing",["backbone",first.id,"--mark",edit+"="+marks[edit],...overrides,"--to","./"+first.id+"-edit"].join(" "),
      "Change "+marks[edit]+" to move “"+edit+"” at "+first.backbone.fps+" fps. The project includes an editable film brief."])
    if(at)lines.unshift(["Inspect this moment","inspect "+first.id+" --at "+at,
      "Read the source time, camera and active layers at “"+at+"” in the original piece."])
  }
  if(!many&&first?.defaults.target){
    const target=flags.find(f=>f.startsWith("--target "))??"--target "+first.defaults.target
    lines.push(["Direct a screen recording","focus "+first.id+" "+target+" --screen app.mp4 --to ./demo","Replace app.mp4 with a local recording. The region uses fractions of the original picture."])
  }
  if(many&&ids.length<=12&&ids.some(id=>!byId.get(id)?.music))lines.push(["Draft a film","brief "+chosen+" > film.json","Change the shot order and timing in film.json. A transition between shots takes its images from both."])
  if(first?.model&&!flags.some(flag=>flag.startsWith("--cast")))lines.push(["Export the 3D model","render "+first.id+" "+first.id+".glb --animate"+(flags.length?" "+flags.join(" "):""),"Includes the animated object and camera. Requires Chromium and playwright-core."])
  if(campaign||many)lines.push(["Find more films","films","Read the list of editable campaigns with their IDs."])
  const dialog=document.createElement("dialog")
  dialog.className="cli-dialog"
  dialog.setAttribute("aria-labelledby","cli-name")
  dialog.innerHTML='<header><div><p>'+icon("terminal")+'Sodium CLI</p><h2 id="cli-name">'+esc(name)+'</h2></div>'+
    action("close","Close command guide","data-close")+'</header>'+
    '<nav aria-label="Run commands from">'+paths.map(({label})=>'<button>'+label+'</button>').join("")+'</nav>'+
    '<p class="cli-origin"></p><section></section>'+
    '<footer><a href="#/guide">Quick start '+icon("arrow")+'</a><button data-skill>'+icon("copy")+'<span>Copy skill command</span></button></footer>'
  el(".frames-wrap").append(dialog)
  const buttons=[...dialog.querySelectorAll<HTMLButtonElement>("nav button")]
  const origin=el(".cli-origin",dialog)
  const target=el("section",dialog)
  const skill=el("[data-skill]",dialog)
  function select(index:number){
    const path=paths[index]??paths[0]
    origin.textContent=path.note+(flags.some(flag=>flag.startsWith("--media")||flag.startsWith("--object"))?" Put your input files in the working directory or edit their paths.":"")
    buttons.forEach((button,i)=>button.setAttribute("aria-pressed",String(index===i)))
    target.innerHTML=lines.map(([label,command,tip])=>
      '<div><h3>'+esc(label)+'</h3><div class="cli-command"><pre tabindex="0">'+esc(path.command+" "+command)+'</pre>'+
      '<button aria-label="Copy command to '+esc(label.toLowerCase())+'" class="pill">'+icon("copy")+'<span>Copy</span></button></div><p>'+esc(tip)+'</p></div>').join("")
    for(const button of target.querySelectorAll<HTMLButtonElement>("button")){
      button.onclick=()=>void copy(button.previousElementSibling!.textContent!,button)
    }
    skill.onclick=()=>void copy(path.command+" skill --to ./.agents/skills",skill)
    storage.write("cli",path.label)
  }
  buttons.forEach((button,i)=>button.onclick=()=>select(i))
  select(Math.max(0,paths.findIndex(path=>path.label===storage.read("cli",location.pathname.startsWith("/frames/")?"Repository":"Sodium"))))
  el("[data-close]",dialog).onclick=()=>dialog.close()
  el("footer a",dialog).onclick=()=>dialog.close()
  dialog.addEventListener("click",event=>{
    if(event.target!==dialog)return
    const box=dialog.getBoundingClientRect()
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close()
  })
  const close=()=>dialog.close()
  window.addEventListener("hashchange",close)
  dialog.onclose=()=>{window.removeEventListener("hashchange",close);dialog.remove()}
  dialog.showModal()
}

export function cliButton(id:string,label="Add with CLI",strong=true){
  return '<button type="button" class="pill'+(strong?' black':'')+'" data-cli="'+esc(id)+'">'+icon("terminal")+'<span>'+esc(label)+'</span></button>'
}

export function wireCLI(host:HTMLElement,signal:AbortSignal){
  host.addEventListener("click",event=>{
    const trigger=(event.target as Element).closest<HTMLButtonElement>("[data-cli]")
    if(!trigger||event.defaultPrevented)return
    if(!trigger.dataset.cli){
      const specific=host.querySelector<HTMLButtonElement>("[data-frames-content] [data-cli]")
      if(specific){specific.click();return}
      return showCLI({ids:["release-day"],name:"Make your first film",campaign:true})
    }
    const ids=trigger.dataset.cli.split(",").filter(id=>byId.has(id))
    if(!ids.length)return
    showCLI({ids,name:ids.length>1?ids.length+" selected pieces":byId.get(ids[0])!.name})
  },{signal})
}
