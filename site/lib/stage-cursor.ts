import { prefersReducedMotion } from "./motion"
import "./stage-cursor.css"

/**
 * Agent cursors that live inside one stage element (the home hero).
 *
 * Unlike `agent-cursor.ts`, which follows the viewport, these sit in an overlay
 * positioned in the stage's own layout space, so scrolling never detaches them.
 * Each cursor glides along a shallow arc, types its call into a label, clicks,
 * and frames its target with four corner brackets. Everything moves with
 * `translate`/`scale`/`opacity` only.
 */

export type CursorTone = "solid" | "line"
export type CursorStatus = "ok" | "fail" | "guard" | null

type Box = { x: number; y: number; w: number; h: number }

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const timer = setTimeout(done, ms)
    function done() {
      signal?.removeEventListener("abort", abort)
      resolve()
    }
    function abort() {
      clearTimeout(timer)
      reject(signal!.reason)
    }
    signal?.addEventListener("abort", abort, { once: true })
  })

function tokenMs(el: Element, name: string, fallback: number) {
  const raw = getComputedStyle(el).getPropertyValue(name).trim()
  const n = Number.parseFloat(raw)
  if (!Number.isFinite(n)) return fallback
  return raw.endsWith("ms") ? n : raw.endsWith("s") ? n * 1000 : n
}

function token(el: Element, name: string, fallback: string) {
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback
}

/** A target's box in the stage's untransformed layout space. */
function boxIn(stage: HTMLElement, el: Element): Box {
  const s = stage.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  const k = stage.offsetWidth ? s.width / stage.offsetWidth : 1
  return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }
}

export class StageCursor {
  readonly root: HTMLElement
  private readonly label: HTMLElement
  private readonly call: HTMLElement
  private readonly corners: HTMLElement[]
  private readonly frame: HTMLElement
  private x = 0
  private y = 0
  private target: Element | null = null
  private travel?: Animation
  private typing = 0
  private readonly bend: number
  private readonly stage: HTMLElement
  readonly name: string
  /** Reads the call to the left of the arrow near the stage's right edge. Off when a layout fixes the side. */
  autoFlip = true

  constructor(stage: HTMLElement, overlay: HTMLElement, name: string, tone: CursorTone, bend = 1) {
    this.stage = stage
    this.name = name
    this.bend = bend
    this.frame = document.createElement("div")
    this.frame.className = "stage-frame"
    this.frame.dataset.tone = tone
    this.corners = ["tl", "tr", "bl", "br"].map((corner) => {
      const el = document.createElement("span")
      el.dataset.corner = corner
      this.frame.append(el)
      return el
    })

    this.root = document.createElement("div")
    this.root.className = "stage-cursor"
    this.root.dataset.tone = tone
    this.root.innerHTML =
      `<span class="stage-cursor-ripple"></span>` +
      `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 2.25 16.5 9.1l-6.05 1.35L7.4 16.5Z"/></svg>` +
      `<span class="stage-cursor-label"><b></b><code class="stage-call"></code></span>`
    this.label = this.root.querySelector("b")!
    this.call = this.root.querySelector("code")!
    this.label.textContent = name
    overlay.append(this.frame, this.root)
  }

  /** Puts the cursor somewhere without moving it there, like an entrance point. */
  place(x: number, y: number) {
    this.travel?.cancel()
    this.x = x
    this.y = y
    this.root.style.translate = `${x}px ${y}px`
  }

  show() {
    this.root.dataset.visible = ""
  }

  hide() {
    delete this.root.dataset.visible
    delete this.frame.dataset.visible
    this.target = null
  }

  /** Dims the cursor and says why, like while a person uses the stage. */
  idle(text: string | null) {
    if (text === null) {
      delete this.root.dataset.idle
      return
    }
    this.root.dataset.idle = ""
    this.setCall(text, false)
    delete this.frame.dataset.visible
    this.target = null
  }

  /** Frames an element with the corner brackets. */
  frameTarget(el: Element, snap = false) {
    this.target = el
    const b = boxIn(this.stage, el)
    const pad = 4
    const left = b.x - pad
    const top = b.y - pad
    const right = b.x + b.w + pad
    const bottom = b.y + b.h + pad
    const at: Record<string, [number, number]> = {
      tl: [left, top],
      tr: [right, top],
      bl: [left, bottom],
      br: [right, bottom],
    }
    const wasHidden = !("visible" in this.frame.dataset)
    for (const corner of this.corners) {
      if (snap || wasHidden) corner.style.transition = "none"
      const [cx, cy] = at[corner.dataset.corner!]
      corner.style.translate = `${Math.round(cx)}px ${Math.round(cy)}px`
    }
    if (snap || wasHidden) {
      void this.frame.offsetWidth
      for (const corner of this.corners) corner.style.transition = ""
    }
    this.frame.dataset.visible = ""
  }

