import { createEffect, createSignal, onSettled, For } from "solid-js"
import type { JSX } from "@solidjs/web"
import { ElasticSlider } from "@/components/ui/elastic-slider"
import { FloatingDock, type FloatingDockItem } from "@/components/ui/floating-dock"
import { FuseUndoButton } from "@/components/ui/fuse-undo-button"
import { InteractiveMetricCard } from "@/components/ui/interactive-metric-card"
import { StatefulButton, type ActionState } from "@/components/ui/stateful-button"
import { RadialMenu } from "@/components/ui/radial-menu"
import { FitPreview } from "./home-showcase"
import { moveDockPointer, clearDockPointer } from "@/lib/sodium-floating-dock"
import { FRAMEWORK_INFO, getItem, usageFor } from "@registry/registry"
import { CATALOG_COMPONENTS, orderedBlocks } from "../lib/discovery"
import {
  useVisibleMotion,
  useHomePointer,
  flipHomeSurface,
  selectHomeText,
  createLinearizer,
  homeMotionDuration,
} from "../lib/home-feel"
import { framework, setFramework } from "../lib/framework"
import { usePageCommands } from "../lib/commands"
import { copyText } from "../lib/clipboard"
import { modLabel } from "../lib/keys"
import { notify, notifyUndoable } from "../lib/notify"
import { ArrowRightIcon } from "../lib/icons"
import { HomeInstallRail } from "./home-exhibit"
import "./home-hero.css"

const DOCK_ICONS = [
  ["Grid", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  ["Files", "M3 6h7l2 3h9v11H3z"],
  ["Search", "M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0"],
  ["Tune", "M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6"],
]
const actionIcons = DOCK_ICONS.map(([label, path]) => ({
  id: label.toLowerCase(),
  label,
  icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d={path} />
    </svg>
  ),
}))

function Dock() {
  const items: FloatingDockItem[] = DOCK_ICONS.map(([label, path]) => ({
    id: label.toLowerCase(),
    label,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      >
        <path d={path} />
      </svg>
    ),
  }))
  return <FloatingDock items={items} defaultValue="grid" label="Workspace view" />
}

