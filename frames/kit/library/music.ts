import "./music.css"
import { byId, catalog } from "./catalog.ts"
import { storage } from "./saved.ts"
import { to } from "./route.ts"
import type { Entry } from "../registry.ts"
import { clamp, type Motion } from "../shared/frame.ts"
import { score, waveFile, type Mix } from "../shared/sound.ts"
import type { Player } from "../shared/playback.ts"
import { action, el, esc, icon, saveFile } from "./ui.ts"

const rules=catalog.filter(item=>item.music).sort((a,b)=>a.name.localeCompare(b.name))

export function mixParams(mix:Mix){
  const query=new URLSearchParams()
  if(mix.rules?.length)query.set("bgm",mix.rules.map(r=>r.id).join(","))
  if(mix.level!==undefined&&mix.level!==(mix.rules?.length ? .57 : 1))query.set("level",String(mix.level))
  if(mix.effects!==undefined&&mix.effects!==1)query.set("fx",String(mix.effects))
  return query
}
export function readMix(piece:Entry,query:URLSearchParams):Mix {
  if(piece.music)return {}
  const chosen=(query.get("bgm")??"").split(",").flatMap(id=>{
    const item=byId.get(id)
    return item?.music?[item]:[]
  })
  const number=(key:string,fallback:number)=>{
    const value=Number(query.get(key))
    return query.has(key)&&Number.isFinite(value) ? clamp(value) : fallback
  }
  return {rules:[...new Set(chosen)],level:number("level",chosen.length ? .57 : 1),effects:number("fx",1)}
}

export function saveWave(piece:Motion,mix:Mix,suffix="") {
  const data=waveFile(score(piece,48000,mix))
  saveFile(new Blob([data],{type:"audio/wav"}),piece.id+suffix+".wav")
}

export function frameworkInfo(piece:Entry) {
  if(!piece.music)return ""
  return '<div class="rule-info">Framework · '+esc(piece.music.role)+'</div>'
}

export function frameworkNotes(node:HTMLElement,piece:Entry){
  const rule=piece.music!
  node.innerHTML='<h2>Give your agent</h2><ul>'+rule.inputs.map(input=>'<li>'+esc(input)+'</li>').join("")+
    '</ul><h2>Choose a sound</h2><p>'+rule.voices.map(esc).join(" · ")+'</p>'
}

export function soundtrackUI(stage:HTMLElement,piece:Entry,player:Player,listen:()=>void,onChange:()=>void) {
  const node=document.createElement("section")
  node.className="music-controls"
  if(piece.music){
    node.setAttribute("aria-label","Try a music framework")
    el(".cinema",stage).after(node)
    const recent=byId.get(storage.read("last-film"))
    const choices=catalog.filter(item=>!item.music)
    const first=recent&&!recent.music?recent:choices[0]
    node.innerHTML='<p>A four-second sound study. The rule adapts to the timing of each shot.</p>'+
      '<div class="pair"><label for="pair-film">Apply to</label><select id="pair-film">'+choices.map(shot=>
        '<option value="'+shot.id+'"'+(shot===first?" selected":"")+'>'+esc(shot.name)+'</option>').join("")+
        '</select><a class="pill">Try it '+icon("arrow")+'</a></div>'
    const select=el<HTMLSelectElement>("#pair-film",node)
    const point=()=>{el<HTMLAnchorElement>("a",node).href=to(select.value,"bgm="+piece.id)}
    select.onchange=point
    point()
    return
  }
  storage.write("last-film",piece.id)
  node.setAttribute("aria-label","Music and sound")
  stage.append(node)
  const slider=(id:string,label:string)=>'<label class="levels"><span>'+label+'</span>'+
    '<input type="range" data-gain="'+id+'" min="0" max="100"><output></output></label>'
  node.innerHTML=
    '<div class="choose-rule"><label for="music-id">'+icon("note")+'Add BGM</label>'+
    '<select id="music-id"><option value="">Choose a framework</option>'+
    rules.map(item=>'<option value="'+item.id+'">'+esc(item.name+" · "+item.music!.role)+'</option>').join("")+
    '</select>'+action("audio","Listen with sound","data-listen")+'</div>'+
    '<div class="selected-rules"></div>'+
    '<div class="levels-grid">'+slider("level","Music")+slider("effects","Effects")+'</div>'
  const select=el<HTMLSelectElement>("#music-id",node)
  const volume=el<HTMLInputElement>('[data-gain="level"]',node)
  const fx=el<HTMLInputElement>('[data-gain="effects"]',node)
  const selection=el(".selected-rules",node)
  const selected=new Set(player.mix.rules??[])
  const value=(input:HTMLInputElement)=>Number(input.value)/100
  const label=(input:HTMLInputElement)=>{el("output",input.parentElement!).textContent=input.value+"%"}
  function changed() {
    player.setMix({rules:[...selected],level:value(volume),effects:value(fx)})
    listen()
    onChange()
  }
  function show() {
    const ids=new Set([...selected].map(r=>r.id))
    for(const option of select.options)option.disabled=ids.has(option.value)
    selection.innerHTML=[...selected].map(item=>'<span><a href="'+to(item.id)+'">'+esc(item.name)+'</a>'+
      action("close","Remove "+item.name,'data-remove="'+item.id+'"')+'</span>').join("")
    for(const button of selection.querySelectorAll<HTMLButtonElement>("[data-remove]")){
      button.onclick=()=>{
        selected.delete(byId.get(button.dataset.remove!)!)
        if(!selected.size){volume.value="100";label(volume)}
        show()
        changed()
      }
    }
  }
  volume.value=String(Math.round((player.mix.level??1)*100))
  fx.value=String(Math.round((player.mix.effects??1)*100))
  for(const input of [volume,fx]){
    label(input)
    input.oninput=()=>label(input)
    input.onchange=changed
  }
  select.onchange=()=>{
    const rule=byId.get(select.value)
    if(!rule?.music)return
    if(!selected.size){volume.value="57";label(volume)}
    selected.add(rule)
    select.value=""
    show()
    changed()
  }
  el("[data-listen]",node).onclick=()=>{player.seek(0);listen()}
  show()
}
