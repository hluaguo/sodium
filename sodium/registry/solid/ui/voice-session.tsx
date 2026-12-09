import { createSignal, createUniqueId, For, onSettled, Show } from "solid-js"
import {
  createVoiceSession,
  formatCallTime,
  type VoiceSessionOptions,
  type VoiceSessionSnapshot,
  type VoiceTurn,
} from "@/lib/sodium-voice-session"
import { Button } from "./button"
import { Conversation } from "./conversation"
import { Input } from "./input"
import { Toggle } from "./toggle"
import { VoiceVisualizer } from "./voice-visualizer"
import "./voice-session.css"

export type { VoiceTurn }

export type VoiceSessionProps = Pick<VoiceSessionOptions, "greeting" | "respond" | "connect" | "onStart" | "onEnd"> & {
  /** The agent's name: heading, accessible name and transcript speaker. Defaults to `"Voice agent"`. */
  title?: string
  /** Things the person can say during a call, as buttons. Disabled while the microphone is off. */
  suggestions?: string[]
  /** Open the transcript to start. */
  defaultTranscriptOpen?: boolean
}

const icon = {
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.5",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  "aria-hidden": "true",
} as const

/** A live voice call with an agent: state visualizer, live caption, transcript and call controls. */
export function VoiceSession(props: VoiceSessionProps) {
  const id = createUniqueId()
  const session = createVoiceSession(
    () => ({
      greeting: props.greeting,
      respond: props.respond,
      connect: props.connect,
      onStart: props.onStart,
      onEnd: props.onEnd,
    }),
    (next) => setSnap(next),
  )
  const [snap, setSnap] = createSignal<VoiceSessionSnapshot>(session.snapshot())
  const [transcript, setTranscript] = createSignal<boolean | undefined>(undefined)
  const [draft, setDraft] = createSignal("")
  onSettled(() => () => session.destroy())

  const open = () => transcript() ?? props.defaultTranscriptOpen ?? false
  const live = () => snap().state !== "disconnected"
  const name = () => props.title ?? "Voice agent"
  // The latest line with words in it: a reply that hasn't started yet keeps the previous caption.
  const last = () => snap().turns.findLast((turn) => turn.shown !== "")
  const caption = () => {
    const turn = last()
    if (snap().state === "connecting" && !turn) return "Connecting"
    if (!live()) return snap().ended ? "Call ended" : ""
    return turn ? turn.shown + (turn.interrupted ? "…" : "") : ""
  }
  const send = (event: SubmitEvent) => {
    event.preventDefault()
    session.say(draft())
    setDraft("")
  }

  return (
    <section
      data-slot="voice-session"
      data-state={snap().state}
      data-transcript={open() ? "open" : "closed"}
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="voice-session-header">
        <h2 id={`${id}-title`} data-slot="voice-session-title">
          {name()}
        </h2>
        <span data-slot="voice-session-time">
          {live() && snap().state !== "connecting" ? formatCallTime(snap().elapsed) : snap().ended ? "Ended" : ""}
        </span>
      </header>

      <div data-slot="voice-session-stage">
        <div data-slot="voice-session-orb">
          <VoiceVisualizer state={snap().state} levels={snap().levels} size="lg" label={name()} />
        </div>
        <p
          data-slot="voice-session-caption"
          data-speaker={last()?.speaker}
          inert={open()}
          aria-hidden={open() ? "true" : undefined}
        >
          {caption()}
        </p>
        <div data-slot="voice-session-transcript" inert={!open()} aria-hidden={open() ? undefined : "true"}>
          <Conversation label="Transcript">
            <ol data-slot="voice-session-turns">
              <For each={snap().turns.filter((turn) => turn.shown)} keyed={(turn) => turn.id}>
                {(turn) => (
                  <li data-slot="voice-session-turn" data-speaker={turn().speaker}>
                    <span data-sd-voice-session-sr="">{turn().speaker === "agent" ? `${name()}: ` : "You: "}</span>
                    {turn().shown}
                    {turn().interrupted ? "…" : ""}
                  </li>
                )}
              </For>
            </ol>
          </Conversation>
          <form data-slot="voice-session-compose" onSubmit={send}>
            <Input
              aria-label="Message"
              placeholder="Type instead"
              value={draft()}
              onValueChange={(value) => setDraft(value)}
              disabled={!live()}
            />
            <Button type="submit" size="icon" variant="ghost" aria-label="Send message" disabled={!live()}>
              <svg viewBox="0 0 16 16" {...icon}>
                <path d="M8 13V3m-4 4 4-4 4 4" />
              </svg>
            </Button>
          </form>
        </div>
      </div>

      <Show when={props.suggestions?.length}>
        <div
          data-slot="voice-session-say"
          role="group"
          aria-label="Say"
          inert={!live()}
          aria-hidden={live() ? undefined : "true"}
        >
          <For each={props.suggestions ?? []}>
            {(line) => (
              <Button variant="outline" size="sm" disabled={snap().muted} onClick={() => session.say(line)}>
                {line}
              </Button>
            )}
          </For>
        </div>
      </Show>

      <div data-slot="voice-session-controls">
        <Toggle
          variant="outline"
          aria-label="Microphone"
          pressed={!snap().muted}
          disabled={!live()}
          onPressedChange={(pressed) => session.setMuted(!pressed)}
        >
          <svg viewBox="0 0 16 16" {...icon}>
            <rect x="6" y="2" width="4" height="8" rx="2" />
            <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2" />
            <Show when={snap().muted}>
              <path d="m2.5 2.5 11 11" />
            </Show>
          </svg>
        </Toggle>
        <Toggle
          variant="outline"
          aria-label="Transcript"
          pressed={open()}
          onPressedChange={(pressed) => setTranscript(pressed)}
        >
          <svg viewBox="0 0 16 16" {...icon}>
            <path d="M3 4.5h10M3 8h10M3 11.5h6" />
          </svg>
        </Toggle>
        <Button
          data-sd-voice-call=""
          variant={live() ? "danger" : "primary"}
          onClick={() => (live() ? session.end() : session.start())}
        >
          {live() ? "End call" : "Start call"}
        </Button>
      </div>
    </section>
  )
}
