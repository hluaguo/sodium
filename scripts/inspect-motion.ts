/**
 * Inspect any Sodium registry item's visual craft and start/end animations.
 *
 * Usage:
 *   pnpm inspect --list                     List all registry items by category
 *   pnpm inspect <name>                     Record video, enter/exit filmstrips, theme matrix & telemetry
 *   pnpm inspect <name> --rate 0.5          Slow animations during capture (e.g. 0.5, 0.25)
 *   pnpm inspect <name> --theme dark        Primary capture theme: light (default) or dark
 *   pnpm inspect <name> --live              Open interactive browser with slow-motion HUD (1x..0.1x)
 *   pnpm inspect <name> --open              Open generated HTML report in your default browser
 *   pnpm inspect <name> --build             Force rebuild of docs site before running
 */
import { execFileSync, spawn } from "node:child_process"
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs"
import type { AddressInfo } from "node:net"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, type CDPSession, type Page } from "playwright-core"
import { preview } from "vite"
import { CATEGORIES, components, type RegistryItem } from "../sodium/registry/registry.ts"

const root = fileURLToPath(new URL("..", import.meta.url))
if (process.platform === "linux" && (!process.env.TMPDIR || process.env.TMPDIR.length > 40)) {
  process.env.TMPDIR = "/tmp"
}

type Args = {
  query?: string
  list: boolean
  live: boolean
  open: boolean
  build: boolean
  rate: number
  theme: "light" | "dark"
  frames: number
}

function parseArgs(argv: string[]): Args {
  const args: Args = { list: false, live: false, open: false, build: false, rate: 1, theme: "light", frames: 12 }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--list" || a === "-l") args.list = true
    else if (a === "--live" || a === "--headed") args.live = true
    else if (a === "--open" || a === "-o") args.open = true
    else if (a === "--build") args.build = true
    else if (a === "--rate" && argv[i + 1]) args.rate = Math.max(0.05, Math.min(4, Number(argv[++i]) || 1))
    else if (a === "--theme" && (argv[i + 1] === "dark" || argv[i + 1] === "light"))
      args.theme = argv[++i] as "light" | "dark"
    else if (a === "--frames" && argv[i + 1]) args.frames = Math.max(4, Math.min(30, Number(argv[++i]) || 12))
    else if (a === "--help" || a === "-h") {
      printUsage()
      process.exit(0)
    } else if (!a.startsWith("-") && !args.query) {
      args.query = a
    }
  }
  return args
}

function printUsage() {
  console.log(`Sodium Motion Inspector

Usage:
  pnpm inspect --list                     List all ${components.length} registry items
  pnpm inspect <name>                     Capture video, start/end filmstrips, themes & telemetry
  pnpm inspect <name> --rate 0.5          Record animations at custom playback speed (0.1–2)
  pnpm inspect <name> --theme dark        Capture primary video & filmstrips in dark theme
  pnpm inspect <name> --live              Launch interactive Chromium with slow-motion HUD
  pnpm inspect <name> --open              Open the generated HTML report in your browser
  pnpm inspect <name> --build             Rebuild site dist/ before inspecting`)
}

function printList() {
  for (const cat of CATEGORIES) {
    const items = components.filter((c) => c.category === cat)
    if (!items.length) continue
    console.log(`\n${cat} (${items.length})`)
    console.log("  " + items.map((i) => i.name).join(", "))
  }
  console.log(`\nTotal: ${components.length} components & blocks`)
}

function resolveItem(query: string): RegistryItem {
  const q = query.trim().toLowerCase()
  const exact = components.find((c) => c.name === q)
  if (exact) return exact
  const matches = components.filter((c) => c.name.includes(q) || c.title.toLowerCase().includes(q))
  if (matches.length === 1) return matches[0]
  if (matches.length > 1) {
    console.error(`Multiple registry items match "${query}":`)
    for (const m of matches) console.error(`  - ${m.name} (${m.category})`)
    process.exit(1)
  }
  console.error(`Unknown registry item "${query}". Run "pnpm inspect --list" to see all items.`)
  process.exit(1)
}

