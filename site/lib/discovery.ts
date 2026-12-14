import { aliasesFor } from "../../sodium/registry/keywords.ts"
import { variantsFor } from "../../sodium/registry/variants.ts"
import { components, freeBlocks, registry, type RegistryItem } from "./catalog.ts"

const families: Record<string, string[]> = {
  "Actions & confirmation": [
    "button",
    "stateful-button",
    "copy-button",
    "magnetic-action",
    "radial-menu",
    "menu",
    "command",
    "toolbar",
    "reaction-bar",
    "alert-dialog",
    "inline-confirm",
    "hold-to-confirm",
    "slide-to-confirm",
    "fuse-undo-button",
  ],
  "Form fields & editing": [
    "input",
    "field",
    "textarea",
    "file-input",
    "color-picker",
    "calendar",
    "date-picker",
    "date-input",
    "time-input",
    "password-input",
    "password-strength",
    "otp-input",
    "inline-search",
    "inline-editable-text",
    "number-input",
    "token-input",
    "tag-input",
  ],
  "Choices & ranges": [
    "checkbox",
    "switch",
    "radio",
    "toggle",
    "segmented-control",
    "theme-switch",
    "rating",
    "select",
    "combobox",
    "time-zone-picker",
    "multi-select-tags",
    "slider",
    "rotation-dial",
    "glyph-editor",
    "easing-editor",
    "elastic-slider",
  ],
  "Navigation & layout": [
    "tabs",
    "stepper",
    "tree",
    "pagination",
    "navigation-rail",
    "breadcrumb-trail",
    "floating-dock",
    "resizable",
    "bento-grid",
    "separator",
    "reorder-list",
  ],
  "Disclosure & overlays": [
    "accordion",
    "collapsible",
    "dialog",
    "popover",
    "tooltip",
    "hover-card",
    "drawer",
    "disclosure-pill",
  ],
  "Feedback & progress": [
    "status-glyph",
    "status-indicator",
    "thinking-indicator",
    "dot-matrix",
    "progress",
    "progress-ring",
    "meter",
    "upload-progress-card",
    "toast",
    "expandable-notification",
    "collapsible-stack",
  ],
  "Data & display": [
    "avatar",
    "data-table",
    "line-chart",
    "chart-brush",
    "glyph-loop",
    "sparkline",
    "histogram",
    "waterfall",
    "timeline",
    "local-time",
    "json-viewer",
    "code-block",
    "interactive-metric-card",
    "animated-number",
  ],
  "Agent interaction": [
    "prompt-composer",
    "conversation",
    "message",
    "suggestions",
    "model-selector",
    "effort-selector",
    "question-card",
    "voice-visualizer",
    "citation",
  ],
  "Agent execution & review": [
    "reasoning",
    "tool-call",
    "plan",
    "diff-review",
    "terminal",
    "outcome-summary",
    "action-log",
    "approval-request",
    "run-status",
    "context-usage-meter",
  ],
}

const blockOrder: Record<string, string[]> = {
  "Work & planning": [
    "deal-pipeline",
    "customer-directory",
    "meeting-planner",
    "session-agenda",
    "feedback-roadmap",
    "project-board",
    "inbox-triage",
    "availability-grid",
    "document-processing-desk",
    "trip-itinerary",
    "study-session",
  ],
  "AI & developer tools": [
    "research-workbench",
    "artifact-review",
    "voice-session",
    "agent-composer",
    "prompt-library",
    "parallel-run",
    "execution-inspector",
    "approval-inbox",
    "agent-workspace",
    "workflow-editor",
    "command-palette",
    "shortcut-cheatsheet",
  ],
  "Data & operations": [
    "activity-heatmap",
    "metric-explorer",
    "ranked-breakdown",
    "csv-import",
    "column-profile",
    "distribution-explorer",
    "evaluation-dashboard",
    "usage-dashboard",
    "reconciliation-desk",
    "status-page",
    "audit-log",
    "comparison-table",
  ],
  "Accounts & commerce": [
    "setup-checklist",
    "permission-matrix",
    "team-members",
    "api-keys",
    "sign-in",
    "account-settings",
    "product-configurator",
    "order-tracker",
    "usage-slider-calculator",
    "subscription-plans",
  ],
  "Sites & content": [
    "navbar",
    "brand-kit",
    "work-grid",
    "project-index",
    "place-explorer",
    "changelog-feed",
    "media-queue",
  ],
  "Text & typography": [
    "kinetic-headline",
    "rolling-text",
    "text-scramble",
    "text-morph",
    "text-highlight",
    "split-flap",
    "type-ring",
    "shine-text",
    "marquee",
  ],
  "Fields & backgrounds": [
    "ascii-cranes",
    "flicker-grid",
    "orbit",
    "relief-field",
    "moire-print",
    "perspective-grid",
    "signal-field",
    "aurora",
    "connection-beam",
    "textured-progress",
  ],
  "Cards & image effects": [
    "spatial-gallery",
    "tilt-card",
    "morph-card",
    "flip-card",
    "stories",
    "tactile-carousel",
    "card-stack",
    "lens",
    "mosaic-reveal",
    "slat-reveal",
    "folio-turn",
    "image-compare",
    "interactive-accordion-gallery",
  ],
  "Scroll & interactive motion": [
    "motion-comparison",
    "dynamic-island",
    "morph-bar",
    "cursor-spotlight",
    "scroll-reveal",
    "scroll-scene",
    "morph-tray",
    "focus-grid",
    "border-glow",
    "scroll-progress",
  ],
}

