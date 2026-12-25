import { cliButton, options, showCLI } from "./cli.ts"
import "./guide.css"
import "./piece.css"
import "./director.css"
import schema from "../film.schema.json"
import { direct, sources, sourceFrame, type FilmPlan } from "../shared/direct.ts"
import { present, ratios, type Ratio } from "../shared/framing.ts"
import { objectPicker } from "./object.ts"
import { settings } from "../shared/recipes.ts"
import { subtitles } from "../shared/captions.ts"
import { campaigns } from "./campaigns.ts"
import type { Entry } from "../registry.ts"
import { byId, catalog, seconds, typography } from "./catalog.ts"
import { makePlayer } from "./player.ts"
import { to } from "./route.ts"
import { cli } from "../shared/command.ts"
import { movie } from "./download.ts"
import { tryProps } from "./use.ts"
import { copy, el, esc, icon, saveFile } from "./ui.ts"

const covers=import.meta.glob<string>("./covers/*.webp",{eager:true,query:"?url",import:"default"})
const command=(lines:string[])=>'<div class="example"><pre tabindex="0">'+esc(lines.map(line=>cli+" "+line).join("\n"))+
  '</pre><button class="pill">'+icon("copy")+'<span>Copy</span></button></div>'
const compile=(plan:FilmPlan)=>direct(plan,sources(plan).map(id=>byId.get(id)!))
const source=(id:string,at:number,time:string,kind="")=>{
  const piece=byId.get(id)
  const label=esc(piece?.name??id.replace(/^@/,""))
  const content='<span>'+label+'</span><small>'+esc(time)+'</small>'
  return piece?'<a class="'+kind+'" href="'+to(piece.id,"t="+at.toFixed(5))+'">'+content+'</a>':
    '<div class="media-source">'+content+'</div>'
}