function ensureBuilt(force: boolean) {
  if (!force && existsSync(join(root, "dist", "index.html"))) return
  console.log("Building docs site...")
  execFileSync("pnpm", ["build"], { cwd: root, stdio: "inherit" })
}

type AnimRecord = {
  phase: string
  target: string
  kind: string
  name: string
  duration: string
  delay: string
  easing: string
  compositorOnly: boolean
}

type Step = { ref: string; action: string; args?: unknown[] }
type FrameInfo = { file: string; timeMs: number }

async function readSteps(page: Page): Promise<Step[]> {
  try {
    const raw = await page.locator("#agent-steps").inputValue({ timeout: 2000 })
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function setPlaybackRate(cdp: CDPSession, rate: number) {
  await cdp.send("Animation.setPlaybackRate", { playbackRate: rate })
}

async function installTelemetry(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as {
      __sdAnims?: {
        phase: string
        list: Map<
          string,
          {
            phase: string
            target: string
            kind: string
            name: string
            duration: string
            delay: string
            easing: string
            compositorOnly: boolean
          }
        >
      }
    }
    const compositor = new Set(["transform", "translate", "scale", "rotate", "opacity", "clip-path", "offset-distance"])
    const describeTarget = (el: Element | null) => {
      if (!el) return "unknown"
      const slot = el.getAttribute("data-slot")
      if (slot) return `[data-slot="${slot}"]`
      const sd = [...el.attributes].find((a) => a.name.startsWith("data-sd-") || a.name.startsWith("data-"))
      if (sd) return `${el.tagName.toLowerCase()}[${sd.name}]`
      return el.tagName.toLowerCase()
    }
    const store = { phase: "idle", list: new Map<string, any>() }
    w.__sdAnims = store

    const collect = () => {
      const stage = document.querySelector(".stage-demo")
      if (!stage) return
      for (const anim of document.getAnimations()) {
        const eff = anim.effect as KeyframeEffect | null
        const targetEl = eff?.target instanceof Element ? eff.target : null
        if (!targetEl || (!stage.contains(targetEl) && !targetEl.closest("[data-slot]"))) continue
        if (targetEl.closest("[data-agent-hidden]")) continue
        const timing = eff?.getTiming()
        const isTransition = typeof CSSTransition !== "undefined" && anim instanceof CSSTransition
        const isCssAnim = typeof CSSAnimation !== "undefined" && anim instanceof CSSAnimation
        const kind = isTransition ? "CSS transition" : isCssAnim ? "CSS animation" : "WAAPI"
        const name = isTransition
          ? anim.transitionProperty
          : isCssAnim
            ? anim.animationName
            : (
                eff
                  ?.getKeyframes()
                  .flatMap((k) => Object.keys(k))
                  .filter((k) => !["offset", "computedOffset", "easing", "composite"].includes(k)) ?? ["waapi"]
              ).join(", ")
        const props = name
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
        const compositorOnly = isCssAnim ? true : props.every((p) => compositor.has(p) || p === "all" || p === "waapi")
        const duration =
          typeof timing?.duration === "number" ? `${Math.round(timing.duration)}ms` : String(timing?.duration ?? "auto")
        const delay = timing?.delay ? `${Math.round(timing.delay)}ms` : "0ms"
        const easing = timing?.easing ?? "linear"
        const target = describeTarget(targetEl)
        const key = `${store.phase}|${target}|${kind}|${name}|${duration}`
        store.list.set(key, { phase: store.phase, target, kind, name, duration, delay, easing, compositorOnly })
      }
      requestAnimationFrame(collect)
    }
    requestAnimationFrame(collect)
  })
}

async function triggerFallbackInteraction(page: Page, reverse = false) {
  const stage = page.locator(".stage-demo")
  if (reverse) {
    const reset = page.getByRole("button", { name: "Reset demo", exact: true })
    if (await reset.count()) {
      await reset.click()
      return "Reset demo"
    }
    await page.keyboard.press("Escape")
    return "Escape"
  }
  const btn = stage.locator('button:not([disabled]):not([aria-disabled="true"])').first()
  if (await btn.count()) {
    await btn.click()
    return `Click ${(await btn.innerText()).trim() || "button"}`
  }
  const input = stage.locator("input, textarea").first()
  if (await input.count()) {
    await input.focus()
    return "Focus input"
  }
  return "No trigger"
}

