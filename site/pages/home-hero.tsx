import { createSignal, onSettled } from "solid-js"
import { FRAMEWORK_INFO } from "../lib/catalog.ts"
import { createHeroCurve } from "../lib/hero-curve"
import { framework, setFramework } from "../lib/framework"
import { usePageCommands } from "../lib/commands"
import { copyText } from "../lib/clipboard"
import { notify, notifyUndoable } from "../lib/notify"
import { ArrowRightIcon } from "../lib/icons"
import { CopyButton } from "../lib/copy"
import "./home-hero.css"

export function HomeHero() {
  let track!: HTMLDivElement
  let root!: HTMLElement
  let canvas!: HTMLCanvasElement
  let handle!: HTMLButtonElement
  let value!: HTMLSpanElement
  let copy!: HTMLDivElement
  let curve: ReturnType<typeof createHeroCurve>
  let easing = ""
  const [covered, setCovered] = createSignal(false)

  const prompt = () =>
    `Read ${location.origin}/llms.txt and ${location.origin}/library.json. Use Sodium to build a ${FRAMEWORK_INFO[framework()].label} interface. Use ${easing} for its main transition. Choose a matching Frames piece to show the interaction. Give me the editable UI and film source, plus the Sodium CLI command to run the film.`
  const copyPrompt = async () => {
    if (await copyText(prompt())) notify("Copied agent setup prompt")
    else notify("Couldn't copy agent setup prompt", { error: true })
  }
  usePageCommands(() => [
    {
      id: "home-copy-setup",
      label: "Copy agent setup prompt",
      detail: "Build an interface and its film with Sodium",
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

  onSettled(() => {
    curve = createHeroCurve({
      track,
      view: root,
      canvas,
      handle,
      edge: copy,
      onCurve(now) {
        const next = `cubic-bezier(${now.map((n) => (Math.round(n * 100) / 100).toFixed(2)).join(", ")})`
        if (next === easing) return
        easing = next
        value.textContent = next
      },
      onProgress(progress) {
        root.style.setProperty("--credit", String(Math.max(0, Math.min(1, (progress - 0.86) / 0.08))))
        setCovered(progress > 0.12)
      },
    })
    return () => curve.dispose()
  })

  return (
    <div class="hero-track" ref={track}>
      <section class="home-hero" aria-labelledby="home-title" ref={root} data-agent-hidden>
        <h1 id="home-title" class="home-title sr-only">
          Feel the motion of agents
        </h1>
        <canvas class="hero-hill" ref={canvas} aria-hidden="true" onClick={() => curve.next()} />
        <a class="film-credit" href="/frames/#/through-letter" inert={!covered()}>
          Through the Letter <ArrowRightIcon />
        </a>
        <div class="home-hero-copy" ref={copy} inert={covered()}>
          <p class="hero-intro">
            Live UI and editable product films.
            <br />
            One library for you and your agent.
          </p>
          <div class="home-actions">
            <a class="home-cta" href="/library">
              Explore library <ArrowRightIcon />
            </a>
            <CopyButton class="home-pill" text={prompt} label="Copy agent prompt" />
          </div>
        </div>
        <button
          type="button"
          class="hero-handle"
          ref={handle}
          aria-label="Change the curve"
          title="Click for the next curve, or drag"
          inert={covered()}
          onClick={() => curve.next()}
        >
          <span ref={value} aria-hidden="true" />
        </button>
      </section>
    </div>
  )
}
