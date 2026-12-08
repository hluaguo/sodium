import { createSignal, onSettled, Repeat } from "solid-js"
import { Portal } from "@solidjs/web"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { OTPInput, OTPInputGroup, OTPInputSlot } from "@/components/ui/otp-input"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { SlideToConfirm } from "@/components/ui/slide-to-confirm"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { agent } from "../agent"
import { SodiumMark } from "../lib/brand"
import { findTarget } from "../lib/agent-cursor"
import { prefersReducedMotion } from "../lib/motion"
import { boxIn, sleep, StageCursor, tokenMs } from "../lib/stage-cursor"
import "./home-vault.css"

/**
 * The opening of the home page: a dark cockpit whose controls are real Sodium
 * components. Four agent cursors fly in and run the pre-flight through the
 * live agent bridge (power, access code, pressure, mode); each step retracts
 * one lock bolt. A fifth call slides the hatch open, the doors part, and the
 * site behind them comes forward.
 *
 * It plays once, on a full load of the home page. Any key, click, scroll or
 * touch skips it, and reduced motion never shows it.
 */

/** Whether this page load started on the home page; visits from other pages never replay it. */
const bootedHome = typeof location !== "undefined" && location.pathname === "/"
let consumed = false
let release: () => void = () => {}
/** Resolves once the intro has finished, or right away when it doesn't play. */
const introDone = new Promise<void>((resolve) => (release = resolve))

function introWanted() {
  const wanted =
    !consumed &&
    bootedHome &&
    !prefersReducedMotion() &&
    document.visibilityState === "visible" &&
    new URLSearchParams(location.search).get("intro") !== "0"
  consumed = true
  if (!wanted) {
    // index.html paints the first frame dark when it expects the intro.
    if (document.documentElement.dataset.intro === "boot") delete document.documentElement.dataset.intro
    release()
  }
  return wanted
}

type Corner = "tl" | "bl" | "tr" | "br"

const CREW: { name: string; from: Corner; tone: "solid" | "line" }[] = [
  { name: "Agent 01", from: "tl", tone: "solid" },
  { name: "Agent 02", from: "bl", tone: "line" },
  { name: "Agent 03", from: "tr", tone: "solid" },
  { name: "Agent 04", from: "br", tone: "line" },
]

/** Bolt heights, as a fraction of the dial's radius from its centre. */
const BOLTS = [-0.56, -0.4, 0.4, 0.56]
const TICKS = 60
const CODE = "2299"

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

