import { createChange, createController, definePrimitive, elements, type ChangeDetails } from "@ui-sdk/core"
import { flip } from "./sodium-flip"

export type MediaTrackBase = {
  id: string
  title: string
  artist: string
  /** Optional album, collection, or recording session title. */
  album?: string
  /** Track duration in seconds. */
  duration: number
  /** Optional concise technical metadata (e.g. `"108 BPM · 24-bit WAV"`). */
  detail?: string
  /** Optional normalized waveform peak amplitudes in `[0, 1]`. Synthesized deterministically when omitted. */
  peaks?: readonly number[]
  /** Optional accessible description for custom artwork. */
  artworkAlt?: string
}

export type MediaQueueActiveReason = "select" | "next" | "previous" | "remove" | "restore"
export type MediaQueuePlayReason = "play" | "pause" | "toggle" | "select" | "remove"
export type MediaQueueTimeReason = "seek" | "track-change" | "restart"
export type MediaQueueOrderReason = "reorder" | "remove" | "restore"
export type MediaQueueLoopReason = "toggle"

export type MediaQueueAgentItem = {
  value: string
  label: string
  artist: string
  position: number
  duration: number
  active: boolean
}

export type MediaQueueController = {
  items: () => MediaQueueAgentItem[]
  play: (event?: Event) => boolean
  pause: (event?: Event) => boolean
  togglePlay: (event?: Event) => boolean
  next: (event?: Event) => boolean
  previous: (event?: Event) => boolean
  seek: (seconds: number, event?: Event) => boolean
  restart: (event?: Event) => boolean
  selectTrack: (track: string | number, event?: Event) => boolean
  moveTrack: (track: string | number, position: number, event?: Event) => boolean
  moveUp: (id: string, event?: Event) => boolean
  moveDown: (id: string, event?: Event) => boolean
  removeTrack: (track: string | number, event?: Event) => boolean
  restoreTracks: (event?: Event) => boolean
  setLoop: (loop: boolean, event?: Event) => boolean
  toggleLoop: (event?: Event) => boolean
}

export type MediaQueueOptions = {
  tracks?: readonly MediaTrackBase[]
  activeTrackId?: string | null
  defaultActiveTrackId?: string | null
  onActiveTrackChange?: (id: string | null, details: ChangeDetails<MediaQueueActiveReason>) => void
  playing?: boolean
  defaultPlaying?: boolean
  onPlayingChange?: (playing: boolean, details: ChangeDetails<MediaQueuePlayReason>) => void
  currentTime?: number
  defaultCurrentTime?: number
  onCurrentTimeChange?: (seconds: number, details: ChangeDetails<MediaQueueTimeReason>) => void
  order?: string[]
  defaultOrder?: string[]
  onOrderChange?: (order: string[], details: ChangeDetails<MediaQueueOrderReason>) => void
  loop?: boolean
  defaultLoop?: boolean
  onLoopChange?: (loop: boolean, details: ChangeDetails<MediaQueueLoopReason>) => void
  editable?: boolean
  controller?: MediaQueueController
}

type MediaQueueState = {
  activeTrackId: string | null
  playing: boolean
  currentTime: number
  order: string[]
  removed: string[]
  loop: boolean
  editable: boolean
}

/** Create an imperative controller for a `MediaQueue` instance. */
export function createMediaQueueController(): MediaQueueController {
  return createController<MediaQueueController>()
}

/** Clamp playback time in whole seconds to `[0, duration]`. */
export function clampTime(seconds: number, duration: number): number {
  const max = Number.isFinite(duration) ? Math.max(0, Math.round(duration)) : 0
  if (!Number.isFinite(seconds)) return 0
  return Math.min(Math.max(Math.round(seconds), 0), max)
}

