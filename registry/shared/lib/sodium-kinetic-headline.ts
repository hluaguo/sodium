import { createChange, definePrimitive, type ChangeDetails } from "@ui-sdk/core"

/** One headline phrase. A `\n` in `text` forces a line break. */
export type KineticPhrase = { id: string; text: string }
/** How each unit enters and leaves: masked rise, hinged flip, or a soft fade. */
export type KineticEffect = "rise" | "flip" | "fade"
/** Which units move together: each word, or each `\n`-separated line. */
export type KineticSplit = "word" | "line"
export type KineticDirection = "forward" | "backward"
/** `idle` at rest, `exit` while the shown phrase leaves, `enter` while the next one arrives, `pending` before a reveal. */
export type KineticPhase = "idle" | "exit" | "enter" | "pending"
export type KineticChangeReason = "next" | "previous" | "select" | "autoplay"

export const kineticEffects: readonly KineticEffect[] = ["rise", "flip", "fade"]

export type KineticUnit = { text: string; index: number }
export type KineticLine = { units: KineticUnit[] }

/** Splits a phrase into lines of motion units. Indices run across lines, so staggers continue on the next line. */
export function splitKineticPhrase(text: string, split: KineticSplit = "word"): KineticLine[] {
  let index = 0
  return text.split("\n").map((line) => {
    const trimmed = line.trim()
    if (!trimmed) return { units: [] }
    const parts = split === "line" ? [trimmed] : trimmed.split(/\s+/)
    return { units: parts.map((part) => ({ text: part, index: index++ })) }
  })
}

/** A phrase's text on one line, for names and agent labels. */
export const kineticLabel = (text: string) => text.replace(/\s*\n\s*/g, " ").trim()

/** `01 / 04` */
export const formatKineticCounter = (index: number, count: number) => {
  const width = Math.max(2, String(count).length)
  return `${String(index + 1).padStart(width, "0")} / ${String(count).padStart(width, "0")}`
}

type KineticOptions = {
  phrases?: KineticPhrase[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: ChangeDetails<KineticChangeReason>) => void
  effect?: KineticEffect
  defaultEffect?: KineticEffect
  onEffectChange?: (effect: KineticEffect, details: ChangeDetails<"select">) => void
  /** Wrap from the last phrase to the first. Defaults to `true`. */
  loop?: boolean
  /** Milliseconds between automatic advances. Off unless set; pauses on hover, focus and Reduce Motion. */
  interval?: number
  /** Play the entrance once the headline first scrolls into view. */
  reveal?: boolean
}

type KineticState = {
  /** The phrase the headline is heading to. */
  value: string
  /** The phrase on screen right now; trails `value` while the old one exits. */
  shown: string
  /** Bumps whenever units should mount fresh, so they enter from their starting style. */
  cycle: number
  phase: KineticPhase
  direction: KineticDirection
  effect: KineticEffect
  playing: boolean
}

const firstId = (options: KineticOptions) => options.phrases?.[0]?.id ?? ""
const asEffect = (effect: unknown): KineticEffect | undefined =>
  kineticEffects.includes(effect as KineticEffect) ? (effect as KineticEffect) : undefined

/**
 * A headline that moves between phrases. Only one phrase is ever in the page:
 * the shown phrase exits, its text swaps once the exit settles, and the new
 * units enter from their starting style. Timing comes from the stylesheet's
 * own transitions (`getAnimations`), so tokens and Reduce Motion stay the
 * single source of truth, and every step can be interrupted from its current frame.
 */
