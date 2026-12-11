import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type SignalFieldOptions = {
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}

const paths = [
  "M0 36 C15.2 36 22.9 21 38.1 21 C53.3 21 61.0 21 76.2 21 C91.4 21 99.0 42 114.3 42 C129.5 42 137.1 34 152.4 34 C167.6 34 175.2 12 190.5 12 C205.7 12 213.3 52 228.6 52 C243.8 52 251.4 26 266.7 26 C281.9 26 289.5 33 304.8 33 C320.0 33 327.6 20 342.9 20 C358.1 20 365.7 49 381.0 49 C396.2 49 403.8 18 419.0 18 C434.3 18 441.9 30 457.1 30 C472.4 30 480.0 8 495.2 8 C510.5 8 518.1 52 533.3 52 C548.6 52 556.2 34 571.4 34 C586.7 34 594.3 45 609.5 45 C624.8 45 632.4 19 647.6 19 C662.9 19 670.5 34 685.7 34 C701.0 34 708.6 27 723.8 27 C739.0 27 746.7 45 761.9 45 C777.1 45 784.8 30 800.0 30",
  "M0 30 C18.8 30 28.2 44 47.1 44 C65.9 44 75.3 18 94.1 18 C112.9 18 122.4 32 141.2 32 C160.0 32 169.4 48 188.2 48 C207.1 48 216.5 13 235.3 13 C254.1 13 263.5 42 282.4 42 C301.2 42 310.6 30 329.4 30 C348.2 30 357.6 48 376.5 48 C395.3 48 404.7 12 423.5 12 C442.4 12 451.8 34 470.6 34 C489.4 34 498.8 23 517.6 23 C536.5 23 545.9 50 564.7 50 C583.5 50 592.9 18 611.8 18 C630.6 18 640.0 44 658.8 44 C677.6 44 687.1 22 705.9 22 C724.7 22 734.1 36 752.9 36 C771.8 36 781.2 28 800.0 28",
  "M0 42 C15.2 42 22.9 27 38.1 27 C53.3 27 61.0 42 76.2 42 C91.4 42 99.0 16 114.3 16 C129.5 16 137.1 30 152.4 30 C167.6 30 175.2 49 190.5 49 C205.7 49 213.3 16 228.6 16 C243.8 16 251.4 42 266.7 42 C281.9 42 289.5 22 304.8 22 C320.0 22 327.6 37 342.9 37 C358.1 37 365.7 12 381.0 12 C396.2 12 403.8 45 419.0 45 C434.3 45 441.9 32 457.1 32 C472.4 32 480.0 50 495.2 50 C510.5 50 518.1 18 533.3 18 C548.6 18 556.2 35 571.4 35 C586.7 35 594.3 48 609.5 48 C624.8 48 632.4 20 647.6 20 C662.9 20 670.5 32 685.7 32 C701.0 32 708.6 15 723.8 15 C739.0 15 746.7 40 761.9 40 C777.1 40 784.8 37 800.0 37",
  "M0 32 C20.0 32 30.0 50 50.0 50 C70.0 50 80.0 25 100.0 25 C120.0 25 130.0 43 150.0 43 C170.0 43 180.0 16 200.0 16 C220.0 16 230.0 47 250.0 47 C270.0 47 280.0 28 300.0 28 C320.0 28 330.0 42 350.0 42 C370.0 42 380.0 16 400.0 16 C420.0 16 430.0 36 450.0 36 C470.0 36 480.0 48 500.0 48 C520.0 48 530.0 12 550.0 12 C570.0 12 580.0 35 600.0 35 C620.0 35 630.0 20 650.0 20 C670.0 20 680.0 44 700.0 44 C720.0 44 730.0 25 750.0 25 C770.0 25 780.0 32 800.0 32",
] as const

export function signalTraceMask(index: number, traceWidth = 3) {
  const width = Number.isFinite(traceWidth) ? Math.max(0.5, Math.min(traceWidth, 8)) : 3
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 64" preserveAspectRatio="none"><path d="${paths[index]}" fill="none" stroke="white" stroke-width="${width}" stroke-linejoin="round"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export const signalFieldPrimitive = definePrimitive({
  name: "signal-field",
  controlled: ["paused"],
  options: {
    paused: "boolean",
    defaultPaused: "boolean",
    onPausedChange: "callback",
  },
  state: (options: SignalFieldOptions) => ({
    paused: options.paused ?? options.defaultPaused ?? false,
  }),
  sync: (options) => (options.paused === undefined ? {} : { paused: options.paused }),
  api: (context) => {
    const change = (paused: boolean) => {
      if (context.options().paused === undefined) context.store.set({ paused })
      context.options().onPausedChange?.(paused)
    }
    return { pause: () => change(true), play: () => change(false) }
  },
  agent: { actions: ["pause", "play"] },
  slots: (slot) => ({
    root: slot<{}, { paused: boolean }>({
      role: "group",
      attrs: (state) => ({ "data-paused": state.paused ? "" : undefined }),
      state: (state) => ({ paused: state.paused }),
      bind: (el) => observeMotion(el),
    }),
  }),
})
