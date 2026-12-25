import type { Field } from "../shared/frame.ts"
import { regionPicker } from "./region.ts"
import { to } from "./route.ts"
import { cli } from "../shared/command.ts"
import { byId } from "./catalog.ts"
import type { Product } from "../shared/direct.ts"
import type { Entry } from "../registry.ts"
import { recipe, platforms, type Platform } from "../shared/recipes.ts"
import { openMedia, releaseMedia } from "../shared/footage.ts"
import type { Player } from "../shared/playback.ts"
import { draft } from "../shared/draft.ts"
import { el, copy, icon, esc, action, saveFile } from "./ui.ts"

const modules = import.meta.glob<string>(["../primitives/*.ts", "../sculptures/*.ts", "../motions/*.ts", "../transitions/*.ts", "../sequences/*.ts", "../bgm/*.ts"], {query: "?raw", import:"default"})

export function usage(section: HTMLElement, piece: Entry, player: Player, files: ()=>string[], cast:()=>Product|undefined=()=>undefined) {
  const choices = piece.music ? ["Canvas","Prompt","Source"] as const : ["Film JSON",...platforms,"Source"] as const
  section.innerHTML =
    '<div class="recipe-head"><h2>Use '+esc(piece.name)+'</h2>'+
    '<a href="'+to("films")+'">For agents '+icon("arrow")+'</a></div>'+
    '<div class="code"><div class="code-nav"><nav aria-label="Example format">'+
    choices.map(name=>'<button>'+(piece.music&&name==='Canvas'?'TypeScript':name)+'</button>').join("")+
    '</nav><div class="code-actions">'+action("download","Save film brief","data-plan")+'<button class="pill copy">'+icon("copy")+'<span>Copy</span></button></div></div>'+
    '<pre tabindex="0"><code></code></pre></div>'+
    '<p class="code-hint"></p>'
  const code = el("code",section)
  const hint = el(".code-hint",section)
  const buttons = Array.from(section.querySelectorAll<HTMLButtonElement>(".code-nav nav button"))
  const copyButton = el<HTMLButtonElement>(".copy",section)
  const save=el<HTMLButtonElement>("[data-plan]",section)
  save.onclick=()=>saveFile(new Blob([code.textContent!+"\n"],{type:"application/json"}),piece.id+".json")
  let current: Platform | "Film JSON" | "Source" = "Canvas"
  let source = ""
  function update() {
    save.hidden=current!=="Film JSON"
    const object=cast()
    code.textContent = current === "Film JSON" ? JSON.stringify(draft([piece],{props:player.props,mix:player.mix,object}),null,2) :
      current === "Source" ? source : recipe(piece,current,player.props,files(),player.mix,object&&{spec:object,guest:byId.get(object.use)!})+
        (current==="Prompt"&&piece.backbone?"\n\nStart with "+piece.backbone.command+". Retain these actions as named pins.\n"+JSON.stringify(piece.backbone.marks,null,2):"")
    hint.textContent = current === "Film JSON" ?
      "Save the brief and run "+cli+" render "+piece.id+".json film.mp4"+
      files().map((file,i)=>file?" --media "+JSON.stringify(piece.media![i]+"="+file):"").join("") :
      current === "Prompt" ? "Give your agent this brief and the command "+cli+" init "+piece.id+"." :
      current === "Source" ? "Run "+cli+" add "+piece.id+" --to ./src for this module and its dependencies." :
      piece.music?"Supply a music brief. This function generates one part at your film’s exact duration." :
      player.mix.rules?.length?"Add the selected music rules with the CLI and load ./kit/fonts.css." :
      "Run "+cli+" add "+piece.id+" and load ./kit/fonts.css next to this example."
    copyButton.disabled = !code.textContent
  }
  function select(index: number) {
    current = choices[index]
    for(const [i,button] of buttons.entries()) button.setAttribute("aria-pressed",String(i===index))
    if(current === "Source" && !source) {
      void modules[piece.path]().then(text=>{source=text;update()})
    }
    el("pre",section).scrollTo(0,0)
    update()
  }
  for (const [i,button] of buttons.entries()) button.onclick=()=>select(i)
  copyButton.onclick=()=>void copy(code.textContent!,copyButton)
  select(0)
  return update
}

