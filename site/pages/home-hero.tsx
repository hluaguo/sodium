import { createSignal, For, onSettled, Show } from "solid-js"
import { FRAMEWORK_INFO, getItem } from "@registry/registry"
import { CATALOG_COMPONENTS, itemHref, orderedBlocks } from "../lib/discovery"
import { createHeroField } from "../lib/home-hero-field"
import { useVisibleMotion } from "../lib/home-feel"
import { framework, setFramework } from "../lib/framework"
import { usePageCommands } from "../lib/commands"
import { copyText } from "../lib/clipboard"
import { notify, notifyUndoable } from "../lib/notify"
import { ArrowRightIcon } from "../lib/icons"
import { CopyIcon } from "../lib/copy"
import { HeroDemoComponent, heroComponents, type HeroDemo } from "./home-hero-components"
import "./home-hero.css"

const spots = [
  [1100, 200],
  [900, 340],
  [1170, 470],
  [1080, 215],
  [890, 360],
  [1160, 470],
] as const
const prompt = () =>
  `Read ${location.origin}/llms.txt. Set up Sodium in this project and add Button, Input and Dialog from the ${framework()} registry.`
const copyPrompt = async () => {
  if (await copyText(prompt())) notify("Copied agent setup prompt")
  else notify("Couldn't copy agent setup prompt", { error: true })
}

type Point = { x: number; y: number }
type Box = Point & { w: number; h: number }
type Task = { at: number; run: () => void }
type Spawn = HeroDemo &
  Box & {
    el?: HTMLDivElement
    start: number
    exit?: number
    phase: "gather" | "develop" | "live" | "exit"
    tasks: Task[]
    played: boolean
  }

const sizes: Record<HeroDemo["name"], readonly [number, number]> = {
  "dynamic-island": [340, 156],
  "split-flap": [332, 124],
  "flip-card": [250, 192],
  "dot-matrix": [160, 188],
  "text-morph": [300, 108],
  "otp-input": [324, 120],
  "animated-number": [256, 140],
  "thinking-indicator": [260, 100],
  "tool-call": [296, 228],
  "run-status": [248, 236],
}
const stageWidth = Math.max(...Object.values(sizes).map(([w]) => w))
const stageHeight = Math.max(...Object.values(sizes).map(([, h]) => h))
const hit = (a: Box, b: Box, pad: number) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad
const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const smooth = (p: number) => p * p * (3 - 2 * p)

