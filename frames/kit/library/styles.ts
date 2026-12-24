import { cliButton } from "./cli.ts"
import "./styles.css"
import "./piece.css"
import { collections, type Collection } from "../collections.ts"
import { paint } from "../shared/frame.ts"
import { directionPrompt, directions } from "../shared/styles.ts"
import { byId, posterURL, typography } from "./catalog.ts"
import { to } from "./route.ts"
import { cards } from "./gallery.ts"
import { makePlayer } from "./player.ts"
import { copy, el, esc, icon, saveFile } from "./ui.ts"

const serial=(i:number)=>String(i+1).padStart(2,"0")
const total=collections.reduce((sum,group)=>sum+group.directions.length,0)
const familyUrl=(group:Collection,piece?:string)=>to("styles","set="+group.id+(piece?"&piece="+piece:""))
const link=(group:Collection,dir:Collection["directions"][number],current?:string)=>
  '<a href="'+familyUrl(group,dir.piece)+'" '+(current===dir.piece?'aria-current="page"':'')+'>'+esc(dir.style)+'</a>'

function index(root:HTMLElement,signal:AbortSignal,query:URLSearchParams){
  root.innerHTML=
    '<article class="style-index"><header class="library-head"><h1>Style index<sup>'+total+'</sup></h1>'+
    '<label class="search">'+icon("search")+
    '<input type="search" placeholder="Find a style" aria-label="Find a style" autocomplete="off" spellcheck="false" aria-keyshortcuts="/"><kbd>/</kbd></label></header>'+
    '<div class="style-bar"><p>Choose a visual direction to see the starting piece and a suggested edit.</p>'+
    '<button data-index>'+icon("download")+'Style index JSON</button></div>'+
    '<div class="families"></div><p class="missing" role="status" hidden>No matching styles. Try a shorter name.</p></article>'
  const input=el<HTMLInputElement>("input",root)
  input.value=query.get("q")??""
  const grid=el(".families",root)
  const empty=el(".missing",root)
  const tiles=collections.map((group,i)=>{
    const family=document.createElement("section")
    const covers=group.pieces.flatMap(id=>byId.get(id)??[]).filter(piece=>!piece.music).slice(0,3)
    family.innerHTML=
      '<a class="family" href="'+familyUrl(group)+'"><div class="family-covers">'+
      covers.map(item=>posterURL(item.id)?'<img width="960" height="540" loading="lazy" src="'+posterURL(item.id)+'" alt="">':'<canvas width="1" height="1" data-piece="'+item.id+'" style="background:'+item.defaults.paper+'" aria-hidden="true"></canvas>').join("")+
      '</div><h2><span>'+serial(i)+'</span>'+esc(group.name)+icon("arrow")+'</h2></a>'+
      '<nav aria-label="'+esc(group.name)+'">'+group.directions.map(dir=>link(group,dir)).join("")+'</nav>'
    grid.append(family)
    return family
  })
  let frame=0
  const queue=new Set<HTMLCanvasElement>()
  function render(){
    frame=0
    const start=performance.now()
    while(queue.size){
    const canvas=queue.values().next().value
    if(!canvas)return
    queue.delete(canvas)
    const piece=byId.get(canvas.dataset.piece!)!
    const width=canvas.clientWidth
    if(width){
      canvas.width=Math.min(1088,Math.max(272,Math.ceil(width*Math.max(1.65,devicePixelRatio)/16)*16))
      canvas.height=canvas.width*9/16
      paint(canvas.getContext("2d")!,piece,piece.poster)
      canvas.dataset.ready=""
    }
    if(performance.now()-start>=10)break
    }
    if(queue.size)frame=requestAnimationFrame(render)
  }
  const observer=new IntersectionObserver(records=>{
    for(const record of records){
      const canvas=record.target as HTMLCanvasElement
      if(!record.isIntersecting){queue.delete(canvas);continue}
      const piece=byId.get(canvas.dataset.piece!)!
      void Promise.all([typography,piece.prepare?.()]).then(()=>{
        if(signal.aborted||!canvas.isConnected||canvas.dataset.ready!==undefined)return
        if(piece.prepare){
          const rest=[...queue]
          queue.clear()
          queue.add(canvas)
          for(const item of rest)queue.add(item)
        }else queue.add(canvas)
        if(!frame)frame=requestAnimationFrame(render)
      })
    }
  },{rootMargin:"180px"})
  for(const canvas of grid.querySelectorAll("canvas"))observer.observe(canvas)
  const search=()=>{
    const matches=directions(collections,input.value)
    empty.hidden=matches.length>0
    tiles.forEach((tile,i)=>{
      const match=matches.find(group=>group.id===collections[i].id)
      tile.hidden=!match
      if(!match)return
      el<HTMLAnchorElement>(".family",tile).href=familyUrl(match,match.directions.length===1?match.directions[0].piece:undefined)
      const subset=new Set(match.directions.map(dir=>dir.style))
      for(const a of tile.querySelectorAll("nav a"))a.toggleAttribute("data-match",!!input.value&&subset.has(a.textContent!))
    })
  }
  input.oninput=()=>{
    search()
    history.replaceState(history.state,"",to("styles",input.value?"q="+encodeURIComponent(input.value):""))
  }
  input.onkeydown=event=>{
    if(event.key==="Enter"){
      const a=grid.querySelector<HTMLAnchorElement>("section:not([hidden]) a")
      a?.click()
    }
  }
  document.addEventListener("keydown",event=>{
    if(!event.defaultPrevented&&event.key==="/"&&!(event.target as Element).closest("input,textarea,select,dialog,[role=dialog]")&&!event.ctrlKey&&!event.metaKey){
      event.preventDefault()
      input.focus()
      input.select()
    }
  },{signal})
  el("[data-index]",root).onclick=()=>saveFile(new Blob([JSON.stringify(directions(collections,input.value),null,2)+"\n"],{type:"application/json"}),"sodium-styles.json")
  signal.addEventListener("abort",()=>{
    observer.disconnect()
    cancelAnimationFrame(frame)
    queue.clear()
  })
  search()
}