export function tryProps(
  form: HTMLElement,
  piece: Entry,
  player: Player,
  onChange: () => void,
  signal: AbortSignal,
  original?:CanvasImageSource[],
) {
  const labels = piece.media ?? []
  const props = player.props
  const live = (key:Field) => !piece.fields || piece.fields.includes(key)
  const swatches = (["ink","paper","accent"] as const).filter(live)
  form.innerHTML =
    '<div class="tester-head"><h2>Try your copy</h2>'+action("reset","Restore original","data-reset")+'</div>'+
    '<div class="inputs">'+(["title","subtitle"] as const).filter(live).map(key =>
      '<label><span>'+(key==="title"?"Title":"Subtitle")+'</span><input class="copy-field" data-prop="'+key+'" maxlength="72" value="'+esc(props[key])+'" autocomplete="off"></label>',
    ).join("")+'</div><div class="inks">'+swatches.map(key =>
      '<label title="Change '+key+'"><input type="color" data-prop="'+key+'" value="'+props[key]+'"><span>'+key+'</span></label>',
    ).join("")+'</div>'+
    (labels.length ? '<div class="media">'+labels.map((label,i)=>
      '<div class="media-row"><label class="media-picker">'+icon("image")+'<span>'+esc(label)+'</span>'+
      '<input type="file" data-slot="'+i+'" aria-label="'+esc(label)+'" accept="image/png,image/jpeg,image/webp,image/avif,video/mp4,video/webm"></label>'+
      '<button class="clear-images" aria-label="Remove '+esc(label)+'" hidden>Remove</button></div>'
    ).join("")+'</div><p data-instructions role="status"></p>':'')
  const refresh=regionPicker(form,piece,player,onChange)
  const files:string[]=[]
  const images:CanvasImageSource[]=[]
  const revision=labels.map(()=>0)
  const inputs = Array.from(form.querySelectorAll<HTMLInputElement>("[data-prop]"))
  const prompt = el("[data-instructions]", form)
  const rows=Array.from(form.querySelectorAll<HTMLElement>(".media-row"))
  const hint="Images and silent MP4 or WebM clips stay on this device."
  function resetSlot(index:number){
    const row=rows[index]
    revision[index]++
    const media=el<HTMLInputElement>("input",row)
    media.value=""
    el("span",row).textContent=labels[index]
    el(".clear-images",row).hidden=true
    releaseMedia([images[index]])
    delete images[index]
    delete files[index]
    while(!files.at(-1)&&files.length){files.pop();images.pop()}
  }
  function push(){
    player.update({images:images.length?Array.from(images,(image,i)=>image??original?.[i]):original})
    refresh()
    onChange()
  }
  for(const input of inputs) input.oninput = () => {
    player.update({[input.dataset.prop!]:input.value})
    onChange()
  }
  if(labels.length)prompt.textContent=hint
  for(const [i,row] of rows.entries()){
    const media=el<HTMLInputElement>("input",row)
    const clear=el(".clear-images",row)
    media.onchange=async()=>{
      const file=media.files?.[0]
      if(!file)return
      const id=++revision[i]
      prompt.textContent="Opening "+file.name+"…"
      try{
        const decoded=await openMedia(piece,[...Array(i).fill(null),file])
        if(id!==revision[i]||signal.aborted){releaseMedia(decoded);return}
        releaseMedia([images[i]])
        files[i]=file.name
        images[i]=decoded[i]
        clear.hidden=false
        el("span",row).textContent=file.name
        prompt.textContent=hint
        push()
      }catch{
        if(id===revision[i]&&!signal.aborted)prompt.textContent="Choose a PNG, JPEG, WebP, AVIF, MP4 or WebM that this browser can open."
      }
    }
    clear.onclick=()=>{
      resetSlot(i)
      prompt.textContent=hint
      push()
    }
  }
  signal.addEventListener("abort",()=>releaseMedia(images))
  el("[data-reset]",form).onclick = () => {
    for(const input of inputs) input.value=piece.defaults[input.dataset.prop as keyof Omit<typeof props,"images"|"span">]??""
    for(const i of rows.keys())resetSlot(i)
    if(labels.length)prompt.textContent=hint
    player.update({...piece.defaults,images:original})
    refresh()
    onChange()
  }
  return () => Array.from(files,f=>f??"")
}
