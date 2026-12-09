/** Canonical token values and the Tailwind utilities used to present them in the docs. */
export interface SodiumToken {
  cssVar: `--sd-${string}`
  value: string
  dark?: string
  mobile?: string
  reducedMotion?: string
  themeVar: `--${string}`
  utility: string
  property?: "transition-duration" | "transition-delay"
}

function mapped(
  cssVar: SodiumToken["cssVar"],
  value: string,
  themeVar: SodiumToken["themeVar"],
  utility: string,
  dark?: string,
): SodiumToken {
  return { cssVar, value, themeVar, utility, dark }
}

function timing(
  cssVar: SodiumToken["cssVar"],
  value: string,
  utility: `duration-${string}` | `delay-${string}`,
  mobile?: string,
): SodiumToken {
  const isDelay = utility.startsWith("delay-")
  return {
    cssVar,
    value,
    utility,
    mobile,
    themeVar: `--transition-${utility}`,
    property: isDelay ? "transition-delay" : "transition-duration",
    reducedMotion: isDelay ? "0ms" : "150ms",
  }
}

export const TOKEN_GROUPS = [
  {
    name: "Typography",
    tokens: [
      mapped(
        "--sd-font",
        '"Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        "--font-sd",
        "font-sd",
      ),
      mapped(
        "--sd-font-mono",
        '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
        "--font-sd-mono",
        "font-sd-mono",
      ),
      mapped("--sd-text-xs", "0.75rem", "--text-sd-xs", "text-sd-xs"),
      mapped("--sd-text-sm", "0.875rem", "--text-sd-sm", "text-sd-sm"),
      mapped("--sd-text-md", "0.875rem", "--text-sd-md", "text-sd-md"),
      mapped("--sd-text-lg", "1rem", "--text-sd-lg", "text-sd-lg"),
    ],
  },
  {
    name: "Radii",
    tokens: [
      mapped("--sd-radius-sm", "0.5rem", "--radius-sd-sm", "rounded-sd-sm"),
      mapped("--sd-radius", "0.75rem", "--radius-sd", "rounded-sd"),
      mapped("--sd-radius-lg", "1rem", "--radius-sd-lg", "rounded-sd-lg"),
      mapped("--sd-radius-xl", "1.5rem", "--radius-sd-xl", "rounded-sd-xl"),
      mapped("--sd-radius-2xl", "2.5rem", "--radius-sd-2xl", "rounded-sd-2xl"),
      mapped("--sd-block-radius", "var(--sd-radius-xl)", "--radius-sd-block", "rounded-sd-block"),
    ],
  },
  {
    name: "Spacing",
    tokens: [
      mapped("--sd-control-sm", "1.75rem", "--spacing-sd-control-sm", "h-sd-control-sm"),
      mapped("--sd-control-md", "2.25rem", "--spacing-sd-control-md", "h-sd-control-md"),
      mapped("--sd-control-lg", "2.75rem", "--spacing-sd-control-lg", "h-sd-control-lg"),
      mapped("--sd-block-padding", "1.5rem", "--spacing-sd-block", "p-sd-block"),
      mapped("--sd-block-padding-compact", "1rem", "--spacing-sd-block-compact", "p-sd-block-compact"),
      mapped("--sd-block-gap", "1.5rem", "--spacing-sd-block-gap", "gap-sd-block-gap"),
    ],
  },
  {
    name: "Color",
    tokens: [
      mapped("--sd-bg", "oklch(1 0 0)", "--color-sd-bg", "bg-sd-bg", "oklch(0.145 0 0)"),
      mapped("--sd-fg", "oklch(0.209 0 0)", "--color-sd-fg", "text-sd-fg", "oklch(0.96 0 0)"),
      mapped("--sd-surface", "oklch(1 0 0)", "--color-sd-surface", "bg-sd-surface", "oklch(0.185 0 0)"),
      mapped("--sd-muted", "oklch(0.96 0 0)", "--color-sd-muted", "bg-sd-muted", "oklch(0.22 0 0)"),
      mapped("--sd-muted-fg", "oklch(0.524 0 0)", "--color-sd-muted-fg", "text-sd-muted-fg", "oklch(0.68 0 0)"),
      mapped("--sd-border", "oklch(0.91 0 0)", "--color-sd-border", "border-sd-border", "oklch(0.275 0 0)"),
      mapped("--sd-input", "oklch(0.86 0 0)", "--color-sd-input", "border-sd-input", "oklch(0.33 0 0)"),
      // Interactive boundaries and selection surfaces are distinct from decorative separators.
      mapped(
        "--sd-border-control",
        "oklch(0.60 0 0)",
        "--color-sd-border-control",
        "border-sd-border-control",
        "oklch(0.55 0 0)",
      ),
      mapped("--sd-selected", "oklch(0.62 0 0)", "--color-sd-selected", "bg-sd-selected", "oklch(0.53 0 0)"),
      mapped("--sd-primary", "oklch(0.209 0 0)", "--color-sd-primary", "bg-sd-primary", "oklch(0.96 0 0)"),
      mapped("--sd-primary-fg", "oklch(0.99 0 0)", "--color-sd-primary-fg", "text-sd-primary-fg", "oklch(0.16 0 0)"),
      mapped("--sd-secondary", "var(--sd-muted)", "--color-sd-secondary", "bg-sd-secondary", "var(--sd-muted)"),
      mapped(
        "--sd-secondary-fg",
        "oklch(0.209 0 0)",
        "--color-sd-secondary-fg",
        "text-sd-secondary-fg",
        "oklch(0.96 0 0)",
      ),
      mapped("--sd-accent", "oklch(0.935 0 0)", "--color-sd-accent", "bg-sd-accent", "oklch(0.27 0 0)"),
      mapped("--sd-accent-fg", "oklch(0.209 0 0)", "--color-sd-accent-fg", "text-sd-accent-fg", "oklch(0.96 0 0)"),
      mapped("--sd-danger", "oklch(0.577 0.215 27)", "--color-sd-danger", "bg-sd-danger", "oklch(0.65 0.2 25)"),
      mapped("--sd-danger-fg", "oklch(0.99 0 0)", "--color-sd-danger-fg", "text-sd-danger-fg"),
      mapped("--sd-success", "oklch(0.62 0.15 152)", "--color-sd-success", "bg-sd-success", "oklch(0.68 0.15 152)"),
      mapped("--sd-warning", "oklch(0.72 0.15 75)", "--color-sd-warning", "bg-sd-warning", "oklch(0.76 0.15 75)"),
      mapped("--sd-ring", "oklch(0.524 0 0)", "--color-sd-ring", "ring-sd-ring", "oklch(0.68 0 0)"),
      mapped("--sd-overlay", "oklch(0.12 0 0 / 0.3)", "--color-sd-overlay", "bg-sd-overlay", "oklch(0.05 0 0 / 0.5)"),
    ],
  },
  {
    name: "Elevation",
    tokens: [
      mapped(
        "--sd-shadow-sm",
        "0 1px 2px oklch(0 0 0 / 0.04)",
        "--shadow-sd-sm",
        "shadow-sd-sm",
        "0 1px 2px oklch(0 0 0 / 0.2)",
      ),
      mapped(
        "--sd-shadow-md",
        "0 4px 12px oklch(0 0 0 / 0.06)",
        "--shadow-sd-md",
        "shadow-sd-md",
        "0 6px 16px oklch(0 0 0 / 0.32)",
      ),
      mapped(
        "--sd-shadow-lg",
        "0 12px 32px oklch(0 0 0 / 0.1)",
        "--shadow-sd-lg",
        "shadow-sd-lg",
        "0 16px 36px oklch(0 0 0 / 0.48)",
      ),
    ],
  },
  {
    name: "Easing",
    tokens: [
      mapped("--sd-ease", "cubic-bezier(0.32, 0.72, 0, 1)", "--ease-sd", "ease-sd"),
      mapped("--sd-ease-out", "cubic-bezier(0.32, 0.72, 0, 1)", "--ease-sd-out", "ease-sd-out"),
      mapped("--sd-ease-in", "cubic-bezier(0.4, 0, 1, 1)", "--ease-sd-in", "ease-sd-in"),
      mapped("--sd-ease-in-out", "cubic-bezier(0.4, 0, 0.2, 1)", "--ease-sd-in-out", "ease-sd-in-out"),
      mapped(
        "--sd-spring",
        `linear(
      0,
      0.028,
      0.105 4%,
      0.23 8%,
      0.47 15%,
      0.71 23%,
      0.87 32%,
      0.965 42%,
      1.006 52%,
      1.012 60%,
      1.008 70%,
      1.003 82%,
      1
    )`,
        "--ease-sd-spring",
        "ease-sd-spring",
      ),
      mapped(
        "--sd-spring-soft",
        `linear(
      0,
      0.036,
      0.13 5%,
      0.29 10%,
      0.52 18%,
      0.72 26%,
      0.855 36%,
      0.935 47%,
      0.975 60%,
      0.992 74%,
      0.998 87%,
      1
    )`,
        "--ease-sd-spring-soft",
        "ease-sd-spring-soft",
      ),
    ],
  },
  {
    name: "Timing",
    tokens: [
      timing("--sd-duration-fast", "150ms", "duration-sd-fast", "200ms"),
      timing("--sd-duration", "220ms", "duration-sd", "320ms"),
      timing("--sd-duration-slow", "300ms", "duration-sd-slow", "450ms"),
      timing("--sd-duration-spring", "300ms", "duration-sd-spring", "420ms"),
      timing("--sd-duration-scene", "420ms", "duration-sd-scene", "560ms"),
      timing("--sd-duration-hold", "900ms", "duration-sd-hold"),
      timing("--sd-duration-exit", "70ms", "duration-sd-exit", "110ms"),
      timing("--sd-delay-enter", "100ms", "delay-sd-enter", "160ms"),
      timing("--sd-duration-spin", "750ms", "duration-sd-spin"),
      timing("--sd-duration-pulse", "1400ms", "duration-sd-pulse"),
      timing("--sd-stagger", "25ms", "delay-sd-stagger"),
    ],
  },
]