export function HomeHero() {
  let root!: HTMLElement
  let canvas!: HTMLCanvasElement
  let stage!: HTMLDivElement
  let mark!: HTMLDivElement
  let field: ReturnType<typeof createHeroField>
  let raf = 0
  let lastFrame = 0
  let time = 0
  let running = false
  let reduced = false
  const narrow = matchMedia("(max-width: 999px), (pointer: coarse)")
  const [compact, setCompact] = createSignal(narrow.matches)
  let user = false
  let index = 0
  let autoCount = 0
  let autoAt = 900
  let lastSpawn = -Infinity
  let lastDraw = -Infinity
  let tasks: Task[] = []
  let all: Spawn[] = []
  let live: Spawn[] = []
  const [items, setItems] = createSignal<Spawn[]>([])
  const current = () => items().at(-1)
  const caption = (item: Spawn) => (
    <a class="hero-caption" href={itemHref(getItem(item.name)!)} data-agent-hidden>
      {item.name} ↗
    </a>
  )

  usePageCommands(() => [
    {
      id: "home-copy-setup",
      label: "Copy agent setup prompt",
      detail: prompt(),
      keywords: ["setup", "install", "copy", "agent"],
      run: () => void copyPrompt(),
    },
    ...(["solid", "react"] as const).map((fw) => ({
      id: `home-framework-${fw}`,
      label: `Switch framework to ${FRAMEWORK_INFO[fw].label}`,
      detail: "Change code and install examples",
      keywords: ["framework", "switch", fw],
      run: () => {
        const previous = framework()
        if (previous === fw) return
        setFramework(fw)
        notifyUndoable(`Code now shows ${FRAMEWORK_INFO[fw].label}`, () => setFramework(previous))
      },
    })),
    {
      id: "home-blocks",
      label: "Jump to blocks",
      detail: "Go to application blocks",
      keywords: ["blocks", "motion", "examples"],
      run: () => document.querySelector(".home-exhibit-section")?.scrollIntoView({ behavior: "instant" }),
    },
  ])

  const bounds = () => {
    const hero = root.getBoundingClientRect()
    const rect = stage.getBoundingClientRect()
    return {
      x: rect.left - hero.left + rect.width / 2,
      y: rect.top - hero.top + rect.height / 2,
      w: rect.width,
      h: rect.height,
    }
  }
  const locate = (item: Spawn, at: Point) => {
    const area = bounds()
    if (narrow.matches) return { x: area.x, y: area.y }
    const dx = (area.w - item.w) / 2
    const dy = (area.h - item.h) / 2
    const target = {
      x: limit(at.x, area.x - dx, area.x + dx),
      y: limit(at.y, area.y - dy, area.y + dy),
    }
    const xs = [target.x]
    const ys = [target.y]
    for (const other of live) {
      const x = (item.w + other.w) / 2 + 24
      const y = (item.h + other.h) / 2 + 24
      xs.push(other.x - x, other.x + x)
      ys.push(other.y - y, other.y + y)
    }
    let best: Point | undefined
    let distance = Infinity
    for (const x of xs) {
      for (const y of ys) {
        if (Math.abs(x - area.x) > dx || Math.abs(y - area.y) > dy) continue
        const box = { x, y, w: item.w, h: item.h }
        if (live.some((other) => hit(box, other, 24))) continue
        const d = Math.hypot(x - at.x, y - at.y)
        if (d < distance) {
          best = { x, y }
          distance = d
        }
      }
    }
    return best
  }
  const refreshCalm = () =>
    queueMicrotask(() => {
      field?.recalm()
      if (reduced) field?.draw(time, 0, true)
    })
  const remove = (item: Spawn) => {
    live = live.filter((other) => other !== item)
    all = all.filter((other) => other !== item)
    item.tasks = []
    setItems([...all])
    refreshCalm()
  }
  const dissolve = (item: Spawn) => {
    live = live.filter((other) => other !== item)
    item.tasks = []
    if (reduced || item.phase === "gather") {
      remove(item)
      return
    }
    item.exit = time
    item.phase = "exit"
    if (item.el) {
      item.el.dataset.spawnPhase = "exit"
      item.el.inert = true
    }
    field?.impulse(item.x, item.y, time, 1.1)
  }
  const position = (item: Spawn, point: Point) => {
    item.x = point.x
    item.y = point.y
    item.el?.style.setProperty("--hero-x", `${point.x}px`)
    item.el?.style.setProperty("--hero-y", `${point.y}px`)
  }
  const summon = (at: Point, source?: Spawn) => {
    if (narrow.matches && live.length) dissolve(live[0]!)
    if (live.length >= 3) dissolve(live.find((item) => item !== source)!)
    const name = heroComponents[index % heroComponents.length]!
    const [w, h] = sizes[name]
    const item: Spawn = {
      name,
      w,
      h,
      x: at.x,
      y: at.y,
      start: time,
      phase: reduced ? "live" : "gather",
      tasks: [],
      played: reduced,
      reduced: () => reduced,
      fieldEffect: (effect) => {
        if (reduced) return
        if (effect === "gather") field?.attract(item.x, item.y, time)
        else field?.impulse(item.x, item.y, time, 1)
      },
      after: (ms, fn) => {
        if (!reduced) item.tasks.push({ at: time + ms, run: fn })
      },
    }
    let point = locate(item, at)
    while (!point && live.some((other) => other !== source)) {
      dissolve(live.find((other) => other !== source)!)
      point = locate(item, at)
    }
    if (!point) return
    index++
    position(item, point)
    live.push(item)
    all.push(item)
    setItems([...all])
    refreshCalm()
    if (!reduced) {
      field?.attract(item.x, item.y, time)
      if (source) field?.impulse(source.x, source.y, time, 0.8)
    }
  }
  const stopAuto = () => {
    user = true
  }
  const nextDemo = () => {
    stopAuto()
    lastSpawn = time
    summon(bounds())
  }
  const nextFrom = (event: MouseEvent, item: Spawn) => {
    if (!event.isTrusted || (event.target as Element).closest("a")) return
    stopAuto()
    item.played = true
    if (narrow.matches || (!reduced && time - lastSpawn < 900) || item.phase !== "live") return
    lastSpawn = time
    live = [...live.filter((other) => other !== item), item]
    const run = () => {
      if (!narrow.matches && live.includes(item)) summon(item, item)
    }
    if (reduced) run()
    else tasks.push({ at: time + 380, run })
  }
  const emptyClick = (event: MouseEvent) => {
    if (!event.isTrusted || (event.target as Element).closest(".home-hero-copy, .hero-spawn, .hero-controls")) return
    if (narrow.matches || (!reduced && time - lastSpawn < 900)) return
    stopAuto()
    lastSpawn = time
    const rect = root.getBoundingClientRect()
    summon({ x: event.clientX - rect.left, y: event.clientY - rect.top })
  }

  const runTasks = (queue: Task[]) => {
    const ready = queue.filter((task) => task.at <= time)
    for (const task of ready) {
      queue.splice(queue.indexOf(task), 1)
      task.run()
    }
  }
  const tick = (now: number) => {
    raf = 0
    if (!running || reduced) return
    const dt = lastFrame ? Math.min(50, now - lastFrame) : 1000 / 60
    lastFrame = now
    time += dt
    runTasks(tasks)
    for (const item of all) {
      const age = time - item.start
      if (item.phase === "exit") {
        const p = limit((time - item.exit!) / 600, 0, 1)
        item.el?.style.setProperty("--r", `${7.4 * (1 - smooth(p))}px`)
        if (p === 1) remove(item)
        continue
      }
      if (item.phase === "gather" && age >= 520) {
        item.phase = "develop"
        if (item.el) item.el.dataset.spawnPhase = "develop"
        field?.impulse(item.x, item.y, time, 1.5)
      }
      if (item.phase === "develop") {
        const p = limit((age - 520) / 800, 0, 1)
        item.el?.style.setProperty("--r", `${7.4 * smooth(p)}px`)
        if (p === 1) {
          item.phase = "live"
          if (item.el) {
            item.el.dataset.spawnPhase = "live"
            item.el.inert = false
          }
        }
      }
      if (item.phase === "live" && age >= 1570 && !item.played) {
        item.played = true
        item.play?.()
      }
      runTasks(item.tasks)
    }
    if (!user && autoCount < spots.length && time >= autoAt) {
      const [x, y] = spots[autoCount++]!
      summon({ x: (x / 1440) * root.clientWidth, y: (y / 820) * root.clientHeight })
      autoAt = time + 4200
    }
    if (time - lastDraw >= 28) {
      field?.draw(time, lastDraw === -Infinity ? dt : Math.min(50, time - lastDraw))
      lastDraw = time
    }
    raf = requestAnimationFrame(tick)
  }

  useVisibleMotion(
    () => root,
    (active) => {
      running = active
      lastFrame = 0
      lastDraw = -Infinity
      if (active && !raf) raf = requestAnimationFrame(tick)
      if (!active) {
        cancelAnimationFrame(raf)
        raf = 0
        field?.clearPointer()
      }
    },
  )

  onSettled(() => {
    field = createHeroField(root, canvas, mark)
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const dark = matchMedia("(prefers-color-scheme: dark)")
    reduced = motion.matches
    let disposed = false
    const rebuild = () => {
      if (disposed) return
      root.dataset.compact = String(narrow.matches)
      setCompact(narrow.matches)
      if (narrow.matches) for (const item of live.slice(0, -1)) remove(item)
      field?.build()
      const previous = [...live]
      live = []
      for (const item of previous) {
        const point = locate(item, item)
        if (point) {
          position(item, point)
          live.push(item)
        } else remove(item)
      }
      field?.recalm()
      field?.draw(time, 0, reduced)
    }
    const recolor = () => {
      field?.readStyle()
      field?.draw(time, 0, reduced)
    }
    const onMotion = () => {
      reduced = motion.matches
      if (reduced) {
        user = true
        tasks = []
        for (const item of all) {
          if (item.phase === "exit") remove(item)
          else {
            item.phase = "live"
            item.played = true
            item.tasks = []
            if (item.el) {
              item.el.dataset.spawnPhase = "live"
              item.el.inert = false
            }
          }
        }
        if (!live.length) summon(bounds())
      }
      recolor()
    }
    const onPointer = (event: PointerEvent) => {
      if (!reduced && running) field?.pointer(event, time)
    }
    const clear = () => field?.clearPointer()
    const reposition = () => field?.position()
    rebuild()
    if (reduced) onMotion()
    const resize = new ResizeObserver(rebuild)
    resize.observe(root)
    resize.observe(stage)
    resize.observe(mark)
    const theme = new MutationObserver(recolor)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] })
    void document.fonts.ready.then(rebuild)
    motion.addEventListener("change", onMotion)
    narrow.addEventListener("change", rebuild)
    dark.addEventListener("change", recolor)
    window.addEventListener("scroll", reposition, { passive: true })
    root.addEventListener("pointermove", onPointer, { passive: true })
    root.addEventListener("pointerleave", clear)
    root.addEventListener("pointercancel", clear)
    return () => {
      disposed = true
      running = false
      cancelAnimationFrame(raf)
      resize.disconnect()
      theme.disconnect()
      motion.removeEventListener("change", onMotion)
      narrow.removeEventListener("change", rebuild)
      dark.removeEventListener("change", recolor)
      window.removeEventListener("scroll", reposition)
      root.removeEventListener("pointermove", onPointer)
      root.removeEventListener("pointerleave", clear)
      root.removeEventListener("pointercancel", clear)
    }
  })

  return (
    <section
      class="home-hero"
      aria-labelledby="home-title"
      ref={root}
      onClick={emptyClick}
      style={{ "--hero-stage-width": `${stageWidth}px`, "--hero-stage-height": `${stageHeight}px` }}
    >
      <canvas class="hero-field" ref={canvas} aria-hidden="true" />
      <div class="home-hero-copy" data-calm data-agent-hidden>
        <h1 id="home-title" class="home-title">
          <span>UI components </span>
          <span>for humans </span>
          <span>&amp; agents</span>
        </h1>
        <div class="home-actions">
          <a
            class="home-cta"
            href="/components"
            aria-label={`Explore ${CATALOG_COMPONENTS.length} components for ${FRAMEWORK_INFO[framework()].label}`}
          >
            {CATALOG_COMPONENTS.length} components <ArrowRightIcon />
          </a>
          <a
            class="home-pill"
            href="/blocks"
            aria-label={`Explore ${orderedBlocks.length} blocks and motion effects for ${FRAMEWORK_INFO[framework()].label}`}
          >
            {orderedBlocks.length} blocks &amp; motion <ArrowRightIcon />
          </a>
        </div>
        <div class="hero-agent-line">
          <span>Let your agent set it up</span>
          <button
            type="button"
            class="hero-copy-prompt"
            aria-label="Copy agent setup prompt"
            onClick={() => void copyPrompt()}
          >
            <span class="hero-prompt-preview">
              Read {location.host}/llms.txt<span> and set up Sodium</span>
            </span>
            <span class="hero-prompt-short">Copy agent setup prompt</span>
            <CopyIcon />
          </button>
        </div>
      </div>
      <div class="hero-playground" onFocusIn={stopAuto}>
        <div class="hero-controls" data-calm data-agent-hidden>
          <Show when={compact() && current()} keyed>
            {caption}
          </Show>
          <button type="button" class="hero-next" onClick={nextDemo}>
            Next demo <ArrowRightIcon />
          </button>
        </div>
        <div class="hero-stage" ref={stage}>
          <For each={items()}>
            {(item) => (
              <div
                class="hero-spawn"
                data-component={item.name}
                data-spawn-phase={item.phase}
                data-calm
                ref={(el) => {
                  item.el = el
                }}
                inert={item.phase !== "live"}
                style={{
                  "--hero-x": `${item.x}px`,
                  "--hero-y": `${item.y}px`,
                  width: `${item.w}px`,
                  "--hero-height": `${item.h}px`,
                  "--r": item.phase === "live" ? "7.4px" : "0px",
                }}
                onPointerDown={stopAuto}
                onFocusIn={() => {
                  item.played = true
                }}
                onClick={(event) => nextFrom(event, item)}
              >
                <HeroDemoComponent demo={item} />
                <Show when={!compact()}>{caption(item)}</Show>
              </div>
            )}
          </For>
        </div>
      </div>
      <div class="hero-wordmark-region" ref={mark} aria-hidden="true" />
    </section>
  )
}
