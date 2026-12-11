import { For, lazy, onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import { freeBlocks, getItem, usageFor, type Framework } from "@registry/registry"
// The first catalog family is visible in the initial route snapshot.
import { Example as CommandDemo } from "@registry/solid/examples/command"
import { Example as CopyButtonDemo } from "@registry/solid/examples/copy-button"
import { Example as MagneticActionDemo } from "@registry/solid/examples/magnetic-action"
import { Example as RadialMenuDemo } from "@registry/solid/examples/radial-menu"
import { Example as ReactionBarDemo } from "@registry/solid/examples/reaction-bar"
import { Example as StatefulButtonDemo } from "@registry/solid/examples/stateful-button"
import { Example as ToolbarDemo } from "@registry/solid/examples/toolbar"
import { Button } from "@/components/ui/button"
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxLabel } from "@/components/ui/combobox"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuShortcut, MenuTrigger } from "@/components/ui/menu"
import { Progress } from "@/components/ui/progress"
import { Radio, RadioGroup } from "@/components/ui/radio"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { createToaster, Toaster } from "@/components/ui/toast"
import { Toggle, ToggleGroup } from "@/components/ui/toggle"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input, InputClear, InputGroup } from "@/components/ui/input"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

import { frameworks, regions, wait, type Values } from "./lib/playground-data"

const SegmentedControlDemo = lazy(() =>
  import("@registry/solid/examples/segmented-control").then((m) => ({ default: m.Example })),
)
const RatingDemo = lazy(() => import("@registry/solid/examples/rating").then((m) => ({ default: m.Example })))
const ElasticSliderDemo = lazy(() =>
  import("@registry/solid/examples/elastic-slider").then((m) => ({ default: m.Example })),
)
const TagInputDemo = lazy(() => import("@registry/solid/examples/tag-input").then((m) => ({ default: m.Example })))
const TimeInputDemo = lazy(() => import("@registry/solid/examples/time-input").then((m) => ({ default: m.Example })))
const DateInputDemo = lazy(() => import("@registry/solid/examples/date-input").then((m) => ({ default: m.Example })))
const PasswordStrengthDemo = lazy(() =>
  import("@registry/solid/examples/password-strength").then((m) => ({ default: m.Example })),
)
const InlineSearchDemo = lazy(() =>
  import("@registry/solid/examples/inline-search").then((m) => ({ default: m.Example })),
)
const TokenInputDemo = lazy(() => import("@registry/solid/examples/token-input").then((m) => ({ default: m.Example })))
const FileInputDemo = lazy(() => import("@registry/solid/examples/file-input").then((m) => ({ default: m.Example })))
const WaterfallDemo = lazy(() => import("@registry/solid/examples/waterfall").then((m) => ({ default: m.Example })))
const TimelineDemo = lazy(() => import("@registry/solid/examples/timeline").then((m) => ({ default: m.Example })))
const ResizableDemo = lazy(() => import("@registry/solid/examples/resizable").then((m) => ({ default: m.Example })))
const TreeDemo = lazy(() => import("@registry/solid/examples/tree").then((m) => ({ default: m.Example })))
const ColorPickerDemo = lazy(() =>
  import("@registry/solid/examples/color-picker").then((m) => ({ default: m.Example })),
)
const CodeBlockDemo = lazy(() => import("@registry/solid/examples/code-block").then((m) => ({ default: m.Example })))
const JsonViewerDemo = lazy(() => import("@registry/solid/examples/json-viewer").then((m) => ({ default: m.Example })))
const MeterDemo = lazy(() => import("@registry/solid/examples/meter").then((m) => ({ default: m.Example })))
const NumberInputDemo = lazy(() =>
  import("@registry/solid/examples/number-input").then((m) => ({ default: m.Example })),
)
const DatePickerDemo = lazy(() => import("@registry/solid/examples/date-picker").then((m) => ({ default: m.Example })))
const PasswordInputDemo = lazy(() =>
  import("@registry/solid/examples/password-input").then((m) => ({ default: m.Example })),
)
const OtpInputDemo = lazy(() => import("@registry/solid/examples/otp-input").then((m) => ({ default: m.Example })))

const FloatingDockDemo = lazy(() =>
  import("@registry/solid/examples/floating-dock").then((m) => ({ default: m.Example })),
)
const DisclosurePillDemo = lazy(() =>
  import("@registry/solid/examples/disclosure-pill").then((m) => ({ default: m.Example })),
)
const AnimatedNumberDemo = lazy(() =>
  import("@registry/solid/examples/animated-number").then((m) => ({ default: m.Example })),
)
const LocalTimeDemo = lazy(() => import("@registry/solid/examples/local-time").then((m) => ({ default: m.Example })))
const ThemeSwitchDemo = lazy(() =>
  import("@registry/solid/examples/theme-switch").then((m) => ({ default: m.Example })),
)
const StatusIndicatorDemo = lazy(() =>
  import("@registry/solid/examples/status-indicator").then((m) => ({ default: m.Example })),
)
const FuseUndoButtonDemo = lazy(() =>
  import("@registry/solid/examples/fuse-undo-button").then((m) => ({ default: m.Example })),
)
const RotationDialDemo = lazy(() =>
  import("@registry/solid/examples/rotation-dial").then((m) => ({ default: m.Example })),
)
const SlideToConfirmDemo = lazy(() =>
  import("@registry/solid/examples/slide-to-confirm").then((m) => ({ default: m.Example })),
)
const HoldToConfirmDemo = lazy(() =>
  import("@registry/solid/examples/hold-to-confirm").then((m) => ({ default: m.Example })),
)
const InlineEditableTextDemo = lazy(() =>
  import("@registry/solid/examples/inline-editable-text").then((m) => ({ default: m.Example })),
)
const ModelSelectorDemo = lazy(() =>
  import("@registry/solid/examples/model-selector").then((m) => ({ default: m.Example })),
)
const EffortSelectorDemo = lazy(() =>
  import("@registry/solid/examples/effort-selector").then((m) => ({ default: m.Example })),
)
const MultiSelectTagsDemo = lazy(() =>
  import("@registry/solid/examples/multi-select-tags").then((m) => ({ default: m.Example })),
)
const ContextUsageMeterDemo = lazy(() =>
  import("@registry/solid/examples/context-usage-meter").then((m) => ({ default: m.Example })),
)
const UploadProgressCardDemo = lazy(() =>
  import("@registry/solid/examples/upload-progress-card").then((m) => ({ default: m.Example })),
)
const InteractiveMetricCardDemo = lazy(() =>
  import("@registry/solid/examples/interactive-metric-card").then((m) => ({ default: m.Example })),
)
const ExpandableNotificationDemo = lazy(() =>
  import("@registry/solid/examples/expandable-notification").then((m) => ({ default: m.Example })),
)

const BentoGridDemo = lazy(() => import("@registry/solid/examples/bento-grid").then((m) => ({ default: m.Example })))
const ReorderListDemo = lazy(() =>
  import("@registry/solid/examples/reorder-list").then((m) => ({ default: m.Example })),
)
const ProgressRingDemo = lazy(() =>
  import("@registry/solid/examples/progress-ring").then((m) => ({ default: m.Example })),
)
const CollapsibleStackDemo = lazy(() =>
  import("@registry/solid/examples/collapsible-stack").then((m) => ({ default: m.Example })),
)
const InlineConfirmDemo = lazy(() =>
  import("@registry/solid/examples/inline-confirm").then((m) => ({ default: m.Example })),
)

