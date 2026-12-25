import { syntheticLevels, type VoiceState } from "./sodium-voice-visualizer"

export type VoiceTurn = {
  id: string
  speaker: "agent" | "person"
  text: string
  shown: string
  interrupted?: boolean
}

export type VoiceSuggestions = string[] | ((turns: readonly VoiceTurn[]) => string[])

export type VoiceSessionSnapshot = {
  state: VoiceState
  muted: boolean
  turns: VoiceTurn[]
  levels: number[]
  hearing: boolean
  elapsed: number
  ended: boolean
  failed: boolean
}

export type VoiceSessionOptions = {
  bars?: number
  greeting?: string
  respond: (utterance: string, turns: readonly VoiceTurn[]) => string | Promise<string>
  connect?: () => void | Promise<void>
  onStart?: () => void
  onEnd?: (turns: VoiceTurn[]) => void
}

export type VoiceSession = {
  snapshot: () => VoiceSessionSnapshot
  start: () => void
  end: () => void
  say: (text: string, spoken?: boolean) => void
  setMuted: (muted: boolean) => void
  destroy: () => void
}

const LEVEL_INTERVAL = 80
const MIN_THINKING = 700
const CONNECT_DELAY = 900

export function speechDuration(text: string): number {
  return Math.min(9000, Math.max(1200, text.length * 55))
}

export function spokenWords(text: string, progress: number): string {
  if (progress >= 1) return text
  const words = text.split(" ")
  return words.slice(0, Math.max(0, Math.floor(words.length * progress))).join(" ")
}

export const suggestedLines = (suggestions: VoiceSuggestions | undefined, turns: readonly VoiceTurn[]) =>
  typeof suggestions === "function" ? suggestions(turns) : (suggestions ?? [])

export function restingLevels(count: number): number[] {
  return Array.from({ length: count }, (_, index) => {
    const position = count === 1 ? 0.5 : index / (count - 1)
    return Math.sin(position * Math.PI) * (0.16 + 0.3 * Math.sin(position * Math.PI * 5.2) ** 2)
  })
}

export function formatCallTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}

export function createVoiceSession(
  options: () => VoiceSessionOptions,
  onChange: (snapshot: VoiceSessionSnapshot) => void,
): VoiceSession {
  const bars = () => Math.max(1, Math.round(options().bars ?? 29))
  const silence = () => Array.from({ length: bars() }, () => 0)
  let snap: VoiceSessionSnapshot = {
    state: "disconnected",
    muted: false,
    turns: [],
    levels: restingLevels(bars()),
    hearing: false,
    elapsed: 0,
    ended: false,
    failed: false,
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
    emit({ turns, hearing: false, levels: silence() })
  }

  const play = (turn: VoiceTurn, duration: number, token: number, finish: () => void) => {
    const started = performance.now()
    speech = setInterval(() => {
      if (token !== generation) return
      const time = performance.now() - started
      const progress = time / duration
      const turns = snap.turns.map((item) =>
        item.id === turn.id ? { ...item, shown: spokenWords(turn.text, progress) } : item,
      )
      if (progress < 1) {
        emit({ turns, levels: syntheticLevels(time, bars()) })
        return
      }
      clearInterval(speech)
      speech = undefined
      emit({ turns, hearing: false, levels: silence() })
      finish()
    }, LEVEL_INTERVAL)
  }

  const speak = (text: string, token: number) => {
    const turn: VoiceTurn = { id: nextId(), speaker: "agent", text, shown: "" }
    emit({ state: "speaking", turns: [...snap.turns, turn] })
    play(turn, speechDuration(text), token, () => emit({ state: "listening" }))
  }

  const hear = (text: string) => {
    const token = ++generation
    stopSpeech(true)
    const turn: VoiceTurn = { id: nextId(), speaker: "person", text, shown: "" }
    emit({ state: "listening", hearing: true, turns: [...snap.turns, turn] })
    play(turn, speechDuration(text) * 0.7, token, () => void reply(text, true))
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
      emit({ state: "connecting", turns: [], elapsed: 0, ended: false, failed: false, levels: silence() })
      options().onStart?.()
      const connect = options().connect ?? (() => new Promise<void>((resolve) => setTimeout(resolve, CONNECT_DELAY)))
      void Promise.resolve()
        .then(connect)
        .then(
          () => {
            if (token !== generation || snap.state !== "connecting") return
            const started = performance.now()
            clock = setInterval(() => emit({ elapsed: (performance.now() - started) / 1000 }), 1000)
            const pending = queued.join(" ")
            queued = []
            if (pending) void reply(pending, true)
            else if (options().greeting) speak(options().greeting!, token)
            else emit({ state: "listening" })
          },
          () => {
            if (token !== generation) return
            queued = []
            emit({ state: "disconnected", turns: [], failed: true, levels: restingLevels(bars()) })
          },
        )
    },
    end() {
      if (snap.state === "disconnected") return
      generation++
      queued = []
      stopSpeech(true)
      clearInterval(clock)
      clock = undefined
      emit({ state: "disconnected", ended: true, levels: restingLevels(bars()) })
      options().onEnd?.(snap.turns)
    },
    say(text, spoken = false) {
      const utterance = text.trim()
      if (!utterance || snap.state === "disconnected") return
      if (snap.state === "connecting") {
        queued.push(utterance)
        emit({ turns: [...snap.turns, { id: nextId(), speaker: "person", text: utterance, shown: utterance }] })
        return
      }
      if (spoken) hear(utterance)
      else void reply(utterance)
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
