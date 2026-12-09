import type { BentoShape } from "./shared/lib/sodium-bento"

/**
 * The Sodium registry: one entry per installable item.
 *
 * Every component ships for React and Solid: thin wrappers over the same
 * ui-sdk parts (`solid/ui/<name>.tsx` and `react/ui/<name>.tsx`) sharing
 * one stylesheet (`shared/ui/<name>.css`). Everything else is generated from
 * this file: the docs pages, the shadcn-compatible `/r/<framework>/<name>.json`
 * files, `/r/<framework>/<name>.md`, `llms.txt`, and the Copy-prompt text
 * agents use to install a component.
 */

export const UI_SDK_VERSION = "0.1.0-beta.24"
export const SOLID_VERSION = "^2.0.4"
export const REACT_VERSION = "^19.0.0"

export type Framework = "react" | "solid"
export const FRAMEWORKS: Framework[] = ["react", "solid"]

const deps = [`@ui-sdk/core@${UI_SDK_VERSION}`]

function frameworkInfo(label: string, agentImport: string, versions: Record<string, string>) {
  const dependencies = Object.entries(versions).map(([name, version]) => `${name}@${version}`)
  return {
    label,
    agentImport,
    dependencies,
    packages: [...dependencies, ...deps],
  }
}

export const FRAMEWORK_INFO = {
  react: frameworkInfo("React", "@ui-sdk/react/agent", {
    react: REACT_VERSION,
    "react-dom": REACT_VERSION,
    "@ui-sdk/react": UI_SDK_VERSION,
  }),
  solid: frameworkInfo("Solid", "@ui-sdk/solid/agent", {
    "solid-js": SOLID_VERSION,
    "@solidjs/web": SOLID_VERSION,
    "@ui-sdk/solid": UI_SDK_VERSION,
  }),
} satisfies Record<Framework, ReturnType<typeof frameworkInfo>>

/** Where files land in the user's project. */
export const TARGETS = {
  ui: "src/components/ui",
  styles: "src/styles",
} as const

export type TokenSystem = "css" | "tailwind"
export const TOKEN_SYSTEMS: TokenSystem[] = ["css", "tailwind"]
export const TOKEN_SYSTEM_INFO = {
  css: { label: "CSS", themeItem: "theme", stylesheet: `${TARGETS.styles}/sodium.css` },
  tailwind: { label: "Tailwind", themeItem: "theme-tailwind", stylesheet: `${TARGETS.styles}/sodium-tailwind.css` },
} as const satisfies Record<TokenSystem, { label: string; themeItem: string; stylesheet: string }>

export type Category =
  | "Foundation"
  | "Action"
  | "Input"
  | "Choice"
  | "Navigation"
  | "Disclosure"
  | "Overlay"
  | "Display"
  | "Interaction"
  | "Agent"
  | "Motion"
  | "Blocks"

/** Display order of categories in docs and llms.txt. */
export const CATEGORIES: Category[] = [
  "Action",
  "Input",
  "Choice",
  "Navigation",
  "Disclosure",
  "Overlay",
  "Display",
  "Interaction",
  "Agent",
  "Motion",
  "Blocks",
]

export type Prop = {
  name: string
  type: string
  default?: string
  description: string
  /** Which part takes the prop, when the component has several. */
  part?: string
}

/** A knob on the live preview. */
export type Control =
  | { name: string; kind: "select"; options: string[]; default: string }
  | { name: string; kind: "boolean"; default: boolean }
  | { name: string; kind: "text"; default: string }

export type RegistryFile = { path: string; target: string }

export type RegistryItem = {
  name: string
  title: string
  type: "registry:ui" | "registry:style"
  category: Category
  /** Preferred dimensions of the default live catalog preview. */
  preview?: BentoShape
  previewCompactTall?: boolean
  /** One line: what it is. */
  description: string
  /** Shared source files, relative to /registry. */
  sharedFiles: RegistryFile[]
  /** Framework-specific source files; styles and pure utilities stay shared. */
  implementations?: Record<Framework, RegistryFile[]>
  /** Common npm dependencies, in addition to the framework adapter for UI items. */
  dependencies: string[]
  /** Other Sodium items this one needs. */
  registryDependencies: string[]
  /** Parts exported by the component file, in the order you compose them. */
  parts?: string[]
  /** The smallest working usage, shown in docs and prompts. Solid and React JSX, unless `usageReact` says otherwise. */
  usage?: string
  /** React usage, when it differs from `usage` (lists use `.map`, not `<For>`). */
  usageReact?: string
  props?: Prop[]
  /** `data-*` state attributes you can style. */
  attributes?: { part: string; attrs: string[] }[]
  /** What an agent can do with it through the ui-sdk agent bridge. */
  agent?: { actions: string[]; reads: string[]; note?: string }
  controls?: Control[]
  /** Freely installable application compositions and visual presentation effects. */
  block?: { group: string; features: string[]; steps: { ref: string; action: string; args?: unknown[] }[] }
  /** Keyboard interactions. */
  keyboard?: [keys: string, action: string][]
}

const ui = (name: string, extra: string[] = [], helpers: string[] = []) => {
  const names = [name, ...extra]
  const implementation = (framework: Framework) =>
    names.map((file) => ({
      path: `${framework}/ui/${file}.tsx`,
      target: `${TARGETS.ui}/${file}.tsx`,
    }))
  return {
    sharedFiles: [
      ...names.map((file) => ({ path: `shared/ui/${file}.css`, target: `${TARGETS.ui}/${file}.css` })),
      ...helpers.map((file) => ({ path: `shared/lib/sodium-${file}.ts`, target: `src/lib/sodium-${file}.ts` })),
    ],
    implementations: { react: implementation("react"), solid: implementation("solid") },
  }
}

type BlockDefinition = Omit<
  RegistryItem,
  "type" | "category" | "sharedFiles" | "implementations" | "dependencies" | "registryDependencies"
> & {
  primitives: string[]
  helpers?: string[]
  css?: string
  category?: "Blocks" | "Motion"
}
const freeBlock = (definition: BlockDefinition): RegistryItem => {
  const { primitives, helpers, css, category, ...item } = definition
  const base = ui(item.name, [], helpers)
  const sharedFiles = css
    ? [
        { path: `shared/ui/${css}.css`, target: `${TARGETS.ui}/${css}.css` },
        ...(helpers ?? []).map((file) => ({
          path: `shared/lib/sodium-${file}.ts`,
          target: `src/lib/sodium-${file}.ts`,
        })),
      ]
    : base.sharedFiles
  return {
    ...item,
    sharedFiles,
    implementations: base.implementations,
    type: "registry:ui",
    category: category ?? "Blocks",
    dependencies: deps,
    registryDependencies: ["theme", ...primitives],
    controls: [],
  }
}