const StatusGlyphDemo = lazy(() =>
  import("@registry/solid/examples/status-glyph").then((m) => ({ default: m.Example })),
)
const DotMatrixDemo = lazy(() => import("@registry/solid/examples/dot-matrix").then((m) => ({ default: m.Example })))
const ThinkingIndicatorDemo = lazy(() =>
  import("@registry/solid/examples/thinking-indicator").then((m) => ({ default: m.Example })),
)
const VoiceVisualizerDemo = lazy(() =>
  import("@registry/solid/examples/voice-visualizer").then((m) => ({ default: m.Example })),
)
const ReasoningDemo = lazy(() => import("@registry/solid/examples/reasoning").then((m) => ({ default: m.Example })))
const ToolCallDemo = lazy(() => import("@registry/solid/examples/tool-call").then((m) => ({ default: m.Example })))
const PlanDemo = lazy(() => import("@registry/solid/examples/plan").then((m) => ({ default: m.Example })))
const ApprovalRequestDemo = lazy(() =>
  import("@registry/solid/examples/approval-request").then((m) => ({ default: m.Example })),
)
const PromptComposerDemo = lazy(() =>
  import("@registry/solid/examples/prompt-composer").then((m) => ({ default: m.Example })),
)
const DiffReviewDemo = lazy(() => import("@registry/solid/examples/diff-review").then((m) => ({ default: m.Example })))
const MessageDemo = lazy(() => import("@registry/solid/examples/message").then((m) => ({ default: m.Example })))
const ConversationDemo = lazy(() =>
  import("@registry/solid/examples/conversation").then((m) => ({ default: m.Example })),
)
const CitationDemo = lazy(() => import("@registry/solid/examples/citation").then((m) => ({ default: m.Example })))
const QuestionCardDemo = lazy(() =>
  import("@registry/solid/examples/question-card").then((m) => ({ default: m.Example })),
)
const TerminalDemo = lazy(() => import("@registry/solid/examples/terminal").then((m) => ({ default: m.Example })))
const RunStatusDemo = lazy(() => import("@registry/solid/examples/run-status").then((m) => ({ default: m.Example })))
const OutcomeSummaryDemo = lazy(() =>
  import("@registry/solid/examples/outcome-summary").then((m) => ({ default: m.Example })),
)
const ActionLogDemo = lazy(() => import("@registry/solid/examples/action-log").then((m) => ({ default: m.Example })))
const SuggestionsDemo = lazy(() => import("@registry/solid/examples/suggestions").then((m) => ({ default: m.Example })))

const StepperDemo = lazy(() => import("@registry/solid/examples/stepper").then((m) => ({ default: m.Example })))
const PaginationDemo = lazy(() => import("@registry/solid/examples/pagination").then((m) => ({ default: m.Example })))
const HoverCardDemo = lazy(() => import("@registry/solid/examples/hover-card").then((m) => ({ default: m.Example })))
const NavigationRailDemo = lazy(() =>
  import("@registry/solid/examples/navigation-rail").then((m) => ({ default: m.Example })),
)
const BreadcrumbTrailDemo = lazy(() =>
  import("@registry/solid/examples/breadcrumb-trail").then((m) => ({ default: m.Example })),
)

type Playground = {
  /** Renders the component from the current control values. */
  Demo: (props: { v: Values }) => JSX.Element
  /** The JSX for the current values, shown under the preview. */
  snippet: (v: Values, framework?: Framework) => string
  /** A starting `act` call for the Agent console. */
  steps: string
}

/** Renders `name="value"` / `name` / nothing, skipping defaults. */
function attrs(v: Values, defaults: Values, keys: string[]) {
  return keys
    .map((key) => {
      const value = v[key]
      if (value === defaults[key]) return ""
      if (value === true) return ` ${key}`
      if (value === false) return ` ${key}={false}`
      return ` ${key}="${value}"`
    })
    .join("")
}

function ToastDemo(props: { v: Values }) {
  const toaster = createToaster()
  onSettled(() => () => {
    toaster.dismiss()
  })
  return (
    <>
      <Button
        variant="outline"
        onClick={() =>
          toaster(props.v.title, {
            description: "Live at apollo.sodium.dev",
            type: props.v.type,
            action: props.v.withAction ? { label: "Undo" } : undefined,
          })
        }
      >
        Show toast
      </Button>
      <Toaster toaster={toaster} />
    </>
  )
}

