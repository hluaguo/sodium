/**
 * Variants: more ways to use a component, beyond its main example.
 *
 * Each variant is one complete file per framework, written like an example:
 *   solid/variants/<component>/<variant>.tsx
 *   react/variants/<component>/<variant>.tsx
 * Both export `Example`, import from `@/components/ui/<name>`, and render the
 * same markup, so parity tests compare them like examples. The docs page shows
 * them live under "Variants", and the Markdown docs list their code for agents.
 *
 * Keys are file names, values are titles, in display order.
 */
import type { Framework } from "./registry.ts"

export type Variant = { name: string; title: string }

export const VARIANTS: Record<string, Record<string, string>> = {
  button: {
    variants: "Styles",
    sizes: "Sizes",
    "with-icon": "With icon",
    arrow: "Arrow",
    "icon-only": "Icon only",
    "as-link": "As a link",
    disabled: "Disabled",
  },
  input: { sizes: "Sizes", "with-button": "With a button", disabled: "Read-only and disabled" },
  field: {
    validation: "Validation",
    "server-error": "Error from your code",
    "field-set": "Field set",
    disabled: "Disabled",
  },
  textarea: {
    "character-count": "Character count",
    "fixed-height": "Fixed height",
    disabled: "Read-only and disabled",
  },
  checkbox: { states: "States", description: "With description", horizontal: "Horizontal group" },
  switch: { sizes: "Sizes", settings: "Settings list", disabled: "Disabled" },
  radio: { horizontal: "Horizontal", description: "With descriptions", disabled: "Disabled option" },
  select: { groups: "Groups", multiple: "Multiple", placeholder: "Placeholder and disabled" },
  "segmented-control": { sizes: "Sizes", icons: "Icons", disabled: "Disabled" },
  rating: { dots: "Dots", sizes: "Sizes", "read-only": "Read-only" },
  toggle: { multiple: "Multiple", "with-text": "With text", sizes: "Sizes" },
  "hover-card": { "time-zones": "Time zones" },
  "code-block": { folded: "Folded, without a header" },
  menu: { "context-menu": "Context menu" },
  avatar: { group: "Group", collaborators: "Collaborative avatars" },
  slider: { steps: "Steps and formats", vertical: "Vertical", disabled: "Disabled" },
  tabs: { underline: "Underline", vertical: "Vertical", disabled: "Disabled tab" },
  accordion: { multiple: "Multiple open", disabled: "Disabled item" },
  "number-input": { stepper: "Stepper", scrub: "Scrub labels", formats: "Currency and percent" },
  "cursor-spotlight": { calm: "Quiet surface light" },
  "image-compare": { hover: "Soft hover follow", vertical: "Vertical", images: "Image sources" },
  "animated-number": { currency: "Currency", suffix: "Units and suffixes", inline: "Inline in a button" },
  "context-usage-meter": { compaction: "Before and after compaction" },
  "execution-inspector": { "parallel-agents": "Parallel agents" },
  "flicker-grid": {
    "empty-state": "Quiet empty state",
    "text-mask": "Soft text mask",
    "halftone-artwork": "Halftone artwork",
  },
  orbit: { avatars: "Team avatars", "single-ring": "Gentle single ring" },
  "text-highlight": { underline: "Underline", outline: "Outline", "review-notes": "Soft reviewer notes" },
  "split-flap": { "status-line": "Quiet status line", counter: "Counter" },
  lens: { inspection: "Keyboard inspection", square: "Square lens" },
  "shine-text": { "link-hover": "Link hover", "announcement-pill": "Announcement pill" },
  "border-glow": { pricing: "Pricing cards", "single-card": "Single card" },
  aurora: { card: "Card", "empty-state": "Empty state" },
  navbar: { expand: "Expanding panel", island: "Floating island", hide: "Hide on scroll", personal: "Personal site" },
  "dot-matrix": { patterns: "Patterns", resolve: "Resolving to a result", "in-a-button": "In a button" },
}

/** A component's variants, in display order. */
export function variantsFor(name: string): Variant[] {
  return Object.entries(VARIANTS[name] ?? {}).map(([variant, title]) => ({ name: variant, title }))
}

/** Source path of a variant, relative to /registry. */
export function variantPath(framework: Framework, component: string, variant: string) {
  return `${framework}/variants/${component}/${variant}.tsx`
}

/** Every variant as `<component>/<variant>`, the id parity tests and the docs use. */
export const variantIds = Object.entries(VARIANTS).flatMap(([component, variants]) =>
  Object.keys(variants).map((variant) => `${component}/${variant}`),
)
