import { defaultTheme, themeCss, themePreset, themeVars, type ThemeSettings } from "./theme-settings.ts"
import { SODIUM_TOKENS, TOKEN_GROUPS, type SodiumToken } from "../../sodium/registry/tokens.ts"

const summaries: Record<string, string> = {
  Color:
    "Pair each background with its foreground. For example, use primary and primary-fg together so button text stays legible when the theme changes.",
  Typography:
    "Use Geist for interface text and Geist Mono for code and tabular values. Load the fonts in your app or the browser will use the next available family in each stack.",
  Radii:
    "Use the small radius for menu items, the default for controls and larger radii for panels. For nested corners, add the inset to the inner radius to get the outer radius.",
  Spacing:
    "Control tokens set the height of inputs and buttons. Block tokens set the padding inside a block and the gap between its sections.",
  Elevation: "Use shadows for floating surfaces such as menus, dialogs and toasts. Keep inline controls flat.",
  Easing:
    "Each curve plots progress over time. A steep start moves quickly, while a flat finish settles gently. The ease and ease-out tokens share the same curve.",
  Timing:
    "The first value is the default. A second value applies at widths up to 640px or with a coarse pointer. Reduced motion changes durations to 150ms and delays to 0ms.",
}

export const tokenGroups = TOKEN_GROUPS.map((group) => ({ ...group, summary: summaries[group.name] })).sort(
  (a, b) => Number(b.name === "Color") - Number(a.name === "Color"),
)
export const tokensFor = (name: string) => tokenGroups.find((group) => group.name === name)!.tokens
export const tokenValue = (token: SodiumToken, dark: boolean) => (dark && token.dark ? token.dark : token.value)
export const groupId = (name: string) => name.toLowerCase()
export const tokenExample = `.panel {
  background: var(--sd-surface);
  color: var(--sd-fg);
  padding: var(--sd-block-padding);
  border-radius: var(--sd-radius-lg);
}`
export const panelClasses = "bg-sd-surface text-sd-fg p-sd-block rounded-sd-lg"

export function themeTailwind(settings: ThemeSettings) {
  const vars = themeVars(settings)
  const mappings = SODIUM_TOKENS.filter((token) => Object.hasOwn(vars, token.cssVar)).map(
    ({ themeVar, cssVar }) => `  ${themeVar}: var(${cssVar});`,
  )
  return ["@theme inline {", ...mappings, "}", "", themeCss(settings)].join("\n")
}

export function themePrompt(settings: ThemeSettings) {
  return `Apply this Sodium theme preset (${themePreset(settings.preset).name}) using the exact overrides below. Place them after the Sodium theme import in the app stylesheet. Keep unrelated styles intact. Verify buttons, inputs, switches and keyboard focus in light and dark modes, then check that system mode follows the device.

${themeCss(settings)}`
}

export const themeModeExample = `function setTheme(mode: "light" | "dark" | "system") {
  const root = document.documentElement
  if (mode === "system") root.removeAttribute("data-theme")
  else root.dataset.theme = mode
}`

export const framesCommand = "node sodium-mcp/src/cli.ts frames init release-day"

export function motionCss(curve = "--sd-ease", duration = "--sd-duration") {
  return `.indicator {
  animation: sd-fade-in var(--sd-duration-fast) var(--sd-ease) both;
}

@media (prefers-reduced-motion: no-preference) {
  .indicator {
    animation: arrive var(${duration}) var(${curve}) both;
  }
}

@keyframes arrive {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}`
}

export function foundationExample(path: string) {
  switch (path) {
    case "/docs/design-tokens":
      return tokenExample
    case "/docs/theming":
      return themeCss(defaultTheme)
    case "/docs/motion":
      return motionCss()
  }
}

export const referenceColumns = ["CSS variable", "Tailwind v4", "Default", "Dark", "Touch or narrow", "Reduced motion"]
export const referenceRow = (token: SodiumToken) => [
  token.cssVar,
  token.utility,
  token.value.replace(/\s+/g, " "),
  token.dark ?? "—",
  token.mobile ?? "—",
  token.reducedMotion ?? "—",
]
