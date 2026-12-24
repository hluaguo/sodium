import { screenBounds } from "../shared/focus.ts"
import { direct, timebase, type Product } from "../shared/direct.ts"
import { draft } from "../shared/draft.ts"
import { objectPicker } from "./object.ts"
import { cliButton, options, showCLI } from "./cli.ts"
import "./piece.css"
import { clamp, paint, type FrameProps } from "../shared/frame.ts"
import { fields } from "../shared/recipes.ts"
import type { Entry } from "../registry.ts"
import { catalog, byId, link, posterURL, seconds } from "./catalog.ts"
import { shareable, to } from "./route.ts"
import { catalogUrl, results } from "./filter.ts"
import { el, esc, icon, pick, pickButton, tagButton, copy } from "./ui.ts"
import { makePlayer } from "./player.ts"
import { usage, tryProps } from "./use.ts"
import { downloads, movie } from "./download.ts"
import { soundtrackUI, frameworkInfo, frameworkNotes, readMix, mixParams } from "./music.ts"
import type { Mix } from "../shared/sound.ts"

function adjacent(piece: Entry) {
  const filtered = results()
  const list = filtered.some(entry => entry.id === piece.id) ? filtered : catalog
  const index = list.findIndex(item => item.id === piece.id)
  const move = (direction: number) => {
    const item = list[(index + list.length + direction) % list.length]
    return '<a class="control" href="'+link(item)+'" title="'+esc(item.name)+'" aria-label="'+
      (direction>0 ? "Next" : "Previous")+' piece, '+esc(item.name)+'">'+icon(direction>0?"next":"previous")+'</a>'
  }
  return list.length < 2 ? "" : '<div class="turn-page">'+move(-1)+'<span>'+(index+1)+' / '+list.length+'</span>'+move(1)+'</div>'
}

function related(section: HTMLElement, piece: Entry, signal: AbortSignal) {
  const uses = piece.parts?.flatMap(id=>byId.get(id) ?? []) ?? []
  const inFilms = catalog.filter(entry=>entry.parts?.includes(piece.id))
  const ranked = catalog.filter(entry=>entry.id!==piece.id).map((entry,i)=>({
    entry,
    score: entry.tags.filter(t=>piece.tags.includes(t)).length*2+(piece.layer===entry.layer?1:0) + 0.1*Math.sin((i+1)*piece.id.length),
  })).sort((a,b)=>b.score-a.score).map(item=>item.entry)
  const picks = uses.length ? uses : Array.from(new Set([...inFilms,...ranked])).slice(0,3)
  section.innerHTML='<h2>'+(uses.length ? "Inside this sequence" : "More to explore")+'</h2><ul class="tiles">'+
    picks.map(item=>'<li class="tile"><a class="tile-link" href="'+link(item)+'">'+
      '<div class="picture" style="--fill:'+item.defaults.paper+'">'+
      (posterURL(item.id)?'<img class="poster" src="'+posterURL(item.id)+'" loading="lazy" alt="">':'<canvas width="640" height="360" data-id="'+item.id+'" aria-hidden="true"></canvas>')+'</div>'+
      '<span class="tile-label"><strong>'+esc(item.name)+'</strong><time>'+seconds(item.duration)+'</time></span></a>'+tagButton(item)+'</li>').join("")+'</ul>'
  const observer = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue
      const canvas=target as HTMLCanvasElement
      const item=byId.get(canvas.dataset.id!)!
      void Promise.resolve(item.prepare?.()).then(()=>{
        if(signal.aborted)return
        paint(canvas.getContext("2d")!,item,item.poster)
        canvas.dataset.ready=""
      })
      observer.unobserve(target)
    }
  },{rootMargin:"400px"})
  for(const canvas of section.querySelectorAll("canvas"))observer.observe(canvas)
  signal.addEventListener("abort",()=>observer.disconnect())
}

function loadProps(piece: Entry, query: URLSearchParams) {
  const props = {...piece.defaults}
  for (const key of fields) {
    const value = query.get(key)
    if (value === null) continue
    if (key==="title" || key==="subtitle") props[key]=value.slice(0,72)
    else if (/^[\da-f]{6}$/i.test(value)) props[key]="#"+value
  }
  const target=query.get("target")
  if(target&&piece.defaults.target){
    try{props.target=screenBounds(target).join(",")}catch{props.target=piece.defaults.target}
  }
  return props
}

function actionAt(piece: Entry, progress: number) {
  return piece.backbone&&Object.entries(timebase(piece.backbone).marks)
    .find(([,seconds])=>Math.abs(progress*piece.duration-seconds)<1e-7)?.[0]
}

function share(piece: Entry, progress: number, props: FrameProps, mix:Mix={}, object?:Product) {
  const named=actionAt(piece,progress)
  const params = new URLSearchParams(named?{at:named}:{t:(progress*piece.duration).toFixed(6)})
  for (const key of fields) {
    if (props[key] !== piece.defaults[key]) params.set(key, key === "title" || key === "subtitle" ? props[key] : props[key].slice(1))
  }
  if(props.target&&props.target!==piece.defaults.target)params.set("target",props.target)
  if(object){
    params.set("cast",object.use)
    if(object.turn)params.set("turn",String(object.turn))
    if(object.scale!==1)params.set("scale",String(object.scale))
  }
  mixParams(mix).forEach((v,k)=>params.set(k,v))
  return shareable(to(piece.id,params))
}