export const registry: RegistryItem[] = [
  {
    name: "theme",
    title: "Theme",
    type: "registry:style",
    category: "Foundation",
    description:
      "Design tokens (color, type, radius, motion) and cascade layers every component reads. Light and dark.",
    sharedFiles: [{ path: "shared/styles/theme.css", target: TOKEN_SYSTEM_INFO.css.stylesheet }],
    dependencies: deps,
    registryDependencies: [],
  },
  {
    name: "theme-tailwind",
    title: "Theme (Tailwind v4)",
    type: "registry:style",
    category: "Foundation",
    description: "Sodium tokens, state variants and utilities for Tailwind v4.",
    sharedFiles: [{ path: "shared/styles/theme-tailwind.css", target: TOKEN_SYSTEM_INFO.tailwind.stylesheet }],
    dependencies: deps,
    registryDependencies: [],
  },
  {
    name: "button",
    title: "Button",
    type: "registry:ui",
    category: "Action",
    description: "Triggers an action. Async handlers announce pending feedback and prevent repeat presses.",
    ...ui("button"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Button"],
    usage: `<Button onClick={() => save()}>Save changes</Button>`,
    props: [
      {
        name: "variant",
        type: `"primary" | "secondary" | "outline" | "ghost" | "danger" | "accent"`,
        default: `"primary"`,
        description: "Visual weight.",
      },
      {
        name: "size",
        type: `"sm" | "md" | "lg" | "icon"`,
        default: `"md"`,
        description: "Height and padding. `icon` is square; give it an aria-label.",
      },
      {
        name: "onClick",
        type: "(event, { source }) => unknown",
        description: "Runs on press. Return a Promise to stay pending until it settles.",
      },
      { name: "disabled", type: "boolean", default: "false", description: "Stops presses and leaves the tab order." },
      {
        name: "focusableWhenDisabled",
        type: "boolean",
        default: "false",
        description: "Keeps a disabled button focusable, using aria-disabled.",
      },
      {
        name: "pendingAnnouncement",
        type: "string",
        default: `"Loading"`,
        description: "What screen readers hear after one second of pending.",
      },
      {
        name: "render",
        type: "(props, state) => JSX.Element",
        description: "Render as another element, like an <a>, keeping button behavior.",
      },
    ],
    attributes: [{ part: "button", attrs: ["data-variant", "data-size", "data-pending", "data-disabled"] }],
    agent: { actions: ["press"], reads: ["label", "disabled", "pending"] },
    controls: [
      {
        name: "variant",
        kind: "select",
        options: ["primary", "secondary", "outline", "ghost", "danger", "accent"],
        default: "primary",
      },
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "md" },
      { name: "disabled", kind: "boolean", default: false },
      { name: "label", kind: "text", default: "Save changes" },
    ],
    keyboard: [
      ["Enter", "Presses the button."],
      ["Space", "Presses the button."],
    ],
  },
  {
    name: "input",
    title: "Input",
    type: "registry:ui",
    category: "Input",
    description: "A text field with optional clear action.",
    ...ui("input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["InputGroup", "Input", "InputClear"],
    usage: `<Input aria-label="Project name" placeholder="Acme" />`,
    props: [
      { name: "size", type: `"sm" | "md" | "lg"`, default: `"md"`, description: "Height.", part: "Input" },
      { name: "value", type: "string", description: "The value, for a controlled field.", part: "Input" },
      {
        name: "defaultValue",
        type: "string",
        description: "The starting value. A form reset returns here.",
        part: "Input",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description:
          "Runs on typing, clear, reset or an agent. `details.source` says who; `details.cancel()` rejects it.",
        part: "Input",
      },
      {
        name: "disabled / readonly / required",
        type: "boolean",
        description: "Native field states, mirrored to data attributes.",
        part: "Input",
      },
    ],
    attributes: [
      { part: "input", attrs: ["data-size", "data-filled", "data-disabled", "data-readonly", "data-required"] },
      { part: "input-group", attrs: ["data-filled", "data-disabled"] },
    ],
    agent: { actions: ["setValue", "clear"], reads: ["label", "value"] },
    controls: [
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "md" },
      { name: "placeholder", kind: "text", default: "Search projects" },
      { name: "clearable", kind: "boolean", default: true },
      { name: "disabled", kind: "boolean", default: false },
    ],
  },
  {
    name: "checkbox",
    title: "Checkbox",
    type: "registry:ui",
    category: "Choice",
    description: "Select an option, including indeterminate and grouped states.",
    ...ui("checkbox"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["CheckboxGroup", "Checkbox"],
    usage: `<label>\n  <Checkbox name="terms" />\n  Accept terms\n</label>`,
    props: [
      { name: "checked", type: `boolean | "indeterminate"`, description: "Controlled state." },
      { name: "defaultChecked", type: `boolean | "indeterminate"`, description: "Starting state, when uncontrolled." },
      {
        name: "onCheckedChange",
        type: "(checked, details) => void",
        description: "Runs when a person, reset or agent changes it.",
      },
      { name: "parent", type: "boolean", description: "Checks or unchecks every checkbox in its CheckboxGroup." },
      { name: "name / value", type: "string", description: "What it submits with a form." },
      { name: "disabled / readOnly / required", type: "boolean", description: "Native control states." },
    ],
    attributes: [
      { part: "checkbox", attrs: ["data-checked", "data-unchecked", "data-indeterminate", "data-disabled"] },
    ],
    agent: {
      actions: ["setChecked"],
      reads: ["label", "checked"],
      note: "A `CheckboxGroup` registers too, with `setValue` and `setAll` for its checked values.",
    },
    controls: [
      { name: "label", kind: "text", default: "Email me about new releases" },
      { name: "indeterminate", kind: "boolean", default: false },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [["Space", "Toggles the checkbox."]],
  },
  {
    name: "switch",
    title: "Switch",
    type: "registry:ui",
    category: "Choice",
    description: "Toggle a setting on or off immediately.",
    ...ui("switch"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Switch"],
    usage: `<label>\n  Airplane mode\n  <Switch />\n</label>`,
    props: [
      { name: "size", type: `"sm" | "md"`, default: `"md"`, description: "Track size." },
      { name: "checked", type: "boolean", description: "Controlled state." },
      { name: "defaultChecked", type: "boolean", description: "Starting state, when uncontrolled." },
      {
        name: "onCheckedChange",
        type: "(checked, details) => void",
        description: "Runs when a person, reset or agent changes it.",
      },
      { name: "disabled / readOnly / required", type: "boolean", description: "Native control states." },
    ],
    attributes: [
      { part: "switch", attrs: ["data-size", "data-checked", "data-unchecked", "data-disabled", "data-invalid"] },
    ],
    agent: { actions: ["setChecked"], reads: ["label", "checked"] },
    controls: [
      { name: "size", kind: "select", options: ["sm", "md"], default: "md" },
      { name: "label", kind: "text", default: "Auto-deploy on push" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Space", "Toggles the switch."],
      ["Enter", "Toggles the switch."],
    ],
  },
  {
    name: "segmented-control",
    title: "Segmented Control",
    type: "registry:ui",
    category: "Choice",
    description: "Choose one of several views or settings.",
    ...ui("segmented-control"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["SegmentedControl", "SegmentedControlItem"],
    usage: `<SegmentedControl aria-label="View mode" defaultValue="overview">\n  <SegmentedControlItem value="overview">Overview</SegmentedControlItem>\n  <SegmentedControlItem value="activity">Activity</SegmentedControlItem>\n  <SegmentedControlItem value="settings">Settings</SegmentedControlItem>\n</SegmentedControl>`,
    props: [
      { name: "size", type: `"sm" | "md" | "lg"`, default: '"md"', description: "Control height." },
      { name: "value / defaultValue", type: "string | null", description: "Controlled or initial selection." },
      { name: "onValueChange", type: "(value, details) => void", description: "Reports selection changes." },
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        default: '"horizontal"',
        description: "Layout direction.",
      },
      { name: "disabled / readOnly", type: "boolean", description: "Prevents selection changes." },
      { name: "value", type: "string", description: "Unique choice value.", part: "SegmentedControlItem" },
    ],
    attributes: [
      { part: "segmented-control", attrs: ["data-size", "data-disabled", "data-orientation"] },
      { part: "segmented-control-item", attrs: ["data-checked", "data-unchecked", "data-disabled"] },
    ],
    agent: { actions: ["setValue"], reads: ["label", "value", "items"] },
    controls: [{ name: "size", kind: "select", options: ["sm", "md", "lg"], default: "md" }],
    keyboard: [
      ["Arrow keys", "Move to and select an enabled item."],
      ["Space", "Select the focused item."],
    ],
  },
  {
    name: "rating",
    title: "Rating",
    type: "registry:ui",
    category: "Choice",
    description: "Pick a whole or half score with a tactile star or dot preview.",
    ...ui("rating"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Rating"],
    usage: `<Rating aria-label="Experience" defaultValue={4} max={5} allowHalf showScore />`,
    props: [
      { name: "value / defaultValue", type: "number | null", description: "Controlled or initial score." },
      { name: "max", type: "number", default: "5", description: "Maximum score and number of glyphs." },
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Glyph and hit target size." },
      { name: "shape", type: '"star" | "dot"', default: '"star"', description: "Rating glyph." },
      { name: "allowHalf", type: "boolean", default: "false", description: "Allow half-step scores." },
      { name: "showScore", type: "boolean", default: "false", description: "Display a tabular score." },
      { name: "readOnly / disabled", type: "boolean", description: "Prevents rating changes." },
      { name: "onValueChange", type: "(value, details) => void", description: "Reports score changes." },
    ],
    attributes: [{ part: "rating-item", attrs: ["data-filled", "data-partial", "data-highlighted", "data-checked"] }],
    agent: { actions: ["setValue"], reads: ["label", "value", "max"] },
    controls: [
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "md" },
      { name: "shape", kind: "select", options: ["star", "dot"], default: "star" },
      { name: "allowHalf", kind: "boolean", default: true },
    ],
    keyboard: [
      ["Arrow keys", "Step between scores."],
      ["Space", "Select the focused score."],
    ],
  },
  {
    name: "elastic-slider",
    title: "Elastic Slider",
    type: "registry:ui",
    category: "Interaction",
    description: "A graduated range control with a live numeric value and restrained elastic rail feedback.",
    ...ui("elastic-slider", [], ["elastic-slider"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["ElasticSlider"],
    usage: `<ElasticSlider label="Export quality" defaultValue={70} min={0} max={100} unit="%" />`,
    props: [
      { name: "label", type: "string", description: "Visible and accessible control name." },
      { name: "value / defaultValue", type: "number", description: "Controlled or initial value." },
      { name: "min / max / step", type: "number", description: "Range bounds and increments." },
      { name: "ticks", type: "number", default: "21", description: "Number of visible graduations." },
      { name: "unit", type: "string", description: "Suffix shown beside the value." },
      { name: "format", type: "NumberFormat", description: "Formats the value for display and accessibility." },
      { name: "onValueChange", type: "(value, details) => void", description: "Reports changes." },
    ],
    attributes: [{ part: "elastic-slider", attrs: ["data-dragging"] }],
    agent: { actions: ["setValue"], reads: ["label", "value", "min", "max", "step"] },
    controls: [{ name: "ticks", kind: "select", options: ["11", "21", "41"], default: "21" }],
    keyboard: [
      ["Arrow keys", "Adjust the value by a step."],
      ["Home / End", "Set the first or last value."],
    ],
  },
  {
    name: "tabs",
    title: "Tabs",
    type: "registry:ui",
    category: "Navigation",
    description: "Switch between panels with segmented or underline navigation.",
    ...ui("tabs", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Tabs", "TabsList", "TabsTab", "TabsPanel"],
    usage: `<Tabs defaultValue="overview">\n  <TabsList aria-label="Project">\n    <TabsTab value="overview">Overview</TabsTab>\n    <TabsTab value="settings">Settings</TabsTab>\n  </TabsList>\n  <TabsPanel value="overview">…</TabsPanel>\n  <TabsPanel value="settings">…</TabsPanel>\n</Tabs>`,
    props: [
      {
        name: "variant",
        type: `"segmented" | "underline"`,
        default: `"segmented"`,
        description: "Indicator style.",
        part: "TabsList",
      },
      {
        name: "value / defaultValue",
        type: "string | null",
        description: "Selected tab, controlled or initial.",
        part: "Tabs",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Runs when the selection changes.",
        part: "Tabs",
      },
      {
        name: "orientation",
        type: `"horizontal" | "vertical"`,
        default: `"horizontal"`,
        description: "Which arrow keys move between tabs.",
        part: "Tabs",
      },
      {
        name: "value",
        type: "string",
        description: "Pairs a tab with the panel of the same value.",
        part: "TabsTab / TabsPanel",
      },
    ],
    attributes: [
      { part: "tabs-tab", attrs: ["data-selected", "data-disabled", "data-orientation"] },
      { part: "tabs-list", attrs: ["data-variant", "data-orientation", "data-activation-direction"] },
      { part: "tabs-panel", attrs: ["data-selected", "data-starting-style", "data-ending-style"] },
    ],
    agent: { actions: ["setValue"], reads: ["label", "value"] },
    controls: [{ name: "variant", kind: "select", options: ["segmented", "underline"], default: "segmented" }],
    keyboard: [
      ["← →", "Move to the previous or next tab."],
      ["Home / End", "Move to the first or last tab."],
    ],
  },
  {
    name: "dialog",
    title: "Dialog",
    type: "registry:ui",
    category: "Overlay",
    description: "A modal window with backdrop, focus trap and scroll lock. Becomes a sheet on small screens.",
    ...ui("dialog"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: [
      "Dialog",
      "DialogTrigger",
      "DialogContent",
      "DialogHeader",
      "DialogTitle",
      "DialogDescription",
      "DialogFooter",
      "DialogClose",
    ],
    usage: `<Dialog>\n  <DialogTrigger>Rename project</DialogTrigger>\n  <DialogContent>\n    <DialogHeader>\n      <DialogTitle>Rename project</DialogTitle>\n      <DialogDescription>Links to the old name keep working.</DialogDescription>\n    </DialogHeader>\n    <DialogFooter>\n      <DialogClose>Cancel</DialogClose>\n      <DialogClose variant="primary" value="confirm">Save</DialogClose>\n    </DialogFooter>\n  </DialogContent>\n</Dialog>`,
    props: [
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial open state.", part: "Dialog" },
      {
        name: "onOpenChange",
        type: "(open, details) => void",
        description: "`details.returnValue` is the value of the Close that closed it.",
        part: "Dialog",
      },
      {
        name: "modal",
        type: `boolean | "trap-focus"`,
        default: "true",
        description: "Whether the page behind is inert.",
        part: "Dialog",
      },
      {
        name: "dismissible",
        type: "boolean",
        default: "true",
        description: "Whether Escape and outside presses close it.",
        part: "Dialog",
      },
      {
        name: "variant / size",
        type: "Button props",
        default: `"outline"`,
        description: "Button look of the trigger and close parts.",
        part: "DialogTrigger / DialogClose",
      },
      {
        name: "showClose",
        type: "boolean",
        default: "true",
        description: "The × button in the corner.",
        part: "DialogContent",
      },
      {
        name: "value",
        type: "string",
        description: "Reported as returnValue when this Close closes the dialog.",
        part: "DialogClose",
      },
    ],
    attributes: [
      {
        part: "dialog-content",
        attrs: ["data-open", "data-closed", "data-starting-style", "data-ending-style", "data-presentation"],
      },
      { part: "dialog-backdrop", attrs: ["data-starting-style", "data-ending-style"] },
    ],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open", "text", "buttons"],
      note: '`press` with a button\'s text, like `["Save"]`, opens the dialog if needed and presses that button inside it.',
    },
    controls: [
      { name: "title", kind: "text", default: "Rename project" },
      { name: "showClose", kind: "boolean", default: true },
      { name: "dismissible", kind: "boolean", default: true },
    ],
    keyboard: [
      ["Esc", "Closes the dialog."],
      ["Tab", "Moves focus, kept inside the dialog."],
    ],
  },
  {
    name: "popover",
    title: "Popover",
    type: "registry:ui",
    category: "Overlay",
    description: "A floating panel anchored to its trigger. Flips away from edges; light-dismiss by default.",
    ...ui("popover"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Popover", "PopoverTrigger", "PopoverContent", "PopoverTitle", "PopoverDescription", "PopoverClose"],
    usage: `<Popover>\n  <PopoverTrigger>Share</PopoverTrigger>\n  <PopoverContent>\n    <PopoverTitle>Share this document</PopoverTitle>\n    <PopoverDescription>Anyone with the link can view it.</PopoverDescription>\n  </PopoverContent>\n</Popover>`,
    props: [
      {
        name: "open / defaultOpen",
        type: "boolean",
        description: "Controlled or initial open state.",
        part: "Popover",
      },
      {
        name: "onOpenChange",
        type: "(open, details) => void",
        description: "Runs when it wants to open or close.",
        part: "Popover",
      },
      {
        name: "openOnHover",
        type: "boolean",
        default: "false",
        description: "Open when the pointer rests on the trigger.",
        part: "Popover",
      },
      {
        name: "modal",
        type: `boolean | "trap-focus"`,
        default: "false",
        description: "Trap focus and make the page inert.",
        part: "Popover",
      },
      {
        name: "side",
        type: `"top" | "right" | "bottom" | "left"`,
        default: `"bottom"`,
        description: "Preferred side. Flips when there's no room.",
        part: "PopoverContent",
      },
      {
        name: "align",
        type: `"start" | "center" | "end"`,
        default: `"center"`,
        description: "Alignment along that side.",
        part: "PopoverContent",
      },
      {
        name: "sideOffset",
        type: "number",
        default: "8",
        description: "Gap to the trigger, in px.",
        part: "PopoverContent",
      },
    ],
    attributes: [
      {
        part: "popover-content",
        attrs: ["data-open", "data-side", "data-align", "data-starting-style", "data-ending-style"],
      },
    ],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open", "text", "buttons"] },
    controls: [
      { name: "side", kind: "select", options: ["bottom", "top", "right", "left"], default: "bottom" },
      { name: "align", kind: "select", options: ["center", "start", "end"], default: "center" },
      { name: "openOnHover", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Enter / Space", "On the trigger, opens or closes it."],
      ["Esc", "Closes it and returns focus to the trigger."],
    ],
  },
  {
    name: "select",
    title: "Select",
    type: "registry:ui",
    category: "Choice",
    description: "Pick one value from a list. Typeahead, keyboard navigation, and readable by agents while closed.",
    ...ui("select", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "Select",
      "SelectLabel",
      "SelectTrigger",
      "SelectContent",
      "SelectGroup",
      "SelectGroupLabel",
      "SelectItem",
      "SelectSeparator",
    ],
    usage: `<Select items={regions} defaultValue="eu">\n  <SelectLabel>Region</SelectLabel>\n  <SelectTrigger />\n  <SelectContent>\n    <For each={regions}>\n      {(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}\n    </For>\n  </SelectContent>\n</Select>`,
    usageReact: `<Select items={regions} defaultValue="eu">\n  <SelectLabel>Region</SelectLabel>\n  <SelectTrigger />\n  <SelectContent>\n    {regions.map((r) => (\n      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>\n    ))}\n  </SelectContent>\n</Select>`,
    props: [
      {
        name: "items",
        type: "{ value, label }[]",
        description: "Choices as data. Lets the trigger and agents see labels before the list opens.",
        part: "Select",
      },
      {
        name: "value / defaultValue",
        type: "T | null",
        description: "Selected value, controlled or initial.",
        part: "Select",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Runs when a person, reset or agent picks a value.",
        part: "Select",
      },
      { name: "placeholder", type: "string", description: "Shown while nothing is selected.", part: "Select" },
      { name: "multiple", type: "boolean", default: "false", description: "Allow several values.", part: "Select" },
      { name: "value", type: "T", description: "What choosing this item selects.", part: "SelectItem" },
    ],
    attributes: [
      { part: "select-trigger", attrs: ["data-open", "data-placeholder", "data-disabled"] },
      { part: "select-item", attrs: ["data-highlighted", "data-selected", "data-disabled"] },
      { part: "select-content", attrs: ["data-side", "data-starting-style", "data-ending-style"] },
    ],
    agent: {
      actions: ["setValue", "setOpen", "setQuery", "clear"],
      reads: ["label", "value", "items"],
      note: "Pass `items` so agents can list choices with `query` while the list is closed.",
    },
    controls: [
      { name: "placeholder", kind: "text", default: "Choose a region" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Enter / Space / ↓", "Opens the list."],
      ["↑ ↓", "Moves through items."],
      ["Type a letter", "Jumps to the first matching item."],
      ["Esc", "Closes without choosing."],
    ],
  },
  {
    name: "field",
    title: "Field",
    type: "registry:ui",
    category: "Input",
    description: "Connect labels, descriptions and validation messages to a control.",
    ...ui("field"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Field", "FieldLabel", "FieldDescription", "FieldError", "FieldSet", "FieldLegend", "FieldGroup", "Label"],
    usage: `<Field name="email">\n  <FieldLabel>Email</FieldLabel>\n  <Input type="email" required />\n  <FieldDescription>We'll never share it.</FieldDescription>\n  <FieldError />\n</Field>`,
    props: [
      { name: "name", type: "string", description: "Form name for the control inside.", part: "Field" },
      {
        name: "invalid",
        type: "boolean",
        description: "Show as invalid now, instead of after a submit.",
        part: "Field",
      },
      { name: "disabled", type: "boolean", description: "Disables the control and dims the label.", part: "Field" },
      {
        name: "children",
        type: "string | (state) => JSX",
        description: "Custom message. Without it, shows the browser's validation message.",
        part: "FieldError",
      },
    ],
    attributes: [
      { part: "field", attrs: ["data-invalid", "data-disabled"] },
      { part: "field-error", attrs: ["data-invalid"] },
    ],
    agent: {
      actions: [],
      reads: ["label", "errors"],
      note: "Field isn't a component of its own to the bridge: it names the control inside, so agents find an Input by its FieldLabel, and see validation `errors` on it.",
    },
    controls: [
      { name: "label", kind: "text", default: "Handle" },
      { name: "description", kind: "text", default: "3 characters or more." },
      { name: "invalid", kind: "boolean", default: false },
    ],
  },
  {
    name: "textarea",
    title: "Textarea",
    type: "registry:ui",
    category: "Input",
    description: "A multiline field that can grow with its content.",
    ...ui("textarea"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Textarea"],
    usage: `<Textarea aria-label="Release notes" placeholder="What changed?" />`,
    props: [
      { name: "autosize", type: "boolean", default: "true", description: "Grow with the text up to 16rem. Pure CSS." },
      { name: "rows", type: "number", default: "3", description: "Starting height in lines." },
      { name: "value / defaultValue", type: "string", description: "Controlled or initial value." },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs on typing, reset or an agent." },
    ],
    attributes: [{ part: "textarea", attrs: ["data-autosize", "data-filled", "data-disabled", "data-readonly"] }],
    agent: { actions: ["setValue", "clear"], reads: ["label", "value"] },
    controls: [
      { name: "placeholder", kind: "text", default: "What changed in this release?" },
      { name: "autosize", kind: "boolean", default: true },
      { name: "disabled", kind: "boolean", default: false },
    ],
  },
  {
    name: "radio",
    title: "Radio Group",
    type: "registry:ui",
    category: "Choice",
    description: "Choose exactly one visible option.",
    ...ui("radio"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["RadioGroup", "Radio"],
    usage: `<RadioGroup aria-label="Plan" defaultValue="pro">\n  <label><Radio value="hobby" /> Hobby</label>\n  <label><Radio value="pro" /> Pro</label>\n</RadioGroup>`,
    props: [
      {
        name: "value / defaultValue",
        type: "string | null",
        description: "Selected value, controlled or initial.",
        part: "RadioGroup",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Runs when a person, reset or agent picks one.",
        part: "RadioGroup",
      },
      {
        name: "orientation",
        type: `"vertical" | "horizontal"`,
        default: `"vertical"`,
        description: "Layout. Arrow keys work either way.",
        part: "RadioGroup",
      },
      { name: "value", type: "string", description: "What choosing this radio selects.", part: "Radio" },
    ],
    attributes: [
      { part: "radio", attrs: ["data-checked", "data-unchecked", "data-disabled"] },
      { part: "radio-group", attrs: ["data-disabled", "data-required"] },
    ],
    agent: { actions: ["setValue"], reads: ["label", "value", "items"] },
    controls: [
      { name: "orientation", kind: "select", options: ["vertical", "horizontal"], default: "vertical" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [["↑ ↓ ← →", "Move to and select the next or previous radio."]],
  },
  {
    name: "toggle",
    title: "Toggle",
    type: "registry:ui",
    category: "Action",
    description: "A pressed/unpressed button, alone or in a group like a text-alignment bar.",
    ...ui("toggle"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Toggle", "ToggleGroup", "ToggleIcon"],
    usage: `<ToggleGroup aria-label="Alignment" defaultValue={["left"]}>\n  <Toggle value="left">Left</Toggle>\n  <Toggle value="center">Center</Toggle>\n</ToggleGroup>`,
    props: [
      {
        name: "variant",
        type: `"ghost" | "outline"`,
        default: `"ghost"`,
        description: "Border or not. Groups default to outline.",
        part: "Toggle / ToggleGroup",
      },
      {
        name: "size",
        type: `"sm" | "md" | "lg"`,
        default: `"md"`,
        description: "Height.",
        part: "Toggle / ToggleGroup",
      },
      {
        name: "pressed / defaultPressed",
        type: "boolean",
        description: "Controlled or initial state.",
        part: "Toggle",
      },
      {
        name: "onPressedChange",
        type: "(pressed, details) => void",
        description: "Runs when it changes.",
        part: "Toggle",
      },
      {
        name: "value / defaultValue",
        type: "string[]",
        description: "Pressed toggles in a group.",
        part: "ToggleGroup",
      },
      {
        name: "multiple",
        type: "boolean",
        default: "false",
        description: "Allow several pressed at once.",
        part: "ToggleGroup",
      },
    ],
    attributes: [{ part: "toggle", attrs: ["data-pressed", "data-disabled", "data-variant", "data-size"] }],
    agent: {
      actions: ["setPressed"],
      reads: ["label", "pressed"],
      note: "A ToggleGroup registers too, by its label, with `setValue` and `toggle`.",
    },
    controls: [
      { name: "variant", kind: "select", options: ["ghost", "outline"], default: "outline" },
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "md" },
      { name: "multiple", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Space / Enter", "Toggles it."],
      ["← →", "Move between toggles in a group."],
    ],
  },
  {
    name: "slider",
    title: "Slider",
    type: "registry:ui",
    category: "Input",
    description: "Drag to select a number or range.",
    ...ui("slider"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Slider"],
    usage: `<Slider label="Volume" defaultValue={60} showValue />`,
    props: [
      { name: "label", type: "string", description: "Visible label; names a single thumb." },
      { name: "thumbLabels", type: "string[]", description: "Names for a range's thumbs." },
      { name: "showValue", type: "boolean", default: "false", description: "Show the value beside the label." },
      { name: "value / defaultValue", type: "number | number[]", description: "One number, or an array for a range." },
      { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Bounds and increment." },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Runs while dragging, typing arrows, or by an agent.",
      },
      { name: "orientation", type: `"horizontal" | "vertical"`, default: `"horizontal"`, description: "Axis." },
    ],
    attributes: [
      { part: "slider", attrs: ["data-dragging", "data-disabled", "data-orientation"] },
      { part: "slider-thumb", attrs: ["data-dragging", "data-index"] },
    ],
    agent: { actions: ["setValue"], reads: ["label", "value", "min", "max", "step"] },
    controls: [
      { name: "label", kind: "text", default: "Volume" },
      { name: "range", kind: "boolean", default: false },
      { name: "showValue", kind: "boolean", default: true },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["← → ↑ ↓", "Step down or up."],
      ["Page Up / Down", "Step by ten."],
      ["Home / End", "Jump to min or max."],
    ],
  },
  {
    name: "accordion",
    title: "Accordion",
    type: "registry:ui",
    category: "Disclosure",
    description: "Expand and collapse stacked sections.",
    ...ui("accordion"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Accordion", "AccordionItem", "AccordionTrigger", "AccordionPanel"],
    usage: `<Accordion aria-label="FAQ">\n  <AccordionItem value="shipping">\n    <AccordionTrigger>Shipping</AccordionTrigger>\n    <AccordionPanel>Orders arrive in 5–7 days.</AccordionPanel>\n  </AccordionItem>\n</Accordion>`,
    props: [
      {
        name: "value / defaultValue",
        type: "string[]",
        description: "Open items, controlled or initial.",
        part: "Accordion",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Runs when items open or close.",
        part: "Accordion",
      },
      {
        name: "multiple",
        type: "boolean",
        default: "false",
        description: "Let several items be open together.",
        part: "Accordion",
      },
      { name: "value", type: "string", description: "Identifies the item.", part: "AccordionItem" },
      { name: "disabled", type: "boolean", description: "Keep it as it is.", part: "AccordionItem" },
    ],
    attributes: [
      { part: "accordion-item", attrs: ["data-open", "data-closed", "data-disabled"] },
      { part: "accordion-panel", attrs: ["data-starting-style", "data-ending-style", "--accordion-panel-height"] },
    ],
    agent: {
      actions: ["open", "close", "toggle", "setValue", "openAll", "closeAll"],
      reads: ["label", "value", "items"],
      note: "Give the Accordion an `aria-label`. Agents can also reach a field inside a closed section by name: the bridge opens it for them.",
    },
    controls: [{ name: "multiple", kind: "boolean", default: false }],
    keyboard: [
      ["Enter / Space", "Open or close the focused section."],
      ["↑ ↓", "Move between headers."],
    ],
  },
  {
    name: "collapsible",
    title: "Collapsible",
    type: "registry:ui",
    category: "Disclosure",
    description: "Reveal optional content behind a single trigger.",
    ...ui("collapsible"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Collapsible", "CollapsibleTrigger", "CollapsiblePanel"],
    usage: `<Collapsible>\n  <CollapsibleTrigger>Advanced options</CollapsibleTrigger>\n  <CollapsiblePanel>…</CollapsiblePanel>\n</Collapsible>`,
    props: [
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "Collapsible" },
      {
        name: "onOpenChange",
        type: "(open, details) => void",
        description: "Runs when it opens or closes.",
        part: "Collapsible",
      },
      { name: "disabled", type: "boolean", description: "Keep it as it is.", part: "Collapsible" },
    ],
    attributes: [
      {
        part: "collapsible-panel",
        attrs: ["data-open", "data-closed", "data-starting-style", "data-ending-style", "--collapsible-panel-height"],
      },
    ],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open"],
      note: "A step that names a control inside a closed panel opens it first.",
    },
    controls: [{ name: "label", kind: "text", default: "Advanced options" }],
  },
  {
    name: "separator",
    title: "Separator",
    type: "registry:ui",
    category: "Display",
    description: "A horizontal or vertical rule between groups of content.",
    ...ui("separator"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Separator"],
    usage: `<Separator />\n<Separator orientation="vertical" />`,
    props: [
      {
        name: "orientation",
        type: `"horizontal" | "vertical"`,
        default: `"horizontal"`,
        description: "Direction of the line.",
      },
      { name: "decorative", type: "boolean", description: "Hide it from screen readers when it's only visual." },
    ],
    attributes: [{ part: "separator", attrs: ["data-orientation"] }],
    controls: [{ name: "orientation", kind: "select", options: ["horizontal", "vertical"], default: "horizontal" }],
  },
  {
    name: "tooltip",
    title: "Tooltip",
    type: "registry:ui",
    category: "Overlay",
    description: "A short hint on hover or keyboard focus.",
    ...ui("tooltip"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Tooltip", "TooltipTrigger", "TooltipContent"],
    usage: `<Tooltip>\n  <TooltipTrigger size="icon" aria-label="Copy link"><CopyIcon /></TooltipTrigger>\n  <TooltipContent>Copy link</TooltipContent>\n</Tooltip>`,
    props: [
      {
        name: "delay",
        type: "number",
        default: "600",
        description: "Ms of hover before it opens. Later tooltips open at once.",
        part: "Tooltip",
      },
      {
        name: "closeDelay",
        type: "number",
        default: "0",
        description: "Ms it stays after the pointer leaves.",
        part: "Tooltip",
      },
      {
        name: "variant / size",
        type: "Button props",
        default: `"ghost"`,
        description: "Button look of the trigger.",
        part: "TooltipTrigger",
      },
      {
        name: "side / align",
        type: "Side / Align",
        default: `"top" / "center"`,
        description: "Placement; flips at edges.",
        part: "TooltipContent",
      },
      {
        name: "arrow",
        type: "boolean",
        default: "false",
        description: "Point at the trigger.",
        part: "TooltipContent",
      },
    ],
    attributes: [
      { part: "tooltip-content", attrs: ["data-open", "data-side", "data-starting-style", "data-ending-style"] },
    ],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open", "text"],
      note: "Registers by its trigger's label. `press` presses the trigger itself.",
    },
    controls: [
      { name: "side", kind: "select", options: ["top", "right", "bottom", "left"], default: "top" },
      { name: "arrow", kind: "boolean", default: true },
      { name: "text", kind: "text", default: "Copy link" },
    ],
  },
  {
    name: "menu",
    title: "Menu",
    type: "registry:ui",
    category: "Action",
    description: "A dropdown of commands with groups, shortcuts, checkbox and radio items, and submenus.",
    ...ui("menu", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: [
      "Menu",
      "MenuTrigger",
      "MenuContent",
      "MenuItem",
      "MenuCheckboxItem",
      "MenuRadioGroup",
      "MenuRadioItem",
      "MenuGroup",
      "MenuGroupLabel",
      "MenuSeparator",
      "MenuShortcut",
      "MenuSub",
      "MenuSubTrigger",
      "MenuSubContent",
    ],
    usage: `<Menu onAction={(value) => run(value)}>\n  <MenuTrigger>Actions</MenuTrigger>\n  <MenuContent>\n    <MenuItem value="rename">Rename</MenuItem>\n    <MenuItem value="delete" data-destructive>Delete</MenuItem>\n  </MenuContent>\n</Menu>`,
    props: [
      {
        name: "onAction",
        type: "(value, details) => unknown",
        description: "Runs with the chosen item's value. Return a Promise to keep it pending.",
        part: "Menu",
      },
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "Menu" },
      {
        name: "variant / size",
        type: "Button props",
        default: `"outline"`,
        description: "Button look of the trigger.",
        part: "MenuTrigger",
      },
      { name: "value", type: "string", description: "Reported to onAction.", part: "MenuItem" },
      { name: "onSelect", type: "() => unknown", description: "Per-item handler.", part: "MenuItem" },
      {
        name: "closeOnSelect",
        type: "boolean",
        default: "true",
        description: "Keep the menu open after choosing.",
        part: "MenuItem",
      },
      { name: "data-destructive", type: "attribute", description: "Colors the item as dangerous.", part: "MenuItem" },
    ],
    attributes: [
      { part: "menu-content", attrs: ["data-open", "data-side", "data-starting-style", "data-ending-style"] },
      { part: "menu-item", attrs: ["data-highlighted", "data-disabled", "data-destructive"] },
    ],
    agent: {
      actions: ["press", "setOpen"],
      reads: ["label", "open", "buttons"],
      note: '`press` with an item\'s text, like `["Rename"]`, opens the menu and chooses it in one step.',
    },
    controls: [
      { name: "side", kind: "select", options: ["bottom", "top", "right", "left"], default: "bottom" },
      { name: "align", kind: "select", options: ["start", "center", "end"], default: "start" },
    ],
    keyboard: [
      ["Enter / Space / ↓", "Open the menu from its trigger."],
      ["↑ ↓", "Move between items."],
      ["Type a letter", "Jump to a matching item."],
      ["→ / ←", "Open or close a submenu."],
      ["Esc", "Close."],
    ],
  },
  {
    name: "alert-dialog",
    title: "Alert Dialog",
    type: "registry:ui",
    category: "Overlay",
    description: "Confirm or cancel consequential actions before continuing.",
    ...ui("alert-dialog"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: [
      "AlertDialog",
      "AlertDialogTrigger",
      "AlertDialogContent",
      "AlertDialogHeader",
      "AlertDialogTitle",
      "AlertDialogDescription",
      "AlertDialogFooter",
      "AlertDialogClose",
    ],
    usage: `<AlertDialog>\n  <AlertDialogTrigger variant="danger">Delete</AlertDialogTrigger>\n  <AlertDialogContent>\n    <AlertDialogHeader>\n      <AlertDialogTitle>Delete project?</AlertDialogTitle>\n      <AlertDialogDescription>This can't be undone.</AlertDialogDescription>\n    </AlertDialogHeader>\n    <AlertDialogFooter>\n      <AlertDialogClose>Cancel</AlertDialogClose>\n      <AlertDialogClose variant="danger" value="confirm">Delete</AlertDialogClose>\n    </AlertDialogFooter>\n  </AlertDialogContent>\n</AlertDialog>`,
    props: [
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "AlertDialog" },
      {
        name: "onOpenChange",
        type: "(open, details) => void",
        description: "`details.returnValue` is the Close that was pressed.",
        part: "AlertDialog",
      },
      { name: "value", type: "string", description: `"confirm" resolves confirm() to true.`, part: "AlertDialogClose" },
      {
        name: "confirm(options)",
        type: "() => Promise<boolean>",
        description: "Ask from code: `if (await confirm({ title })) …`.",
        part: "function",
      },
    ],
    attributes: [{ part: "alert-dialog-content", attrs: ["data-open", "data-starting-style", "data-ending-style"] }],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open", "text", "buttons"],
      note: "Mark the confirming button with `data-agent-confirm` so an agent has to ask a person before pressing it.",
    },
    controls: [
      { name: "title", kind: "text", default: "Delete Apollo?" },
      { name: "confirmLabel", kind: "text", default: "Delete" },
    ],
    keyboard: [["Tab", "Moves between the choices; focus starts on Cancel."]],
  },
  {
    name: "drawer",
    title: "Drawer",
    type: "registry:ui",
    category: "Overlay",
    description: "Slide an edge panel into view with drag-to-dismiss and snap points.",
    ...ui("drawer"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: [
      "Drawer",
      "DrawerTrigger",
      "DrawerContent",
      "DrawerHeader",
      "DrawerTitle",
      "DrawerDescription",
      "DrawerFooter",
      "DrawerClose",
    ],
    usage: `<Drawer>\n  <DrawerTrigger>Filters</DrawerTrigger>\n  <DrawerContent>\n    <DrawerHeader>\n      <DrawerTitle>Filters</DrawerTitle>\n    </DrawerHeader>\n    …\n    <DrawerFooter>\n      <DrawerClose variant="primary">Apply</DrawerClose>\n    </DrawerFooter>\n  </DrawerContent>\n</Drawer>`,
    props: [
      {
        name: "side",
        type: `"bottom" | "top" | "left" | "right" | "start" | "end"`,
        default: `"bottom"`,
        description: "The edge it comes from.",
        part: "Drawer",
      },
      {
        name: "snapPoints",
        type: "SnapPoint[]",
        description: `Where it can rest, like [0.5, 1] or ["content"].`,
        part: "Drawer",
      },
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "Drawer" },
      {
        name: "handle",
        type: "boolean",
        default: "true",
        description: "The grab handle on a bottom sheet.",
        part: "DrawerContent",
      },
    ],
    attributes: [
      {
        part: "drawer-content",
        attrs: ["data-side", "data-open", "data-dragging", "data-snap-point", "--drawer-progress"],
      },
    ],
    agent: { actions: ["setOpen", "setSnapPoint", "press"], reads: ["label", "open", "text", "buttons"] },
    controls: [{ name: "side", kind: "select", options: ["bottom", "right", "left", "top"], default: "bottom" }],
    keyboard: [["Esc", "Closes it."]],
  },
  {
    name: "toast",
    title: "Toast",
    type: "registry:ui",
    category: "Overlay",
    description:
      "Brief status messages from anywhere with toast(). Typed, actionable, swipe to dismiss, announced politely.",
    ...ui("toast"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Toaster", "toast", "createToaster"],
    usage: `// Once, near the root:\n<Toaster />\n\n// Anywhere:\ntoast("Deployed", { description: "Live at apollo.dev", type: "success" })`,
    props: [
      {
        name: "side / align",
        type: `"top" | "bottom" / "start" | "center" | "end"`,
        default: `"bottom" / "end"`,
        description: "Where the stack sits.",
        part: "Toaster",
      },
      {
        name: "toaster",
        type: "Toaster",
        description: "A queue from createToaster(), for a second region.",
        part: "Toaster",
      },
      { name: "description", type: "string", description: "Second line.", part: "toast()" },
      {
        name: "type",
        type: `"success" | "error" | "warning" | "info" | "loading"`,
        description: "What it's about; colors the dot.",
        part: "toast()",
      },
      { name: "action", type: "{ label, onAction }", description: "One button, like Undo.", part: "toast()" },
      {
        name: "duration",
        type: "number",
        default: "5000",
        description: "Ms before it closes. Paused on hover and focus.",
        part: "toast()",
      },
    ],
    attributes: [
      {
        part: "toast",
        attrs: ["data-type", "data-front", "data-starting-style", "data-ending-style", "--toast-index"],
      },
      { part: "toast-region", attrs: ["data-side", "data-align", "data-expanded"] },
    ],
    controls: [
      { name: "type", kind: "select", options: ["success", "error", "warning", "info", "default"], default: "success" },
      { name: "title", kind: "text", default: "Deployed Apollo" },
      { name: "withAction", kind: "boolean", default: false },
    ],
    keyboard: [["F6", "Moves focus to the toasts and back."]],
  },
  {
    name: "avatar",
    title: "Avatar",
    type: "registry:ui",
    category: "Display",
    description: "A user or team image with initials while it loads or when it fails.",
    ...ui("avatar"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Avatar", "AvatarImage", "AvatarFallback"],
    usage: `<Avatar>\n  <AvatarImage src={user.photo} alt={user.name} />\n  <AvatarFallback>AL</AvatarFallback>\n</Avatar>`,
    props: [
      { name: "size", type: `"sm" | "md" | "lg"`, default: `"md"`, description: "Diameter.", part: "Avatar" },
      {
        name: "shape",
        type: `"circle" | "square"`,
        default: `"circle"`,
        description: "Square for teams and workspaces.",
        part: "Avatar",
      },
      {
        name: "delay",
        type: "number",
        description: "Ms before the fallback shows, to avoid a flash on fast loads.",
        part: "AvatarFallback",
      },
    ],
    attributes: [{ part: "avatar", attrs: ["data-loading-status", "data-size", "data-shape"] }],
    agent: {
      actions: [],
      reads: ["label"],
      note: "Listed by its image's alt text, so agents can tell whose avatar it is.",
    },
    controls: [
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "lg" },
      { name: "shape", kind: "select", options: ["circle", "square"], default: "circle" },
      { name: "broken", kind: "boolean", default: false },
    ],
  },
  {
    name: "progress",
    title: "Progress",
    type: "registry:ui",
    category: "Display",
    description: "Display task progress or an indeterminate state.",
    ...ui("progress"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Progress"],
    usage: `<Progress label="Uploading" value={40} showValue />`,
    props: [
      { name: "value", type: "number | null", description: "Between min and max. null shows an indeterminate bar." },
      { name: "min / max", type: "number", default: "0 / 100", description: "Range." },
      { name: "label", type: "string", description: "Visible label; names the bar." },
      { name: "showValue", type: "boolean", default: "false", description: "Show the formatted value." },
    ],
    attributes: [
      {
        part: "progress-indicator",
        attrs: ["data-progressing", "data-complete", "data-indeterminate", "--progress-value"],
      },
    ],
    agent: { actions: [], reads: ["label", "value"] },
    controls: [
      { name: "value", kind: "select", options: ["0", "25", "60", "100", "indeterminate"], default: "60" },
      { name: "showValue", kind: "boolean", default: true },
    ],
  },
  {
    name: "combobox",
    title: "Combobox",
    type: "registry:ui",
    category: "Input",
    description: "Filter and select values with keyboard and agent support.",
    ...ui("combobox", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "Combobox",
      "ComboboxLabel",
      "ComboboxInput",
      "ComboboxContent",
      "ComboboxItem",
      "ComboboxGroup",
      "ComboboxGroupLabel",
      "ComboboxSeparator",
    ],
    usage: `<Combobox items={frameworks}>\n  <ComboboxLabel>Framework</ComboboxLabel>\n  <ComboboxInput placeholder="Search" />\n  <ComboboxContent empty="No matches.">\n    <For each={frameworks}>\n      {(f) => <ComboboxItem value={f.value} label={f.label}>{f.label}</ComboboxItem>}\n    </For>\n  </ComboboxContent>\n</Combobox>`,
    usageReact: `<Combobox items={frameworks}>\n  <ComboboxLabel>Framework</ComboboxLabel>\n  <ComboboxInput placeholder="Search" />\n  <ComboboxContent empty="No matches.">\n    {frameworks.map((f) => (\n      <ComboboxItem key={f.value} value={f.value} label={f.label}>{f.label}</ComboboxItem>\n    ))}\n  </ComboboxContent>\n</Combobox>`,
    props: [
      {
        name: "items",
        type: "{ value, label }[]",
        description: "Choices as data, for filtering and agents.",
        part: "Combobox",
      },
      {
        name: "value / defaultValue",
        type: "T | T[] | null",
        description: "Selected value, controlled or initial.",
        part: "Combobox",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Runs when a person or agent picks.",
        part: "Combobox",
      },
      {
        name: "filter",
        type: `"contains" | "startsWith" | fn | false`,
        default: `"contains"`,
        description: "How typing narrows the list.",
        part: "Combobox",
      },
      { name: "multiple", type: "boolean", default: "false", description: "Pick several.", part: "Combobox" },
      {
        name: "empty",
        type: "string",
        default: `"No results."`,
        description: "Shown when nothing matches.",
        part: "ComboboxContent",
      },
    ],
    attributes: [
      { part: "combobox-input", attrs: ["data-open", "data-disabled"] },
      { part: "combobox-item", attrs: ["data-highlighted", "data-selected", "data-disabled"] },
    ],
    agent: {
      actions: ["setValue", "setQuery", "setOpen", "clear"],
      reads: ["label", "value", "items", "query"],
      note: 'A step can pass an item\'s label, like `["Astro"]`; the bridge resolves it to the value.',
    },
    controls: [
      { name: "placeholder", kind: "text", default: "Search frameworks" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["↓", "Open the list and move down."],
      ["Enter", "Choose the highlighted item."],
      ["Esc", "Close, then clear the text."],
    ],
  },
  {
    name: "command",
    preview: "tall",
    title: "Command",
    type: "registry:ui",
    category: "Action",
    description: "Find and run commands with groups, shortcuts and nested pages.",
    ...ui("command", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "Command",
      "CommandInput",
      "CommandEmpty",
      "CommandList",
      "CommandItem",
      "CommandGroup",
      "CommandGroupLabel",
      "CommandSeparator",
      "CommandShortcut",
      "CommandItemIcon",
      "CommandItemText",
      "CommandPage",
      "CommandStatus",
    ],
    usage: `<Command onAction={(value) => console.log(value)}>
  <CommandInput aria-label="Project commands" placeholder="Find an action…" />
  <CommandEmpty>No results.</CommandEmpty>
  <CommandList>
    <CommandItem value="new">New project</CommandItem>
    <CommandItem value="settings">Settings</CommandItem>
  </CommandList>
</Command>`,
    props: [
      {
        name: "items",
        type: "CommandData",
        description: "Optional commands as data; the adapter renders and filters them.",
        part: "Command",
      },
      {
        name: "filter",
        type: '"fuzzy" | "contains" | "startsWith" | false | fn',
        description: "Controls how matches are ranked and filtered.",
        default: '"fuzzy"',
        part: "Command",
      },
      {
        name: "query / defaultQuery",
        type: "string",
        description: "Controlled or initial search text.",
        part: "Command",
      },
      {
        name: "onAction",
        type: "(value, details) => unknown",
        description: "Called when a command runs; return a Promise to show pending.",
        part: "Command",
      },
      { name: "value", type: "string", description: "Unique command identifier.", part: "CommandItem" },
      { name: "disabled", type: "boolean", description: "Skip this command in navigation.", part: "CommandItem" },
    ],
    attributes: [
      { part: "command-item", attrs: ["data-highlighted", "data-disabled", "data-pending"] },
      { part: "command", attrs: ["data-loading"] },
    ],
    agent: {
      actions: ["setValue", "setQuery", "setPages", "run"],
      reads: ["label", "value", "query", "pages", "items"],
      note: "Use `setQuery` to filter then `run` with a command value.",
    },
    controls: [
      { name: "placeholder", kind: "text", default: "Find an action…" },
      { name: "filter", kind: "select", options: ["fuzzy", "contains", "startsWith"], default: "fuzzy" },
    ],
    keyboard: [
      ["↑ ↓", "Move through matching commands."],
      ["Enter", "Run the highlighted command."],
      ["Esc", "Return from a nested page."],
    ],
  },
  {
    name: "token-input",
    preview: "standard",
    title: "Token Input",
    type: "registry:ui",
    category: "Input",
    description: "Edit text and atomic reference tokens in one field, with keyboard-friendly mention suggestions.",
    ...ui("token-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "TokenInput",
      "TokenInputEditor",
      "TokenInputToken",
      "TokenInputTokenRemove",
      "TriggerMenu",
      "TriggerMenuContent",
      "TriggerMenuList",
      "TriggerMenuItem",
      "TriggerMenuEmpty",
    ],
    usage: `<TokenInput defaultValue={["Summarize ", { type: "file", value: "brief.md", label: "brief.md" }]}>
  <TokenInputEditor aria-label="Prompt" placeholder="Write a prompt…" />
  <TriggerMenu triggers={[{ char: "@", type: "mention", items: [{ value: "ada", label: "Ada Chen" }] }]} />
</TokenInput>`,
    props: [
      {
        name: "value / defaultValue",
        type: "TokenInputValue",
        description: "An ordered array of text and structured reference tokens.",
        part: "TokenInput",
      },
      {
        name: "renderToken",
        type: "(token) => JSX",
        description: "Optional custom rendering of an atomic token.",
        part: "TokenInput",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Reports text and token changes.",
        part: "TokenInput",
      },
      {
        name: "tokenDeletion",
        type: '"whole" | "select" | "revert"',
        description: "Controls deletion next to a token.",
        part: "TokenInput",
      },
      {
        name: "readOnly",
        type: "boolean",
        description: "Keeps the editor focusable without allowing changes.",
        part: "TokenInput",
      },
      {
        name: "triggers",
        type: "TriggerDefinition[]",
        description: "Trigger characters and the options they insert.",
        part: "TriggerMenu",
      },
    ],
    attributes: [
      { part: "token-input-editor", attrs: ["data-empty", "data-readonly", "data-disabled"] },
      { part: "token-input-host", attrs: ["data-token-type", "data-selected", "data-pending", "data-unresolved"] },
      { part: "trigger-menu-item", attrs: ["data-highlighted"] },
    ],
    agent: {
      actions: ["setValue", "insert", "removeToken", "clear"],
      reads: ["label", "value"],
      note: "Token values are ordered arrays of text and structured tokens.",
    },
    controls: [
      { name: "placeholder", kind: "text", default: "Write a prompt…" },
      { name: "readOnly", kind: "boolean", default: false },
    ],
    keyboard: [
      ["@", "Open mention suggestions."],
      ["↑ ↓ / Enter", "Choose a suggestion."],
      ["Backspace", "Remove a token."],
    ],
  },
  {
    name: "file-input",
    title: "File Input",
    type: "registry:ui",
    category: "Input",
    description:
      "Attach files by choosing, dropping or pasting them, with limits, validation and a removable file list.",
    ...ui("file-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "FileInput",
      "FileInputDropzone",
      "FileInputTrigger",
      "FileInputList",
      "FileInputItem",
      "FileInputItemRemove",
      "formatFileSize",
    ],
    usage: `<FileInput aria-label="Attachments" multiple maxFiles={3}>
  <FileInputDropzone>
    <FileInputTrigger>Browse files</FileInputTrigger>
  </FileInputDropzone>
  <FileInputList aria-label="Attached files">
    <FileInputItem>
      {({ file }) => <><span>{file.name}</span><span>{formatFileSize(file.size)}</span><FileInputItemRemove>Remove</FileInputItemRemove></>}
    </FileInputItem>
  </FileInputList>
</FileInput>`,
    props: [
      {
        name: "multiple",
        type: "boolean",
        description: "Accept multiple files instead of replacing the previous one.",
        default: "false",
      },
      { name: "accept", type: "string | string[]", description: "Accepted MIME types and file extensions." },
      {
        name: "maxFiles / maxSize",
        type: "number",
        description: "Limit the number of files and maximum size in bytes.",
      },
      { name: "value / defaultValue", type: "File[]", description: "Controlled or initial selected files." },
      { name: "onReject", type: "(rejections, details) => void", description: "Reports files that fail validation." },
      {
        name: "onValueChange",
        type: "(files, details) => void",
        description: "Reports additions and removals; upload to a server is up to your app.",
      },
    ],
    attributes: [
      {
        part: "file-input-dropzone",
        attrs: ["data-dragging", "data-drag-accept", "data-drag-reject", "data-disabled"],
      },
      { part: "file-input-item", attrs: ["data-disabled"] },
    ],
    agent: {
      actions: ["setValue", "addFiles", "removeFile", "clear", "open"],
      reads: ["label", "items", "multiple"],
      note: "The snapshot lists file names, not their contents. `removeFile` accepts a file name, and `open` opens the native picker.",
    },
    controls: [
      { name: "multiple", kind: "boolean", default: true },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Enter / Space", "Open the native file picker from its trigger."],
      ["↑ ↓", "Move between selected files."],
      ["Delete", "Remove the focused file."],
    ],
  },
  {
    name: "waterfall",
    preview: "tall",
    title: "Waterfall",
    type: "registry:ui",
    category: "Display",
    description:
      "Inspect nested timed spans on a shared axis, with expandable rows, selection and keyboard navigation.",
    ...ui("waterfall"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "Waterfall",
      "WaterfallHeaderRow",
      "WaterfallColumnHeader",
      "WaterfallAxis",
      "WaterfallTick",
      "WaterfallMark",
      "WaterfallRow",
      "WaterfallRowHeader",
      "WaterfallIndicator",
      "WaterfallCell",
      "WaterfallBar",
      "visibleWaterfallRows",
    ],
    usage: `<Waterfall aria-label="Agent run" items={[
  { value: "plan", label: "Plan request", start: 0, duration: 240 },
  { value: "retrieve", label: "Retrieve context", start: 240, duration: 640 },
]} />`,
    props: [
      {
        name: "items",
        type: "WaterfallData",
        description: "Nested spans with value, label, start, duration and optional children.",
      },
      { name: "range", type: "[number, number]", description: "Time axis bounds in milliseconds; change to zoom." },
      { name: "value / defaultValue", type: "string | null", description: "Selected span." },
      { name: "expanded / defaultExpanded", type: "string[]", description: "Which nested spans are expanded." },
      { name: "onValueChange", type: "(value, details) => void", description: "Called when selection changes." },
      { name: "maxTicks", type: "number", description: "Maximum ticks on the time axis.", part: "WaterfallAxis" },
    ],
    attributes: [
      { part: "waterfall-row", attrs: ["data-level", "data-branch", "data-expanded", "data-selected"] },
      { part: "waterfall-bar", attrs: ["--waterfall-start", "--waterfall-size"] },
      { part: "waterfall-tick", attrs: ["--waterfall-tick"] },
    ],
    agent: {
      actions: ["setValue", "setExpanded", "expand", "collapse", "expandAll", "collapseAll"],
      reads: ["label", "value", "expanded", "items"],
      note: "Pass a span value to select, expand or collapse it.",
    },
    controls: [{ name: "zoom", kind: "select", options: ["overview", "detail"], default: "overview" }],
    keyboard: [
      ["↑ ↓", "Move between visible spans."],
      ["← →", "Move between row cells or collapse/expand spans."],
      ["Enter / Space", "Select a span."],
    ],
  },
  {
    name: "timeline",
    preview: "tall",
    previewCompactTall: true,
    title: "Timeline",
    type: "registry:ui",
    category: "Display",
    description: "Show activity, milestones and process steps with meaningful status and keyboard navigation.",
    ...ui("timeline"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "Timeline",
      "TimelineItem",
      "TimelineMarker",
      "TimelineConnector",
      "TimelineTitle",
      "TimelineTime",
      "TimelineDescription",
    ],
    usage: `<Timeline aria-label="Release progress">
  <TimelineItem status="complete">
    <TimelineMarker /><TimelineConnector />
    <TimelineTitle>Checks passed</TimelineTitle>
  </TimelineItem>
  <TimelineItem status="current">
    <TimelineMarker />
    <TimelineTitle>Review pending</TimelineTitle>
  </TimelineItem>
</Timeline>`,
    props: [
      {
        name: "orientation",
        type: '"vertical" | "horizontal"',
        description: "Direction of the timeline and its navigation.",
        default: '"vertical"',
        part: "Timeline",
      },
      {
        name: "feed",
        type: "boolean",
        description: "Use feed semantics for a loading activity stream.",
        part: "Timeline",
      },
      { name: "loop", type: "boolean", description: "Wrap keyboard focus between events.", part: "Timeline" },
      {
        name: "status",
        type: '"complete" | "current" | "upcoming"',
        description: "Status of an event; current is announced as the current step.",
        part: "TimelineItem",
      },
      {
        name: "value",
        type: "string",
        description: "Stable event identifier for programmatic focus.",
        part: "TimelineItem",
      },
    ],
    attributes: [
      { part: "timeline", attrs: ["data-orientation", "data-busy", "--timeline-count"] },
      { part: "timeline-item", attrs: ["data-complete", "data-current", "data-upcoming", "data-first", "data-last"] },
    ],
    agent: {
      actions: [],
      reads: ["label", "text"],
      note: "Timeline is read-only to the bridge; its text includes the events in order.",
    },
    controls: [{ name: "orientation", kind: "select", options: ["vertical", "horizontal"], default: "vertical" }],
    keyboard: [
      ["↑ ↓ / ← →", "Move between events, depending on orientation."],
      ["Home / End", "Move to the first or last event."],
    ],
  },
  {
    name: "resizable",
    preview: "wide",
    title: "Resizable",
    type: "registry:ui",
    category: "Disclosure",
    description:
      "Create adjustable, optionally collapsible workspace panes with draggable and keyboard-operable dividers.",
    ...ui("resizable"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Resizable", "ResizablePanel", "ResizableHandle"],
    usage: `<Resizable aria-label="Workspace layout" style={{ height: "13rem" }}>
  <ResizablePanel defaultSize={35} minSize={20} collapsible>Files</ResizablePanel>
  <ResizableHandle aria-label="Resize files panel" />
  <ResizablePanel>Workspace</ResizablePanel>
</Resizable>`,
    props: [
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        description: "The direction in which panels are arranged.",
        default: '"horizontal"',
        part: "Resizable",
      },
      {
        name: "layout / defaultLayout",
        type: "number[]",
        description: "Panel percentages, controlled or initial.",
        part: "Resizable",
      },
      {
        name: "onLayoutCommit",
        type: "(layout, details) => void",
        description: "Save the layout when dragging or keyboard resizing finishes.",
        part: "Resizable",
      },
      {
        name: "defaultSize / minSize / maxSize",
        type: "number | string",
        description: "Panel sizes as percentages or lengths.",
        part: "ResizablePanel",
      },
      { name: "collapsible", type: "boolean", description: "Allow collapsing the pane.", part: "ResizablePanel" },
      { name: "autoSaveId", type: "string", description: "Persist the layout with this key.", part: "Resizable" },
    ],
    attributes: [
      { part: "resizable", attrs: ["data-orientation", "data-dragging", "data-disabled"] },
      { part: "resizable-panel", attrs: ["data-collapsed", "--resizable-panel-size"] },
      { part: "resizable-handle", attrs: ["data-hovering", "data-dragging"] },
    ],
    agent: {
      actions: ["setLayout", "collapse", "expand"],
      reads: ["label", "layout", "step"],
      note: "Pass an array of panel sizes in percent to `setLayout`, e.g. `[[45, 55]]`.",
    },
    controls: [
      { name: "orientation", kind: "select", options: ["horizontal", "vertical"], default: "horizontal" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["← → / ↑ ↓", "Resize adjacent panes."],
      ["Shift + arrows", "Resize by a larger step."],
      ["Enter", "Toggle a collapsible panel."],
    ],
  },
  {
    name: "tree",
    title: "Tree",
    type: "registry:ui",
    category: "Navigation",
    description:
      "Explore hierarchical items with expandable branches, selectable rows and optional tri-state checkboxes.",
    ...ui("tree"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Tree", "TreeItem", "TreeItemLabel", "TreeItemIndicator", "TreeItemCheckbox", "TreeGroup", "TreeItems"],
    usage: `<Tree aria-label="Project files" items={[
  { value: "src", label: "src", children: [{ value: "src/main.ts", label: "main.ts" }] },
  { value: "readme", label: "README.md" },
]} defaultExpanded={["src"]} expandOnPress />`,
    props: [
      {
        name: "items",
        type: "TreeItemData[]",
        description: "Nested data with value, label, optional children and disabled state.",
      },
      { name: "paths", type: "string[]", description: "Build a file tree from paths." },
      { name: "mode", type: '"single" | "multiple"', description: "Selection mode." },
      { name: "value / defaultValue", type: "string | string[] | null", description: "Selected item or items." },
      { name: "expanded / defaultExpanded", type: "string[]", description: "Open branches." },
      { name: "checkable", type: "boolean", description: "Show checkboxes, with cascading and mixed states." },
    ],
    attributes: [
      { part: "tree-label", attrs: ["data-selected", "data-current", "data-branch", "data-expanded", "data-disabled"] },
      { part: "tree-item", attrs: ["--tree-level"] },
      { part: "tree-checkbox", attrs: ["data-checked", "data-indeterminate"] },
    ],
    agent: {
      actions: ["setExpanded", "expand", "collapse", "expandAll", "collapseAll", "setValue", "setChecked"],
      reads: ["label", "value", "expanded", "checked", "items"],
      note: "Expand branches and select items by value. Checkboxes are available when `checkable` is enabled.",
    },
    controls: [
      { name: "checkable", kind: "boolean", default: false },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["↑ ↓", "Move between visible items."],
      ["← →", "Collapse or expand branches."],
      ["Enter / Space", "Activate, select or check an item."],
    ],
  },
  {
    name: "json-viewer",
    title: "JSON Viewer",
    type: "registry:ui",
    category: "Display",
    description: "Read structured data as a keyboard-navigable tree with folded counts, color swatches and copy.",
    ...ui("json-viewer", [], ["json-viewer"]),
    dependencies: deps,
    registryDependencies: ["theme", "tree", "button", "copy-button", "toggle"],
    parts: ["JsonViewer"],
    usage: `<JsonViewer label="Tool result" data={{ status: "ok", orders: [{ id: "ord_1042", total: 129.5 }] }} />`,
    props: [
      { name: "data", type: "unknown", description: "Any JSON-serializable value." },
      { name: "label", type: "string", default: '"JSON"', description: "Accessible name of the tree." },
      { name: "expandDepth", type: "number", default: "1", description: "Levels open at first." },
      {
        name: "expanded / onExpandedChange",
        type: "string[]",
        description: "Controlled open branches, as paths like `$.orders[0]`.",
      },
      {
        name: "defaultWrap",
        type: "boolean",
        default: "false",
        description: "Wrap long values instead of truncating them.",
      },
      { name: "onWrapChange", type: "(wrap: boolean) => void", description: "Reports the Wrap toggle." },
      {
        name: "toolbar",
        type: "boolean",
        default: "true",
        description: "Show Wrap, Expand all, Collapse all and Copy.",
      },
    ],
    attributes: [
      { part: "json-viewer", attrs: ["data-wrap"] },
      { part: "tree-label", attrs: ["data-kind", "data-branch", "data-expanded", "data-sd-json-wrapped"] },
    ],
    agent: {
      actions: ["setExpanded", "expand", "collapse", "expandAll", "collapseAll", "setValue", "setChecked"],
      reads: ["label", "expanded", "items"],
      note: "The tree is named by `label`. Branch values are paths like `$.orders[0]`; pass them to expand or collapse.",
    },
    controls: [{ name: "toolbar", kind: "boolean", default: true }],
    keyboard: [
      ["↑ ↓", "Move between visible rows."],
      ["← →", "Fold or unfold an object or array."],
      ["Enter", "Fold a branch, or wrap one long value."],
    ],
  },
  {
    name: "meter",
    title: "Meter",
    type: "registry:ui",
    category: "Display",
    description: "Show a measurement against a known range, such as context budget, storage or quotas.",
    ...ui("meter"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Meter", "MeterLabel", "MeterValue", "MeterTrack", "MeterIndicator"],
    usage: `<Meter value={68} max={100}>
  <MeterLabel>Context budget</MeterLabel>
  <MeterValue />
  <MeterTrack><MeterIndicator /></MeterTrack>
</Meter>`,
    props: [
      { name: "value", type: "number", description: "Current measured value." },
      { name: "min / max", type: "number", description: "Bounds of the measurement.", default: "0 / 100" },
      {
        name: "format",
        type: "Intl.NumberFormatOptions | fn",
        description: "Format the value and its accessible text.",
      },
      {
        name: "getValueLabel",
        type: "(value, details) => string",
        description: "Custom text announced for the measurement.",
      },
    ],
    attributes: [{ part: "meter", attrs: ["--meter-value"] }],
    agent: {
      actions: [],
      reads: ["label", "value", "min", "max"],
      note: "Meter reports a measurement without offering mutation actions.",
    },
    controls: [
      { name: "value", kind: "select", options: ["0", "25", "50", "68", "90", "100"], default: "68" },
      { name: "label", kind: "text", default: "Context budget" },
    ],
  },
  {
    name: "number-input",
    title: "Number Input",
    type: "registry:ui",
    category: "Input",
    description: "Enter a precise amount with formatting, increment/decrement controls and label scrubbing.",
    ...ui("number-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "NumberInput",
      "NumberInputControl",
      "NumberInputGroup",
      "NumberInputDecrement",
      "NumberInputIncrement",
      "NumberInputScrubArea",
      "NumberInputScrubAreaCursor",
    ],
    usage: `<NumberInput defaultValue={24} min={0} max={100}>
  <NumberInputScrubArea>Budget</NumberInputScrubArea>
  <NumberInputGroup>
    <NumberInputDecrement aria-label="Decrease">−</NumberInputDecrement>
    <NumberInputControl aria-label="Budget" />
    <NumberInputIncrement aria-label="Increase">+</NumberInputIncrement>
  </NumberInputGroup>
</NumberInput>`,
    props: [
      {
        name: "value / defaultValue",
        type: "number | null",
        description: "Numeric value; null represents an empty field.",
      },
      { name: "min / max / step", type: "number", description: "Bounds and increment." },
      {
        name: "format",
        type: "Intl.NumberFormatOptions",
        description: "Currency, unit, decimal or percentage formatting.",
      },
      { name: "onValueChange", type: "(value, details) => void", description: "Called while valid numbers change." },
      {
        name: "onValueCommit",
        type: "(value, details) => void",
        description: "Called when editing or scrubbing finishes.",
      },
      { name: "readOnly / disabled", type: "boolean", description: "Prevent changing the value." },
    ],
    attributes: [
      { part: "number-input", attrs: ["data-scrubbing", "data-disabled", "data-readonly"] },
      { part: "number-input-increment", attrs: ["data-disabled", "data-at-bound"] },
    ],
    agent: {
      actions: ["setValue", "increment", "decrement"],
      reads: ["label", "value", "min", "max", "step"],
      note: "The bridge uses the raw numeric value regardless of its display format.",
    },
    controls: [
      { name: "step", kind: "select", options: ["1", "5", "10"], default: "1" },
      { name: "currency", kind: "boolean", default: false },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["↑ ↓", "Increase/decrease by one step."],
      ["Page Up / Down", "Change by a large step."],
      ["Enter", "Commit the typed number."],
    ],
  },
  {
    name: "date-picker",
    title: "Date Picker",
    type: "registry:ui",
    category: "Input",
    description: "Type or choose calendar dates with locale-aware parsing, validation and range support.",
    ...ui("date-picker"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: [
      "DatePicker",
      "DatePickerInput",
      "DatePickerTrigger",
      "DatePickerContent",
      "DatePickerHint",
      "DatePickerClear",
      "DatePickerPreset",
      "CalendarGrid",
      "CalendarDay",
      "CalendarHeading",
      "CalendarPrevious",
      "CalendarNext",
    ],
    usage: `<DatePicker defaultValue="2026-12-08">
  <div data-sd-date-field="">
    <DatePickerInput aria-label="Release date" />
    <DatePickerTrigger aria-label="Choose date" />
  </div>
  <DatePickerHint />
  <DatePickerContent sideOffset={6} />
</DatePicker>`,
    props: [
      {
        name: "mode",
        type: '"single" | "range"',
        description: "Choose one date or a start/end range.",
        default: '"single"',
      },
      {
        name: "value / defaultValue",
        type: "string | [string, string] | null",
        description: "ISO date value or range.",
      },
      { name: "locale", type: "string", description: "Language and date format." },
      { name: "min / max", type: "string", description: "Earliest and latest available ISO dates." },
      { name: "unavailable", type: "DateMatchers", description: "Dates or rules that cannot be picked." },
      { name: "fixedWeeks", type: "boolean", description: "Use six calendar weeks for a stable popup size." },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs on picking or committing a date." },
    ],
    attributes: [
      { part: "date-picker", attrs: ["data-mode", "data-open", "data-invalid", "data-disabled"] },
      { part: "date-picker-content", attrs: ["data-starting-style", "data-ending-style"] },
      {
        part: "calendar-day",
        attrs: [
          "data-selected",
          "data-today",
          "data-unavailable",
          "data-range-start",
          "data-range-middle",
          "data-range-end",
        ],
      },
    ],
    agent: {
      actions: ["setOpen", "setValue", "clear", "setMonth", "previous", "next"],
      reads: ["label", "value", "month", "open"],
      note: "Pass ISO dates or an ISO date range to `setValue`. The open popup can also expose `press` for its buttons.",
    },
    controls: [
      { name: "fixedWeeks", kind: "boolean", default: true },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Enter", "Commit a typed date."],
      ["Arrows", "Move around the calendar."],
      ["Esc", "Close the calendar."],
    ],
  },
  {
    name: "password-input",
    title: "Password Input",
    type: "registry:ui",
    category: "Input",
    description: "A native password field with a visibility toggle and correct password-manager semantics.",
    ...ui("password-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["PasswordInput", "PasswordInputControl", "PasswordInputToggle"],
    usage: `<PasswordInput name="password" data-agent-secret="">
  <PasswordInputControl aria-label="Password" />
  <PasswordInputToggle aria-label="Show password">
    <span data-sd-password-show="" aria-hidden="true">Show</span>
    <span data-sd-password-hide="" aria-hidden="true">Hide</span>
  </PasswordInputToggle>
</PasswordInput>`,
    props: [
      { name: "value / defaultValue", type: "string", description: "Controlled or initial password." },
      {
        name: "visible / defaultVisible",
        type: "boolean",
        description: "Whether the password is shown.",
        default: "false",
      },
      { name: "autoComplete", type: "string", description: "Password-manager hint.", default: '"current-password"' },
      { name: "onVisibleChange", type: "(visible, details) => void", description: "Called when visibility changes." },
      { name: "required / disabled / readOnly", type: "boolean", description: "Native field constraints." },
    ],
    attributes: [
      { part: "password-input", attrs: ["data-visible", "data-filled", "data-disabled", "data-capslock"] },
      { part: "password-input-control", attrs: ["data-visible", "data-readonly"] },
    ],
    agent: {
      actions: ["setValue", "clear", "setVisible", "toggleVisible"],
      reads: ["label", "visible", "placeholder"],
      note: "Treat passwords as sensitive. Mark the field with `data-agent-secret` so nonempty values are redacted in agent output, including when revealed; never put a real password in an agent prompt.",
    },
    controls: [
      { name: "placeholder", kind: "text", default: "Enter password" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Tab", "Move between the field and visibility button."],
      ["Enter / Space", "Toggle password visibility when focused."],
    ],
  },
  {
    name: "tag-input",
    title: "Tag Input",
    type: "registry:ui",
    category: "Input",
    description: "Add and remove compact labels with keyboard entry and continuous chip reflow.",
    ...ui("tag-input", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme", "input"],
    parts: ["TagInput"],
    usage: `<TagInput label="Release labels" defaultValue={["motion", "tokens"]} maxTags={6} />`,
    props: [
      { name: "value / defaultValue", type: "string[]", description: "Controlled or initial tags." },
      { name: "onValueChange", type: "(value: string[]) => void", description: "Receives the updated tags." },
      { name: "maxTags", type: "number", description: "Maximum number of tags." },
      { name: "disabled", type: "boolean", description: "Disables editing." },
    ],
    attributes: [{ part: "tag-input", attrs: ["data-disabled"] }],
    agent: {
      actions: ["setValue", "clear", "press"],
      reads: ["label", "value", "placeholder", "disabled"],
      note: "Set the draft, then press Add tag; press Remove followed by a tag name to remove it.",
    },
    keyboard: [
      ["Enter / comma", "Add the current tag."],
      ["Backspace", "Remove the last tag when the draft is empty."],
    ],
  },
  {
    name: "time-input",
    title: "Time Input",
    type: "registry:ui",
    category: "Input",
    description: "Edit hours and minutes in a segmented, keyboard-first time field.",
    ...ui("time-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["TimeInput", "TimeInputSegment", "createTimeInputController"],
    usage: `<TimeInput aria-label="Daily digest time" defaultValue="09:30" hourCycle={24} />`,
    props: [
      { name: "size", type: '"sm" | "md" | "lg"', description: "Control height." },
      { name: "value / defaultValue", type: "string | null", description: "24-hour time or empty value." },
      { name: "hourCycle", type: "12 | 24", description: "Display clock format." },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Called on a complete time or cleared segment.",
      },
    ],
    attributes: [
      { part: "time-input", attrs: ["data-size", "data-disabled", "data-readonly", "data-invalid", "data-empty"] },
    ],
    agent: {
      actions: ["setValue", "clear"],
      reads: ["label", "value"],
      note: "Pass a 24-hour time string such as 14:30.",
    },
    controls: [
      { name: "size", kind: "select", options: ["sm", "md", "lg"], default: "md" },
      { name: "hourCycle", kind: "select", options: ["12", "24"], default: "24" },
    ],
    keyboard: [
      ["Arrows", "Step or move between segments."],
      ["Digits", "Enter the segment value."],
    ],
  },
  {
    name: "date-input",
    title: "Date Input",
    type: "registry:ui",
    category: "Input",
    description: "Enter calendar dates with locale-aware editable segments and ISO values.",
    ...ui("date-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["DateInput", "DateInputSegment", "createDateInputController"],
    usage: `<DateInput aria-label="Target launch date" defaultValue="2026-06-15" locale="en-GB" />`,
    props: [
      { name: "size", type: '"sm" | "md" | "lg"', description: "Control height." },
      { name: "value / defaultValue", type: "string | null", description: "ISO date or empty value." },
      { name: "locale", type: "string", description: "Display order and separators." },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Called on a complete date or cleared segment.",
      },
    ],
    attributes: [
      { part: "date-input", attrs: ["data-size", "data-disabled", "data-readonly", "data-invalid", "data-empty"] },
    ],
    agent: { actions: ["setValue", "clear"], reads: ["label", "value"], note: "Pass an ISO date such as 2026-06-16." },
    controls: [{ name: "size", kind: "select", options: ["sm", "md", "lg"], default: "md" }],
    keyboard: [
      ["Arrows", "Step or move between segments."],
      ["Digits", "Enter the segment value."],
    ],
  },
  {
    name: "password-strength",
    title: "Password Strength",
    type: "registry:ui",
    category: "Input",
    description: "A private password field with a four-criterion checklist and animated score meter.",
    ...ui("password-strength", [], ["password-strength"]),
    dependencies: deps,
    registryDependencies: ["theme", "password-input"],
    parts: ["PasswordStrength"],
    usage: `<PasswordStrength label="New passphrase" />`,
    props: [
      { name: "value / defaultValue", type: "string", description: "Controlled or initial password." },
      { name: "onValueChange", type: "(value: string) => void", description: "Receives the updated password." },
      { name: "name", type: "string", description: "Native form field name." },
      { name: "disabled", type: "boolean", description: "Disables the field." },
    ],
    attributes: [{ part: "password-strength", attrs: ["data-score"] }],
    agent: {
      actions: ["setValue", "clear", "setVisible", "toggleVisible"],
      reads: ["label", "visible", "placeholder"],
      note: "Nonempty passwords are redacted. The score measures checklist completion, not entropy; use only sample values in agent prompts.",
    },
    keyboard: [
      ["Tab", "Move to the visibility toggle."],
      ["Space / Enter", "Toggle visibility when focused."],
    ],
  },
  {
    name: "inline-search",
    preview: "wide",
    title: "Inline Search",
    type: "registry:ui",
    category: "Input",
    description: "A compact search trigger expands in a reserved toolbar space with a live match count.",
    ...ui("inline-search"),
    dependencies: deps,
    registryDependencies: ["theme", "input"],
    parts: ["InlineSearch"],
    usage: `<InlineSearch label="release items" matchCount={6} totalCount={6} onValueChange={setQuery} />`,
    props: [
      { name: "value / defaultValue", type: "string", description: "Controlled or initial query." },
      { name: "onValueChange", type: "(value: string) => void", description: "Receives the search query." },
      { name: "matchCount / totalCount", type: "number", description: "Matched and total item counts." },
      { name: "label", type: "string", description: "Accessible control name." },
    ],
    attributes: [{ part: "inline-search", attrs: ["data-open"] }],
    agent: {
      actions: ["press", "setValue", "clear"],
      reads: ["label", "value", "placeholder", "disabled"],
      note: "Press the opening button first; set the search field, or press Clear search or Close search.",
    },
    keyboard: [
      ["/", "Open search outside editable fields."],
      ["Escape", "Clear and collapse search."],
    ],
  },
  {
    name: "otp-input",
    title: "OTP Input",
    type: "registry:ui",
    category: "Input",
    description: "Enter and paste verification codes through one native input and a sequence of visual slots.",
    ...ui("otp-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["OTPInput", "OTPInputGroup", "OTPInputSlot", "OTPInputSeparator"],
    usage: `<OTPInput aria-label="Verification code" maxLength={4} data-agent-secret="">
  <OTPInputGroup>
    <OTPInputSlot index={0} /><OTPInputSlot index={1} />
    <OTPInputSlot index={2} /><OTPInputSlot index={3} />
  </OTPInputGroup>
</OTPInput>`,
    props: [
      { name: "maxLength", type: "number", description: "Number of characters in the code.", default: "6" },
      {
        name: "pattern",
        type: '"digits" | "letters" | "alphanumeric" | RegExp',
        description: "Allowed characters.",
        default: '"digits"',
      },
      { name: "value / defaultValue", type: "string", description: "Controlled or initial code." },
      {
        name: "onValueCommit",
        type: "(value, details) => void",
        description: "Called when all slots have been filled.",
      },
      {
        name: "autoComplete",
        type: "string",
        description: "Hint for browser and password-manager autofill.",
        default: '"one-time-code"',
      },
      { name: "index", type: "number", description: "Zero-based slot index.", part: "OTPInputSlot" },
    ],
    attributes: [
      { part: "otp-input", attrs: ["data-complete", "data-filled", "data-focused", "data-disabled"] },
      { part: "otp-input-slot", attrs: ["data-active", "data-filled", "data-fake-caret"] },
    ],
    agent: {
      actions: ["setValue", "clear"],
      reads: ["label"],
      note: "Mark verification fields with `data-agent-secret`; nonempty codes are redacted in snapshots and action results. Demo values are synthetic.",
    },
    controls: [
      { name: "pattern", kind: "select", options: ["digits", "alphanumeric"], default: "digits" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["← →", "Edit adjacent characters."],
      ["Backspace", "Remove a character."],
      ["Paste", "Fill the code from a pasted value."],
    ],
  },
  {
    name: "animated-number",
    title: "Animated Number",
    type: "registry:ui",
    category: "Interaction",
    description:
      "A tabular number display with rolling digit transitions, locale-aware formatting and a screen-reader-readable value.",
    ...ui("animated-number", [], ["animated-number"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["AnimatedNumber"],
    usage: `<AnimatedNumber label="Processed tokens" value={1248} />`,
    props: [
      { name: "value", type: "number", description: "The displayed number." },
      { name: "fractionDigits", type: "number", description: "Decimal places, from zero to six.", default: "0" },
      { name: "locale", type: "string", description: "Number formatting locale.", default: '"en-US"' },
      { name: "prefix / suffix", type: "string", description: "Optional units or currency text." },
      { name: "label", type: "string", description: "Accessible name." },
    ],
    attributes: [{ part: "animated-number", attrs: ["data-slot", "--sd-digit"] }],
    agent: {
      actions: [],
      reads: ["label", "value"],
      note: "The displayed value is read-only. The demo’s separate Add tokens button is operable by the bridge.",
    },
    controls: [
      { name: "value", kind: "select", options: ["1248", "1385", "2056", "4096"], default: "1248" },
      { name: "fractionDigits", kind: "select", options: ["0", "1", "2"], default: "0" },
    ],
  },
  {
    name: "status-indicator",
    title: "Status Indicator",
    type: "registry:ui",
    category: "Interaction",
    description:
      "A compact, semantic status pill with a motion cue when work begins and color reserved for meaningful outcomes.",
    ...ui("status-indicator", [], ["status-indicator"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["StatusIndicator"],
    usage: `<StatusIndicator status="running" />`,
    props: [
      { name: "status", type: '"idle" | "running" | "success" | "warning" | "error"', description: "Current status." },
      { name: "label", type: "string", description: "Optional custom label; defaults to the status description." },
      {
        name: "dotOnly",
        type: "boolean",
        description: "Hide visible text while retaining the accessible label.",
        default: "false",
      },
    ],
    attributes: [{ part: "status-indicator", attrs: ["data-status", "data-dot-only"] }],
    agent: {
      actions: [],
      reads: ["label", "value"],
      note: "The status is read-only; the application owns the underlying work.",
    },
    controls: [
      {
        name: "status",
        kind: "select",
        options: ["idle", "running", "success", "warning", "error"],
        default: "running",
      },
      { name: "dotOnly", kind: "boolean", default: false },
    ],
  },
  {
    name: "hold-to-confirm",
    title: "Hold to Confirm",
    type: "registry:ui",
    category: "Interaction",
    description:
      "A deliberate 900 ms hold with visible progress, cancel-on-release feedback, and a two-activation alternative for assistive technology.",
    ...ui("hold-to-confirm", [], ["hold-to-confirm"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["HoldToConfirm"],
    usage: `<HoldToConfirm label="Hold to archive" confirmedLabel="Archived" onConfirm={() => archive()} />`,
    props: [
      { name: "label", type: "string", description: "Instruction shown before holding.", default: '"Hold to confirm"' },
      { name: "confirmedLabel", type: "string", description: "Label after a completed hold.", default: '"Confirmed"' },
      { name: "variant", type: '"danger" | "neutral"', description: "Semantic visual emphasis.", default: '"danger"' },
      { name: "disabled", type: "boolean", description: "Disable confirmation.", default: "false" },
      {
        name: "onConfirm",
        type: "() => void",
        description: "Runs once after completing a hold or the two-activation alternative.",
      },
    ],
    attributes: [{ part: "hold-to-confirm", attrs: ["data-state", "data-variant", "data-disabled"] }],
    agent: {
      actions: ["press"],
      reads: ["label", "value", "confirm"],
      note: "The bridge marks this action as needing a person. A synthetic press never completes the hold; a person must hold the button or use its trusted accessibility alternative.",
    },
    controls: [
      { name: "variant", kind: "select", options: ["danger", "neutral"], default: "danger" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Space / Enter (hold)", "Hold to confirm; release early to cancel."],
      ["Esc", "Cancel the confirmation."],
    ],
  },
  {
    name: "copy-button",
    title: "Copy Button",
    type: "registry:ui",
    category: "Interaction",
    description: "Copy text to the clipboard with a tactile icon swap, live confirmation and an automatic reset.",
    ...ui("copy-button", [], ["copy-button"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["CopyButton"],
    usage: `<CopyButton text="pnpm install" label="Copy command" />`,
    props: [
      { name: "text", type: "string", description: "Text written to the clipboard." },
      { name: "label / copiedLabel", type: "string", description: "Labels before and after a successful copy." },
      {
        name: "variant",
        type: "primary | secondary | outline | ghost | danger | accent",
        default: "outline",
        description: "Visual weight.",
      },
      { name: "size", type: "sm | md | lg | icon", default: "md", description: "Button size." },
      { name: "resetAfter", type: "number", default: "2000", description: "Milliseconds before returning to idle." },
      { name: "disabled", type: "boolean", description: "Disable copying." },
      { name: "onCopy", type: "(text: string) => void", description: "Called after a successful clipboard write." },
    ],
    attributes: [{ part: "copy-button", attrs: ["data-state", "data-size", "data-variant", "data-disabled"] }],
    agent: { actions: ["copy"], reads: ["label", "value"] },
    keyboard: [["Space / Enter", "Copy to clipboard."]],
  },
  {
    name: "fuse-undo-button",
    title: "Fuse Undo Button",
    type: "registry:ui",
    category: "Interaction",
    description: "Stage a destructive action with a depleting countdown and a chance to undo before it commits.",
    ...ui("fuse-undo-button", [], ["fuse-undo-button"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["FuseUndoButton"],
    usage: `<FuseUndoButton label="Archive workspace" onCommit={() => archive()} onCancel={() => cancel()} />`,
    props: [
      { name: "label / undoLabel / committedLabel", type: "string", description: "Labels for the three phases." },
      { name: "duration", type: "number", default: "5000", description: "Undo window in milliseconds." },
      { name: "resetKey", type: "number", description: "Change to restore the idle state." },
      { name: "disabled", type: "boolean", description: "Disable the action and cancel a pending fuse." },
      {
        name: "onCommit / onCancel",
        type: "() => void",
        description: "Callbacks when the fuse commits or is cancelled.",
      },
      { name: "onReset", type: "() => void", description: "Called when the fuse returns to idle." },
    ],
    attributes: [
      { part: "fuse-undo-button", attrs: ["data-state", "data-disabled", "--sd-duration-fuse"] },
      { part: "fuse-undo-button-trigger", attrs: ["aria-disabled"] },
    ],
    agent: { actions: ["arm", "cancel", "confirm", "reset"], reads: ["label", "value"] },
    keyboard: [
      ["Space / Enter", "Arm the fuse or undo."],
      ["Escape", "Cancel."],
      ["End", "Confirm now."],
    ],
  },
  {
    name: "stateful-button",
    title: "Stateful Button",
    type: "registry:ui",
    category: "Interaction",
    description: "A stable action button that morphs between idle, loading, success and error feedback.",
    ...ui("stateful-button", [], ["stateful-button"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["StatefulButton"],
    usage: `<StatefulButton label="Save" onAction={() => save()} />`,
    props: [
      {
        name: "state",
        type: "idle | loading | success | error",
        description: "Controlled state. Omit to track action results automatically.",
      },
      {
        name: "label / loadingLabel / successLabel / errorLabel",
        type: "string",
        description: "Labels for each action state.",
      },
      { name: "disabled", type: "boolean", description: "Disable the action." },
      {
        name: "onAction",
        type: "() => void | Promise<unknown>",
        description: "Action; fulfillment signals success and rejection signals error.",
      },
    ],
    attributes: [{ part: "stateful-button", attrs: ["data-state", "data-disabled"] }],
    agent: { actions: ["run"], reads: ["label", "value"] },
    keyboard: [["Space / Enter", "Run the action."]],
  },
  {
    name: "magnetic-action",
    title: "Magnetic Action",
    type: "registry:ui",
    category: "Interaction",
    description:
      "A stationary action target with a visual plate that gently follows the pointer and settles back on leave.",
    ...ui("magnetic-action", [], ["magnetic-action"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["MagneticAction"],
    usage: `<MagneticAction label="Save" variant="primary" onAction={() => save()} />`,
    props: [
      { name: "label", type: "string", description: "Visible and accessible action name." },
      { name: "variant", type: "primary | outline | secondary", default: "outline", description: "Visual weight." },
      {
        name: "strength",
        type: "number",
        default: "0.2",
        description: "Fraction of pointer offset applied to the visual plate.",
      },
      { name: "disabled", type: "boolean", description: "Disable the action." },
      { name: "onAction", type: "() => void", description: "Called on activation." },
    ],
    attributes: [{ part: "magnetic-action", attrs: ["data-variant", "data-disabled", "data-tracking"] }],
    agent: { actions: ["press"], reads: ["label"] },
    keyboard: [["Space / Enter", "Activate the action."]],
  },
  {
    name: "rotation-dial",
    title: "Rotation Dial",
    type: "registry:ui",
    category: "Interaction",
    description: "Set a rotation in whole degrees by dragging around a dial or using the keyboard.",
    ...ui("rotation-dial", [], ["rotation-dial"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["RotationDial"],
    usage: `<RotationDial label="Artwork rotation" defaultValue={180} />`,
    props: [
      { name: "label", type: "string", default: "Rotation", description: "Accessible name for the dial." },
      {
        name: "value / defaultValue",
        type: "number",
        description: "Controlled or initial degrees, rounded and wrapped to 0–359. Zero points up.",
      },
      { name: "onValueChange", type: "(degrees: number) => void", description: "Called when the rotation changes." },
      { name: "disabled", type: "boolean", description: "Disable rotation." },
    ],
    attributes: [{ part: "rotation-dial", attrs: ["data-disabled"] }],
    agent: { actions: ["setValue"], reads: ["label", "value"] },
    keyboard: [
      ["Arrow keys", "Turn one degree. Right and Up turn clockwise."],
      ["Page Up / Page Down", "Turn fifteen degrees."],
      ["Home / End", "Set zero or 359 degrees."],
    ],
    controls: [{ name: "disabled", kind: "boolean", default: false }],
  },
  {
    name: "slide-to-confirm",
    title: "Slide to Confirm",
    type: "registry:ui",
    category: "Interaction",
    description: "A horizontal confirmation rail with a draggable thumb, proportional fill and a keyboard alternative.",
    ...ui("slide-to-confirm", [], ["slide-to-confirm"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["SlideToConfirm"],
    usage: `<SlideToConfirm label="Slide to publish release" onConfirm={() => publish()} />`,
    props: [
      { name: "label / confirmedLabel", type: "string", description: "Labels before and after confirmation." },
      {
        name: "threshold",
        type: "number",
        default: "90",
        description: "Percentage of travel required for a successful release.",
      },
      { name: "resetKey", type: "number", description: "Change to reset the rail." },
      { name: "disabled", type: "boolean", description: "Disable confirmation." },
      { name: "onConfirm", type: "() => void", description: "Called once per confirmation." },
      { name: "onReset", type: "() => void", description: "Called when a confirmed rail is reset." },
    ],
    attributes: [{ part: "slide-to-confirm", attrs: ["data-state", "data-disabled"] }],
    agent: { actions: ["reset", "confirm"], reads: ["label", "value"] },
    keyboard: [
      ["Arrow keys", "Advance or retreat."],
      ["End / Enter / Space", "Confirm."],
      ["Escape / Home", "Reset."],
    ],
  },
  {
    name: "inline-editable-text",
    title: "Inline Editable Text",
    type: "registry:ui",
    category: "Interaction",
    description: "Edit text in place; save on Enter or blur, cancel on Escape.",
    ...ui("inline-editable-text"),
    dependencies: deps,
    registryDependencies: ["theme", "input"],
    parts: ["InlineEditableText"],
    usage: `<InlineEditableText label="Project title" defaultValue="Untitled project" onCommit={(value) => console.log(value)} />`,
    props: [
      { name: "value / defaultValue", type: "string", description: "Controlled or initial text." },
      { name: "label", type: "string", description: "Name for the editable field." },
      { name: "placeholder", type: "string", description: "Hint displayed when empty." },
      { name: "disabled", type: "boolean", description: "Disable editing.", default: "false" },
      {
        name: "onValueChange",
        type: "(value: string, details) => void",
        description: "Reports draft changes; details.source and details.cancel() are preserved.",
      },
      { name: "onCommit", type: "(value: string) => void", description: "Reports committed edits." },
    ],
    attributes: [{ part: "inline-editable-text", attrs: [":focus-within"] }],
    agent: {
      actions: ["setValue", "clear"],
      reads: ["label", "value"],
      note: "The underlying Input exposes its value. An agent edit commits directly.",
    },
    controls: [
      { name: "placeholder", kind: "text", default: "Add a title" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["Enter", "Save the current edit."],
      ["Esc", "Restore the value when editing began."],
    ],
  },
  {
    name: "model-selector",
    title: "Model Selector",
    type: "registry:ui",
    category: "Interaction",
    description: "Choose a model from a rich list with a concise mark, name, and capability description.",
    ...ui("model-selector"),
    dependencies: deps,
    registryDependencies: ["theme", "select"],
    parts: ["ModelSelector"],
    usage: `<ModelSelector models={[{ value: "swift", label: "Swift", description: "Fast everyday responses" }, { value: "atlas", label: "Atlas", description: "Balanced reasoning" }] } defaultValue="atlas" />`,
    props: [
      {
        name: "models",
        type: "ModelOption[]",
        description: "Model values, labels, descriptions, optional marks and disabled flags.",
      },
      { name: "value / defaultValue", type: "string | null", description: "Selected model key." },
      { name: "label", type: "string", description: "Accessible name.", default: '"Model"' },
      { name: "disabled", type: "boolean", description: "Disable the selector.", default: "false" },
      {
        name: "onValueChange",
        type: "(value: string | null, details) => void",
        description: "Reports new model with change details.",
      },
    ],
    attributes: [{ part: "select-item", attrs: ["data-selected", "data-highlighted", "data-disabled"] }],
    agent: {
      actions: ["setOpen", "setValue", "clear", "setQuery"],
      reads: ["label", "open", "value", "query", "items"],
      note: "The Select bridge exposes model keys and names. Pass a model key to setValue.",
    },
    controls: [{ name: "disabled", kind: "boolean", default: false }],
    keyboard: [
      ["Space / Enter", "Open the list or choose an item."],
      ["↑ ↓", "Navigate available models."],
      ["Esc", "Close."],
    ],
  },
  {
    name: "effort-selector",
    title: "Effort Selector",
    type: "registry:ui",
    category: "Interaction",
    description: "Three reasoning effort levels with an animated selection indicator and compact visual effort glyphs.",
    ...ui("effort-selector", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["EffortSelector"],
    usage: `<EffortSelector defaultValue="balanced" onValueChange={(value) => console.log(value)} />`,
    props: [
      {
        name: "value / defaultValue",
        type: '"quick" | "balanced" | "deep" | null',
        description: "Controlled or initial effort.",
        default: '"balanced"',
      },
      { name: "label", type: "string", description: "Accessible name.", default: '"Effort"' },
      { name: "disabled", type: "boolean", description: "Disable the control.", default: "false" },
      {
        name: "onValueChange",
        type: "(value: Effort | null, details) => void",
        description: "Reports a change with its details.",
      },
    ],
    attributes: [
      { part: "segmented-control-item", attrs: ["data-checked", "data-disabled"] },
      { part: "segmented-control-indicator", attrs: ["data-visible", "data-activation-direction"] },
    ],
    agent: {
      actions: ["setValue"],
      reads: ["label", "value", "items"],
      note: "The segmented control accepts quick, balanced or deep.",
    },
    controls: [{ name: "disabled", kind: "boolean", default: false }],
    keyboard: [
      ["← →", "Move between effort levels."],
      ["Space", "Choose focused level."],
    ],
  },
  {
    name: "multi-select-tags",
    title: "Multi-select Tags",
    type: "registry:ui",
    category: "Interaction",
    description:
      "Select multiple categories from a keyboard-accessible menu and display the selection as compact chips.",
    ...ui("multi-select-tags"),
    dependencies: deps,
    registryDependencies: ["theme", "select"],
    parts: ["MultiSelectTags"],
    usage: `<MultiSelectTags items={[{ value: "design", label: "Design" }, { value: "review", label: "Review" }] } defaultValue={["design"] } />`,
    props: [
      { name: "items", type: "TagOption[]", description: "Tag values, labels and optional disabled states." },
      { name: "value / defaultValue", type: "string[]", description: "Controlled or initial selected keys." },
      { name: "label", type: "string", description: "Accessible name.", default: '"Tags"' },
      { name: "placeholder", type: "string", description: "Shown when nothing is selected." },
      { name: "disabled", type: "boolean", description: "Disable selection.", default: "false" },
      {
        name: "onValueChange",
        type: "(value: string[], details) => void",
        description: "Reports selected tags with change details.",
      },
    ],
    attributes: [{ part: "select-item", attrs: ["data-selected", "data-highlighted", "data-disabled"] }],
    agent: {
      actions: ["setOpen", "setValue", "clear", "setQuery"],
      reads: ["label", "open", "value", "query", "multiple", "items"],
      note: "Pass an array of selected tag keys to setValue.",
    },
    controls: [
      { name: "placeholder", kind: "text", default: "Choose tags" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    keyboard: [
      ["↑ ↓", "Navigate items."],
      ["Space / Enter", "Toggle selection."],
      ["Esc", "Close."],
    ],
  },
  {
    name: "context-usage-meter",
    title: "Context Usage Meter",
    type: "registry:ui",
    category: "Interaction",
    description: "See context consumption by category, capacity remaining and an explicit warning near the limit.",
    ...ui("context-usage-meter"),
    dependencies: deps,
    registryDependencies: ["theme", "meter"],
    parts: ["ContextUsageMeter"],
    usage: `<ContextUsageMeter capacity={128000} segments={[{ label: "System", tokens: 12000 }, { label: "Messages", tokens: 38000 }] } />`,
    props: [
      { name: "capacity", type: "number", description: "Total context capacity in tokens." },
      { name: "segments", type: "ContextSegment[]", description: "Each segment has a label and a token count." },
      { name: "label", type: "string", description: "Accessible meter name.", default: '"Context usage"' },
    ],
    attributes: [
      { part: "context-usage-meter", attrs: ["data-warning"] },
      { part: "meter-track", attrs: ["--sd-context-size"] },
    ],
    agent: {
      actions: [],
      reads: ["label", "value", "min", "max"],
      note: "The Meter exposes the measured token count, capped at the capacity. The application owns token consumption.",
    },
    controls: [
      { name: "capacity", kind: "select", options: ["64000", "76000", "128000", "256000"], default: "128000" },
    ],
  },
  {
    name: "upload-progress-card",
    title: "Upload Progress Card",
    type: "registry:ui",
    category: "Interaction",
    description: "A file-transfer card with state-specific feedback, accessible progress, cancel and retry actions.",
    ...ui("upload-progress-card"),
    dependencies: deps,
    registryDependencies: ["theme", "progress", "button"],
    parts: ["UploadProgressCard"],
    usage: `<UploadProgressCard name="project-brief.pdf" size="2.4 MB" progress={64} status="uploading" onCancel={() => cancel()} />`,
    props: [
      { name: "name", type: "string", description: "File display name." },
      { name: "size", type: "string", description: "Optional formatted size." },
      { name: "progress", type: "number", description: "Percentage from 0 to 100." },
      {
        name: "status",
        type: '"uploading" | "complete" | "error" | "paused" | "canceled"',
        description: "Current upload state; inferred from progress if omitted.",
      },
      {
        name: "onCancel / onRetry",
        type: "() => void",
        description: "Optional callbacks for the appropriate action. The app owns the actual transfer.",
      },
    ],
    attributes: [{ part: "upload-progress-card", attrs: ["data-status"] }],
    agent: {
      actions: ["press"],
      reads: ["label", "value", "min", "max"],
      note: "The progress bar is read-only; when callbacks are supplied, the Cancel upload and Retry upload buttons expose press. Your application owns the file transfer.",
    },
    controls: [
      { name: "progress", kind: "select", options: ["0", "25", "64", "100"], default: "64" },
      {
        name: "status",
        kind: "select",
        options: ["uploading", "paused", "complete", "error", "canceled"],
        default: "uploading",
      },
    ],
  },
  {
    name: "interactive-metric-card",
    title: "Interactive Metric Card",
    type: "registry:ui",
    category: "Interaction",
    description:
      "A live metric with rolling numbers, a compact bar history and a keyboard-accessible details disclosure.",
    ...ui("interactive-metric-card"),
    dependencies: deps,
    registryDependencies: ["theme", "animated-number", "collapsible"],
    parts: ["InteractiveMetricCard"],
    usage: `<InteractiveMetricCard label="Completed runs" value={1284} change="+12.4%" trend="up" series={[22, 34, 28, 43, 65, 92] } detail="Compared with the previous seven days." />`,
    props: [
      { name: "label", type: "string", description: "Metric name." },
      { name: "value", type: "number", description: "Current metric." },
      { name: "change", type: "string", description: "Formatted comparison label." },
      { name: "trend", type: '"up" | "down" | "neutral"', description: "Semantic comparison direction." },
      { name: "series", type: "number[]", description: "Nonnegative history measurements." },
      { name: "detail", type: "string", description: "Additional context shown when expanded." },
      { name: "prefix / suffix", type: "string", description: "Optional unit or currency text." },
      { name: "fractionDigits", type: "number", description: "Decimal places." },
      { name: "defaultOpen", type: "boolean", description: "Show details initially." },
    ],
    attributes: [
      { part: "interactive-metric-card", attrs: ["data-slot"] },
      { part: "collapsible-trigger", attrs: ["data-open"] },
    ],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "value", "open"],
      note: "The animated number is read-only. The details Collapsible exposes setOpen and press.",
    },
    controls: [
      { name: "value", kind: "select", options: ["1024", "1284", "1536", "2048"], default: "1284" },
      { name: "trend", kind: "select", options: ["up", "down", "neutral"], default: "up" },
    ],
    keyboard: [["Space / Enter", "Expand or collapse details."]],
  },
  {
    name: "expandable-notification",
    title: "Expandable Notification",
    type: "registry:ui",
    category: "Interaction",
    description: "A compact notification with semantic tone, a detail disclosure, and optional dismissal.",
    ...ui("expandable-notification"),
    dependencies: deps,
    registryDependencies: ["theme", "collapsible", "button"],
    parts: ["ExpandableNotification"],
    usage: `<ExpandableNotification title="Report ready" summary="Your weekly summary is available." detail="Includes completed tasks and usage." time="Just now" tone="success" />`,
    props: [
      {
        name: "title / summary / detail",
        type: "string",
        description: "Notification heading, short summary and expanded content.",
      },
      { name: "time", type: "string", description: "Optional display time." },
      {
        name: "tone",
        type: '"neutral" | "success" | "warning" | "error"',
        description: "Semantic status.",
        default: '"neutral"',
      },
      { name: "defaultOpen", type: "boolean", description: "Show details initially.", default: "false" },
      { name: "onDismiss", type: "() => void", description: "Request dismissal. The app controls visibility." },
    ],
    attributes: [
      { part: "expandable-notification", attrs: ["data-tone"] },
      { part: "collapsible-trigger", attrs: ["data-open"] },
    ],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open"],
      note: "The disclosure exposes setOpen and press. When supplied, the separate Dismiss notification button exposes press after expansion.",
    },
    controls: [
      { name: "tone", kind: "select", options: ["neutral", "success", "warning", "error"], default: "success" },
    ],
    keyboard: [["Space / Enter", "Open or close details."]],
  },
  {
    name: "bento-grid",
    title: "Bento Grid",
    type: "registry:ui",
    category: "Display",
    preview: "wide",
    description: "An adaptive grid that packs tiles into complete rows as the collection changes.",
    ...ui("bento-grid", [], ["bento", "bento-layout", "flip"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["BentoGrid"],
    usage: `<BentoGrid label="Workspace" items={[
  { id: "workers", content: <strong>24 workers online</strong> },
  { id: "activity", shape: "tall", content: <p>Release deployed</p> },
]} />`,
    usageReact: `<BentoGrid label="Workspace" items={[
  { id: "workers", content: <strong>24 workers online</strong> },
  { id: "activity", shape: "tall", content: <p>Release deployed</p> },
]} />`,
    props: [
      {
        name: "items",
        type: "readonly BentoGridItem[]",
        description:
          "Ordered tiles with a unique id, content and optional accessible label. Set shape to standard, wide, tall or broad-tall. Set compactTall when tall content also fits a single row.",
      },
      {
        name: "columns",
        type: "1 | 2 | 3",
        default: "3",
        description: "Maximum number of columns. The grid adapts to its container width.",
      },
      { name: "gap", type: '"sm" | "md" | "lg"', default: '"md"', description: "Space between tiles." },
      { name: "rowHeight", type: "number", description: "Row height in pixels. CSS defaults to 11rem." },
      {
        name: "autoMeasure",
        type: "boolean",
        default: "true",
        description: "Infer the preferred shape of tiles without an explicit shape from their content.",
      },
      { name: "label", type: "string", description: "Accessible name for the grid region." },
      { name: "class / className", type: "string", description: "CSS class on the grid root in Solid / React." },
    ],
    attributes: [
      { part: "bento-grid", attrs: ["data-tracks", "data-gap", "--sd-bento-row-height"] },
      { part: "bento-tile", attrs: ["data-bento-id", "data-shape", "data-col-span", "data-row-span"] },
    ],
    agent: {
      actions: ["press"],
      reads: ["label"],
      note: "The example registers its filter and timeline buttons. Tile content provides its own bridge actions.",
    },
    controls: [
      { name: "columns", kind: "select", options: ["1", "2", "3"], default: "3" },
      { name: "gap", kind: "select", options: ["sm", "md", "lg"], default: "md" },
    ],
  },
  {
    name: "reorder-list",
    title: "Reorder List",
    type: "registry:ui",
    category: "Interaction",
    description: "A checklist with spatially continuous row reordering, completion toggles and keyboard shortcuts.",
    ...ui("reorder-list", [], ["reorder-list", "flip"]),
    dependencies: deps,
    registryDependencies: ["theme", "button", "checkbox"],
    parts: ["ReorderList"],
    usage: `<ReorderList items={items} onItemsChange={setItems} label="Release checklist" />`,
    props: [
      {
        name: "items",
        type: "ReorderItem[]",
        description: "Ordered records with unique id, label and optional checked state.",
      },
      {
        name: "onItemsChange",
        type: "(items: ReorderItem[]) => void",
        description: "Receives the new order or checked state.",
      },
      { name: "label", type: "string", description: "Accessible list name." },
    ],
    attributes: [{ part: "reorder-list-item", attrs: ["data-id", "data-checked"] }],
    agent: {
      actions: ["press", "setChecked"],
      reads: ["label", "checked", "disabled", "row"],
      note: "Use the labelled row buttons to reorder and setChecked to complete an item.",
    },
    keyboard: [["Alt + ArrowUp / ArrowDown", "Move the focused row one position."]],
  },
  {
    name: "progress-ring",
    title: "Progress Ring",
    type: "registry:ui",
    category: "Display",
    description:
      "A circular progress indicator with smooth composited arc motion, semantic tones and an indeterminate state.",
    ...ui("progress-ring"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["ProgressRing"],
    usage: `<ProgressRing value={35} label="Release progress" size="lg" />`,
    props: [
      { name: "value", type: "number", default: "0", description: "Percentage, clamped to 0–100." },
      { name: "indeterminate", type: "boolean", description: "Show ongoing work without a known percentage." },
      {
        name: "tone",
        type: '"neutral" | "success" | "warning" | "danger"',
        default: '"neutral"',
        description: "Semantic stroke color.",
      },
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Ring diameter." },
      { name: "label", type: "string", description: "Accessible progress name." },
    ],
    attributes: [
      { part: "progress-ring", attrs: ["data-size", "data-tone"] },
      { part: "progress", attrs: ["data-indeterminate", "data-complete"] },
    ],
    agent: {
      actions: [],
      reads: ["label", "value", "min", "max"],
      note: "Read-only progress; the demo’s +15% button changes its value.",
    },
  },
  {
    name: "collapsible-stack",
    title: "Collapsible Stack",
    type: "registry:ui",
    category: "Interaction",
    description: "A compact layered notification deck that opens into a dismissible list.",
    ...ui("collapsible-stack", [], ["flip"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["CollapsibleStack"],
    usage: `<CollapsibleStack items={alerts} label="Workspace alerts" />`,
    props: [
      { name: "items", type: "StackItem[]", description: "Records with unique id, title and optional detail." },
      { name: "label", type: "string", description: "Heading and accessible group name." },
    ],
    attributes: [{ part: "collapsible-stack", attrs: ["data-expanded"] }],
    agent: {
      actions: ["press"],
      reads: ["label", "disabled", "row"],
      note: "Press Expand to reveal every dismiss action, then Clear all or Restore.",
    },
  },
  {
    name: "reaction-bar",
    title: "Reaction Bar",
    type: "registry:ui",
    category: "Interaction",
    description: "A strip of tactile reaction toggles with counts and an anchored tray for adding reactions.",
    ...ui("reaction-bar"),
    dependencies: deps,
    registryDependencies: ["theme", "toggle", "button", "popover"],
    parts: ["ReactionBar"],
    usage: `<ReactionBar reactions={reactions} presets={presets} onReactionsChange={setReactions} />`,
    props: [
      {
        name: "reactions",
        type: "Reaction[]",
        description: "Reaction id, label, glyph, count and optional selected state.",
      },
      { name: "presets", type: 'Omit<Reaction, "count" | "selected">[]', description: "Additional reaction choices." },
      {
        name: "onReactionsChange",
        type: "(reactions: Reaction[]) => void",
        description: "Receives updated reactions.",
      },
      { name: "label", type: "string", description: "Accessible group name." },
    ],
    attributes: [{ part: "toggle", attrs: ["data-pressed"] }],
    agent: {
      actions: ["setPressed", "setOpen", "press"],
      reads: ["label", "pressed", "open", "buttons"],
      note: "Set a reaction’s pressed state or open Add reaction and press a preset.",
    },
  },
  {
    name: "inline-confirm",
    title: "Inline Confirm",
    type: "registry:ui",
    category: "Interaction",
    description: "An in-place confirmation pair with cancellation, pending feedback and retry on failure.",
    ...ui("inline-confirm"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["InlineConfirm"],
    usage: `<InlineConfirm label="Revoke API token" danger onConfirm={() => revoke()} />`,
    props: [
      { name: "label", type: "string", description: "Initial action label." },
      { name: "confirmLabel / cancelLabel", type: "string", description: "Override Confirm and Cancel labels." },
      {
        name: "onConfirm",
        type: "() => void | Promise<void>",
        description: "Runs only on explicit confirmation; a Promise keeps the action pending.",
      },
      { name: "disabled", type: "boolean", description: "Disables the initial and confirming action." },
      { name: "danger", type: "boolean", description: "Use semantic danger for the confirm button." },
    ],
    attributes: [{ part: "inline-confirm", attrs: ["data-confirming", "data-pending"] }],
    agent: {
      actions: ["press"],
      reads: ["label", "disabled"],
      note: "Press the initial action, then Confirm or Cancel. While pending the confirmation cannot be pressed again.",
    },
    keyboard: [["Escape", "Cancel confirmation when not pending."]],
  },
  {
    name: "status-glyph",
    title: "Status Glyph",
    type: "registry:ui",
    category: "Agent",
    description: "A status icon for pending, running, completed and other outcomes.",
    ...ui("status-glyph"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["StatusGlyph"],
    usage: `<StatusGlyph status="running" />`,
    props: [
      {
        name: "status",
        type: '"pending" | "running" | "waiting" | "complete" | "error" | "skipped"',
        description: "Which mark to show. Changing it morphs between marks.",
      },
    ],
    attributes: [{ part: "status-glyph", attrs: ["data-status"] }],
    agent: {
      actions: [],
      reads: [],
      note: "Decorative and hidden from assistive technology and agents. Name the status in text beside it.",
    },
    controls: [
      {
        name: "status",
        kind: "select",
        options: ["pending", "running", "waiting", "complete", "error", "skipped"],
        default: "running",
      },
    ],
  },
  {
    name: "thinking-indicator",
    title: "Thinking Indicator",
    type: "registry:ui",
    category: "Agent",
    description: "An animated working label with elapsed time.",
    ...ui("thinking-indicator", [], ["elapsed"]),
    dependencies: deps,
    registryDependencies: ["theme", "animated-number"],
    parts: ["ThinkingIndicator"],
    usage: `<ThinkingIndicator label="Searching the codebase" elapsed={12} />`,
    props: [
      { name: "label", type: "string", description: "What the agent is doing.", default: '"Thinking"' },
      {
        name: "elapsed",
        type: "number",
        description: "Seconds so far. Rolls while active and folds into the done label.",
      },
      { name: "done", type: "boolean", description: "Settle the wave and show the done label.", default: "false" },
      { name: "doneLabel", type: "string", description: "Label once done.", default: '"Thought for 12s"' },
    ],
    attributes: [{ part: "thinking-indicator", attrs: ["data-state"] }],
    agent: {
      actions: [],
      reads: [],
      note: "A polite status region for people. Agents read the work itself, not its progress label.",
    },
    controls: [
      { name: "label", kind: "text", default: "Searching the codebase" },
      { name: "done", kind: "boolean", default: false },
    ],
  },
  {
    name: "voice-visualizer",
    title: "Voice Visualizer",
    type: "registry:ui",
    category: "Agent",
    description: "Round bars that show a voice agent connecting, listening, thinking or speaking, and how loud it is.",
    ...ui("voice-visualizer", [], ["voice-visualizer"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["VoiceVisualizer"],
    usage: `<VoiceVisualizer state="speaking" levels={levels} size="lg" />`,
    props: [
      {
        name: "state",
        type: '"disconnected" | "connecting" | "listening" | "thinking" | "speaking"',
        description: "What the agent is doing. Each state has its own motion.",
        default: '"listening"',
      },
      {
        name: "levels",
        type: "number[]",
        description: "Loudness per bar (0–1) while speaking. Feed it from followAudioLevels(stream, bars, setLevels).",
      },
      { name: "bars", type: "number", description: "Number of bars.", default: "5" },
      { name: "size", type: '"sm" | "md" | "lg"', description: "Bar size and height.", default: '"md"' },
      { name: "label", type: "string", description: "Who is speaking, for the announced status.", default: '"Agent"' },
    ],
    attributes: [{ part: "voice-visualizer", attrs: ["data-state", "data-size"] }],
    agent: {
      actions: [],
      reads: [],
      note: "A polite status region that announces the agent's state. Agents read data-state, not the bars.",
    },
    controls: [
      {
        name: "state",
        kind: "select",
        options: ["disconnected", "connecting", "listening", "thinking", "speaking"],
        default: "speaking",
      },
    ],
  },
  {
    name: "reasoning",
    preview: "wide",
    title: "Reasoning",
    type: "registry:ui",
    category: "Agent",
    description: "Disclose a model’s streaming or completed reasoning.",
    ...ui("reasoning"),
    dependencies: deps,
    registryDependencies: ["theme", "collapsible", "thinking-indicator"],
    parts: ["Reasoning"],
    usage: `<Reasoning streaming={streaming} elapsed={14}>\n  <p>{thoughts}</p>\n</Reasoning>`,
    props: [
      {
        name: "streaming",
        type: "boolean",
        description: "Still thinking: the panel opens on its own and the label breathes.",
        default: "false",
      },
      { name: "elapsed", type: "number", description: "Seconds spent thinking, shown once done." },
      { name: "label", type: "string", description: "Label while streaming.", default: '"Thinking"' },
      { name: "defaultOpen", type: "boolean", description: "Open before any streaming.", default: "false" },
    ],
    attributes: [
      { part: "reasoning", attrs: ["data-streaming"] },
      { part: "collapsible-trigger", attrs: ["data-open"] },
    ],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open"],
      note: "The Reasoning disclosure opens with setOpen. Opening or closing it overrides the automatic behavior.",
    },
    controls: [{ name: "streaming", kind: "boolean", default: false }],
    keyboard: [["Space / Enter", "Show or hide the reasoning."]],
  },
  {
    name: "tool-call",
    preview: "wide",
    title: "Tool Call",
    type: "registry:ui",
    category: "Agent",
    description: "Inspect a tool call’s status, input and output; group consecutive calls.",
    ...ui("tool-call", [], ["readout"]),
    dependencies: deps,
    registryDependencies: ["theme", "collapsible", "status-glyph"],
    parts: ["ToolCall", "ToolCallGroup"],
    usage: `<ToolCallGroup label="Explored 2 files">\n  <ToolCall name="read_file" detail="src/app.ts" duration="18ms" />\n  <ToolCall name="grep" detail="useSession" duration="41ms" />\n</ToolCallGroup>\n<ToolCall name="run_tests" status="running" input={args} output={log} />`,
    props: [
      { name: "name", type: "string", description: "The tool's name, in mono.", part: "ToolCall" },
      { name: "detail", type: "string", description: "What it acted on. Truncates first.", part: "ToolCall" },
      {
        name: "status",
        type: '"pending" | "running" | "awaiting" | "complete" | "error" | "denied"',
        description: "Live status.",
        default: '"complete"',
        part: "ToolCall",
      },
      { name: "duration", type: "string", description: "Shown once complete.", part: "ToolCall" },
      {
        name: "input / output",
        type: "string",
        description: "Arguments and result. With either, the row expands.",
        part: "ToolCall",
      },
      { name: "label", type: "string", description: 'A summary like "Read 4 files".', part: "ToolCallGroup" },
      {
        name: "status",
        type: "ToolCallStatus",
        description: "The group's overall status.",
        default: '"complete"',
        part: "ToolCallGroup",
      },
    ],
    attributes: [
      { part: "tool-call", attrs: ["data-status"] },
      { part: "collapsible-trigger", attrs: ["data-open"] },
    ],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "value", "open"],
      note: "Each tool call is a read-only tool-call component whose value is its status. Rows with input or output, and groups, are Collapsibles an agent can open.",
    },
    controls: [
      {
        name: "status",
        kind: "select",
        options: ["pending", "running", "awaiting", "complete", "error", "denied"],
        default: "complete",
      },
    ],
    keyboard: [["Space / Enter", "Show or hide input and output."]],
  },
  {
    name: "plan",
    preview: "tall",
    previewCompactTall: true,
    title: "Plan",
    type: "registry:ui",
    category: "Agent",
    description: "Reorder an agent’s plan and track its execution.",
    ...ui("plan", [], ["plan", "flip"]),
    dependencies: deps,
    registryDependencies: ["theme", "button", "status-glyph"],
    parts: ["Plan"],
    usage: `<Plan editable steps={steps} onRun={(ids) => run(ids)} />`,
    props: [
      { name: "steps", type: "PlanStep[]", description: "Each step has an id, title, optional detail and status." },
      {
        name: "editable",
        type: "boolean",
        description: "Review mode: reorder and remove steps, then Run.",
        default: "false",
      },
      { name: "value / defaultValue", type: "string[]", description: "Ordered ids of the steps that will run." },
      {
        name: "onValueChange",
        type: "(value: string[], details) => void",
        description: "Reports reorders, removals and restores; details.cancel() refuses one.",
      },
      { name: "onRun", type: "(ids: string[]) => void", description: "Shows a Run button while editable." },
      { name: "label", type: "string", description: "Accessible name.", default: '"Plan"' },
    ],
    attributes: [
      { part: "plan", attrs: ["data-editable"] },
      { part: "plan-step", attrs: ["data-status", "data-position"] },
    ],
    agent: {
      actions: ["moveStep", "removeStep", "restoreSteps"],
      reads: ["label", "value", "items"],
      note: "moveStep takes a step id or title and a 1-based position. Steps can change only while the plan is editable.",
    },
    controls: [],
    keyboard: [["Tab", "Reach each step's Move up, Move down and Remove buttons."]],
  },
  {
    name: "approval-request",
    preview: "tall",
    title: "Approval Request",
    type: "registry:ui",
    category: "Agent",
    description: "Review agent actions by risk, with human confirmation and batch approval.",
    ...ui("approval-request"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "checkbox", "hold-to-confirm", "status-glyph", "animated-number"],
    parts: ["ApprovalRequest", "ApprovalBatch"],
    usage: `<ApprovalRequest tier="write" allowAlways title="Push 3 commits to main" description="Publishes the fix to the shared branch." detail="git push origin fix:main" onDecision={(decision) => respond(decision)} />`,
    props: [
      {
        name: "title / description",
        type: "string",
        description: "The action and its consequence.",
        part: "ApprovalRequest",
      },
      {
        name: "detail",
        type: "string",
        description: "The exact command or payload, in mono.",
        part: "ApprovalRequest",
      },
      {
        name: "tier",
        type: '"read" | "write" | "destructive"',
        description: "Destructive approvals need a deliberate hold.",
        default: '"write"',
        part: "ApprovalRequest",
      },
      {
        name: "allowAlways",
        type: "boolean",
        description: "Offer Always allow. Never for destructive actions.",
        default: "false",
        part: "ApprovalRequest",
      },
      { name: "decision", type: '"approved" | "denied"', description: "Controlled decision.", part: "ApprovalRequest" },
      {
        name: "onDecision",
        type: "(decision, { always }) => void",
        description: "Reports the person's answer.",
        part: "ApprovalRequest",
      },
      {
        name: "items",
        type: "ApprovalBatchItem[]",
        description: "Same-risk actions, all checked to start.",
        part: "ApprovalBatch",
      },
      {
        name: "onApprove / onDeny",
        type: "(ids: string[]) => void / () => void",
        description: "Reports the batch decision.",
        part: "ApprovalBatch",
      },
    ],
    attributes: [{ part: "approval-request", attrs: ["data-tier", "data-decision", "data-batch"] }],
    agent: {
      actions: ["press", "setChecked"],
      reads: ["label", "confirm", "checked"],
      note: "Deny is pressable. Approve carries data-agent-confirm, so the bridge waits for a person, and a destructive approval needs a held press that a synthetic click can't complete.",
    },
    controls: [{ name: "tier", kind: "select", options: ["read", "write", "destructive"], default: "write" }],
  },
  {
    name: "prompt-composer",
    preview: "wide",
    title: "Prompt Composer",
    type: "registry:ui",
    category: "Agent",
    description: "Compose prompts with attachments, tools, queued messages and stop controls.",
    ...ui("prompt-composer"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "textarea", "status-glyph"],
    parts: ["PromptComposer"],
    usage: `<PromptComposer running={running} onSubmit={(text) => send(text)} onStop={() => stop()} queue={queue}>\n  <ModelSelector models={models} defaultValue="atlas" />\n</PromptComposer>`,
    props: [
      {
        name: "running",
        type: "boolean",
        description: "The agent is working: an empty send becomes Stop and new messages queue.",
        default: "false",
      },
      {
        name: "onSubmit / onStop",
        type: "(text: string) => void / () => void",
        description: "Send and stop. The draft clears after sending.",
      },
      {
        name: "attachments",
        type: "ComposerAttachment[]",
        description: "Files above the field, removable when onRemoveAttachment is set.",
      },
      {
        name: "queue",
        type: "QueuedMessage[]",
        description: "Messages waiting their turn, removable when onRemoveQueued is set.",
      },
      {
        name: "label / placeholder / defaultValue",
        type: "string",
        description: "Field name, hint and initial draft.",
        default: '"Message"',
      },
      { name: "children", type: "JSX.Element", description: "Tools beside the send button." },
    ],
    attributes: [
      { part: "prompt-composer", attrs: ["data-running"] },
      { part: "button", attrs: ["data-mode"] },
    ],
    agent: {
      actions: ["setValue", "clear", "press"],
      reads: ["label", "value"],
      note: "Fill Message with setValue, then press Send message. While running, an empty draft's button is Stop.",
    },
    controls: [{ name: "placeholder", kind: "text", default: "Ask anything" }],
    keyboard: [
      ["Enter", "Send."],
      ["Shift + Enter", "New line."],
    ],
  },
  {
    name: "diff-review",
    preview: "broad-tall",
    title: "Diff Review",
    type: "registry:ui",
    category: "Agent",
    description: "Review edits hunk by hunk and keep or discard changes.",
    ...ui("diff-review", [], ["diff-review"]),
    dependencies: deps,
    registryDependencies: ["theme", "animated-number", "status-glyph"],
    parts: ["DiffReview"],
    usage: `<DiffReview files={files} onValueChange={(decisions) => save(decisions)} />`,
    props: [
      { name: "files", type: "DiffFile[]", description: "Paths with hunks of added, deleted and context lines." },
      {
        name: "value / defaultValue",
        type: 'Record<string, "kept" | "discarded">',
        description: "Decisions by hunk id. Missing hunks are pending.",
      },
      {
        name: "onValueChange",
        type: "(value, details) => void",
        description: "Reports each decision; details.reason is keep, discard, reset or keep-all.",
      },
      { name: "label", type: "string", description: "Accessible name.", default: '"Proposed changes"' },
    ],
    attributes: [
      { part: "diff-review-hunk", attrs: ["data-decision"] },
      { part: "diff-review-keep", attrs: ["aria-pressed"] },
    ],
    agent: {
      actions: ["keepHunk", "discardHunk", "resetHunk", "keepAll"],
      reads: ["label", "value", "items"],
      note: 'Name a hunk by id or as "path #n".',
    },
    controls: [],
    keyboard: [
      ["Tab", "Reach each hunk's Keep and Discard."],
      ["Space / Enter", "Toggle the decision."],
    ],
  },
  {
    name: "message",
    preview: "wide",
    title: "Message",
    type: "registry:ui",
    category: "Agent",
    description: "One turn in a conversation, with copy, retry and a version picker that appear on intent.",
    ...ui("message"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "tooltip", "animated-number"],
    parts: ["Message", "MessageAction", "MessageCopy", "BranchPicker"],
    usage: `<Message from="assistant" actions={<>\n  <MessageCopy text={reply} />\n  <BranchPicker index={2} count={3} onIndexChange={setVersion} />\n</>}>\n  {reply}\n</Message>`,
    props: [
      {
        name: "from",
        type: '"user" | "assistant"',
        description: "A person's message sits in a bubble; the agent's reads as text.",
        part: "Message",
      },
      {
        name: "actions",
        type: "JSX.Element",
        description: "Shown under the message on hover or focus.",
        part: "Message",
      },
      {
        name: "label / onClick",
        type: "string / () => void",
        description: "Icon button with a tooltip.",
        part: "MessageAction",
      },
      { name: "text", type: "string", description: "What to copy. The icon becomes a check.", part: "MessageCopy" },
      {
        name: "index / count",
        type: "number",
        description: "The version shown, from 1, and how many exist.",
        part: "BranchPicker",
      },
      {
        name: "onIndexChange",
        type: "(index: number) => void",
        description: "Moves between versions.",
        part: "BranchPicker",
      },
    ],
    attributes: [{ part: "message", attrs: ["data-from"] }],
    agent: {
      actions: ["press"],
      reads: ["label"],
      note: "Copy, Retry, Previous version and Next version are buttons an agent can press.",
    },
    controls: [],
  },
  {
    name: "conversation",
    preview: "broad-tall",
    title: "Conversation",
    type: "registry:ui",
    category: "Agent",
    description: "Follow streaming messages without interrupting reading or scroll position.",
    ...ui("conversation", [], ["stick-to-bottom"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Conversation"],
    usage: `<Conversation>\n  <For each={messages()}>{(m) => <Message from={m.from}>{m.text}</Message>}</For>\n</Conversation>`,
    usageReact: `<Conversation>\n  {messages.map((m) => <Message key={m.id} from={m.from}>{m.text}</Message>)}\n</Conversation>`,
    props: [
      { name: "label", type: "string", description: "Accessible name of the log.", default: '"Conversation"' },
      { name: "children", type: "JSX.Element", description: "The messages." },
    ],
    attributes: [{ part: "conversation", attrs: ["data-pinned"] }],
    agent: {
      actions: ["press"],
      reads: ["label"],
      note: "Jump to latest is a button when the reader has scrolled up.",
    },
    controls: [],
  },
  {
    name: "citation",
    preview: "wide",
    title: "Citation",
    type: "registry:ui",
    category: "Agent",
    description:
      "An inline source marker beside a claim. Hover or focus to preview its sources; several share one marker.",
    ...ui("citation"),
    dependencies: deps,
    registryDependencies: ["theme", "popover"],
    parts: ["Citation"],
    usage: `Rotate refresh tokens on every use<Citation sources={[{ title: "Security Best Current Practice", url: "https://datatracker.ietf.org/doc/html/rfc9700" }]} />.`,
    props: [
      {
        name: "sources",
        type: "CitationSource[]",
        description: "Each has a title and URL, with an optional description.",
      },
    ],
    attributes: [{ part: "popover-trigger", attrs: ["data-open"] }],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open"],
      note: 'Each marker is a Popover named "Source: host".',
    },
    controls: [],
    keyboard: [
      ["Space / Enter", "Open the sources."],
      ["Esc", "Close."],
    ],
  },
  {
    name: "question-card",
    preview: "tall",
    title: "Question Card",
    type: "registry:ui",
    category: "Agent",
    description: "Answer an agent’s question with a choice or free text.",
    ...ui("question-card"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "input", "radio", "status-glyph"],
    parts: ["QuestionCard"],
    usage: `<QuestionCard question="Which environments first?" allowOther options={[{ value: "staging", label: "Staging only" }, { value: "all", label: "Everywhere" }]} onAnswer={(answer) => reply(answer)} />`,
    props: [
      { name: "question", type: "string", description: "What the agent needs to know." },
      { name: "options", type: "QuestionOption[]", description: "Values, labels and optional descriptions." },
      { name: "allowOther", type: "boolean", description: "Offer a free-text answer.", default: "false" },
      { name: "defaultValue", type: "string", description: "Preselected option." },
      { name: "onAnswer", type: "(answer: string) => void", description: "The chosen value, or the typed text." },
    ],
    attributes: [{ part: "question-card", attrs: ["data-answered"] }],
    agent: {
      actions: ["setValue", "press"],
      reads: ["label", "value", "items"],
      note: "The options are a RadioGroup named by the question. Choose one with setValue, then press Send answer.",
    },
    controls: [{ name: "allowOther", kind: "boolean", default: true }],
    keyboard: [
      ["↑ ↓", "Move between options."],
      ["Enter", "Send a typed answer."],
    ],
  },
  {
    name: "terminal",
    preview: "broad-tall",
    title: "Terminal",
    type: "registry:ui",
    category: "Agent",
    description: "Inspect a command, streaming output and exit status.",
    ...ui("terminal", [], ["readout"]),
    dependencies: deps,
    registryDependencies: ["theme", "button", "status-glyph"],
    parts: ["Terminal"],
    usage: `<Terminal command="pnpm test" status="running" output={log} />`,
    props: [
      { name: "command", type: "string", description: "The command, after a prompt." },
      { name: "output", type: "string", description: "Output so far. Stream by passing a longer string." },
      { name: "status", type: '"running" | "success" | "error"', description: "Run state.", default: '"success"' },
      { name: "duration / exitCode", type: "string / number", description: "Shown once finished." },
      { name: "maxLines", type: "number", description: "Lines shown before earlier ones fold.", default: "12" },
    ],
    attributes: [{ part: "terminal", attrs: ["data-status"] }],
    agent: {
      actions: [],
      reads: ["label", "value"],
      note: "A read-only terminal component whose value is its status. Copy command and the fold toggle are pressable buttons.",
    },
    controls: [{ name: "status", kind: "select", options: ["running", "success", "error"], default: "success" }],
  },
  {
    name: "run-status",
    title: "Run Status",
    type: "registry:ui",
    category: "Agent",
    description: "Inspect running and waiting agent tasks from a compact status pill.",
    ...ui("run-status"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "popover", "status-glyph", "animated-number"],
    parts: ["RunStatus"],
    usage: `<RunStatus runs={runs} onOpenRun={(id) => open(id)} />`,
    props: [
      { name: "runs", type: "BackgroundRun[]", description: "Each run has an id, title, status and optional detail." },
      { name: "onOpenRun", type: "(id: string) => void", description: "Makes each run a button." },
      { name: "label", type: "string", description: "Accessible name and list title.", default: '"Background runs"' },
    ],
    attributes: [{ part: "popover-trigger", attrs: ["data-tone", "data-open"] }],
    agent: {
      actions: ["setOpen", "press"],
      reads: ["label", "open"],
      note: "Open the Background runs popover, then press a run.",
    },
    controls: [],
    keyboard: [
      ["Space / Enter", "Open the runs."],
      ["Esc", "Close."],
    ],
  },
  {
    name: "outcome-summary",
    preview: "wide",
    title: "Outcome Summary",
    type: "registry:ui",
    category: "Agent",
    description: "Distinguish verified results, assumptions and incomplete work.",
    ...ui("outcome-summary"),
    dependencies: deps,
    registryDependencies: ["theme", "status-glyph"],
    parts: ["OutcomeSummary"],
    usage: `<OutcomeSummary verified={["Tests pass"]} assumed={["Clients retry once"]} incomplete={["Mobile not tested"]} />`,
    props: [
      { name: "verified", type: "string[]", description: "Checked against something real." },
      { name: "assumed", type: "string[]", description: "Taken as true without checking." },
      { name: "incomplete", type: "string[]", description: "Left undone, and why." },
      { name: "label", type: "string", description: "Accessible name.", default: '"Outcome"' },
    ],
    attributes: [{ part: "outcome-summary", attrs: ["data-kind", "data-empty"] }],
    agent: { actions: [], reads: [], note: "Static content." },
    controls: [],
  },
  {
    name: "action-log",
    preview: "wide",
    title: "Action Log",
    type: "registry:ui",
    category: "Agent",
    description: "Every action an agent took, with Undo where it's possible and a lock where it isn't.",
    ...ui("action-log"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["ActionLog"],
    usage: `<ActionLog items={actions} onUndo={(id) => undo(id)} />`,
    props: [
      {
        name: "items",
        type: "LoggedAction[]",
        description: "id, title, time, optional detail; reversible defaults to true; undone strikes it through.",
      },
      { name: "onUndo", type: "(id: string) => void", description: "Shows Undo on reversible actions." },
      { name: "label", type: "string", description: "Accessible name.", default: '"Actions"' },
    ],
    attributes: [{ part: "action-log", attrs: ["data-undone", "data-permanent"] }],
    agent: { actions: ["press"], reads: ["label"], note: 'Each Undo button is named "Undo: title".' },
    controls: [],
  },
  {
    name: "suggestions",
    preview: "wide",
    title: "Suggestions",
    type: "registry:ui",
    category: "Agent",
    description: "Follow-up prompts that arrive one after another and send with one press.",
    ...ui("suggestions"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Suggestions"],
    usage: `<Suggestions items={["Add a test", "Open a pull request"]} onSelect={(text) => send(text)} />`,
    props: [
      { name: "items", type: "string[]", description: "Prompts to offer." },
      { name: "onSelect", type: "(text: string) => void", description: "Receives the pressed prompt." },
      { name: "label", type: "string", description: "Accessible name.", default: '"Suggestions"' },
    ],
    attributes: [],
    agent: { actions: ["press"], reads: ["label"], note: "Each suggestion is a button named by its text." },
    controls: [],
  },
  {
    name: "floating-dock",
    title: "Floating Dock",
    type: "registry:ui",
    category: "Interaction",
    description:
      "A proximity-responsive icon dock with fixed hit targets, active markers and roving keyboard navigation.",
    ...ui("floating-dock", [], ["floating-dock"]),
    dependencies: deps,
    registryDependencies: ["theme", "toggle"],
    parts: ["FloatingDock"],
    usage: '<FloatingDock items={destinations} defaultValue="overview" onValueChange={navigate} />',
    props: [
      { name: "items", type: "FloatingDockItem[]", description: "Destinations with IDs, accessible labels and icons." },
      { name: "value / defaultValue / onValueChange", type: "string / callback", description: "Selected destination." },
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        default: '"horizontal"',
        description: "Dock direction.",
      },
      { name: "label", type: "string", description: "Accessible toolbar name." },
    ],
    attributes: [
      { part: "floating-dock", attrs: ["data-orientation"] },
      { part: "toggle", attrs: ["data-active", "aria-pressed"] },
    ],
    agent: { actions: ["setPressed"], reads: ["label", "pressed"] },
    controls: [],
    keyboard: [
      ["Arrow keys / Home / End", "Move focus within the dock."],
      ["Enter / Space", "Select the focused destination."],
    ],
  },
  {
    name: "disclosure-pill",
    title: "Disclosure Pill",
    type: "registry:ui",
    category: "Interaction",
    description: "A compact selection summary that discloses a quick option tray with a rotating chevron.",
    ...ui("disclosure-pill"),
    dependencies: deps,
    registryDependencies: ["theme", "toggle"],
    parts: ["DisclosurePill"],
    usage: '<DisclosurePill label="Projects" options={filters} defaultValue="all" onValueChange={filter} />',
    props: [
      { name: "options", type: "DisclosurePillOption[]", description: "Available choices with IDs and labels." },
      { name: "label", type: "string", description: "Category shown in the pill." },
      { name: "value / defaultValue / onValueChange", type: "string / callback", description: "Selected choice." },
      { name: "open / defaultOpen / onOpenChange", type: "boolean / callback", description: "Disclosure state." },
    ],
    agent: { actions: ["setOpen", "press", "setPressed"], reads: ["label", "open", "pressed"] },
    controls: [],
    keyboard: [["Enter / Space", "Expand or collapse the tray, or select a focused option."]],
  },
  freeBlock({
    name: "dynamic-island",
    title: "Dynamic Island",
    description: "An anchored status pill that morphs from standby to activity, timer and expanded session controls.",
    category: "Motion",
    primitives: ["button", "toggle"],
    helpers: ["dynamic-island"],
    parts: ["DynamicIsland"],
    usage:
      "<DynamicIsland mode={mode()} seconds={elapsed()} paused={paused()} onModeChange={changeMode} onPausedChange={changePaused} />",
    usageReact:
      "<DynamicIsland mode={mode} seconds={elapsed} paused={paused} onModeChange={changeMode} onPausedChange={changePaused} />",
    props: [
      {
        name: "mode / defaultMode / onModeChange",
        type: "DynamicIslandMode / callback",
        description: "Standby, activity, timer or expanded mode.",
      },
      { name: "seconds", type: "number", description: "Live elapsed seconds supplied by the application." },
      { name: "paused / defaultPaused / onPausedChange", type: "boolean / callback", description: "Playback state." },
      { name: "activityLabel", type: "string", description: "Compact activity description." },
      { name: "onDismiss", type: "() => void", description: "Called when the session is dismissed." },
      { name: "showModes", type: "boolean", default: "true", description: "Show the mode selector." },
    ],
    agent: { actions: ["setPressed", "press"], reads: ["label", "pressed"] },
    block: {
      group: "Motion & Presentation",
      features: ["Compositor-driven pill morph", "Live elapsed readout", "Pause and dismiss controls"],
      steps: [
        { ref: "Expanded", action: "setPressed", args: [true] },
        { ref: "Pause", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "morph-bar",
    title: "Morph Bar",
    description:
      "An anchored selection pill that expands into batch actions and an inline confirmation or note composer.",
    category: "Motion",
    primitives: ["button", "toggle", "input"],
    helpers: ["morph-bar", "flip"],
    parts: ["MorphBar"],
    usage: "<MorphBar items={documents} defaultSelected={selectedIds} onAction={applyAction} />",
    props: [
      {
        name: "items",
        type: "MorphBarItem[]",
        description: "Selectable documents with IDs, labels and optional details.",
      },
      {
        name: "selected / defaultSelected / onSelectionChange",
        type: "string[] / callback",
        description: "Selected documents.",
      },
      {
        name: "onAction",
        type: "(action: MorphBarAction, ids: string[], note: string) => void",
        description: "Receive a confirmed action and its selection.",
      },
    ],
    agent: { actions: ["setPressed", "press", "setValue", "clear"], reads: ["label", "pressed", "value", "disabled"] },
    block: {
      group: "Motion & Presentation",
      features: ["Live selection summary", "Persistent anchored shell", "Inline action confirmation"],
      steps: [
        { ref: "Release plan", action: "setPressed", args: [true] },
        { ref: "Selection actions", action: "press" },
        { ref: "Tag", action: "press" },
        { ref: "Action note", action: "setValue", args: ["Reviewed"] },
      ],
    },
  }),
  freeBlock({
    name: "cursor-spotlight",
    title: "Cursor Spotlight",
    description:
      "A monochrome metric grid with a crisp pointer-following surface highlight and an active tile detail readout.",
    category: "Motion",
    primitives: ["toggle"],
    helpers: ["cursor-spotlight"],
    parts: ["CursorSpotlight"],
    usage:
      '<CursorSpotlight title="Service metrics" tiles={metrics} defaultValue="requests" onValueChange={inspect} />',
    props: [
      {
        name: "tiles",
        type: "CursorSpotlightTile[]",
        description: "Metric tiles with IDs, titles, values, details and optional captions.",
      },
      { name: "title", type: "string", description: "Heading and region name." },
      { name: "value / defaultValue / onValueChange", type: "string / callback", description: "Active tile." },
    ],
    agent: { actions: ["setPressed"], reads: ["label", "pressed"] },
    block: {
      group: "Motion & Presentation",
      features: ["Pointer-tracked compositor layer", "Fixed tile hit targets", "Selectable metric details"],
      steps: [{ ref: "Latency", action: "setPressed", args: [true] }],
    },
  }),
  {
    name: "toolbar",
    title: "Toolbar",
    type: "registry:ui",
    category: "Action",
    description: "A keyboard-navigable row of action buttons and grouped toggles with one tab stop.",
    ...ui("toolbar"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Toolbar", "ToolbarButton", "ToolbarToggleGroup", "ToolbarToggleItem", "ToolbarSeparator"],
    usage: `<Toolbar aria-label="Formatting">\n  <ToolbarToggleGroup aria-label="Text styles" multiple>\n    <ToolbarToggleItem value="bold">Bold</ToolbarToggleItem>\n    <ToolbarToggleItem value="italic">Italic</ToolbarToggleItem>\n  </ToolbarToggleGroup>\n  <ToolbarSeparator />\n  <ToolbarButton>Clear</ToolbarButton>\n</Toolbar>`,
    props: [
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        default: '"horizontal"',
        description: "Arrow key navigation axis.",
        part: "Toolbar",
      },
      {
        name: "multiple",
        type: "boolean",
        description: "Allows multiple toggles to be pressed.",
        part: "ToolbarToggleGroup",
      },
      {
        name: "value / defaultValue",
        type: "string[]",
        description: "Controlled or initial pressed values.",
        part: "ToolbarToggleGroup",
      },
    ],
    attributes: [
      { part: "toolbar", attrs: ["data-orientation"] },
      { part: "toggle", attrs: ["data-pressed", "data-disabled"] },
    ],
    keyboard: [
      ["Arrow keys", "Move focus between controls."],
      ["Space / Enter", "Activate the focused control."],
    ],
    agent: {
      actions: ["press", "setValue", "toggle", "setPressed"],
      reads: ["label", "buttons", "value", "multiple", "pressed"],
      note: "Press buttons through the toolbar; toggle groups and individual toggles also register.",
    },
    controls: [],
  },
  {
    name: "stepper",
    title: "Stepper",
    type: "registry:ui",
    category: "Navigation",
    description: "Navigate a sequence of steps and track completion independently of the active panel.",
    ...ui("stepper", [], ["stepper"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Stepper"],
    usage: `<Stepper label="Workspace setup" steps={[
  { id: "account", title: "Account", summary: "Confirm your sign-in address." },
  { id: "workspace", title: "Workspace", content: <strong>Northline Studio</strong> },
]} />`,
    props: [
      {
        name: "steps",
        type: "readonly StepperStep[]",
        description: "Ordered steps with a unique id, title and optional summary and content.",
      },
      { name: "label", type: "string", default: '"Setup progress"', description: "Accessible name of the navigation." },
      { name: "value", type: "string", description: "Controlled active step ID." },
      { name: "defaultValue", type: "string", description: "Initial active ID. Defaults to the first step." },
      {
        name: "onValueChange",
        type: "(id: string) => void",
        description: "Called when navigation selects a different step.",
      },
      { name: "completed", type: "readonly string[]", description: "Controlled list of completed step IDs." },
      { name: "defaultCompleted", type: "readonly string[]", default: "[]", description: "Initially completed steps." },
      {
        name: "onCompletedChange",
        type: "(ids: string[]) => void",
        description: "Receives the updated IDs when a step is completed.",
      },
      { name: "onComplete", type: "() => void", description: "Called by the final Complete button." },
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        default: '"horizontal"',
        description: "Arrangement of the step indicators.",
      },
      { name: "linear", type: "boolean", default: "false", description: "Require completion before jumping ahead." },
    ],
    attributes: [
      { part: "stepper", attrs: ["data-orientation"] },
      { part: "button", attrs: ["data-sd-step-trigger", "aria-current", "data-disabled"] },
      { part: "stepper-panel", attrs: ["data-active", "data-direction", "inert"] },
    ],
    agent: {
      actions: ["press"],
      reads: ["label", "disabled"],
      note: "Step buttons select a panel. Continue records completion and advances.",
    },
    keyboard: [
      ["Arrow keys", "Select the adjacent reachable step."],
      ["Home / End", "Select the first or last reachable step."],
      ["Enter / Space", "Activate the focused button."],
    ],
  },
  {
    name: "radial-menu",
    preview: "tall",
    title: "Radial Menu",
    type: "registry:ui",
    category: "Interaction",
    description: "Expand a central trigger into a circular toolbar of named actions.",
    ...ui("radial-menu", [], ["radial-menu"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["RadialMenu"],
    usage: `<RadialMenu items={[
  { id: "note", label: "Note", icon: <span>✎</span> },
  { id: "pin", label: "Pin", icon: <span>☆</span> },
]} onSelect={runAction} />`,
    props: [
      {
        name: "items",
        type: "readonly RadialMenuItem[]",
        description: "Actions with an ID, accessible label, icon and optional shortcut text.",
      },
      {
        name: "label",
        type: "string",
        default: '"Quick actions"',
        description: "Accessible name of the trigger and toolbar.",
      },
      {
        name: "radiusPx",
        type: "number",
        default: "64",
        description: "Distance between the trigger and action centers in pixels.",
      },
      { name: "startAngleDeg", type: "number", default: "-90", description: "Angle in degrees of the first action." },
      {
        name: "closeOnSelect",
        type: "boolean",
        default: "true",
        description: "Close the toolbar after activating an action.",
      },
      { name: "onSelect", type: "(id: string) => void", description: "Receives the selected action ID." },
    ],
    attributes: [
      { part: "radial-menu", attrs: ["data-state"] },
      { part: "button", attrs: ["data-sd-radial-trigger", "data-sd-radial-item"] },
    ],
    agent: {
      actions: ["press"],
      reads: ["label", "disabled"],
      note: "Open the trigger to discover the individual action buttons.",
    },
    keyboard: [
      ["Enter / Space", "Open the toolbar or run the focused action."],
      ["Arrow keys", "Cycle through the actions."],
      ["Escape", "Close and return focus to the trigger."],
    ],
  },
  {
    name: "pagination",
    title: "Pagination",
    type: "registry:ui",
    category: "Navigation",
    description: "Page navigation with boundary links, a truncated range, and previous and next controls.",
    ...ui("pagination"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Pagination"],
    usage: `<Pagination aria-label="Catalog pages" total={120} pageSize={10} defaultPage={3} />`,
    props: [
      { name: "total / pageSize", type: "number", description: "Item count and number of items per page." },
      { name: "pageCount", type: "number", description: "Alternatively, provide the number of pages." },
      { name: "page / defaultPage", type: "number", description: "Controlled or initial page, starting at 1." },
      { name: "onPageChange", type: "(page, details) => void", description: "Runs when the page changes." },
      {
        name: "compact",
        type: "boolean",
        default: "false",
        description: "Reduces the density and visible neighboring pages.",
      },
    ],
    attributes: [
      { part: "pagination", attrs: ["data-compact"] },
      { part: "pagination-link", attrs: ["data-current", "data-disabled"] },
    ],
    agent: { actions: ["setPage", "next", "previous", "first", "last"], reads: ["label", "page"] },
    controls: [{ name: "compact", kind: "boolean", default: false }],
  },
  {
    name: "hover-card",
    title: "Hover Card",
    type: "registry:ui",
    category: "Overlay",
    description: "An anchored link preview that opens after hover or keyboard focus intent.",
    ...ui("hover-card"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["HoverCard", "HoverCardTrigger", "HoverCardContent"],
    usage: `<HoverCard>\n  <HoverCardTrigger href="/authors/alex">Alex Morgan</HoverCardTrigger>\n  <HoverCardContent>Design engineer</HoverCardContent>\n</HoverCard>`,
    props: [
      {
        name: "delay / closeDelay",
        type: "number",
        default: "240 / 160",
        description: "Pointer and focus intent delays in milliseconds.",
        part: "HoverCard",
      },
      {
        name: "open / defaultOpen",
        type: "boolean",
        description: "Controlled or initial open state.",
        part: "HoverCard",
      },
      { name: "side / align", type: "string", description: "Position relative to the link.", part: "HoverCardContent" },
    ],
    attributes: [
      { part: "hover-card-trigger", attrs: ["data-open"] },
      { part: "hover-card-content", attrs: ["data-open", "data-side", "data-starting-style", "data-ending-style"] },
    ],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open", "text"] },
    controls: [],
  },
  {
    name: "navigation-rail",
    title: "Navigation Rail",
    type: "registry:ui",
    category: "Navigation",
    description: "Section navigation with a sliding selection pill and keyboard-accessible route panels.",
    ...ui("navigation-rail", [], ["navigation-rail"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["NavigationRail"],
    usage: `<NavigationRail sections={[{ value: "motion", label: "Motion", routes: [{ value: "springs", label: "Springs", href: "/springs" }] }]} value="springs" />`,
    props: [
      {
        name: "sections",
        type: "NavigationRailSection[]",
        description: "Sections with values, labels, and route links.",
      },
      { name: "value", type: "string", description: "Current route value." },
      {
        name: "onSelect",
        type: "(route: NavigationRailRoute) => void",
        description: "Handle ordinary link presses for client-side navigation.",
      },
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        default: '"horizontal"',
        description: "Navigation axis.",
      },
    ],
    attributes: [
      { part: "navigation-menu-trigger", attrs: ["data-current-section", "data-open"] },
      { part: "navigation-menu-link", attrs: ["data-current"] },
    ],
    keyboard: [
      ["Arrow keys", "Move between sections and panel links."],
      ["Escape", "Close the panel."],
    ],
    agent: { actions: ["setValue", "close"], reads: ["label", "value", "items", "buttons"] },
    controls: [{ name: "orientation", kind: "select", options: ["horizontal", "vertical"], default: "horizontal" }],
  },
  {
    name: "breadcrumb-trail",
    title: "Breadcrumb Trail",
    type: "registry:ui",
    category: "Navigation",
    description: "A path with automatic middle-segment overflow and a menu for hidden ancestors.",
    ...ui("breadcrumb-trail", [], ["breadcrumb-trail"]),
    dependencies: deps,
    registryDependencies: ["theme", "button", "menu"],
    parts: ["BreadcrumbTrail"],
    usage: `<BreadcrumbTrail segments={[{ value: "workspace", label: "Workspace" }, { value: "design", label: "Design" }, { value: "tokens", label: "Tokens" }]} onSelect={(value) => navigate(value)} />`,
    props: [
      { name: "segments", type: "BreadcrumbSegment[]", description: "Ordered path from root to current page." },
      {
        name: "maxVisible",
        type: "number",
        default: "3",
        description: "Maximum visible path segments, excluding the overflow trigger.",
      },
      { name: "onSelect", type: "(value: string) => void", description: "Selects an ancestor." },
    ],
    attributes: [{ part: "breadcrumb-trail", attrs: ["aria-label"] }],
    agent: {
      actions: ["press", "setOpen"],
      reads: ["label", "open", "buttons", "text"],
      note: "Visible ancestors are buttons; hidden ancestors are commands in the overflow menu.",
    },
    controls: [],
  },
  freeBlock({
    name: "deal-pipeline",
    title: "Deal Pipeline",
    description: "Track opportunity value, narrow the board by owner or account, and move deals between stages.",
    primitives: ["button", "input"],
    helpers: ["crm-deals"],
    parts: ["DealPipeline"],
    usage: `<DealPipeline deals={deals} currentOwner="Sam Lee" onMove={(id, stage) => move(id, stage)} />`,
    props: [
      {
        name: "deals",
        type: "readonly Deal[]",
        description: "Opportunities with id, name, company, owner, value, stage and due date.",
      },
      { name: "currentOwner", type: "string", description: "Enables the My deals filter." },
      { name: "currency", type: "string", default: '"USD"', description: "Currency for opportunity totals." },
      {
        name: "onMove",
        type: "(id: string, stage: DealStage) => void",
        description: "Requests a stage change; update the supplied deals.",
      },
    ],
    attributes: [
      { part: "deal-pipeline-stage", attrs: ["data-stage"] },
      { part: "deal-pipeline-card", attrs: [] },
    ],
    agent: {
      actions: ["press", "setValue", "clear"],
      reads: ["label", "value", "placeholder"],
      note: "Search deals, filter by owner, or press the named stage action.",
    },
    block: {
      group: "CRM & Sales",
      features: ["Pipeline totals", "Owner and text filters", "Stage changes"],
      steps: [
        { ref: "My deals", action: "press" },
        { ref: "Advance Studio rollout", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "customer-directory",
    title: "Customer Directory",
    description: "Find accounts, examine contact and relationship details, and manage customer follow-ups.",
    primitives: ["button", "input"],
    helpers: ["crm-customers"],
    parts: ["CustomerDirectory"],
    usage: `<CustomerDirectory customers={customers} onFollowUpChange={(id, required) => update(id, required)} />`,
    props: [
      {
        name: "customers",
        type: "readonly Customer[]",
        description: "Accounts with contact, status, annual value, ownership and activity.",
      },
      { name: "currency", type: "string", default: '"USD"', description: "Currency used to format annual value." },
      { name: "defaultSelectedId", type: "string", description: "Initially selected account." },
      { name: "onSelect", type: "(id: string) => void", description: "Notifies when an account is selected." },
      {
        name: "onFollowUpChange",
        type: "(id: string, required: boolean) => void",
        description: "Requests a follow-up state update.",
      },
    ],
    attributes: [{ part: "customer-directory-status", attrs: ["data-status"] }],
    agent: {
      actions: ["press", "setValue", "clear"],
      reads: ["label", "value", "placeholder"],
      note: "Search accounts, select an account, and update follow-up.",
    },
    block: {
      group: "CRM & Sales",
      features: ["Searchable accounts", "Contact and activity detail", "Follow-up queue"],
      steps: [
        { ref: "Open Northline", action: "press" },
        { ref: "Mark followed up", action: "press" },
        { ref: "Needs follow-up", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "meeting-planner",
    title: "Meeting Planner",
    description: "Pick an available meeting date and time, review the details, and confirm a booking.",
    primitives: ["button"],
    helpers: ["meeting-planner"],
    parts: ["MeetingPlanner"],
    usage: `<MeetingPlanner title="Product sync" host="Mina Park" duration={30} location="Video call" timezone="UTC+08:00" weeks={weeks} onSchedule={book} />`,
    props: [
      {
        name: "title / host / location / timezone",
        type: "string",
        description: "Meeting identity, host and local time context.",
      },
      { name: "duration", type: "number", description: "Duration in minutes." },
      {
        name: "weeks",
        type: "readonly MeetingWeek[]",
        description: "Calendar dates with available and unavailable slots.",
      },
      {
        name: "onSchedule",
        type: "(selection: MeetingSelection) => unknown",
        description: "Book the selected date and time; return a Promise for pending state.",
      },
      { name: "message", type: "string", description: "Optional booking result." },
    ],
    agent: {
      actions: ["press"],
      reads: ["label", "disabled"],
      note: "Navigate weeks, choose an available time, then book.",
    },
    block: {
      group: "Productivity",
      features: ["Week navigation", "Available time selection", "Booking feedback"],
      steps: [
        { ref: "Next week", action: "press" },
        { ref: "09:00", action: "press" },
        { ref: "Book meeting", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "project-board",
    title: "Project Board",
    description: "Keep a team milestone on track with grouped work, task details, filters and completion.",
    primitives: ["button", "checkbox", "input"],
    helpers: ["project-board", "flip"],
    parts: ["ProjectBoard"],
    usage: `<ProjectBoard title="Studio launch" milestone="December release" tasks={tasks} onStatusChange={changeStatus} onAdd={addTask} />`,
    props: [
      { name: "title / milestone", type: "string", description: "Project and milestone names." },
      {
        name: "tasks",
        type: "readonly ProjectTask[]",
        description: "Tasks with status, priority, assignee and due date.",
      },
      {
        name: "onStatusChange",
        type: "(id: string, status: ProjectTaskStatus) => void",
        description: "Update the supplied task status.",
      },
      { name: "onAdd", type: "(title: string) => void", description: "Enables inline task creation." },
    ],
    agent: {
      actions: ["press", "setChecked", "setValue", "clear"],
      reads: ["label", "checked", "disabled", "value", "placeholder"],
      note: "Filter, select, complete or add tasks.",
    },
    block: {
      group: "Productivity",
      features: ["Work list and progress", "Task details", "Status filters and completion", "Inline task creation"],
      steps: [
        { ref: "View Finalize signup flow", action: "press" },
        { ref: "Mark complete", action: "press" },
        { ref: "New task", action: "setValue", args: ["Review budget"] },
        { ref: "Add task", action: "press" },
      ],
    },
  }),

  freeBlock({
    name: "research-workbench",
    title: "Research Workbench",
    description: "Trace collected findings to their sources, review the evidence, and compile a supported brief.",
    primitives: ["button", "animated-number", "status-glyph"],
    helpers: ["research-workbench"],
    parts: ["ResearchWorkbench"],
    usage: `<ResearchWorkbench question="Why do customers leave?" sources={sources} findings={findings} onSubmit={(brief) => save(brief)} />`,
    props: [
      {
        name: "sources",
        type: "ResearchSource[]",
        description: "Collected references with id, title, optional excerpt, URL and status.",
      },
      {
        name: "findings",
        type: "ResearchFinding[]",
        description: "Findings containing text and the ids of their supporting sources.",
      },
      { name: "question / label", type: "string", description: "Visible heading or accessible name." },
      { name: "value / defaultValue", type: "ResearchReview", description: "Source exclusions and finding verdicts." },
      {
        name: "onValueChange",
        type: "(review: ResearchReview, details) => void",
        description: "Called when review state changes.",
      },
      {
        name: "onSubmit",
        type: "(brief: ResearchBrief, details) => void",
        description: "Receives kept findings with usable sources.",
      },
      { name: "submitLabel", type: "string", default: '"Compile brief"', description: "Name of the submit action." },
    ],
    attributes: [
      { part: "research-workbench", attrs: ["data-submitted", "data-linking"] },
      { part: "research-workbench-source", attrs: ["data-excluded", "data-linked", "data-status"] },
      { part: "research-workbench-finding", attrs: ["data-verdict", "data-unsupported", "data-linked"] },
    ],
    agent: {
      actions: [
        "excludeSource",
        "includeSource",
        "keepFinding",
        "dropFinding",
        "resetFinding",
        "keepSupported",
        "submit",
        "reopen",
      ],
      reads: ["label", "value", "items"],
      note: "Source and finding actions accept an id, a number or matching text. The submit action compiles kept findings with included evidence.",
    },
    block: {
      group: "AI & Agents",
      features: ["Evidence-to-finding links", "Source and finding review", "Compile a supported brief"],
      steps: [
        { ref: "Why do new workspaces churn in their first 30 days?", action: "excludeSource", args: ["pricing"] },
        { ref: "Why do new workspaces churn in their first 30 days?", action: "keepFinding", args: ["keys"] },
        { ref: "Why do new workspaces churn in their first 30 days?", action: "submit" },
      ],
    },
  }),
  freeBlock({
    name: "artifact-review",
    title: "Artifact Review",
    description: "Inspect a generated document's versions, compare changes and approve it against a review checklist.",
    primitives: ["button", "animated-number", "status-glyph"],
    helpers: ["artifact-review"],
    parts: ["ArtifactReview"],
    usage: `<ArtifactReview title="Release notes" versions={versions} checklist={checklist} onDecision={(decision, details) => review(decision, details)} />`,
    props: [
      { name: "title", type: "string", description: "Artifact heading and accessible name." },
      {
        name: "versions",
        type: "ArtifactVersion[]",
        description: "Ordered document versions, each with content blocks.",
      },
      { name: "checklist", type: "ArtifactCheck[]", description: "Review items required for approval." },
      { name: "version / defaultVersion", type: "string", description: "Version displayed for review." },
      {
        name: "onVersionChange",
        type: "(version: string, details) => void",
        description: "Called when selecting a version.",
      },
      { name: "checked / defaultChecked", type: "string[]", description: "IDs of completed checklist items." },
      {
        name: "onCheckedChange",
        type: "(checked: string[], details) => void",
        description: "Called when the checklist changes.",
      },
      {
        name: "onDecision",
        type: "(decision: ArtifactDecision, details: ArtifactDecisionDetails) => void",
        description: "Receives the decision and the version it applies to.",
      },
    ],
    attributes: [
      { part: "artifact-review", attrs: ["data-decision", "data-changes"] },
      { part: "artifact-review-version", attrs: ["aria-pressed"] },
      { part: "artifact-review-check", attrs: ["aria-checked"] },
    ],
    agent: {
      actions: ["selectVersion", "showChanges", "checkItem", "uncheckItem", "approve", "requestChanges", "reopen"],
      reads: ["label", "version", "checked", "items"],
      note: "Select a version, review its checklist, and approve or request changes.",
    },
    block: {
      group: "AI & Agents",
      features: ["Version history", "Inline word-level comparison", "Review progress and decision"],
      steps: [
        { ref: "Offline drafts release notes", action: "selectVersion", args: ["v2"] },
        { ref: "Offline drafts release notes", action: "selectVersion", args: ["v3"] },
        { ref: "Offline drafts release notes", action: "checkItem", args: ["accurate"] },
        { ref: "Offline drafts release notes", action: "checkItem", args: ["limits"] },
        { ref: "Offline drafts release notes", action: "approve" },
      ],
    },
  }),

  freeBlock({
    name: "inbox-triage",
    title: "Inbox Triage",
    description:
      "Work through prioritized messages, preview context, complete a queue or take an item-specific action.",
    primitives: ["animated-number", "avatar", "button", "checkbox", "input", "status-glyph", "toggle"],
    helpers: ["inbox-triage"],
    parts: ["InboxTriage"],
    usage: `<InboxTriage label="Inbox" items={messages} onCompletedChange={(ids) => save(ids)} onAction={(item, action) => perform(item, action)} />`,
    props: [
      {
        name: "items",
        type: "InboxItem[]",
        description: "Messages with sender, subject, body, received date, priority, tags and optional actions.",
      },
      { name: "label", type: "string", default: '"Inbox"', description: "Heading and accessible name." },
      {
        name: "completed / onCompletedChange",
        type: "string[] / (ids, details) => void",
        description: "Controlled completion and callback.",
      },
      {
        name: "active / defaultActive / onActiveChange",
        type: "string | null / callback",
        description: "Control which message is previewed.",
      },
      {
        name: "selected / defaultSelected / onSelectedChange",
        type: "string[] / callback",
        description: "Checked messages for bulk work.",
      },
      {
        name: "filter / defaultFilter / onFilterChange",
        type: "InboxFilter / callback",
        description: "Control the active queue filter.",
      },
      {
        name: "onAction",
        type: "(item: InboxItem, action: InboxAction) => unknown",
        description: "Runs a message action; a Promise keeps it pending.",
      },
      { name: "sort / now / locale", type: "InboxTriageProps", description: "Configure ordering and relative dates." },
    ],
    attributes: [{ part: "inbox-triage", attrs: ["data-view"] }],
    agent: {
      actions: ["press", "setValue", "clear", "toggle", "setPressed", "setChecked", "setAll"],
      reads: ["label", "value", "placeholder", "pressed", "checked", "items", "row"],
      note: "Search and filter the queue, select messages, then complete named messages or invoke supplied actions.",
    },
    block: {
      group: "Productivity",
      features: ["Priority and search filters", "Message preview", "Bulk completion and message actions"],
      steps: [
        { ref: "Search messages", action: "setValue", args: ["contract"] },
        { ref: "Contract redlines for the renewal", action: "press" },
        { ref: "Mark done: Contract redlines for the renewal", action: "press" },
        { ref: "Search messages", action: "clear" },
      ],
    },
  }),
  freeBlock({
    name: "spatial-gallery",
    title: "Spatial Gallery",
    description:
      "Explore a collection in an interactive dimensional deck, switch projection, and shortlist selected artwork.",
    primitives: ["button", "toggle"],
    helpers: ["spatial-gallery"],
    parts: ["SpatialGallery"],
    usage: `<SpatialGallery label="Architectural studies" items={items} defaultProjection="depth" onSelectedChange={(ids) => shortlist(ids)} />`,
    props: [
      {
        name: "items",
        type: "SpatialGalleryItem[]",
        description: "Visuals with title, image or preview render function, description and metadata.",
      },
      { name: "label", type: "string", default: '"Spatial gallery"', description: "Accessible name." },
      { name: "value / defaultValue / onValueChange", type: "string / callback", description: "Active item id." },
      {
        name: "projection / defaultProjection / onProjectionChange",
        type: '"depth" | "flat" / callback',
        description: "Current visual projection.",
      },
      { name: "showProjectionToggle", type: "boolean", default: "true", description: "Show projection controls." },
      {
        name: "selectionMode",
        type: '"none" | "single" | "multiple"',
        default: '"multiple"',
        description: "Shortlist behavior.",
      },
      {
        name: "selected / defaultSelected / onSelectedChange",
        type: "string[] / callback",
        description: "Control selected item IDs.",
      },
      { name: "loop", type: "boolean", description: "Loop navigation." },
    ],
    attributes: [
      { part: "spatial-gallery", attrs: ["data-projection"] },
      { part: "carousel-item", attrs: ["data-active", "data-in-view", "data-orientation"] },
    ],
    agent: {
      actions: ["setPage", "next", "previous", "setPlaying", "play", "pause", "setValue", "setPressed"],
      reads: ["label", "page", "playing", "value", "items", "pressed"],
      note: "Navigate the gallery by page, switch projection or shortlist the active item.",
    },
    block: {
      group: "Motion & Presentation",
      features: ["Perspective and flat projections", "Keyboard, pointer and swipe navigation", "Artwork selection"],
      steps: [
        { ref: "Architectural studies", action: "next" },
        { ref: "Projection", action: "setValue", args: ["flat"] },
      ],
    },
  }),
  freeBlock({
    name: "brand-kit",
    title: "Brand Kit",
    description:
      "Present original marks, a color palette, typography specifications and copyable design tokens in one workspace.",
    primitives: ["button", "tabs", "toggle"],
    helpers: ["brand-kit"],
    parts: ["BrandKit"],
    usage: `<BrandKit name="Kestrel" marks={marks} palette={palette} typography={typefaces} onCopy={(payload) => track(payload)} />`,
    props: [
      {
        name: "name / version / label",
        type: "string",
        description: "Identity name, optional version and accessible label.",
      },
      {
        name: "marks",
        type: "BrandMark[]",
        description: "Mark preview render functions with their SVG source and usage.",
      },
      { name: "palette", type: "BrandColor[]", description: "Named colors, CSS tokens, hex and OKLCH values." },
      { name: "typography", type: "BrandTypeface[]", description: "Typeface specs, weights and scale." },
      {
        name: "section / defaultSection / onSectionChange",
        type: "BrandKitSection / callback",
        description: "Active identity view.",
      },
      {
        name: "surface / defaultSurface / onSurfaceChange",
        type: "BrandSurface / callback",
        description: "Preview polarity.",
      },
      {
        name: "colorFormat / defaultColorFormat / onColorFormatChange",
        type: "BrandColorFormat / callback",
        description: "Color representation.",
      },
      {
        name: "onCopy",
        type: "(payload: BrandCopyPayload) => void",
        description: "Receives copied SVG, color, type or token source.",
      },
    ],
    attributes: [{ part: "brand-kit", attrs: ["data-surface"] }],
    agent: {
      actions: ["setValue", "press", "setPressed"],
      reads: ["label", "value", "items", "pressed"],
      note: "Switch surfaces or sections and copy a named asset or token.",
    },
    block: {
      group: "Motion & Presentation",
      features: [
        "Mark previews on light and dark surfaces",
        "Palette contrast and code formats",
        "Typography and CSS token copying",
      ],
      steps: [
        { ref: "Preview surface", action: "setValue", args: ["dark"] },
        { ref: "Brand kit sections", action: "setValue", args: ["palette"] },
      ],
    },
  }),

  freeBlock({
    name: "activity-heatmap",
    title: "Activity Heatmap",
    description: "Explore daily activity across calendar ranges, isolate peaks, and inspect the events behind a day.",
    primitives: ["animated-number", "button", "select", "tabs", "toggle"],
    helpers: ["activity-heatmap"],
    parts: ["ActivityHeatmap"],
    usage: `<ActivityHeatmap title="Release activity" unit="deployments" data={activityData} defaultPeriod="180d" />`,
    props: [
      {
        name: "data",
        type: "ActivityHeatmapDay[]",
        description: "Daily records with count, optional intensity and detail items.",
      },
      { name: "title", type: "string", default: '"Activity"', description: "Heading and accessible name." },
      { name: "unit / unitSingular", type: "string", description: "Human-readable count unit." },
      {
        name: "periods",
        type: "ActivityHeatmapPeriod[]",
        description: "Selectable ranges, rolling days or explicit start/end dates.",
      },
      {
        name: "period / defaultPeriod / onPeriodChange",
        type: "string / callback",
        description: "Control the current range.",
      },
      {
        name: "selectedDate / defaultSelectedDate / onSelectedDateChange",
        type: "string / callback",
        description: "Inspect a date by ISO key.",
      },
      { name: "weekStartsOn", type: "0 | 1", default: "0", description: "Sunday or Monday week alignment." },
      { name: "showIntensityFilter", type: "boolean", default: "true", description: "Expose intensity filtering." },
    ],
    agent: {
      actions: ["setValue", "toggle", "setPressed", "setOpen", "clear", "setQuery", "press"],
      reads: ["label", "value", "items", "pressed", "open", "disabled"],
      note: "Change the time range, choose intensity or a calendar date, and navigate through days.",
    },
    block: {
      group: "Data & Analytics",
      features: ["Calendar activity grid", "Time range and intensity controls", "Keyboard navigation and day insights"],
      steps: [
        { ref: "Activity period", action: "setValue", args: ["90d"] },
        { ref: "Intensity filter", action: "setValue", args: [["peak"]] },
        { ref: "Previous day", action: "press" },
        { ref: "Jump to peak day", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "metric-explorer",
    title: "Metric Explorer",
    description: "Compare data series, inspect individual points, switch chart modes and review the underlying values.",
    primitives: ["animated-number", "button", "collapsible", "select", "switch", "tabs", "toggle"],
    helpers: ["metric-explorer"],
    parts: ["MetricExplorer"],
    usage: `<MetricExplorer title="Service metrics" metrics={metrics} defaultMetricId="latency" defaultPeriod="14d" />`,
    props: [
      {
        name: "metrics",
        type: "MetricSeries[]",
        description: "Metric definitions with values, baseline, threshold and optional point notes.",
      },
      { name: "title", type: "string", default: '"Metrics"', description: "Heading and accessible name." },
      { name: "periods", type: "MetricPeriod[]", description: "Selectable time windows." },
      {
        name: "metricId / defaultMetricId / onMetricChange",
        type: "string / callback",
        description: "Control the active series.",
      },
      {
        name: "period / defaultPeriod / onPeriodChange",
        type: "string / callback",
        description: "Control the time window.",
      },
      {
        name: "chartMode / defaultChartMode / onChartModeChange",
        type: '"line" | "bar" / callback',
        description: "Control the chart representation.",
      },
      {
        name: "defaultCompareBaseline",
        type: "boolean",
        default: "true",
        description: "Show supplied baseline values.",
      },
      {
        name: "selectedPointId / defaultSelectedPointId / onSelectedPointChange",
        type: "string / callback",
        description: "Control the inspected point.",
      },
    ],
    agent: {
      actions: ["setChecked", "setValue", "toggle", "setPressed", "setOpen", "clear", "setQuery", "press"],
      reads: ["label", "value", "items", "pressed", "open", "checked", "disabled"],
      note: "Select a series, change visualization and compare baseline, navigate points or open the data table.",
    },
    block: {
      group: "Data & Analytics",
      features: [
        "Metric and time range selection",
        "Line/bar visualizations and baseline",
        "Point inspection and accessible data table",
      ],
      steps: [
        { ref: "Metric", action: "setValue", args: ["Error rate"] },
        { ref: "Time period", action: "setValue", args: ["30d"] },
        { ref: "Chart mode", action: "setValue", args: [["bar"]] },
        { ref: "Compare baseline", action: "setChecked", args: [false] },
        { ref: "Previous point", action: "press" },
        { ref: "Data table", action: "setOpen", args: [true] },
      ],
    },
  }),

  freeBlock({
    name: "availability-grid",
    title: "Availability Grid",
    description: "See team capacity over working days, focus on a team or date, and inspect individual availability.",
    primitives: ["animated-number", "avatar", "button", "select", "toggle"],
    helpers: ["availability-grid"],
    parts: ["AvailabilityGrid"],
    usage: `<AvailabilityGrid label="Team availability" people={people} entries={entries} onAction={(cell) => requestTime(cell)} />`,
    props: [
      {
        name: "people",
        type: "AvailabilityPerson[]",
        description: "Team members with name, role, group and optional capacity.",
      },
      {
        name: "entries",
        type: "AvailabilityEntry[]",
        description: "Booked hours, leave and notes by person and ISO date.",
      },
      { name: "label", type: "string", default: '"Availability"', description: "Heading and accessible name." },
      { name: "start / defaultStart / onStartChange", type: "string / callback", description: "First visible day." },
      {
        name: "days / weekends",
        type: "number / boolean",
        description: "Number of visible days and whether weekends are included.",
      },
      {
        name: "today / capacity",
        type: "string / number",
        description: "Current date marker and default available hours per person.",
      },
      { name: "day / defaultDay / onDayChange", type: "string | null / callback", description: "Focused day." },
      {
        name: "group / defaultGroup / onGroupChange",
        type: "string | null / callback",
        description: "Filter by team.",
      },
      {
        name: "availableOnly / defaultAvailableOnly / onAvailableOnlyChange",
        type: "boolean / callback",
        description: "Show people with spare capacity.",
      },
      {
        name: "selected / defaultSelected / onSelectedChange",
        type: "AvailabilitySelection | null / callback",
        description: "Person and date in the details view.",
      },
      {
        name: "actionLabel / onAction",
        type: "string / (cell: AvailabilityCell) => unknown",
        description: "Optional detail action; return a Promise for pending state.",
      },
    ],
    agent: {
      actions: ["press", "setOpen", "setValue", "clear", "setQuery", "setPressed"],
      reads: ["label", "value", "items", "disabled", "open", "pressed"],
      note: "Filter by team or capacity, focus a date and press a named person-day cell for details.",
    },
    block: {
      group: "Productivity",
      features: [
        "Working-day capacity timeline",
        "Team and availability filters",
        "Keyboard navigation and capacity details",
      ],
      steps: [
        { ref: "Wednesday, December 9", action: "setPressed", args: [true] },
        { ref: "Has capacity", action: "setPressed", args: [true] },
        { ref: "Sofia Marín, Thursday, December 10: 8 h free", action: "press" },
      ],
    },
  }),

  freeBlock({
    name: "product-configurator",
    title: "Product Configurator",
    description:
      "Customize a modular product with a live visual preview, compatible options, quantity and a transparent quote.",
    primitives: ["animated-number", "button", "status-glyph"],
    helpers: ["product-configurator"],
    parts: ["ProductConfigurator"],
    usage:
      '<ProductConfigurator name="Modular shelf" basePrice={480} options={options} addOns={addOns} preview={(state) => <ProductArt state={state} />} onAction={addToCart} />',
    props: [
      { name: "name / description / label", type: "string", description: "Product and accessible identity." },
      {
        name: "basePrice / currency / locale",
        type: "number / string",
        description: "Base unit price and formatting.",
      },
      { name: "options", type: "ProductOption[]", description: "Option groups, choices, pricing and compatibility." },
      {
        name: "addOns / discounts / maxQuantity",
        type: "ProductAddOn[] / ProductVolumeDiscount[] / number",
        description: "Optional extras, quantity breaks and maximum per order.",
      },
      {
        name: "preview",
        type: "(state: ProductPreviewState) => JSX.Element",
        description: "Render a live visual from the current configuration.",
      },
      {
        name: "value / defaultValue / onValueChange",
        type: "ProductConfiguration / callback",
        description: "Control product selection and quantity.",
      },
      {
        name: "delivery / actionLabel / actionPendingLabel / actionDoneLabel",
        type: "string",
        description: "Delivery message and primary action labels.",
      },
      {
        name: "onAction",
        type: "(quote: ProductQuote, details: ProductActionDetails) => unknown",
        description: "Receive the configured quote; a Promise exposes pending state.",
      },
    ],
    agent: {
      actions: ["choose", "setAddOn", "setQuantity", "increment", "decrement", "reset", "submit"],
      reads: ["label", "value"],
      note: "Choose a named option and value, set quantity and extras or submit the current quote.",
    },
    block: {
      group: "Commerce",
      features: ["Animated product preview", "Compatible finishes and add-ons", "Quantity, discounts and quote"],
      steps: [
        { ref: "Tessel Shelf", action: "choose", args: ["finish", "walnut"] },
        { ref: "Tessel Shelf", action: "setAddOn", args: ["doors", true] },
        { ref: "Tessel Shelf", action: "setQuantity", args: [2] },
      ],
    },
  }),
  freeBlock({
    name: "study-session",
    title: "Study Session",
    description:
      "Practice recall with tactile flashcard reveals, confidence ratings, relearning and a useful review summary.",
    primitives: ["button"],
    helpers: ["study-session"],
    parts: ["StudySession"],
    usage: '<StudySession label="Learning session" cards={cards} onReview={saveReview} onComplete={showSummary} />',
    props: [
      {
        name: "cards",
        type: "StudyCard[]",
        description: "Prompts, answers, optional context, topic and review interval.",
      },
      { name: "label", type: "string", description: "Heading and accessible name." },
      {
        name: "schedule",
        type: "(card: StudyCard, rating: StudyRating) => number",
        description: "Days until next review.",
      },
      { name: "relearn / relearnGap", type: "number", description: "Number of retries and cards between retries." },
      { name: "onReview / onUndo", type: "(review: StudyReview) => void", description: "Persist or undo a rating." },
      {
        name: "onComplete",
        type: "(summary: StudySummary) => void",
        description: "Review completion or early session end.",
      },
      {
        name: "onRestart",
        type: "(ids: string[], reason: string) => void",
        description: "Receives the new round's cards.",
      },
    ],
    agent: {
      actions: ["press"],
      reads: ["label", "disabled"],
      note: "Reveal the answer, then press the named rating. Undo or end the round when needed.",
    },
    block: {
      group: "Learning",
      features: ["Dimensional card reveal", "Recall ratings and review queue", "Session progress and revisit"],
      steps: [
        { ref: "Show answer", action: "press" },
        { ref: "Knew it", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "reconciliation-desk",
    title: "Reconciliation Desk",
    description:
      "Match cleared transactions to one or more invoices with suggested evidence, exact totals and undoable confirmations.",
    primitives: ["animated-number", "button", "checkbox", "toggle"],
    helpers: ["reconciliation"],
    parts: ["ReconciliationDesk"],
    usage: "<ReconciliationDesk transactions={transactions} invoices={invoices} onConfirm={confirm} onUndo={undo} />",
    props: [
      { name: "transactions", type: "readonly ReconTransaction[]", description: "Cleared ledger lines." },
      { name: "invoices", type: "readonly ReconInvoice[]", description: "Available receivables." },
      {
        name: "matches / defaultMatches / onMatchesChange",
        type: "readonly ReconMatch[] / callback",
        description: "Control confirmed matches.",
      },
      { name: "tolerance", type: "number", description: "Maximum absolute difference permitted." },
      { name: "currency / locale / label", type: "string", description: "Formatting and accessible identity." },
      {
        name: "onConfirm / onUndo",
        type: "(match: ReconMatch) => unknown",
        description: "Request a match or undo; Promise keeps action pending.",
      },
    ],
    agent: {
      actions: ["press", "setValue", "toggle", "setPressed", "setChecked", "setAll"],
      reads: ["label", "value", "checked", "pressed", "items", "disabled"],
      note: "Select a transaction and invoices, confirm a balanced total or undo a named match.",
    },
    block: {
      group: "Finance",
      features: ["Ranked invoice suggestions", "Live amount comparison", "Confirm and undo matched transactions"],
      steps: [
        { ref: "Confirm match", action: "press" },
        { ref: "Show transactions", action: "setValue", args: [["matched"]] },
        { ref: "Northline Studio payment", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "subscription-plans",
    title: "Subscription Plans",
    description: "Compare plans, billing cycles and add-ons before confirming a quote.",
    primitives: ["animated-number", "button", "checkbox", "radio", "toggle"],
    helpers: ["subscription-plans"],
    parts: ["SubscriptionPlans"],
    usage:
      "<SubscriptionPlans plans={plans} features={features} addOns={addOns} current={subscription} onConfirm={reviewQuote} />",
    props: [
      {
        name: "plans / features",
        type: "SubscriptionPlan[] / PlanFeature[]",
        description: "Plan costs and feature descriptions.",
      },
      { name: "addOns", type: "readonly PlanAddOn[]", description: "Optional additions with plan availability." },
      {
        name: "current",
        type: "PlanSelection",
        description: "Current subscription; confirming unchanged plan is disabled.",
      },
      {
        name: "value / defaultValue / onValueChange",
        type: "PlanSelection / callback",
        description: "Control proposed selection.",
      },
      {
        name: "onConfirm",
        type: "(quote: PlanQuote) => unknown",
        description: "Receives the reviewed quote; no payment is taken.",
      },
      {
        name: "terms / message / label / currency / locale",
        type: "string",
        description: "Clear billing terms, result message and formatting.",
      },
    ],
    agent: {
      actions: ["setValue", "toggle", "setPressed", "setChecked", "setAll", "press"],
      reads: ["label", "value", "items", "pressed", "checked", "disabled"],
      note: "Select the plan and cycle, adjust available add-ons and confirm the quote.",
    },
    block: {
      group: "Finance",
      features: ["Monthly and annual comparison", "Feature matrix", "Add-ons and transparent review quote"],
      steps: [
        { ref: "Plan", action: "setValue", args: ["team"] },
        { ref: "Billing cycle", action: "setValue", args: [["annual"]] },
        { ref: "Extra storage", action: "setChecked", args: [true] },
        { ref: "Confirm plan", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "setup-checklist",
    title: "Setup Checklist",
    description: "Guide workspace setup with editable steps, live progress and an explicit, resumable completion flow.",
    primitives: ["animated-number", "button", "input", "radio", "select", "switch"],
    helpers: ["setup-checklist"],
    parts: ["SetupChecklist"],
    usage: '<SetupChecklist title="Workspace setup" steps={steps} onStepSave={saveStep} onComplete={finish} />',
    props: [
      { name: "title / completeLabel", type: "string", description: "Heading and completion label." },
      { name: "steps", type: "SetupStep[]", description: "Ordered steps, editable fields, initial values and status." },
      {
        name: "activeStepId / defaultActiveStepId / onActiveStepChange",
        type: "string / callback",
        description: "Control active step.",
      },
      { name: "completed / defaultCompleted", type: "boolean", description: "Control completion state." },
      {
        name: "onStepSave",
        type: "(id: string, values: SetupValues, state) => unknown",
        description: "Save fields; Promise supports pending.",
      },
      {
        name: "onStepSkip / onStepReopen",
        type: "(id: string, state) => void",
        description: "Skip optional steps or re-open saved steps.",
      },
      {
        name: "onComplete",
        type: "(payload: SetupChecklistCompletion) => unknown",
        description: "Receive confirmed values and completed or skipped IDs.",
      },
    ],
    agent: {
      actions: ["press", "setValue", "setChecked", "clear", "setOpen", "setQuery"],
      reads: ["label", "value", "items", "checked", "disabled", "open"],
      note: "Review or reopen steps, set fields, save and continue, and finish when required steps are complete.",
    },
    block: {
      group: "Administration",
      features: ["Resume and edit steps", "Validated fields and optional skips", "Progress and completion payload"],
      steps: [
        { ref: "Join policy", action: "setValue", args: ["domain"] },
        { ref: "Save and continue", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "tilt-card",
    title: "Tilt Card",
    description: "Inspect a layered artwork plane from bounded perspective angles.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["tilt-card"],
    parts: ["TiltCard"],
    usage: `<TiltCard artwork={() => <svg />} />`,
    props: [
      { name: "label", type: "string", description: "Accessible region name." },
      {
        name: "artwork",
        type: "() => JSX.Element",
        description: "Presentational artwork rendered on the foreground plane.",
      },
    ],
    agent: { actions: ["press"], reads: ["label", "disabled"] },
    block: {
      group: "Motion & Presentation",
      features: ["Pointer-driven perspective", "Layered artwork planes", "Keyboard angle presets"],
      steps: [{ ref: "Inspect right", action: "press" }],
    },
  }),
  freeBlock({
    name: "morph-card",
    title: "Morph Card",
    description: "Expand editorial cards into focused details with shared-element motion.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["flip"],
    parts: ["MorphCard"],
    usage: `<MorphCard items={items} />`,
    props: [
      { name: "label", type: "string", description: "Accessible region name." },
      {
        name: "items",
        type: "readonly MorphCardItem[]",
        description: "Stable ids, titles, concise descriptions and artwork render functions.",
      },
    ],
    agent: { actions: ["press"], reads: ["label", "disabled"] },
    block: {
      group: "Motion & Presentation",
      features: ["Responsive editorial grid", "Shared-element expansion", "Escape and focus restoration"],
      steps: [{ ref: "Open Orbit", action: "press" }],
    },
    keyboard: [["Escape", "Return to the grid and restore focus."]],
  }),
  freeBlock({
    name: "flip-card",
    title: "Flip Card",
    description: "Turn a two-sided specimen plate around either axis.",
    category: "Motion",
    primitives: ["button"],
    helpers: [],
    parts: ["FlipCard"],
    usage: `<FlipCard front={() => <strong>Disc</strong>} back={() => <strong>112 mm</strong>} />`,
    props: [
      { name: "label", type: "string", description: "Accessible region name." },
      { name: "front / back", type: "() => JSX.Element", description: "Presentational content for each face." },
    ],
    agent: { actions: ["press"], reads: ["label", "disabled"] },
    block: {
      group: "Motion & Presentation",
      features: ["Horizontal and vertical axes", "Front and back plate", "Reduced-motion crossfade"],
      steps: [
        { ref: "Vertical", action: "press" },
        { ref: "Flip plate", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "tactile-carousel",
    title: "Tactile Carousel",
    description: "Page through recessed geometric slides with native swipe and loop controls.",
    category: "Motion",
    primitives: ["button", "toggle"],
    helpers: ["tactile-carousel"],
    parts: ["TactileCarousel"],
    usage: `<TactileCarousel items={items} />`,
    props: [
      { name: "label", type: "string", description: "Accessible region name." },
      {
        name: "items",
        type: "readonly TactileCarouselItem[]",
        description: "Stable ids, titles, concise descriptions and artwork render functions.",
      },
    ],
    agent: {
      actions: ["setPage", "next", "previous", "setPlaying", "play", "pause", "setPressed"],
      reads: ["label", "page", "playing", "pressed"],
    },
    block: {
      group: "Motion & Presentation",
      features: ["Native swipe and keyboard paging", "Gliding dot indicators", "Optional looping"],
      steps: [
        { ref: "Form sequence", action: "next" },
        { ref: "Loop slides", action: "setPressed", args: [false] },
      ],
    },
    keyboard: [
      ["ArrowLeft / ArrowRight", "Page through slides."],
      ["Home / End", "Select first or last slide."],
    ],
  }),
  freeBlock({
    name: "scroll-reveal",
    title: "Scroll Reveal",
    description:
      "Reveal an editorial grid as it enters a contained scroll viewport, with adjustable direction and motion style.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["scroll-reveal"],
    parts: ["ScrollReveal"],
    usage: '<ScrollReveal chapters={chapters} defaultEffect="rise" defaultDirection="up" />',
    props: [
      {
        name: "chapters",
        type: "ScrollRevealChapter[]",
        description: "Chapters of cards with original artwork or preview functions.",
      },
      { name: "label", type: "string", description: "Accessible region name." },
      { name: "value / defaultValue / onValueChange", type: "string / callback", description: "Active chapter." },
      {
        name: "effect / defaultEffect / onEffectChange",
        type: "ScrollRevealEffect / callback",
        description: "Reveal motion.",
      },
      {
        name: "direction / defaultDirection / onDirectionChange",
        type: "ScrollRevealDirection / callback",
        description: "Reveal direction.",
      },
      { name: "showControls", type: "boolean", description: "Show demo navigation controls." },
    ],
    agent: {
      actions: ["press", "setValue"],
      reads: ["label", "value", "items"],
      note: "Navigate a chapter, pick a reveal style and replay the visual entrance.",
    },
    block: {
      group: "Motion & Presentation",
      features: ["View-timeline reveal", "Selectable motion and direction", "Replay and readable fallback"],
      steps: [
        { ref: "Reveal chapter", action: "setValue", args: ["rhythm"] },
        { ref: "Reveal effect", action: "setValue", args: ["scale"] },
        { ref: "Replay chapter", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "scroll-scene",
    title: "Scroll Scene",
    description:
      "Create a scroll-linked presentation with sticky artwork, layered depth and navigable narrative chapters.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["scroll-scene"],
    parts: ["ScrollScene", "scrollSceneArtwork"],
    usage: '<ScrollScene steps={steps} depth="layered" height="32rem" />',
    props: [
      { name: "steps", type: "ScrollSceneStep[]", description: "Narrative chapters with artwork and metadata." },
      { name: "label", type: "string", description: "Accessible name." },
      {
        name: "value / defaultValue / onValueChange",
        type: "string / callback",
        description: "Requested and observed chapter.",
      },
      { name: "depth", type: '"layered" | "flat"', description: "Layered depth or flat crossfade." },
      { name: "height", type: "string", description: "Bounded scroll area height as CSS length." },
      { name: "showNavigation", type: "boolean", description: "Show chapter and previous/next controls." },
    ],
    agent: {
      actions: ["setValue", "press"],
      reads: ["label", "value", "items", "disabled"],
      note: "Select a chapter or move forward through the scroll-linked scene.",
    },
    block: {
      group: "Motion & Presentation",
      features: ["Scroll-linked scene transition", "Sticky visual planes", "Accessible chapter navigation"],
      steps: [
        { ref: "Chapters", action: "setValue", args: ["orbit"] },
        { ref: "Next chapter", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "kinetic-headline",
    title: "Kinetic Headline",
    description:
      "Present expressive headlines with masked word or line reveals, hinged transitions and optional autoplay.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["kinetic-headline"],
    parts: ["KineticHeadline"],
    usage: '<KineticHeadline lead="Made to" phrases={phrases} defaultEffect="rise" showEffectControl />',
    props: [
      { name: "phrases", type: "KineticPhrase[]", description: "Headline phrases with stable IDs." },
      { name: "lead / label", type: "string", description: "Static leading words and accessible name." },
      { name: "as", type: '"h1" | "h2" | "h3" | "p"', description: "Heading element." },
      {
        name: "value / defaultValue / onValueChange",
        type: "string / callback",
        description: "Control active phrase.",
      },
      {
        name: "effect / defaultEffect / onEffectChange",
        type: "KineticEffect / callback",
        description: "Control reveal effect.",
      },
      { name: "split", type: "KineticSplit", description: "Word or line staggering." },
      {
        name: "loop / reveal / showControls / showEffectControl",
        type: "boolean",
        description: "Navigation and reveal options.",
      },
      { name: "interval", type: "number", description: "Opt-in autoplay interval in milliseconds." },
      { name: "align", type: '"start" | "center"', description: "Text alignment." },
    ],
    agent: {
      actions: ["next", "previous", "setValue", "setEffect", "replay", "play", "pause"],
      reads: ["label", "value", "items"],
      note: "Navigate or replay the headline and choose the motion effect.",
    },
    block: {
      group: "Motion & Presentation",
      features: ["Masked word and line reveals", "Rise, flip and fade effects", "Accessible phrase navigation"],
      steps: [
        { ref: "Editorial headline", action: "next" },
        { ref: "Editorial headline", action: "setEffect", args: ["flip"] },
        { ref: "Editorial headline", action: "setValue", args: ["motion"] },
      ],
    },
  }),
  freeBlock({
    name: "card-stack",
    title: "Card Stack",
    category: "Motion",
    description: "Browse a layered deck by swiping a card, using the arrow buttons or selecting a card directly.",
    primitives: ["button"],
    helpers: ["card-stack"],
    parts: ["CardStack"],
    usage: '<CardStack label="Section studies" items={cards} />',
    props: [
      {
        name: "items",
        type: "readonly CardStackItem[]",
        description: "Cards with stable IDs, titles, descriptions, optional references and artwork renderers.",
      },
      {
        name: "label",
        type: "string",
        default: '"Card stack"',
        description: "Visible title and accessible carousel name.",
      },
      {
        name: "onIndexChange",
        type: "(index: number) => void",
        description: "Receives the zero-based index after navigation.",
      },
    ],
    attributes: [
      { part: "card-stack", attrs: ["aria-roledescription"] },
      { part: "button", attrs: ["data-deck-dot", "aria-current"] },
    ],
    agent: { actions: ["press"], reads: ["label", "disabled"] },
    keyboard: [
      ["Left / Right", "Go to the previous or next card."],
      ["Home / End", "Go to the first or last card."],
      ["Enter / Space", "Activate the focused navigation button."],
    ],
    block: {
      group: "Motion & Presentation",
      features: ["Swipe navigation", "Layered artwork", "Direct card selection"],
      steps: [
        { ref: "Next card", action: "press" },
        { ref: "Card 3: Rectangular tube", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "morph-tray",
    title: "Morph Tray",
    category: "Motion",
    description: "Move between nested action panels and return to the root with a confirmation message.",
    primitives: ["button"],
    helpers: ["morph-tray"],
    parts: ["MorphTray"],
    usage: "<MorphTray views={views} onComplete={applyAction} />",
    props: [
      {
        name: "views",
        type: "MorphTrayView[]",
        description: "Views with IDs and titles. Link rows to another view or supply a confirmation action.",
      },
      { name: "view", type: "string", description: "Controlled current view ID." },
      {
        name: "defaultView",
        type: "string",
        description: "Initial view ID. Defaults to the menu view or the first view.",
      },
      { name: "onViewChange", type: "(id: string) => void", description: "Receives navigation requests." },
      {
        name: "onComplete",
        type: "(actionId: string, detail?: string) => void",
        description: "Receives the confirmed action and its optional detail.",
      },
    ],
    attributes: [
      { part: "morph-tray", attrs: ["data-state"] },
      { part: "button", attrs: ["data-sd-tray-back", "data-sd-tray-row", "data-sd-tray-confirm"] },
    ],
    agent: { actions: ["press"], reads: ["label", "disabled"] },
    keyboard: [
      ["Enter / Space", "Open a row or confirm an action."],
      ["Escape", "Return to the parent view."],
    ],
    block: {
      group: "Motion & Presentation",
      features: ["Nested action panels", "Back navigation", "Confirmation announcements"],
      steps: [
        { ref: "Workspace access", action: "press" },
        { ref: "Editor", action: "press" },
        { ref: "Apply editor role", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "focus-grid",
    title: "Focus Grid",
    category: "Motion",
    description: "Trace a focus frame around specimen tiles and select one to pin its details.",
    primitives: ["toggle"],
    helpers: ["focus-grid"],
    parts: ["FocusGrid"],
    usage: '<FocusGrid title="Mineral specimens" items={specimens} />',
    props: [
      {
        name: "items",
        type: "readonly FocusGridItem[]",
        description: "Specimens with an ID, label, code, metric, unit and summary.",
      },
      {
        name: "title",
        type: "string",
        default: '"Specimens"',
        description: "Visible heading and accessible grid section name.",
      },
      { name: "value", type: "string | null", description: "Controlled pinned ID. Use null to clear it." },
      { name: "defaultValue", type: "string", description: "Initially pinned specimen ID." },
      {
        name: "onValueChange",
        type: "(id: string | null) => void",
        description: "Reports the selected specimen or a cleared selection.",
      },
    ],
    attributes: [{ part: "toggle", attrs: ["data-sd-focus-tile", "data-sd-focus-active", "aria-pressed"] }],
    agent: { actions: ["setPressed"], reads: ["label", "pressed"] },
    keyboard: [
      ["Tab", "Focus a specimen tile."],
      ["Enter / Space", "Pin or release the focused specimen."],
    ],
    block: {
      group: "Motion & Presentation",
      features: ["Pointer and keyboard tracking", "Pinned selection", "Live specimen details"],
      steps: [{ ref: "Pyrite", action: "setPressed", args: [true] }],
    },
  }),
  freeBlock({
    name: "connection-beam",
    title: "Connection Beam",
    category: "Motion",
    description: "Trace a signal from a source through a hub to a target, with reversible flow and playback controls.",
    primitives: ["button"],
    helpers: ["connection-beam"],
    parts: ["ConnectionBeam"],
    usage: "<ConnectionBeam sources={sources} hub={hub} targets={targets} />",
    props: [
      { name: "sources", type: "readonly ConnectionNode[]", description: "Source nodes with IDs and labels." },
      { name: "hub", type: "ConnectionNode", description: "Shared routing node." },
      { name: "targets", type: "readonly ConnectionNode[]", description: "Destination nodes with IDs and labels." },
      {
        name: "label",
        type: "string",
        default: '"Signal routing"',
        description: "Visible heading and accessible diagram name.",
      },
    ],
    attributes: [
      { part: "connection-beam", attrs: ["data-direction", "data-paused"] },
      { part: "button", attrs: ["data-sd-beam-node", "aria-pressed"] },
    ],
    agent: { actions: ["press"], reads: ["label"] },
    keyboard: [
      ["Tab", "Focus a control or select a route endpoint."],
      ["Enter / Space", "Select a direction or endpoint, or toggle playback."],
    ],
    block: {
      group: "Motion & Presentation",
      features: ["Selectable signal routes", "Forward and reverse flow", "Pausable playback"],
      steps: [
        { ref: "Webhook", action: "press" },
        { ref: "Audit", action: "press" },
        { ref: "Reverse", action: "press" },
        { ref: "Pause", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "rolling-text",
    title: "Rolling Text",
    description: "Roll individual graphemes through clipped vertical windows, with replay and phrase navigation.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["rolling-text"],
    parts: ["RollingText"],
    usage: '<RollingText phrases={["Make it clear.", "Make it move."]} />',
    props: [
      { name: "phrases", type: "readonly string[]", description: "Phrases to cycle through." },
      { name: "label", type: "string", description: "Title and accessible group name." },
    ],
    agent: { actions: ["press"], reads: ["label", "value"] },
    block: {
      group: "Motion & Presentation",
      features: ["Grapheme-safe slot rolls", "Staggered phrase changes", "Hover and replay"],
      steps: [
        { ref: "Replay", action: "press" },
        { ref: "Next phrase", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "text-scramble",
    title: "Text Scramble",
    description: "Resolve a readout from deterministic intermediate glyphs to its final text, one character at a time.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["text-scramble"],
    parts: ["TextScramble"],
    usage: '<TextScramble phrases={["SIGNAL FOUND", "LINK ACTIVE"]} />',
    props: [
      { name: "phrases", type: "readonly string[]", description: "Readouts to cycle through." },
      { name: "label", type: "string", description: "Title and accessible group name." },
    ],
    agent: { actions: ["press"], reads: ["label", "value"] },
    block: {
      group: "Motion & Presentation",
      features: ["Deterministic glyph sequence", "Staggered resolution", "Accessible live text"],
      steps: [
        { ref: "Replay", action: "press" },
        { ref: "Next phrase", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "text-morph",
    title: "Text Morph",
    description: "Glide shared characters into their new positions as unique characters enter and leave.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["text-morph", "flip"],
    parts: ["TextMorph"],
    usage: '<TextMorph phrases={["Design", "Signed", "Signal"]} />',
    props: [
      { name: "phrases", type: "readonly string[]", description: "Related phrases with shared characters." },
      { name: "label", type: "string", description: "Title and accessible group name." },
    ],
    agent: { actions: ["press"], reads: ["label", "value"] },
    block: {
      group: "Motion & Presentation",
      features: ["Stable shared character keys", "Interruptible position transitions", "Phrase choices"],
      steps: [{ ref: "Signed", action: "press" }],
    },
  }),
  freeBlock({
    name: "trip-itinerary",
    title: "Trip Itinerary",
    description:
      "Build a multi-day schedule with activity details, editable travel plans, and in-context day navigation.",
    primitives: ["button", "input", "select", "tabs", "toggle"],
    helpers: ["trip-itinerary", "flip"],
    parts: ["TripItinerary"],
    usage: '<TripItinerary title="Weekend on the coast" defaultDays={days} onDaysChange={saveItinerary} />',
    props: [
      { name: "title / location / dateRange / label", type: "string", description: "Trip identity and date span." },
      {
        name: "days / defaultDays / onDaysChange",
        type: "readonly TripDay[] / callback",
        description: "Control editable itinerary.",
      },
      { name: "dayId / defaultDayId / onDayChange", type: "string / callback", description: "Active day." },
      {
        name: "selectedActivityId / defaultSelectedActivityId / onSelectActivity",
        type: "string | null / callback",
        description: "Selected activity.",
      },
      {
        name: "onReorderActivity / onAddActivity / onRemoveActivity",
        type: "callback",
        description: "Activity editing notifications.",
      },
      { name: "allowAdd / allowReorder", type: "boolean", description: "Enable itinerary editing controls." },
    ],
    agent: {
      actions: ["press", "setValue", "clear", "setOpen", "setQuery", "setPressed"],
      reads: ["label", "value", "items", "pressed", "disabled", "open"],
      note: "Choose a day and stop, edit its confirmation status or add a named activity.",
    },
    block: {
      group: "Travel",
      features: ["Multi-day itinerary", "Reorder and move activities", "Add and inspect activities"],
      steps: [
        { ref: "Trip days", action: "setValue", args: ["studio"] },
        { ref: "Select Glasshouse garden", action: "press" },
        { ref: "Confirm Glasshouse garden", action: "setPressed", args: [true] },
        { ref: "New activity", action: "setValue", args: ["Sunset lookout"] },
        { ref: "Add stop", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "place-explorer",
    title: "Place Explorer",
    description:
      "Discover places with indexed map pins, category and text filters, and a synchronized saved shortlist.",
    primitives: ["button", "input", "toggle"],
    helpers: ["place-explorer", "flip"],
    parts: ["PlaceExplorer"],
    usage: '<PlaceExplorer title="Explore the harbor" places={places} onSavedChange={savePlaces} />',
    props: [
      { name: "title / region / label", type: "string", description: "Heading and map region identity." },
      { name: "places", type: "readonly PlaceItem[]", description: "Places and normalized map coordinates." },
      { name: "categories", type: "readonly string[]", description: "Optional ordered categories." },
      {
        name: "activeId / defaultActiveId / onActiveChange",
        type: "string | null / callback",
        description: "Selected location.",
      },
      {
        name: "savedIds / defaultSavedIds / onSavedChange",
        type: "readonly string[] / callback",
        description: "Saved shortlist.",
      },
      {
        name: "category / defaultCategory / onCategoryChange",
        type: "string / callback",
        description: "Category filter.",
      },
      { name: "query / defaultQuery / onQueryChange", type: "string / callback", description: "Search." },
      {
        name: "savedOnly / defaultSavedOnly / onSavedOnlyChange",
        type: "boolean / callback",
        description: "Saved-only filter.",
      },
      {
        name: "renderMap",
        type: "(context: PlaceExplorerMapContext) => JSX.Element",
        description: "Optional map artwork render function.",
      },
      {
        name: "actionLabel / onPlaceAction",
        type: "string / callback",
        description: "Optional selected-place action.",
      },
    ],
    agent: {
      actions: ["press", "setValue", "clear", "setPressed"],
      reads: ["label", "value", "pressed", "items", "disabled"],
      note: "Filter places, select a named pin, save a location and show the saved list.",
    },
    block: {
      group: "Travel",
      features: ["Schematic map and list synchronization", "Search and categories", "Saved places and detail actions"],
      steps: [
        { ref: "Place categories > Dining", action: "setPressed", args: [true] },
        { ref: "Map pin: Courtyard café", action: "press" },
        { ref: "Save selected place: Courtyard café", action: "setPressed", args: [true] },
        { ref: "Saved places", action: "setPressed", args: [true] },
      ],
    },
  }),
  freeBlock({
    name: "media-queue",
    title: "Media Queue",
    description: "Explore a playback queue with waveform seeking, transport controls, and editable track order.",
    primitives: ["button", "slider"],
    helpers: ["media-queue", "flip"],
    parts: ["MediaQueue"],
    usage:
      '<MediaQueue label="Listening session" tracks={tracks} onPlayingChange={setPlaying} onCurrentTimeChange={seek} />',
    props: [
      {
        name: "tracks",
        type: "readonly MediaTrack[]",
        description: "Track metadata, duration, waveform and optional artwork factory.",
      },
      { name: "label", type: "string", description: "Accessible name." },
      {
        name: "activeTrackId / defaultActiveTrackId / onActiveTrackChange",
        type: "string | null / callback",
        description: "Active track.",
      },
      {
        name: "playing / defaultPlaying / onPlayingChange",
        type: "boolean / callback",
        description: "Playback control state.",
      },
      {
        name: "currentTime / defaultCurrentTime / onCurrentTimeChange",
        type: "number / callback",
        description: "Playback position in seconds.",
      },
      { name: "order / defaultOrder / onOrderChange", type: "string[] / callback", description: "Queue order." },
      { name: "loop / defaultLoop / onLoopChange", type: "boolean / callback", description: "Loop playback." },
      {
        name: "editable / waveformBars / controller",
        type: "boolean / number / MediaQueueController",
        description: "Editing, waveform resolution and imperative control.",
      },
    ],
    agent: {
      actions: [
        "play",
        "pause",
        "togglePlay",
        "next",
        "previous",
        "seek",
        "selectTrack",
        "moveTrack",
        "removeTrack",
        "restoreTracks",
        "setLoop",
      ],
      reads: ["label", "activeTrackId", "playing", "currentTime", "order", "loop", "items"],
      note: "Control playback, seek, select and reorder tracks or restore the queue.",
    },
    block: {
      group: "Media",
      features: ["Waveform seeking and transport", "Queue selection and reordering", "Playback state callbacks"],
      steps: [
        { ref: "Listening session", action: "next" },
        { ref: "Listening session", action: "seek", args: [60] },
        { ref: "Listening session", action: "moveTrack", args: ["Quiet Circuit", 1] },
        { ref: "Listening session", action: "play" },
      ],
    },
  }),
  freeBlock({
    name: "permission-matrix",
    title: "Permission Matrix",
    description:
      "Compare roles against permission groups, stage changes locally, and explicitly review or discard the diff.",
    primitives: ["button", "input", "toggle", "animated-number"],
    helpers: ["permission-matrix"],
    parts: ["PermissionMatrix"],
    usage:
      "<PermissionMatrix roles={roles} permissions={permissions} defaultGrants={grants} onApply={reviewChanges} />",
    props: [
      { name: "title / applyLabel", type: "string", description: "Heading and apply action label." },
      {
        name: "roles / permissions",
        type: "PermissionRole[] / PermissionItem[]",
        description: "Role columns and grouped permission rows.",
      },
      { name: "grants / defaultGrants", type: "PermissionGrants", description: "Baseline assignments." },
      { name: "defaultGroup", type: "string | null", description: "Initial permission grouping." },
      {
        name: "onStageChange / onDiscard",
        type: "(changes: PermissionChange[]) => void",
        description: "Observe staged or discarded changes.",
      },
      {
        name: "onApply",
        type: "(payload: PermissionApplyPayload) => unknown",
        description: "Receive the reviewed diff; no permission system included.",
      },
    ],
    agent: {
      actions: ["setValue", "clear", "setPressed", "press"],
      reads: ["label", "value", "placeholder", "pressed", "disabled"],
      note: "Search permissions, stage a named role permission, review the diff and apply or discard.",
    },
    block: {
      group: "Administration",
      features: ["Grouped role and permission grid", "Search and filter", "Explicit staged change review"],
      steps: [
        { ref: "Reviewer: Edit projects", action: "setPressed", args: [true] },
        { ref: "Review changes", action: "setPressed", args: [true] },
        { ref: "Apply changes", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "order-tracker",
    title: "Order Tracker",
    description: "Track multiple parcels through delivery checkpoints, inspect individual items and request an update.",
    primitives: ["button", "toggle"],
    helpers: ["order-tracker"],
    parts: ["OrderTracker"],
    usage: '<OrderTracker orderNumber="#4816" placed="4 Dec" shipments={shipments} onRequestUpdate={requestUpdate} />',
    props: [
      { name: "orderNumber / placed", type: "string", description: "Order identity and placed date." },
      {
        name: "shipments",
        type: "OrderShipment[]",
        description: "Parcels, checkpoints, order items and delivery state.",
      },
      {
        name: "shipmentId / defaultShipmentId / onShipmentChange",
        type: "string / callback",
        description: "Active parcel.",
      },
      { name: "itemId / defaultItemId / onItemChange", type: "string / callback", description: "Selected item." },
      {
        name: "onRequestUpdate",
        type: "(shipment: OrderShipment) => unknown",
        description: "Request a delivery update; may return a message or Promise.",
      },
      { name: "requestLabel", type: "string", description: "Primary update action label." },
    ],
    agent: {
      actions: ["setPressed", "press"],
      reads: ["label", "pressed"],
      note: "Select a parcel, inspect an item, and request an update through the supplied callback.",
    },
    block: {
      group: "Commerce",
      features: ["Parcel and checkpoint progress", "Item-level detail", "Delivery update callback"],
      steps: [
        { ref: "Parcel 2", action: "setPressed", args: [true] },
        { ref: "View item: Grid notebook", action: "setPressed", args: [true] },
        { ref: "Request delivery update", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "voice-session",
    title: "Voice Session",
    description: "Talk to a voice agent with live state, captions, barge-in, a transcript and call controls.",
    primitives: ["voice-visualizer", "conversation", "button", "toggle", "input"],
    helpers: ["voice-session"],
    parts: ["VoiceSession"],
    usage:
      '<VoiceSession title="Harbor Dental" greeting="Hi, how can I help?" respond={(said) => agent.reply(said)} />',
    props: [
      { name: "title", type: "string", description: "The agent's name: heading and transcript speaker." },
      { name: "greeting", type: "string", description: "First line once connected." },
      {
        name: "respond",
        type: "(utterance: string, turns: VoiceTurn[]) => string | Promise<string>",
        description: "Produces the agent's reply.",
      },
      {
        name: "connect",
        type: "() => void | Promise<void>",
        description: "Connects the call; speech said meanwhile is buffered.",
      },
      {
        name: "suggestions",
        type: "string[]",
        description: "Things the person can say during a call. Disabled while the microphone is off.",
      },
      { name: "defaultTranscriptOpen", type: "boolean", description: "Open the transcript to start." },
      { name: "onStart / onEnd", type: "() => void / (turns: VoiceTurn[]) => void", description: "Call lifecycle." },
    ],
    agent: {
      actions: ["press", "setPressed", "setValue", "clear"],
      reads: ["label", "pressed", "value", "disabled"],
      note: "Press Start call, then press a line under Say (or type in Message and press Send message). Speaking again interrupts the agent.",
    },
    block: {
      group: "AI & Agents",
      features: [
        "Agent state visualizer",
        "Live captions and barge-in",
        "Transcript with typed fallback",
        "Mute and end call",
      ],
      steps: [
        { ref: "Start call", action: "press" },
        { ref: "Move my cleaning to Friday", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "agent-composer",
    title: "Agent Composer",
    description: "Compose an agent request with mentions, attachments and model settings.",
    primitives: ["token-input", "file-input", "model-selector", "effort-selector", "status-indicator", "button"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["AgentComposer"],
    usage: "<AgentComposer onSend={runAgent} />",
    props: [
      { name: "initialPrompt", type: "TokenInputValue", description: "Initial prompt text and mention tokens." },
      {
        name: "onSend",
        type: "(request: AgentRequest, signal: AbortSignal) => Promise<string>",
        description: "Runs the composed request and resolves with the reply.",
      },
    ],
    agent: {
      actions: [
        "setValue",
        "insert",
        "removeToken",
        "addFiles",
        "removeFile",
        "clear",
        "open",
        "setOpen",
        "setQuery",
        "press",
      ],
      reads: ["label", "value", "open", "disabled"],
      note: "Select a model and effort level, edit the prompt or attachments, and press Send request.",
    },
    block: {
      group: "AI & Agents",
      features: ["Mention tokens", "File attachments", "Model and effort selection", "Run, stop, and retry"],
      steps: [
        { ref: "Model", action: "setValue", args: ["deep"] },
        { ref: "Effort", action: "setValue", args: ["deep"] },
        { ref: "Send request", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "execution-inspector",
    title: "Execution Inspector",
    description: "Inspect a run's nested waterfall trace, step metadata, and human approval or recovery actions.",
    primitives: ["waterfall", "status-indicator", "button"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["ExecutionInspector"],
    usage: "<ExecutionInspector onDecision={handleDecision} onRetry={retryRun} />",
    props: [
      {
        name: "onDecision",
        type: '(decision: "approved" | "rejected") => void',
        description: "Called when the pending run is approved or rejected.",
      },
      { name: "onRetry", type: "() => void", description: "Called when a rejected run is retried." },
    ],
    agent: {
      actions: ["setValue", "setExpanded", "expand", "collapse", "expandAll", "collapseAll", "press"],
      reads: ["label", "value", "disabled"],
      note: "Inspect spans in Execution trace; Approve run is protected by data-agent-confirm.",
    },
    block: {
      group: "AI & Agents",
      features: ["Nested execution trace", "Step details", "Human approval", "Run recovery"],
      steps: [
        { ref: "Execution trace", action: "setValue", args: ["retrieve"] },
        { ref: "Execution trace", action: "setValue", args: ["review"] },
        { ref: "Reject run", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "agent-workspace",
    title: "Agent Workspace",
    description: "Browse project files, preview code and converse with an agent.",
    primitives: ["resizable", "tree", "textarea", "button", "status-indicator", "tabs"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["AgentWorkspace"],
    usage: "<AgentWorkspace onSend={(message, file) => reply(message, file)} />",
    props: [
      {
        name: "onSend",
        type: "(message: string, file: string) => string",
        description: "Produces a reply given the user message and active file context.",
      },
    ],
    agent: {
      actions: [
        "setLayout",
        "collapse",
        "expand",
        "setExpanded",
        "expandAll",
        "collapseAll",
        "setValue",
        "setChecked",
        "clear",
        "press",
      ],
      reads: ["label", "value", "disabled"],
      note: "Select a file in Project files, type in Message, and press Send message.",
    },
    block: {
      group: "Developer Tools",
      features: ["File navigator", "Resizable panes", "File context", "Message composer"],
      steps: [
        { ref: "Project files", action: "setValue", args: ["notes.md"] },
        { ref: "Message", action: "setValue", args: ["Summarize these notes."] },
        { ref: "Send message", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "approval-inbox",
    title: "Approval Inbox",
    description: "Filter and review pending agent requests with consequences before approving or rejecting.",
    primitives: ["button", "input", "select", "status-indicator"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["ApprovalInbox"],
    usage: "<ApprovalInbox initialRequests={requests} onDecision={recordDecision} />",
    props: [
      { name: "initialRequests", type: "Request[]", description: "Approval queue items." },
      {
        name: "onDecision",
        type: '(id: string, decision: "approved" | "rejected") => void',
        description: "Called when a request is approved or rejected.",
      },
    ],
    agent: {
      actions: ["setOpen", "setValue", "clear", "setQuery", "press"],
      reads: ["label", "value", "open", "disabled"],
      note: "Filter or search requests and inspect details; Approve request requires human confirmation.",
    },
    block: {
      group: "AI & Agents",
      features: ["Queue filters", "Request details", "Human confirmation", "Decision history"],
      steps: [
        { ref: "Request filter", action: "setValue", args: ["pending"] },
        { ref: "Review Update project notes", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "evaluation-dashboard",
    title: "Evaluation Dashboard",
    description:
      "Compare baseline and candidate evaluation runs with a score delta chart, case table, and review decisions.",
    primitives: ["button", "select", "animated-number"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["EvaluationDashboard"],
    usage: "<EvaluationDashboard initialCases={cases} onReview={saveReview} />",
    props: [
      {
        name: "initialCases",
        type: "EvalCase[]",
        description: "Evaluation test cases with baseline and candidate scores.",
      },
      {
        name: "onReview",
        type: '(id: string, review: "pass" | "fail") => void',
        description: "Called when a case is marked pass or fail.",
      },
    ],
    agent: {
      actions: ["setOpen", "setValue", "clear", "setQuery", "press"],
      reads: ["label", "value", "open"],
      note: "Filter evaluation cases, select a row, and mark it pass or fail.",
    },
    block: {
      group: "Data & Analytics",
      features: ["Run comparison", "Score summaries", "Case filters", "Review decisions"],
      steps: [
        { ref: "Format weekly report", action: "press" },
        { ref: "Mark pass", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "document-processing-desk",
    title: "Document Processing Desk",
    description: "Review uploaded documents alongside editable extracted fields, validation rules, and JSON export.",
    primitives: ["button", "input", "file-input"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["DocumentProcessingDesk"],
    usage: "<DocumentProcessingDesk initialDocuments={docs} onValidate={saveRecord} />",
    props: [
      { name: "initialDocuments", type: "DocumentRecord[]", description: "Initial documents and extracted fields." },
      {
        name: "onExtract",
        type: '(file: File) => Promise<Omit<DocumentRecord, "id">>',
        description: "Extracts text and fields for newly uploaded files.",
      },
      {
        name: "onValidate",
        type: "(record: DocumentRecord) => void",
        description: "Called when a document passes validation.",
      },
    ],
    agent: {
      actions: ["setValue", "addFiles", "removeFile", "clear", "open", "press"],
      reads: ["label", "value", "disabled"],
      note: "Switch between documents, edit extracted fields, validate, and export JSON.",
    },
    block: {
      group: "Productivity",
      features: ["File intake", "Document selection", "Editable fields", "Validation and export"],
      steps: [
        { ref: "Select invoice-1043.pdf", action: "press" },
        { ref: "Total amount", action: "setValue", args: ["420.00"] },
        { ref: "Validate document", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "usage-dashboard",
    title: "Usage Dashboard",
    description: "Track token consumption, costs, run counts, quota share, and daily history with CSV export.",
    primitives: ["button", "select", "animated-number", "context-usage-meter"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["UsageDashboard"],
    usage: "<UsageDashboard onExport={exportCsv} />",
    props: [
      { name: "data", type: "typeof usage", description: "Period-keyed token, cost, run, and breakdown metrics." },
      {
        name: "onExport",
        type: "(csv: string) => void",
        description: "Receives generated CSV when Export CSV is pressed.",
      },
    ],
    agent: {
      actions: ["setOpen", "setValue", "clear", "setQuery", "press"],
      reads: ["label", "value", "open"],
      note: "Switch Usage period between 7 and 30 days or press Export CSV.",
    },
    block: {
      group: "Data & Analytics",
      features: ["Time ranges", "Usage history", "Quota breakdown", "CSV export"],
      steps: [{ ref: "Usage period", action: "setValue", args: ["30"] }],
    },
  }),
  freeBlock({
    name: "workflow-editor",
    title: "Workflow Editor",
    description: "Configure, add, reorder, validate, and preview a multi-step agent workflow.",
    primitives: ["button", "input", "textarea", "select"],
    helpers: ["blocks-data"],
    css: "block-shell",
    parts: ["WorkflowEditor"],
    usage: "<WorkflowEditor initialSteps={steps} onSave={saveWorkflow} onPreview={previewWorkflow} />",
    props: [
      { name: "initialSteps", type: "Step[]", description: "Ordered workflow steps." },
      {
        name: "onSave",
        type: "(steps: Step[]) => void",
        description: "Called after validation when Save workflow is pressed.",
      },
      {
        name: "onPreview",
        type: "(steps: Step[]) => void",
        description: "Called after validation when Preview workflow is pressed.",
      },
    ],
    agent: {
      actions: ["press", "setValue", "clear", "setOpen", "setQuery"],
      reads: ["label", "value", "open", "disabled"],
      note: "Select, add, reorder, or edit steps, then validate via Save workflow or Preview workflow.",
    },
    block: {
      group: "Developer Tools",
      features: ["Step editor", "Add and reorder", "Validation", "Run preview"],
      steps: [
        { ref: "Move step up", action: "press" },
        { ref: "Add step", action: "press" },
        { ref: "Step name", action: "setValue", args: ["Check formatting"] },
        { ref: "Step instruction", action: "setValue", args: ["Check the approved report formatting."] },
        { ref: "Save workflow", action: "press" },
        { ref: "Preview workflow", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "marquee",
    title: "Marquee",
    description: "Run a seamless ticker with selectable cadence, direction and a static reduced-motion grid.",
    category: "Motion",
    primitives: ["button"],
    parts: ["Marquee"],
    usage: "<Marquee items={items} />",
    props: [
      { name: "items", type: "readonly string[]", description: "Ticker labels." },
      { name: "label", type: "string", description: "Visible heading." },
    ],
    agent: { actions: ["press"], reads: ["label", "value"] },
    block: {
      group: "Motion & Presentation",
      features: ["Loop and pause", "Direction and speed", "Static reduced-motion grid"],
      steps: [
        { ref: "Pause", action: "press" },
        { ref: "Reverse", action: "press" },
        { ref: "Fast", action: "press" },
      ],
    },
  }),

  freeBlock({
    name: "image-compare",
    title: "Image Compare",
    description: "Compare two visual plates with a draggable divider and precise presets.",
    category: "Motion",
    primitives: ["button"],
    parts: ["ImageCompare"],
    usage: "<ImageCompare defaultValue={50} />",
    props: [
      { name: "before / after", type: "() => JSX.Element", description: "Custom comparison plates." },
      { name: "defaultValue", type: "number", description: "Initial divider percentage." },
      { name: "onValueChange", type: "(value: number) => void", description: "Reports changes to the divider." },
    ],
    agent: { actions: ["press", "setValue"], reads: ["label", "value"] },
    block: {
      group: "Motion & Presentation",
      features: ["Draggable comparison", "Keyboard slider", "Percentage presets"],
      steps: [{ ref: "Comparison position", action: "setValue", args: [75] }],
    },
  }),

  freeBlock({
    name: "scroll-progress",
    title: "Scroll Progress",
    description: "Read an editorial narrative with a live progress rail and section navigation.",
    category: "Motion",
    primitives: ["button"],
    helpers: ["scroll-progress"],
    parts: ["ScrollProgress"],
    usage: "<ScrollProgress sections={sections} />",
    props: [
      {
        name: "sections",
        type: "readonly ScrollProgressSection[]",
        description: "Article sections with titles and paragraphs.",
      },
      { name: "label", type: "string", description: "Visible heading." },
    ],
    agent: { actions: ["press"], reads: ["label", "value"] },
    block: {
      group: "Motion & Presentation",
      features: ["Contained reader", "Live scroll progress", "Section navigation"],
      steps: [{ ref: "Jump to Contrast", action: "press" }],
    },
  }),

  freeBlock({
    name: "interactive-accordion-gallery",
    title: "Interactive Accordion Gallery",
    description: "Promote a geometric editorial plate in an expanding gallery with keyboard navigation.",
    category: "Blocks",
    primitives: ["button"],
    helpers: ["interactive-accordion-gallery", "flip"],
    parts: ["InteractiveAccordionGallery"],
    usage: "<InteractiveAccordionGallery />",
    props: [
      {
        name: "panels",
        type: "readonly GalleryPanel[]",
        description: "Panel titles, descriptions, and SVG path data.",
      },
      { name: "label", type: "string", description: "Visible heading." },
    ],
    agent: { actions: ["press"], reads: ["label", "value"] },
    block: {
      group: "Motion & Presentation",
      features: ["Responsive expanding panels", "Original geometric plates", "Roving keyboard focus"],
      steps: [{ ref: "Orbit", action: "press" }],
    },
  }),
  freeBlock({
    name: "command-palette",
    title: "Command Palette",
    description: "Search grouped commands, open nested pages and run recent commands again, built on Command.",
    primitives: ["command", "button"],
    helpers: ["command-palette", "flip"],
    parts: ["CommandPalette"],
    usage: "<CommandPalette commands={commands} onExecute={runCommand} />",
    props: [
      {
        name: "commands",
        type: "PaletteEntry[]",
        description: "Groups of commands with icons, key hints and nested pages. The same shape as Command's `items`.",
      },
      {
        name: "onExecute",
        type: "(command: PaletteCommand) => void",
        description: "Called when a command runs. Commands with their own `items` open a page instead.",
      },
    ],
    agent: {
      actions: ["setValue", "setQuery", "setPages", "run", "press"],
      reads: ["label", "value", "query", "pages", "items"],
      note: "Use `setQuery` to filter and `run` with a command value; a command with a page opens it.",
    },
    block: {
      group: "Productivity",
      features: ["Ranked command search", "Nested command pages", "Recent commands", "Keyboard navigation"],
      steps: [
        { ref: "Search commands", action: "setQuery", args: ["theme"] },
        { ref: "Search commands", action: "run", args: ["theme"] },
        { ref: "Search commands", action: "run", args: ["dark"] },
      ],
    },
  }),
  freeBlock({
    name: "sign-in",
    title: "Sign In",
    description:
      "Sign in with a password, a passkey or an emailed link, with inline validation and a clear signed-in state.",
    primitives: ["avatar", "button", "checkbox", "field", "input", "password-input"],
    helpers: ["sign-in"],
    parts: ["SignIn"],
    usage: "<SignIn onSignIn={signIn} onSendLink={sendLink} onPasskey={usePasskey} />",
    props: [
      {
        name: "onSignIn",
        type: "(credentials: SignInCredentials) => unknown",
        description:
          "Checks email, password and the keep-me-signed-in choice. Throw or reject with an Error to show its message under the password.",
      },
      {
        name: "onSendLink",
        type: '(email: string, reason: "sign-in" | "reset") => unknown',
        description: "Sends a sign-in link, or a reset link from Forgot password.",
      },
      {
        name: "onPasskey",
        type: "() => unknown",
        description: "Signs in with a passkey. Return the account's email to show it.",
      },
      { name: "onSignOut", type: "() => void", description: "Called from the signed-in state." },
    ],
    agent: {
      actions: ["setValue", "clear", "setVisible", "toggleVisible", "setChecked", "press"],
      reads: ["label", "value", "checked"],
      note: "Fill Email and Password, then press Sign in. The password reads as redacted.",
    },
    block: {
      group: "Account",
      features: ["Inline validation", "Password, passkey or emailed link", "Forgot password flow", "Signed-in state"],
      steps: [
        { ref: "Email", action: "setValue", args: ["ada@example.com"] },
        { ref: "Password", action: "setValue", args: ["analytical-engine"] },
        { ref: "Sign in", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "account-settings",
    title: "Account Settings",
    description:
      "Edit a profile, turn on two-factor authentication, sign out other sessions and delete the account behind a typed confirmation.",
    primitives: ["avatar", "button", "field", "input", "select", "switch"],
    helpers: ["account-settings", "flip"],
    parts: ["AccountSettings"],
    usage:
      "<AccountSettings profile={profile} sessions={sessions} onSaveProfile={saveProfile} onTwoFactorChange={setTwoFactor} onSignOut={signOut} onDelete={scheduleDeletion} />",
    props: [
      {
        name: "profile",
        type: "AccountProfile",
        description: "Name, email and time zone. Save stays off until something changes.",
      },
      { name: "twoFactor", type: "boolean", description: "Whether two-factor authentication starts on." },
      {
        name: "sessions",
        type: "AccountSession[]",
        description: "Signed-in devices with location and last activity. The current one can't sign itself out.",
      },
      { name: "onSaveProfile", type: "(profile: AccountProfile) => unknown", description: "Saves a valid profile." },
      {
        name: "onTwoFactorChange",
        type: "(enabled: boolean) => unknown",
        description: "Runs when two-factor authentication turns on or off.",
      },
      {
        name: "onSignOut",
        type: "(sessions: AccountSession[]) => unknown",
        description: "Signs out one session, or every session but this one.",
      },
      { name: "onDelete", type: "() => unknown", description: "Schedules the deletion after the person types DELETE." },
      { name: "onKeep", type: "() => unknown", description: "Cancels a scheduled deletion." },
    ],
    agent: {
      actions: ["setValue", "clear", "setOpen", "setQuery", "setChecked", "press"],
      reads: ["label", "value", "checked"],
      note: "Edit Name, Email or Time zone, then press Save changes. Two-factor authentication is a switch. Delete account asks for DELETE in Type DELETE to confirm before its second press.",
    },
    block: {
      group: "Account",
      features: ["Profile with validation", "Two-factor switch", "Session sign-out", "Typed delete confirmation"],
      steps: [
        { ref: "Name", action: "setValue", args: ["Ada King"] },
        { ref: "Save changes", action: "press" },
        { ref: "Two-factor authentication", action: "setChecked", args: [true] },
      ],
    },
  }),
  freeBlock({
    name: "api-keys",
    title: "API Keys",
    description: "Create scoped API keys, copy each secret once, and revoke keys with an inline confirmation.",
    primitives: ["button", "copy-button", "field", "input", "select"],
    helpers: ["api-keys"],
    parts: ["ApiKeys"],
    usage: "<ApiKeys keys={keys} onCreate={createKey} onRevoke={revokeKey} />",
    props: [
      {
        name: "keys",
        type: "ApiKey[]",
        description: "Existing keys: name, visible prefix and last four characters, scope, created and last used.",
      },
      {
        name: "onCreate",
        type: "(request: ApiKeyRequest) => unknown",
        description: "Creates the key and returns its secret, shown once with a copy button.",
      },
      {
        name: "onRevoke",
        type: "(key: ApiKey) => unknown",
        description: "Revokes a key after its inline confirmation.",
      },
    ],
    agent: {
      actions: ["setValue", "clear", "setOpen", "setQuery", "press", "copy"],
      reads: ["label", "value"],
      note: "Set Key name and Permission, then press Create key. Revoke asks for a second press.",
    },
    block: {
      group: "Developer Tools",
      features: ["Scoped key creation", "One-time secret reveal", "Copy to clipboard", "Inline revoke confirmation"],
      steps: [
        { ref: "Key name", action: "setValue", args: ["CI deploys"] },
        { ref: "Permission", action: "setValue", args: ["write"] },
        { ref: "Create key", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "team-members",
    title: "Team Members",
    description:
      "Invite people by email, change roles, resend or revoke invites, and remove members against a seat limit.",
    primitives: ["avatar", "button", "field", "input", "select"],
    helpers: ["team-members", "flip"],
    parts: ["TeamMembers"],
    usage:
      "<TeamMembers members={members} invites={invites} seats={10} onInvite={invite} onRoleChange={changeRole} onRemove={removeMember} />",
    props: [
      {
        name: "members",
        type: "TeamMember[]",
        description: "People on the team: name, email, role and last activity. The owner's role is fixed.",
      },
      { name: "invites", type: "TeamInvite[]", description: "Pending invites by email and role." },
      {
        name: "seats",
        type: "number",
        description: "Seats on the plan. Members and pending invites both take one. Defaults to 8.",
      },
      {
        name: "onInvite",
        type: "(invite: TeamInvite) => unknown",
        description: "Sends an invite after the address passes validation.",
      },
      {
        name: "onRoleChange",
        type: "(member: TeamMember, role: InviteRole) => unknown",
        description: "Saves a member's new role.",
      },
      {
        name: "onRemove",
        type: "(member: TeamMember) => unknown",
        description: "Removes a member after the inline confirmation.",
      },
      { name: "onResend", type: "(invite: TeamInvite) => unknown", description: "Sends a pending invite again." },
      { name: "onRevokeInvite", type: "(invite: TeamInvite) => unknown", description: "Cancels a pending invite." },
    ],
    agent: {
      actions: ["setValue", "clear", "setOpen", "setQuery", "press"],
      reads: ["label", "value"],
      note: "Set Email address and Invite as, then press Send invite. Each member has a Role for <name> select; Remove <name> asks for a second press.",
    },
    block: {
      group: "Administration",
      features: [
        "Email invites with seat limit",
        "Per-member roles",
        "Resend and revoke invites",
        "Inline remove confirmation",
      ],
      steps: [
        { ref: "Email address", action: "setValue", args: ["lin@example.com"] },
        { ref: "Invite as", action: "setValue", args: ["admin"] },
        { ref: "Send invite", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "status-page",
    title: "Status Page",
    description:
      "Show live service status, ongoing incidents and 30 or 90 days of uptime, with each service's incident history.",
    primitives: ["animated-number", "collapsible", "segmented-control"],
    helpers: ["status-page"],
    parts: ["StatusPage"],
    usage: '<StatusPage services={services} incidents={incidents} defaultRange="90" />',
    props: [
      { name: "services", type: "StatusService[]", description: "Services by id and name, in display order." },
      {
        name: "incidents",
        type: "StatusIncident[]",
        description:
          "Incidents with service, impact, day, minutes and updates, newest first. An incident is ongoing until its newest update is resolved; outage minutes count against uptime.",
      },
      { name: "defaultRange", type: '"30" | "90"', description: 'The range shown first. Defaults to "30".' },
      {
        name: "onRangeChange",
        type: "(range: UptimeRange) => void",
        description: "Runs when the uptime range changes.",
      },
    ],
    agent: {
      actions: ["setValue", "setOpen", "press"],
      reads: ["label", "value", "open"],
      note: "Set Uptime range to 30 or 90. Each service is a collapsible named after it; open it to read its incidents. Uptime reads as <name> uptime.",
    },
    block: {
      group: "Developer Tools",
      features: [
        "Overall and per-service status",
        "Ongoing incident updates",
        "30 and 90 day uptime",
        "Incident history per service",
      ],
      steps: [
        { ref: "Uptime range", action: "setValue", args: ["90"] },
        { ref: "API", action: "setOpen", args: [true] },
      ],
    },
  }),
  freeBlock({
    name: "audit-log",
    title: "Audit Log",
    description:
      "Search and filter who changed what, grouped by day, with each event's before and after values and CSV export.",
    primitives: ["button", "collapsible", "input", "select"],
    helpers: ["audit-log", "flip"],
    parts: ["AuditLog"],
    usage: "<AuditLog events={events} onExport={saveCsv} />",
    props: [
      {
        name: "events",
        type: "AuditEvent[]",
        description:
          "Events newest first: actor, action, target, category, day label, time, IP address and changed fields.",
      },
      {
        name: "onExport",
        type: "(csv: string, events: AuditEvent[]) => unknown",
        description: "Receives the CSV of the events that match the filters. Without it, the CSV downloads.",
      },
    ],
    agent: {
      actions: ["setValue", "clear", "setOpen", "setQuery", "press"],
      reads: ["label", "value", "open"],
      note: "Search events by any word, set Action to a category, then open an event by its sentence to read what changed.",
    },
    block: {
      group: "Administration",
      features: ["Search across events", "Filter by action", "Grouped by day", "Before and after values", "CSV export"],
      steps: [
        { ref: "Search events", action: "setValue", args: ["Alan"] },
        { ref: "Action", action: "setValue", args: ["members"] },
        { ref: "role of Alan Turing", action: "setOpen", args: [true] },
      ],
    },
  }),
  freeBlock({
    name: "usage-slider-calculator",
    title: "Usage Slider Calculator",
    description: "Estimate seat and event costs with live pricing, billing cadence, and a recommended tier.",
    primitives: ["button", "slider", "animated-number"],
    helpers: ["usage-slider-calculator"],
    parts: ["UsageSliderCalculator"],
    usage: "<UsageSliderCalculator onSelectPlan={selectPlan} />",
    props: [
      {
        name: "onSelectPlan",
        type: "(quote: UsageQuote) => void",
        description: "Receives the selected usage estimate with cadence and tier.",
      },
    ],
    agent: { actions: ["setValue", "press"], reads: ["label", "value"] },
    block: {
      group: "Commerce",
      features: ["Seat and event sliders", "Monthly and annual billing", "Live cost breakdown", "Tier recommendation"],
      steps: [
        { ref: "Team seats", action: "setValue", args: [20] },
        { ref: "Annual", action: "press" },
        { ref: "Choose Team plan", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "shortcut-cheatsheet",
    title: "Shortcut Cheatsheet",
    description: "Find, pin and test keyboard shortcuts in a filterable keycap directory.",
    primitives: ["button", "input"],
    helpers: ["shortcut-cheatsheet", "flip"],
    parts: ["ShortcutCheatsheet"],
    usage: "<ShortcutCheatsheet items={shortcuts} onTest={testShortcut} />",
    props: [
      { name: "items", type: "readonly Shortcut[]", description: "Shortcut labels, categories and key sequences." },
      {
        name: "onTest",
        type: "(shortcut: Shortcut) => void",
        description: "Called when a shortcut is tested or matched in the key capture area.",
      },
    ],
    agent: { actions: ["setValue", "clear", "press"], reads: ["label", "value"] },
    block: {
      group: "Developer Tools",
      features: ["Category search and filters", "Keycap tester", "Pinned favorites"],
      steps: [
        { ref: "Editing", action: "press" },
        { ref: "Test Save document", action: "press" },
        { ref: "Pin Save document", action: "press" },
      ],
    },
  }),
  freeBlock({
    name: "changelog-feed",
    title: "Changelog Feed",
    description: "Browse release updates by version and category, with expandable editorial details.",
    primitives: ["button", "collapsible"],
    helpers: ["changelog-feed", "flip"],
    parts: ["ChangelogFeed"],
    usage: "<ChangelogFeed items={releases} />",
    props: [
      {
        name: "items",
        type: "readonly Release[]",
        description: "Version, date, title and categorized changes for each release.",
      },
    ],
    agent: { actions: ["press", "setOpen"], reads: ["label", "open"] },
    block: {
      group: "Productivity",
      features: ["Category filters", "Version navigation", "Expandable release details"],
      steps: [
        { ref: "Fixed", action: "press" },
        { ref: "Jump to v2.7.1", action: "press" },
        { ref: "Release v2.7.1 details", action: "setOpen", args: [true] },
      ],
    },
  }),
]

export const components = registry.filter((item) => item.type === "registry:ui")
export const freeBlocks = components.filter((item) => item.block !== undefined)
export const getItem = (name: string) => registry.find((item) => item.name === name)

/** Materialize an installable item: one framework's implementation plus shared files. */
export function filesFor(item: RegistryItem, framework: Framework): RegistryFile[] {
  return [...(item.implementations?.[framework] ?? []), ...item.sharedFiles]
}

/** npm packages for one framework. Styles require no framework runtime. */
export function dependenciesFor(item: RegistryItem, framework: Framework) {
  return item.type === "registry:ui"
    ? [...FRAMEWORK_INFO[framework].dependencies, ...item.dependencies]
    : item.dependencies
}

export function usageFor(item: RegistryItem, framework: Framework) {
  return framework === "react" ? (item.usageReact ?? item.usage) : item.usage
}

/** Every item `name` needs, itself last, without repeats. */
export function resolveDependencies(name: string, seen = new Set<string>()): RegistryItem[] {
  const item = getItem(name)
  if (!item || seen.has(name)) return []
  seen.add(name)
  return [...item.registryDependencies.flatMap((dep) => resolveDependencies(dep, seen)), item]
}

/** Select the project's theme once for the whole transitive install list. */
export function installItems(name: string, tokenSystem: TokenSystem = "css") {
  return resolveDependencies(name).map((item) =>
    item.name === "theme" ? getItem(TOKEN_SYSTEM_INFO[tokenSystem].themeItem)! : item,
  )
}
