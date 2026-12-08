import type { JSX } from "@solidjs/web"
import { Show } from "solid-js"

/** Canonical 32x32 Spectral Doublet vector paths (180-deg symmetric kinetic S-rails + 589 nm D-line dot). */
export const DOUBLET_UPPER_PATH =
  "M25.6 4A1.9 1.9 0 0 1 25.6 7.8H9.5A1.7 1.7 0 0 0 9.5 11.2H19.8A1.9 1.9 0 0 1 19.8 15H9.5A5.5 5.5 0 0 1 9.5 4H25.6Z"
export const DOUBLET_LOWER_PATH =
  "M6.4 28A1.9 1.9 0 0 1 6.4 24.2H22.5A1.7 1.7 0 0 0 22.5 20.8H12.2A1.9 1.9 0 0 1 12.2 17H22.5A5.5 5.5 0 0 1 22.5 28H6.4Z"

export type SodiumMarkProps = {
  size?: number
  mono?: boolean
  tile?: boolean
  class?: string
  "aria-label"?: string
}

/** Sodium's Spectral Doublet brand mark. */
export function SodiumMark(props: SodiumMarkProps): JSX.Element {
  return (
    <svg
      class={["sd-brand-mark", props.class]}
      width={props.size ?? 24}
      height={props.size ?? 24}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden={props["aria-label"] ? undefined : "true"}
      aria-label={props["aria-label"]}
      role={props["aria-label"] ? "img" : undefined}
    >
      <Show
        when={props.tile}
        fallback={
          <>
            <path d={DOUBLET_UPPER_PATH} fill="currentColor" />
            <path d={DOUBLET_LOWER_PATH} fill="currentColor" />
            <circle
              cx="25.6"
              cy="13.1"
              r="1.9"
              class={props.mono ? undefined : "sd-brand-signal"}
              fill={props.mono ? "currentColor" : "var(--site-signal, #D98218)"}
            />
          </>
        }
      >
        <rect width="32" height="32" rx="7.5" fill="currentColor" />
        <g transform="translate(3.52 3.52) scale(0.78)">
          <path d={DOUBLET_UPPER_PATH} fill="var(--brand-tile-fg, var(--sd-bg, #FAF9F6))" />
          <path d={DOUBLET_LOWER_PATH} fill="var(--brand-tile-fg, var(--sd-bg, #FAF9F6))" />
          <circle
            cx="25.6"
            cy="13.1"
            r="1.9"
            class={props.mono ? undefined : "sd-brand-signal"}
            fill={props.mono ? "var(--brand-tile-fg, var(--sd-bg, #FAF9F6))" : "var(--site-signal-inv, #F0A030)"}
          />
        </g>
      </Show>
    </svg>
  )
}

export type BrandAsset = {
  id: string
  name: string
  usage: string
  spec: string
  href: string
  filename: string
  svg: (surface: "light" | "dark") => string
}