function destination(piece: Entry) {
  const d=piece.destination
  if(!d)return ""
  const other=byId.get(d.id)
  if(!other)return ""
  const url=share(other, d.at/other.duration, {...other.defaults,...d.props})
  return '<a class="follow" href="'+esc(url)+'">'+esc(d.label)+icon("arrow")+'</a>'
}

export function detail(root: HTMLElement, piece: Entry, signal: AbortSignal, query: URLSearchParams, ui?: {title:string;href:string}) {
  root.innerHTML =
    '<div class="piece'+(piece.music?' framework':'')+'">'+
    '<div class="above"><a href="'+esc(catalogUrl())+'" class="back">'+icon("back")+'All Frames</a>'+adjacent(piece)+'</div>'+
    '<div class="spread"><section class="stage" aria-label="Preview"></section>'+
    '<aside class="caption"><div class="item-head"><a class="crumb" href="'+to("","layer="+piece.layer)+'">'+piece.layer+'</a>'+
    '<span>·</span><time>'+seconds(piece.duration)+'</time>'+
    '<button type="button" class="control share" aria-label="Copy link" title="Copy link to this moment">'+icon("link")+'</button>'+(pick.words?'':tagButton(piece))+'</div>'+
    '<h1>'+esc(piece.name)+'</h1>'+frameworkInfo(piece)+'<p class="about">'+esc(piece.description)+'</p>'+
    destination(piece)+
    (ui?'<a class="paired-ui" href="'+esc(ui.href)+'">Try '+esc(ui.title)+' in UI '+icon("arrow")+'</a>':'')+
    '<div class="obtain">'+pickButton(piece)+cliButton(piece.id,"Add with CLI",!pick.words)+
    (piece.music?'<button class="pill" data-brief>'+icon("copy")+'<span>Brief</span></button>':
      '<button class="pill" data-film>'+icon("film")+'<span>Export MP4</span></button>')+'</div>'+
    '<section class="tester"></section><details class="exports"></details></aside></div>'+
    '<section class="usage"></section><section class="related"></section></div>'
  // Keep the gallery source untouched. Only this player's drawing can be
  // redirected into a film with a second sculpture in the product group.
  const original=piece
  let selected:Product|undefined
  if(piece.model?.slot)piece={...piece}
  const key=query.get("at")
  const marks=piece.backbone&&timebase(piece.backbone).marks
  const at = key&&marks&&Object.hasOwn(marks,key)?marks[key]/piece.duration:query.has("t")?Number(query.get("t"))/piece.duration:NaN
  const {player,strips,listen} = makePlayer(el(".stage",root),piece,signal,loadProps(piece,query),Number.isFinite(at) ? clamp(at) : piece.poster,readMix(piece,query))
  const files = piece.music ? ()=>[] : tryProps(el(".tester",root),piece,player,()=>{strips();update()},signal)
  const object=objectPicker(el(".tester",root),piece,player,()=>{strips();update()},signal,piece.model?.slot?spec=>{
    selected=spec
    piece.draw=spec?direct(draft([original],{object:spec}),[original,byId.get(spec.use)!]).draw:original.draw
    for(const button of root.querySelectorAll<HTMLElement>("[data-model],[data-animated]"))button.hidden=!!spec
  }:undefined)
  el("[data-reset]",root)?.addEventListener("click",()=>{object.reset();player.redraw();strips();update()})
  el("[data-cli]",root).onclick=event=>{
    event.preventDefault()
    player.pause()
    showCLI({name:piece.name,ids:[piece.id],at:actionAt(piece,player.state.progress),
      flags:[...options(piece,player.props,files()),...object.flags(),...Array.from(mixParams(player.mix)).flatMap(([k,v])=>k==="bgm"?[]:["--"+k+" "+v])],
      rules:player.mix.rules?.map(rule=>rule.id)})
  }
  const update = usage(el(".usage",root),piece,player,files,()=>selected)
  soundtrackUI(el(".stage",root),piece,player,listen,update)
  if(piece.music){
    frameworkNotes(el(".tester",root),piece)
    const brief=el("[data-brief]",root)
    brief.onclick=()=>void copy(piece.music!.prompt,brief)
    el(".exports",root).remove()
  } else {
    downloads(el(".exports", root),piece,player)
    movie(el("[data-film]",root),root,piece,player,signal)
  }
  object.restore(query)
  const button = el(".share",root)
  button.onclick = () => {
    void copy(share(piece,player.state.progress,player.props,player.mix,selected),button)
    if (files().length||object.flags().some(flag=>flag.startsWith("--object "))) button.title="Link includes text, palette and time. Media stays on this device."
  }
  related(el(".related",root),piece,signal)
}
