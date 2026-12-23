import { moving, seekMedia } from "../shared/footage.ts"
import { backboneInfo } from "../shared/backbone.ts"
import { dimensions, present, type Ratio, type Fit, type Framing } from "../shared/framing.ts"
import { subtitles } from "../shared/captions.ts"
import { contactSheet } from "../shared/board.ts"
import { paint, type FrameProps, type Motion } from "../shared/frame.ts"
import { mixParams, saveWave } from "./music.ts"
import { score } from "../shared/sound.ts"
import type { Player } from "../shared/playback.ts"
import { el, icon, saveFile } from "./ui.ts"

function png(canvas: HTMLCanvasElement, name: string) {
  canvas.toBlob(blob => {if (blob) saveFile(blob, name+".png")})
}

export async function still(piece: Motion, at: number, props: FrameProps) {
  const canvas = document.createElement("canvas")
  canvas.width = 3200
  canvas.height = 1800
  if(moving(props.images))await seekMedia(props.images,at*piece.duration)
  paint(canvas.getContext("2d")!, piece, at, props)
  png(canvas, piece.id+"-"+(piece.duration*at).toFixed(2)+"s")
}

export async function board(piece: Motion, props: FrameProps) {
  const board = await contactSheet(piece,props)
  png(board,piece.id+"-frames")
}

export function downloads(node: HTMLElement, piece: Motion, player: Player) {
  node.innerHTML =
    '<summary>'+icon("download")+'Export assets'+icon("next")+'</summary>'+
    '<div><button data-still>Current frame <span>PNG</span></button>'+
    (piece.model?'<button data-model>3D model at this frame <span>GLB</span></button><button data-animated>Model motion and camera <span>GLB</span></button>':'')+
    '<button data-board>Six key frames <span>PNG</span></button>'+
    '<button data-times>Chapter times <span>VTT</span></button><button data-sound>Stereo mix <span>WAV</span></button><button data-fx>Effects only <span>WAV</span></button></div>'
  if(piece.model){
    const model=piece.model
    for(const button of node.querySelectorAll<HTMLButtonElement>("[data-model],[data-animated]")){
    const animate=button.hasAttribute("data-animated")
    button.onclick=async()=>{
      button.disabled=true
      player.pause()
      const t=player.state.progress
      try{
        if(moving(player.props.images))await seekMedia(player.props.images,t*piece.duration)
        const data=await model.binary(t,player.props,animate?{name:piece.name,duration:piece.duration}:undefined)
        saveFile(new Blob([data],{type:"model/gltf-binary"}),piece.id+"-"+(animate?"motion":(piece.duration*t).toFixed(2)+"s")+".glb")
      }finally{button.disabled=false;player.redraw()}
    }
    }
  }
  el("[data-still]",node).onclick = () => still(piece,player.state.progress,player.props)
  el("[data-board]",node).onclick = () => board(piece,player.props)
  el("[data-times]",node).onclick=()=>saveFile(new Blob([subtitles(piece,"vtt",player.props)],{type:"text/vtt"}),piece.id+"-chapters.vtt")
  el("[data-sound]",node).onclick=()=>saveWave(piece,player.mix,player.mix.rules?.length?"-mix":"")
  el("[data-fx]",node).onclick=()=>saveWave(piece,{level:0},"-effects")
}

function loadAudio(id:string) {
  return new Promise<Uint8Array<ArrayBuffer>>((resolve,reject)=>{
    const script=document.createElement("script")
    script.src="./audio/"+id+".js"
    script.onload=()=>{
      const raw=script.dataset.aac
      script.remove()
      if(!raw)reject(new Error("No audio data. Choose a silent export or use the local render command."))
      else resolve(Uint8Array.from(atob(raw),char=>char.charCodeAt(0)))
    }
    script.onerror=()=>{
      script.remove()
      reject(new Error("Could not open the score. Choose a silent export or use the local render command."))
    }
    document.head.append(script)
  })
}

