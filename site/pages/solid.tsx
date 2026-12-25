import { Dynamic } from "@solidjs/web"
import { Errored, For, Loading, onSettled, Show } from "solid-js"
import { getItem, itemHref } from "../lib/catalog"
import { LoadFallback } from "../lib/code"
import { CopyButton } from "../lib/copy"
import { previewDemos } from "../lib/examples"
import { ArrowRightIcon } from "../lib/icons"
import { mountNearby } from "../lib/mount-nearby"
import {
  addPieces,
  SOLID_INTRO,
  SOLID_TITLE,
  solidChecked,
  solidLibraries,
  solidNotes,
  solidPieces,
  solidSteps,
  solidUse,
} from "../lib/solid-setup"
import { TextBlock } from "../lib/text-block"
import { tokenSystem, TokenSystemSwitch } from "../lib/token-system"
import { TeamPlan } from "./team-plan"
import "./solid.css"

const source = Object.values(
  import.meta.glob<string>("./team-plan.tsx", { query: "?raw", import: "default", eager: true }),
)[0]!
const lines = source.slice(source.indexOf("export function")).trimEnd().split("\n")
let part = -1
const partOfLine = lines.map((line) => {
  if (/^ {6}<\w/.test(line)) part++
  return /^ {6}/.test(line) ? part : -1
})

function lightUp(line: Element) {
  for (const running of line.getAnimations()) running.cancel()
  line.animate({ backgroundColor: ["var(--sd-fg)", "transparent"], color: ["var(--sd-bg)", "var(--sd-muted-fg)"] }, 900)
}

function LivePiece() {
  let stage!: HTMLDivElement
  let code!: HTMLPreElement
  onSettled(() => {
    const parts = [...stage.querySelector(".team-plan")!.children]
    const slider = stage.querySelector<HTMLInputElement>('input[type="range"]')!
    let seats = slider.value
    const observer = new MutationObserver((changes) => {
      const changed = new Set(changes.map((change) => parts.findIndex((node) => node.contains(change.target))))
      if (slider.value !== seats) changed.add(parts.findIndex((node) => node.contains(slider)))
      seats = slider.value
      changed.delete(-1)
      for (const [index, line] of [...code.children].entries()) if (changed.has(partOfLine[index]!)) lightUp(line)
    })
    observer.observe(stage, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-valuenow", "aria-checked", "aria-pressed", "aria-selected"],
    })
    return () => observer.disconnect()
  })
  return (
    <section class="solid-live" aria-labelledby="solid-live-title">
      <div class="solid-live-stage" data-sodium-block ref={stage}>
        <TeamPlan />
      </div>
      <div class="solid-live-code" data-agent-hidden>
        <p id="solid-live-title">
          Drag the slider. A line lights up when its part of the page changes. The function itself runs once.
        </p>
        <CopyButton class="solid-live-copy" text={() => source} ariaLabel="Copy the team plan source" />
        <pre tabindex={0} aria-label="Team plan source" ref={code}>
          <For each={lines}>{(line) => <code>{line || " "}</code>}</For>
        </pre>
      </div>
    </section>
  )
}

function Setup() {
  return (
    <section class="solid-setup" id="setup" aria-labelledby="solid-setup-title" data-agent-hidden>
      <div class="solid-setup-head">
        <h2 id="solid-setup-title">Set up</h2>
        <TokenSystemSwitch />
      </div>
      <ol>
        <For each={solidSteps(location.origin, tokenSystem())}>
          {(step) => (
            <li>
              <p>{step.title}</p>
              <For each={step.blocks}>{(block) => <TextBlock title={block.file} text={block.text} />}</For>
            </li>
          )}
        </For>
      </ol>
    </section>
  )
}

function Piece(props: { name: string }) {
  const item = () => getItem(props.name)!
  let stage: HTMLDivElement | undefined
  const { mounted, mount } = mountNearby(() => stage)
  return (
    <section class="solid-piece" onFocusIn={mount}>
      <div class="solid-piece-stage" data-sodium-block ref={stage}>
        <Show when={mounted()}>
          <Errored fallback={(_, retry) => <LoadFallback failed retry={retry} />}>
            <Loading fallback={<div class="skeleton" data-preview-loading />}>
              <Dynamic component={previewDemos[props.name]} />
            </Loading>
          </Errored>
        </Show>
      </div>
      <div class="solid-piece-foot" data-agent-hidden>
        <h3>
          <a href={itemHref(item())}>
            {item().title} <ArrowRightIcon />
          </a>
        </h3>
        <CopyButton
          text={() => addPieces(props.name)}
          label="Copy command"
          ariaLabel={`Copy the command that adds ${item().title}`}
        />
      </div>
    </section>
  )
}

export function SolidPage() {
  return (
    <article class="solid-page">
      <div class="solid-first">
        <header data-agent-hidden>
          <h1>{SOLID_TITLE}</h1>
          <p>{SOLID_INTRO}</p>
        </header>
        <LivePiece />
        <Setup />
      </div>

      <section class="solid-use" aria-labelledby="solid-use-title" data-agent-hidden>
        <div>
          <h2 id="solid-use-title">Then use it</h2>
          <p>
            {solidChecked.starters} {solidChecked.result} with these steps. Checked on {solidChecked.date} with{" "}
            {solidChecked.versions}.
          </p>
        </div>
        <TextBlock title="src/routes/index.tsx" text={solidUse} />
      </section>

      <section aria-labelledby="solid-pieces-title">
        <h2 id="solid-pieces-title">What most apps need first</h2>
        <div class="solid-pieces">
          <For each={solidPieces}>{(name) => <Piece name={name} />}</For>
        </div>
        <a class="solid-more" href="/library" data-agent-hidden>
          Everything in the library <ArrowRightIcon />
        </a>
      </section>

      <section class="solid-notes" aria-label="Good to know" data-agent-hidden>
        <For each={solidNotes}>
          {(note) => (
            <div>
              <h2 id={note.id}>{note.title}</h2>
              <p>{note.text}</p>
            </div>
          )}
        </For>
      </section>

      <section class="solid-choices" aria-labelledby="solid-choices-title" data-agent-hidden>
        <h2 id="solid-choices-title">Other libraries for Solid 2</h2>
        <p>
          Each one states support for Solid 2 in its package or its README. We read them on {solidChecked.date}. If you
          want to write all of the CSS yourself, start with an unstyled one.
        </p>
        <dl>
          <For each={solidLibraries}>
            {(library) => (
              <div>
                <dt>
                  <a href={library.href}>{library.name}</a>
                </dt>
                <dd>{library.what}</dd>
                <dd>{library.looks}</dd>
                <dd>
                  <a href={library.source} aria-label={`Source for ${library.name}`}>
                    Source
                  </a>
                </dd>
              </div>
            )}
          </For>
        </dl>
      </section>
    </article>
  )
}
