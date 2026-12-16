export const heroComponents = [
  "dynamic-island",
  "split-flap",
  "flip-card",
  "dot-matrix",
  "text-morph",
  "otp-input",
  "animated-number",
  "thinking-indicator",
  "tool-call",
  "run-status",
] as const

export type HeroComponentName = (typeof heroComponents)[number]

export type HeroDemo = {
  name: HeroComponentName
  after: (ms: number, fn: () => void) => void
  reduced: () => boolean
  fieldEffect: (effect: "gather" | "ripple") => void
  play?: () => void
}
