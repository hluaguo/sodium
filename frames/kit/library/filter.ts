import { cliButton } from "./cli.ts"
import { shareable, to } from "./route.ts"
import { cli } from "../shared/command.ts"
import { byId, catalog, categories, matches, type Filter } from "./catalog.ts"
import { saved } from "./saved.ts"
import { intro, setLabel, sets, setSlug, type Entry } from "../registry.ts"
import { copy, el, esc, icon, saveFile } from "./ui.ts"

const fields:Record<"sort"|"set"|"length"|"media",[string,...[string,string][]]>={
  sort:["Order",["featured","Featured"],["short","Shortest first"],["long","Longest first"],["alpha","Name A–Z"]],
  set:["Collection",["all","All collections"],...sets.map((name):[string,string]=>[setSlug(name),setLabel(name)])],
  length:["Duration",["all","Any length"],["flash","Under 4 seconds"],["beat","4 to 8 seconds"],["film","8 seconds and up"]],
  media:["Inputs",["all","All inputs"],["region","Target a screen region"],["single","Takes an image or clip"],["pair","Two-shot transition"],["model","3D model · GLB"],["object","Takes your GLB"]],
}
type Key=keyof typeof fields
const keys=Object.keys(fields) as Key[]
const blank=()=>({query:"",layer:"All" as Filter,favorites:false,ids:[] as string[],set:"all",sort:"featured",length:"all",media:"all"})
export const browse={...blank(),top:0}
export function catalogUrl(){
  const q=new URLSearchParams()
  if(browse.layer!=="All")q.set("layer",browse.layer)
  if(browse.query)q.set("q",browse.query)
  if(browse.favorites)q.set("saved","1")
  if(browse.ids.length)q.set("ids",browse.ids.join(","))
  for(const key of keys)if(browse[key]!==fields[key][1][0])q.set(key,browse[key])
  return to("",q)
}
export function readBrowse(q:URLSearchParams){
  const old=catalogUrl()
  Object.assign(browse,blank())
  browse.layer=categories.find(c=>c===q.get("layer"))??"All"
  browse.query=q.get("q")??""
  browse.favorites=q.get("saved")==="1"
  browse.ids=[...new Set((q.get("ids")??"").split(",").filter(id=>byId.has(id)))]
  for(const key of keys){
    const value=q.get(key)
    if(value&&fields[key].some(choice=>Array.isArray(choice)&&choice[0]===value))browse[key]=value
  }
  if(catalogUrl()!==old)browse.top=0
}
export function results(){
  const picked=browse.ids.length?browse.ids:browse.favorites?[...saved]:null
  const items=picked?picked.flatMap(id=>byId.get(id)??[]):catalog
  const shown=items.filter(item=>{
    const {layer,favorites,set,query,length,media}=browse
    if(layer!=="All"&&item.layer!==layer)return false
    if(favorites&&!saved.has(item.id))return false
    if(set!=="all"&&!item.tags.some(tag=>tag.toLowerCase().replaceAll(" ","-")===set))return false
    if(length==="flash"&&item.duration>=4||length==="beat"&&(item.duration<4||item.duration>=8)||length==="film"&&item.duration<8)return false
    if(media==="region"&&!item.defaults.target)return false
    if(media==="single"&&!item.media?.length)return false
    if(media==="pair"&&(item.layer!=="Transitions"||(item.media?.length??0)<2))return false
    if(media==="model"&&!item.model)return false
    if(media==="object"&&!item.model?.slot&&!item.objects)return false
    return !query||matches(item,query)
  })
  switch(browse.sort){
    case "short":return shown.sort((a,b)=>a.duration-b.duration)
    case "long":return shown.sort((a,b)=>b.duration-a.duration)
    case "alpha":return shown.sort((a,b)=>a.name.localeCompare(b.name))
    default:return shown
  }
}
export const filterMenu=()=>'<div class="filters">'+
  '<button type="button" class="control fine" aria-label="Filter and sort" title="Filter and sort" aria-expanded="false" aria-controls="options">'+icon("filter")+'</button>'+
  '<div class="filter-options" id="options" hidden><div><strong>Filter & sort</strong><button data-clear>Reset</button></div>'+
  keys.map(key=>{
    const [label,...options]=fields[key]
    return '<label>'+label+'<select name="'+key+'">'+options.map(([value,text])=>'<option value="'+value+'">'+text+'</option>').join("")+'</select></label>'
  }).join("")+'<button class="pill black" data-apply></button></div></div>'

