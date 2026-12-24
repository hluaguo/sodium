import { createChange, definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"
import { createFlapTile, flapAlphabet } from "./sodium-flap-tile"

export type SplitFlapOptions = {
  messages: string[]
  columns?: number
  rows?: number
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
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
        let tiles: ReturnType<typeof createFlapTile>[] = [],
          target: string[] = [],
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
          if (tiles.every((tile, i) => tile.settledAt(target[i]!))) {
            const message = context.options().messages[get().value] ?? ""
            if (!get().settled || get().message !== message) context.store.set({ settled: true, message })
            schedule()
          }
        }
        function build() {
          tiles.forEach((tile) => tile.stop())
          const options = context.options()
          columns = columnsOf(options)
          rows = rowsOf(options)
          board.style.setProperty("--_columns", String(columns))
          board.replaceChildren()
          target = chars(options, get().value)
          tiles = []
          for (let row = 0; row < rows; row++) {
            const rowEl = document.createElement("div")
            rowEl.dataset.sdFlapRow = ""
            board.append(rowEl)
            for (let col = 0; col < columns; col++)
              tiles.push(createFlapTile(rowEl, target[row * columns + col]!, { onSettle: settled }))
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
            target = chars(options, lastValue)
            if (tiles.some((tile, i) => !tile.settledAt(target[i]!))) {
              context.store.set({ settled: false })
              tiles.forEach((tile, i) => tile.to(target[i]!, ((i % columns) + Math.floor(i / columns)) * stagger))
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
          tiles.forEach((tile) => tile.stop())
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
