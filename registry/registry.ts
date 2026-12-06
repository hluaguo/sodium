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

export const UI_SDK_VERSION = "^0.1.0-beta.24"
export const SOLID_VERSION = "^2.0.4"
export const REACT_VERSION = "^19.0.0"

export type Framework = "react" | "solid"
export const FRAMEWORKS: Framework[] = ["react", "solid"]

function frameworkInfo(label: string, agentImport: string, versions: Record<string, string>) {
  return {
    label,
    agentImport,
    dependencies: Object.keys(versions),
    packages: Object.entries({ ...versions, "@ui-sdk/core": UI_SDK_VERSION }).map(([name, version]) => `${name}@${version}`),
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

export type Category = "Foundation" | "Action" | "Input" | "Choice" | "Navigation" | "Disclosure" | "Overlay" | "Display" | "Interaction" | "Agent"

/** Display order of categories in docs and llms.txt. */
export const CATEGORIES: Category[] = ["Action", "Input", "Choice", "Navigation", "Disclosure", "Overlay", "Display", "Interaction", "Agent"]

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
  /** Keyboard interactions. */
  keyboard?: [keys: string, action: string][]
}

const ui = (name: string, extra: string[] = [], helpers: string[] = []) => {
  const names = [name, ...extra]
  const implementation = (framework: Framework) => names.map((file) => ({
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

const deps = ["@ui-sdk/core"]

export const registry: RegistryItem[] = [
  {
    name: "theme",
    title: "Theme",
    type: "registry:style",
    category: "Foundation",
    description: "Design tokens (color, type, radius, motion) and cascade layers every component reads. Light and dark.",
    sharedFiles: [{ path: "shared/styles/theme.css", target: `${TARGETS.styles}/sodium.css` }],
    dependencies: ["@ui-sdk/core"],
    registryDependencies: [],
  },
  {
    name: "button",
    title: "Button",
    type: "registry:ui",
    category: "Action",
    description: "Runs an action. Return a Promise from onClick and it stays pending, announced and unpressable, until it settles.",
    ...ui("button"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Button"],
    usage: `<Button onClick={() => save()}>Save changes</Button>`,
    props: [
      { name: "variant", type: `"primary" | "secondary" | "outline" | "ghost" | "danger" | "accent"`, default: `"primary"`, description: "Visual weight." },
      { name: "size", type: `"sm" | "md" | "lg" | "icon"`, default: `"md"`, description: "Height and padding. `icon` is square; give it an aria-label." },
      { name: "onClick", type: "(event, { source }) => unknown", description: "Runs on press. Return a Promise to stay pending until it settles." },
      { name: "disabled", type: "boolean", default: "false", description: "Stops presses and leaves the tab order." },
      { name: "focusableWhenDisabled", type: "boolean", default: "false", description: "Keeps a disabled button focusable, using aria-disabled." },
      { name: "pendingAnnouncement", type: "string", default: `"Loading"`, description: "What screen readers hear after one second of pending." },
      { name: "render", type: "(props, state) => JSX.Element", description: "Render as another element, like an <a>, keeping button behavior." },
    ],
    attributes: [{ part: "button", attrs: ["data-variant", "data-size", "data-pending", "data-disabled"] }],
    agent: { actions: ["press"], reads: ["label", "disabled", "pending"] },
    controls: [
      { name: "variant", kind: "select", options: ["primary", "secondary", "outline", "ghost", "danger", "accent"], default: "primary" },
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
    description: "A text field with an optional clear button. Agents read its value and call setValue or clear.",
    ...ui("input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["InputGroup", "Input", "InputClear"],
    usage: `<Input aria-label="Project name" placeholder="Acme" />`,
    props: [
      { name: "size", type: `"sm" | "md" | "lg"`, default: `"md"`, description: "Height.", part: "Input" },
      { name: "value", type: "string", description: "The value, for a controlled field.", part: "Input" },
      { name: "defaultValue", type: "string", description: "The starting value. A form reset returns here.", part: "Input" },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs on typing, clear, reset or an agent. `details.source` says who; `details.cancel()` rejects it.", part: "Input" },
      { name: "disabled / readonly / required", type: "boolean", description: "Native field states, mirrored to data attributes.", part: "Input" },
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
    description: "A checkbox with its mark built in. Supports indeterminate and parent checkboxes in a group.",
    ...ui("checkbox"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["CheckboxGroup", "Checkbox"],
    usage: `<label>\n  <Checkbox name="terms" />\n  Accept terms\n</label>`,
    props: [
      { name: "checked", type: `boolean | "indeterminate"`, description: "Controlled state." },
      { name: "defaultChecked", type: `boolean | "indeterminate"`, description: "Starting state, when uncontrolled." },
      { name: "onCheckedChange", type: "(checked, details) => void", description: "Runs when a person, reset or agent changes it." },
      { name: "parent", type: "boolean", description: "Checks or unchecks every checkbox in its CheckboxGroup." },
      { name: "name / value", type: "string", description: "What it submits with a form." },
      { name: "disabled / readOnly / required", type: "boolean", description: "Native control states." },
    ],
    attributes: [{ part: "checkbox", attrs: ["data-checked", "data-unchecked", "data-indeterminate", "data-disabled"] }],
    agent: { actions: ["setChecked"], reads: ["label", "checked"], note: "A `CheckboxGroup` registers too, with `setValue` and `setAll` for its checked values." },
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
    description: "An on/off control that takes effect immediately. Thumb built in, slides on the compositor.",
    ...ui("switch"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Switch"],
    usage: `<label>\n  Airplane mode\n  <Switch />\n</label>`,
    props: [
      { name: "size", type: `"sm" | "md"`, default: `"md"`, description: "Track size." },
      { name: "checked", type: "boolean", description: "Controlled state." },
      { name: "defaultChecked", type: "boolean", description: "Starting state, when uncontrolled." },
      { name: "onCheckedChange", type: "(checked, details) => void", description: "Runs when a person, reset or agent changes it." },
      { name: "disabled / readOnly / required", type: "boolean", description: "Native control states." },
    ],
    attributes: [{ part: "switch", attrs: ["data-size", "data-checked", "data-unchecked", "data-disabled", "data-invalid"] }],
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
    name: "tabs",
    title: "Tabs",
    type: "registry:ui",
    category: "Navigation",
    description: "Panels behind a tab list, with one indicator that slides between tabs. Segmented or underline.",
    ...ui("tabs"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Tabs", "TabsList", "TabsTab", "TabsPanel"],
    usage: `<Tabs defaultValue="overview">\n  <TabsList aria-label="Project">\n    <TabsTab value="overview">Overview</TabsTab>\n    <TabsTab value="settings">Settings</TabsTab>\n  </TabsList>\n  <TabsPanel value="overview">…</TabsPanel>\n  <TabsPanel value="settings">…</TabsPanel>\n</Tabs>`,
    props: [
      { name: "variant", type: `"segmented" | "underline"`, default: `"segmented"`, description: "Indicator style.", part: "TabsList" },
      { name: "value / defaultValue", type: "string | null", description: "Selected tab, controlled or initial.", part: "Tabs" },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs when the selection changes.", part: "Tabs" },
      { name: "orientation", type: `"horizontal" | "vertical"`, default: `"horizontal"`, description: "Which arrow keys move between tabs.", part: "Tabs" },
      { name: "value", type: "string", description: "Pairs a tab with the panel of the same value.", part: "TabsTab / TabsPanel" },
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
    parts: ["Dialog", "DialogTrigger", "DialogContent", "DialogHeader", "DialogTitle", "DialogDescription", "DialogFooter", "DialogClose"],
    usage: `<Dialog>\n  <DialogTrigger>Rename project</DialogTrigger>\n  <DialogContent>\n    <DialogHeader>\n      <DialogTitle>Rename project</DialogTitle>\n      <DialogDescription>Links to the old name keep working.</DialogDescription>\n    </DialogHeader>\n    <DialogFooter>\n      <DialogClose>Cancel</DialogClose>\n      <DialogClose variant="primary" value="confirm">Save</DialogClose>\n    </DialogFooter>\n  </DialogContent>\n</Dialog>`,
    props: [
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial open state.", part: "Dialog" },
      { name: "onOpenChange", type: "(open, details) => void", description: "`details.returnValue` is the value of the Close that closed it.", part: "Dialog" },
      { name: "modal", type: `boolean | "trap-focus"`, default: "true", description: "Whether the page behind is inert.", part: "Dialog" },
      { name: "dismissible", type: "boolean", default: "true", description: "Whether Escape and outside presses close it.", part: "Dialog" },
      { name: "variant / size", type: "Button props", default: `"outline"`, description: "Button look of the trigger and close parts.", part: "DialogTrigger / DialogClose" },
      { name: "showClose", type: "boolean", default: "true", description: "The × button in the corner.", part: "DialogContent" },
      { name: "value", type: "string", description: "Reported as returnValue when this Close closes the dialog.", part: "DialogClose" },
    ],
    attributes: [
      { part: "dialog-content", attrs: ["data-open", "data-closed", "data-starting-style", "data-ending-style", "data-presentation"] },
      { part: "dialog-backdrop", attrs: ["data-starting-style", "data-ending-style"] },
    ],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open", "text", "buttons"], note: "`press` with a button's text, like `[\"Save\"]`, opens the dialog if needed and presses that button inside it." },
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
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial open state.", part: "Popover" },
      { name: "onOpenChange", type: "(open, details) => void", description: "Runs when it wants to open or close.", part: "Popover" },
      { name: "openOnHover", type: "boolean", default: "false", description: "Open when the pointer rests on the trigger.", part: "Popover" },
      { name: "modal", type: `boolean | "trap-focus"`, default: "false", description: "Trap focus and make the page inert.", part: "Popover" },
      { name: "side", type: `"top" | "right" | "bottom" | "left"`, default: `"bottom"`, description: "Preferred side. Flips when there's no room.", part: "PopoverContent" },
      { name: "align", type: `"start" | "center" | "end"`, default: `"center"`, description: "Alignment along that side.", part: "PopoverContent" },
      { name: "sideOffset", type: "number", default: "8", description: "Gap to the trigger, in px.", part: "PopoverContent" },
    ],
    attributes: [{ part: "popover-content", attrs: ["data-open", "data-side", "data-align", "data-starting-style", "data-ending-style"] }],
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
    ...ui("select"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Select", "SelectLabel", "SelectTrigger", "SelectContent", "SelectGroup", "SelectGroupLabel", "SelectItem", "SelectSeparator"],
    usage: `<Select items={regions} defaultValue="eu">\n  <SelectLabel>Region</SelectLabel>\n  <SelectTrigger />\n  <SelectContent>\n    <For each={regions}>\n      {(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}\n    </For>\n  </SelectContent>\n</Select>`,
    usageReact: `<Select items={regions} defaultValue="eu">\n  <SelectLabel>Region</SelectLabel>\n  <SelectTrigger />\n  <SelectContent>\n    {regions.map((r) => (\n      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>\n    ))}\n  </SelectContent>\n</Select>`,
    props: [
      { name: "items", type: "{ value, label }[]", description: "Choices as data. Lets the trigger and agents see labels before the list opens.", part: "Select" },
      { name: "value / defaultValue", type: "T | null", description: "Selected value, controlled or initial.", part: "Select" },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs when a person, reset or agent picks a value.", part: "Select" },
      { name: "placeholder", type: "string", description: "Shown while nothing is selected.", part: "Select" },
      { name: "multiple", type: "boolean", default: "false", description: "Allow several values.", part: "Select" },
      { name: "value", type: "T", description: "What choosing this item selects.", part: "SelectItem" },
    ],
    attributes: [
      { part: "select-trigger", attrs: ["data-open", "data-placeholder", "data-disabled"] },
      { part: "select-item", attrs: ["data-highlighted", "data-selected", "data-disabled"] },
      { part: "select-content", attrs: ["data-side", "data-starting-style", "data-ending-style"] },
    ],
    agent: { actions: ["setValue", "setOpen", "setQuery", "clear"], reads: ["label", "value", "items"], note: "Pass `items` so agents can list choices with `query` while the list is closed." },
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
    description: "Wires a label, description and validation error to any Sodium control inside it. Includes Label and FieldSet.",
    ...ui("field"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Field", "FieldLabel", "FieldDescription", "FieldError", "FieldSet", "FieldLegend", "FieldGroup", "Label"],
    usage: `<Field name="email">\n  <FieldLabel>Email</FieldLabel>\n  <Input type="email" required />\n  <FieldDescription>We'll never share it.</FieldDescription>\n  <FieldError />\n</Field>`,
    props: [
      { name: "name", type: "string", description: "Form name for the control inside.", part: "Field" },
      { name: "invalid", type: "boolean", description: "Show as invalid now, instead of after a submit.", part: "Field" },
      { name: "disabled", type: "boolean", description: "Disables the control and dims the label.", part: "Field" },
      { name: "children", type: "string | (state) => JSX", description: "Custom message. Without it, shows the browser's validation message.", part: "FieldError" },
    ],
    attributes: [
      { part: "field", attrs: ["data-invalid", "data-disabled"] },
      { part: "field-error", attrs: ["data-invalid"] },
    ],
    agent: { actions: [], reads: ["label", "errors"], note: "Field isn't a component of its own to the bridge: it names the control inside, so agents find an Input by its FieldLabel, and see validation `errors` on it." },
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
    description: "Multi-line text that grows with its content, using CSS field-sizing instead of a resize script.",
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
    description: "Choose exactly one of a few options, all visible at once. Arrow keys move and select.",
    ...ui("radio"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["RadioGroup", "Radio"],
    usage: `<RadioGroup aria-label="Plan" defaultValue="pro">\n  <label><Radio value="hobby" /> Hobby</label>\n  <label><Radio value="pro" /> Pro</label>\n</RadioGroup>`,
    props: [
      { name: "value / defaultValue", type: "string | null", description: "Selected value, controlled or initial.", part: "RadioGroup" },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs when a person, reset or agent picks one.", part: "RadioGroup" },
      { name: "orientation", type: `"vertical" | "horizontal"`, default: `"vertical"`, description: "Layout. Arrow keys work either way.", part: "RadioGroup" },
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
      { name: "variant", type: `"ghost" | "outline"`, default: `"ghost"`, description: "Border or not. Groups default to outline.", part: "Toggle / ToggleGroup" },
      { name: "size", type: `"sm" | "md" | "lg"`, default: `"md"`, description: "Height.", part: "Toggle / ToggleGroup" },
      { name: "pressed / defaultPressed", type: "boolean", description: "Controlled or initial state.", part: "Toggle" },
      { name: "onPressedChange", type: "(pressed, details) => void", description: "Runs when it changes.", part: "Toggle" },
      { name: "value / defaultValue", type: "string[]", description: "Pressed toggles in a group.", part: "ToggleGroup" },
      { name: "multiple", type: "boolean", default: "false", description: "Allow several pressed at once.", part: "ToggleGroup" },
    ],
    attributes: [{ part: "toggle", attrs: ["data-pressed", "data-disabled", "data-variant", "data-size"] }],
    agent: { actions: ["setPressed"], reads: ["label", "pressed"], note: "A ToggleGroup registers too, by its label, with `setValue` and `toggle`." },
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
    description: "Pick a number or a range by dragging. Track, fill and thumbs built in; one thumb per value.",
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
      { name: "onValueChange", type: "(value, details) => void", description: "Runs while dragging, typing arrows, or by an agent." },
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
    description: "Stacked sections that expand in place, with height animated by CSS variables.",
    ...ui("accordion"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Accordion", "AccordionItem", "AccordionTrigger", "AccordionPanel"],
    usage: `<Accordion aria-label="FAQ">\n  <AccordionItem value="shipping">\n    <AccordionTrigger>Shipping</AccordionTrigger>\n    <AccordionPanel>Orders arrive in 5–7 days.</AccordionPanel>\n  </AccordionItem>\n</Accordion>`,
    props: [
      { name: "value / defaultValue", type: "string[]", description: "Open items, controlled or initial.", part: "Accordion" },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs when items open or close.", part: "Accordion" },
      { name: "multiple", type: "boolean", default: "false", description: "Let several items be open together.", part: "Accordion" },
      { name: "value", type: "string", description: "Identifies the item.", part: "AccordionItem" },
      { name: "disabled", type: "boolean", description: "Keep it as it is.", part: "AccordionItem" },
    ],
    attributes: [
      { part: "accordion-item", attrs: ["data-open", "data-closed", "data-disabled"] },
      { part: "accordion-panel", attrs: ["data-starting-style", "data-ending-style", "--accordion-panel-height"] },
    ],
    agent: { actions: ["open", "close", "toggle", "setValue", "openAll", "closeAll"], reads: ["label", "value", "items"], note: "Give the Accordion an `aria-label`. Agents can also reach a field inside a closed section by name: the bridge opens it for them." },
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
    description: "One trigger that shows or hides one panel. Use it for 'show more' and advanced options.",
    ...ui("collapsible"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Collapsible", "CollapsibleTrigger", "CollapsiblePanel"],
    usage: `<Collapsible>\n  <CollapsibleTrigger>Advanced options</CollapsibleTrigger>\n  <CollapsiblePanel>…</CollapsiblePanel>\n</Collapsible>`,
    props: [
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "Collapsible" },
      { name: "onOpenChange", type: "(open, details) => void", description: "Runs when it opens or closes.", part: "Collapsible" },
      { name: "disabled", type: "boolean", description: "Keep it as it is.", part: "Collapsible" },
    ],
    attributes: [{ part: "collapsible-panel", attrs: ["data-open", "data-closed", "data-starting-style", "data-ending-style", "--collapsible-panel-height"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open"], note: "A step that names a control inside a closed panel opens it first." },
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
      { name: "orientation", type: `"horizontal" | "vertical"`, default: `"horizontal"`, description: "Direction of the line." },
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
    description: "A short hint on hover or focus, for icon buttons and truncated text. Shares a warm-up delay across tooltips.",
    ...ui("tooltip"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Tooltip", "TooltipTrigger", "TooltipContent"],
    usage: `<Tooltip>\n  <TooltipTrigger size="icon" aria-label="Copy link"><CopyIcon /></TooltipTrigger>\n  <TooltipContent>Copy link</TooltipContent>\n</Tooltip>`,
    props: [
      { name: "delay", type: "number", default: "600", description: "Ms of hover before it opens. Later tooltips open at once.", part: "Tooltip" },
      { name: "closeDelay", type: "number", default: "0", description: "Ms it stays after the pointer leaves.", part: "Tooltip" },
      { name: "variant / size", type: "Button props", default: `"ghost"`, description: "Button look of the trigger.", part: "TooltipTrigger" },
      { name: "side / align", type: "Side / Align", default: `"top" / "center"`, description: "Placement; flips at edges.", part: "TooltipContent" },
      { name: "arrow", type: "boolean", default: "false", description: "Point at the trigger.", part: "TooltipContent" },
    ],
    attributes: [{ part: "tooltip-content", attrs: ["data-open", "data-side", "data-starting-style", "data-ending-style"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open", "text"], note: "Registers by its trigger's label. `press` presses the trigger itself." },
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
    ...ui("menu"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Menu", "MenuTrigger", "MenuContent", "MenuItem", "MenuCheckboxItem", "MenuRadioGroup", "MenuRadioItem", "MenuGroup", "MenuGroupLabel", "MenuSeparator", "MenuShortcut", "MenuSub", "MenuSubTrigger", "MenuSubContent"],
    usage: `<Menu onAction={(value) => run(value)}>\n  <MenuTrigger>Actions</MenuTrigger>\n  <MenuContent>\n    <MenuItem value="rename">Rename</MenuItem>\n    <MenuItem value="delete" data-destructive>Delete</MenuItem>\n  </MenuContent>\n</Menu>`,
    props: [
      { name: "onAction", type: "(value, details) => unknown", description: "Runs with the chosen item's value. Return a Promise to keep it pending.", part: "Menu" },
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "Menu" },
      { name: "variant / size", type: "Button props", default: `"outline"`, description: "Button look of the trigger.", part: "MenuTrigger" },
      { name: "value", type: "string", description: "Reported to onAction.", part: "MenuItem" },
      { name: "onSelect", type: "() => unknown", description: "Per-item handler.", part: "MenuItem" },
      { name: "closeOnSelect", type: "boolean", default: "true", description: "Keep the menu open after choosing.", part: "MenuItem" },
      { name: "data-destructive", type: "attribute", description: "Colors the item as dangerous.", part: "MenuItem" },
    ],
    attributes: [
      { part: "menu-content", attrs: ["data-open", "data-side", "data-starting-style", "data-ending-style"] },
      { part: "menu-item", attrs: ["data-highlighted", "data-disabled", "data-destructive"] },
    ],
    agent: { actions: ["press", "setOpen"], reads: ["label", "open", "buttons"], note: "`press` with an item's text, like `[\"Rename\"]`, opens the menu and chooses it in one step." },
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
    description: "Interrupts to confirm a consequential action. Only an explicit choice closes it. Includes promise-based confirm().",
    ...ui("alert-dialog"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["AlertDialog", "AlertDialogTrigger", "AlertDialogContent", "AlertDialogHeader", "AlertDialogTitle", "AlertDialogDescription", "AlertDialogFooter", "AlertDialogClose"],
    usage: `<AlertDialog>\n  <AlertDialogTrigger variant="danger">Delete</AlertDialogTrigger>\n  <AlertDialogContent>\n    <AlertDialogHeader>\n      <AlertDialogTitle>Delete project?</AlertDialogTitle>\n      <AlertDialogDescription>This can't be undone.</AlertDialogDescription>\n    </AlertDialogHeader>\n    <AlertDialogFooter>\n      <AlertDialogClose>Cancel</AlertDialogClose>\n      <AlertDialogClose variant="danger" value="confirm">Delete</AlertDialogClose>\n    </AlertDialogFooter>\n  </AlertDialogContent>\n</AlertDialog>`,
    props: [
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "AlertDialog" },
      { name: "onOpenChange", type: "(open, details) => void", description: "`details.returnValue` is the Close that was pressed.", part: "AlertDialog" },
      { name: "value", type: "string", description: `"confirm" resolves confirm() to true.`, part: "AlertDialogClose" },
      { name: "confirm(options)", type: "() => Promise<boolean>", description: "Ask from code: `if (await confirm({ title })) …`.", part: "function" },
    ],
    attributes: [{ part: "alert-dialog-content", attrs: ["data-open", "data-starting-style", "data-ending-style"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open", "text", "buttons"], note: "Mark the confirming button with `data-agent-confirm` so an agent has to ask a person before pressing it." },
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
    description: "A panel that slides from an edge, with drag-to-dismiss and snap points. A bottom sheet on phones.",
    ...ui("drawer"),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Drawer", "DrawerTrigger", "DrawerContent", "DrawerHeader", "DrawerTitle", "DrawerDescription", "DrawerFooter", "DrawerClose"],
    usage: `<Drawer>\n  <DrawerTrigger>Filters</DrawerTrigger>\n  <DrawerContent>\n    <DrawerHeader>\n      <DrawerTitle>Filters</DrawerTitle>\n    </DrawerHeader>\n    …\n    <DrawerFooter>\n      <DrawerClose variant="primary">Apply</DrawerClose>\n    </DrawerFooter>\n  </DrawerContent>\n</Drawer>`,
    props: [
      { name: "side", type: `"bottom" | "top" | "left" | "right" | "start" | "end"`, default: `"bottom"`, description: "The edge it comes from.", part: "Drawer" },
      { name: "snapPoints", type: "SnapPoint[]", description: `Where it can rest, like [0.5, 1] or ["content"].`, part: "Drawer" },
      { name: "open / defaultOpen", type: "boolean", description: "Controlled or initial state.", part: "Drawer" },
      { name: "handle", type: "boolean", default: "true", description: "The grab handle on a bottom sheet.", part: "DrawerContent" },
    ],
    attributes: [{ part: "drawer-content", attrs: ["data-side", "data-open", "data-dragging", "data-snap-point", "--drawer-progress"] }],
    agent: { actions: ["setOpen", "setSnapPoint", "press"], reads: ["label", "open", "text", "buttons"] },
    controls: [{ name: "side", kind: "select", options: ["bottom", "right", "left", "top"], default: "bottom" }],
    keyboard: [["Esc", "Closes it."]],
  },
  {
    name: "toast",
    title: "Toast",
    type: "registry:ui",
    category: "Overlay",
    description: "Brief status messages from anywhere with toast(). Typed, actionable, swipe to dismiss, announced politely.",
    ...ui("toast"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Toaster", "toast", "createToaster"],
    usage: `// Once, near the root:\n<Toaster />\n\n// Anywhere:\ntoast("Deployed", { description: "Live at apollo.dev", type: "success" })`,
    props: [
      { name: "side / align", type: `"top" | "bottom" / "start" | "center" | "end"`, default: `"bottom" / "end"`, description: "Where the stack sits.", part: "Toaster" },
      { name: "toaster", type: "Toaster", description: "A queue from createToaster(), for a second region.", part: "Toaster" },
      { name: "description", type: "string", description: "Second line.", part: "toast()" },
      { name: "type", type: `"success" | "error" | "warning" | "info" | "loading"`, description: "What it's about; colors the dot.", part: "toast()" },
      { name: "action", type: "{ label, onAction }", description: "One button, like Undo.", part: "toast()" },
      { name: "duration", type: "number", default: "5000", description: "Ms before it closes. Paused on hover and focus.", part: "toast()" },
    ],
    attributes: [
      { part: "toast", attrs: ["data-type", "data-front", "data-starting-style", "data-ending-style", "--toast-index"] },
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
      { name: "shape", type: `"circle" | "square"`, default: `"circle"`, description: "Square for teams and workspaces.", part: "Avatar" },
      { name: "delay", type: "number", description: "Ms before the fallback shows, to avoid a flash on fast loads.", part: "AvatarFallback" },
    ],
    attributes: [{ part: "avatar", attrs: ["data-loading-status", "data-size", "data-shape"] }],
    agent: { actions: [], reads: ["label"], note: "Listed by its image's alt text, so agents can tell whose avatar it is." },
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
    description: "How far a task has come, or that it's under way. The bar scales on the compositor.",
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
    attributes: [{ part: "progress-indicator", attrs: ["data-progressing", "data-complete", "data-indeterminate", "--progress-value"] }],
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
    description: "Type to filter a list and pick a value. Filters without rendering every item; agents query its choices.",
    ...ui("combobox"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Combobox", "ComboboxLabel", "ComboboxInput", "ComboboxContent", "ComboboxItem", "ComboboxGroup", "ComboboxGroupLabel", "ComboboxSeparator"],
    usage: `<Combobox items={frameworks}>\n  <ComboboxLabel>Framework</ComboboxLabel>\n  <ComboboxInput placeholder="Search" />\n  <ComboboxContent empty="No matches.">\n    <For each={frameworks}>\n      {(f) => <ComboboxItem value={f.value} label={f.label}>{f.label}</ComboboxItem>}\n    </For>\n  </ComboboxContent>\n</Combobox>`,
    usageReact: `<Combobox items={frameworks}>\n  <ComboboxLabel>Framework</ComboboxLabel>\n  <ComboboxInput placeholder="Search" />\n  <ComboboxContent empty="No matches.">\n    {frameworks.map((f) => (\n      <ComboboxItem key={f.value} value={f.value} label={f.label}>{f.label}</ComboboxItem>\n    ))}\n  </ComboboxContent>\n</Combobox>`,
    props: [
      { name: "items", type: "{ value, label }[]", description: "Choices as data, for filtering and agents.", part: "Combobox" },
      { name: "value / defaultValue", type: "T | T[] | null", description: "Selected value, controlled or initial.", part: "Combobox" },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs when a person or agent picks.", part: "Combobox" },
      { name: "filter", type: `"contains" | "startsWith" | fn | false`, default: `"contains"`, description: "How typing narrows the list.", part: "Combobox" },
      { name: "multiple", type: "boolean", default: "false", description: "Pick several.", part: "Combobox" },
      { name: "empty", type: "string", default: `"No results."`, description: "Shown when nothing matches.", part: "ComboboxContent" },
    ],
    attributes: [
      { part: "combobox-input", attrs: ["data-open", "data-disabled"] },
      { part: "combobox-item", attrs: ["data-highlighted", "data-selected", "data-disabled"] },
    ],
    agent: { actions: ["setValue", "setQuery", "setOpen", "clear"], reads: ["label", "value", "items", "query"], note: "A step can pass an item's label, like `[\"Astro\"]`; the bridge resolves it to the value." },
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
    title: "Command",
    type: "registry:ui",
    category: "Action",
    description: "Search a list of actions, navigate by keyboard, and run commands. Supports groups, shortcuts and nested pages.",
    ...ui("command"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Command", "CommandInput", "CommandEmpty", "CommandList", "CommandItem", "CommandGroup", "CommandGroupLabel", "CommandSeparator", "CommandShortcut", "CommandItemIcon", "CommandItemText", "CommandPage", "CommandStatus"],
    usage: `<Command onAction={(value) => console.log(value)}>
  <CommandInput aria-label="Project commands" placeholder="Find an action…" />
  <CommandEmpty>No results.</CommandEmpty>
  <CommandList>
    <CommandItem value="new">New project</CommandItem>
    <CommandItem value="settings">Settings</CommandItem>
  </CommandList>
</Command>`,
    props: [
      { name: "items", type: "CommandData", description: "Optional commands as data; the adapter renders and filters them.", part: "Command" },
      { name: "filter", type: "\"fuzzy\" | \"contains\" | \"startsWith\" | false | fn", description: "Controls how matches are ranked and filtered.", default: "\"fuzzy\"", part: "Command" },
      { name: "query / defaultQuery", type: "string", description: "Controlled or initial search text.", part: "Command" },
      { name: "onAction", type: "(value, details) => unknown", description: "Called when a command runs; return a Promise to show pending.", part: "Command" },
      { name: "value", type: "string", description: "Unique command identifier.", part: "CommandItem" },
      { name: "disabled", type: "boolean", description: "Skip this command in navigation.", part: "CommandItem" },
    ],
    attributes: [
      { part: "command-item", attrs: ["data-highlighted", "data-disabled", "data-pending"] },
      { part: "command", attrs: ["data-loading"] },
    ],
    agent: { actions: ["setValue", "setQuery", "setPages", "run"], reads: ["label", "value", "query", "pages", "items"], note: "Use `setQuery` to filter then `run` with a command value." },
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
    title: "Token Input",
    type: "registry:ui",
    category: "Input",
    description: "Edit text and atomic reference tokens in one field, with keyboard-friendly mention suggestions.",
    ...ui("token-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["TokenInput", "TokenInputEditor", "TokenInputToken", "TokenInputTokenRemove", "TriggerMenu", "TriggerMenuContent", "TriggerMenuList", "TriggerMenuItem", "TriggerMenuEmpty"],
    usage: `<TokenInput defaultValue={["Summarize ", { type: "file", value: "brief.md", label: "brief.md" }]}>
  <TokenInputEditor aria-label="Prompt" placeholder="Write a prompt…" />
  <TriggerMenu triggers={[{ char: "@", type: "mention", items: [{ value: "ada", label: "Ada Chen" }] }]} />
</TokenInput>`,
    props: [
      { name: "value / defaultValue", type: "TokenInputValue", description: "An ordered array of text and structured reference tokens.", part: "TokenInput" },
      { name: "renderToken", type: "(token) => JSX", description: "Optional custom rendering of an atomic token.", part: "TokenInput" },
      { name: "onValueChange", type: "(value, details) => void", description: "Reports text and token changes.", part: "TokenInput" },
      { name: "tokenDeletion", type: "\"whole\" | \"select\" | \"revert\"", description: "Controls deletion next to a token.", part: "TokenInput" },
      { name: "readOnly", type: "boolean", description: "Keeps the editor focusable without allowing changes.", part: "TokenInput" },
      { name: "triggers", type: "TriggerDefinition[]", description: "Trigger characters and the options they insert.", part: "TriggerMenu" },
    ],
    attributes: [
      { part: "token-input-editor", attrs: ["data-empty", "data-readonly", "data-disabled"] },
      { part: "token-input-host", attrs: ["data-token-type", "data-selected", "data-pending", "data-unresolved"] },
      { part: "trigger-menu-item", attrs: ["data-highlighted"] },
    ],
    agent: { actions: ["setValue", "insert", "removeToken", "clear"], reads: ["label", "value"], note: "Token values are ordered arrays of text and structured tokens." },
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
    description: "Attach files by choosing, dropping or pasting them, with limits, validation and a removable file list.",
    ...ui("file-input"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["FileInput", "FileInputDropzone", "FileInputTrigger", "FileInputList", "FileInputItem", "FileInputItemRemove", "formatFileSize"],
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
      { name: "multiple", type: "boolean", description: "Accept multiple files instead of replacing the previous one.", default: "false" },
      { name: "accept", type: "string | string[]", description: "Accepted MIME types and file extensions." },
      { name: "maxFiles / maxSize", type: "number", description: "Limit the number of files and maximum size in bytes." },
      { name: "value / defaultValue", type: "File[]", description: "Controlled or initial selected files." },
      { name: "onReject", type: "(rejections, details) => void", description: "Reports files that fail validation." },
      { name: "onValueChange", type: "(files, details) => void", description: "Reports additions and removals; upload to a server is up to your app." },
    ],
    attributes: [
      { part: "file-input-dropzone", attrs: ["data-dragging", "data-drag-accept", "data-drag-reject", "data-disabled"] },
      { part: "file-input-item", attrs: ["data-disabled"] },
    ],
    agent: { actions: ["setValue", "addFiles", "removeFile", "clear", "open"], reads: ["label", "items", "multiple"], note: "The snapshot lists file names, not their contents. `removeFile` accepts a file name, and `open` opens the native picker." },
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
    title: "Waterfall",
    type: "registry:ui",
    category: "Display",
    description: "Inspect nested timed spans on a shared axis, with expandable rows, selection and keyboard navigation.",
    ...ui("waterfall"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Waterfall", "WaterfallHeaderRow", "WaterfallColumnHeader", "WaterfallAxis", "WaterfallTick", "WaterfallMark", "WaterfallRow", "WaterfallRowHeader", "WaterfallIndicator", "WaterfallCell", "WaterfallBar", "visibleWaterfallRows"],
    usage: `<Waterfall aria-label="Agent run" items={[
  { value: "plan", label: "Plan request", start: 0, duration: 240 },
  { value: "retrieve", label: "Retrieve context", start: 240, duration: 640 },
]} />`,
    props: [
      { name: "items", type: "WaterfallData", description: "Nested spans with value, label, start, duration and optional children." },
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
    agent: { actions: ["setValue", "setExpanded", "expand", "collapse", "expandAll", "collapseAll"], reads: ["label", "value", "expanded", "items"], note: "Pass a span value to select, expand or collapse it." },
    controls: [
      { name: "zoom", kind: "select", options: ["overview", "detail"], default: "overview" },
    ],
    keyboard: [
      ["↑ ↓", "Move between visible spans."],
      ["← →", "Move between row cells or collapse/expand spans."],
      ["Enter / Space", "Select a span."],
    ],
  },
  {
    name: "timeline",
    title: "Timeline",
    type: "registry:ui",
    category: "Display",
    description: "Show activity, milestones and process steps with meaningful status and keyboard navigation.",
    ...ui("timeline"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Timeline", "TimelineItem", "TimelineMarker", "TimelineConnector", "TimelineTitle", "TimelineTime", "TimelineDescription"],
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
      { name: "orientation", type: "\"vertical\" | \"horizontal\"", description: "Direction of the timeline and its navigation.", default: "\"vertical\"", part: "Timeline" },
      { name: "feed", type: "boolean", description: "Use feed semantics for a loading activity stream.", part: "Timeline" },
      { name: "loop", type: "boolean", description: "Wrap keyboard focus between events.", part: "Timeline" },
      { name: "status", type: "\"complete\" | \"current\" | \"upcoming\"", description: "Status of an event; current is announced as the current step.", part: "TimelineItem" },
      { name: "value", type: "string", description: "Stable event identifier for programmatic focus.", part: "TimelineItem" },
    ],
    attributes: [
      { part: "timeline", attrs: ["data-orientation", "data-busy", "--timeline-count"] },
      { part: "timeline-item", attrs: ["data-complete", "data-current", "data-upcoming", "data-first", "data-last"] },
    ],
    agent: { actions: [], reads: ["label", "text"], note: "Timeline is read-only to the bridge; its text includes the events in order." },
    controls: [
      { name: "orientation", kind: "select", options: ["vertical", "horizontal"], default: "vertical" },
    ],
    keyboard: [
      ["↑ ↓ / ← →", "Move between events, depending on orientation."],
      ["Home / End", "Move to the first or last event."],
    ],
  },
  {
    name: "resizable",
    title: "Resizable",
    type: "registry:ui",
    category: "Disclosure",
    description: "Create adjustable, optionally collapsible workspace panes with draggable and keyboard-operable dividers.",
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
      { name: "orientation", type: "\"horizontal\" | \"vertical\"", description: "The direction in which panels are arranged.", default: "\"horizontal\"", part: "Resizable" },
      { name: "layout / defaultLayout", type: "number[]", description: "Panel percentages, controlled or initial.", part: "Resizable" },
      { name: "onLayoutCommit", type: "(layout, details) => void", description: "Save the layout when dragging or keyboard resizing finishes.", part: "Resizable" },
      { name: "defaultSize / minSize / maxSize", type: "number | string", description: "Panel sizes as percentages or lengths.", part: "ResizablePanel" },
      { name: "collapsible", type: "boolean", description: "Allow collapsing the pane.", part: "ResizablePanel" },
      { name: "autoSaveId", type: "string", description: "Persist the layout with this key.", part: "Resizable" },
    ],
    attributes: [
      { part: "resizable", attrs: ["data-orientation", "data-dragging", "data-disabled"] },
      { part: "resizable-panel", attrs: ["data-collapsed", "--resizable-panel-size"] },
      { part: "resizable-handle", attrs: ["data-hovering", "data-dragging"] },
    ],
    agent: { actions: ["setLayout", "collapse", "expand"], reads: ["label", "layout", "step"], note: "Pass an array of panel sizes in percent to `setLayout`, e.g. `[[45, 55]]`." },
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
    description: "Explore hierarchical items with expandable branches, selectable rows and optional tri-state checkboxes.",
    ...ui("tree"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["Tree", "TreeItem", "TreeItemLabel", "TreeItemIndicator", "TreeItemCheckbox", "TreeGroup", "TreeItems"],
    usage: `<Tree aria-label="Project files" items={[
  { value: "src", label: "src", children: [{ value: "src/main.ts", label: "main.ts" }] },
  { value: "readme", label: "README.md" },
]} defaultExpanded={["src"]} expandOnPress />`,
    props: [
      { name: "items", type: "TreeItemData[]", description: "Nested data with value, label, optional children and disabled state." },
      { name: "paths", type: "string[]", description: "Build a file tree from paths." },
      { name: "mode", type: "\"single\" | \"multiple\"", description: "Selection mode." },
      { name: "value / defaultValue", type: "string | string[] | null", description: "Selected item or items." },
      { name: "expanded / defaultExpanded", type: "string[]", description: "Open branches." },
      { name: "checkable", type: "boolean", description: "Show checkboxes, with cascading and mixed states." },
    ],
    attributes: [
      { part: "tree-label", attrs: ["data-selected", "data-current", "data-branch", "data-expanded", "data-disabled"] },
      { part: "tree-item", attrs: ["--tree-level"] },
      { part: "tree-checkbox", attrs: ["data-checked", "data-indeterminate"] },
    ],
    agent: { actions: ["setExpanded", "expand", "collapse", "expandAll", "collapseAll", "setValue", "setChecked"], reads: ["label", "value", "expanded", "checked", "items"], note: "Expand branches and select items by value. Checkboxes are available when `checkable` is enabled." },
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
      { name: "format", type: "Intl.NumberFormatOptions | fn", description: "Format the value and its accessible text." },
      { name: "getValueLabel", type: "(value, details) => string", description: "Custom text announced for the measurement." },
    ],
    attributes: [
      { part: "meter", attrs: ["--meter-value"] },
    ],
    agent: { actions: [], reads: ["label", "value", "min", "max"], note: "Meter reports a measurement without offering mutation actions." },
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
    parts: ["NumberInput", "NumberInputControl", "NumberInputGroup", "NumberInputDecrement", "NumberInputIncrement", "NumberInputScrubArea", "NumberInputScrubAreaCursor"],
    usage: `<NumberInput defaultValue={24} min={0} max={100}>
  <NumberInputScrubArea>Budget</NumberInputScrubArea>
  <NumberInputGroup>
    <NumberInputDecrement aria-label="Decrease">−</NumberInputDecrement>
    <NumberInputControl aria-label="Budget" />
    <NumberInputIncrement aria-label="Increase">+</NumberInputIncrement>
  </NumberInputGroup>
</NumberInput>`,
    props: [
      { name: "value / defaultValue", type: "number | null", description: "Numeric value; null represents an empty field." },
      { name: "min / max / step", type: "number", description: "Bounds and increment." },
      { name: "format", type: "Intl.NumberFormatOptions", description: "Currency, unit, decimal or percentage formatting." },
      { name: "onValueChange", type: "(value, details) => void", description: "Called while valid numbers change." },
      { name: "onValueCommit", type: "(value, details) => void", description: "Called when editing or scrubbing finishes." },
      { name: "readOnly / disabled", type: "boolean", description: "Prevent changing the value." },
    ],
    attributes: [
      { part: "number-input", attrs: ["data-scrubbing", "data-disabled", "data-readonly"] },
      { part: "number-input-increment", attrs: ["data-disabled", "data-at-bound"] },
    ],
    agent: { actions: ["setValue", "increment", "decrement"], reads: ["label", "value", "min", "max", "step"], note: "The bridge uses the raw numeric value regardless of its display format." },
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
    parts: ["DatePicker", "DatePickerInput", "DatePickerTrigger", "DatePickerContent", "DatePickerHint", "DatePickerClear", "DatePickerPreset", "CalendarGrid", "CalendarDay", "CalendarHeading", "CalendarPrevious", "CalendarNext"],
    usage: `<DatePicker defaultValue="2026-12-08">
  <div data-sd-date-field="">
    <DatePickerInput aria-label="Release date" />
    <DatePickerTrigger aria-label="Choose date" />
  </div>
  <DatePickerHint />
  <DatePickerContent sideOffset={6} />
</DatePicker>`,
    props: [
      { name: "mode", type: "\"single\" | \"range\"", description: "Choose one date or a start/end range.", default: "\"single\"" },
      { name: "value / defaultValue", type: "string | [string, string] | null", description: "ISO date value or range." },
      { name: "locale", type: "string", description: "Language and date format." },
      { name: "min / max", type: "string", description: "Earliest and latest available ISO dates." },
      { name: "unavailable", type: "DateMatchers", description: "Dates or rules that cannot be picked." },
      { name: "fixedWeeks", type: "boolean", description: "Use six calendar weeks for a stable popup size." },
      { name: "onValueChange", type: "(value, details) => void", description: "Runs on picking or committing a date." },
    ],
    attributes: [
      { part: "date-picker", attrs: ["data-mode", "data-open", "data-invalid", "data-disabled"] },
      { part: "date-picker-content", attrs: ["data-starting-style", "data-ending-style"] },
      { part: "calendar-day", attrs: ["data-selected", "data-today", "data-unavailable", "data-range-start", "data-range-middle", "data-range-end"] },
    ],
    agent: { actions: ["setOpen", "setValue", "clear", "setMonth", "previous", "next"], reads: ["label", "value", "month", "open"], note: "Pass ISO dates or an ISO date range to `setValue`. The open popup can also expose `press` for its buttons." },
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
      { name: "visible / defaultVisible", type: "boolean", description: "Whether the password is shown.", default: "false" },
      { name: "autoComplete", type: "string", description: "Password-manager hint.", default: "\"current-password\"" },
      { name: "onVisibleChange", type: "(visible, details) => void", description: "Called when visibility changes." },
      { name: "required / disabled / readOnly", type: "boolean", description: "Native field constraints." },
    ],
    attributes: [
      { part: "password-input", attrs: ["data-visible", "data-filled", "data-disabled", "data-capslock"] },
      { part: "password-input-control", attrs: ["data-visible", "data-readonly"] },
    ],
    agent: { actions: ["setValue", "clear", "setVisible", "toggleVisible"], reads: ["label", "visible", "placeholder"], note: "Treat passwords as sensitive. Mark the field with `data-agent-secret` so nonempty values are redacted in agent output, including when revealed; never put a real password in an agent prompt." },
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
      { name: "pattern", type: "\"digits\" | \"letters\" | \"alphanumeric\" | RegExp", description: "Allowed characters.", default: "\"digits\"" },
      { name: "value / defaultValue", type: "string", description: "Controlled or initial code." },
      { name: "onValueCommit", type: "(value, details) => void", description: "Called when all slots have been filled." },
      { name: "autoComplete", type: "string", description: "Hint for browser and password-manager autofill.", default: "\"one-time-code\"" },
      { name: "index", type: "number", description: "Zero-based slot index.", part: "OTPInputSlot" },
    ],
    attributes: [
      { part: "otp-input", attrs: ["data-complete", "data-filled", "data-focused", "data-disabled"] },
      { part: "otp-input-slot", attrs: ["data-active", "data-filled", "data-fake-caret"] },
    ],
    agent: { actions: ["setValue", "clear"], reads: ["label"], note: "Mark verification fields with `data-agent-secret`; nonempty codes are redacted in snapshots and action results. Demo values are synthetic." },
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
    description: "A tabular number display with rolling digit transitions, locale-aware formatting and a screen-reader-readable value.",
    ...ui("animated-number", [], ["animated-number"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["AnimatedNumber"],
    usage: `<AnimatedNumber label="Processed tokens" value={1248} />`,
    props: [
      { name: "value", type: "number", description: "The displayed number." },
      { name: "fractionDigits", type: "number", description: "Decimal places, from zero to six.", default: "0" },
      { name: "locale", type: "string", description: "Number formatting locale.", default: "\"en-US\"" },
      { name: "prefix / suffix", type: "string", description: "Optional units or currency text." },
      { name: "label", type: "string", description: "Accessible name." },
    ],
    attributes: [{ part: "animated-number", attrs: ["data-slot", "--sd-digit"] }],
    agent: { actions: [], reads: ["label", "value"], note: "The displayed value is read-only. The demo’s separate Add tokens button is operable by the bridge." },
    controls: [{ name: "value", kind: "select", options: ["1248", "1385", "2056", "4096"], default: "1248" }, { name: "fractionDigits", kind: "select", options: ["0", "1", "2"], default: "0" }],
  },
  {
    name: "status-indicator",
    title: "Status Indicator",
    type: "registry:ui",
    category: "Interaction",
    description: "A compact, semantic status pill with a motion cue when work begins and color reserved for meaningful outcomes.",
    ...ui("status-indicator", [], ["status-indicator"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["StatusIndicator"],
    usage: `<StatusIndicator status="running" />`,
    props: [
      { name: "status", type: "\"idle\" | \"running\" | \"success\" | \"warning\" | \"error\"", description: "Current status." },
      { name: "label", type: "string", description: "Optional custom label; defaults to the status description." },
      { name: "dotOnly", type: "boolean", description: "Hide visible text while retaining the accessible label.", default: "false" },
    ],
    attributes: [{ part: "status-indicator", attrs: ["data-status", "data-dot-only"] }],
    agent: { actions: [], reads: ["label", "value"], note: "The status is read-only; the application owns the underlying work." },
    controls: [{ name: "status", kind: "select", options: ["idle", "running", "success", "warning", "error"], default: "running" }, { name: "dotOnly", kind: "boolean", default: false}],
  },
  {
    name: "hold-to-confirm",
    title: "Hold to Confirm",
    type: "registry:ui",
    category: "Interaction",
    description: "A deliberate 900 ms hold with visible progress, cancel-on-release feedback, and a two-activation alternative for assistive technology.",
    ...ui("hold-to-confirm", [], ["hold-to-confirm"]),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["HoldToConfirm"],
    usage: `<HoldToConfirm label="Hold to archive" confirmedLabel="Archived" onConfirm={() => archive()} />`,
    props: [
      { name: "label", type: "string", description: "Instruction shown before holding.", default: "\"Hold to confirm\"" },
      { name: "confirmedLabel", type: "string", description: "Label after a completed hold.", default: "\"Confirmed\"" },
      { name: "variant", type: "\"danger\" | \"neutral\"", description: "Semantic visual emphasis.", default: "\"danger\"" },
      { name: "disabled", type: "boolean", description: "Disable confirmation.", default: "false" },
      { name: "onConfirm", type: "() => void", description: "Runs once after completing a hold or the two-activation alternative." },
    ],
    attributes: [{ part: "hold-to-confirm", attrs: ["data-state", "data-variant", "data-disabled"] }],
    agent: { actions: ["press"], reads: ["label", "value", "confirm"], note: "The bridge marks this action as needing a person. A synthetic press never completes the hold; a person must hold the button or use its trusted accessibility alternative." },
    controls: [{ name: "variant", kind: "select", options: ["danger", "neutral"], default: "danger" }, { name: "disabled", kind: "boolean", default: false}],
    keyboard: [["Space / Enter (hold)", "Hold to confirm; release early to cancel."], ["Esc", "Cancel the confirmation."]],
  },
  {
    name: "inline-editable-text",
    title: "Inline Editable Text",
    type: "registry:ui",
    category: "Interaction",
    description: "A title that becomes an inline input on focus, commits on Enter or blur, and restores the original value on Escape.",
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
      { name: "onValueChange", type: "(value: string, details) => void", description: "Reports draft changes; details.source and details.cancel() are preserved." },
      { name: "onCommit", type: "(value: string) => void", description: "Reports committed edits." },
    ],
    attributes: [{ part: "inline-editable-text", attrs: [":focus-within"] }],
    agent: { actions: ["setValue", "clear"], reads: ["label", "value"], note: "The underlying Input exposes its value. An agent edit commits directly." },
    controls: [{ name: "placeholder", kind: "text", default: "Add a title" }, { name: "disabled", kind: "boolean", default: false}],
    keyboard: [["Enter", "Save the current edit."], ["Esc", "Restore the value when editing began."]],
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
      { name: "models", type: "ModelOption[]", description: "Model values, labels, descriptions, optional marks and disabled flags." },
      { name: "value / defaultValue", type: "string | null", description: "Selected model key." },
      { name: "label", type: "string", description: "Accessible name.", default: "\"Model\"" },
      { name: "disabled", type: "boolean", description: "Disable the selector.", default: "false" },
      { name: "onValueChange", type: "(value: string | null, details) => void", description: "Reports new model with change details." },
    ],
    attributes: [{ part: "select-item", attrs: ["data-selected", "data-highlighted", "data-disabled"] }],
    agent: { actions: ["setOpen", "setValue", "clear", "setQuery"], reads: ["label", "open", "value", "query", "items"], note: "The Select bridge exposes model keys and names. Pass a model key to setValue." },
    controls: [{ name: "disabled", kind: "boolean", default: false}],
    keyboard: [["Space / Enter", "Open the list or choose an item."], ["↑ ↓", "Navigate available models."], ["Esc", "Close."]],
  },
  {
    name: "effort-selector",
    title: "Effort Selector",
    type: "registry:ui",
    category: "Interaction",
    description: "Three reasoning effort levels with an animated selection indicator and compact visual effort glyphs.",
    ...ui("effort-selector"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["EffortSelector"],
    usage: `<EffortSelector defaultValue="balanced" onValueChange={(value) => console.log(value)} />`,
    props: [
      { name: "value / defaultValue", type: "\"quick\" | \"balanced\" | \"deep\" | null", description: "Controlled or initial effort.", default: "\"balanced\"" },
      { name: "label", type: "string", description: "Accessible name.", default: "\"Effort\"" },
      { name: "disabled", type: "boolean", description: "Disable the control.", default: "false" },
      { name: "onValueChange", type: "(value: Effort | null, details) => void", description: "Reports a change with its details." },
    ],
    attributes: [{ part: "segmented-control-item", attrs: ["data-checked", "data-disabled"] }, { part: "segmented-control-indicator", attrs: ["data-visible", "data-activation-direction"] }],
    agent: { actions: ["setValue"], reads: ["label", "value", "items"], note: "The segmented control accepts quick, balanced or deep." },
    controls: [{ name: "disabled", kind: "boolean", default: false}],
    keyboard: [["← →", "Move between effort levels."], ["Space", "Choose focused level."]],
  },
  {
    name: "multi-select-tags",
    title: "Multi-select Tags",
    type: "registry:ui",
    category: "Interaction",
    description: "Select multiple categories from a keyboard-accessible menu and display the selection as compact chips.",
    ...ui("multi-select-tags"),
    dependencies: deps,
    registryDependencies: ["theme", "select"],
    parts: ["MultiSelectTags"],
    usage: `<MultiSelectTags items={[{ value: "design", label: "Design" }, { value: "review", label: "Review" }] } defaultValue={["design"] } />`,
    props: [
      { name: "items", type: "TagOption[]", description: "Tag values, labels and optional disabled states." },
      { name: "value / defaultValue", type: "string[]", description: "Controlled or initial selected keys." },
      { name: "label", type: "string", description: "Accessible name.", default: "\"Tags\"" },
      { name: "placeholder", type: "string", description: "Shown when nothing is selected." },
      { name: "disabled", type: "boolean", description: "Disable selection.", default: "false" },
      { name: "onValueChange", type: "(value: string[], details) => void", description: "Reports selected tags with change details." },
    ],
    attributes: [{ part: "select-item", attrs: ["data-selected", "data-highlighted", "data-disabled"] }],
    agent: { actions: ["setOpen", "setValue", "clear", "setQuery"], reads: ["label", "open", "value", "query", "multiple", "items"], note: "Pass an array of selected tag keys to setValue." },
    controls: [{ name: "placeholder", kind: "text", default: "Choose tags" }, { name: "disabled", kind: "boolean", default: false}],
    keyboard: [["↑ ↓", "Navigate items."], ["Space / Enter", "Toggle selection."], ["Esc", "Close."]],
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
      { name: "label", type: "string", description: "Accessible meter name.", default: "\"Context usage\"" },
    ],
    attributes: [{ part: "context-usage-meter", attrs: ["data-warning"] }, { part: "meter-track", attrs: ["--sd-context-size"] }],
    agent: { actions: [], reads: ["label", "value", "min", "max"], note: "The Meter exposes the measured token count, capped at the capacity. The application owns token consumption." },
    controls: [{ name: "capacity", kind: "select", options: ["64000", "76000", "128000", "256000"], default: "128000" }],
  },
  {
    name: "activity-stack",
    title: "Activity Stack",
    type: "registry:ui",
    category: "Interaction",
    description: "A compact stack of recent events that unfolds into a chronological activity list.",
    ...ui("activity-stack"),
    dependencies: deps,
    registryDependencies: ["theme", "collapsible"],
    parts: ["ActivityStack"],
    usage: `<ActivityStack items={[{ id: "1", title: "Review completed", detail: "Three files checked", time: "Now" }, { id: "2", title: "Draft generated", time: "2m ago" }] } />`,
    props: [
      { name: "items", type: "Activity[]", description: "Ordered activity entries with an id, title, optional detail, and time." },
      { name: "label", type: "string", description: "Name of the disclosure trigger.", default: "\"Recent activity\"" },
      { name: "defaultOpen", type: "boolean", description: "Show details initially.", default: "false" },
    ],
    attributes: [{ part: "collapsible-trigger", attrs: ["data-open"] }, { part: "collapsible", attrs: ["data-stacked"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open"], note: "Expand the Collapsible to inspect recent events." },
    controls: [{ name: "count", kind: "select", options: ["0", "1", "2", "3"], default: "3" }],
    keyboard: [["Space / Enter", "Expand or collapse the stack."]],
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
      { name: "status", type: "\"uploading\" | \"complete\" | \"error\" | \"paused\" | \"canceled\"", description: "Current upload state; inferred from progress if omitted." },
      { name: "onCancel / onRetry", type: "() => void", description: "Optional callbacks for the appropriate action. The app owns the actual transfer." },
    ],
    attributes: [{ part: "upload-progress-card", attrs: ["data-status"] }],
    agent: { actions: ["press"], reads: ["label", "value", "min", "max"], note: "The progress bar is read-only; when callbacks are supplied, the Cancel upload and Retry upload buttons expose press. Your application owns the file transfer." },
    controls: [{ name: "progress", kind: "select", options: ["0", "25", "64", "100"], default: "64" }, { name: "status", kind: "select", options: ["uploading", "paused", "complete", "error", "canceled"], default: "uploading" }],
  },
  {
    name: "interactive-metric-card",
    title: "Interactive Metric Card",
    type: "registry:ui",
    category: "Interaction",
    description: "A live metric with rolling numbers, a compact bar history and a keyboard-accessible details disclosure.",
    ...ui("interactive-metric-card"),
    dependencies: deps,
    registryDependencies: ["theme", "animated-number", "collapsible"],
    parts: ["InteractiveMetricCard"],
    usage: `<InteractiveMetricCard label="Completed runs" value={1284} change="+12.4%" trend="up" series={[22, 34, 28, 43, 65, 92] } detail="Compared with the previous seven days." />`,
    props: [
      { name: "label", type: "string", description: "Metric name." },
      { name: "value", type: "number", description: "Current metric." },
      { name: "change", type: "string", description: "Formatted comparison label." },
      { name: "trend", type: "\"up\" | \"down\" | \"neutral\"", description: "Semantic comparison direction." },
      { name: "series", type: "number[]", description: "Nonnegative history measurements." },
      { name: "detail", type: "string", description: "Additional context shown when expanded." },
      { name: "prefix / suffix", type: "string", description: "Optional unit or currency text." },
      { name: "fractionDigits", type: "number", description: "Decimal places." },
      { name: "defaultOpen", type: "boolean", description: "Show details initially." },
    ],
    attributes: [{ part: "interactive-metric-card", attrs: ["data-slot"] }, { part: "collapsible-trigger", attrs: ["data-open"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "value", "open"], note: "The animated number is read-only. The details Collapsible exposes setOpen and press." },
    controls: [{ name: "value", kind: "select", options: ["1024", "1284", "1536", "2048"], default: "1284" }, { name: "trend", kind: "select", options: ["up", "down", "neutral"], default: "up" }],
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
      { name: "title / summary / detail", type: "string", description: "Notification heading, short summary and expanded content." },
      { name: "time", type: "string", description: "Optional display time." },
      { name: "tone", type: "\"neutral\" | \"success\" | \"warning\" | \"error\"", description: "Semantic status.", default: "\"neutral\"" },
      { name: "defaultOpen", type: "boolean", description: "Show details initially.", default: "false" },
      { name: "onDismiss", type: "() => void", description: "Request dismissal. The app controls visibility." },
    ],
    attributes: [{ part: "expandable-notification", attrs: ["data-tone"] }, { part: "collapsible-trigger", attrs: ["data-open"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open"], note: "The disclosure exposes setOpen and press. When supplied, the separate Dismiss notification button exposes press after expansion." },
    controls: [{ name: "tone", kind: "select", options: ["neutral", "success", "warning", "error"], default: "success" }],
    keyboard: [["Space / Enter", "Open or close details."]],
  },
  {
    name: "status-glyph",
    title: "Status Glyph",
    type: "registry:ui",
    category: "Agent",
    description: "A 16px status mark that morphs in place: a dashed ring waits, an arc spins, a check draws itself.",
    ...ui("status-glyph"),
    dependencies: deps,
    registryDependencies: ["theme"],
    parts: ["StatusGlyph"],
    usage: `<StatusGlyph status="running" />`,
    props: [
      { name: "status", type: "\"pending\" | \"running\" | \"waiting\" | \"complete\" | \"error\" | \"skipped\"", description: "Which mark to show. Changing it morphs between marks." },
    ],
    attributes: [{ part: "status-glyph", attrs: ["data-status"] }],
    agent: { actions: [], reads: [], note: "Decorative and hidden from assistive technology and agents. Name the status in text beside it." },
    controls: [{ name: "status", kind: "select", options: ["pending", "running", "waiting", "complete", "error", "skipped"], default: "running" }],
  },
  {
    name: "thinking-indicator",
    title: "Thinking Indicator",
    type: "registry:ui",
    category: "Agent",
    description: "A live label whose letters breathe in a left-to-right wave while an agent works, with elapsed seconds rolling beside it.",
    ...ui("thinking-indicator", [], ["elapsed"]),
    dependencies: deps,
    registryDependencies: ["theme", "animated-number"],
    parts: ["ThinkingIndicator"],
    usage: `<ThinkingIndicator label="Searching the codebase" elapsed={12} />`,
    props: [
      { name: "label", type: "string", description: "What the agent is doing.", default: "\"Thinking\"" },
      { name: "elapsed", type: "number", description: "Seconds so far. Rolls while active and folds into the done label." },
      { name: "done", type: "boolean", description: "Settle the wave and show the done label.", default: "false" },
      { name: "doneLabel", type: "string", description: "Label once done.", default: "\"Thought for 12s\"" },
    ],
    attributes: [{ part: "thinking-indicator", attrs: ["data-state"] }],
    agent: { actions: [], reads: [], note: "A polite status region for people. Agents read the work itself, not its progress label." },
    controls: [{ name: "label", kind: "text", default: "Searching the codebase" }, { name: "done", kind: "boolean", default: false }],
  },
  {
    name: "reasoning",
    title: "Reasoning",
    type: "registry:ui",
    category: "Agent",
    description: "A model's thinking, folded away. Opens while it streams, settles to \"Thought for 14s\", and remembers a person's choice.",
    ...ui("reasoning"),
    dependencies: deps,
    registryDependencies: ["theme", "collapsible", "thinking-indicator"],
    parts: ["Reasoning"],
    usage: `<Reasoning streaming={streaming} elapsed={14}>\n  <p>{thoughts}</p>\n</Reasoning>`,
    props: [
      { name: "streaming", type: "boolean", description: "Still thinking: the panel opens on its own and the label breathes.", default: "false" },
      { name: "elapsed", type: "number", description: "Seconds spent thinking, shown once done." },
      { name: "label", type: "string", description: "Label while streaming.", default: "\"Thinking\"" },
      { name: "defaultOpen", type: "boolean", description: "Open before any streaming.", default: "false" },
    ],
    attributes: [{ part: "reasoning", attrs: ["data-streaming"] }, { part: "collapsible-trigger", attrs: ["data-open"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open"], note: "The Reasoning disclosure opens with setOpen. Opening or closing it overrides the automatic behavior." },
    controls: [{ name: "streaming", kind: "boolean", default: false }],
    keyboard: [["Space / Enter", "Show or hide the reasoning."]],
  },
  {
    name: "tool-call",
    title: "Tool Call",
    type: "registry:ui",
    category: "Agent",
    description: "A tool invocation as one quiet row with a live status, opening to its input and output. Consecutive calls fold into a group.",
    ...ui("tool-call", [], ["readout"]),
    dependencies: deps,
    registryDependencies: ["theme", "collapsible", "status-glyph"],
    parts: ["ToolCall", "ToolCallGroup"],
    usage: `<ToolCallGroup label="Explored 2 files">\n  <ToolCall name="read_file" detail="src/app.ts" duration="18ms" />\n  <ToolCall name="grep" detail="useSession" duration="41ms" />\n</ToolCallGroup>\n<ToolCall name="run_tests" status="running" input={args} output={log} />`,
    props: [
      { name: "name", type: "string", description: "The tool's name, in mono.", part: "ToolCall" },
      { name: "detail", type: "string", description: "What it acted on. Truncates first.", part: "ToolCall" },
      { name: "status", type: "\"pending\" | \"running\" | \"awaiting\" | \"complete\" | \"error\" | \"denied\"", description: "Live status.", default: "\"complete\"", part: "ToolCall" },
      { name: "duration", type: "string", description: "Shown once complete.", part: "ToolCall" },
      { name: "input / output", type: "string", description: "Arguments and result. With either, the row expands.", part: "ToolCall" },
      { name: "label", type: "string", description: "A summary like \"Read 4 files\".", part: "ToolCallGroup" },
      { name: "status", type: "ToolCallStatus", description: "The group's overall status.", default: "\"complete\"", part: "ToolCallGroup" },
    ],
    attributes: [{ part: "tool-call", attrs: ["data-status"] }, { part: "collapsible-trigger", attrs: ["data-open"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "value", "open"], note: "Each tool call is a read-only tool-call component whose value is its status. Rows with input or output, and groups, are Collapsibles an agent can open." },
    controls: [{ name: "status", kind: "select", options: ["pending", "running", "awaiting", "complete", "error", "denied"], default: "complete" }],
    keyboard: [["Space / Enter", "Show or hide input and output."]],
  },
  {
    name: "plan",
    title: "Plan",
    type: "registry:ui",
    category: "Agent",
    description: "An agent's plan, reordered and trimmed before it runs, then tracked as a ledger whose rail fills step by step.",
    ...ui("plan", [], ["plan", "flip"]),
    dependencies: deps,
    registryDependencies: ["theme", "button", "status-glyph"],
    parts: ["Plan"],
    usage: `<Plan editable steps={steps} onRun={(ids) => run(ids)} />`,
    props: [
      { name: "steps", type: "PlanStep[]", description: "Each step has an id, title, optional detail and status." },
      { name: "editable", type: "boolean", description: "Review mode: reorder and remove steps, then Run.", default: "false" },
      { name: "value / defaultValue", type: "string[]", description: "Ordered ids of the steps that will run." },
      { name: "onValueChange", type: "(value: string[], details) => void", description: "Reports reorders, removals and restores; details.cancel() refuses one." },
      { name: "onRun", type: "(ids: string[]) => void", description: "Shows a Run button while editable." },
      { name: "label", type: "string", description: "Accessible name.", default: "\"Plan\"" },
    ],
    attributes: [{ part: "plan", attrs: ["data-editable"] }, { part: "plan-step", attrs: ["data-status", "data-position"] }],
    agent: { actions: ["moveStep", "removeStep", "restoreSteps"], reads: ["label", "value", "items"], note: "moveStep takes a step id or title and a 1-based position. Steps can change only while the plan is editable." },
    controls: [],
    keyboard: [["Tab", "Reach each step's Move up, Move down and Remove buttons."]],
  },
  {
    name: "approval-request",
    title: "Approval Request",
    type: "registry:ui",
    category: "Agent",
    description: "A checkpoint before an agent acts, tiered by risk. Approving needs a person; destructive actions need a hold. Includes batch approval.",
    ...ui("approval-request"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "checkbox", "hold-to-confirm", "status-glyph", "animated-number"],
    parts: ["ApprovalRequest", "ApprovalBatch"],
    usage: `<ApprovalRequest tier="write" allowAlways title="Push 3 commits to main" description="Publishes the fix to the shared branch." detail="git push origin fix:main" onDecision={(decision) => respond(decision)} />`,
    props: [
      { name: "title / description", type: "string", description: "The action and its consequence.", part: "ApprovalRequest" },
      { name: "detail", type: "string", description: "The exact command or payload, in mono.", part: "ApprovalRequest" },
      { name: "tier", type: "\"read\" | \"write\" | \"destructive\"", description: "Destructive approvals need a deliberate hold.", default: "\"write\"", part: "ApprovalRequest" },
      { name: "allowAlways", type: "boolean", description: "Offer Always allow. Never for destructive actions.", default: "false", part: "ApprovalRequest" },
      { name: "decision", type: "\"approved\" | \"denied\"", description: "Controlled decision.", part: "ApprovalRequest" },
      { name: "onDecision", type: "(decision, { always }) => void", description: "Reports the person's answer.", part: "ApprovalRequest" },
      { name: "items", type: "ApprovalBatchItem[]", description: "Same-risk actions, all checked to start.", part: "ApprovalBatch" },
      { name: "onApprove / onDeny", type: "(ids: string[]) => void / () => void", description: "Reports the batch decision.", part: "ApprovalBatch" },
    ],
    attributes: [{ part: "approval-request", attrs: ["data-tier", "data-decision", "data-batch"] }],
    agent: { actions: ["press", "setChecked"], reads: ["label", "confirm", "checked"], note: "Deny is pressable. Approve carries data-agent-confirm, so the bridge waits for a person, and a destructive approval needs a held press that a synthetic click can't complete." },
    controls: [{ name: "tier", kind: "select", options: ["read", "write", "destructive"], default: "write" }],
  },
  {
    name: "prompt-composer",
    title: "Prompt Composer",
    type: "registry:ui",
    category: "Agent",
    description: "Where a person talks to an agent: attachments, tools, Enter to send, and a send button that turns into Stop while messages queue.",
    ...ui("prompt-composer"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "textarea", "status-glyph"],
    parts: ["PromptComposer"],
    usage: `<PromptComposer running={running} onSubmit={(text) => send(text)} onStop={() => stop()} queue={queue}>\n  <ModelSelector models={models} defaultValue="atlas" />\n</PromptComposer>`,
    props: [
      { name: "running", type: "boolean", description: "The agent is working: an empty send becomes Stop and new messages queue.", default: "false" },
      { name: "onSubmit / onStop", type: "(text: string) => void / () => void", description: "Send and stop. The draft clears after sending." },
      { name: "attachments", type: "ComposerAttachment[]", description: "Files above the field, removable when onRemoveAttachment is set." },
      { name: "queue", type: "QueuedMessage[]", description: "Messages waiting their turn, removable when onRemoveQueued is set." },
      { name: "label / placeholder / defaultValue", type: "string", description: "Field name, hint and initial draft.", default: "\"Message\"" },
      { name: "children", type: "JSX.Element", description: "Tools beside the send button." },
    ],
    attributes: [{ part: "prompt-composer", attrs: ["data-running"] }, { part: "button", attrs: ["data-mode"] }],
    agent: { actions: ["setValue", "clear", "press"], reads: ["label", "value"], note: "Fill Message with setValue, then press Send message. While running, an empty draft's button is Stop." },
    controls: [{ name: "placeholder", kind: "text", default: "Ask anything" }],
    keyboard: [["Enter", "Send."], ["Shift + Enter", "New line."]],
  },
  {
    name: "diff-review",
    title: "Diff Review",
    type: "registry:ui",
    category: "Agent",
    description: "Review an agent's edits hunk by hunk. Keep or discard each change while the totals roll to what will apply.",
    ...ui("diff-review", [], ["diff-review"]),
    dependencies: deps,
    registryDependencies: ["theme", "animated-number", "status-glyph"],
    parts: ["DiffReview"],
    usage: `<DiffReview files={files} onValueChange={(decisions) => save(decisions)} />`,
    props: [
      { name: "files", type: "DiffFile[]", description: "Paths with hunks of added, deleted and context lines." },
      { name: "value / defaultValue", type: "Record<string, \"kept\" | \"discarded\">", description: "Decisions by hunk id. Missing hunks are pending." },
      { name: "onValueChange", type: "(value, details) => void", description: "Reports each decision; details.reason is keep, discard, reset or keep-all." },
      { name: "label", type: "string", description: "Accessible name.", default: "\"Proposed changes\"" },
    ],
    attributes: [{ part: "diff-review-hunk", attrs: ["data-decision"] }, { part: "diff-review-keep", attrs: ["aria-pressed"] }],
    agent: { actions: ["keepHunk", "discardHunk", "resetHunk", "keepAll"], reads: ["label", "value", "items"], note: "Name a hunk by id or as \"path #n\"." },
    controls: [],
    keyboard: [["Tab", "Reach each hunk's Keep and Discard."], ["Space / Enter", "Toggle the decision."]],
  },
  {
    name: "message",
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
      { name: "from", type: "\"user\" | \"assistant\"", description: "A person's message sits in a bubble; the agent's reads as text.", part: "Message" },
      { name: "actions", type: "JSX.Element", description: "Shown under the message on hover or focus.", part: "Message" },
      { name: "label / onClick", type: "string / () => void", description: "Icon button with a tooltip.", part: "MessageAction" },
      { name: "text", type: "string", description: "What to copy. The icon becomes a check.", part: "MessageCopy" },
      { name: "index / count", type: "number", description: "The version shown, from 1, and how many exist.", part: "BranchPicker" },
      { name: "onIndexChange", type: "(index: number) => void", description: "Moves between versions.", part: "BranchPicker" },
    ],
    attributes: [{ part: "message", attrs: ["data-from"] }],
    agent: { actions: ["press"], reads: ["label"], note: "Copy, Retry, Previous version and Next version are buttons an agent can press." },
    controls: [],
  },
  {
    name: "conversation",
    title: "Conversation",
    type: "registry:ui",
    category: "Agent",
    description: "A message log that follows new content while you're at the bottom, never moves under you otherwise, and offers a way back.",
    ...ui("conversation", [], ["stick-to-bottom"]),
    dependencies: deps,
    registryDependencies: ["theme", "button"],
    parts: ["Conversation"],
    usage: `<Conversation>\n  <For each={messages()}>{(m) => <Message from={m.from}>{m.text}</Message>}</For>\n</Conversation>`,
    usageReact: `<Conversation>\n  {messages.map((m) => <Message key={m.id} from={m.from}>{m.text}</Message>)}\n</Conversation>`,
    props: [
      { name: "label", type: "string", description: "Accessible name of the log.", default: "\"Conversation\"" },
      { name: "children", type: "JSX.Element", description: "The messages." },
    ],
    attributes: [{ part: "conversation", attrs: ["data-pinned"] }],
    agent: { actions: ["press"], reads: ["label"], note: "Jump to latest is a button when the reader has scrolled up." },
    controls: [],
  },
  {
    name: "citation",
    title: "Citation",
    type: "registry:ui",
    category: "Agent",
    description: "An inline source marker beside a claim. Hover or focus to preview its sources; several share one marker.",
    ...ui("citation"),
    dependencies: deps,
    registryDependencies: ["theme", "popover"],
    parts: ["Citation"],
    usage: `Rotate refresh tokens on every use<Citation sources={[{ title: "Security Best Current Practice", url: "https://datatracker.ietf.org/doc/html/rfc9700" }]} />.`,
    props: [
      { name: "sources", type: "CitationSource[]", description: "Each has a title and URL, with an optional description." },
    ],
    attributes: [{ part: "popover-trigger", attrs: ["data-open"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open"], note: "Each marker is a Popover named \"Source: host\"." },
    controls: [],
    keyboard: [["Space / Enter", "Open the sources."], ["Esc", "Close."]],
  },
  {
    name: "question-card",
    title: "Question Card",
    type: "registry:ui",
    category: "Agent",
    description: "An agent pauses to ask. Pick an option or write your own; the answer stays on the card as a record.",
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
    agent: { actions: ["setValue", "press"], reads: ["label", "value", "items"], note: "The options are a RadioGroup named by the question. Choose one with setValue, then press Send answer." },
    controls: [{ name: "allowOther", kind: "boolean", default: true }],
    keyboard: [["↑ ↓", "Move between options."], ["Enter", "Send a typed answer."]],
  },
  {
    name: "terminal",
    title: "Terminal",
    type: "registry:ui",
    category: "Agent",
    description: "A command and its streaming output. New lines fade in, earlier ones fold away, and the exit status settles in the header.",
    ...ui("terminal", [], ["readout"]),
    dependencies: deps,
    registryDependencies: ["theme", "button", "status-glyph"],
    parts: ["Terminal"],
    usage: `<Terminal command="pnpm test" status="running" output={log} />`,
    props: [
      { name: "command", type: "string", description: "The command, after a prompt." },
      { name: "output", type: "string", description: "Output so far. Stream by passing a longer string." },
      { name: "status", type: "\"running\" | \"success\" | \"error\"", description: "Run state.", default: "\"success\"" },
      { name: "duration / exitCode", type: "string / number", description: "Shown once finished." },
      { name: "maxLines", type: "number", description: "Lines shown before earlier ones fold.", default: "12" },
    ],
    attributes: [{ part: "terminal", attrs: ["data-status"] }],
    agent: { actions: [], reads: ["label", "value"], note: "A read-only terminal component whose value is its status. Copy command and the fold toggle are pressable buttons." },
    controls: [{ name: "status", kind: "select", options: ["running", "success", "error"], default: "success" }],
  },
  {
    name: "run-status",
    title: "Run Status",
    type: "registry:ui",
    category: "Agent",
    description: "Background agent work in one pill that tells working apart from waiting on you, and opens to every run.",
    ...ui("run-status"),
    dependencies: deps,
    registryDependencies: ["theme", "button", "popover", "status-glyph", "animated-number"],
    parts: ["RunStatus"],
    usage: `<RunStatus runs={runs} onOpenRun={(id) => open(id)} />`,
    props: [
      { name: "runs", type: "BackgroundRun[]", description: "Each run has an id, title, status and optional detail." },
      { name: "onOpenRun", type: "(id: string) => void", description: "Makes each run a button." },
      { name: "label", type: "string", description: "Accessible name and list title.", default: "\"Background runs\"" },
    ],
    attributes: [{ part: "popover-trigger", attrs: ["data-tone", "data-open"] }],
    agent: { actions: ["setOpen", "press"], reads: ["label", "open"], note: "Open the Background runs popover, then press a run." },
    controls: [],
    keyboard: [["Space / Enter", "Open the runs."], ["Esc", "Close."]],
  },
  {
    name: "outcome-summary",
    title: "Outcome Summary",
    type: "registry:ui",
    category: "Agent",
    description: "How sure an agent is about its result: what it verified, what it assumed, and what it couldn't do.",
    ...ui("outcome-summary"),
    dependencies: deps,
    registryDependencies: ["theme", "status-glyph"],
    parts: ["OutcomeSummary"],
    usage: `<OutcomeSummary verified={["Tests pass"]} assumed={["Clients retry once"]} incomplete={["Mobile not tested"]} />`,
    props: [
      { name: "verified", type: "string[]", description: "Checked against something real." },
      { name: "assumed", type: "string[]", description: "Taken as true without checking." },
      { name: "incomplete", type: "string[]", description: "Left undone, and why." },
      { name: "label", type: "string", description: "Accessible name.", default: "\"Outcome\"" },
    ],
    attributes: [{ part: "outcome-summary", attrs: ["data-kind", "data-empty"] }],
    agent: { actions: [], reads: [], note: "Static content." },
    controls: [],
  },
  {
    name: "action-log",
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
      { name: "items", type: "LoggedAction[]", description: "id, title, time, optional detail; reversible defaults to true; undone strikes it through." },
      { name: "onUndo", type: "(id: string) => void", description: "Shows Undo on reversible actions." },
      { name: "label", type: "string", description: "Accessible name.", default: "\"Actions\"" },
    ],
    attributes: [{ part: "action-log", attrs: ["data-undone", "data-permanent"] }],
    agent: { actions: ["press"], reads: ["label"], note: "Each Undo button is named \"Undo: title\"." },
    controls: [],
  },
  {
    name: "suggestions",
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
      { name: "label", type: "string", description: "Accessible name.", default: "\"Suggestions\"" },
    ],
    attributes: [],
    agent: { actions: ["press"], reads: ["label"], note: "Each suggestion is a button named by its text." },
    controls: [],
  },
]

export const components = registry.filter((item) => item.type === "registry:ui")
export const getItem = (name: string) => registry.find((item) => item.name === name)

/** Materialize an installable item: one framework's implementation plus shared files. */
export function filesFor(item: RegistryItem, framework: Framework): RegistryFile[] {
  return [...(item.implementations?.[framework] ?? []), ...item.sharedFiles]
}

/** npm packages for one framework. Styles require no framework runtime. */
export function dependenciesFor(item: RegistryItem, framework: Framework) {
  return item.type === "registry:ui" ? [...FRAMEWORK_INFO[framework].dependencies, ...item.dependencies] : item.dependencies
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
