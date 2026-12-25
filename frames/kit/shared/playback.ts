import { loadFonts } from "./fonts.ts"
import { clamp, paint, type FrameProps, type Motion } from "./frame.ts"
import { dimensions, present, type Framing } from "./framing.ts"
import { moving, seekMedia, openMedia, releaseMedia } from "./footage.ts"
import { soundTrack, type Mix } from "./sound.ts"

export type PlaybackState = {
  progress: number
  playing: boolean
  audible: boolean
  loop: boolean
  speed: number
}
export type PlaybackOptions = Partial<Pick<PlaybackState, "progress" | "loop" | "speed">> & {
  props?: Partial<FrameProps>
  mix?: Mix
  onFrame?: (state: Readonly<PlaybackState>) => void
}

/**
 * One seekable instance. Playback is silent until enableSound(true) is called in
 * a user gesture. All positions are fractions of the piece, independent of fps.
 */
export function playback(canvas: HTMLCanvasElement, motion: Motion, options: PlaybackOptions = {}) {
  const c = canvas.getContext("2d")!
  const state: PlaybackState = {
    progress: clamp(options.progress ?? motion.poster),
    playing: false,
    audible: false,
    speed: options.speed ?? 1,
    loop: options.loop ?? true,
  }
  const props: FrameProps = { ...motion.defaults, ...options.props }
  let mix: Mix = { ...options.mix }
  let request = 0
  let origin = 0
  let audio: AudioContext | undefined
  let track: ReturnType<typeof soundTrack> | undefined
  const span = () => (1000 * motion.duration) / state.speed

  // Decode only the newest requested time while a seek is in flight.
  // Offline rendering instead awaits every frame in order.
  let loading=false,disposed=false,revision=0
  async function showClip() {
    if(loading)return
    loading=true
    try {
      while(!disposed&&moving(props.images)){
        const {progress}=state,images=props.images,requested=revision
        try { await seekMedia(images,progress*motion.duration) }
        catch(error){if(disposed||images!==props.images)continue;throw error}
        if(disposed)return
        if(images===props.images)paint(c,motion,progress,props)
        if(requested===revision)return
      }
    } finally {loading=false}
  }
  function redraw() {
    revision++
    if(moving(props.images))void showClip()
    else paint(c, motion, state.progress, props)
    options.onFrame?.(state)
  }

  function sync() {
    if (state.playing && state.audible) track?.play(state.progress, state.speed, state.loop)
    else track?.stop()
    origin = performance.now() - state.progress * span()
  }

  function tick() {
    if (!state.playing) return
    const time = (performance.now() - origin) / span()
    if (time >= 1) {
      state.progress = state.loop ? time % 1 : 1
      if (!state.loop) {
        state.playing = false
        sync()
      } else origin += Math.floor(time) * span()
    } else {
      state.progress = Math.max(0, time)
    }
    redraw()
    if (state.playing) request = requestAnimationFrame(tick)
  }

  function pause() {
    if (!state.playing) return
    state.playing = false
    cancelAnimationFrame(request)
    track?.stop()
    options.onFrame?.(state)
  }

  function play() {
    if (state.playing) return
    if (state.progress >= 1) state.progress = 0
    if (state.audible) void audio?.resume()
    state.playing = true
    sync()
    tick()
  }

  function seek(progress: number) {
    state.progress = clamp(progress)
    sync()
    redraw()
  }

  function enableSound(audible: boolean) {
    if (audible && !audio) {
      audio = new AudioContext()
      track = soundTrack(motion, audio, mix)
    }
    if (audible) void audio?.resume()
    state.audible = audible
    sync()
    options.onFrame?.(state)
  }

  function setMix(settings: Mix) {
    mix = { ...settings }
    track?.stop()
    if (audio) track = soundTrack(motion, audio, mix)
    sync()
  }

  function setSpeed(speed: number) {
    state.speed = clamp(speed, 0.1, 4)
    sync()
    options.onFrame?.(state)
  }

  function update(changes: Partial<FrameProps>) {
    Object.assign(props, changes)
    redraw()
  }

  function dispose() {
    disposed=true
    pause()
    track?.stop()
    void audio?.close()
    audio = undefined
    track = undefined
  }

  redraw()
  return {
    play, pause, seek, update, redraw, dispose, enableSound, setSpeed, setMix,
    setLoop(loop: boolean) { state.loop = loop; sync(); options.onFrame?.(state) },
    get mix(): Readonly<Mix> { return mix },
    get props(): Readonly<FrameProps> { return props },
    get state(): Readonly<PlaybackState> { return state },
  }
}
export type Player = ReturnType<typeof playback>

export function mount(canvas:HTMLCanvasElement,source:Motion,
  {files=source.files,ratio,fit,captions,...options}:PlaybackOptions & Pick<Framing,"ratio"|"fit"|"captions"> & {files?:Motion["files"]}={}){
  const motion=ratio||fit||captions===false?present(source,{ratio,...(fit?{fit}:{}),...(captions===false?{captions}:{})}):source
  if(!canvas.hasAttribute("width"))Object.assign(canvas,dimensions(ratio,ratio&&ratio!=="16:9"?1080:1600))
  const events=new AbortController()
  const {signal}=events
  let player:Player|undefined
  let media:CanvasImageSource[]|undefined
  async function setup(){
    await Promise.all([
      motion.prepare?.(),
      loadFonts(),
    ])
    if(signal.aborted)return
    const images=files?.length?await openMedia(motion,files):undefined
    if(signal.aborted){releaseMedia(images);return}
    media=images
    const link=playback(canvas,motion,{
      ...options,props:images?{...options.props,images}:options.props,
      onFrame(state){
        const action=!state.audible?"Play with sound":state.playing?"Pause":"Resume"
        const label=action+" · "+motion.name
        if(canvas.getAttribute("aria-label")!==label)canvas.setAttribute("aria-label",label)
        options.onFrame?.(state)
      },
    })
    player=link
    canvas.setAttribute("role","button")
    canvas.tabIndex=0
    canvas.style.cursor="pointer"
    const start=options.progress??0
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
      link.seek(start)
      link.play()
    }
    function toggle(){
      if(!link.state.audible){
        if(!link.state.playing)link.seek(start)
        link.enableSound(true)
        link.play()
      }else if(link.state.playing)link.pause()
      else link.play()
    }
    canvas.addEventListener("click",toggle,{signal})
    canvas.addEventListener("keydown",event=>{
      if(event.key!==" "&&event.key!=="Enter")return
      event.preventDefault()
      if(!event.repeat)toggle()
    },{signal})
    document.addEventListener("visibilitychange",()=>{if(document.hidden)link.pause()},{signal})
  }
  void setup().catch(error=>{
    if(signal.aborted)return
    canvas.setAttribute("aria-label","Could not play "+motion.name)
    console.error(error)
  })
  return ()=>{
    events.abort()
    player?.dispose()
    releaseMedia(media)
  }
}
