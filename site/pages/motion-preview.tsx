import { onSettled, Show } from "solid-js"
import { byId, typography } from "../../frames/kit/library/catalog"
import { playback, type Player } from "../../frames/kit/shared/playback"

export default function MotionPreview(props: {
  name: string
  poster?: string
  anchor: HTMLAnchorElement
  playing?: boolean
}) {
  let canvas!: HTMLCanvasElement
  const motion = byId.get(props.name)!
  onSettled(() => {
    const events = new AbortController()
    const { signal } = events
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    let player: Player | undefined
    let preparing = false
    let playing = false
    const load = async () => {
      if (player || preparing) return
      preparing = true
      try {
        await Promise.all([motion.prepare?.(), typography])
        if (signal.aborted) return
        player = playback(canvas, motion)
        canvas.hidden = false
        if (playing) {
          player.seek(0)
          player.play()
        }
      } catch {
        canvas.hidden = true
      } finally {
        preparing = false
      }
    }
    const start = () => {
      if (media.matches || document.hidden || playing) return
      playing = true
      if (player) {
        player.seek(0)
        player.play()
      } else void load()
    }
    const stop = () => {
      playing = false
      player?.pause()
      player?.seek(motion.poster)
    }
    if (!props.poster) void load()
    const anchor = props.anchor
    anchor.addEventListener(
      "pointerenter",
      (event) => {
        if (event.pointerType !== "touch") start()
      },
      { signal },
    )
    anchor.addEventListener(
      "focus",
      () => {
        if (anchor.matches(":focus-visible")) start()
      },
      { signal },
    )
    anchor.addEventListener("pointerleave", stop, { signal })
    anchor.addEventListener("blur", stop, { signal })
    document.addEventListener("visibilitychange", stop, { signal })
    media.addEventListener("change", stop, { signal })
    if (
      anchor.matches(":focus-visible") ||
      (matchMedia("(hover:hover)").matches && anchor.matches(":hover")) ||
      props.playing
    )
      start()
    return () => {
      events.abort()
      player?.dispose()
    }
  })
  return (
    <>
      <Show when={props.poster}>{(url) => <img alt="" src={url()} />}</Show>
      <canvas ref={canvas} width="832" height="468" hidden />
    </>
  )
}
