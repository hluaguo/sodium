// Relative with its extension, so the prerender script can load it from Node.
import { components, freeBlocks, registry, type RegistryItem } from "../../sodium/registry/registry.ts"

/** Discovery families describe the job a control does, not its implementation.
 * Registry names, categories and install URLs stay unchanged. */
const families: Record<string, string[]> = {
  "Motion & Presentation": [
    "lens",
    "shine-text",
    "border-glow",
    "aurora",
    "flicker-grid",
    "orbit",
    "text-highlight",
    "split-flap",
  ],
  "Buttons & actions": [
    "button",
    "stateful-button",
    "copy-button",
    "magnetic-action",
    "radial-menu",
    "toggle",
    "menu",
    "command",
    "toolbar",
    "reaction-bar",
  ],
  Confirmation: [
    "alert-dialog",
    "inline-confirm",
    "hold-to-confirm",
    "slide-to-confirm",
    "fuse-undo-button",
    "approval-request",
  ],
  Selection: [
    "checkbox",
    "switch",
    "radio",
    "segmented-control",
    "theme-switch",
    "rating",
    "select",
    "combobox",
    "multi-select-tags",
    "tag-input",
    "token-input",
    "model-selector",
    "effort-selector",
  ],
  "Form inputs": [
    "input",
    "field",
    "textarea",
    "file-input",
    "color-picker",
    "date-picker",
    "date-input",
    "time-input",
    "password-input",
    "password-strength",
    "otp-input",
    "inline-search",
    "inline-editable-text",
  ],
  "Numbers & ranges": ["slider", "rotation-dial", "elastic-slider", "number-input", "animated-number"],
  Navigation: ["tabs", "stepper", "tree", "pagination", "navigation-rail", "breadcrumb-trail", "floating-dock"],
  "Disclosure & overlays": [
    "accordion",
    "collapsible",
    "resizable",
    "dialog",
    "popover",
    "tooltip",
    "hover-card",
    "drawer",
    "disclosure-pill",
  ],
  "Status & progress": [
    "status-glyph",
    "status-indicator",
    "thinking-indicator",
    "dot-matrix",
    "run-status",
    "progress",
    "progress-ring",
    "meter",
    "context-usage-meter",
    "upload-progress-card",
  ],
  Notifications: ["toast", "expandable-notification", "collapsible-stack"],
  "Data & display": [
    "separator",
    "avatar",
    "waterfall",
    "timeline",
    "local-time",
    "json-viewer",
    "code-block",
    "interactive-metric-card",
    "reorder-list",
    "bento-grid",
  ],
  "Agent interfaces": [
    "reasoning",
    "tool-call",
    "plan",
    "prompt-composer",
    "diff-review",
    "message",
    "conversation",
    "voice-visualizer",
    "citation",
    "question-card",
    "terminal",
    "outcome-summary",
    "action-log",
    "suggestions",
  ],
}

const familyByName = new Map(
  Object.entries(families).flatMap(([family, names]) => names.map((name) => [name, family] as const)),
)
export const CATALOG_COMPONENTS = components.filter((item) => !item.block)
export const familyOf = (item: RegistryItem) => familyByName.get(item.name) ?? item.category
export const COMPONENT_FAMILIES = [...new Set([...Object.keys(families), ...CATALOG_COMPONENTS.map(familyOf)])].filter(
  (family) => CATALOG_COMPONENTS.some((item) => familyOf(item) === family),
)
export const familyItems = (family: string) => {
  const order = families[family] ?? []
  return CATALOG_COMPONENTS.filter((item) => familyOf(item) === family).sort(
    (a, b) => order.indexOf(a.name) - order.indexOf(b.name),
  )
}

export const MOTION_GROUP = "Motion & Presentation"
/** Complete pages composed from blocks. They have their own section at /templates. */
export const TEMPLATES = freeBlocks.filter((item) => item.layer === "template")
const blocksOnly = freeBlocks.filter((item) => item.layer !== "template")
const blockGroups = [...new Set(blocksOnly.map((item) => item.block!.group))]
export const BLOCK_GROUPS = [
  ...blockGroups.filter((group) => group !== MOTION_GROUP),
  ...blockGroups.filter((group) => group === MOTION_GROUP),
]
export const blockItems = (group: string) => blocksOnly.filter((item) => item.block!.group === group)
export const orderedBlocks = BLOCK_GROUPS.flatMap(blockItems)

/** The docs page of any registry item. */
export const itemHref = (item: RegistryItem) =>
  item.layer === "primitive"
    ? `/primitives#${item.name}`
    : item.layer === "template"
      ? `/templates/${item.name}`
      : `/${item.block ? "blocks" : "components"}/${item.name}`

/** Headless behaviors consumers install on their own, in registry order. */
export const PRIMITIVES = registry.filter((item) => item.layer === "primitive")
/** Registry items that list a primitive as a direct dependency. */
export const primitiveConsumers = (name: string) => registry.filter((item) => item.registryDependencies.includes(name))

/** Primitives grouped by the job they do on a page. A new primitive shows under "Other" until it is placed. */
const primitiveGroups: [title: string, names: string[]][] = [
  ["Layout & motion", ["flip", "bento", "bento-layout", "ambient-motion"]],
  ["Interaction", ["hover-collection", "scroll-spy", "stick-to-bottom"]],
  ["State", ["pending-action", "color-scheme", "clock", "readout"]],
  ["Data & export", ["clipboard", "csv", "download-text"]],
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