export function movie(
  opener:HTMLElement,
  root:HTMLElement,
  piece:Motion,
  player:Player,
  signal:AbortSignal,
  authored?:()=>Framing,
) {
  const dialog=document.createElement("dialog")
  dialog.className="film-options"
  dialog.setAttribute("aria-labelledby","movie-title")
  dialog.innerHTML=
    '<div class="film-heading"><h2 id="movie-title">Export video</h2>'+
    '<button class="control" data-dismiss aria-label="Close">'+icon("close")+'</button></div>'+
    '<div class="film-preview"><canvas width="800" height="450"></canvas></div>'+
    '<div class="film-title"><strong></strong><span>'+Number(piece.duration.toFixed(2))+'s · MP4</span></div>'+
    '<fieldset><label>Format<select name="ratio"><option>16:9</option><option>1:1</option><option>4:5</option><option>9:16</option></select></label>'+
    '<label>Framing<select name="fit"><option value="auto">Original</option><option value="poster">Poster</option>'+
    '<option value="cover">Fill frame</option><option value="matte">Soft matte</option></select></label>'+
    '<label>Resolution<select name="width"><option value="1280">720p</option>'+
    '<option value="1920" selected>1080p</option><option value="3840">4K</option></select></label>'+
    '<label>Frame rate<select name="fps"><option value="24">24 fps</option><option value="25">25 fps</option>'+
    '<option value="30" selected>30 fps</option><option value="60">60 fps</option></select></label>'+
    '<label class="stereo"><input type="checkbox" checked> Include stereo sound</label></fieldset>'+
    '<p class="film-message" role="status"></p><progress value="0" max="1" hidden></progress>'+
    '<div class="film-actions"><button class="pill" data-cancel>Cancel</button>'+
    '<button class="pill black" data-export>'+icon("download")+'<span>Export MP4</span></button></div>'
  root.append(dialog)
  const sourceRate=backboneInfo(piece)?.fps
  if(sourceRate)el<HTMLSelectElement>('[name="fps"]',dialog).value=String(sourceRate)
  el("strong",dialog).textContent=piece.name
  const picture=el<HTMLCanvasElement>("canvas",dialog)
  const progress=el<HTMLProgressElement>("progress",dialog)
  const options=el<HTMLFieldSetElement>("fieldset",dialog)
  const start=el<HTMLButtonElement>("[data-export]",dialog)
  const message=el(".film-message",dialog)
  const note="Your media stays on this device."
  const ratio=el<HTMLSelectElement>('[name="ratio"]',dialog)
  const fit=el<HTMLSelectElement>('[name="fit"]',dialog)
  const resolution=el<HTMLSelectElement>('[name="width"]',dialog)
  function frameSettings():Framing{
    return {...authored?.(),ratio:ratio.value as Ratio,...(fit.value==="auto"||ratio.value==="16:9"?{}:{fit:fit.value as Fit})}
  }
  function framePreview(){
    const format=frameSettings()
    const view=present(piece,format)
    const wide=view.ratio==="16:9"
    fit.disabled=wide
    fit.options[0].textContent=wide?"Original":"Automatic"
    for(const label of resolution.options){
      const scale=Number(label.value)
      const {width,height}=dimensions(view.ratio,wide?scale:scale*9/16)
      label.textContent=width+" × "+height
    }
    const size=dimensions(view.ratio,wide?800:540)
    Object.assign(picture,size)
    paint(picture.getContext("2d")!,view,player.state.progress,player.props)
  }
  ratio.onchange=fit.onchange=framePreview
  let active:AbortController | undefined
  const stop=()=>{
    active?.abort()
    active=undefined
    options.disabled=start.disabled=false
    progress.hidden=true
    el("span",start).textContent="Export MP4"
  }
  signal.addEventListener("abort",stop)
  el("[data-dismiss]",dialog).onclick=el("[data-cancel]",dialog).onclick=()=>dialog.close()
  dialog.onclose=stop
  dialog.onclick=event=>{if(event.target===dialog){
    const {left,top,right,bottom}=dialog.getBoundingClientRect()
    if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)dialog.close()
  }}
  // The hosted gallery renders its score locally. Offline kits carry AAC for the original mix.
  const localMix=()=>location.protocol!=="file:"&&import.meta.env.BASE_URL==="/"||!!authored||mixParams(player.mix).size>0
  opener.onclick=async()=>{
    player.pause()
    if(moving(player.props.images))await seekMedia(player.props.images,player.state.progress*piece.duration)
    if(signal.aborted)return
    if(authored)ratio.value=authored().ratio??"16:9"
    framePreview()
    message.textContent=localMix()?"On-device mix · 48 kHz stereo Opus":note
    dialog.showModal()
  }
  start.onclick=async()=>{
    if(active)return
    active=new AbortController()
    const task=active.signal
    const width=Number(resolution.value) as 1280|1920|3840
    const framing=frameSettings()
    const fps=Number(el<HTMLSelectElement>('[name="fps"]',dialog).value) as 24|25|30|60
    const stereo=el<HTMLInputElement>(".stereo input",dialog).checked
    options.disabled=start.disabled=true
    progress.hidden=false
    progress.value=0
    el("span",start).textContent="Preparing"
    message.textContent="Keep this tab open while the frames render."
    try{
      const [{exportMovie},audio]=await Promise.all([
        import("../adapters/export.ts"),
        !stereo ? undefined : localMix() ?
          import("../adapters/encode-audio.ts").then(({encodeAudio})=>encodeAudio(score(piece,48000,player.mix),task)) :
          loadAudio(piece.id),
      ])
      task.throwIfAborted()
      const file=await exportMovie(piece,{...player.props},{
        audio, width,fps,framing,signal:task,
        onProgress:(n)=>{
          if(task.aborted)return
          progress.value=n
          el("span",start).textContent=Math.floor(n*100)+"%"
        },
      })
      if(task.aborted)return
      const size=dimensions(framing.ratio,framing.ratio==="16:9"?width:width*9/16)
      saveFile(file,piece.id+"-"+size.width+"x"+size.height+"-"+fps+"fps.mp4")
      dialog.close()
      stop()
    }catch(error){
      if(task.aborted)return
      stop()
      message.textContent=error instanceof Error?error.message:"Could not encode the movie. Try another resolution."
    }
  }
}
