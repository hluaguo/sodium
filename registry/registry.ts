/**
 * The Sodium registry: one entry per installable item.
 *
 * Everything else is generated from this file: the docs pages, the
 * shadcn-compatible `/r/<name>.json` files, `/r/<name>.md`, `llms.txt`, and the
 * Copy-prompt text agents use to install a component.
 */

export const UI_SDK_VERSION = "^0.1.0-beta.24"
export const SOLID_VERSION = "^2.0.4"

/** Where files land in the user's project. */
export const TARGETS = {
  ui: "src/components/ui",
  styles: "src/styles",
} as const

export type Category = "Foundation" | "Action" | "Input" | "Choice" | "Navigation" | "Disclosure" | "Overlay" | "Display"

/** Display order of categories in docs and llms.txt. */
export const CATEGORIES: Category[] = ["Action", "Input", "Choice", "Navigation", "Disclosure", "Overlay", "Display"]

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

export type RegistryItem = {
  name: string
  title: string
  type: "registry:ui" | "registry:style"
  category: Category
  /** One line: what it is. */
  description: string
  /** Source files, relative to /registry. */
  files: { path: string; target: string }[]
  /** npm packages to install. */
  dependencies: string[]
  /** Other Sodium items this one needs. */
  registryDependencies: string[]
  /** Parts exported by the component file, in the order you compose them. */
  parts?: string[]
  /** The smallest working usage, shown in docs and prompts. */
  usage?: string
  props?: Prop[]
  /** `data-*` state attributes you can style. */
  attributes?: { part: string; attrs: string[] }[]
  /** What an agent can do with it through the ui-sdk agent bridge. */
  agent?: { actions: string[]; reads: string[]; note?: string }
  controls?: Control[]
  /** Keyboard interactions. */
  keyboard?: [keys: string, action: string][]
}

const ui = (name: string, extra: string[] = []) => ({
  files: [name, ...extra].flatMap((file) => [
    { path: `ui/${file}.tsx`, target: `${TARGETS.ui}/${file}.tsx` },
    { path: `ui/${file}.css`, target: `${TARGETS.ui}/${file}.css` },
  ]),
})

const deps = ["solid-js", "@solidjs/web", "@ui-sdk/solid", "@ui-sdk/core"]

export const registry: RegistryItem[] = [
  {
    name: "theme",
    title: "Theme",
    type: "registry:style",
    category: "Foundation",
    description: "Design tokens (color, type, radius, motion) and cascade layers every component reads. Light and dark.",
    files: [{ path: "styles/theme.css", target: `${TARGETS.styles}/sodium.css` }],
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
]

export const components = registry.filter((item) => item.type === "registry:ui")
export const getItem = (name: string) => registry.find((item) => item.name === name)

/** Every item `name` needs, itself last, without repeats. */
export function resolveDependencies(name: string, seen = new Set<string>()): RegistryItem[] {
  const item = getItem(name)
  if (!item || seen.has(name)) return []
  seen.add(name)
  return [...item.registryDependencies.flatMap((dep) => resolveDependencies(dep, seen)), item]
}