  /** Re-frames the current target after layout changes, without animating. */
  sync() {
    if (this.target?.isConnected) this.frameTarget(this.target, true)
  }

  status(state: CursorStatus) {
    if (state) this.frame.dataset.status = state
    else delete this.frame.dataset.status
  }

  private setCall(text: string, typed: boolean) {
    cancelAnimationFrame(this.typing)
    if (!typed || prefersReducedMotion()) {
      this.call.textContent = text
      return
    }
    // Type the call while travelling: text updates in place, never flashes.
    const started = performance.now()
    const perChar = 14
    const step = () => {
      const n = Math.min(text.length, Math.ceil((performance.now() - started) / perChar))
      this.call.textContent = text.slice(0, n)
      if (n < text.length) this.typing = requestAnimationFrame(step)
    }
    this.call.textContent = ""
    this.typing = requestAnimationFrame(step)
  }

  /** Glides to an element along a shallow arc while typing the call it will make. */
  async moveTo(el: Element, text: string, signal?: AbortSignal) {
    const b = boxIn(this.stage, el)
    const tx = Math.round(b.x + Math.min(b.w * 0.62, b.w - 10))
    const ty = Math.round(b.y + b.h * 0.6)
    this.setCall(text, true)
    if (this.autoFlip) this.root.toggleAttribute("data-flip", tx > this.stage.offsetWidth - 288)
    this.frameTarget(el)
    this.show()
    delete this.root.dataset.idle

    if (prefersReducedMotion()) {
      this.place(tx, ty)
      await sleep(tokenMs(this.root, "--sd-duration-fast", 150), signal)
      return
    }

    const dx = tx - this.x
    const dy = ty - this.y
    const dist = Math.hypot(dx, dy)
    const scene = tokenMs(this.root, "--sd-duration-scene", 420)
    const duration = Math.round(scene * (1 + Math.min(1, dist / 640) * 0.9))
    // Control point sits off the straight line, perpendicular to it.
    const lift = Math.min(72, dist * 0.18) * this.bend
    const cx = this.x + dx / 2 + (dist ? (-dy / dist) * lift : 0)
    const cy = this.y + dy / 2 + (dist ? (dx / dist) * lift : 0)
    const frames: Keyframe[] = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const u = 1 - t
      const x = u * u * this.x + 2 * u * t * cx + t * t * tx
      const y = u * u * this.y + 2 * u * t * cy + t * t * ty
      frames.push({ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px` })
    }
    this.travel?.cancel()
    this.x = tx
    this.y = ty
    this.root.style.translate = `${tx}px ${ty}px`
    const anim = this.root.animate(frames, { duration, easing: token(this.root, "--sd-ease", "cubic-bezier(0.32, 0.72, 0, 1)") })
    this.travel = anim
    const abort = () => this.freeze()
    signal?.addEventListener("abort", abort, { once: true })
    try {
      await anim.finished
    } catch {
      // Cancelled mid-flight: freeze() kept the cursor where it was.
    } finally {
      signal?.removeEventListener("abort", abort)
    }
    signal?.throwIfAborted()
    this.sync()
  }

  /** Stops a glide where it is, so a pause never makes the cursor jump. */
  freeze() {
    const anim = this.travel
    if (!anim || anim.playState !== "running") return
    const [x, y] = getComputedStyle(this.root).translate.split(" ").map((v) => Number.parseFloat(v))
    anim.cancel()
    if (Number.isFinite(x) && Number.isFinite(y)) this.place(x, y)
  }

  /** Presses: the arrow dips and a ring spreads from its tip. */
  async click(signal?: AbortSignal) {
    this.root.removeAttribute("data-click")
    void this.root.offsetWidth
    this.root.dataset.click = ""
    await sleep(prefersReducedMotion() ? 0 : tokenMs(this.root, "--sd-duration-fast", 150) * 0.8, signal)
  }

  /** Carries the cursor and its frame sideways together, like riding a door that slides open. */
  ride(dx: number, duration: number, easing: string) {
    this.freeze()
    const keyframes = [{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }]
    const options: KeyframeAnimationOptions = { duration, easing, fill: "forwards" }
    if (prefersReducedMotion()) {
      this.hide()
      return Promise.resolve()
    }
    return Promise.all([this.root.animate(keyframes, options).finished, this.frame.animate(keyframes, options).finished]).then(
      () => undefined,
      () => undefined,
    )
  }

  get position() {
    return { x: this.x, y: this.y }
  }

  destroy() {
    cancelAnimationFrame(this.typing)
    this.travel?.cancel()
    this.root.remove()
    this.frame.remove()
  }
}

export { boxIn, sleep, tokenMs }