const shellAndKeyframes = `  /* Opt-in background viewport recession behind bottom sheets/drawers (never html or body). */
  [data-sd-shell] {
    transform-origin: center top;
    transition: scale var(--sd-duration-slow) var(--sd-ease);
  }
  @media (max-width: 640px) {
    body:has(
        [data-slot="dialog-content"][data-presentation="sheet"]:not([data-ending-style]),
        [data-slot="drawer-content"][data-side="bottom"]:not([data-ending-style])
      )
      [data-sd-shell] {
      scale: 0.94;
    }
  }

  /* Shared keyframes: compositor-only, zero blur. */
  @keyframes sd-item-in {
    from {
      opacity: 0;
      translate: 0 -0.25rem;
    }
  }
  @keyframes sd-scene-in {
    from {
      opacity: 0;
      translate: 0 0.5rem;
    }
  }
  @keyframes sd-fade-in {
    from {
      opacity: 0;
    }
  }
  @keyframes sd-spin {
    to {
      rotate: 360deg;
    }
  }`

const reducedMotionRules = `    [data-sd-shell] {
      scale: none;
      transition: none;
    }

    @keyframes sd-item-in {
      from {
        opacity: 0;
      }
    }
    @keyframes sd-scene-in {
      from {
        opacity: 0;
      }
    }

    [data-slot],
    [data-slot] * {
      scroll-behavior: auto;
    }`

