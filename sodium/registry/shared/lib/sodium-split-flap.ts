import { createChange, definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export const flapAlphabet = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:-!?'/&"
export type SplitFlapOptions = {
  messages: string[]
  columns?: number
  rows?: number
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  /** Autoplay interval in milliseconds. Omit to start paused. */
  autoplay?: number
}

const indexOf = (options: SplitFlapOptions, index: number) =>
  Math.max(0, Math.min(options.messages.length - 1, Math.trunc(index) || 0))
const columnsOf = (options: SplitFlapOptions) => Math.max(1, Math.trunc(options.columns ?? 16))
const rowsOf = (options: SplitFlapOptions) =>
  Math.max(1, Math.trunc(options.rows ?? Math.max(1, ...options.messages.map((text) => text.split("\n").length))))
function chars(options: SplitFlapOptions, index: number) {
  const lines = (options.messages[index] ?? "").toUpperCase().split("\n")
  const columns = columnsOf(options)
  return Array.from({ length: rowsOf(options) }, (_, row) =>
    Array.from({ length: columns }, (_, col) => {
      const char = lines[row]?.[col] ?? " "
      return flapAlphabet.includes(char) ? char : " "
    }),
  ).flat()
}
const ms = (value: string) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000)

type Tile = {
  el: HTMLElement
  top: HTMLElement
  bottom: HTMLElement
  flap: HTMLElement
  front: HTMLElement
  back: HTMLElement
  current: string
  target: string
  timer?: ReturnType<typeof setTimeout>
  next?: string
  phase: boolean
}

