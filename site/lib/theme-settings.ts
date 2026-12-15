export const defaultTheme = { radius: 12, height: 36, padding: 24, light: 20.9, dark: 96 }
export type ThemeSettings = typeof defaultTheme & { preset?: string }

const mineral = {
  "--sd-bg": "light-dark(oklch(99% 0.003 85), oklch(18.4% 0.005 78))",
  "--sd-surface": "light-dark(oklch(100% 0 0), oklch(21.4% 0.005 80))",
  "--sd-fg": "light-dark(oklch(21% 0.005 80), oklch(95.8% 0.007 85))",
}
const ink = {
  "--sd-bg": "light-dark(white, oklch(12% 0 0))",
  "--sd-fg": "light-dark(oklch(12% 0 0), white)",
  "--sd-border-control": "light-dark(oklch(32% 0 0), oklch(80% 0 0))",
}

type Preset = { name: string; settings: ThemeSettings; tokens: Record<`--sd-${string}`, string> }

export const themePresets: Preset[] = [
  { name: "Sodium", settings: defaultTheme, tokens: mineral },
  {
    name: "Glyph Studio",
    settings: { preset: "glyph-studio", radius: 8, height: 32, padding: 20, light: 20, dark: 96 },
    tokens: { ...ink, "--sd-font": "var(--sd-font-mono)" },
  },
  {
    name: "Editorial Paper",
    settings: { preset: "editorial-paper", radius: 16, height: 40, padding: 28, light: 32, dark: 88 },
    tokens: {
      "--sd-bg": "light-dark(oklch(97% 0.014 85), oklch(23% 0.012 75))",
      "--sd-surface": "light-dark(oklch(99% 0.009 85), oklch(27% 0.012 75))",
      "--sd-fg": "light-dark(oklch(29% 0.014 75), oklch(92% 0.014 85))",
    },
  },
  {
    name: "Sharp Brutal",
    settings: { preset: "sharp-brutal", radius: 0, height: 32, padding: 24, light: 20, dark: 96 },
    tokens: { ...ink, "--sd-border": "var(--sd-border-control)" },
  },
  {
    name: "Soft Pill",
    settings: { preset: "soft-pill", radius: 20, height: 44, padding: 28, light: 36, dark: 84 },
    tokens: mineral,
  },
  {
    name: "Compact Ops",
    settings: { preset: "compact-ops", radius: 8, height: 28, padding: 16, light: 24, dark: 92 },
    tokens: mineral,
  },
]

export function themePreset(id?: string) {
  return themePresets.find(({ settings }) => settings.preset === id) ?? themePresets[0]!
}

export const themeControls = [
  { key: "radius", label: "Corner radius", min: 0, max: 24, step: 4, unit: "px" },
  { key: "height", label: "Control height", min: 28, max: 52, step: 4, unit: "px" },
  { key: "padding", label: "Block padding", min: 16, max: 36, step: 4, unit: "px" },
  { key: "light", label: "Light mode primary", min: 20, max: 40, step: 0.1, unit: "%" },
  { key: "dark", label: "Dark mode primary", min: 72, max: 96, step: 1, unit: "%" },
] as const

export function readAppearance(params: URLSearchParams) {
  const settings = { ...themePreset(params.get("preset") ?? undefined).settings }
  for (const { key, min, max, step } of themeControls) {
    const raw = params.get(key)
    if (!raw || !/^\d+(?:\.\d)?$/.test(raw)) continue
    const value = Number(raw)
    if (value >= min && value <= max && (value * 10 - min * 10) % (step * 10) === 0) settings[key] = value
  }
  if (settings.preset || themeControls.some(({ key }) => settings[key] !== defaultTheme[key])) return settings
}

export function themeUrl(settings: ThemeSettings, base = location.origin + "/docs/theming") {
  const url = new URL(base)
  const preset = themePreset(settings.preset).settings
  if (preset.preset) url.searchParams.set("preset", preset.preset)
  else url.searchParams.delete("preset")
  for (const { key } of themeControls) {
    if (settings[key] === preset[key]) url.searchParams.delete(key)
    else url.searchParams.set(key, String(settings[key]))
  }
  return url.href
}

const rem = (px: number) => px / 16 + "rem"

export function themeVars({ preset, radius, height, padding, light, dark }: ThemeSettings) {
  const corner = (size: number) => rem(4 * Math.round((size * radius) / (4 * defaultTheme.radius)))
  return {
    ...themePreset(preset).tokens,
    "--sd-radius-sm": corner(8),
    "--sd-radius": rem(radius),
    "--sd-radius-lg": corner(16),
    "--sd-radius-xl": corner(24),
    "--sd-radius-2xl": corner(40),
    "--sd-block-radius": "var(--sd-radius-xl)",
    "--sd-control-sm": rem(Math.max(24, height - 8)),
    "--sd-control-md": rem(height),
    "--sd-control-lg": rem(height + 8),
    "--sd-block-padding": rem(padding),
    "--sd-block-padding-compact": rem(Math.max(12, padding - 8)),
    "--sd-block-gap": rem(padding),
    "--sd-primary": `light-dark(oklch(${light}% 0 0), oklch(${dark}% 0 0))`,
  }
}

export function themeCss(settings: ThemeSettings) {
  const vars = Object.entries(themeVars(settings)).map(([name, value]) => `  ${name}: ${value};`)
  return [":root {", ...vars, "}"].join("\n")
}