export const SODIUM_TOKENS = TOKEN_GROUPS.flatMap((group) => group.tokens)

const fadeIn = "sd-fade-in var(--sd-duration-fast) var(--sd-ease) both"

export const TAILWIND_THEME_MAPPINGS = [
  ...SODIUM_TOKENS.map((token) => ({
    themeVar: token.themeVar,
    value: `var(${token.cssVar})`,
    utility: token.utility,
  })),
  {
    themeVar: "--animate-sd-item-in",
    value: "sd-item-in var(--sd-duration) var(--sd-ease) both",
    utility: "animate-sd-item-in",
  },
  {
    themeVar: "--animate-sd-scene-in",
    value: "sd-scene-in var(--sd-duration-scene) var(--sd-ease) both",
    utility: "animate-sd-scene-in",
  },
  { themeVar: "--animate-sd-fade-in", value: fadeIn, utility: "animate-sd-fade-in" },
  {
    themeVar: "--animate-sd-spin",
    value: "var(--tw-sd-spin, sd-spin var(--sd-duration-spin) linear infinite)",
    utility: "animate-sd-spin",
  },
]

export const TAILWIND_UTILITIES = SODIUM_TOKENS.flatMap((token) =>
  token.property ? [{ name: token.utility, property: token.property, value: `var(${token.cssVar})` }] : [],
)