export const kineticHeadlinePrimitive = definePrimitive({
  name: "kinetic-headline",
  options: {
    phrases: "value",
    value: "string",
    defaultValue: "string",
    onValueChange: "callback",
    effect: "string",
    defaultEffect: "string",
    onEffectChange: "callback",
    loop: "boolean",
    interval: "number",
    reveal: "boolean",
  },
  controlled: ["value", "effect", "playing"],
  state: (options: KineticOptions): KineticState => {
    const value = options.value ?? options.defaultValue ?? firstId(options)
    return {
      value,
      shown: value,
      cycle: 0,
      phase: "idle",
      direction: "forward",
      effect: asEffect(options.effect) ?? asEffect(options.defaultEffect) ?? "rise",
      playing: (options.interval ?? 0) > 0,
    }
  },
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(asEffect(options.effect) ? { effect: asEffect(options.effect) } : {}),
  }),
  api: (context) => {
    const change = createChange(context)
    const get = () => context.store.get()
    const set = (patch: Partial<KineticState>) => context.store.set(patch)
    const phrases = () => context.options().phrases ?? []
    const indexOf = (id: string) => phrases().findIndex((phrase) => phrase.id === id)
    const loop = () => context.options().loop ?? true
    const interval = () => Math.max(0, context.options().interval ?? 0)
    const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches

    let token = 0
    let intent: KineticDirection | undefined
    let replaying = false
    let held = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let frame = 0

    /** Runs `then` once every transition the last state change started has finished. A newer step cancels it. */
    const settle = (then: () => void) => {
      const id = ++token
      if (typeof requestAnimationFrame !== "function") return then()
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const stage = context.element("root")?.querySelector<HTMLElement>("[data-sd-kinetic-stage]")
        const running = stage?.getAnimations?.({ subtree: true }) ?? []
        void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
          if (id === token) then()
        })
      })
    }

    const stopTimer = () => {
      clearTimeout(timer)
      timer = undefined
    }
    const schedule = () => {
      stopTimer()
      const s = get()
      if (!s.playing || held || interval() === 0 || s.phase !== "idle" || phrases().length < 2) return
      timer = setTimeout(() => step(1, "autoplay"), interval())
    }

    const rest = () => {
      set({ phase: "idle" })
      schedule()
    }
    const enter = () => {
      const s = get()
      replaying = false
      const direction = intent ?? (indexOf(s.value) < indexOf(s.shown) ? "backward" : "forward")
      intent = undefined
      set({ shown: s.value, cycle: s.cycle + 1, phase: "enter", direction })
      settle(rest)
    }
    const exit = (direction: KineticDirection) => {
      stopTimer()
      set({ phase: "exit", direction })
      settle(enter)
    }

    // Reduced Motion keeps a single stable phase. Swap the phrase immediately;
    // the newly mounted units fade through CSS starting-style. No async phase
    // bookkeeping or second exit animation can race a new selection.
    const reducedEnter = () => {
      stopTimer()
      token++
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame)
      const s = get()
      const direction = intent ?? (indexOf(s.value) < indexOf(s.shown) ? "backward" : "forward")
      intent = undefined
      replaying = false
      set({ shown: s.value, cycle: s.cycle + 1, phase: "idle", direction })
    }

    const replay = () => {
      if (get().phase === "pending") return false
      if (reduced()) {
        reducedEnter()
        return true
      }
      replaying = true
      exit(get().direction)
      return true
    }

    /** Keeps the screen heading toward `value`, whichever way `value` changed. */
    let lastEffect = get().effect
    const reconcile = () => {
      const s = get()
      const effectChanged = s.effect !== lastEffect
      if (reduced()) {
        lastEffect = s.effect
        if (effectChanged || s.value !== s.shown || s.phase !== "idle") reducedEnter()
        return
      }
      if (effectChanged) {
        lastEffect = s.effect
        // A new effect shows itself on the phrase already on screen.
        if (s.phase === "idle" && s.value === s.shown && !replaying) return void replay()
      }
      if (s.phase === "pending" || replaying) return
      if (s.value === s.shown) {
        // Turned back mid-exit: the same units return from where they are.
        if (s.phase === "exit") {
          intent = undefined
          set({ phase: "enter" })
          settle(rest)
        }
        return
      }
      if (s.phase === "exit") return
      exit(intent ?? (indexOf(s.value) < indexOf(s.shown) ? "backward" : "forward"))
    }
    const unsubscribe = context.store.subscribe(reconcile)

    const go = (id: string, reason: KineticChangeReason, direction: KineticDirection | undefined, event?: Event) => {
      if (id === get().value) return false
      intent = direction
      return change("value", id, { reason, event })
    }
    const resolve = (ref: string) => {
      const list = phrases()
      const text = String(ref).trim().toLowerCase()
      const match =
        list.find((phrase) => phrase.id === ref) ??
        list.find((phrase) => kineticLabel(phrase.text).toLowerCase() === text) ??
        (/^\d+$/.test(text) ? list[Number(text) - 1] : undefined)
      if (match) return match.id
      throw new Error(`No phrase "${ref}". Phrases: ${list.map((phrase) => kineticLabel(phrase.text)).join(", ")}.`)
    }
    const step = (delta: 1 | -1, reason: KineticChangeReason, event?: Event) => {
      const list = phrases()
      if (list.length < 2) return false
      const from = Math.max(0, indexOf(get().value))
      let to = from + delta
      if (to < 0 || to >= list.length) {
        if (!loop()) {
          if (reason === "autoplay") pause()
          return false
        }
        to = (to + list.length) % list.length
      }
      return go(list[to]!.id, reason, delta > 0 ? "forward" : "backward", event)
    }

    const play = () => {
      if (reduced()) return false
      if (interval() === 0) throw new Error("This headline has no interval, so it only moves when asked.")
      set({ playing: true })
      schedule()
      return true
    }
    const pause = () => {
      stopTimer()
      set({ playing: false })
      return true
    }

    context.onDestroy(() => {
      token++
      stopTimer()
      unsubscribe()
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame)
    })

    return {
      /** Every phrase, for the agent bridge. */
      items: () =>
        phrases().map((phrase, index) => ({ value: phrase.id, label: kineticLabel(phrase.text), position: index + 1 })),
      next: (event?: Event) => step(1, "next", event),
      previous: (event?: Event) => step(-1, "previous", event),
      /** Moves to a phrase by id, text or 1-based position. */
      setValue: (ref: string, event?: Event) => {
        const id = resolve(ref)
        const from = indexOf(get().value)
        return go(id, "select", indexOf(id) < from ? "backward" : "forward", event)
      },
      setEffect: (effect: string, event?: Event) => {
        const next = asEffect(effect)
        if (!next) throw new Error(`No effect "${effect}". Effects: ${kineticEffects.join(", ")}.`)
        return change("effect", next, { reason: "select", event })
      },
      /** Plays the current phrase's entrance again, for example after a new effect. */
      replay,
      play,
      pause,
      hasPrevious: (value: string) => (loop() ? phrases().length > 1 : indexOf(value) > 0),
      hasNext: (value: string) => (loop() ? phrases().length > 1 : indexOf(value) < phrases().length - 1),
      canPlay: () => interval() > 0 && phrases().length > 1,
      /** Hover and focus hold autoplay without changing `playing`. */
      hold: (next: boolean) => {
        if (held === next) return
        held = next
        if (held) stopTimer()
        else schedule()
      },
      start: (el: HTMLElement) => {
        const media = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined
        const onMotion = () => {
          if (media?.matches && get().playing) pause()
          if (media?.matches) reconcile()
        }
        media?.addEventListener("change", onMotion)
        onMotion()
        schedule()
        const cleanup = () => media?.removeEventListener("change", onMotion)
        if (media?.matches || !context.options().reveal || typeof IntersectionObserver !== "function") return cleanup
        set({ phase: "pending" })
        const observer = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return
            observer.disconnect()
            set({ phase: "enter" })
            settle(rest)
          },
          { threshold: 0.4 },
        )
        observer.observe(el)
        return () => {
          observer.disconnect()
          cleanup()
        }
      },
    }
  },
  agent: {
    actions: ["next", "previous", "setValue", "setEffect", "replay", "play", "pause"],
    items: (api) => api.items(),
  },
  slots: (slot) => ({
    root: slot<{}, KineticState & { index: number; count: number }>({
      attrs: (state) => ({
        "data-effect": state.effect,
        "data-direction": state.direction,
        "data-phase": state.phase,
        "data-playing": state.playing ? "" : undefined,
      }),
      state: (state, { api }) => {
        const list = api.items()
        return {
          ...state,
          index: Math.max(
            0,
            list.findIndex((item) => item.value === state.shown),
          ),
          count: list.length,
        }
      },
      bind: (el, { api }) => {
        const stop = api.start(el)
        let hovered = false
        const hold = () => api.hold(hovered || el.contains(document.activeElement))
        const over = () => {
          hovered = true
          hold()
        }
        const out = () => {
          hovered = false
          hold()
        }
        const blur = () => queueMicrotask(hold)
        el.addEventListener("pointerenter", over)
        el.addEventListener("pointerleave", out)
        el.addEventListener("focusin", hold)
        el.addEventListener("focusout", blur)
        return () => {
          stop?.()
          el.removeEventListener("pointerenter", over)
          el.removeEventListener("pointerleave", out)
          el.removeEventListener("focusin", hold)
          el.removeEventListener("focusout", blur)
        }
      },
    }),
    effectChoice: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-pressed": String(state.effect === part.key),
        "data-checked": state.effect === part.key ? "" : undefined,
      }),
      press: ({ api, key }, event) => {
        api.setEffect(key, event)
      },
    }),
    previous: slot({
      attrs: (state, { api }) => ({ type: "button", disabled: api.hasPrevious(state.value) ? undefined : "" }),
      press: ({ api }, event) => {
        api.previous(event)
      },
    }),
    next: slot({
      attrs: (state, { api }) => ({ type: "button", disabled: api.hasNext(state.value) ? undefined : "" }),
      press: ({ api }, event) => {
        api.next(event)
      },
    }),
    playToggle: slot({
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.playing) }),
      press: ({ api, store }) => {
        if (store.get().playing) api.pause()
        else api.play()
      },
    }),
  }),
})