async function detail(root:HTMLElement,signal:AbortSignal,group:Collection,query:URLSearchParams){
  const match=group.directions.find(row=>row.piece===query.get("piece")&&byId.has(row.piece))??
    group.directions.find(row=>row.piece===group.pieces[0]&&byId.has(row.piece))??
    group.directions.find(row=>byId.has(row.piece))
  if(!match)return index(root,signal,query)
  const item=byId.get(match.piece)!
  const all=group.pieces.flatMap(id=>byId.get(id)??[])
  const i=collections.indexOf(group)
  const next=(direction:number)=>familyUrl(collections[(i+direction+collections.length)%collections.length])
  await Promise.all([typography,item.prepare?.()])
  if(signal.aborted)return
  document.title=match.style+" · Sodium Frames"
  root.innerHTML=
    '<article class="direction-page"><div class="above"><a class="back" href="'+to("styles")+'">'+icon("back")+'Style index</a>'+
    '<div class="turn-page"><a class="control" aria-label="Previous family" href="'+next(-1)+'">'+icon("previous")+'</a>'+
    '<span>'+serial(i)+' / '+collections.length+'</span><a class="control" aria-label="Next family" href="'+next(1)+'">'+icon("next")+'</a></div></div>'+
    '<header><h1>'+esc(group.name)+'</h1><nav aria-label="Styles in this family">'+group.directions.map(dir=>link(group,dir,match.piece)).join("")+'</nav></header>'+
    '<div class="spread"><div class="stage"></div><aside><div class="style-piece"><a href="'+to(item.id)+'">'+esc(item.name)+icon("arrow")+'</a>'+
    '<a href="'+to("","layer="+item.layer)+'">'+item.layer+'</a></div><h2>'+esc(match.style)+'</h2><p>'+esc(match.move)+'</p>'+
    '<div class="actions"><button class="pill black" data-move>'+icon("copy")+'<span>Copy agent prompt</span></button>'+
    cliButton(item.id,"Add with CLI",false)+'</div>'+
    '<div class="direction-brief"><h3>Film idea</h3><p>'+esc(group.prompt)+'</p>'+
    '<button data-brief>'+icon("copy")+'<span>Copy film idea</span></button></div></aside></div>'+
    '<section class="companions"><div><h2>In this family</h2>'+
    '<a href="'+to("","ids="+all.map(piece=>piece.id).join(","))+'">See all '+all.length+icon("arrow")+'</a></div><ul class="tiles"></ul></section></article>'
  makePlayer(el(".stage",root),item,signal,{},item.poster,{})
  const move=el("[data-move]",root)
  move.onclick=()=>void copy(directionPrompt(match,item),move)
  const brief=el("[data-brief]",root)
  brief.onclick=()=>void copy([group.prompt,"Use the "+group.name+" family in Sodium Frames.",
    "Start with "+all.map(piece=>piece.id).join(", ")+". Choose the pieces that further the product story.",
    "Write an editable JSON film brief. Tie the main action to a named mark, inspect that moment and render a board of six frames."].join("\n"),brief)
  await cards(el(".companions ul",root),signal)(all.filter(p=>p.id!==item.id))
}

export async function styles(root:HTMLElement,signal:AbortSignal,query:URLSearchParams){
  const group=collections.find(group=>group.id===query.get("set"))
  return group?detail(root,signal,group,query):index(root,signal,query)
}
