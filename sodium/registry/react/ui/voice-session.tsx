"use client"
import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import {
  createVoiceSession,
  formatCallTime,
  type VoiceSession as VoiceSessionEngine,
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
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

/** A live voice call with an agent: state visualizer, live caption, transcript and call controls. */
export function VoiceSession(props: VoiceSessionProps) {
  const id = useId()
  const latest = useRef(props)
  latest.current = props
  const [session] = useState<{ engine?: VoiceSessionEngine }>({})
  const [snap, setSnap] = useState<VoiceSessionSnapshot>(() => {
    session.engine = createVoiceSession(
      () => latest.current,
      (next) => setSnap(next),
    )
    return session.engine.snapshot()
  })
  const engine = session.engine!
  const [open, setOpen] = useState(props.defaultTranscriptOpen ?? false)
  const [draft, setDraft] = useState("")
  useEffect(() => () => engine.destroy(), [engine])

  const live = snap.state !== "disconnected"
  const name = props.title ?? "Voice agent"
  // The latest line with words in it: a reply that hasn't started yet keeps the previous caption.
  const last = snap.turns.findLast((turn) => turn.shown !== "")
  const caption =
    snap.state === "connecting" && !last
      ? "Connecting"
      : !live
        ? snap.ended
          ? "Call ended"
          : ""
        : last
          ? last.shown + (last.interrupted ? "…" : "")
          : ""
  const send = (event: FormEvent) => {
    event.preventDefault()
    engine.say(draft)
    setDraft("")
  }

  return (
    <section
      data-slot="voice-session"
      data-state={snap.state}
      data-transcript={open ? "open" : "closed"}
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="voice-session-header">
        <h2 id={`${id}-title`} data-slot="voice-session-title">
          {name}
        </h2>
        <span data-slot="voice-session-time">
          {live && snap.state !== "connecting" ? formatCallTime(snap.elapsed) : snap.ended ? "Ended" : ""}
        </span>
      </header>

      <div data-slot="voice-session-stage">
        <div data-slot="voice-session-orb">
          <VoiceVisualizer state={snap.state} levels={snap.levels} size="lg" label={name} />
        </div>
        <p
          data-slot="voice-session-caption"
          data-speaker={last?.speaker}
          inert={open}
          aria-hidden={open ? "true" : undefined}
        >
          {caption}
        </p>
        <div data-slot="voice-session-transcript" inert={!open} aria-hidden={open ? undefined : "true"}>
          <Conversation label="Transcript">
            <ol data-slot="voice-session-turns">
              {snap.turns
                .filter((turn) => turn.shown)
                .map((turn) => (
                  <li key={turn.id} data-slot="voice-session-turn" data-speaker={turn.speaker}>
                    <span data-sd-voice-session-sr="">{turn.speaker === "agent" ? `${name}: ` : "You: "}</span>
                    {turn.shown}
                    {turn.interrupted ? "…" : ""}
                  </li>
                ))}
            </ol>
          </Conversation>
          <form data-slot="voice-session-compose" onSubmit={send}>
            <Input
              aria-label="Message"
              placeholder="Type instead"
              value={draft}
              onValueChange={(value) => setDraft(value)}
              disabled={!live}
            />
            <Button type="submit" size="icon" variant="ghost" aria-label="Send message" disabled={!live}>
              <svg viewBox="0 0 16 16" {...icon}>
                <path d="M8 13V3m-4 4 4-4 4 4" />
              </svg>
            </Button>
          </form>
        </div>
      </div>

      {props.suggestions?.length ? (
        <div
          data-slot="voice-session-say"
          role="group"
          aria-label="Say"
          inert={!live}
          aria-hidden={live ? undefined : "true"}
        >
          {props.suggestions.map((line) => (
            <Button key={line} variant="outline" size="sm" disabled={snap.muted} onClick={() => engine.say(line)}>
              {line}
            </Button>
          ))}
        </div>
      ) : null}

      <div data-slot="voice-session-controls">
        <Toggle
          variant="outline"
          aria-label="Microphone"
          pressed={!snap.muted}
          disabled={!live}
          onPressedChange={(pressed) => engine.setMuted(!pressed)}
        >
          <svg viewBox="0 0 16 16" {...icon}>
            <rect x="6" y="2" width="4" height="8" rx="2" />
            <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2" />
            {snap.muted ? <path d="m2.5 2.5 11 11" /> : null}
          </svg>
        </Toggle>
        <Toggle
          variant="outline"
          aria-label="Transcript"
          pressed={open}
          onPressedChange={(pressed) => setOpen(pressed)}
        >
          <svg viewBox="0 0 16 16" {...icon}>
            <path d="M3 4.5h10M3 8h10M3 11.5h6" />
          </svg>
        </Toggle>
        <Button
          data-sd-voice-call=""
          variant={live ? "danger" : "primary"}
          onClick={() => (live ? engine.end() : engine.start())}
        >
          {live ? "End call" : "Start call"}
        </Button>
      </div>
    </section>
  )
}
