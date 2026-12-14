export const defaultTheme = { radius: 12, height: 36, padding: 24, light: 20.9, dark: 96 }
export type ThemeSettings = typeof defaultTheme

export const themeControls = [
  { key: "radius", label: "Corner radius", min: 0, max: 24, step: 4, unit: "px" },
  { key: "height", label: "Control height", min: 28, max: 52, step: 4, unit: "px" },
  { key: "padding", label: "Block padding", min: 16, max: 36, step: 4, unit: "px" },
  { key: "light", label: "Light mode primary", min: 20, max: 40, step: 0.1, unit: "%" },
  { key: "dark", label: "Dark mode primary", min: 72, max: 96, step: 1, unit: "%" },
] as const

export const themePresets = [
  { name: "Default", settings: defaultTheme },
  { name: "Compact", settings: { radius: 8, height: 32, padding: 16, light: 24, dark: 90 } },
  { name: "Soft", settings: { radius: 20, height: 44, padding: 28, light: 36, dark: 82 } },
]

export function sameTheme(a: ThemeSettings, b: ThemeSettings) {
  return themeControls.every(({ key }) => a[key] === b[key])
}

export function readAppearance(params: URLSearchParams) {
  const settings = { ...defaultTheme }
  for (const { key, min, max, step } of themeControls) {
    const raw = params.get(key)
    if (!raw || !/^\d+(?:\.\d)?$/.test(raw)) continue
    const value = Number(raw)
    if (value >= min && value <= max && (value * 10 - min * 10) % (step * 10) === 0) settings[key] = value
  }
  return sameTheme(settings, defaultTheme) ? undefined : settings
}

export function withAppearance(url: string, settings?: ThemeSettings) {
  if (!settings) return url
  const params = new URLSearchParams()
  for (const { key } of themeControls) {
    if (settings[key] !== defaultTheme[key]) params.set(key, String(settings[key]))
  }
  if (!params.size) return url
  return url + (url.includes("?") ? "&" : "?") + params
}

const rem = (px: number) => px / 16 + "rem"

export function themeVars({ radius, height, padding, light, dark }: ThemeSettings) {
  const corner = (size: number) => rem(4 * Math.round((size * radius) / (4 * defaultTheme.radius)))
  return {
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