function Vault(props: { onDone: () => void }) {
  const [power, setPower] = createSignal(false)
  const [code, setCode] = createSignal("")
  const [pressure, setPressure] = createSignal(0)
  const [mode, setMode] = createSignal("safe")
  const [launched, setLaunched] = createSignal(false)
  const [unlocked, setUnlocked] = createSignal<number[]>([])
  const [phase, setPhase] = createSignal<"run" | "unseal" | "open">("run")
  const [fast, setFast] = createSignal(false)

  const sync = () => unlocked().length * 25
  const armed = () => unlocked().length === 4
  const lit = () => (power() ? unlocked().length * (TICKS / 4) : 0)
  const turn = () => unlocked().length * 45 + (phase() === "open" ? 90 : 0)

  let root!: HTMLDivElement
  let overlay!: HTMLDivElement
  let skipIntro = () => {}

  onSettled(() => {
    const html = document.documentElement
    html.dataset.intro = "play"
    const run = new AbortController()
    const cursors = CREW.map((c, i) => {
      const cursor = new StageCursor(root, overlay, c.name, c.tone, i % 2 ? -1 : 1)
      // Agents on the right read their calls to the left, so labels never leave the screen.
      cursor.autoFlip = false
      if (c.from === "tr" || c.from === "br") cursor.root.dataset.flip = ""
      return cursor
    })
    const timers: ReturnType<typeof setTimeout>[] = []
    let opening = false

    const ms = (name: string, fallback: number) => tokenMs(root, name, fallback)
    const act = async (ref: string, action: string, args: unknown[]) => {
      const result = await agent.act({ steps: [{ ref, action, args }] }, { signal: run.signal })
      return result.ok
    }
    const target = (label: string, part?: string) => {
      const el = findTarget(label, root)
      if (!el) throw new Error(`Vault control "${label}" is missing`)
      const control = el.closest<HTMLElement>("[data-slot]") ?? el
      return (part && control.querySelector<HTMLElement>(part)) || el
    }
    /** Keeps a cursor on a part that moves, like a thumb being dragged, for one duration. */
    const follow = async (cursor: StageCursor, part: HTMLElement, duration: number) => {
      const start = performance.now()
      do {
        await nextFrame()
        run.signal.throwIfAborted()
        const b = boxIn(root, part)
        cursor.place(b.x + b.w * 0.62, b.y + b.h * 0.6)
        cursor.sync()
      } while (performance.now() - start < duration)
    }

    const entry = (corner: Corner) => {
      const w = root.offsetWidth
      const h = root.offsetHeight
      return {
        x: corner[1] === "l" ? -40 : w + 40,
        y: corner[0] === "t" ? -40 : h + 40,
      }
    }

    /** Each crew member's job, run once it is that member's turn. */
    const jobs: { call: string; reach: () => HTMLElement; run: (cursor: StageCursor) => Promise<boolean> }[] = [
      {
        call: `setChecked("Main power", true)`,
        reach: () => target("Main power"),
        run: () => act("Main power", "setChecked", [true]),
      },
      {
        call: `setValue("Access code", "${CODE}")`,
        reach: () => target("Access code"),
        run: async () => {
          for (let n = 1; n <= CODE.length; n++) {
            if (!(await act("Access code", "setValue", [CODE.slice(0, n)]))) return false
            if (n < CODE.length) await sleep(ms("--sd-duration-fast", 150) * 0.4, run.signal)
          }
          return true
        },
      },
      {
        call: `setValue("Pressure", 100)`,
        reach: () => target("Pressure", '[data-slot="slider-thumb"]'),
        run: async (cursor) => {
          const thumb = target("Pressure", '[data-slot="slider-thumb"]')
          const duration = ms("--sd-duration-scene", 420)
          const start = performance.now()
          let last = -1
          for (;;) {
            await nextFrame()
            const t = Math.min(1, (performance.now() - start) / duration)
            const value = Math.round(easeInOut(t) * 100)
            if (value !== last) {
              last = value
              if (!(await act("Pressure", "setValue", [value]))) return false
              const b = boxIn(root, thumb)
              cursor.place(b.x + b.w * 0.62, b.y + b.h * 0.6)
              cursor.sync()
            }
            if (t >= 1) return true
          }
        },
      },
      {
        call: `setValue("Mode", "armed")`,
        reach: () => target("Mode", '[data-slot="segmented-control-item"]:last-of-type'),
        run: () => act("Mode", "setValue", ["armed"]),
      },
    ]

    const unlock = (i: number) => setUnlocked((list) => (list.includes(i) ? list : [...list, i]))

    const sequence = async () => {
      const signal = run.signal
      const gap = ms("--sd-duration-fast", 150)
      // Turns keep the steps in order, so each bolt lands on its own beat.
      const turns = jobs.map(() => {
        let resolve!: () => void
        const promise = new Promise<void>((done) => (resolve = done))
        return { promise, resolve }
      })
      turns[0].resolve()
      await Promise.all(
        jobs.map(async (job, i) => {
          const cursor = cursors[i]
          const from = entry(CREW[i].from)
          cursor.place(from.x, from.y)
          await sleep(ms("--sd-stagger", 25) * 4 * i + gap, signal)
          await cursor.moveTo(job.reach(), job.call, signal)
          await turns[i].promise
          await cursor.click(signal)
          const ok = await job.run(cursor)
          signal.throwIfAborted()
          cursor.status(ok ? "ok" : "fail")
          if (ok) unlock(i)
          if (i < jobs.length - 1) await sleep(gap, signal)
          turns[i + 1]?.resolve()
        }),
      )
      if (!armed()) return open(false)

      // The last agent slides the hatch open; its cursor rides the thumb.
      const lead = cursors[3]
      lead.status(null)
      const thumb = target("Slide to open", "[data-sd-slide-thumb]")
      await lead.moveTo(thumb, `confirm("Slide to open")`, signal)
      await lead.click(signal)
      const confirmed = act("Slide to open", "confirm", [])
      await follow(lead, thumb, ms("--sd-duration-spring", 300))
      if (!(await confirmed)) return open(false)
      lead.status("ok")
      await open(false)
    }

    const finish = () => {
      delete html.dataset.intro
      delete html.dataset.introFast
      release()
      props.onDone()
    }

    async function open(skipped: boolean) {
      if (opening) return
      opening = true
      run.abort()
      for (const cursor of cursors) cursor.freeze()
      setFast(skipped)
      if (skipped) html.dataset.introFast = ""
      const scene = ms("--sd-duration-scene", 420)
      const travel = skipped ? scene : scene * 2.4
      if (!skipped) {
        setPhase("unseal")
        await sleep(ms("--sd-duration-fast", 150) * 2)
      }
      setPhase("open")
      html.dataset.intro = "open"
      const half = root.offsetWidth / 2
      const easing = getComputedStyle(root).getPropertyValue("--sd-ease-in-out").trim() || "cubic-bezier(0.4, 0, 0.2, 1)"
      cursors.forEach((cursor, i) => void cursor.ride(CREW[i].from[1] === "l" ? -half : half, travel, easing))
      timers.push(setTimeout(() => (html.dataset.intro = "reveal"), travel * 0.3))
      timers.push(setTimeout(finish, travel))
    }

    const skip = () => void open(true)
    skipIntro = skip
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return
      skip()
    }
    root.addEventListener("pointerdown", skip)
    window.addEventListener("keydown", onKey)
    window.addEventListener("wheel", skip, { passive: true })
    window.addEventListener("touchmove", skip, { passive: true })

    // A failed step still opens the doors; a skip has already started opening them.
    sequence().catch(() => void open(false))

    return () => {
      run.abort()
      for (const timer of timers) clearTimeout(timer)
      for (const cursor of cursors) cursor.destroy()
      root.removeEventListener("pointerdown", skip)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("wheel", skip)
      window.removeEventListener("touchmove", skip)
      delete html.dataset.intro
      delete html.dataset.introFast
    }
  })

  /** The dial, the element tile and the empty bolt slots: drawn on both doors, split by the seam. */
  const Hub = () => (
    <div class="vault-hub" aria-hidden="true">
      <svg class="vault-ring" viewBox="-100 -100 200 200">
        <Repeat count={TICKS}>
          {(i) => (
            <line
              y1={-97}
              y2={i % 5 === 0 ? -86 : -91}
              transform={`rotate(${i * (360 / TICKS)})`}
              data-on={lit() > i ? "" : undefined}
              style={{ "--k": i % (TICKS / 4) }}
            />
          )}
        </Repeat>
        <circle r={74} />
      </svg>
      <div class="vault-tile">
        <span>11 · Na</span>
        <SodiumMark class="vault-tile-mark" />
        <span class="vault-tile-name">Sodium</span>
        <span>589 nm · 22.990</span>
      </div>
      <Repeat count={BOLTS.length}>{(i) => <span class="vault-slot" style={{ "--y": BOLTS[i] }} />}</Repeat>
    </div>
  )

  return (
    <Portal mount={document.body}>
      <div
        ref={root}
        class="vault"
        data-phase={phase()}
        data-power={power() ? "" : undefined}
        data-armed={armed() ? "" : undefined}
        data-fast={fast() ? "" : undefined}
        style={{ "--turn": turn() }}
      >
        <div class="vault-door" data-side="left">
          <div class="vault-face">
            <header class="vault-bar" aria-hidden="true">
              <SodiumMark size={20} class="vault-mark-svg" />
              <span>Sodium · Pre-flight</span>
            </header>
            <div class="vault-console" data-side="left">
              <div class="vault-module vault-power" data-on={power() ? "" : undefined} style={{ "--n": 0 }}>
                <div class="vault-head" aria-hidden="true">
                  <span>01</span>
                  <span>Power</span>
                  <span class="vault-state">{power() ? "On" : "Off"}</span>
                </div>
                <Switch aria-label="Main power" checked={power()} onCheckedChange={(on) => setPower(on)} />
              </div>
              <div class="vault-module" data-on={code().length === CODE.length ? "" : undefined} style={{ "--n": 1 }}>
                <div class="vault-head" aria-hidden="true">
                  <span>02</span>
                  <span>Access</span>
                  <span class="vault-state">{code().length === CODE.length ? "Granted" : "Locked"}</span>
                </div>
                <OTPInput aria-label="Access code" maxLength={CODE.length} pattern="digits" value={code()} onValueChange={(value) => setCode(value)}>
                  <OTPInputGroup>
                    <Repeat count={CODE.length}>{(i) => <OTPInputSlot index={i} />}</Repeat>
                  </OTPInputGroup>
                </OTPInput>
              </div>
              <div class="vault-module vault-sync" data-agent-hidden style={{ "--n": 2 }}>
                <div class="vault-head" aria-hidden="true">
                  <span>Sync</span>
                </div>
                <strong>
                  <AnimatedNumber value={sync()} suffix="%" label="Sync" />
                </strong>
              </div>
            </div>
            <Hub />
          </div>
        </div>

        <div class="vault-door" data-side="right">
          <div class="vault-plate">
            <div class="vault-face">
              <header class="vault-bar">
                <button type="button" class="vault-skip" onClick={() => skipIntro()}>
                  Skip intro <kbd>Esc</kbd>
                </button>
              </header>
              <div class="vault-console" data-side="right">
                <div class="vault-module" data-on={pressure() >= 100 ? "" : undefined} style={{ "--n": 3 }}>
                  <div class="vault-head" aria-hidden="true">
                    <span>03</span>
                    <span>Pressure</span>
                    <span class="vault-state">{pressure()} kPa</span>
                  </div>
                  <Slider aria-label="Pressure" thumbLabels={["Pressure"]} value={pressure()} onValueChange={(v) => setPressure(v as number)} />
                </div>
                <div class="vault-module" data-on={mode() === "armed" ? "" : undefined} style={{ "--n": 4 }}>
                  <div class="vault-head" aria-hidden="true">
                    <span>04</span>
                    <span>Mode</span>
                    <span class="vault-state">{mode() === "armed" ? "Armed" : "Safe"}</span>
                  </div>
                  <SegmentedControl aria-label="Mode" size="sm" value={mode()} onValueChange={(next) => next && setMode(next)}>
                    <SegmentedControlItem value="safe">Safe</SegmentedControlItem>
                    <SegmentedControlItem value="armed">Armed</SegmentedControlItem>
                  </SegmentedControl>
                </div>
                <div class="vault-module vault-launch" data-on={launched() ? "" : undefined} style={{ "--n": 5 }}>
                  <div class="vault-head" aria-hidden="true">
                    <span>05</span>
                    <span>Hatch</span>
                    <span class="vault-state">{launched() ? "Open" : armed() ? "Ready" : "Sealed"}</span>
                  </div>
                  <SlideToConfirm label="Slide to open" confirmedLabel="Opening" disabled={!armed()} onConfirm={() => setLaunched(true)} />
                </div>
              </div>
              <Hub />
            </div>
          </div>
          {/* Bolts sit on the right door but reach across the seam, so they are not clipped. */}
          <div class="vault-face vault-face-bolts" aria-hidden="true">
            <div class="vault-hub">
              <Repeat count={BOLTS.length}>
                {(i) => <span class="vault-bolt" data-open={unlocked().includes(i) ? "" : undefined} style={{ "--y": BOLTS[i] }} />}
              </Repeat>
            </div>
          </div>
        </div>

        <div ref={overlay} class="vault-crew" aria-hidden="true" />
      </div>
    </Portal>
  )
}

export { introDone, introWanted, Vault }
