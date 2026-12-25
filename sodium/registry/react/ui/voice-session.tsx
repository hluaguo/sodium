"use client"
import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import {
  createVoiceSession,
  formatCallTime,
  suggestedLines,
  type VoiceSession as VoiceSessionEngine,
  type VoiceSessionOptions,
  type VoiceSessionSnapshot,
  type VoiceSuggestions,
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
  title?: string
  description?: string
  suggestions?: VoiceSuggestions
  summary?: (turns: readonly VoiceTurn[]) => string | undefined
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
  const last = snap.turns.findLast((turn) => turn.shown !== "")
  const caption = snap.failed
    ? "The call did not connect. Try again."
    : snap.state === "connecting" && !last
      ? "Connecting…"
      : !live
        ? snap.ended
          ? (props.summary?.(snap.turns) ?? "Call ended")
          : (props.description ?? "Ask a question out loud.")
        : last
          ? last.shown + (last.interrupted ? "…" : "")
          : ""
  const lines = snap.ended ? [] : suggestedLines(props.suggestions, snap.turns)
  const speak = (line: string) => {
    if (!live) engine.start()
    engine.say(line, true)
  }
  const send = (event: FormEvent) => {
    event.preventDefault()
    engine.say(draft)
    setDraft("")
  }

  return (
    <section
      data-slot="voice-session"
      data-state={snap.state}
      data-hearing={snap.hearing ? "" : undefined}
      data-ended={!live && snap.ended ? "" : undefined}
      data-transcript={open ? "open" : "closed"}
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="voice-session-header">
        <h2 id={`${id}-title`} data-slot="voice-session-title">
          {name}
        </h2>
        <span data-slot="voice-session-time">
          {live && snap.state !== "connecting" ? formatCallTime(snap.elapsed) : ""}
          {!live && snap.ended ? `Call ended, ${formatCallTime(snap.elapsed)}` : ""}
        </span>
      </header>

      <div data-slot="voice-session-stage">
        <div data-slot="voice-session-orb">
          <VoiceVisualizer state={snap.state} levels={snap.levels} bars={snap.levels.length} size="lg" label={name} />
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
          {snap.ended ? null : (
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
          )}
        </div>
      </div>

      {props.suggestions ? (
        <div data-slot="voice-session-say" role="group" aria-label="Say">
          {lines.map((line) => (
            <Button key={line} variant="secondary" size="sm" disabled={snap.muted} onClick={() => speak(line)}>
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
          onPressedChange={(pressed) => engine.setMuted(!pressed)}
        >
          <svg viewBox="0 0 16 16" {...icon}>
            <rect x="6" y="2" width="4" height="8" rx="2" />
            <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2" />
            {snap.muted ? <path d="m2.5 2.5 11 11" /> : null}
          </svg>
        </Toggle>
        {live || snap.ended ? (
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
        ) : null}
        <Button
          data-sd-voice-call=""
          variant={live ? "danger" : "primary"}
          onClick={() => (live ? engine.end() : engine.start())}
        >
          <svg viewBox="0 0 16 16" data-sd-voice-phone="" {...icon}>
            <path d="M5.6 2.5H3.7c-.7 0-1.2.6-1.2 1.3 0 5.4 4.3 9.7 9.7 9.7.7 0 1.3-.5 1.3-1.2v-1.9l-3-1.2-1.2 1.4a8.3 8.3 0 0 1-3.9-3.9l1.4-1.2z" />
          </svg>
          {live ? "End call" : snap.ended ? "Call again" : "Start call"}
        </Button>
      </div>
    </section>
  )
}
