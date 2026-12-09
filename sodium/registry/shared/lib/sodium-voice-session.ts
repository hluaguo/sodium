/**
 * Framework-independent call engine for Sodium's VoiceSession block:
 * connection, turn taking, barge-in, live captions and speech levels.
 */
import { syntheticLevels, type VoiceState } from "./sodium-voice-visualizer"

export type VoiceTurn = {
  id: string
  speaker: "agent" | "person"
  /** The full line. */
  text: string
  /** What has been spoken so far. Equals `text` once the line is finished. */
  shown: string
  /** The person spoke over the agent before it finished. */
  interrupted?: boolean
}

export type VoiceSessionSnapshot = {
  state: VoiceState
  muted: boolean
  turns: VoiceTurn[]
  /** Loudness per bar while the agent speaks. */
  levels: number[]
  /** Seconds since the call connected. */
  elapsed: number
  /** A call has ended and its transcript is still showing. */
  ended: boolean
}

export type VoiceSessionOptions = {
  /** Bars in the visualizer. Defaults to 5. */
  bars?: number
  /** First line once connected, unless the person already spoke while connecting. */
  greeting?: string
  /** Produces the agent's reply to what the person said. */
  respond: (utterance: string, turns: readonly VoiceTurn[]) => string | Promise<string>
  /** Connects the call. Defaults to a short simulated delay. */
  connect?: () => void | Promise<void>
  onStart?: () => void
  onEnd?: (turns: VoiceTurn[]) => void
}

export type VoiceSession = {
  snapshot: () => VoiceSessionSnapshot
  start: () => void
  end: () => void
  /** Something the person said (or typed). Interrupts the agent if it is speaking. */
  say: (text: string) => void
  setMuted: (muted: boolean) => void
  destroy: () => void
}

const LEVEL_INTERVAL = 80
const MIN_THINKING = 700
const CONNECT_DELAY = 900

/** How long a line takes to say, in milliseconds. */
export function speechDuration(text: string): number {
  return Math.min(9000, Math.max(1200, text.length * 55))
}

/** The words of `text` spoken after `progress` (0–1) of its duration. */
export function spokenWords(text: string, progress: number): string {
  if (progress >= 1) return text
  const words = text.split(" ")
  return words.slice(0, Math.max(0, Math.floor(words.length * progress))).join(" ")
}

/** `m:ss` call time. */
export function formatCallTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}

export function createVoiceSession(
  options: () => VoiceSessionOptions,
  onChange: (snapshot: VoiceSessionSnapshot) => void,
): VoiceSession {
  const bars = () => Math.max(1, Math.round(options().bars ?? 5))
  const silence = () => Array.from({ length: bars() }, () => 0)
  let snap: VoiceSessionSnapshot = {
    state: "disconnected",
    muted: false,
    turns: [],
    levels: silence(),
    elapsed: 0,
    ended: false,
  }
  let generation = 0
  let counter = 0
  let queued: string[] = []
  let speech: ReturnType<typeof setInterval> | undefined
  let clock: ReturnType<typeof setInterval> | undefined

  const emit = (patch: Partial<VoiceSessionSnapshot>) => {
    snap = { ...snap, ...patch }
    onChange(snap)
  }
  const nextId = () => `turn-${++counter}`

  const stopSpeech = (interrupted: boolean) => {
    if (speech === undefined) return
    clearInterval(speech)
    speech = undefined
    const turns = snap.turns.map((turn, index) =>
      index === snap.turns.length - 1 && turn.speaker === "agent" && turn.shown !== turn.text
        ? { ...turn, interrupted }
        : turn,
    )
    emit({ turns, levels: silence() })
  }

  const speak = (text: string, token: number) => {
    const turn: VoiceTurn = { id: nextId(), speaker: "agent", text, shown: "" }
    emit({ state: "speaking", turns: [...snap.turns, turn] })
    const started = performance.now()
    const duration = speechDuration(text)
    speech = setInterval(() => {
      if (token !== generation) return
      const time = performance.now() - started
      const progress = time / duration
      const turns = snap.turns.map((item) =>
        item.id === turn.id ? { ...item, shown: spokenWords(text, progress) } : item,
      )
      if (progress >= 1) {
        clearInterval(speech)
        speech = undefined
        emit({ state: "listening", turns, levels: silence() })
      } else emit({ turns, levels: syntheticLevels(time, bars()) })
    }, LEVEL_INTERVAL)
  }

  const reply = async (utterance: string, recorded = false) => {
    const token = ++generation
    stopSpeech(true)
    const turn: VoiceTurn = { id: nextId(), speaker: "person", text: utterance, shown: utterance }
    emit({ state: "thinking", turns: recorded ? snap.turns : [...snap.turns, turn] })
    const started = performance.now()
    let answer: string
    try {
      answer = await options().respond(utterance, snap.turns)
    } catch {
      answer = "Sorry, I lost that. Could you say it again?"
    }
    const wait = MIN_THINKING - (performance.now() - started)
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
    if (token !== generation || snap.state === "disconnected") return
    speak(answer, token)
  }

  return {
    snapshot: () => snap,
    start() {
      if (snap.state !== "disconnected") return
      const token = ++generation
      queued = []
      emit({ state: "connecting", turns: [], elapsed: 0, ended: false, levels: silence() })
      options().onStart?.()
      const connect = options().connect ?? (() => new Promise<void>((resolve) => setTimeout(resolve, CONNECT_DELAY)))
      void Promise.resolve(connect()).then(() => {
        if (token !== generation || snap.state !== "connecting") return
        const started = performance.now()
        clock = setInterval(() => emit({ elapsed: (performance.now() - started) / 1000 }), 1000)
        // Anything said while connecting was buffered: answer it instead of greeting.
        const pending = queued.join(" ")
        queued = []
        if (pending) void reply(pending, true)
        else if (options().greeting) speak(options().greeting!, token)
        else emit({ state: "listening" })
      })
    },
    end() {
      if (snap.state === "disconnected") return
      generation++
      queued = []
      stopSpeech(true)
      clearInterval(clock)
      clock = undefined
      emit({ state: "disconnected", ended: true, levels: silence() })
      options().onEnd?.(snap.turns)
    },
    say(text) {
      const utterance = text.trim()
      if (!utterance || snap.state === "disconnected") return
      if (snap.state === "connecting") {
        queued.push(utterance)
        emit({ turns: [...snap.turns, { id: nextId(), speaker: "person", text: utterance, shown: utterance }] })
        return
      }
      void reply(utterance)
    },
    setMuted(muted) {
      if (muted !== snap.muted) emit({ muted })
    },
    destroy() {
      generation++
      clearInterval(speech)
      clearInterval(clock)
    },
  }
}