function HeroCopy() {
  let trigger: HTMLButtonElement | undefined
  let panel: HTMLDivElement | undefined
  let closing: Animation | undefined
  const [open, setOpen] = createSignal(false)
  const [copyStatus, setCopyStatus] = createSignal("")
  const attempts = createLinearizer()
  let copyTimer: ReturnType<typeof setTimeout> | undefined
  createEffect(framework, () => {
    attempts.next()
    clearTimeout(copyTimer)
    setCopyStatus("")
  })
  onSettled(() => () => {
    attempts.next()
    clearTimeout(copyTimer)
  })
  const command = () =>
    `npm install ${FRAMEWORK_INFO[framework()].packages.filter((p) => p.startsWith("@ui-sdk/")).join(" ")}`
  const reveal = (next: boolean, keyboard = false) => {
    if (next === open() || !panel || !trigger) return
    setOpen(next)
    if (next) {
      const from = panel.hidden ? trigger.getBoundingClientRect() : panel.getBoundingClientRect()
      closing?.cancel()
      panel.hidden = false
      panel.inert = false
      flipHomeSurface(panel, from, keyboard)
      panel.querySelector<HTMLElement>("button")?.focus({ preventScroll: true })
    } else {
      const surface = panel
      const from = surface.getBoundingClientRect()
      const to = trigger.getBoundingClientRect()
      for (const animation of surface.getAnimations()) animation.cancel()
      surface.inert = true
      trigger.focus({ preventScroll: true })
      const bounds = surface.getBoundingClientRect()
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
      closing = surface.animate(
        reduced
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              {
                transform: `translate(${from.left - bounds.left}px, ${from.top - bounds.top}px) scale(${from.width / bounds.width}, ${from.height / bounds.height})`,
                opacity: 1,
              },
              {
                transform: `translate(${to.left - bounds.left}px, ${to.top - bounds.top}px) scale(${to.width / bounds.width}, ${to.height / bounds.height})`,
                opacity: 0,
              },
            ],
        { duration: homeMotionDuration(surface, keyboard), easing: "cubic-bezier(.32,.72,0,1)" },
      )
      closing.onfinish = () => {
        if (!open()) surface.hidden = true
      }
    }
  }
  const copy = async () => {
    const attempt = attempts.next()
    const value = command()
    setCopyStatus("Copied")
    clearTimeout(copyTimer)
    const ok = await copyText(value)
    if (!attempts.isCurrent(attempt)) return
    if (ok) {
      notify("Copied install command")
      copyTimer = setTimeout(() => setCopyStatus(""), 1600)
      return
    }
    reveal(true)
    setCopyStatus(`Press ${modLabel}C to copy`)
    selectHomeText(panel?.querySelector<HTMLElement>(".home-install-command") ?? undefined)
  }
  usePageCommands(() => [
    {
      id: "home-copy-install",
      label: "Copy install command",
      detail: command(),
      keywords: ["install", "copy", "npm"],
      run: () => void copy(),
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
  return (
    <div class="home-hero-copy" data-agent-hidden>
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
      <div
        class="hero-install"
        onKeyDown={(event) => {
          if (event.key === "Escape" && open()) {
            event.stopPropagation()
            reveal(false, true)
          }
        }}
      >
        <button
          class="hero-install-trigger"
          ref={trigger}
          type="button"
          aria-expanded={open() ? "true" : "false"}
          aria-controls="hero-install-panel"
          onClick={(event) => reveal(!open(), event.detail === 0)}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          >
            <path d="m4 7 5 5-5 5M12 17h8" />
          </svg>
          Install for {FRAMEWORK_INFO[framework()].label}
          <span aria-hidden="true">{open() ? "−" : "+"}</span>
        </button>
        <div id="hero-install-panel" class="hero-install-panel" ref={panel} hidden>
          <HomeInstallRail />
          <span class="hero-copy-hint" role="status">
            {copyStatus()}
          </span>
        </div>
        <span class="sr-only" role="status">
          {open() ? "" : copyStatus()}
        </span>
      </div>
    </div>
  )
}

function HeroCard(props: {
  name: string
  class: string
  width: number
  active: () => string | undefined
  choose: (name?: string) => void
  children: JSX.Element
}) {
  const item = getItem(props.name)!
  let card: HTMLDivElement | undefined
  let origin: HTMLDivElement | undefined
  let trigger: HTMLAnchorElement | undefined
  let heading: HTMLHeadingElement | undefined
  let code: HTMLElement | undefined
  const [status, setStatus] = createSignal("Copy")
  const attempts = createLinearizer()
  let timer: ReturnType<typeof setTimeout> | undefined
  createEffect(framework, () => {
    attempts.next()
    clearTimeout(timer)
    setStatus("Copy")
  })
  onSettled(() => () => {
    attempts.next()
    clearTimeout(timer)
  })
  const expanded = () => props.active() === props.name
  const snippet = () => usageFor(item, framework()) ?? ""
  const toggle = (next: boolean, keyboard = false) => {
    if (!card || !origin) return
    const from = card.getBoundingClientRect()
    props.choose(next ? props.name : undefined)
    if (next) {
      card.dataset.expanded = "true"
      queueMicrotask(() => heading?.focus({ preventScroll: true }))
    } else {
      delete card.dataset.expanded
      trigger?.focus({ preventScroll: true })
    }
    flipHomeSurface(card, from, keyboard)
  }
  const copy = async () => {
    const attempt = attempts.next()
    const value = snippet()
    clearTimeout(timer)
    setStatus("Copied")
    const ok = await copyText(value)
    if (!attempts.isCurrent(attempt)) return
    if (!ok) {
      setStatus(`Press ${modLabel}C to copy`)
      selectHomeText(code)
    } else {
      timer = setTimeout(() => setStatus("Copy"), 1600)
    }
  }
  return (
    <div class={["cluster-origin", props.class]} ref={origin}>
      <div
        class="cluster-card"
        ref={card}
        inert={!!props.active() && !expanded()}
        onKeyDown={(event) => {
          if (event.key === "Escape" && expanded()) {
            event.stopPropagation()
            toggle(false, true)
          }
        }}
      >
        <div class="cluster-control">
          <FitPreview layoutWidth={props.width} item={props.name}>
            {props.children}
          </FitPreview>
        </div>
        <a
          class="cluster-name"
          ref={trigger}
          href={`/components/${props.name}`}
          data-agent-hidden
          aria-expanded={expanded() ? "true" : "false"}
          onClick={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            toggle(true, event.detail === 0)
          }}
        >
          {item.title} <span aria-hidden="true">↗</span>
        </a>
        <div class="cluster-detail" data-agent-hidden inert={!expanded()}>
          <div class="cluster-detail-head">
            <h3 ref={heading} tabindex={-1}>
              {item.title}
            </h3>
            <button
              type="button"
              aria-label={`Close ${item.title} details`}
              onClick={(event) => toggle(false, event.detail === 0)}
            >
              ×
            </button>
          </div>
          <pre>
            <code ref={code} tabindex={-1}>
              {snippet()}
            </code>
          </pre>
          <div class="cluster-detail-actions">
            <button type="button" onClick={() => void copy()}>
              {status()}
            </button>
            <a href={`/components/${props.name}`}>
              Open docs <ArrowRightIcon />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

function ArchiveExample() {
  let root: HTMLDivElement | undefined
  const [archived, setArchived] = createSignal(false)
  const [reset, setReset] = createSignal(0)
  return (
    <div class="cluster-archive-control" ref={root}>
      <FuseUndoButton
        label="Archive draft"
        undoLabel="Undo archive"
        committedLabel="Draft archived"
        resetKey={reset()}
        onCommit={() => setArchived(true)}
      />
      <button
        class="cluster-restore"
        type="button"
        hidden={!archived()}
        onClick={() => {
          setReset((value) => value + 1)
          setArchived(false)
          queueMicrotask(() =>
            root?.querySelector<HTMLElement>('[data-slot="fuse-undo-button-trigger"]')?.focus({ preventScroll: true }),
          )
        }}
      >
        Restore draft
      </button>
    </div>
  )
}

function HeroCluster() {
  let cluster: HTMLDivElement | undefined
  let cursor: HTMLDivElement | undefined
  let desk: HTMLDivElement | undefined
  let radial: HTMLDivElement | undefined
  let deploy: HTMLDivElement | undefined
  let dock: HTMLDivElement | undefined
  let running = false
  let interacted = false
  let finished = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let frame = 0
  let lifted: HTMLElement | undefined
  useHomePointer(
    () => desk,
    (point) => {
      if (!desk || !cluster) return
      if (!point) {
        if (lifted) delete lifted.dataset.deskActive
        lifted = undefined
        delete desk.dataset.deskEngaged
        return
      }
      if (cluster.dataset.detailOpen === "true") return
      // offset* stays in layout space while the visual plane rotates. Gaps retain
      // the preceding intent until the pointer genuinely crosses another card.
      const x = point.x - cluster.offsetLeft
      const y = point.y - cluster.offsetTop
      const next = [...cluster.querySelectorAll<HTMLElement>(".cluster-origin")].find(
        (origin) =>
          x >= origin.offsetLeft &&
          x < origin.offsetLeft + origin.offsetWidth &&
          y >= origin.offsetTop &&
          y < origin.offsetTop + origin.offsetHeight,
      )
      if (!next || next === lifted) return
      if (lifted) delete lifted.dataset.deskActive
      lifted = next
      lifted.dataset.deskActive = "true"
      desk.dataset.deskEngaged = "true"
    },
  )
  const [volume, setVolume] = createSignal(65)
  const [deployState, setDeployState] = createSignal<ActionState>("idle")
  const [runs, setRuns] = createSignal(1284)
  const [action, setAction] = createSignal("Workspace actions")
  let autoDeploy = false
  let deployTimer: ReturnType<typeof setTimeout> | undefined
  const deployRelease = () => {
    setDeployState("loading")
    clearTimeout(deployTimer)
    deployTimer = setTimeout(() => {
      setDeployState("success")
      setRuns((n) => n + 1)
      deployTimer = setTimeout(() => setDeployState("idle"), 1800)
    }, 900)
  }
  const [active, setActive] = createSignal<string>()
  const stop = () => {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    if (cursor) delete cursor.dataset.visible
    const dockRoot = dock?.querySelector<HTMLElement>('[data-slot="floating-dock"]')
    if (dockRoot && cluster?.dataset.demo === "true") clearDockPointer(dockRoot)
    if (cluster) delete cluster.dataset.demo
    if (autoDeploy) {
      autoDeploy = false
      setDeployState("idle")
    }
  }
  const play = () => {
    if (
      !running ||
      interacted ||
      finished ||
      !cluster ||
      !cursor ||
      !dock ||
      !radial ||
      !deploy ||
      cluster.matches(":hover, :focus-within")
    )
      return
    cluster.dataset.demo = "true"
    cursor.dataset.visible = "true"
    const start = performance.now()
    let step = 0
    const tick = (now: number) => {
      if (!running || !cluster || !cursor || interacted) return
      const time = now - start
      const rect = desk?.getBoundingClientRect() ?? cluster.getBoundingClientRect()
      const dockRoot = dock?.querySelector<HTMLElement>('[data-slot="floating-dock"]')
      const dockRect = dockRoot?.getBoundingClientRect()
      const radialTrigger = radial?.querySelector<HTMLButtonElement>("[data-sd-radial-trigger]")
      const radialRect = radialTrigger?.getBoundingClientRect()
      const deployRect = deploy?.querySelector("button")?.getBoundingClientRect()
      if (!dockRoot || !dockRect || !radialRect || !deployRect) {
        stop()
        return
      }
      const lerp = (a: number, b: number, t: number) => {
        const x = Math.min(1, Math.max(0, t))
        return a + (b - a) * x * x * (3 - 2 * x)
      }
      const dx = dockRect.right - 12,
        dy = dockRect.top + dockRect.height / 2
      const rx = radialRect.left + radialRect.width / 2,
        ry = radialRect.top + radialRect.height / 2
      const bx = deployRect.left + deployRect.width / 2,
        by = deployRect.top + deployRect.height / 2
      let x = dx,
        y = dy
      if (time < 1400) {
        x = lerp(dockRect.left + 12, dx, time / 1400)
        moveDockPointer(dockRoot, x, y, "horizontal")
      } else if (time < 2100) {
        clearDockPointer(dockRoot)
        x = lerp(dx, rx, (time - 1400) / 700)
        y = lerp(dy, ry, (time - 1400) / 700)
      } else if (time < 3400) {
        x = rx
        y = ry
        if (step === 0) {
          step = 1
          radialTrigger?.click()
        }
      } else if (time < 4100) {
        if (step === 1) {
          step = 2
          radialTrigger?.click()
          radialTrigger?.blur()
        }
        x = lerp(rx, bx, (time - 3400) / 700)
        y = lerp(ry, by, (time - 3400) / 700)
      } else if (time < 6300) {
        x = bx
        y = by
        if (step === 2) {
          step = 3
          autoDeploy = true
          setDeployState("loading")
        }
        if (step === 3 && time >= 5000) {
          step = 4
          setDeployState("success")
          setRuns((n) => n + 1)
        }
      } else {
        finished = true
        stop()
        return
      }
      cursor.style.transform = `translate3d(${x - rect.left}px, ${y - rect.top}px, 0)`
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  const schedule = () => {
    stop()
    if (running && !interacted && !finished) timer = setTimeout(play, 2200)
  }
  useVisibleMotion(
    () => cluster,
    (visible) => {
      running = visible
      if (visible && cluster) cluster.dataset.intro = "true"
      schedule()
    },
  )
  onSettled(() => {
    const takeControl = () => {
      interacted = true
      stop()
    }
    window.addEventListener("pointermove", takeControl, { passive: true })
    window.addEventListener("pointerdown", takeControl, { passive: true })
    window.addEventListener("keydown", takeControl)
    const focusControl = () => {
      if (cluster?.dataset.demo !== "true") takeControl()
    }
    cluster?.addEventListener("focusin", focusControl)
    return () => {
      stop()
      window.removeEventListener("pointermove", takeControl)
      window.removeEventListener("pointerdown", takeControl)
      window.removeEventListener("keydown", takeControl)
      cluster?.removeEventListener("focusin", focusControl)
      clearTimeout(deployTimer)
    }
  })
  const cards = [
    {
      name: "floating-dock",
      class: "cluster-dock",
      width: 212,
      render: () => (
        <div ref={dock}>
          <Dock />
        </div>
      ),
    },
    {
      name: "elastic-slider",
      class: "cluster-slider",
      width: 240,
      render: () => (
        <ElasticSlider
          label="Volume"
          value={volume()}
          onValueChange={setVolume}
          min={0}
          max={100}
          unit="%"
          ticks={11}
        />
      ),
    },
    {
      name: "interactive-metric-card",
      class: "cluster-metric",
      width: 240,
      render: () => (
        <InteractiveMetricCard
          label="Completed runs"
          value={runs()}
          change="+12.4%"
          trend="up"
          series={[22, 34, 28, 43, 37, 54, 46, 65, 56, 76, 61, 92]}
          detail="Compared with the previous 7 days."
        />
      ),
    },
    {
      name: "radial-menu",
      class: "cluster-radial",
      width: 224,
      render: () => (
        <div class="cluster-quick-actions" ref={radial}>
          <RadialMenu
            items={actionIcons}
            label="Workspace actions"
            radiusPx={48}
            onSelect={(id) => setAction(actionIcons.find((i) => i.id === id)?.label ?? id)}
          />
          <span role="status">{action()}</span>
        </div>
      ),
    },
    {
      name: "stateful-button",
      class: "cluster-deploy",
      width: 164,
      render: () => (
        <div ref={deploy}>
          <StatefulButton
            label="Deploy"
            loadingLabel="Deploying…"
            successLabel="Deployed"
            state={deployState()}
            onAction={deployRelease}
          />
        </div>
      ),
    },
    { name: "fuse-undo-button", class: "cluster-archive", width: 180, render: ArchiveExample },
  ]
  return (
    <div class="hero-desk" ref={desk}>
      <div class="hero-cluster" ref={cluster} data-detail-open={active() ? "true" : undefined}>
        <For each={cards}>
          {(item) => (
            <HeroCard name={item.name} class={item.class} width={item.width} active={active} choose={setActive}>
              <item.render />
            </HeroCard>
          )}
        </For>
      </div>
      <div class="cluster-cursor" ref={cursor} data-agent-hidden aria-hidden="true">
        <svg width="20" height="24" viewBox="0 0 20 24">
          <path
            d="M2 2 17 13l-7 1.5-3 7z"
            fill="currentColor"
            stroke="var(--sd-surface)"
            stroke-width="1.5"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}

export function HomeHero() {
  return (
    <section class="home-band home-hero-band" data-tone="contrast" aria-labelledby="home-title">
      <div class="home-band-inner home-hero">
        <HeroCopy />
        <HeroCluster />
      </div>
    </section>
  )
}