export const splitFlapPrimitive = definePrimitive({
  name: "split-flap",
  options: {
    messages: "value",
    columns: "number",
    rows: "number",
    value: "number",
    defaultValue: "number",
    onValueChange: "callback",
    autoplay: "number",
  },
  controlled: ["value", "message", "settled", "playing"],
  state: (options: SplitFlapOptions) => {
    const value = indexOf(options, options.value ?? options.defaultValue ?? 0)
    return { value, message: options.messages[value] ?? "", settled: true, playing: !!options.autoplay }
  },
  sync: (options) => (options.value === undefined ? {} : { value: indexOf(options, options.value) }),
  api: (context) => {
    const change = createChange(context)
    const get = () => context.store.get()
    const setValue = (index: number) => change("value", indexOf(context.options(), index), { reason: "select" })
    const step = (delta: number) => {
      const count = context.options().messages.length
      if (count) setValue((get().value + delta + count) % count)
    }
    return {
      setValue,
      next: () => step(1),
      previous: () => step(-1),
      play: () => context.store.set({ playing: true }),
      pause: () => context.store.set({ playing: false }),
      mount(board: HTMLElement) {
        const reduced = matchMedia("(prefers-reduced-motion: reduce)")
        let tiles: Tile[] = [],
          visible = false,
          disposed = false
        let auto: ReturnType<typeof setTimeout> | undefined
        let lastValue = get().value,
          lastMessage = context.options().messages[lastValue] ?? ""
        let columns = 0,
          rows = 0,
          stagger = 25
        const readTiming = () => {
          const style = getComputedStyle(board)
          stagger = ms(style.getPropertyValue("--sd-split-flap-stagger")) || 0
        }
        const schedule = () => {
          clearTimeout(auto)
          if (
            !disposed &&
            get().playing &&
            get().settled &&
            visible &&
            !reduced.matches &&
            context.options().messages.length > 1
          )
            auto = setTimeout(() => step(1), Math.max(500, context.options().autoplay ?? 5000))
        }
        const settled = () => {
          if (tiles.every((tile) => !tile.timer && tile.next === undefined && tile.current === tile.target)) {
            const message = context.options().messages[get().value] ?? ""
            if (!get().settled || get().message !== message) context.store.set({ settled: true, message })
            schedule()
          }
        }
        const advance = (tile: Tile) => {
          tile.timer = undefined
          if (tile.current === tile.target) return settled()
          const from = flapAlphabet.indexOf(tile.current),
            to = flapAlphabet.indexOf(tile.target)
          const distance = (to - from + flapAlphabet.length) % flapAlphabet.length
          const next = reduced.matches
            ? tile.target
            : flapAlphabet[(from + Math.max(1, distance - 9)) % flapAlphabet.length]!
          const previous = tile.current
          tile.top.textContent = next
          tile.bottom.textContent = reduced.matches ? next : previous
          tile.front.textContent = previous
          tile.back.textContent = next
          tile.next = next
          // Alternate equivalent keyframes after animationend, without forcing layout
          // or cancelling the flap currently in flight.
          tile.phase = !tile.phase
          tile.el.toggleAttribute("data-alternate", tile.phase)
          // Intermediate characters fall straight through; the final one lands and rebounds.
          tile.el.toggleAttribute("data-landing", next === tile.target)
          tile.el.setAttribute("data-flipping", "")
        }
        function build() {
          tiles.forEach((tile) => clearTimeout(tile.timer))
          const options = context.options()
          columns = columnsOf(options)
          rows = rowsOf(options)
          board.style.setProperty("--_columns", String(columns))
          board.replaceChildren()
          tiles = []
          const make = (parent: HTMLElement, name: string, char?: string) => {
            const el = document.createElement("span")
            el.setAttribute("data-sd-flap-" + name, "")
            if (char !== undefined) el.textContent = char
            parent.append(el)
            return el
          }
          const initial = chars(options, get().value)
          for (let row = 0; row < rows; row++) {
            const rowEl = document.createElement("div")
            rowEl.dataset.sdFlapRow = ""
            board.append(rowEl)
            for (let col = 0; col < columns; col++) {
              const char = initial[row * columns + col]!
              const tile = make(rowEl, "tile")
              const top = make(make(tile, "top"), "glyph", char)
              const bottom = make(make(tile, "bottom"), "glyph", char)
              const flap = make(tile, "flap")
              const front = make(make(flap, "front"), "glyph", char)
              const back = make(make(flap, "back"), "glyph", char)
              const state: Tile = {
                el: tile,
                top,
                bottom,
                flap,
                front,
                back,
                current: char,
                target: char,
                phase: false,
              }
              flap.addEventListener("animationend", (event) => {
                if (disposed || event.target !== flap || event.pseudoElement || state.next === undefined) return
                state.current = state.next
                state.next = undefined
                state.bottom.textContent = state.current
                if (state.current === state.target) {
                  state.el.removeAttribute("data-flipping")
                  settled()
                } else advance(state)
              })
              tiles.push(state)
            }
          }
          settled()
        }
        const reconcile = () => {
          if (disposed) return
          const options = context.options()
          if (columns !== columnsOf(options) || rows !== rowsOf(options)) {
            lastValue = get().value
            lastMessage = options.messages[lastValue] ?? ""
            build()
            return
          }
          const message = options.messages[get().value] ?? ""
          if (lastValue !== get().value || lastMessage !== message) {
            lastValue = get().value
            lastMessage = message
            readTiming()
            const target = chars(options, lastValue)
            tiles.forEach((tile, i) => {
              tile.target = target[i]!
            })
            if (tiles.some((tile) => tile.timer || tile.next !== undefined || tile.current !== tile.target)) {
              context.store.set({ settled: false })
              tiles.forEach((tile, i) => {
                if (tile.timer || tile.next !== undefined || tile.current === tile.target) return
                const delay = reduced.matches ? 0 : ((i % columns) + Math.floor(i / columns)) * stagger
                if (delay) tile.timer = setTimeout(() => advance(tile), delay)
                else advance(tile)
              })
            } else settled()
          }
          schedule()
        }
        const stopObserving = observeMotion(board, (active) => {
          visible = active
          schedule()
        })
        const unsubscribe = context.store.subscribe(reconcile)
        context.onOptions(reconcile)
        reduced.addEventListener("change", schedule)
        readTiming()
        build()
        return () => {
          disposed = true
          clearTimeout(auto)
          tiles.forEach((tile) => clearTimeout(tile.timer))
          stopObserving()
          unsubscribe()
          reduced.removeEventListener("change", schedule)
        }
      },
    }
  },
  agent: { actions: ["next", "previous", "setValue", "play", "pause"] },
  slots: (slot) => ({
    root: slot<{}, { value: number; message: string; settled: boolean; playing: boolean }>({
      role: "region",
      state: (s) => s,
      attrs: (s) => ({ "data-settled": s.settled ? "" : undefined }),
    }),
    board: slot({ bind: (el, { api }) => api.mount(el) }),
    previous: slot({ press: ({ api }) => api.previous() }),
    next: slot({ press: ({ api }) => api.next() }),
    playback: slot({ press: ({ api, store }) => (store.get().playing ? api.pause() : api.play()) }),
  }),
})
