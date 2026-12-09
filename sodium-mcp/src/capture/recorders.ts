/** Recorders that run beside the in-page observer during a capture, over a CDP session. */
import type { CDPSession } from "playwright-core"
import type { AXNode } from "../page/accessibility.ts"
import { errorMessage } from "../util/errors.ts"
import { deepEqual } from "../util/json.ts"
import { sleep, withDeadline } from "../util/time.ts"
import type { Frame } from "./store.ts"

const MAX_FRAMES = 600
const MAX_FRAME_BYTES = 64 * 1024 * 1024

type ScreencastFrame = { data: string; sessionId: number; metadata: { timestamp?: number } }

/** Retains timestamped compositor frames without screenshot polling. */
export class FrameRecorder {
  readonly frames: Frame[] = []
  dropped = 0
  #bytes = 0
  #acks = new Set<Promise<unknown>>()
  #ready!: () => void
  readonly #firstFrame = new Promise<void>((resolve) => (this.#ready = resolve))
  readonly #cdp: CDPSession
  readonly #epochMs: number

  constructor(cdp: CDPSession, epochMs: number) {
    this.#cdp = cdp
    this.#epochMs = epochMs
  }

  readonly #received = (event: ScreencastFrame) => {
    const ack = this.#cdp.send("Page.screencastFrameAck", { sessionId: event.sessionId }).catch(() => {})
    this.#acks.add(ack)
    void ack.finally(() => this.#acks.delete(ack))
    const timestamp = event.metadata.timestamp
    const data = Buffer.from(event.data, "base64")
    if (timestamp === undefined || this.frames.length >= MAX_FRAMES || this.#bytes + data.length > MAX_FRAME_BYTES) {
      this.dropped++
      return
    }
    this.frames.push({ ms: Math.round((timestamp * 1000 - this.#epochMs) * 1000) / 1000, data })
    this.#bytes += data.length
    this.#ready()
  }

  async start() {
    this.#cdp.on("Page.screencastFrame", this.#received)
    await this.#cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 1 })
    await withDeadline(this.#firstFrame, 5000, "The browser delivered no screencast frame within 5 seconds.")
  }

  async stop() {
    try {
      await this.#cdp.send("Page.stopScreencast")
    } finally {
      this.#cdp.off("Page.screencastFrame", this.#received)
      await Promise.allSettled(this.#acks)
    }
  }

  /** Retained frames in time order. */
  sorted(): Frame[] {
    return [...this.frames].sort((a, b) => a.ms - b.ms)
  }
}

const ROLES = new Set([
  "button",
  "link",
  "tab",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "checkbox",
  "radio",
  "switch",
  "combobox",
  "textbox",
  "searchbox",
  "listbox",
  "option",
  "dialog",
  "alertdialog",
  "slider",
  "spinbutton",
  "progressbar",
  "treeitem",
  "gridcell",
  "RootWebArea",
])
const PROPERTIES = new Set([
  "focused",
  "focusable",
  "expanded",
  "selected",
  "checked",
  "pressed",
  "disabled",
  "busy",
  "invalid",
  "readonly",
  "required",
  "modal",
  "multiselectable",
  "hasPopup",
  "level",
  "valuemin",
  "valuemax",
  "valuetext",
])
const MAX_NODES = 400
const SAMPLE_INTERVAL_MS = 100

type AXRow = {
  nodeId: string
  role: string
  name: string
  state: Record<string, unknown>
  description?: string
  backendDOMNodeId?: number
  value?: unknown
}

/** Samples Chromium's computed accessibility tree and keeps state deltas. */
export class AccessibilityRecorder {
  enabled = false
  #previous = new Map<string, AXRow>()
  #timeline: Record<string, unknown>[] = []
  #errors: { ms: number; error: string }[] = []
  #samples = 0
  #polling: Promise<void> | null = null
  #stopped = false
  readonly #cdp: CDPSession
  readonly #epochMs: number

  constructor(cdp: CDPSession, epochMs: number) {
    this.#cdp = cdp
    this.#epochMs = epochMs
  }

  #now() {
    return Math.round((Date.now() - this.#epochMs) * 1000) / 1000
  }

  #error(error: unknown) {
    if (this.#errors.length < 5) this.#errors.push({ ms: this.#now(), error: errorMessage(error) })
  }

  async #sample() {
    const started = this.#now()
    let nodes: AXNode[]
    try {
      nodes = ((await this.#cdp.send("Accessibility.getFullAXTree")) as { nodes: AXNode[] }).nodes
    } catch (error) {
      this.#error(error)
      return
    }
    const ended = this.#now()
    const rows: AXRow[] = []
    for (const node of nodes) {
      if (node.ignored) continue
      const role = String(node.role?.value ?? "")
      const state: Record<string, unknown> = {}
      for (const property of node.properties ?? []) {
        if (PROPERTIES.has(property.name) && "value" in property.value) state[property.name] = property.value.value
      }
      if (!ROLES.has(role) && !state.focused && !state.focusable) continue
      const row: AXRow = {
        nodeId: node.nodeId,
        role: role === "image" ? "img" : role,
        name: String(node.name?.value ?? "").slice(0, 240),
        state,
      }
      if (node.description) row.description = String(node.description.value ?? "").slice(0, 240)
      if (node.backendDOMNodeId !== undefined) row.backendDOMNodeId = node.backendDOMNodeId
      if (["slider", "spinbutton", "progressbar"].includes(role) && node.value && "value" in node.value) {
        row.value = node.value.value
      }
      rows.push(row)
    }
    // Keep the focused element and any open or selected controls ahead of page chrome.
    const rank = (row: AXRow) =>
      (row.state.focused ? 0 : 2) +
      (["expanded", "selected", "checked", "pressed"].some((property) => row.state[property] === true) ? 0 : 1)
    rows.sort((a, b) => rank(a) - rank(b))
    const current = new Map(rows.slice(0, MAX_NODES).map((row) => [row.nodeId, row]))
    const added = [...current.values()].filter((row) => !this.#previous.has(row.nodeId))
    const updated = [...current.values()].filter(
      (row) => this.#previous.has(row.nodeId) && !deepEqual(row, this.#previous.get(row.nodeId)),
    )
    const removed = [...this.#previous.keys()].filter((id) => !current.has(id))
    if (!this.#timeline.length || added.length || updated.length || removed.length) {
      this.#timeline.push({
        ms: ended,
        sampleStartMs: started,
        added,
        updated,
        removed,
        omittedNodes: Math.max(0, rows.length - MAX_NODES),
      })
    }
    this.#previous = current
    this.#samples++
  }

  async start() {
    await this.#cdp.send("Accessibility.enable")
    this.enabled = true
    await this.#sample()
    this.#polling = (async () => {
      while (!this.#stopped) {
        await sleep(SAMPLE_INTERVAL_MS)
        if (!this.#stopped) await this.#sample()
      }
    })()
  }

  async stop(final = true) {
    this.#stopped = true
    await this.#polling
    this.#polling = null
    if (final && this.enabled) await this.#sample()
    if (this.enabled) {
      try {
        await this.#cdp.send("Accessibility.disable")
      } catch (error) {
        this.#error(error)
      } finally {
        this.enabled = false
      }
    }
    return {
      source: "chromium-ax-tree",
      sampleIntervalMs: SAMPLE_INTERVAL_MS,
      samplesTaken: this.#samples,
      changes: this.#timeline,
      errors: this.#errors,
    }
  }
}