/** Format seconds into `m:ss` (or `h:mm:ss` for tracks over an hour). */
export function formatDuration(seconds: number): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const secs = whole % 60
  const secStr = String(secs).padStart(2, "0")
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${secStr}`
  return `${minutes}:${secStr}`
}

/** Format a 0-based active index and total count into `"02 / 05"`. */
export function formatQueuePosition(index: number, total: number): string {
  if (total <= 0 || index < 0) return "00 / 00"
  const width = Math.max(2, String(total).length)
  const clamped = Math.min(Math.max(Math.trunc(index), 0), total - 1)
  return `${String(clamped + 1).padStart(width, "0")} / ${String(total).padStart(width, "0")}`
}

/** Sum the total duration of the provided tracks in seconds. */
export function totalQueueDuration(tracks: readonly MediaTrackBase[]): number {
  let sum = 0
  for (const track of tracks) {
    if (Number.isFinite(track.duration) && track.duration > 0) sum += Math.round(track.duration)
  }
  return sum
}

/** Deterministic string hash for synthesizing repeatable waveform envelopes. */
function hashString(text: string): number {
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Resolve `count` normalized waveform bar amplitudes in `[0.16, 1]` for a track.
 * Resamples supplied `track.peaks`, or synthesizes a deterministic musical envelope from `track.id`.
 */
export function resolveWaveformPeaks(
  track: Pick<MediaTrackBase, "id" | "duration" | "peaks"> | undefined,
  count: number = 40,
): number[] {
  const bars = Number.isFinite(count) ? Math.max(8, Math.min(96, Math.round(count))) : 40
  if (!track) return Array.from({ length: bars }, () => 0.18)

  const supplied = track.peaks
  if (supplied && supplied.length > 0) {
    return Array.from({ length: bars }, (_, index) => {
      const pos = bars === 1 ? 0 : (index / (bars - 1)) * (supplied.length - 1)
      const lo = Math.floor(pos)
      const hi = Math.min(supplied.length - 1, Math.ceil(pos))
      const t = pos - lo
      const raw = (supplied[lo] ?? 0.3) * (1 - t) + (supplied[hi] ?? 0.3) * t
      const clamped = Number.isFinite(raw) ? Math.min(1, Math.max(0.16, raw)) : 0.25
      return Number(clamped.toFixed(3))
    })
  }

  const seed = hashString(`${track.id}:${Math.round(track.duration)}`)
  const phaseA = ((seed & 0xff) / 255) * Math.PI * 2
  const phaseB = (((seed >> 8) & 0xff) / 255) * Math.PI * 2
  const freqA = 2.4 + (((seed >> 16) & 0x3f) / 63) * 2.2
  const freqB = 5.5 + (((seed >> 22) & 0x3f) / 63) * 4.5

  return Array.from({ length: bars }, (_, index) => {
    const u = bars === 1 ? 0.5 : index / (bars - 1)
    const taper = Math.sin(Math.PI * (0.08 + u * 0.84))
    const primary = 0.5 + 0.5 * Math.sin(u * Math.PI * freqA + phaseA)
    const detail = 0.5 + 0.5 * Math.cos(u * Math.PI * freqB + phaseB)
    const transient = ((hashString(`${track.id}:${index}`) & 0xff) / 255) * 0.28
    const amp = 0.18 + taper * (primary * 0.44 + detail * 0.24 + transient * 0.34)
    return Number(Math.min(1, Math.max(0.16, amp)).toFixed(3))
  })
}

const trackIds = (tracks?: readonly MediaTrackBase[]) => (tracks ?? []).map((track) => track.id)

function resolveInitialOrder(options: MediaQueueOptions): string[] {
  if (options.order !== undefined) return [...options.order]
  const known = trackIds(options.tracks)
  if (options.defaultOrder !== undefined) {
    const allowed = new Set(known)
    return options.defaultOrder.filter((id) => allowed.has(id))
  }
  return known
}

function resolveInitialActive(options: MediaQueueOptions, order: string[]): string | null {
  if (options.activeTrackId !== undefined) return options.activeTrackId
  if (options.defaultActiveTrackId !== undefined) {
    if (options.defaultActiveTrackId === null) return null
    if (order.includes(options.defaultActiveTrackId)) return options.defaultActiveTrackId
  }
  return order[0] ?? null
}

function durationOf(tracks: readonly MediaTrackBase[] | undefined, id: string | null): number {
  if (!id || !tracks) return 0
  return tracks.find((track) => track.id === id)?.duration ?? 0
}

/**
 * Headless ui-sdk primitive powering `MediaQueue`.
 * Manages transport playback, deterministic seeking, track selection,
 * queue reordering with FLIP transitions, removal, and restoration.
 */
export const mediaQueuePrimitive = definePrimitive({
  name: "media-queue",
  options: {
    tracks: "value",
    activeTrackId: "value",
    defaultActiveTrackId: "value",
    onActiveTrackChange: "callback",
    playing: "boolean",
    defaultPlaying: "boolean",
    onPlayingChange: "callback",
    currentTime: "number",
    defaultCurrentTime: "number",
    onCurrentTimeChange: "callback",
    order: "value",
    defaultOrder: "value",
    onOrderChange: "callback",
    loop: "boolean",
    defaultLoop: "boolean",
    onLoopChange: "callback",
    editable: "boolean",
    controller: "value",
  },
  controlled: ["activeTrackId", "playing", "currentTime", "order", "loop"],
  state: (options: MediaQueueOptions): MediaQueueState => {
    const order = resolveInitialOrder(options)
    const activeTrackId = resolveInitialActive(options, order)
    const max = durationOf(options.tracks, activeTrackId)
    const currentTime = clampTime(options.currentTime ?? options.defaultCurrentTime ?? 0, max)
    const playing =
      options.playing !== undefined
        ? options.playing
        : activeTrackId !== null && Boolean(options.defaultPlaying)
    return {
      activeTrackId,
      playing,
      currentTime,
      order,
      removed: [],
      loop: options.loop ?? options.defaultLoop ?? false,
      editable: options.editable ?? true,
    }
  },
  sync: (options) => {
    const next: Partial<MediaQueueState> = { editable: options.editable ?? true }
    if (options.order !== undefined) next.order = options.order
    if (options.activeTrackId !== undefined) next.activeTrackId = options.activeTrackId
    if (options.playing !== undefined) next.playing = options.playing
    if (options.loop !== undefined) next.loop = options.loop
    if (options.currentTime !== undefined && Number.isFinite(options.currentTime)) {
      next.currentTime = Math.max(0, Math.round(options.currentTime))
    }
    return next
  },
  api: (context) => {
    const change = createChange(context)
    const tracks = () => context.options().tracks ?? []
    const byId = (id: string | null) => (id ? tracks().find((track) => track.id === id) : undefined)
    const order = () => context.store.get().order
    const rows = () => elements(context, "track")

    // Keep uncontrolled queue order and active track aligned if the caller updates `tracks`.
    context.onOptions((options) => {
      const known = trackIds(options.tracks)
      const knownSet = new Set(known)
      const state = context.store.get()
      let nextOrder = state.order
      if (options.order === undefined) {
        const filtered = state.order.filter((id) => knownSet.has(id))
        const added = known.filter((id) => !filtered.includes(id) && !state.removed.includes(id))
        const candidate = [...filtered, ...added]
        if (candidate.join("\u0000") !== state.order.join("\u0000")) {
          nextOrder = candidate
          context.store.set({ order: candidate })
        }
      }
      if (options.activeTrackId === undefined) {
        const validActive = state.activeTrackId && nextOrder.includes(state.activeTrackId)
        if (!validActive) {
          const fallback = nextOrder[0] ?? null
          if (fallback !== state.activeTrackId) {
            context.store.set({
              activeTrackId: fallback,
              currentTime: 0,
              ...(fallback === null && options.playing === undefined ? { playing: false } : {}),
            })
          }
        }
      }
    })

    const resolveTrack = (ref: string | number) => {
      const currentOrder = order()
      const text = String(ref).trim()
      if (currentOrder.includes(text)) return text
      const lower = text.toLowerCase()
      const match = currentOrder.find((id) => byId(id)?.title.toLowerCase() === lower)
      if (match) return match
      if (/^\d+$/.test(text)) {
        const at = currentOrder[Number(text) - 1]
        if (at) return at
      }
      const names = currentOrder.map((id) => byId(id)?.title ?? id).join(", ")
      throw new Error(`No queued track "${ref}". Queued: ${names || "none"}.`)
    }

    const ensureEditable = () => {
      if (!context.store.get().editable) throw new Error("Queue editing is disabled.")
    }

    const activateTrack = (id: string, reason: MediaQueueActiveReason, event?: Event) => {
      const changed = change("activeTrackId", id, { reason, event })
      if (changed && context.store.get().currentTime !== 0) {
        change("currentTime", 0, { reason: "track-change", event })
      }
      return changed
    }

    const moveTrack = (ref: string | number, position: number, event?: Event) => {
      ensureEditable()
      const id = resolveTrack(ref)
      const currentOrder = order()
      const without = currentOrder.filter((item) => item !== id)
      const index = Math.min(Math.max(Math.round(position) - 1, 0), without.length)
      without.splice(index, 0, id)
      if (without.join("\u0000") === currentOrder.join("\u0000")) return false
      return flip(rows(), () => change("order", without, { reason: "reorder", event }))
    }

    const api: MediaQueueController = {
      items: () => {
        const active = context.store.get().activeTrackId
        return order().map((id, index) => {
          const track = byId(id)
          return {
            value: id,
            label: track?.title ?? id,
            artist: track?.artist ?? "",
            position: index + 1,
            duration: track?.duration ?? 0,
            active: id === active,
          }
        })
      },
      play: (event?: Event) => {
        const state = context.store.get()
        if (!state.activeTrackId) {
          const first = state.order[0]
          if (!first) throw new Error("The queue is empty.")
          activateTrack(first, "select", event)
        }
        if (context.store.get().playing) return false
        return change("playing", true, { reason: "play", event })
      },
      pause: (event?: Event) => {
        if (!context.store.get().playing) return false
        return change("playing", false, { reason: "pause", event })
      },
      togglePlay: (event?: Event) => {
        const state = context.store.get()
        if (!state.activeTrackId) {
          const first = state.order[0]
          if (!first) return false
          activateTrack(first, "select", event)
        }
        return change("playing", !context.store.get().playing, { reason: "toggle", event })
      },
      next: (event?: Event) => {
        const state = context.store.get()
        const currentOrder = state.order
        if (!currentOrder.length) throw new Error("The queue is empty.")
        const index = state.activeTrackId ? currentOrder.indexOf(state.activeTrackId) : -1
        if (index < 0) return activateTrack(currentOrder[0]!, "next", event)
        if (index < currentOrder.length - 1) return activateTrack(currentOrder[index + 1]!, "next", event)
        if (state.loop && currentOrder.length > 1) return activateTrack(currentOrder[0]!, "next", event)
        return false
      },
      previous: (event?: Event) => {
        const state = context.store.get()
        const currentOrder = state.order
        if (!currentOrder.length) throw new Error("The queue is empty.")
        const index = state.activeTrackId ? currentOrder.indexOf(state.activeTrackId) : -1
        if (index > 0) return activateTrack(currentOrder[index - 1]!, "previous", event)
        if (index === 0 && state.loop && currentOrder.length > 1) {
          return activateTrack(currentOrder[currentOrder.length - 1]!, "previous", event)
        }
        if (index === 0 && state.currentTime > 0) {
          return change("currentTime", 0, { reason: "restart", event })
        }
        return false
      },
      seek: (seconds: number, event?: Event) => {
        const state = context.store.get()
        const active = byId(state.activeTrackId)
        if (!active) throw new Error("No active track to seek.")
        const clamped = clampTime(seconds, active.duration)
        if (clamped === state.currentTime) return false
        return change("currentTime", clamped, { reason: "seek", event })
      },
      restart: (event?: Event) => {
        const state = context.store.get()
        if (!state.activeTrackId || state.currentTime <= 0) return false
        return change("currentTime", 0, { reason: "restart", event })
      },
      selectTrack: (ref: string | number, event?: Event) => {
        const id = resolveTrack(ref)
        if (context.store.get().activeTrackId === id) return false
        return activateTrack(id, "select", event)
      },
      moveTrack,
      moveUp: (id: string, event?: Event) => {
        const index = order().indexOf(id)
        if (index <= 0) return false
        return moveTrack(id, index, event)
      },
      moveDown: (id: string, event?: Event) => {
        const currentOrder = order()
        const index = currentOrder.indexOf(id)
        if (index < 0 || index >= currentOrder.length - 1) return false
        return moveTrack(id, index + 2, event)
      },
      removeTrack: (ref: string | number, event?: Event) => {
        ensureEditable()
        const id = resolveTrack(ref)
        const state = context.store.get()
        const oldIndex = state.order.indexOf(id)
        const nextOrder = state.order.filter((item) => item !== id)
        const done = flip(rows(), () => change("order", nextOrder, { reason: "remove", event }))
        if (!done) return false
        const nextRemoved = state.removed.includes(id) ? state.removed : [...state.removed, id]
        context.store.set({ removed: nextRemoved })
        if (state.activeTrackId === id) {
          const replacement = nextOrder[Math.min(oldIndex, nextOrder.length - 1)] ?? null
          change("activeTrackId", replacement, { reason: "remove", event })
          if (context.store.get().currentTime !== 0) {
            change("currentTime", 0, { reason: "track-change", event })
          }
          if (replacement === null && context.store.get().playing) {
            change("playing", false, { reason: "remove", event })
          }
        }
        return true
      },
      restoreTracks: (event?: Event) => {
        ensureEditable()
        const state = context.store.get()
        if (!state.removed.length) return false
        const known = trackIds(tracks())
        const removedSet = new Set(state.removed)
        const restored = known.filter((id) => removedSet.has(id) && !state.order.includes(id))
        if (!restored.length) {
          context.store.set({ removed: [] })
          return false
        }
        const nextOrder = [...state.order, ...restored]
        const done = flip(rows(), () => change("order", nextOrder, { reason: "restore", event }))
        if (!done) return false
        context.store.set({ removed: [] })
        if (state.activeTrackId === null && nextOrder[0]) {
          change("activeTrackId", nextOrder[0], { reason: "restore", event })
          if (context.store.get().currentTime !== 0) {
            change("currentTime", 0, { reason: "track-change", event })
          }
        }
        return true
      },
      setLoop: (next: boolean, event?: Event) => {
        if (context.store.get().loop === next) return false
        return change("loop", next, { reason: "toggle", event })
      },
      toggleLoop: (event?: Event) => {
        return change("loop", !context.store.get().loop, { reason: "toggle", event })
      },
    }

    return api
  },
  agent: {
    actions: [
      "play",
      "pause",
      "togglePlay",
      "next",
      "previous",
      "seek",
      "selectTrack",
      "moveTrack",
      "removeTrack",
      "restoreTracks",
      "setLoop",
    ],
    items: (api) => api.items(),
  },
  slots: (slot) => ({
    root: slot<
      {},
      {
        activeTrackId: string | null
        playing: boolean
        currentTime: number
        order: string[]
        removed: number
        loop: boolean
        editable: boolean
      }
    >({
      attrs: (state) => ({
        "data-playing": state.playing ? "" : undefined,
        "data-loop": state.loop ? "" : undefined,
        "data-editable": state.editable ? "" : undefined,
        "data-empty": state.order.length === 0 ? "" : undefined,
      }),
      state: (state) => ({
        activeTrackId: state.activeTrackId,
        playing: state.playing,
        currentTime: state.currentTime,
        order: state.order,
        removed: state.removed.length,
        loop: state.loop,
        editable: state.editable,
      }),
    }),
    play: slot({
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.playing),
        "aria-disabled": state.order.length === 0 ? "true" : undefined,
        "data-playing": state.playing ? "" : undefined,
      }),
      press: ({ api, store }, event) => {
        if (store.get().order.length > 0) api.togglePlay(event)
      },
    }),
    previous: slot({
      attrs: (state) => {
        const index = state.activeTrackId ? state.order.indexOf(state.activeTrackId) : -1
        const canPrev =
          state.order.length > 0 &&
          (index > 0 || (index === 0 && ((state.loop && state.order.length > 1) || state.currentTime > 0)))
        return {
          type: "button",
          "aria-disabled": canPrev ? undefined : "true",
        }
      },
      press: ({ api, store }, event) => {
        if (store.get().order.length > 0) api.previous(event)
      },
    }),
    next: slot({
      attrs: (state) => {
        const index = state.activeTrackId ? state.order.indexOf(state.activeTrackId) : -1
        const canNext =
          state.order.length > 0 &&
          (index < state.order.length - 1 || (state.loop && state.order.length > 1))
        return {
          type: "button",
          "aria-disabled": canNext ? undefined : "true",
        }
      },
      press: ({ api, store }, event) => {
        if (store.get().order.length > 0) api.next(event)
      },
    }),
    loop: slot({
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.loop),
        "data-pressed": state.loop ? "" : undefined,
      }),
      press: ({ api }, event) => {
        api.toggleLoop(event)
      },
    }),
    restart: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": !state.activeTrackId || state.currentTime <= 0 ? "true" : undefined,
      }),
      press: ({ api, store }, event) => {
        const s = store.get()
        if (s.activeTrackId && s.currentTime > 0) api.restart(event)
      },
    }),
    track: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const active = state.activeTrackId === part.key
        return {
          "data-active": active ? "" : undefined,
          "data-playing": active && state.playing ? "" : undefined,
          "data-position": String(state.order.indexOf(part.key) + 1),
        }
      },
    }),
    select: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const active = state.activeTrackId === part.key
        return {
          type: "button",
          "aria-current": active ? "true" : undefined,
          "data-active": active ? "" : undefined,
        }
      },
      press: ({ api, key }, event) => {
        api.selectTrack(key, event)
      },
    }),
    moveUp: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-disabled": state.order.indexOf(part.key) <= 0 ? "true" : undefined,
      }),
      press: ({ api, key }, event) => {
        api.moveUp(key, event)
      },
    }),
    moveDown: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-disabled": state.order.indexOf(part.key) >= state.order.length - 1 ? "true" : undefined,
      }),
      press: ({ api, key }, event) => {
        api.moveDown(key, event)
      },
    }),
    remove: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }, event) => {
        api.removeTrack(key, event)
      },
    }),
    restore: slot({
      present: (state) => state.editable && state.removed.length > 0,
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => {
        api.restoreTracks(event)
      },
    }),
  }),
})