export async function director(root:HTMLElement,signal:AbortSignal,query:URLSearchParams){
  const selected=campaigns.find(({plan})=>plan.id===query.get("film"))??campaigns[0]
  const {plan,cut,start,edit,handoff,notes}=selected
  const film=compile(plan)
  const input="film.ts"
  const names=Object.keys(film.marks).sort((a,b)=>film.marks[a]-film.marks[b])
  const initial=names.find(name=>name===query.get("at"))
  let ratio:Ratio=ratios.find(r=>r===query.get("ratio"))??"16:9"
  let captions=query.get("cc")==="1"
  const framing=()=>({ratio,captions})
  let formatted=present(film,framing())
  const item:Entry={...film,path:"kit/films/"+plan.id+".ts",draw:(...args)=>formatted.draw(...args)}
  await Promise.all([typography,film.prepare?.()])
  if(signal.aborted)return
  const example=[...new Set(plan.shots.flatMap(shot=>[shot.enter?.use,shot.use]).flatMap(id=>{
    if(!id)return []
    if(!id.startsWith("@"))return [id]
    const plate=plan.plates?.[id.slice(1)]
    return plate&&"use" in plate?[plate.use]:[]
  }))]
  const center=example.findIndex(id=>byId.get(id)?.layer==="Transitions")
  const sequence=center>0&&center<example.length-1?example.slice(center-1,center+2):example.filter(id=>byId.get(id)?.layer!=="Transitions").slice(0,2)
  const product=plan.shots.find(shot=>shot.object)?.object
  const actor=product?" --cast "+product.use+" --pose "+JSON.stringify(product.frame??"poster")+" --turn "+(product.turn??0)+" --scale "+(product.scale??1):""
  const slot=film.media?.[0]
  const prompt=[
    "Direct a product film with Sodium Frames. Run "+cli+" init "+film.id+". Inside that folder read skills/sodium-frames/SKILL.md and film.ts.",
    "Use "+film.name+" as an editable example. "+handoff,
    "Make one product change legible with the sound off. Use "+cli+" find, then "+cli+" show to pick named moments. Tie one gesture to the cut. Preserve that action when adapting the camera for portrait.",
    "Replace the example brand, words and media with my product. Keep its sounds. If music helps, give a BGM rule my own motif or cuts to generate one part.",
    "Inspect the turning point, render a six-frame board and a clean MP4, and keep film.ts, its source and its media together.",
  ].join("\n")
  root.innerHTML=
    '<article class="guide direction"><div class="above"><a href="'+to()+'" class="back">'+icon("back")+'All Frames</a>'+
    '<a href="./registry.json" download>JSON registry '+icon("download")+'</a></div>'+
    '<header><div><h1>Direct with code</h1><p>Choose a gesture. See how the camera, sound and next shot follow it through a film.</p></div>'+
    '<div class="actions">'+cliButton(film.id,"Start with CLI")+
    '<button class="pill" data-prompt>'+icon("copy")+'<span>Copy agent prompt</span></button></div></header>'+
    '<nav class="campaigns" aria-label="Example films">'+campaigns.map(({plan:other,tag})=>
      '<a href="'+to("films","film="+other.id)+'" '+(other===plan?'aria-current="page"':'')+'>'+
      '<img width="240" height="135" src="'+covers["./covers/"+other.id+".webp"]+'" alt=""><span><strong>'+esc(other.name)+'</strong><small>'+tag+'</small></span></a>').join("")+'</nav>'+
    '<div class="live-example"><div class="view-film"><div class="stage" data-stage></div>'+
    '<div class="delivery"><nav aria-label="Frame shape">'+ratios.map(r=>'<button data-ratio-choice="'+r+'">'+r+'</button>').join("")+'</nav>'+
    '<button data-captions aria-label="Show captions">CC</button><button data-movie>'+icon("film")+'Export MP4</button></div></div>'+
    '<aside class="trace"><div class="trace-heading"><h2>'+esc(film.name)+'</h2><span>'+seconds(film.duration)+' · '+film.fps+' fps</span></div>'+
    '<p>'+esc(film.description)+'</p>'+
    '<nav aria-label="Film marks">'+names.map(name=>'<button data-mark="'+esc(name)+'"><span>'+esc(name)+'</span><small>'+film.time(name).toFixed(2)+'s</small></button>').join("")+'</nav>'+
    '<div class="report"><div><strong data-frame></strong><span data-clock></span></div><div data-sources></div></div>'+
    '<p data-note></p><div class="trace-links"><button data-json>'+icon("download")+'Film JSON</button><button data-schema>'+icon("download")+'Schema</button>'+
    '<button data-vtt>'+icon("download")+'Captions</button></div>'+
    '<details class="campaign-options"><summary>Try your own artwork '+icon("next")+'</summary><div class="tester"></div></details>'+
    '</aside></div>'+
    '<section class="steps"><h2>From one file to a film</h2>'+
    '<p>Start with '+esc(film.name)+' using the Sodium CLI and Node 22.18 or newer. The film is <code>film.ts</code>. Run <code>npm run preview</code> to watch it while you edit, and run these examples from the new folder.</p>'+
    command(["init "+film.id])+
    '<div class="step"><span>01</span><div><h3>Name the gesture</h3>'+
    '<p>Find a starting piece by purpose, duration or number of media inputs. Read its six named moments. Use one to pin down the instant when the product changes.</p>'+
    command(["find "+start+" --limit 3 --json","show "+start])+
    '<p>For a first draft as JSON, list your pieces in order. A transition between two shots receives both moving frames.</p>'+
    command([film.id==="release-day"?"focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --mark read=1.7s > launch.json":"brief "+sequence.join(" ")+actor+" --duration 9 > launch.json"])+'</div></div>'+
    '<div class="step"><span>02</span><div><h3>Move the cut</h3>'+
    '<p>Open <code>'+input+'</code>. '+esc(edit)+'</p>'+
    command(["inspect "+input+" --at "+cut,"render "+input+" proof.html"])+
    '<p>Use seconds, beats, frames or offsets. Inspect <code>'+cut+'-6f</code> to see what the camera sees six frames before the mark.</p></div></div>'+
    '<div class="step"><span>03</span><div><h3>Carry an image forward</h3>'+
    '<p>'+esc(handoff)+' Fill a <code>media</code> slot with a file, another piece, a <code>shot()</code> held on one <code>frame</code>, or <code>{ capture }</code> to reuse a shot of this film.</p>'+
    (film.objects?command(["render "+input+" my-product.html --object product.glb --turn 12"]):
      slot?command(['render '+input+' my-product.html --media "'+slot+'='+'photo.jpg"']):'')+
    '<p>Layer a second subject over a cut with its own mask, motion and blend mode. To use a real interface action, start from a Sodium capture report. Add the screen recording when rendering.</p>'+
    '<p>Already have the app on video? Choose a <a href="'+to("","media=region")+'">screen move</a> and give the target as left, top, width and height in source pixels.</p>'+
    command(["focus --json","focus detail-lift --screen app.mp4 --viewport 1440x900 --target 86,310,660,168 --to ./detail"])+
    command(['shoot http://localhost:5173 --click "#save" --name "First save" --to ./proof'])+
    '<p>Already have a report from <code>sodium capture</code>? Reuse its input timing and video.</p>'+
    command(["take report.json --viewport 1600x900 --follow > demo.json","render demo.json demo.html --media screen=recording.mp4"])+'</div></div>'+
    '<div class="step"><span>04</span><div><h3>Write sound to the picture</h3>'+
    '<p>Keep the product sounds or give a <a href="'+to("","layer=BGM")+'">BGM framework</a> your own motif, chords and cut times. Export editable note tracks as MIDI. WAV keeps the original instruments and room.</p>'+
    (plan.music?command(["render "+input+" hits.mid","render "+input+" hits.wav --stem drums"]):
    '<p>This example uses the sounds of the objects. To add percussion with the full kit, try a rule that listens to the cut times.</p>'+command(["render "+input+" rhythm.mid --bgm cut-accents"]))+
    '</div></div>'+
    '<div class="step"><span>05</span><div><h3>Hand off the edit</h3>'+
    '<p>Use Playwright Core and Chromium for PNG and MP4. Install FFmpeg with H.264 and AAC for video. See <a href="'+to("guide")+'">Quick start</a> for setup. Use init on your edited film to create a new folder with its dependencies, captions and offline preview.</p>'+
    command(["render "+input+" board.png --board","render "+input+" vertical.mp4 --ratio 9:16 --no-captions","render "+input+" captions.srt","init "+input+" --to ../handoff"])+'</div></div>'+
    '</section>'+
    '<section class="get"><h2>Start with any piece</h2>'+
    '<p>Use the Film JSON tab on a visual piece to keep your copy, palette, input names and music rules. These sequences also expose their full shot lists.</p>'+
    '<div class="actions"><a class="pill black" href="'+to()+'">Browse '+catalog.length+' pieces '+icon("arrow")+'</a>'+
    '<a class="pill" href="./skills/sodium-frames/SKILL.md" download>'+icon("download")+'Agent skill</a></div></section></article>'

  const stage=el("[data-stage]",root)
  const frame=el("[data-frame]",root),clock=el("[data-clock]",root),sourcesNode=el("[data-sources]",root)
  const note=el("[data-note]",root)
  const chips=Array.from(root.querySelectorAll<HTMLButtonElement>("[data-mark]"))
  let latest=-1
  const update=(progress:number)=>{
    const at=progress*film.duration
    const key=Math.round(at*film.fps)
    if(latest===key)return
    latest=key
    const trace=film.trace(at)
    const nearest=names.reduce((best,name)=>Math.abs(film.marks[name]-at)<Math.abs(film.marks[best]-at)?name:best,names[0])
    for(const chip of chips)chip.setAttribute("aria-pressed",String(chip.dataset.mark===nearest))
    if(notes[nearest]!==note.textContent)note.textContent=notes[nearest]??""
    frame.textContent="Frame "+String(trace.frame).padStart(3,"0")
    clock.textContent=at.toFixed(2)+"s"
    const rows=trace.shots.map(({use,seconds})=>{
      const plate=use.startsWith("@")?trace.plates.find(p=>p.name===use.slice(1)):undefined
      if(plate){
        const when=(byId.get(plate.use)?.duration??0)*plate.progress
        return source(plate.use,when,"@"+plate.name)
      }
      return source(use,seconds,seconds.toFixed(2)+"s")
    })
    for(const {object} of trace.shots)if(object){
      const guest=byId.get(object.use)!
      rows.push(source(guest.id,sourceFrame(guest,object.frame??"poster")*guest.duration,"3D object"))
    }
    if(trace.transition){
      const {use,progress}=trace.transition
      rows.splice(1,0,source(use,(byId.get(use)?.duration??0)*progress,Math.round(100*progress)+"%","cross"))
    }
    for(const {use,progress,id} of trace.layers)rows.push(source(use,(byId.get(use)?.duration??0)*progress,"+"+id))
    sourcesNode.innerHTML=rows.join("")
  }
  const {jump,player,strips,resize}=makePlayer(stage,item,signal,{},initial?film.time(initial)/film.duration:film.poster,{},update)
  let mark=initial
  const reflect=()=>{
    const params=new URLSearchParams({film:film.id})
    if(mark)params.set("at",mark)
    if(ratio!=="16:9")params.set("ratio",ratio)
    if(captions)params.set("cc","1")
    history.replaceState(history.state,"",to("films",params))
  }
  for(const chip of chips)chip.onclick=()=>{
    mark=chip.dataset.mark!
    jump(film.time(mark)/film.duration)
    reflect()
  }
  const shapes=Array.from(root.querySelectorAll<HTMLButtonElement>("[data-ratio-choice]"))
  const cc=el("[data-captions]",root)
  const apply=()=>{
    for(const button of shapes)button.setAttribute("aria-pressed",String(ratio===button.dataset.ratioChoice))
    cc.setAttribute("aria-pressed",String(captions))
    formatted=present(film,framing())
    resize(ratio)
  }
  for(const button of shapes)button.onclick=()=>{
    ratio=button.dataset.ratioChoice as Ratio
    apply();reflect()
  }
  cc.onclick=()=>{captions=!captions;apply();reflect()}
  apply()
  const tester=el(".tester",root)
  const fileNames=tryProps(tester,item,player,strips,signal)
  const object=objectPicker(tester,item,player,strips,signal)
  el("[data-reset]",tester).addEventListener("click",()=>{object.reset();player.redraw();strips()})
  el("[data-cli]",root).onclick=event=>{
    event.preventDefault()
    player.pause()
    const flags=[...options(item,player.props,fileNames()),...object.flags()]
    if(ratio!=="16:9")flags.push("--ratio "+ratio)
    if(!captions)flags.push("--no-captions")
    showCLI({ids:[film.id],name:film.name,campaign:true,flags})
  }
  movie(el("[data-movie]",root),root,{...item,draw:film.draw},player,signal,framing)
  for(const button of root.querySelectorAll<HTMLButtonElement>(".example button")){
    button.onclick=()=>void copy(button.previousElementSibling!.textContent!,button)
  }
  const brief=el("[data-prompt]",root)
  brief.onclick=()=>void copy(prompt,brief)
  const save=(name:string,data:unknown)=>saveFile(new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}),name+".json")
  el("[data-json]",root).onclick=()=>save(plan.id,{...plan,defaults:settings(player.props)})
  el("[data-schema]",root).onclick=()=>save("film.schema",schema)
  el("[data-vtt]",root).onclick=()=>saveFile(new Blob([subtitles(film,"vtt",player.props)],{type:"text/vtt"}),plan.id+".vtt")
}