export function filterShelf(root:HTMLElement,signal:AbortSignal,refresh:()=>void) {
  const menu=el(".filters",root),opener=el(".fine",root),pane=el(".filter-options",root)
  const label=el("[data-apply]",pane),row=el(".current",root)
  const controls=Array.from(pane.querySelectorAll<HTMLSelectElement>("select"))
  const toggle=(on:boolean)=>{
    pane.hidden=!on
    opener.setAttribute("aria-expanded",String(on))
  }
  opener.onclick=()=>toggle(!!pane.hidden)
  label.onclick=()=>{toggle(false);opener.focus()}
  document.addEventListener("pointerdown",e=>{if(!menu.contains(e.target as Node))toggle(false)},{signal})
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!pane.hidden){toggle(false);opener.focus()}
  },{signal})
  menu.addEventListener("focusout",e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget as Node))toggle(false)})
  for(const control of controls)control.onchange=()=>{
    browse[control.name as Key]=control.value
    refresh()
  }
  el("[data-clear]",pane).onclick=()=>{
    for(const key of keys)browse[key]=fields[key][1][0]
    refresh()
  }
  return (items:Entry[])=>{
    const enabled=keys.filter(key=>browse[key]!==fields[key][1][0])
    opener.toggleAttribute("data-on",!!enabled.length)
    label.textContent="Show "+items.length+(items.length===1?" piece":" pieces")
    for(const control of controls)control.value=browse[control.name as Key]
    const custom=!!(browse.ids.length||browse.favorites)
    const filter=browse.layer!=="All"||!!browse.query||!!enabled.length
    row.hidden=!custom&&!filter
    if(row.hidden)return
    const message=browse.ids.length?"Shared selection":browse.favorites?"Saved on this device":browse.layer!=="All"?intro[browse.layer]:""
    row.innerHTML='<div class="results-info">'+(message?'<span>'+esc(message)+'</span>':"")+
      enabled.map(key=>{
        const value=fields[key].find(group=>typeof group!=="string"&&group[0]===browse[key])
        return '<button type="button" data-clear-key="'+key+'">'+esc(value?.[1]??"")+icon("close")+'</button>'
      }).join("")+'</div><div class="shortlist">'+
      (items.length?(custom?cliButton(items.map(item=>item.id).join(","),"Add with CLI",false):"")+'<button class="pill" data-share>'+icon("link")+'<span>Copy link</span></button><button class="pill" data-hand>'+icon("code")+'<span>Agent brief</span></button>':"")+
      '<button data-reset-filters>Show all</button></div>'
    el("[data-reset-filters]",row).onclick=()=>{
      Object.assign(browse,blank())
      el<HTMLInputElement>(".search input",root).value=""
      refresh()
    }
    for(const button of row.querySelectorAll<HTMLButtonElement>("[data-clear-key]")){
      button.onclick=()=>{
        const id=button.dataset.clearKey as Key
        browse[id]=fields[id][1][0]
        refresh()
      }
    }
    if(!items.length)return
    const ids=items.map(piece=>piece.id)
    const share=el("[data-share]",row)
    share.onclick=()=>{
      void copy(shareable(custom?to("","ids="+ids.join(",")):catalogUrl()),share)
    }
    const hand=el("[data-hand]",row)
    hand.title="Download this selection with IDs, slots, props and key frames"
    hand.onclick=()=>{
      const selection={
        name:"Sodium Frames selection",version:1,
        direction:"Choose one gesture from the pieces below. Use its source sample label in a pin. Write a film brief using kit/film.schema.json. Keep image names in slot order and choose BGM rules only if needed.",
        add:cli+" add "+ids.join(" ")+" --to ./src",
        pieces:items.map(({id,name,layer,description,duration,poster,samples,defaults,media,parts,music,backbone})=>({
          id,name,layer,description,duration,poster,samples,defaults,media,parts,music,backbone,
        })),
      }
      saveFile(new Blob([JSON.stringify(selection,null,2)+"\n"],{type:"application/json"}),"frames-selection.json")
    }
  }
}