export const TAILWIND_VARIANTS = {
  dark: '&:where([data-theme="dark"], [data-theme="dark"] *)',
  open: "&[data-open]",
  checked: "&[data-checked]",
  pending: "&[data-pending]",
  "active-slot": "&[data-active]",
  starting: "&[data-starting-style]",
  ending: "&[data-ending-style]",
}

function declarations(tokens: SodiumToken[], mode: "value" | "dark" | "mobile" | "reducedMotion", indent: string) {
  return tokens
    .flatMap((token) => {
      const value = token[mode]
      return value === undefined ? [] : [`${indent}${token.cssVar}: ${value};`]
    })
    .join("\n")
}

function sodiumLayer() {
  const groups = TOKEN_GROUPS.map((group) => `    /* ${group.name} */\n${declarations(group.tokens, "value", "    ")}`)
  return `@layer sodium {
  :root {
    color-scheme: light;

${groups.join("\n\n")}
  }

  :root[data-theme="dark"] {
    color-scheme: dark;
${declarations(SODIUM_TOKENS, "dark", "    ")}
  }

  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      color-scheme: dark;
${declarations(SODIUM_TOKENS, "dark", "      ")}
    }
  }

  @media (max-width: 640px), (pointer: coarse) {
    :root {
${declarations(SODIUM_TOKENS, "mobile", "      ")}
    }
  }

${shellAndKeyframes}

  @media (prefers-reduced-motion: reduce) {
    :root {
${declarations(SODIUM_TOKENS, "reducedMotion", "      ")}
    }

${reducedMotionRules}
  }
}
`
}

function header(licenseText: string) {
  return `/*!
${licenseText.trim()}
*/
/* Generated from registry/tokens.ts by scripts/generate-themes.ts. */
@import "@ui-sdk/core/layer.css";`
}

export function renderCssTheme(licenseText: string): string {
  return `${header(licenseText)}
@layer ui-sdk, sodium;

${sodiumLayer()}`
}

export function renderTailwindTheme(licenseText: string): string {
  const variants = Object.entries(TAILWIND_VARIANTS).map(([name, selector]) => `@custom-variant ${name} (${selector});`)
  const mappings = TAILWIND_THEME_MAPPINGS.map(({ themeVar, value }) => `  ${themeVar}: ${value};`)
  const utilities = TAILWIND_UTILITIES.map(
    ({ name, property, value }) => `@utility ${name} {\n  ${property}: ${value};\n}`,
  )
  return `${header(licenseText)}
@layer ui-sdk, theme, base, sodium, components, utilities;
@import "tailwindcss";

${variants.join("\n")}

@theme inline {
${mappings.join("\n")}
}

${utilities.join("\n\n")}

@layer theme {
  @media (prefers-reduced-motion: reduce) {
    :root,
    :host {
      --tw-sd-spin: ${fadeIn};
    }
  }
}

${sodiumLayer()}`
}