async function runSteps(page: Page, steps: Step[], stepPauseMs: number) {
  if (!steps.length) {
    await triggerFallbackInteraction(page, false)
    return
  }
  for (const step of steps) {
    await page.evaluate((s) => window.sodiumAgent?.act({ steps: [s] }), step)
    if (stepPauseMs > 0) await page.waitForTimeout(stepPauseMs)
  }
}

async function runReverse(page: Page, steps: Step[]) {
  const reset = page.getByRole("button", { name: "Reset demo", exact: true })
  if (await reset.count()) {
    await reset.click()
    return "Reset demo"
  }
  // Try reversing simple boolean steps (setOpen/setPressed/setChecked) or Escape
  const last = steps.at(-1)
  if (
    last &&
    (last.action === "setOpen" || last.action === "setPressed" || last.action === "setChecked") &&
    typeof last.args?.[0] === "boolean"
  ) {
    const flipped = { ...last, args: [!last.args[0]] }
    await page.evaluate((s) => window.sodiumAgent?.act({ steps: [s] }), flipped)
    return `${last.action}(${!last.args[0]})`
  }
  await page.keyboard.press("Escape")
  // Also try clicking a secondary/first button like Cancel or first option to show return motion
  const cancel = page
    .locator(".stage-demo")
    .getByRole("button", { name: /cancel|close|reset|collapse|previous/i })
    .first()
  if (await cancel.count()) {
    await cancel.click().catch(() => {})
    return `Click ${(await cancel.innerText()).trim()}`
  }
  if (steps.length > 1) {
    await page.evaluate((s) => window.sodiumAgent?.act({ steps: [s] }), steps[0])
    return `Return to ${steps[0].ref}`
  }
  return "Escape"
}

async function captureFilmstrip(
  page: Page,
  outDir: string,
  prefix: string,
  count: number,
  windowMs: number,
  action: () => Promise<void>,
): Promise<FrameInfo[]> {
  const stage = page.locator(".stage-demo")
  const frames: FrameInfo[] = []
  const start = Date.now()

  // Frame 0 right before triggering
  const f0 = `${prefix}-00.png`
  await stage.screenshot({ path: join(outDir, f0) })
  frames.push({ file: f0, timeMs: 0 })

  const actionPromise = action()
  const interval = Math.max(30, Math.round(windowMs / Math.max(1, count - 1)))

  for (let i = 1; i < count; i++) {
    await page.waitForTimeout(interval)
    const file = `${prefix}-${String(i).padStart(2, "0")}.png`
    await stage.screenshot({ path: join(outDir, file) })
    frames.push({ file, timeMs: Date.now() - start })
  }
  await actionPromise
  return frames
}