export const playgrounds: Record<string, Playground> = {
  "floating-dock": {
    Demo: () => <FloatingDockDemo />,
    snippet: () => '<FloatingDock items={destinations} defaultValue="overview" onValueChange={navigate} />',
    steps: JSON.stringify([{ ref: "Files", action: "setPressed", args: [true] }], null, 2),
  },
  "disclosure-pill": {
    Demo: () => <DisclosurePillDemo />,
    snippet: () => '<DisclosurePill label="Projects" options={filters} defaultValue="all" onValueChange={filter} />',
    steps: JSON.stringify(
      [
        { ref: "Projects All projects", action: "setOpen", args: [true] },
        { ref: "Active", action: "setPressed", args: [true] },
      ],
      null,
      2,
    ),
  },
  "segmented-control": {
    Demo: (props) => <SegmentedControlDemo size={props.v.size} />,
    snippet: (v) =>
      `<SegmentedControl aria-label="View mode" size="${v.size}" defaultValue="overview">\n  <SegmentedControlItem value="overview">Overview</SegmentedControlItem>\n  <SegmentedControlItem value="activity">Activity</SegmentedControlItem>\n  <SegmentedControlItem value="settings">Settings</SegmentedControlItem>\n</SegmentedControl>`,
    steps: `[{"ref":"View mode","action":"setValue","args":["activity"]}]`,
  },
  rating: {
    Demo: (props) => <RatingDemo size={props.v.size} shape={props.v.shape} allowHalf={props.v.allowHalf} />,
    snippet: (v) =>
      `<Rating aria-label="Experience" defaultValue={4} max={5} size="${v.size}" shape="${v.shape}"${v.allowHalf ? " allowHalf" : ""} showScore />`,
    steps: `[{"ref":"Experience","action":"setValue","args":[5]}]`,
  },
  "elastic-slider": {
    Demo: (props) => <ElasticSliderDemo ticks={Number(props.v.ticks)} />,
    snippet: (v) =>
      `<ElasticSlider label="Export quality" defaultValue={70} min={0} max={100} unit="%" ticks={${v.ticks}} />`,
    steps: `[{"ref":"Export quality","action":"setValue","args":[85]}]`,
  },
  toolbar: {
    Demo: () => <ToolbarDemo />,
    snippet: () => usageFor(getItem("toolbar")!, "solid") ?? "",
    steps: `[\n  {"ref": "Text styles", "action": "setValue", "args": [["Bold", "Italic"]]},\n  {"ref": "Alignment", "action": "setValue", "args": [["center"]]}\n]`,
  },
  stepper: {
    Demo: () => <StepperDemo />,
    snippet: () => getItem("stepper")!.usage!,
    steps: `[
  {"ref": "Continue to Workspace", "action": "press"},
  {"ref": "Continue to Permissions", "action": "press"},
  {"ref": "Continue to Review", "action": "press"},
  {"ref": "Complete Workspace setup", "action": "press"}
]`,
  },
  "radial-menu": {
    Demo: () => <RadialMenuDemo />,
    snippet: () => getItem("radial-menu")!.usage!,
    steps: `[
  {"ref": "Quick actions", "action": "press"},
  {"ref": "Share", "action": "press"}
]`,
  },
  pagination: {
    Demo: (props) => <PaginationDemo compact={props.v.compact} />,
    snippet: (v) =>
      `<Pagination aria-label="Catalog pages" total={120} pageSize={10} defaultPage={3}${v.compact ? " compact" : ""} />`,
    steps: `[\n  {"ref": "Catalog pages", "action": "setPage", "args": [6]}\n]`,
  },
  "hover-card": {
    Demo: () => <HoverCardDemo />,
    snippet: () => usageFor(getItem("hover-card")!, "solid") ?? "",
    steps: `[\n  {"ref": "Alex Morgan", "action": "setOpen", "args": [true]}\n]`,
  },
  "navigation-rail": {
    Demo: (props) => <NavigationRailDemo orientation={props.v.orientation} />,
    snippet: (v) =>
      `<NavigationRail sections={sections} value="button" orientation="${v.orientation}" onSelect={navigate} />`,
    steps: `[\n  {"ref": "Product navigation", "action": "setValue", "args": ["motion"]}\n]`,
  },
  "breadcrumb-trail": {
    Demo: () => <BreadcrumbTrailDemo />,
    snippet: () => usageFor(getItem("breadcrumb-trail")!, "solid") ?? "",
    steps: `[\n  {"ref": "Show hidden path segments", "action": "setOpen", "args": [true]},\n  {"ref": "Show hidden path segments", "action": "press", "args": ["Design System"]}\n]`,
  },

  button: {
    Demo: (props) => (
      <Button variant={props.v.variant} size={props.v.size} disabled={props.v.disabled} onClick={() => wait(1200)}>
        <svg
          data-show="idle"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 3h8l2 2v8H3zM6 3v4h4V3M5.5 13v-3.5h5V13" />
        </svg>
        <svg
          data-show="pending"
          data-sd-spinner
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M14 8a6 6 0 1 1-4.2-5.7" />
        </svg>
        <span>{props.v.label}</span>
      </Button>
    ),
    snippet: (v) =>
      `<Button${attrs(v, { variant: "primary", size: "md", disabled: false }, ["variant", "size", "disabled"])} onClick={save}>\n  ${v.label}\n</Button>`,
    steps: `[\n  { "ref": "Save changes", "action": "press" }\n]`,
  },

  input: {
    Demo: (props) => (
      <div style={{ width: "min(100%, 18rem)" }}>
        <InputGroup>
          <Input
            aria-label="Project name"
            size={props.v.size}
            placeholder={props.v.placeholder}
            disabled={props.v.disabled}
          />
          {props.v.clearable ? <InputClear /> : null}
        </InputGroup>
      </div>
    ),
    snippet: (v) => {
      const input = `<Input aria-label="Project name"${attrs(v, { size: "md", disabled: false }, ["size", "disabled"])} placeholder="${v.placeholder}" />`
      return v.clearable ? `<InputGroup>\n  ${input}\n  <InputClear />\n</InputGroup>` : input
    },
    steps: `[\n  { "ref": "Project name", "action": "setValue", "args": ["Atlas"] }\n]`,
  },

  checkbox: {
    Demo: (props) => (
      <label>
        <Checkbox checked={props.v.indeterminate ? "indeterminate" : undefined} disabled={props.v.disabled} />
        {props.v.label}
      </label>
    ),
    snippet: (v) =>
      `<label>\n  <Checkbox${v.indeterminate ? ` checked="indeterminate"` : ""}${v.disabled ? " disabled" : ""} />\n  ${v.label}\n</label>`,
    steps: `[\n  { "ref": "Email me about new releases", "action": "setChecked", "args": [true] }\n]`,
  },

  switch: {
    Demo: (props) => (
      <label>
        <Switch size={props.v.size} disabled={props.v.disabled} />
        {props.v.label}
      </label>
    ),
    snippet: (v) =>
      `<label>\n  <Switch${attrs(v, { size: "md", disabled: false }, ["size", "disabled"])} />\n  ${v.label}\n</label>`,
    steps: `[\n  { "ref": "Auto-deploy on push", "action": "setChecked", "args": [true] }\n]`,
  },

  tabs: {
    Demo: (props) => (
      <Tabs defaultValue="overview" style={{ width: "min(100%, 24rem)" }}>
        <TabsList variant={props.v.variant} aria-label="Project">
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="deployments">Deployments</TabsTab>
          <TabsTab value="settings">Settings</TabsTab>
        </TabsList>
        <TabsPanel value="overview">Traffic is up 12% this week.</TabsPanel>
        <TabsPanel value="deployments">3 deployments today, all healthy.</TabsPanel>
        <TabsPanel value="settings">Domains, environment variables and members.</TabsPanel>
      </Tabs>
    ),
    snippet: (v) =>
      `<Tabs defaultValue="overview">\n  <TabsList${v.variant === "segmented" ? "" : ` variant="${v.variant}"`} aria-label="Project">\n    <TabsTab value="overview">Overview</TabsTab>\n    <TabsTab value="deployments">Deployments</TabsTab>\n    <TabsTab value="settings">Settings</TabsTab>\n  </TabsList>\n  <TabsPanel value="overview">…</TabsPanel>\n</Tabs>`,
    steps: `[\n  { "ref": "Project", "action": "setValue", "args": ["Settings"] }\n]`,
  },

  dialog: {
    Demo: (props) => (
      <Dialog dismissible={props.v.dismissible}>
        <DialogTrigger>{props.v.title}</DialogTrigger>
        <DialogContent showClose={props.v.showClose}>
          <DialogHeader>
            <DialogTitle>{props.v.title}</DialogTitle>
            <DialogDescription>Links to the old name keep working.</DialogDescription>
          </DialogHeader>
          <Input aria-label="New name" defaultValue="Apollo" />
          <DialogFooter>
            <DialogClose>Cancel</DialogClose>
            <DialogClose variant="primary" value="save">
              Save
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    ),
    snippet: (v) =>
      `<Dialog${v.dismissible ? "" : " dismissible={false}"}>\n  <DialogTrigger>${v.title}</DialogTrigger>\n  <DialogContent${v.showClose ? "" : " showClose={false}"}>\n    <DialogHeader>\n      <DialogTitle>${v.title}</DialogTitle>\n      <DialogDescription>Links to the old name keep working.</DialogDescription>\n    </DialogHeader>\n    <DialogFooter>\n      <DialogClose>Cancel</DialogClose>\n      <DialogClose variant="primary" value="save">Save</DialogClose>\n    </DialogFooter>\n  </DialogContent>\n</Dialog>`,
    steps: `[\n  { "ref": "Rename project", "action": "setOpen", "args": [true] },\n  { "ref": "New name", "action": "setValue", "args": ["Atlas"] }\n]`,
  },

  popover: {
    Demo: (props) => (
      <Popover openOnHover={props.v.openOnHover}>
        <PopoverTrigger>Share</PopoverTrigger>
        <PopoverContent side={props.v.side} align={props.v.align}>
          <PopoverTitle>Share this project</PopoverTitle>
          <PopoverDescription>Anyone with the link can view it.</PopoverDescription>
          <div>
            <PopoverClose>Done</PopoverClose>
          </div>
        </PopoverContent>
      </Popover>
    ),
    snippet: (v) =>
      `<Popover${v.openOnHover ? " openOnHover" : ""}>\n  <PopoverTrigger>Share</PopoverTrigger>\n  <PopoverContent${attrs(v, { side: "bottom", align: "center" }, ["side", "align"])}>\n    <PopoverTitle>Share this project</PopoverTitle>\n    <PopoverDescription>Anyone with the link can view it.</PopoverDescription>\n  </PopoverContent>\n</Popover>`,
    steps: `[\n  { "ref": "Share", "action": "setOpen", "args": [true] }\n]`,
  },

  select: {
    Demo: (props) => (
      <div style={{ width: "14rem" }}>
        <Select items={regions} placeholder={props.v.placeholder} disabled={props.v.disabled}>
          <SelectLabel>Region</SelectLabel>
          <SelectTrigger />
          <SelectContent>
            <For each={regions}>{(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}</For>
          </SelectContent>
        </Select>
      </div>
    ),
    snippet: (v, framework) => {
      const items =
        framework === "react"
          ? `    {regions.map((r) => (\n      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>\n    ))}`
          : `    <For each={regions}>\n      {(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}\n    </For>`
      return `<Select items={regions} placeholder="${v.placeholder}"${v.disabled ? " disabled" : ""}>\n  <SelectLabel>Region</SelectLabel>\n  <SelectTrigger />\n  <SelectContent>\n${items}\n  </SelectContent>\n</Select>`
    },
    steps: `[\n  { "ref": "Region", "action": "setValue", "args": ["Asia Pacific"] }\n]`,
  },
  field: {
    Demo: (props) => (
      <form style={{ width: "min(100%, 18rem)" }} onSubmit={(e) => e.preventDefault()}>
        <Field invalid={props.v.invalid}>
          <FieldLabel>{props.v.label}</FieldLabel>
          <Input placeholder="ada" />
          <FieldDescription>{props.v.description}</FieldDescription>
          <FieldError>{props.v.invalid ? "That handle is taken." : undefined}</FieldError>
        </Field>
      </form>
    ),
    snippet: (v) =>
      `<Field${v.invalid ? " invalid" : ""}>\n  <FieldLabel>${v.label}</FieldLabel>\n  <Input />\n  <FieldDescription>${v.description}</FieldDescription>\n  <FieldError />\n</Field>`,
    steps: `[\n  { "ref": "Handle", "action": "setValue", "args": ["ada"] }\n]`,
  },

  textarea: {
    Demo: (props) => (
      <div style={{ width: "min(100%, 22rem)" }}>
        <Textarea
          aria-label="Release notes"
          placeholder={props.v.placeholder}
          autosize={props.v.autosize}
          disabled={props.v.disabled}
        />
      </div>
    ),
    snippet: (v) =>
      `<Textarea aria-label="Release notes" placeholder="${v.placeholder}"${v.autosize ? "" : " autosize={false}"}${v.disabled ? " disabled" : ""} />`,
    steps: `[\n  { "ref": "Release notes", "action": "setValue", "args": ["Faster builds.\\nNew Drawer component."] }\n]`,
  },

  radio: {
    Demo: (props) => (
      <RadioGroup aria-label="Plan" defaultValue="pro" orientation={props.v.orientation} disabled={props.v.disabled}>
        <label>
          <Radio value="hobby" />
          Hobby
        </label>
        <label>
          <Radio value="pro" />
          Pro
        </label>
        <label>
          <Radio value="enterprise" />
          Enterprise
        </label>
      </RadioGroup>
    ),
    snippet: (v) =>
      `<RadioGroup aria-label="Plan" defaultValue="pro"${v.orientation === "vertical" ? "" : ` orientation="${v.orientation}"`}${v.disabled ? " disabled" : ""}>\n  <label><Radio value="hobby" /> Hobby</label>\n  <label><Radio value="pro" /> Pro</label>\n  <label><Radio value="enterprise" /> Enterprise</label>\n</RadioGroup>`,
    steps: `[\n  { "ref": "Plan", "action": "setValue", "args": ["Enterprise"] }\n]`,
  },

  toggle: {
    Demo: (props) => (
      <ToggleGroup aria-label="Text style" variant={props.v.variant} size={props.v.size} multiple={props.v.multiple}>
        <Toggle value="bold" aria-label="Bold">
          <strong>B</strong>
        </Toggle>
        <Toggle value="italic" aria-label="Italic">
          <em style={{ "font-family": "Georgia, serif" }}>I</em>
        </Toggle>
        <Toggle value="underline" aria-label="Underline">
          <u>U</u>
        </Toggle>
      </ToggleGroup>
    ),
    snippet: (v) =>
      `<ToggleGroup aria-label="Text style"${attrs(v, { variant: "outline", size: "md", multiple: false }, ["variant", "size", "multiple"])}>\n  <Toggle value="bold" aria-label="Bold">B</Toggle>\n  <Toggle value="italic" aria-label="Italic">I</Toggle>\n  <Toggle value="underline" aria-label="Underline">U</Toggle>\n</ToggleGroup>`,
    steps: `[\n  { "ref": "Bold", "action": "setPressed", "args": [true] }\n]`,
  },

  slider: {
    Demo: (props) => (
      <div style={{ width: "min(100%, 20rem)" }}>
        {props.v.range ? (
          <Slider
            label={props.v.label}
            thumbLabels={["Minimum", "Maximum"]}
            defaultValue={[25, 75]}
            showValue={props.v.showValue}
            disabled={props.v.disabled}
          />
        ) : (
          <Slider label={props.v.label} defaultValue={60} showValue={props.v.showValue} disabled={props.v.disabled} />
        )}
      </div>
    ),
    snippet: (v) =>
      v.range
        ? `<Slider label="${v.label}" thumbLabels={["Minimum", "Maximum"]} defaultValue={[25, 75]}${v.showValue ? " showValue" : ""}${v.disabled ? " disabled" : ""} />`
        : `<Slider label="${v.label}" defaultValue={60}${v.showValue ? " showValue" : ""}${v.disabled ? " disabled" : ""} />`,
    steps: `[\n  { "ref": "Volume", "action": "setValue", "args": [85] }\n]`,
  },

  accordion: {
    Demo: (props) => (
      <Accordion aria-label="Project settings" multiple={props.v.multiple} style={{ width: "min(100%, 24rem)" }}>
        <AccordionItem value="billing">
          <AccordionTrigger>Billing</AccordionTrigger>
          <AccordionPanel>Invoices go out on the 1st. Change the card any time.</AccordionPanel>
        </AccordionItem>
        <AccordionItem value="members">
          <AccordionTrigger>Members</AccordionTrigger>
          <AccordionPanel>Invite teammates by email. Roles: viewer, editor, admin.</AccordionPanel>
        </AccordionItem>
        <AccordionItem value="danger">
          <AccordionTrigger>Danger zone</AccordionTrigger>
          <AccordionPanel>Transfer or delete the project.</AccordionPanel>
        </AccordionItem>
      </Accordion>
    ),
    snippet: (v) =>
      `<Accordion aria-label="Project settings"${v.multiple ? " multiple" : ""}>\n  <AccordionItem value="billing">\n    <AccordionTrigger>Billing</AccordionTrigger>\n    <AccordionPanel>…</AccordionPanel>\n  </AccordionItem>\n  …\n</Accordion>`,
    steps: `[\n  { "ref": "Members", "action": "open" }\n]`,
  },

  collapsible: {
    Demo: (props) => (
      <Collapsible style={{ width: "min(100%, 20rem)" }}>
        <CollapsibleTrigger>{props.v.label}</CollapsibleTrigger>
        <CollapsiblePanel>
          <label style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
            <Switch />
            Skip build cache
          </label>
        </CollapsiblePanel>
      </Collapsible>
    ),
    snippet: (v) =>
      `<Collapsible>\n  <CollapsibleTrigger>${v.label}</CollapsibleTrigger>\n  <CollapsiblePanel>…</CollapsiblePanel>\n</Collapsible>`,
    steps: `[\n  { "ref": "Skip build cache", "action": "setChecked", "args": [true] }\n]`,
  },

  separator: {
    Demo: (props) => (
      <div
        style={{
          display: "flex",
          "flex-direction": props.v.orientation === "vertical" ? "row" : "column",
          gap: "0.75rem",
          "align-items": props.v.orientation === "vertical" ? "center" : "stretch",
          width: "min(100%, 16rem)",
          "font-size": "0.875rem",
        }}
      >
        <span>Overview</span>
        <Separator orientation={props.v.orientation} />
        <span>Settings</span>
      </div>
    ),
    snippet: (v) => (v.orientation === "vertical" ? `<Separator orientation="vertical" />` : `<Separator />`),
    steps: `[]`,
  },

  tooltip: {
    Demo: (props) => (
      <Tooltip>
        <TooltipTrigger size="icon" aria-label="Copy link">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
            <path d="M10.5 5.5v-2A1.5 1.5 0 0 0 9 2H4a1.5 1.5 0 0 0-1.5 1.5V9A1.5 1.5 0 0 0 4 10.5h1.5" />
          </svg>
        </TooltipTrigger>
        <TooltipContent side={props.v.side} arrow={props.v.arrow}>
          {props.v.text}
        </TooltipContent>
      </Tooltip>
    ),
    snippet: (v) =>
      `<Tooltip>\n  <TooltipTrigger size="icon" aria-label="Copy link"><CopyIcon /></TooltipTrigger>\n  <TooltipContent${v.side === "top" ? "" : ` side="${v.side}"`}${v.arrow ? " arrow" : ""}>${v.text}</TooltipContent>\n</Tooltip>`,
    steps: `[\n  { "ref": "Copy link", "action": "press" }\n]`,
  },

  menu: {
    Demo: (props) => (
      <Menu>
        <MenuTrigger>Project actions</MenuTrigger>
        <MenuContent side={props.v.side} align={props.v.align}>
          <MenuItem value="rename">
            Rename<MenuShortcut>R</MenuShortcut>
          </MenuItem>
          <MenuItem value="duplicate">
            Duplicate<MenuShortcut>⌘D</MenuShortcut>
          </MenuItem>
          <MenuSeparator />
          <MenuItem value="delete" data-destructive>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
    ),
    snippet: (v) =>
      `<Menu onAction={run}>\n  <MenuTrigger>Project actions</MenuTrigger>\n  <MenuContent${attrs(v, { side: "bottom", align: "start" }, ["side", "align"])}>\n    <MenuItem value="rename">Rename<MenuShortcut>R</MenuShortcut></MenuItem>\n    <MenuItem value="duplicate">Duplicate</MenuItem>\n    <MenuSeparator />\n    <MenuItem value="delete" data-destructive>Delete</MenuItem>\n  </MenuContent>\n</Menu>`,
    steps: `[\n  { "ref": "Project actions", "action": "press", "args": ["Duplicate"] }\n]`,
  },

  "alert-dialog": {
    Demo: (props) => (
      <AlertDialog>
        <AlertDialogTrigger variant="danger">Delete project</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{props.v.title}</AlertDialogTitle>
            <AlertDialogDescription>Its deployments and domains are removed for everyone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>Cancel</AlertDialogClose>
            <AlertDialogClose variant="danger" value="confirm">
              {props.v.confirmLabel}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
    snippet: (v) =>
      `<AlertDialog>\n  <AlertDialogTrigger variant="danger">Delete project</AlertDialogTrigger>\n  <AlertDialogContent>\n    <AlertDialogHeader>\n      <AlertDialogTitle>${v.title}</AlertDialogTitle>\n      <AlertDialogDescription>…</AlertDialogDescription>\n    </AlertDialogHeader>\n    <AlertDialogFooter>\n      <AlertDialogClose>Cancel</AlertDialogClose>\n      <AlertDialogClose variant="danger" value="confirm">${v.confirmLabel}</AlertDialogClose>\n    </AlertDialogFooter>\n  </AlertDialogContent>\n</AlertDialog>`,
    steps: `[\n  { "ref": "Delete project", "action": "setOpen", "args": [true] }\n]`,
  },

  drawer: {
    Demo: (props) => (
      <Drawer side={props.v.side}>
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Filter deployments</DrawerTitle>
            <DrawerDescription>Drag or press Escape to close.</DrawerDescription>
          </DrawerHeader>
          <label>
            <Checkbox defaultChecked />
            Production only
          </label>
          <DrawerFooter>
            <DrawerClose>Cancel</DrawerClose>
            <DrawerClose variant="primary">Apply</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    ),
    snippet: (v) =>
      `<Drawer${v.side === "bottom" ? "" : ` side="${v.side}"`}>\n  <DrawerTrigger>Filters</DrawerTrigger>\n  <DrawerContent>\n    <DrawerHeader>\n      <DrawerTitle>Filter deployments</DrawerTitle>\n    </DrawerHeader>\n    …\n    <DrawerFooter>\n      <DrawerClose variant="primary">Apply</DrawerClose>\n    </DrawerFooter>\n  </DrawerContent>\n</Drawer>`,
    steps: `[\n  { "ref": "Filters", "action": "setOpen", "args": [true] }\n]`,
  },

  toast: {
    Demo: ToastDemo,
    snippet: (v) =>
      `toast("${v.title}", {\n  description: "Live at apollo.sodium.dev",${v.type === "default" ? "" : `\n  type: "${v.type}",`}${v.withAction ? `\n  action: { label: "Undo", onAction: undo },` : ""}\n})`,
    steps: `[\n  { "ref": "Show toast", "action": "press" }\n]`,
  },

  avatar: {
    Demo: (props) => (
      <Avatar size={props.v.size} shape={props.v.shape}>
        <AvatarImage
          src={props.v.broken ? "/missing.png" : "https://avatars.githubusercontent.com/u/79226042?v=4"}
          alt="Solid"
        />
        <AvatarFallback>SO</AvatarFallback>
      </Avatar>
    ),
    snippet: (v) =>
      `<Avatar${attrs(v, { size: "md", shape: "circle" }, ["size", "shape"])}>\n  <AvatarImage src={user.photo} alt={user.name} />\n  <AvatarFallback>SO</AvatarFallback>\n</Avatar>`,
    steps: `[]`,
  },

  progress: {
    Demo: (props) => (
      <div style={{ width: "min(100%, 20rem)" }}>
        <Progress
          label="Uploading assets"
          value={props.v.value === "indeterminate" ? null : Number(props.v.value)}
          showValue={props.v.showValue}
        />
      </div>
    ),
    snippet: (v) =>
      `<Progress label="Uploading assets" value={${v.value === "indeterminate" ? "null" : v.value}}${v.showValue ? " showValue" : ""} />`,
    steps: `[]`,
  },

  combobox: {
    Demo: (props) => (
      <div style={{ width: "16rem" }}>
        <Combobox items={frameworks} disabled={props.v.disabled}>
          <ComboboxLabel>Framework</ComboboxLabel>
          <ComboboxInput placeholder={props.v.placeholder} />
          <ComboboxContent>
            <For each={frameworks}>
              {(f) => (
                <ComboboxItem value={f.value} label={f.label}>
                  {f.label}
                </ComboboxItem>
              )}
            </For>
          </ComboboxContent>
        </Combobox>
      </div>
    ),
    snippet: (v, framework) => {
      const items =
        framework === "react"
          ? `    {frameworks.map((f) => (\n      <ComboboxItem key={f.value} value={f.value} label={f.label}>{f.label}</ComboboxItem>\n    ))}`
          : `    <For each={frameworks}>\n      {(f) => <ComboboxItem value={f.value} label={f.label}>{f.label}</ComboboxItem>}\n    </For>`
      return `<Combobox items={frameworks}${v.disabled ? " disabled" : ""}>\n  <ComboboxLabel>Framework</ComboboxLabel>\n  <ComboboxInput placeholder="${v.placeholder}" />\n  <ComboboxContent>\n${items}\n  </ComboboxContent>\n</Combobox>`
    },
    steps: `[\n  { "ref": "Framework", "action": "setValue", "args": ["Astro"] }\n]`,
  },
  command: {
    Demo: (props) => <CommandDemo placeholder={props.v.placeholder} filter={props.v.filter} />,
    snippet: (v) =>
      `<Command filter="${v.filter}">\n  <CommandInput aria-label="Project commands" placeholder=${JSON.stringify(v.placeholder)} />\n  <CommandEmpty>No matching commands.</CommandEmpty>\n  <CommandList>\n    <CommandItem value="new-project">New project</CommandItem>\n    <CommandItem value="settings">Settings</CommandItem>\n  </CommandList>\n</Command>`,
    steps: `[
  {"ref": "Project commands", "action": "setQuery", "args": ["settings"]},
  {"ref": "Project commands", "action": "run", "args": ["settings"]}
]`,
  },
  "token-input": {
    Demo: (props) => <TokenInputDemo placeholder={props.v.placeholder} readOnly={props.v.readOnly} />,
    snippet: (v) =>
      `<TokenInput${v.readOnly ? " readOnly" : ""} defaultValue={["Summarize ", { type: "file", value: "brief.md", label: "brief.md" }]}>\n  <TokenInputEditor aria-label="Prompt" placeholder=${JSON.stringify(v.placeholder)} />\n  <TriggerMenu triggers={[{ char: "@", type: "mention", items: people }]} />\n</TokenInput>`,
    steps: `[
  {"ref": "Prompt", "action": "setValue", "args": [["Review ", {"type": "file", "value": "notes.md", "label": "notes.md"}]]}
]`,
  },
  "file-input": {
    Demo: (props) => <FileInputDemo multiple={props.v.multiple} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<FileInput aria-label="Attachments"${v.multiple ? " multiple" : ""}${v.disabled ? " disabled" : ""} maxFiles={3} maxSize={5000000}>\n  <FileInputDropzone>\n    <FileInputTrigger>Browse files</FileInputTrigger>\n  </FileInputDropzone>\n  <FileInputList aria-label="Attached files">\n    <FileInputItem>{({ file }) => (<>\n      <span>{file.name}</span><span>{formatFileSize(file.size)}</span>\n      <FileInputItemRemove>Remove</FileInputItemRemove>\n    </>)}</FileInputItem>\n  </FileInputList>\n</FileInput>`,
    steps: `[
  {"ref": "Attachments", "action": "removeFile", "args": ["brief.txt"]}
]`,
  },
  waterfall: {
    Demo: (props) => <WaterfallDemo zoom={props.v.zoom} />,
    snippet: (v) =>
      `<Waterfall aria-label="Agent run" items={spans} defaultExpanded={["retrieve"]} range={[0, ${v.zoom === "detail" ? 800 : 1600}]} />`,
    steps: `[
  {"ref": "Agent run", "action": "collapse", "args": ["retrieve"]},
  {"ref": "Agent run", "action": "expand", "args": ["retrieve"]},
  {"ref": "Agent run", "action": "setValue", "args": ["compose"]}
]`,
  },
  timeline: {
    Demo: (props) => <TimelineDemo orientation={props.v.orientation} />,
    snippet: (v) =>
      `<Timeline aria-label="Release progress" orientation="${v.orientation}">\n  <TimelineItem status="complete">\n    <TimelineMarker /><TimelineConnector />\n    <TimelineTitle>Checks passed</TimelineTitle>\n  </TimelineItem>\n  <TimelineItem status="current">\n    <TimelineMarker />\n    <TimelineTitle>Review pending</TimelineTitle>\n  </TimelineItem>\n</Timeline>`,
    steps: `[]`,
  },
  resizable: {
    Demo: (props) => <ResizableDemo orientation={props.v.orientation} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<Resizable aria-label="Workspace layout" orientation="${v.orientation}"${v.disabled ? " disabled" : ""} style={{ height: "13rem" }}>\n  <ResizablePanel defaultSize={35} minSize={20} collapsible>Files</ResizablePanel>\n  <ResizableHandle aria-label="Resize files panel" />\n  <ResizablePanel>Workspace</ResizablePanel>\n</Resizable>`,
    steps: `[
  {"ref": "Workspace layout", "action": "setLayout", "args": [[45, 55]]}
]`,
  },
  tree: {
    Demo: (props) => <TreeDemo checkable={props.v.checkable} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<Tree aria-label="Project files" items={files} defaultExpanded={["src"]} expandOnPress${v.checkable ? " checkable" : ""}${v.disabled ? " disabled" : ""} />`,
    steps: `[
  {"ref": "Project files", "action": "expand", "args": ["docs"]},
  {"ref": "Project files", "action": "setValue", "args": ["docs/guide.md"]}
]`,
  },
  "json-viewer": {
    Demo: (props) => <JsonViewerDemo toolbar={props.v.toolbar} />,
    snippet: (v) => `<JsonViewer label="Tool result" data={result}${v.toolbar ? "" : " toolbar={false}"} />`,
    steps: `[
  {"ref": "Tool result", "action": "expand", "args": ["$.orders[0]"]},
  {"ref": "Tool result", "action": "collapse", "args": ["$.query"]}
]`,
  },
  "color-picker": {
    Demo: (props) => <ColorPickerDemo alpha={props.v.alpha} presets={props.v.presets} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<ColorPicker label="Label color" defaultValue="#2563eb"${v.alpha ? " alpha" : ""}${v.presets ? " presets={presets}" : ""}${v.disabled ? " disabled" : ""} />`,
    steps: `[
  {"ref": "Label color", "action": "setValue", "args": ["#16a34a"]}
]`,
  },
  "code-block": {
    Demo: (props) => (
      <CodeBlockDemo lineNumbers={props.v.lineNumbers} wrap={props.v.wrap} filename={props.v.filename} />
    ),
    snippet: (v) =>
      `<CodeBlock${v.filename ? ' filename="vite.config.ts"' : ""} language="ts" code={source}${v.lineNumbers ? " lineNumbers" : ""}${v.wrap ? " wrap" : ""} highlight="7-8" />`,
    steps: `[
  {"ref": "Copy vite.config.ts", "action": "copy"}
]`,
  },
  meter: {
    Demo: (props) => <MeterDemo value={Number(props.v.value)} label={props.v.label} />,
    snippet: (v) =>
      `<Meter value={${Number(v.value)}} max={100}>\n  <MeterLabel>${v.label}</MeterLabel>\n  <MeterValue />\n  <MeterTrack><MeterIndicator /></MeterTrack>\n</Meter>`,
    steps: `[]`,
  },
  "number-input": {
    Demo: (props) => (
      <NumberInputDemo step={Number(props.v.step)} currency={props.v.currency} disabled={props.v.disabled} />
    ),
    snippet: (v) =>
      `<NumberInput defaultValue={24} min={0} max={100} step={${v.step}}${v.currency ? ' format={{ style: "currency", currency: "USD" }}' : ""}${v.disabled ? " disabled" : ""}>\n  <NumberInputScrubArea>Budget</NumberInputScrubArea>\n  <NumberInputGroup>\n    <NumberInputDecrement aria-label="Decrease">−</NumberInputDecrement>\n    <NumberInputControl aria-label="Budget" />\n    <NumberInputIncrement aria-label="Increase">+</NumberInputIncrement>\n  </NumberInputGroup>\n</NumberInput>`,
    steps: `[
  {"ref": "Budget", "action": "setValue", "args": [42]}
]`,
  },
  "date-picker": {
    Demo: (props) => <DatePickerDemo fixedWeeks={props.v.fixedWeeks} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<DatePicker defaultValue="2026-12-08"${v.fixedWeeks ? " fixedWeeks" : ""}${v.disabled ? " disabled" : ""}>\n  <div data-sd-date-field="">\n    <DatePickerInput aria-label="Release date" />\n    <DatePickerTrigger aria-label="Choose release date" />\n  </div>\n  <DatePickerHint />\n  <DatePickerContent sideOffset={6} />\n</DatePicker>`,
    steps: `[
  {"ref": "Release date", "action": "setValue", "args": ["2026-12-12"]},
  {"ref": "Release date", "action": "setOpen", "args": [true]}
]`,
  },
  "password-input": {
    Demo: (props) => <PasswordInputDemo placeholder={props.v.placeholder} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<PasswordInput name="password" data-agent-secret=""${v.disabled ? " disabled" : ""}>\n  <PasswordInputControl aria-label="Password" placeholder=${JSON.stringify(v.placeholder)} />\n  <PasswordInputToggle aria-label="Show password">\n    <span data-sd-password-show="">Show</span><span data-sd-password-hide="">Hide</span>\n  </PasswordInputToggle>\n</PasswordInput>`,
    steps: `[
  {"ref": "Password", "action": "toggleVisible"}
]`,
  },
  "tag-input": {
    Demo: () => <TagInputDemo />,
    snippet: () => `<TagInput label="Release labels" defaultValue={["motion", "tokens"]} maxTags={6} />`,
    steps: `[
  {"ref": "Release labels", "action": "setValue", "args": ["docs"]},
  {"ref": "Add tag", "action": "press"}
]`,
  },
  "time-input": {
    Demo: (props) => <TimeInputDemo size={props.v.size} hourCycle={Number(props.v.hourCycle) as 12 | 24} />,
    snippet: (v) =>
      `<TimeInput aria-label="Daily digest time" defaultValue="09:30" hourCycle={${v.hourCycle}} size="${v.size}" />`,
    steps: `[
  {"ref": "Daily digest time", "action": "setValue", "args": ["14:30"]}
]`,
  },
  "date-input": {
    Demo: (props) => <DateInputDemo size={props.v.size} />,
    snippet: (v) =>
      `<DateInput aria-label="Target launch date" defaultValue="2026-06-15" locale="en-GB" size="${v.size}" />`,
    steps: `[
  {"ref": "Target launch date", "action": "setValue", "args": ["2026-06-16"]}
]`,
  },
  "password-strength": {
    Demo: () => <PasswordStrengthDemo />,
    snippet: () => `<PasswordStrength label="New passphrase" />`,
    steps: `[
  {"ref": "New passphrase", "action": "setValue", "args": ["Sample-only1!"]}
]`,
  },
  "inline-search": {
    Demo: () => <InlineSearchDemo />,
    snippet: () => `<InlineSearch label="release items" matchCount={6} totalCount={6} onValueChange={setQuery} />`,
    steps: `[
  {"ref": "Open release items", "action": "press"},
  {"ref": "release items", "action": "setValue", "args": ["motion"]}
]`,
  },
  "otp-input": {
    Demo: (props) => <OtpInputDemo pattern={props.v.pattern} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<OTPInput aria-label="Verification code" maxLength={6} pattern="${v.pattern}" data-agent-secret=""${v.disabled ? " disabled" : ""}>\n  <OTPInputGroup><OTPInputSlot index={0} /><OTPInputSlot index={1} /><OTPInputSlot index={2} /></OTPInputGroup>\n  <OTPInputSeparator>−</OTPInputSeparator>\n  <OTPInputGroup><OTPInputSlot index={3} /><OTPInputSlot index={4} /><OTPInputSlot index={5} /></OTPInputGroup>\n</OTPInput>`,
    steps: `[
  {"ref": "Verification code", "action": "setValue", "args": ["123456"]}
]`,
  },

  "animated-number": {
    Demo: (props) => (
      <AnimatedNumberDemo value={Number(props.v.value)} fractionDigits={Number(props.v.fractionDigits)} />
    ),
    snippet: (v) =>
      `<AnimatedNumber label="Processed tokens" value={${v.value}} fractionDigits={${v.fractionDigits}} />`,
    steps: `[
  {"ref": "Add tokens", "action": "press"}
]`,
  },
  "local-time": {
    Demo: (props) => <LocalTimeDemo offset={props.v.offset} hour12={props.v.hour12} />,
    snippet: (v) =>
      `<LocalTime timeZone="Europe/London" city="London"${v.offset === "hover" ? "" : ` offset="${v.offset}"`}${v.hour12 ? " hour12" : ""} />`,
    steps: `[]`,
  },
  "theme-switch": {
    Demo: (props) => <ThemeSwitchDemo system={props.v.system} size={props.v.size} />,
    snippet: (v) => `<ThemeSwitch${v.system ? "" : " system={false}"}${v.size === "sm" ? "" : ` size="${v.size}"`} />`,
    steps: `[
  {"ref": "Theme", "action": "setValue", "args": ["dark"]},
  {"ref": "Theme", "action": "setValue", "args": ["light"]}
]`,
  },
  "status-indicator": {
    Demo: (props) => <StatusIndicatorDemo status={props.v.status} dotOnly={props.v.dotOnly} />,
    snippet: (v) => `<StatusIndicator status="${v.status}"${v.dotOnly ? " dotOnly" : ""} />`,
    steps: `[]`,
  },
  "copy-button": {
    Demo: () => <CopyButtonDemo />,
    snippet: () => `<CopyButton text="pnpm install" label="Copy command" />`,
    steps: `[
  {"ref": "Copy command", "action": "copy"}
]`,
  },
  "fuse-undo-button": {
    Demo: () => <FuseUndoButtonDemo />,
    snippet: () => `<FuseUndoButton label="Archive workspace" onCommit={() => archive()} />`,
    steps: `[
  {"ref": "Archive workspace", "action": "arm"},
  {"ref": "Archive workspace", "action": "cancel"},
  {"ref": "Archive workspace", "action": "arm"},
  {"ref": "Archive workspace", "action": "confirm"},
  {"ref": "Archive workspace", "action": "reset"},
  {"ref": "Archive workspace", "action": "arm"},
  {"ref": "Archive workspace", "action": "confirm"}
]`,
  },
  "stateful-button": {
    Demo: () => <StatefulButtonDemo />,
    snippet: () => `<StatefulButton label="Deploy release" onAction={() => deploy()} />`,
    steps: `[
  {"ref": "Deploy release", "action": "run"},
  {"ref": "Success", "action": "press"},
  {"ref": "Error", "action": "press"}
]`,
  },
  "magnetic-action": {
    Demo: () => <MagneticActionDemo />,
    snippet: () => `<MagneticAction label="Save" variant="primary" onAction={() => save()} />`,
    steps: `[
  {"ref": "Save", "action": "press"}
]`,
  },
  "rotation-dial": {
    Demo: (props) => <RotationDialDemo disabled={props.v.disabled} />,
    snippet: (v) => `<RotationDial label="Artwork rotation" defaultValue={180}${v.disabled ? " disabled" : ""} />`,
    steps: `[
  {"ref": "Artwork rotation", "action": "setValue", "args": [270]}
]`,
  },
  "slide-to-confirm": {
    Demo: () => <SlideToConfirmDemo />,
    snippet: () => `<SlideToConfirm label="Slide to publish release" onConfirm={() => publish()} />`,
    steps: `[
  {"ref": "Slide to publish release", "action": "confirm"},
  {"ref": "Slide to publish release", "action": "reset"},
  {"ref": "Slide to publish release", "action": "confirm"}
]`,
  },
  "hold-to-confirm": {
    Demo: (props) => <HoldToConfirmDemo variant={props.v.variant} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<HoldToConfirm label="Hold to archive" confirmedLabel="Archived" variant="${v.variant}"${v.disabled ? " disabled" : ""} />`,
    steps: `[]`,
  },
  "inline-editable-text": {
    Demo: (props) => <InlineEditableTextDemo placeholder={props.v.placeholder} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<InlineEditableText label="Project title" defaultValue="Untitled project" placeholder=${JSON.stringify(v.placeholder)}${v.disabled ? " disabled" : ""} />`,
    steps: `[
  {"ref": "Project title", "action": "setValue", "args": ["Launch notes"]}
]`,
  },
  "model-selector": {
    Demo: (props) => <ModelSelectorDemo disabled={props.v.disabled} />,
    snippet: (v) =>
      `<ModelSelector models={[{ value: "swift", label: "Swift", description: "Fast responses" }, { value: "atlas", label: "Atlas", description: "Balanced reasoning" }]} defaultValue="atlas"${v.disabled ? " disabled" : ""} />`,
    steps: `[
  {"ref": "Model", "action": "setValue", "args": ["deep"]}
]`,
  },
  "effort-selector": {
    Demo: (props) => <EffortSelectorDemo disabled={props.v.disabled} />,
    snippet: (v) => `<EffortSelector defaultValue="balanced"${v.disabled ? " disabled" : ""} />`,
    steps: `[
  {"ref": "Effort", "action": "setValue", "args": ["deep"]}
]`,
  },
  "multi-select-tags": {
    Demo: (props) => <MultiSelectTagsDemo placeholder={props.v.placeholder} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<MultiSelectTags items={[{ value: "design", label: "Design" }, { value: "review", label: "Review" }]} defaultValue={["design"]} placeholder=${JSON.stringify(v.placeholder)}${v.disabled ? " disabled" : ""} />`,
    steps: `[
  {"ref": "Tags", "action": "setValue", "args": [["design", "frontend"]]}
]`,
  },
  "context-usage-meter": {
    Demo: (props) => <ContextUsageMeterDemo capacity={Number(props.v.capacity)} />,
    snippet: (v) =>
      `<ContextUsageMeter capacity={${v.capacity}} segments={[{ label: "System", tokens: 12000 }, { label: "Messages", tokens: 38000 }, { label: "Tool results", tokens: 18000 }]} />`,
    steps: `[]`,
  },
  "upload-progress-card": {
    Demo: (props) => <UploadProgressCardDemo progress={Number(props.v.progress)} status={props.v.status} />,
    snippet: (v) =>
      `<UploadProgressCard name="project-brief.pdf" size="2.4 MB" progress={${v.progress}} status="${v.status}" />`,
    steps: `[
  {"ref": "Cancel upload", "action": "press"},
  {"ref": "Retry upload", "action": "press"}
]`,
  },
  "interactive-metric-card": {
    Demo: (props) => <InteractiveMetricCardDemo value={Number(props.v.value)} trend={props.v.trend} />,
    snippet: (v) =>
      `<InteractiveMetricCard label="Completed runs" value={${v.value}} change="${v.trend === "down" ? "−8.2%" : v.trend === "neutral" ? "0%" : "+12.4%"}" trend="${v.trend}" series={[22, 34, 28, 43, 65, 92]} detail="Compared with the previous seven days." />`,
    steps: `[
  {"ref": "Completed runs details", "action": "setOpen", "args": [true]}
]`,
  },
  "expandable-notification": {
    Demo: (props) => <ExpandableNotificationDemo tone={props.v.tone} />,
    snippet: (v) =>
      `<ExpandableNotification title="Report ready" summary="Your weekly summary is available." detail="Includes completed tasks and usage." time="Just now" tone="${v.tone}" />`,
    steps: `[
  {"ref": "Report ready", "action": "setOpen", "args": [true]}
]`,
  },
  "bento-grid": {
    Demo: (props) => <BentoGridDemo columns={Number(props.v.columns) as 1 | 2 | 3} gap={props.v.gap} />,
    snippet: (v, framework) =>
      usageFor(getItem("bento-grid")!, framework ?? "solid")!.replace(
        "<BentoGrid ",
        `<BentoGrid columns={${v.columns}} gap="${v.gap}" `,
      ),
    steps: `[
  {"ref": "Core", "action": "press"},
  {"ref": "Signals", "action": "press"},
  {"ref": "All", "action": "press"},
  {"ref": "Toggle timeline", "action": "press"}
]`,
  },
  "reorder-list": {
    Demo: () => <ReorderListDemo />,
    snippet: (_v, framework) => usageFor(getItem("reorder-list")!, framework ?? "solid") ?? "",
    steps: `[
  {"ref": "Move down: Review changes", "action": "press"},
  {"ref": "Run tests", "action": "setChecked", "args": [true]}
]`,
  },
  "progress-ring": {
    Demo: () => <ProgressRingDemo />,
    snippet: (_v, framework) => usageFor(getItem("progress-ring")!, framework ?? "solid") ?? "",
    steps: `[
  {"ref": "+15%", "action": "press"}
]`,
  },
  "collapsible-stack": {
    Demo: () => <CollapsibleStackDemo />,
    snippet: (_v, framework) => usageFor(getItem("collapsible-stack")!, framework ?? "solid") ?? "",
    steps: `[
  {"ref": "Expand", "action": "press"},
  {"ref": "Dismiss: Build completed", "action": "press"}
]`,
  },
  "reaction-bar": {
    Demo: () => <ReactionBarDemo />,
    snippet: (_v, framework) => usageFor(getItem("reaction-bar")!, framework ?? "solid") ?? "",
    steps: `[
  {"ref": "Like", "action": "setPressed", "args": [true]},
  {"ref": "Add reaction", "action": "setOpen", "args": [true]},
  {"ref": "Star", "action": "press"}
]`,
  },
  "inline-confirm": {
    Demo: () => <InlineConfirmDemo />,
    snippet: (_v, framework) => usageFor(getItem("inline-confirm")!, framework ?? "solid") ?? "",
    steps: `[
  {"ref": "Revoke API token", "action": "press"},
  {"ref": "Confirm", "action": "press"}
]`,
  },
  "status-glyph": {
    Demo: (props) => <StatusGlyphDemo status={props.v.status} />,
    snippet: (v) => `<StatusGlyph status="${v.status}" />`,
    steps: `[]`,
  },
  "thinking-indicator": {
    Demo: (props) => <ThinkingIndicatorDemo label={props.v.label} done={props.v.done} />,
    snippet: (v) => `<ThinkingIndicator label=${JSON.stringify(v.label)} elapsed={12}${v.done ? " done" : ""} />`,
    steps: `[]`,
  },
  "dot-matrix": {
    Demo: (props) => <DotMatrixDemo pattern={props.v.pattern} status={props.v.status} size={props.v.size} />,
    snippet: (v) => `<DotMatrix pattern="${v.pattern}" status="${v.status}" size="${v.size}" />`,
    steps: `[]`,
  },
  "voice-visualizer": {
    Demo: (props) => <VoiceVisualizerDemo state={props.v.state} />,
    snippet: (v) => `<VoiceVisualizer state="${v.state}" levels={levels} size="lg" />`,
    steps: `[]`,
  },
  reasoning: {
    Demo: (props) => <ReasoningDemo streaming={props.v.streaming} />,
    snippet: (v) =>
      `<Reasoning${v.streaming ? " streaming" : " elapsed={14}"}>\n  <p>The failing test expects the session to expire after 30 minutes…</p>\n</Reasoning>`,
    steps: `[
  {"ref": "Reasoning", "action": "setOpen", "args": [true]}
]`,
  },
  "tool-call": {
    Demo: (props) => <ToolCallDemo status={props.v.status} />,
    snippet: (v) =>
      `<ToolCallGroup label="Explored 3 files">\n  <ToolCall name="read_file" detail="src/auth/session.ts" duration="18ms" />\n  <ToolCall name="grep" detail="useFakeTimers" duration="41ms" />\n</ToolCallGroup>\n<ToolCall name="run_tests" detail="pnpm test session" status="${v.status}" duration="2.4s" input={args} output={log} />`,
    steps: `[
  {"ref": "run_tests details", "action": "setOpen", "args": [true]},
  {"ref": "Explored 3 files", "action": "setOpen", "args": [true]}
]`,
  },
  plan: {
    Demo: () => <PlanDemo />,
    snippet: () => `<Plan editable steps={steps} onRun={(ids) => run(ids)} />`,
    steps: `[
  {"ref": "Plan", "action": "moveStep", "args": ["Add a regression test", 1]},
  {"ref": "Plan", "action": "removeStep", "args": ["Note the change in the changelog"]}
]`,
  },
  "approval-request": {
    Demo: (props) => <ApprovalRequestDemo tier={props.v.tier} />,
    snippet: (v) =>
      `<ApprovalRequest tier="${v.tier}"${v.tier === "destructive" ? "" : " allowAlways"} title="${v.tier === "read" ? "Read the billing database" : v.tier === "destructive" ? "Delete 14 stale branches" : "Push 3 commits to main"}" description="…" detail="…" onDecision={(decision) => respond(decision)} />\n<ApprovalBatch title="Apply 3 file edits" items={edits} onApprove={(ids) => apply(ids)} />`,
    steps: `[
  {"ref": "Deny: Push 3 commits to main", "action": "press"},
  {"ref": "Edit CHANGELOG.md", "action": "setChecked", "args": [false]}
]`,
  },
  "prompt-composer": {
    Demo: (props) => <PromptComposerDemo placeholder={props.v.placeholder} />,
    snippet: (v) =>
      `<PromptComposer placeholder=${JSON.stringify(v.placeholder)} running={running} onSubmit={send} onStop={stop}\n  attachments={files} onRemoveAttachment={remove} queue={queue}>\n  <Button variant="ghost" size="icon" aria-label="Attach file">…</Button>\n</PromptComposer>`,
    steps: `[
  {"ref": "Message", "action": "setValue", "args": ["Add a test for the idle timeout"]},
  {"ref": "Send message", "action": "press"}
]`,
  },
  "diff-review": {
    Demo: () => <DiffReviewDemo />,
    snippet: () =>
      `<DiffReview files={files} defaultValue={{ "session-2": "kept" }} onValueChange={(decisions) => save(decisions)} />`,
    steps: `[
  {"ref": "Proposed changes", "action": "discardHunk", "args": ["src/auth/session.test.ts #1"]},
  {"ref": "Proposed changes", "action": "keepAll"}
]`,
  },
  message: {
    Demo: () => <MessageDemo />,
    snippet: () =>
      `<Message from="user">Why do sessions expire early?</Message>\n<Message from="assistant" actions={<>\n  <MessageCopy text={reply} />\n  <MessageAction label="Retry"><RetryIcon /></MessageAction>\n  <BranchPicker index={version} count={2} onIndexChange={setVersion} />\n</>}>\n  {reply}\n</Message>`,
    steps: `[
  {"ref": "Previous version", "action": "press"}
]`,
  },
  conversation: {
    Demo: () => <ConversationDemo />,
    snippet: (_v, framework) =>
      framework === "react"
        ? `<Conversation>\n  {messages.map((m) => <Message key={m.id} from={m.from}>{m.text}</Message>)}\n</Conversation>`
        : `<Conversation>\n  <For each={messages()}>{(m) => <Message from={m.from}>{m.text}</Message>}</For>\n</Conversation>`,
    steps: `[
  {"ref": "Stream a reply", "action": "press"}
]`,
  },
  citation: {
    Demo: () => <CitationDemo />,
    snippet: () =>
      `Refresh tokens should rotate on every use<Citation sources={[{ title: "OAuth 2.0 Security Best Current Practice", url: "https://datatracker.ietf.org/doc/html/rfc9700" }]} />.`,
    steps: `[
  {"ref": "Source: datatracker.ietf.org", "action": "setOpen", "args": [true]}
]`,
  },
  "question-card": {
    Demo: (props) => <QuestionCardDemo allowOther={props.v.allowOther} />,
    snippet: (v) =>
      `<QuestionCard question="Which environments should get the fix first?"${v.allowOther ? " allowOther" : ""} options={[\n  { value: "staging", label: "Staging only" },\n  { value: "canary", label: "Canary, then everyone" },\n]} onAnswer={(answer) => reply(answer)} />`,
    steps: `[
  {"ref": "Which environments should get the fix first?", "action": "setValue", "args": ["canary"]},
  {"ref": "Send answer", "action": "press"}
]`,
  },
  terminal: {
    Demo: (props) => <TerminalDemo status={props.v.status} />,
    snippet: (v) =>
      `<Terminal command="pnpm vitest run src/auth" status="${v.status}" duration="2.4s"${v.status === "error" ? " exitCode={1}" : ""} output={log} />`,
    steps: `[]`,
  },
  "run-status": {
    Demo: () => <RunStatusDemo />,
    snippet: () => `<RunStatus runs={runs} onOpenRun={(id) => open(id)} />`,
    steps: `[
  {"ref": "Background runs", "action": "setOpen", "args": [true]},
  {"ref": "Migrate session store", "action": "press"}
]`,
  },
  "outcome-summary": {
    Demo: () => <OutcomeSummaryDemo />,
    snippet: () =>
      `<OutcomeSummary\n  verified={["All 10 auth tests pass"]}\n  assumed={["Clients retry once after a 401"]}\n  incomplete={["Mobile app not tested"]} />`,
    steps: `[]`,
  },
  "action-log": {
    Demo: () => <ActionLogDemo />,
    snippet: () => `<ActionLog label="Agent actions" items={actions} onUndo={(id) => undo(id)} />`,
    steps: `[
  {"ref": "Undo: Pushed 3 commits", "action": "press"}
]`,
  },
  suggestions: {
    Demo: () => <SuggestionsDemo />,
    snippet: () =>
      `<Suggestions label="Follow-ups" items={["Add a test for the idle timeout", "Explain the renewal margin", "Open a pull request"]} onSelect={(text) => send(text)} />`,
    steps: `[
  {"ref": "Open a pull request", "action": "press"}
]`,
  },
}

// Free blocks use exactly the same canonical example in the catalog and its docs.
// Code selection changes the displayed framework, never the live Solid stage.
const blockExamples = import.meta.glob<{ Example: () => JSX.Element }>("../sodium/registry/solid/examples/*.tsx")
for (const item of freeBlocks) {
  const load = blockExamples[`../sodium/registry/solid/examples/${item.name}.tsx`]!
  const Demo = lazy(() => load().then((m) => ({ default: m.Example })))
  playgrounds[item.name] = {
    Demo: () => <Demo />,
    snippet: (_v, framework = "solid") => usageFor(item, framework) ?? "",
    steps: JSON.stringify(item.block!.steps, null, 2),
  }
}
