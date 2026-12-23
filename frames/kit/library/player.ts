import { clamp, paint, type FrameProps } from "../shared/frame.ts"
import { dimensions, type Ratio } from "../shared/framing.ts"
import { moving, seekMedia } from "../shared/footage.ts"
import { playback, type PlaybackState } from "../shared/playback.ts"
import type { Mix } from "../shared/sound.ts"
import type { Entry } from "../registry.ts"
import { action, el, esc, setIcon } from "./ui.ts"
import { seconds } from "./catalog.ts"
import { timebase } from "../shared/direct.ts"

const timecode = (seconds: number) => seconds.toFixed(2).padStart(5, "0")
const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]

export function makePlayer(
  stage: HTMLElement,
  piece: Entry,
  signal: AbortSignal,
  props: Partial<FrameProps>,
  progress: number,
  mix: Mix,
  onPosition?:(progress:number)=>void,
) {
  const clock=piece.backbone&&timebase(piece.backbone)
  const beats=clock?Object.entries(clock.marks).filter(([name])=>name!=="end"):[]
  stage.innerHTML =
    '<div class="cinema"><button class="frame-view" type="button" aria-label="Play '+esc(piece.name)+'" aria-keyshortcuts="Space">'+
    '<canvas width="1600" height="900"></canvas>'+
    '</button>'+
    '<div class="transport">'+action("play","Play (Space)","data-play")+
    action("muted","Enable sound (M)",'data-audio aria-pressed="false"')+
    '<div class="elapsed"><time></time><span> / '+timecode(piece.duration)+'</span></div>'+
    '<div class="rail"><input type="range" aria-label="Playback position" min="0" max="10000" step="1" value="0"></div>'+
    '<label class="rate"><span>1×</span><select aria-label="Playback speed">'+
    speeds.map((v)=>'<option value="'+v+'" '+(v===1?'selected':'')+'>'+v+'×</option>').join("")+'</select></label>'+
    action("loop","Loop",'data-loop aria-pressed="true"')+
    action("expand","Full screen (F)","data-fullscreen")+
    '</div></div><div role="group" aria-label="Key frames" class="contact">'+
    piece.samples.map(([at,label],i)=>'<button type="button" title="Jump to '+seconds(piece.duration*at)+'" aria-label="Frame '+
    (i+1)+', '+esc(label)+', '+seconds(piece.duration*at)+'"><canvas width="320" height="180"></canvas><span>'+
    esc(label)+'</span><time>'+seconds(at*piece.duration)+'</time></button>').join("")+'</div>'+
    (piece.chapters?.length ? '<details class="chapters"><summary>'+piece.chapters.length+' shots</summary><ol>'+
    piece.chapters.map(([time,label],i)=>'<li><button type="button"><time>'+timecode(time*piece.duration)+'</time>'+
      '<span>'+esc(label)+'</span><small>'+seconds(((piece.chapters?.[i+1]?.[0]??1)-time)*piece.duration)+'</small></button></li>').join("")+
      '</ol></details>' : "")+
    (clock?'<details class="chapters beats"><summary>Action marks · '+clock.fps+' fps</summary><ol>'+
      beats.map(([label,at])=>'<li><button type="button" data-beat><time>'+timecode(at)+'</time>'+
        '<span>'+esc(label)+'</span><small>'+esc(String(piece.backbone!.marks[label]))+'</small></button></li>').join("")+
      '</ol></details>':"")
  const cinema = el(".cinema",stage)
  const main = el<HTMLButtonElement>(".frame-view",stage)
  const play = el("[data-play]",stage)
  const audio = el("[data-audio]",stage)
  const loop = el("[data-loop]",stage)
  const fullscreen = el("[data-fullscreen]",stage)
  const track = el<HTMLInputElement>(".rail input",stage)
  const elapsed = el("time",stage)
  const speed = el<HTMLSelectElement>("select",stage)
  const frames = Array.from(stage.querySelectorAll<HTMLButtonElement>(".contact button"))
  const actions = Array.from(stage.querySelectorAll<HTMLButtonElement>("[data-beat]"))
  const surface = el<HTMLCanvasElement>("canvas",main)
  let lastPlaying: boolean | undefined
  let current = -1
  let activeMark = -1
  let dragging = false
  let wasPlaying = false
  function updateClock({ progress, playing }: PlaybackState) {
    onPosition?.(progress)
    const position = String(Math.round(progress * 10000))
    elapsed.textContent = timecode(progress * piece.duration)
    track.value = position
    track.setAttribute("aria-valuetext",seconds(progress * piece.duration))
    track.style.setProperty("--pos",progress * 100 + "%")
    if (lastPlaying !== playing) {
      lastPlaying = playing
      const label = playing ? "Pause" : "Play"
      main.setAttribute("aria-label", label + " " + piece.name)
      setIcon(play, playing ? "pause" : "play", label+" (Space)")
    }
    let selected = 0
    for (const [i,[at]] of piece.samples.entries()) if (progress >= at) selected = i
    if (current !== selected) {
      frames[current]?.removeAttribute("aria-current")
      frames[selected]?.setAttribute("aria-current","true")
      current = selected
    }
    if (beats.length) {
      const now = progress * piece.duration
      let mark = beats.length - 1
      while (mark >= 0 && beats[mark][1] > now + 1e-8) mark--
      if (activeMark !== mark) {
        actions[activeMark]?.removeAttribute("aria-current")
        actions[mark]?.setAttribute("aria-current","time")
        activeMark = mark
      }
    }
  }
  const player = playback(surface, piece, {progress, props, mix, onFrame:updateClock})
  let pending = 0, generation=0
  function strips() {
    cancelAnimationFrame(pending)
    let index = 0
    const draw=++generation
    const next = async () => {
      if(moving(player.props.images)){
        try{ await seekMedia(player.props.images,piece.samples[index][0]*piece.duration) }
        catch{ return }
        if(draw!==generation||signal.aborted)return
      }
      const canvas = el<HTMLCanvasElement>("canvas", frames[index])
      paint(canvas.getContext("2d")!,piece,piece.samples[index][0],player.props)
      if (++index < frames.length) pending = requestAnimationFrame(next)
    }
    pending = requestAnimationFrame(next)
  }
  strips()

  let currentRatio:Ratio="16:9"
  function resize(ratio:Ratio=currentRatio) {
    currentRatio=ratio
    const wide=ratio==="16:9"
    const large=document.fullscreenElement===cinema
    const width=wide?(large?2240:1600):(large?1080:720)
    const size=dimensions(ratio,width)
    stage.dataset.ratio=ratio
    stage.style.setProperty("--aspect",String(size.width/size.height))
    Object.assign(surface,size)
    for(const frame of frames)Object.assign(el<HTMLCanvasElement>("canvas",frame),dimensions(ratio,wide?320:180))
    strips()
    player.redraw()
  }

  // Opening a piece starts on its chosen still. First play begins at the hook.
  let fromPoster = progress === piece.poster
  let firstListen=!!piece.music
  function toggle() {
    if (player.state.playing) player.pause()
    else {
      if (firstListen) enableAudio(true)
      if (fromPoster) player.seek(0)
      fromPoster = false
      player.play()
    }
  }
  function jump(t: number) {
    fromPoster = false
    player.pause()
    player.seek(t)
  }
  for (const [i,button] of frames.entries()) button.onclick = () => jump(piece.samples[i][0])
  for (const [i,button] of Array.from(stage.querySelectorAll<HTMLButtonElement>(".chapters:not(.beats) button")).entries()) {
    button.onclick=()=>jump(piece.chapters![i][0])
  }
  for(const [i,button] of actions.entries()){
    button.onclick=()=>jump(beats[i][1]/piece.duration)
  }
  function enableAudio(on:boolean) {
    firstListen=false
    player.enableSound(on)
    setIcon(audio, on ? "audio" : "muted", on ? "Mute (M)" : "Enable sound (M)")
    audio.setAttribute("aria-pressed",String(on))
  }
  function listen() {
    if (!player.state.audible) enableAudio(true)
    if (!player.state.playing) toggle()
  }
  function sound() {
    if(player.state.audible)enableAudio(false)
    else listen()
  }
  function full() {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void cinema.requestFullscreen()
  }
  if (!document.fullscreenEnabled) fullscreen.hidden = true
  document.addEventListener("fullscreenchange", () => {
    const on = document.fullscreenElement === cinema
    setIcon(fullscreen,on ? "shrink" : "expand",on ? "Exit full screen" : "Full screen (F)")
    resize()
  },{signal})
  main.onclick = play.onclick = toggle
  audio.onclick = sound
  fullscreen.onclick = full
  speed.onchange = () => {
    el("span",speed.parentElement!).textContent = speed.value+"×"
    player.setSpeed(Number(speed.value))
  }
  loop.onclick = () => {
    player.setLoop(!player.state.loop)
    loop.setAttribute("aria-pressed", String(player.state.loop))
  }
  track.onpointerdown = (e) => {
    dragging = true
    wasPlaying = player.state.playing
    track.setPointerCapture(e.pointerId)
    player.pause()
  }
  track.oninput = () => jump(Number(track.value) / 10000)
  track.onlostpointercapture = () => {
    if (dragging && wasPlaying) player.play()
    dragging = false
  }
  function step(direction: number) {
    const fps=clock?.fps??("fps" in piece && typeof piece.fps==="number"?piece.fps:30)
    const index = Math.round(player.state.progress * piece.duration * fps)
    jump(clamp((index + direction) / (fps * piece.duration)))
  }
  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || document.querySelector("dialog[open]")) return
    const target = event.target as HTMLElement
    if (target !== track && target.matches("input,textarea,select,[contenteditable]")) return
    if (event.key === " " && (!target.closest("a,button,summary") || target.closest(".frame-view,[data-play]"))) toggle()
    else if (event.key === "ArrowLeft") step(event.shiftKey ? -10 : -1)
    else if (event.key === "ArrowRight") step(event.shiftKey ? 10 : 1)
    else if (event.key === "m") sound()
    else if (event.key === "f" && !fullscreen.hidden) full()
    else if (/^[1-6]$/.test(event.key)) jump(piece.samples[Number(event.key)-1][0])
    else return
    event.preventDefault()
  }, {signal})
  document.addEventListener("visibilitychange", () => { if (document.hidden) player.pause() },{signal})
  signal.addEventListener("abort",() => {
    cancelAnimationFrame(pending)
    player.dispose()
  })
  return { player, strips, listen, jump, resize }
}