async function runLiveMode(base: string, item: RegistryItem, initialRate: number, initialTheme: "light" | "dark") {
  const url = `${base}/${item.block ? "blocks" : "components"}/${item.name}`
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
    headless: false,
    args: ["--window-size=1360,920"],
  })
  const context = await browser.newContext({ viewport: null, reducedMotion: "no-preference" })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send("Animation.enable")
  await setPlaybackRate(cdp, initialRate)

  let currentRate = initialRate
  let reduced = false
  let theme = initialTheme

  await page.exposeFunction("__sdSetRate", async (rate: number) => {
    currentRate = rate
    await setPlaybackRate(cdp, rate)
  })
  await page.exposeFunction("__sdToggleReduced", async () => {
    reduced = !reduced
    await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" })
    return reduced
  })
  await page.exposeFunction("__sdPlaySteps", async () => {
    const steps = await readSteps(page)
    await runSteps(page, steps, Math.round(450 / Math.max(0.2, currentRate)))
  })
  await page.exposeFunction("__sdReverseSteps", async () => {
    const steps = await readSteps(page)
    await runReverse(page, steps)
  })

  await page.goto(url, { waitUntil: "domcontentloaded" })
  await page.locator(".stage-demo [data-slot]").first().waitFor({ state: "attached" })
  await page.evaluate((t) => {
    document.documentElement.dataset.theme = t
  }, theme)

  // Inject unobtrusive floating Motion HUD (hidden from agent bridge)
  await page.evaluate(
    (opts) => {
      const hud = document.createElement("div")
      hud.id = "sd-motion-hud"
      hud.setAttribute("data-agent-hidden", "")
      hud.style.cssText = [
        "position:fixed",
        "right:16px",
        "bottom:16px",
        "z-index:999999",
        "display:grid",
        "gap:8px",
        "padding:12px",
        "border-radius:14px",
        "background:var(--sd-surface, #fff)",
        "color:var(--sd-fg, #181818)",
        "border:1px solid var(--sd-border, #e5e5e5)",
        "box-shadow:0 12px 32px rgba(0,0,0,0.16)",
        "font:500 12px/1.4 var(--sd-font, system-ui, sans-serif)",
        "min-width:250px",
      ].join(";")

      const mkBtn = (label: string, onClick: () => void, active = false) => {
        const b = document.createElement("button")
        b.type = "button"
        b.textContent = label
        b.style.cssText = `padding:4px 8px;border-radius:8px;border:1px solid var(--sd-border,#ddd);background:${active ? "var(--sd-primary,#181818)" : "var(--sd-muted,#f5f5f5)"};color:${active ? "var(--sd-primary-fg,#fff)" : "var(--sd-fg,#181818)"};font:inherit;cursor:pointer;`
        b.onclick = onClick
        return b
      }

      const head = document.createElement("div")
      head.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;"
      head.innerHTML = `<strong>Motion HUD · ${opts.name}</strong><span id="sd-hud-count" style="font-family:var(--sd-font-mono,monospace);color:var(--sd-muted-fg,#666)">0 active</span>`
      hud.appendChild(head)

      const speeds = document.createElement("div")
      speeds.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;"
      const rateBtns: HTMLButtonElement[] = []
      for (const r of [1, 0.5, 0.25, 0.1]) {
        const b = mkBtn(
          `${r}×`,
          () => {
            ;(window as any).__sdSetRate(r)
            rateBtns.forEach((btn) => {
              const isMe = btn === b
              btn.style.background = isMe ? "var(--sd-primary,#181818)" : "var(--sd-muted,#f5f5f5)"
              btn.style.color = isMe ? "var(--sd-primary-fg,#fff)" : "var(--sd-fg,#181818)"
            })
          },
          r === opts.rate,
        )
        rateBtns.push(b)
        speeds.appendChild(b)
      }
      hud.appendChild(speeds)

      const actions = document.createElement("div")
      actions.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;"
      actions.appendChild(mkBtn("Play steps", () => (window as any).__sdPlaySteps()))
      actions.appendChild(mkBtn("Reverse / Reset", () => (window as any).__sdReverseSteps()))
      const themeBtn = mkBtn("Theme", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark"
        document.documentElement.dataset.theme = next
      })
      actions.appendChild(themeBtn)
      const rmBtn = mkBtn("Reduced: off", async () => {
        const on = await (window as any).__sdToggleReduced()
        rmBtn.textContent = on ? "Reduced: on" : "Reduced: off"
      })
      actions.appendChild(rmBtn)
      hud.appendChild(actions)

      document.body.appendChild(hud)
      const countEl = hud.querySelector("#sd-hud-count")!
      const tick = () => {
        const running = document.getAnimations().filter((a) => a.playState === "running").length
        countEl.textContent = `${running} active`
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    },
    { name: item.name, rate: initialRate },
  )

  console.log(`\nLive Motion Inspector open for "${item.name}" (${url})`)
  console.log(
    "Use the bottom-right Motion HUD to switch speed (1× / 0.5× / 0.25× / 0.1×), play steps, reverse, or toggle theme/reduced-motion.",
  )
  console.log("Close the browser window or press Ctrl+C to exit.\n")

  await new Promise<void>((resolve) => {
    browser.on("disconnected", () => resolve())
    process.once("SIGINT", () => {
      void browser.close().finally(() => resolve())
    })
  })
}