export const SODIUM_BRAND_ASSETS: BrandAsset[] = [
  {
    id: "lockup",
    name: "Primary Lockup",
    usage: "Headers, docs & press",
    spec: "Min 96px",
    href: "/brand/sodium-lockup-light.svg",
    filename: "sodium-lockup.svg",
    svg: (surface) => {
      const ink = surface === "dark" ? "#F4F2EC" : "#191816"
      const dot = surface === "dark" ? "#F0A030" : "#D98218"
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 32" fill="none"><g transform="translate(2 2) scale(0.875)"><path d="${DOUBLET_UPPER_PATH}" fill="${ink}"/><path d="${DOUBLET_LOWER_PATH}" fill="${ink}"/><circle cx="25.6" cy="13.1" r="1.9" fill="${dot}"/></g><text x="38" y="22.5" fill="${ink}" font-family="Archivo, ui-sans-serif, system-ui, sans-serif" font-size="19" font-weight="600" letter-spacing="-0.025em">Sodium</text></svg>`
    },
  },
  {
    id: "signal",
    name: "Signal Mark",
    usage: "Navigation & hero",
    spec: "Min 20px · 589 nm",
    href: "/brand/sodium-mark.svg",
    filename: "sodium-mark.svg",
    svg: (surface) => {
      const ink = surface === "dark" ? "#F4F2EC" : "#191816"
      const dot = surface === "dark" ? "#F0A030" : "#D98218"
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><path d="${DOUBLET_UPPER_PATH}" fill="${ink}"/><path d="${DOUBLET_LOWER_PATH}" fill="${ink}"/><circle cx="25.6" cy="13.1" r="1.9" fill="${dot}"/></svg>`
    },
  },
  {
    id: "app-icon",
    name: "App Tile",
    usage: "Favicons & avatars",
    spec: "32×32 · rx 7.5",
    href: "/brand/sodium-app-icon.svg",
    filename: "sodium-app-icon.svg",
    svg: (surface) => {
      const bg = surface === "dark" ? "#FAF9F6" : "#191816"
      const fg = surface === "dark" ? "#191816" : "#FAF9F6"
      const dot = surface === "dark" ? "#D98218" : "#F0A030"
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7.5" fill="${bg}"/><g transform="translate(3.52 3.52) scale(0.78)"><path d="${DOUBLET_UPPER_PATH}" fill="${fg}"/><path d="${DOUBLET_LOWER_PATH}" fill="${fg}"/><circle cx="25.6" cy="13.1" r="1.9" fill="${dot}"/></g></svg>`
    },
  },
  {
    id: "mono",
    name: "Monochrome Mark",
    usage: "Single-ink & print",
    spec: "currentColor",
    href: "/brand/sodium-mark-mono.svg",
    filename: "sodium-mark-mono.svg",
    svg: () =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><path d="${DOUBLET_UPPER_PATH}" fill="currentColor"/><path d="${DOUBLET_LOWER_PATH}" fill="currentColor"/><circle cx="25.6" cy="13.1" r="1.9" fill="currentColor"/></svg>`,
  },
]

export type BrandSwatch = {
  id: string
  name: string
  darkName: string
  token: string
  hex: string
  oklch: string
  role: string
  darkHex: string
  darkOklch: string
}

export const SODIUM_BRAND_PALETTE: BrandSwatch[] = [
  {
    id: "basalt",
    name: "Basalt",
    darkName: "Chalk",
    token: "--sd-fg",
    hex: "#191816",
    oklch: "oklch(0.208 0.005 78)",
    role: "Primary ink & solid controls",
    darkHex: "#F4F2EC",
    darkOklch: "oklch(0.958 0.007 85)",
  },
  {
    id: "quartz",
    name: "Quartz",
    darkName: "Drift",
    token: "--sd-muted-fg",
    hex: "#6C6962",
    oklch: "oklch(0.525 0.01 82)",
    role: "Secondary copy & metadata",
    darkHex: "#9B978D",
    darkOklch: "oklch(0.678 0.012 85)",
  },
  {
    id: "pebble",
    name: "Pebble",
    darkName: "Seam",
    token: "--sd-border",
    hex: "#E4E1D8",
    oklch: "oklch(0.908 0.01 86)",
    role: "Hairlines & input borders",
    darkHex: "#2E2C27",
    darkOklch: "oklch(0.292 0.008 82)",
  },
  {
    id: "limestone",
    name: "Limestone",
    darkName: "Ash",
    token: "--sd-muted",
    hex: "#F1EFE9",
    oklch: "oklch(0.952 0.008 86)",
    role: "Muted stage & pill fills",
    darkHex: "#201F1C",
    darkOklch: "oklch(0.236 0.006 80)",
  },
  {
    id: "alabaster",
    name: "Alabaster",
    darkName: "Obsidian",
    token: "--sd-bg",
    hex: "#FAF9F6",
    oklch: "oklch(0.985 0.005 88)",
    role: "Primary warm canvas",
    darkHex: "#141311",
    darkOklch: "oklch(0.184 0.005 78)",
  },
  {
    id: "d-line",
    name: "D-Line 589 nm",
    darkName: "D-Line 589 nm",
    token: "--site-signal",
    hex: "#D98218",
    oklch: "oklch(0.675 0.165 67)",
    role: "Spectral ignition dot & live status",
    darkHex: "#F0A030",
    darkOklch: "oklch(0.755 0.16 70)",
  },
]

export type BrandTypeSpec = {
  id: "display" | "sans" | "mono"
  name: string
  role: string
  token: string
  stack: string
  weights: number[]
  sample: string
  specimen: string
  scale: { role: string; size: string; weight: number; tracking: string; sample: string }[]
}

export const SODIUM_BRAND_TYPOGRAPHY: BrandTypeSpec[] = [
  {
    id: "display",
    name: "Archivo",
    role: "Wordmark & display headlines",
    token: "--site-font-display",
    stack: '"Archivo", ui-sans-serif, system-ui, sans-serif',
    weights: [500, 600, 700],
    sample: "Built for people. Operable by agents.",
    specimen: "Aa Bb Cc 11",
    scale: [
      {
        role: "Hero",
        size: "clamp(2rem, 4vw, 3rem)",
        weight: 600,
        tracking: "-0.03em",
        sample: "Spatially continuous minimalism",
      },
      {
        role: "Section",
        size: "1.5rem",
        weight: 600,
        tracking: "-0.025em",
        sample: "One design across React and Solid",
      },
      { role: "Wordmark", size: "1.125rem", weight: 600, tracking: "-0.02em", sample: "Sodium" },
    ],
  },
  {
    id: "sans",
    name: "Inter",
    role: "UI chrome & documentation prose",
    token: "--site-font-sans",
    stack: '"Inter", ui-sans-serif, system-ui, sans-serif',
    weights: [400, 500, 600],
    sample: "Copy-in components and blocks for React 19 and Solid 2 on UI SDK.",
    specimen: "Aa Bb Cc 09",
    scale: [
      {
        role: "Lead",
        size: "1.125rem",
        weight: 400,
        tracking: "-0.01em",
        sample: "Keyboard-complete, plain CSS, typed agent bridge.",
      },
      {
        role: "Body",
        size: "0.9375rem",
        weight: 400,
        tracking: "0",
        sample: "Neutral mineral contrast built for quiet interfaces.",
      },
      {
        role: "Control",
        size: "0.875rem",
        weight: 500,
        tracking: "-0.005em",
        sample: "Browse components · Copy prompt",
      },
    ],
  },
  {
    id: "mono",
    name: "IBM Plex Mono",
    role: "Atomic specs, code & agent snapshots",
    token: "--site-font-mono",
    stack: '"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace',
    weights: [400, 500, 600],
    sample: "Na 11 · 22.990 u · λ = 588.995 / 589.592 nm",
    specimen: "01 22.990 Na",
    scale: [
      { role: "Code", size: "0.875rem", weight: 400, tracking: "0", sample: 'sodiumAgent.act("Mode", "armed")' },
      {
        role: "Token",
        size: "0.75rem",
        weight: 500,
        tracking: "0.02em",
        sample: "--site-signal: oklch(0.675 0.165 67);",
      },
    ],
  },
]

export const SODIUM_BRAND_CSS = `/* Sodium — Spectral Doublet website brand tokens */
:root {
  --site-font-display: "Archivo", ui-sans-serif, system-ui, sans-serif;
  --site-font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --site-font-mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace;

  /* Warm mineral monochrome (light) */
  --sd-bg: oklch(0.985 0.005 88);        /* #FAF9F6 Alabaster */
  --sd-surface: oklch(0.996 0.003 88);   /* #FDFCF9 Paper */
  --sd-fg: oklch(0.208 0.005 78);        /* #191816 Basalt */
  --sd-muted: oklch(0.952 0.008 86);     /* #F1EFE9 Limestone */
  --sd-muted-fg: oklch(0.525 0.01 82);   /* #6C6962 Quartz */
  --sd-border: oklch(0.908 0.01 86);     /* #E4E1D8 Pebble */
  --site-signal: oklch(0.675 0.165 67);  /* #D98218 589 nm D-Line */
}

:root[data-theme="dark"] {
  --sd-bg: oklch(0.184 0.005 78);        /* #141311 Obsidian */
  --sd-surface: oklch(0.214 0.005 80);   /* #1A1916 Slate */
  --sd-fg: oklch(0.958 0.007 85);        /* #F4F2EC Chalk */
  --sd-muted: oklch(0.236 0.006 80);     /* #201F1C Ash */
  --sd-muted-fg: oklch(0.678 0.012 85);  /* #9B978D Drift */
  --sd-border: oklch(0.292 0.008 82);    /* #2E2C27 Seam */
  --site-signal: oklch(0.755 0.16 70);   /* #F0A030 589 nm D-Line */
}`
