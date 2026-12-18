import { Dynamic } from "@solidjs/web"
import { createSignal, For, lazy, Show } from "solid-js"
import { getItem, itemHref } from "../lib/catalog"
import { CopyButton, SparkIcon } from "../lib/copy"
import { ArrowIcon, ArrowLeftIcon, ArrowRightIcon } from "../lib/icons"
import { works, workHref, workSource, type Work } from "../playground/works"
import type { Moment } from "../playground/stage"
import { Board } from "../playground/split-flap/board"
import { ShowcaseHead } from "./showcase-head"
import "./showcase.css"
import "./playground.css"

const demos = {
  "rain-window": lazy(() => import("../playground/rain-window")),
  "sunset-slider": lazy(() => import("../playground/sunset-slider")),
  "split-flap": lazy(() => import("../playground/split-flap")),
  "paper-shredder": lazy(() => import("../playground/paper-shredder")),
  "gingerbread-clock-out": lazy(() => import("../playground/gingerbread-clock-out")),
}

export function Playground() {
  const [train, setTrain] = createSignal(0)
  return (
    <article class="showcase play-gallery" data-agent-hidden>
      <ShowcaseHead title="Playground" count={works.length} />
      <div class="play-grid">
        <For each={works}>
          {(work) => (
            <a
              href={workHref(work)}
              class="play-entry"
              onPointerEnter={() => work.slug === "split-flap" && setTrain(1)}
              onPointerLeave={() => setTrain(0)}
              onFocus={() => work.slug === "split-flap" && setTrain(1)}
              onBlur={() => setTrain(0)}
            >
              <div class="play-cover" data-work={work.slug} aria-hidden="true" inert>
                <Show
                  when={work.slug === "split-flap"}
                  fallback={<img src={"/playground-assets/" + work.slug + ".png"} alt="" />}
                >
                  <Board value={train()} rhythm="Ripple" />
                </Show>
              </div>
              <h2>
                {work.title}
                <ArrowRightIcon />
              </h2>
              <p>{work.summary}</p>
            </a>
          )}
        </For>
      </div>
    </article>
  )
}

type Action =
  | "first_interaction"
  | "parameter_change"
  | "prompt_copy"
  | "component_visit"
  | "source_download"
  | "share_copy"

function Tools(props: { work: Work; moment: Moment; record: (action: Action) => void }) {
  let details!: HTMLDetailsElement
  const [manualLink, setManualLink] = createSignal("")
  const component = () => getItem(props.work.component)!
  const link = () => location.origin + workHref(props.work) + "?" + props.moment.query()
  return (
    <div class="play-tools" data-agent-hidden>
      <div class="play-actions">
        <CopyButton
          label="Copy AI prompt"
          size="lg"
          variant="primary"
          icon={<SparkIcon />}
          text={props.moment.prompt}
          onCopied={() => props.record("prompt_copy")}
          onFailure={() => {
            details.open = true
          }}
        />
        <CopyButton
          label="Copy link"
          size="lg"
          variant="outline"
          icon={
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M6 5 8 3a3.5 3.5 0 0 1 5 5l-2 2M5 6 3 8a3.5 3.5 0 0 0 5 5l2-2M6 10l4-4" />
            </svg>
          }
          text={link}
          onCopied={() => {
            setManualLink("")
            props.record("share_copy")
          }}
          onFailure={() => setManualLink(link())}
        />
      </div>
      <Show when={manualLink()}>
        <input
          aria-label="Select and copy this link"
          readonly
          value={manualLink()}
          onFocus={(e) => e.currentTarget.select()}
        />
      </Show>
      <details ref={details}>
        <summary>View prompt</summary>
        <p>{props.moment.prompt()}</p>
      </details>
      <div class="play-links">
        <a href={itemHref(component())} onClick={() => props.record("component_visit")}>
          {component().title} component <ArrowIcon />
        </a>
        <a href={workSource(props.work)} download onClick={() => props.record("source_download")}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M8 2v8m-3-3 3 3 3-3M2 10v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2" />
          </svg>
          Solid 2 source
        </a>
      </div>
    </div>
  )
}

export function WorkPage(props: { work: Work }) {
  const next = () => works[(works.indexOf(props.work) + 1) % works.length]
  let played = false
  function record(action: Action) {
    window.dispatchEvent(new CustomEvent("sodium:playground", { detail: { work: props.work.slug, action } }))
  }
  function interact() {
    if (!played) record("first_interaction")
    played = true
  }
  return (
    <article class="play-page">
      <nav class="play-links" aria-label="Playground" data-agent-hidden>
        <a href="/playground">
          <ArrowLeftIcon />
          Playground
        </a>
        <a href={workHref(next())}>
          {next().title}
          <ArrowRightIcon />
        </a>
      </nav>
      <Dynamic
        component={demos[props.work.slug]}
        onPlay={interact}
        onAdjust={() => {
          interact()
          record("parameter_change")
        }}
        tools={(moment: Moment) => <Tools work={props.work} moment={moment} record={record} />}
      />
    </article>
  )
}