function buildHtml(data: {
  item: RegistryItem
  rate: number
  theme: "light" | "dark"
  steps: Step[]
  reverseLabel: string
  enterFrames: FrameInfo[]
  exitFrames: FrameInfo[]
  hasVideo: boolean
  telemetry: AnimRecord[]
}) {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  const json = JSON.stringify({ enter: data.enterFrames, exit: data.exitFrames })
  const rows = data.telemetry.length
    ? data.telemetry
        .map(
          (r) => `<tr>
          <td><span class="pill">${esc(r.phase)}</span></td>
          <td><code>${esc(r.target)}</code></td>
          <td>${esc(r.kind)}</td>
          <td><code>${esc(r.name)}</code></td>
          <td class="mono">${esc(r.duration)}</td>
          <td class="mono">${esc(r.delay)}</td>
          <td class="mono">${esc(r.easing)}</td>
          <td><span class="pill ${r.compositorOnly ? "ok" : "warn"}">${r.compositorOnly ? "Compositor" : "Layout"}</span></td>
        </tr>`,
        )
        .join("")
    : `<tr><td colspan="8" class="muted">No timed animations captured during automated trigger (try <code>pnpm inspect ${esc(data.item.name)} --live</code> for pointer/drag interactions).</td></tr>`

  return `<!doctype html>
<html lang="en" data-theme="${data.theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Motion Inspector · ${esc(data.item.title)}</title>
<style>
  :root {
    --bg: #ffffff; --fg: #181818; --muted: #f4f4f4; --muted-fg: #666666; --border: #e5e5e5; --surface: #ffffff;
    --primary: #181818; --primary-fg: #ffffff; --ok: #1b8a4b; --warn: #c4322b;
    --font: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif;
    --mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  :root[data-theme="dark"] {
    --bg: #111111; --fg: #f5f5f5; --muted: #1e1e1e; --muted-fg: #9a9a9a; --border: #2a2a2a; --surface: #161616;
    --primary: #f5f5f5; --primary-fg: #141414;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 400 14px/1.5 var(--font); padding: 24px; }
  .wrap { max-width: 1120px; margin: 0 auto; display: grid; gap: 28px; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 16px; }
  h1 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
  h2 { margin: 0 0 12px; font-size: 16px; letter-spacing: -0.01em; display: flex; align-items: center; gap: 8px; }
  .muted { color: var(--muted-fg); }
  .mono { font-family: var(--mono); font-variant-numeric: tabular-nums; font-size: 12px; }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  button {
    font: 500 12px/1 var(--font); padding: 7px 12px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--surface); color: var(--fg); cursor: pointer;
  }
  button[data-active="true"] { background: var(--primary); color: var(--primary-fg); border-color: var(--primary); }
  .card { border: 1px solid var(--border); border-radius: 16px; padding: 16px; background: var(--surface); display: grid; gap: 14px; }
  .video-box { background: var(--muted); border-radius: 12px; overflow: hidden; display: grid; place-items: center; }
  video { width: 100%; max-height: 540px; display: block; background: var(--bg); }
  .scrubber-stage { background: var(--muted); border-radius: 12px; padding: 16px; display: grid; place-items: center; min-height: 220px; }
  .scrubber-stage img { max-width: 100%; max-height: 440px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); }
  .scrubber-bar { display: flex; align-items: center; gap: 12px; }
  .scrubber-bar input[type="range"] { flex: 1; accent-color: var(--primary); }
  .thumbs { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
  .thumb {
    border: 1px solid var(--border); border-radius: 10px; padding: 6px; background: var(--surface);
    display: grid; gap: 4px; cursor: pointer; text-align: left;
  }
  .thumb[data-active="true"] { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
  .thumb img { width: 100%; aspect-ratio: 16 / 10; object-fit: contain; background: var(--muted); border-radius: 6px; }
  .matrix { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; }
  .matrix figure { margin: 0; border: 1px solid var(--border); border-radius: 12px; padding: 10px; display: grid; gap: 8px; background: var(--muted); }
  .matrix img { width: 100%; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); }
  .matrix figcaption { font: 500 12px/1.3 var(--mono); color: var(--muted-fg); }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted-fg); }
  code { font-family: var(--mono); font-size: 12px; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font: 500 11px/1.4 var(--mono); background: var(--muted); }
  .pill.ok { color: var(--ok); }
  .pill.warn { color: var(--warn); }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${esc(data.item.title)} <span class="mono muted">${esc(data.item.name)} · ${esc(data.item.category)}</span></h1>
      <div class="muted">${esc(data.item.description)}</div>
    </div>
    <div class="controls">
      <button id="toggle-theme" type="button">Toggle Light / Dark</button>
      <span class="pill">Capture rate: ${data.rate}×</span>
      <span class="pill">${data.steps.length} agent step${data.steps.length === 1 ? "" : "s"}</span>
    </div>
  </header>

  ${
    data.hasVideo
      ? `<section class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
      <h2 style="margin:0;">Full Start &rarr; End Recording</h2>
      <div class="controls" id="video-speeds">
        <button type="button" data-speed="1" data-active="true">1×</button>
        <button type="button" data-speed="0.5">0.5×</button>
        <button type="button" data-speed="0.25">0.25×</button>
        <button type="button" data-speed="0.1">0.1×</button>
      </div>
    </div>
    <div class="video-box">
      <video id="video" src="./recording.webm" controls loop autoplay muted playsinline></video>
    </div>
  </section>`
      : ""
  }

  <section class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
      <h2 style="margin:0;">Frame-by-Frame Filmstrip <span class="mono muted">(Use &larr; / &rarr; keys to scrub)</span></h2>
      <div class="controls" id="phase-tabs">
        <button type="button" data-phase="enter" data-active="true">Start / Enter (${data.enterFrames.length}f)</button>
        <button type="button" data-phase="exit">End / Reverse (${data.exitFrames.length}f · ${esc(data.reverseLabel)})</button>
      </div>
    </div>
    <div class="scrubber-stage"><img id="stage-img" alt="Selected animation frame" /></div>
    <div class="scrubber-bar">
      <button id="prev-frame" type="button">&larr; Prev</button>
      <input id="frame-slider" type="range" min="0" max="0" value="0" />
      <button id="next-frame" type="button">Next &rarr;</button>
      <span id="frame-label" class="mono muted"></span>
    </div>
    <div class="thumbs" id="thumbs"></div>
  </section>

  <section class="card">
    <h2>Visual Matrix (Light / Dark / Mobile 390px)</h2>
    <div class="matrix">
      <figure><img src="./desktop-light.png" alt="Desktop light" /><figcaption>Desktop 1280px · Light</figcaption></figure>
      <figure><img src="./desktop-dark.png" alt="Desktop dark" /><figcaption>Desktop 1280px · Dark</figcaption></figure>
      <figure><img src="./mobile-light.png" alt="Mobile light" /><figcaption>Mobile 390px · Light</figcaption></figure>
    </div>
  </section>

  <section class="card">
    <h2>Captured Animations &amp; Transitions (${data.telemetry.length})</h2>
    <div style="overflow:auto;">
      <table>
        <thead><tr><th>Phase</th><th>Target</th><th>Kind</th><th>Property / Name</th><th>Duration</th><th>Delay</th><th>Easing</th><th>Pipeline</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>
</div>
<script>
  const DATA = ${json};
  let phase = "enter";
  let idx = 0;
  const img = document.getElementById("stage-img");
  const slider = document.getElementById("frame-slider");
  const label = document.getElementById("frame-label");
  const thumbs = document.getElementById("thumbs");

  function render() {
    const frames = DATA[phase] || [];
    if (!frames.length) return;
    idx = Math.max(0, Math.min(frames.length - 1, idx));
    const cur = frames[idx];
    img.src = "./" + cur.file;
    slider.max = String(frames.length - 1);
    slider.value = String(idx);
    label.textContent = \`Frame \${idx + 1}/\${frames.length} · +\${cur.timeMs}ms\`;
    thumbs.innerHTML = "";
    frames.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "thumb";
      b.dataset.active = String(i === idx);
      b.innerHTML = \`<img src="./\${f.file}" alt="Frame \${i + 1}" /><span class="mono muted">#\${String(i + 1).padStart(2, "0")} · +\${f.timeMs}ms</span>\`;
      b.onclick = () => { idx = i; render(); };
      thumbs.appendChild(b);
    });
  }

  document.querySelectorAll("#phase-tabs button").forEach((b) => {
    b.onclick = () => {
      phase = b.dataset.phase;
      idx = 0;
      document.querySelectorAll("#phase-tabs button").forEach((x) => x.dataset.active = String(x === b));
      render();
    };
  });
  slider.oninput = () => { idx = Number(slider.value); render(); };
  document.getElementById("prev-frame").onclick = () => { idx--; render(); };
  document.getElementById("next-frame").onclick = () => { idx++; render(); };
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { idx--; render(); }
    if (e.key === "ArrowRight") { idx++; render(); }
  });
  const video = document.getElementById("video");
  document.querySelectorAll("#video-speeds button").forEach((b) => {
    b.onclick = () => {
      if (video) video.playbackRate = Number(b.dataset.speed);
      document.querySelectorAll("#video-speeds button").forEach((x) => x.dataset.active = String(x === b));
    };
  });
  document.getElementById("toggle-theme").onclick = () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  };
  render();
</script>
</body>
</html>
`
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.list) {
    printList()
    return
  }
  if (!args.query) {
    printUsage()
    process.exit(1)
  }

  const item = resolveItem(args.query)
  ensureBuilt(args.build)

  const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
  const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`

  try {
    if (args.live) {
      await runLiveMode(base, item, args.rate, args.theme)
      return
    }

    const outDir = join(root, "tests", "results", "inspect", item.name)
    rmSync(outDir, { recursive: true, force: true })
    mkdirSync(outDir, { recursive: true })

    const url = `${base}/${item.block ? "blocks" : "components"}/${item.name}`
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
      headless: true,
    })

    try {
      // 1. Filmstrips + telemetry + theme matrix
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "no-preference",
      })
      const page = await context.newPage()
      const cdp = await context.newCDPSession(page)
      await cdp.send("Animation.enable")
      await setPlaybackRate(cdp, args.rate)

      await page.goto(url, { waitUntil: "domcontentloaded" })
      await page.locator(".stage-demo [data-slot]").first().waitFor({ state: "attached" })
      await page.evaluate((t) => {
        document.documentElement.dataset.theme = t
      }, args.theme)
      await page.waitForFunction(() => document.fonts.status === "loaded")
      await page.waitForTimeout(150)

      // Theme + responsive snapshots first (clean resting state)
      await page.evaluate(() => {
        document.documentElement.dataset.theme = "light"
      })
      await page
        .locator(".stage-demo")
        .screenshot({ path: join(outDir, "desktop-light.png"), style: ".topbar { position: static !important; }" })
      await page.evaluate(() => {
        document.documentElement.dataset.theme = "dark"
      })
      await page
        .locator(".stage-demo")
        .screenshot({ path: join(outDir, "desktop-dark.png"), style: ".topbar { position: static !important; }" })
      await page.setViewportSize({ width: 390, height: 844 })
      await page.evaluate(() => {
        document.documentElement.dataset.theme = "light"
      })
      await page
        .locator(".stage-demo")
        .screenshot({ path: join(outDir, "mobile-light.png"), style: ".topbar { position: static !important; }" })

      // Restore primary viewport & theme
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.evaluate((t) => {
        document.documentElement.dataset.theme = t
      }, args.theme)
      await page.waitForTimeout(100)

      const steps = await readSteps(page)
      await installTelemetry(page)

      const windowMs = Math.round(650 / Math.max(0.2, args.rate))
      await page.evaluate(() => {
        ;(window as any).__sdAnims.phase = "enter"
      })
      const enterFrames = await captureFilmstrip(page, outDir, "enter", args.frames, windowMs, async () => {
        await runSteps(page, steps, Math.round(120 / Math.max(0.25, args.rate)))
      })
      await page.waitForTimeout(Math.round(350 / Math.max(0.25, args.rate)))

      await page.evaluate(() => {
        ;(window as any).__sdAnims.phase = "exit"
      })
      let reverseLabel = "Reset"
      const exitFrames = await captureFilmstrip(page, outDir, "exit", args.frames, windowMs, async () => {
        reverseLabel = await runReverse(page, steps)
      })
      await page.waitForTimeout(Math.round(250 / Math.max(0.25, args.rate)))

      const telemetry: AnimRecord[] = await page.evaluate(() => {
        const list = (window as any).__sdAnims?.list as Map<string, AnimRecord> | undefined
        return list ? [...list.values()] : []
      })
      await context.close()

      // 2. Clean focused WebM video recording
      const videoCtx = await browser.newContext({
        viewport: { width: 960, height: 640 },
        reducedMotion: "no-preference",
        recordVideo: { dir: outDir, size: { width: 960, height: 640 } },
      })
      const vPage = await videoCtx.newPage()
      const vCdp = await videoCtx.newCDPSession(vPage)
      await vCdp.send("Animation.enable")
      await setPlaybackRate(vCdp, args.rate)
      await vPage.goto(url, { waitUntil: "domcontentloaded" })
      await vPage.locator(".stage-demo [data-slot]").first().waitFor({ state: "attached" })
      await vPage.evaluate((t) => {
        document.documentElement.dataset.theme = t
      }, args.theme)
      await vPage.addStyleTag({
        content: `.topbar, .sidebar, .doc-head, .inspector, .playground-code, .agent-panel, #example, .api-section, .doc > h2, .doc > p, .doc > table, .doc > ul, .site-footer { display: none !important; }
          .shell, .content, .doc, .stage { max-width: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; }
          body { display: grid !important; place-items: center !important; min-height: 100vh !important; padding: 24px !important; }`,
      })
      await vPage.waitForFunction(() => document.fonts.status === "loaded")
      await vPage.waitForTimeout(450)
      await runSteps(vPage, steps, Math.round(500 / Math.max(0.25, args.rate)))
      await vPage.waitForTimeout(Math.round(700 / Math.max(0.25, args.rate)))
      await runReverse(vPage, steps)
      await vPage.waitForTimeout(Math.round(700 / Math.max(0.25, args.rate)))
      const videoPath = await vPage.video()?.path()
      await videoCtx.close()

      let hasVideo = false
      if (videoPath && existsSync(videoPath)) {
        renameSync(videoPath, join(outDir, "recording.webm"))
        hasVideo = true
      }

      const reportPath = join(outDir, "index.html")
      writeFileSync(
        reportPath,
        buildHtml({
          item,
          rate: args.rate,
          theme: args.theme,
          steps,
          reverseLabel,
          enterFrames,
          exitFrames,
          hasVideo,
          telemetry,
        }),
      )

      console.log(`\n✓ Motion report ready for "${item.name}" (${item.category})`)
      console.log(`  Report:    ${reportPath}`)
      if (hasVideo) console.log(`  Video:     ${join(outDir, "recording.webm")}`)
      console.log(`  Frames:    ${enterFrames.length} enter + ${exitFrames.length} exit`)
      console.log(`  Telemetry: ${telemetry.length} captured animation/transition records`)
      console.log(
        `\nTip: run "pnpm inspect ${item.name} --live" for interactive slow-motion (1× / 0.5× / 0.25× / 0.1×).`,
      )

      if (args.open) {
        const opener = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open"
        const openerArgs = process.platform === "win32" ? ["/c", "start", "", reportPath] : [reportPath]
        spawn(opener, openerArgs, { detached: true, stdio: "ignore" }).unref()
      }
    } finally {
      await browser.close()
    }
  } finally {
    await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
  }
}

await main()