function validateGroups(groups: Record<string, string[]>, items: RegistryItem[]) {
  const names = Object.values(groups).flat()
  const itemNames = new Set(items.map((item) => item.name))
  const duplicates = names.filter((name, index) => names.indexOf(name) !== index)
  const unknown = names.filter((name) => !itemNames.has(name))
  const ungrouped = items.map((item) => item.name).filter((name) => !names.includes(name))
  if (duplicates.length || unknown.length || ungrouped.length) {
    throw new Error(
      `Invalid discovery taxonomy (duplicates: ${duplicates.join(", ")}; unknown: ${unknown.join(", ")}; ungrouped: ${ungrouped.join(", ")})`,
    )
  }
  const byName = new Map(items.map((item) => [item.name, item]))
  return (group: string) => (groups[group] ?? []).map((name) => byName.get(name)!)
}

const familyByName = new Map(
  Object.entries(families).flatMap(([family, names]) => names.map((name) => [name, family] as const)),
)
const catalogItems = components.filter((item) => !item.block)
export const COMPONENT_FAMILIES = Object.keys(families)
export const familyItems = validateGroups(families, catalogItems)
export const CATALOG_COMPONENTS = COMPONENT_FAMILIES.flatMap(familyItems)
export const familyOf = (item: RegistryItem) => familyByName.get(item.name) ?? item.category

export const TEMPLATES = freeBlocks.filter((item) => item.layer === "template")
const blocksOnly = freeBlocks.filter((item) => item.layer !== "template")
export const BLOCK_GROUPS = Object.keys(blockOrder)
export const blockItems = validateGroups(blockOrder, blocksOnly)
export const MOTION_GROUPS = BLOCK_GROUPS.filter((group) =>
  blockItems(group).some((item) => item.category === "Motion"),
)
export const orderedBlocks = BLOCK_GROUPS.flatMap(blockItems)
for (const group of BLOCK_GROUPS) {
  if (blockItems(group).some((item) => item.block?.group !== group))
    throw new Error(`Registry block group does not match discovery group: ${group}`)
}

const componentAliases: Record<string, string> = {
  "Motion & Presentation": "All",
  "Buttons & actions": "Actions & confirmation",
  Confirmation: "Actions & confirmation",
  Selection: "Choices & ranges",
  "Form inputs": "Form fields & editing",
  "Numbers & ranges": "Choices & ranges",
  Navigation: "Navigation & layout",
  "Status & progress": "Feedback & progress",
  Notifications: "Feedback & progress",
  "Agent interfaces": "Agent interaction",
}
const blockAliases: Record<string, string> = {
  "Motion & Presentation": "Scroll & interactive motion",
  "CRM & Sales": "Work & planning",
  Productivity: "Work & planning",
  "AI & Agents": "AI & developer tools",
  "Developer Tools": "AI & developer tools",
  "Data & Analytics": "Data & operations",
  Commerce: "Accounts & commerce",
  Learning: "Work & planning",
  Finance: "Data & operations",
  Administration: "Accounts & commerce",
  Travel: "Work & planning",
  Media: "Sites & content",
  Account: "Accounts & commerce",
  Portfolio: "Sites & content",
  Navigation: "Sites & content",
}
export function resolveCollectionGroup(value: string | null, noun: string, groups: readonly string[]) {
  const aliases = noun === "components" ? componentAliases : blockAliases
  const group = value && (groups.includes(value) ? value : aliases[value])
  return group && groups.includes(group) ? group : "All"
}

const termsByName = new Map(
  registry.map((item) => [
    item.name,
    [
      item.name,
      item.category,
      item.layer ?? "",
      ...aliasesFor(item.name),
      ...(item.block?.features ?? []),
      ...variantsFor(item.name).flatMap((variant) => [variant.name, variant.title]),
    ],
  ]),
)
export function searchTerms(item: RegistryItem) {
  return termsByName.get(item.name) ?? []
}

export const matchesCollection = (content: string, term: string) => {
  const normalize = (text: string) => text.toLowerCase().replace(/&/g, " and ").trim()
  const hay = normalize(content)
  return normalize(term)
    .split(/\s+/)
    .every((word) => hay.includes(word))
}

export { itemHref } from "./catalog.ts"

export const PRIMITIVES = registry.filter((item) => item.layer === "primitive")
export const primitiveConsumers = (name: string) => registry.filter((item) => item.registryDependencies.includes(name))

const primitiveGroups: [title: string, names: string[]][] = [
  ["Controls", ["hold-control", "slide-control", "angle-control", "drawing-grid"]],
  ["Layout & interaction", ["bento", "bento-layout", "hover-collection", "scroll-spy", "stick-to-bottom"]],
  ["Motion & time", ["ambient-motion", "cubic-bezier", "flip", "clock"]],
  ["State", ["pending-action", "color-scheme", "readout"]],
  [
    "Data & geometry",
    ["table-view", "column-summary", "distribution", "plot-series", "time-buckets", "schedule", "glyph-matrix"],
  ],
  ["Import & export", ["csv", "icalendar", "clipboard", "download-text"]],
]
const groupedPrimitives = new Set(primitiveGroups.flatMap(([, names]) => names))
export const PRIMITIVE_GROUPS = [
  ...primitiveGroups.map(([title, names]) => ({
    title,
    items: names.flatMap((name) => PRIMITIVES.filter((item) => item.name === name)),
  })),
  {
    title: "Other",
    items: PRIMITIVES.filter((item) => !groupedPrimitives.has(item.name)),
  },
]
  .filter((group) => group.items.length)
  .map((group) => ({
    ...group,
    id: `group-${group.title.toLowerCase().replace(/[^a-z]+/g, "-")}`,
  }))
