import { For, lazy, onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import { showcaseItems, type Framework } from "./lib/catalog.ts"
import { jsxAttribute, jsxText } from "./lib/playground-settings"
import { previewDemos } from "./lib/examples"
import { Button } from "@/components/ui/button"
import { Input, InputClear, InputGroup } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { createToaster, Toaster } from "@/components/ui/toast"
import { regions, wait, type Values } from "./lib/playground-data"

const CommandDemo = lazy(() => import("@registry/solid/examples/command").then((m) => ({ default: m.Example })))
const ColorSwatchDemo = lazy(() =>
  import("@registry/solid/examples/color-swatch").then((m) => ({ default: m.Example })),
)
const CopyButtonDemo = lazy(() => import("@registry/solid/examples/copy-button").then((m) => ({ default: m.Example })))
const MagneticActionDemo = lazy(() =>
  import("@registry/solid/examples/magnetic-action").then((m) => ({ default: m.Example })),
)
const RadialMenuDemo = lazy(() => import("@registry/solid/examples/radial-menu").then((m) => ({ default: m.Example })))
const ReactionBarDemo = lazy(() =>
  import("@registry/solid/examples/reaction-bar").then((m) => ({ default: m.Example })),
)
const StatefulButtonDemo = lazy(() =>
  import("@registry/solid/examples/stateful-button").then((m) => ({ default: m.Example })),
)
const ToolbarDemo = lazy(() => import("@registry/solid/examples/toolbar").then((m) => ({ default: m.Example })))
const SegmentedControlDemo = lazy(() =>
  import("@registry/solid/examples/segmented-control").then((m) => ({ default: m.Example })),
)
const RatingDemo = lazy(() => import("@registry/solid/examples/rating").then((m) => ({ default: m.Example })))
const ElasticSliderDemo = lazy(() =>
  import("@registry/solid/examples/elastic-slider").then((m) => ({ default: m.Example })),
)
const TagInputDemo = lazy(() => import("@registry/solid/examples/tag-input").then((m) => ({ default: m.Example })))
const TimeZonePickerDemo = lazy(() =>
  import("@registry/solid/examples/time-zone-picker").then((m) => ({ default: m.Example })),
)
const TimeInputDemo = lazy(() => import("@registry/solid/examples/time-input").then((m) => ({ default: m.Example })))
const DateInputDemo = lazy(() => import("@registry/solid/examples/date-input").then((m) => ({ default: m.Example })))
const PasswordStrengthDemo = lazy(() =>
  import("@registry/solid/examples/password-strength").then((m) => ({ default: m.Example })),
)
const InlineSearchDemo = lazy(() =>
  import("@registry/solid/examples/inline-search").then((m) => ({ default: m.Example })),
)
const TokenInputDemo = lazy(() => import("@registry/solid/examples/token-input").then((m) => ({ default: m.Example })))
const AttachmentListDemo = lazy(() =>
  import("@registry/solid/examples/attachment-list").then((m) => ({ default: m.Example })),
)
const DiffLinesDemo = lazy(() => import("@registry/solid/examples/diff-lines").then((m) => ({ default: m.Example })))
const MediaLinkDemo = lazy(() => import("@registry/solid/examples/media-link").then((m) => ({ default: m.Example })))
const FileInputDemo = lazy(() => import("@registry/solid/examples/file-input").then((m) => ({ default: m.Example })))
const DataTableDemo = lazy(() => import("@registry/solid/examples/data-table").then((m) => ({ default: m.Example })))
const HistogramDemo = lazy(() => import("@registry/solid/examples/histogram").then((m) => ({ default: m.Example })))
const ChartBrushDemo = lazy(() => import("@registry/solid/examples/chart-brush").then((m) => ({ default: m.Example })))
const GlyphEditorDemo = lazy(() =>
  import("@registry/solid/examples/glyph-editor").then((m) => ({ default: m.Example })),
)
const EasingEditorDemo = lazy(() =>
  import("@registry/solid/examples/easing-editor").then((m) => ({ default: m.Example })),
)
const LineChartDemo = lazy(() => import("@registry/solid/examples/line-chart").then((m) => ({ default: m.Example })))
const GlyphLoopDemo = lazy(() => import("@registry/solid/examples/glyph-loop").then((m) => ({ default: m.Example })))
const GlobeDemo = lazy(() => import("@registry/solid/examples/globe").then((m) => ({ default: m.Example })))
const SparklineDemo = lazy(() => import("@registry/solid/examples/sparkline").then((m) => ({ default: m.Example })))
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
const CalendarDemo = lazy(() => import("@registry/solid/examples/calendar").then((m) => ({ default: m.Example })))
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
const CollaboratorsDemo = lazy(() =>
  import("@registry/solid/examples/collaborator-avatar-group").then((m) => ({ default: m.Example })),
)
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
  Demo: (props: { v: Values }) => JSX.Element
  snippet?: (v: Values, framework: Framework, usage: string) => string
}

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
  },
  "disclosure-pill": {
    Demo: () => <DisclosurePillDemo />,
    snippet: () => '<DisclosurePill label="Projects" options={filters} defaultValue="all" onValueChange={filter} />',
  },
  "segmented-control": {
    Demo: (props) => <SegmentedControlDemo size={props.v.size} />,
    snippet: (v) =>
      `<SegmentedControl aria-label="View mode" size="${v.size}" defaultValue="overview">\n  <SegmentedControlItem value="overview">Overview</SegmentedControlItem>\n  <SegmentedControlItem value="activity">Activity</SegmentedControlItem>\n  <SegmentedControlItem value="settings">Settings</SegmentedControlItem>\n</SegmentedControl>`,
  },
  rating: {
    Demo: (props) => <RatingDemo size={props.v.size} shape={props.v.shape} allowHalf={props.v.allowHalf} />,
    snippet: (v) =>
      `<Rating aria-label="Experience" defaultValue={4} max={5} size="${v.size}" shape="${v.shape}"${v.allowHalf ? " allowHalf" : ""} showScore />`,
  },
  "elastic-slider": {
    Demo: (props) => <ElasticSliderDemo ticks={Number(props.v.ticks)} />,
    snippet: (v) =>
      `<ElasticSlider label="Export quality" defaultValue={70} min={0} max={100} unit="%" ticks={${v.ticks}} />`,
  },
  toolbar: {
    Demo: () => <ToolbarDemo />,
  },
  stepper: {
    Demo: () => <StepperDemo />,
  },
  "radial-menu": {
    Demo: () => <RadialMenuDemo />,
  },
  pagination: {
    Demo: (props) => <PaginationDemo compact={props.v.compact} />,
    snippet: (v) =>
      `<Pagination aria-label="Catalog pages" total={120} pageSize={10} defaultPage={3}${v.compact ? " compact" : ""} />`,
  },
  "hover-card": {
    Demo: () => <HoverCardDemo />,
  },
  "navigation-rail": {
    Demo: (props) => <NavigationRailDemo orientation={props.v.orientation} />,
    snippet: (v) =>
      `<NavigationRail sections={sections} value="button" orientation="${v.orientation}" onSelect={navigate} />`,
  },
  "breadcrumb-trail": {
    Demo: () => <BreadcrumbTrailDemo />,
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
      `<Button${attrs(v, { variant: "primary", size: "md", disabled: false }, ["variant", "size", "disabled"])} onClick={save}>\n  ${jsxText(v.label)}\n</Button>`,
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
      const input = `<Input aria-label="Project name"${attrs(v, { size: "md", disabled: false }, ["size", "disabled"])} placeholder=${jsxAttribute(v.placeholder)} />`
      return v.clearable ? `<InputGroup>\n  ${input}\n  <InputClear />\n</InputGroup>` : input
    },
  },

  checkbox: {
    Demo: lazy(() => import("./playgrounds/options").then((m) => ({ default: m.CheckboxDemo }))),
    snippet: (v) =>
      `<label>\n  <Checkbox${v.indeterminate ? ` checked="indeterminate"` : ""}${v.disabled ? " disabled" : ""} />\n  ${jsxText(v.label)}\n</label>`,
  },

  switch: {
    Demo: (props) => (
      <label>
        <Switch size={props.v.size} disabled={props.v.disabled} />
        {props.v.label}
      </label>
    ),
    snippet: (v) =>
      `<label>\n  <Switch${attrs(v, { size: "md", disabled: false }, ["size", "disabled"])} />\n  ${jsxText(v.label)}\n</label>`,
  },

  tabs: {
    Demo: lazy(() => import("./playgrounds/collections").then((m) => ({ default: m.TabsDemo }))),
    snippet: (v) =>
      `<Tabs defaultValue="overview">\n  <TabsList${v.variant === "segmented" ? "" : ` variant="${v.variant}"`} aria-label="Project">\n    <TabsTab value="overview">Overview</TabsTab>\n    <TabsTab value="deployments">Deployments</TabsTab>\n    <TabsTab value="settings">Settings</TabsTab>\n  </TabsList>\n  <TabsPanel value="overview">…</TabsPanel>\n</Tabs>`,
  },

  dialog: {
    Demo: lazy(() => import("./playgrounds/overlays").then((m) => ({ default: m.DialogDemo }))),
    snippet: (v) =>
      `<Dialog${v.dismissible ? "" : " dismissible={false}"}>\n  <DialogTrigger>${jsxText(v.title)}</DialogTrigger>\n  <DialogContent${v.showClose ? "" : " showClose={false}"}>\n    <DialogHeader>\n      <DialogTitle>${jsxText(v.title)}</DialogTitle>\n      <DialogDescription>Links to the old name keep working.</DialogDescription>\n    </DialogHeader>\n    <DialogFooter>\n      <DialogClose>Cancel</DialogClose>\n      <DialogClose variant="primary" value="save">Save</DialogClose>\n    </DialogFooter>\n  </DialogContent>\n</Dialog>`,
  },

  popover: {
    Demo: lazy(() => import("./playgrounds/overlays").then((m) => ({ default: m.PopoverDemo }))),
    snippet: (v) =>
      `<Popover${v.openOnHover ? " openOnHover" : ""}>\n  <PopoverTrigger>Share</PopoverTrigger>\n  <PopoverContent${attrs(v, { side: "bottom", align: "center" }, ["side", "align"])}>\n    <PopoverTitle>Share this project</PopoverTitle>\n    <PopoverDescription>Anyone with the link can view it.</PopoverDescription>\n  </PopoverContent>\n</Popover>`,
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
      return `<Select items={regions} placeholder=${jsxAttribute(v.placeholder)}${v.disabled ? " disabled" : ""}>\n  <SelectLabel>Region</SelectLabel>\n  <SelectTrigger />\n  <SelectContent>\n${items}\n  </SelectContent>\n</Select>`
    },
  },
  field: {
    Demo: lazy(() => import("./playgrounds/fields").then((m) => ({ default: m.FieldDemo }))),
    snippet: (v) =>
      `<Field${v.invalid ? " invalid" : ""}>\n  <FieldLabel>${jsxText(v.label)}</FieldLabel>\n  <Input />\n  <FieldDescription>${jsxText(v.description)}</FieldDescription>\n  <FieldError />\n</Field>`,
  },

  textarea: {
    Demo: lazy(() => import("./playgrounds/fields").then((m) => ({ default: m.TextareaDemo }))),
    snippet: (v) =>
      `<Textarea aria-label="Release notes" placeholder=${jsxAttribute(v.placeholder)}${v.autosize ? "" : " autosize={false}"}${v.disabled ? " disabled" : ""} />`,
  },

  radio: {
    Demo: lazy(() => import("./playgrounds/options").then((m) => ({ default: m.RadioDemo }))),
    snippet: (v) =>
      `<RadioGroup aria-label="Plan" defaultValue="pro"${v.orientation === "vertical" ? "" : ` orientation="${v.orientation}"`}${v.disabled ? " disabled" : ""}>\n  <label><Radio value="hobby" /> Hobby</label>\n  <label><Radio value="pro" /> Pro</label>\n  <label><Radio value="enterprise" /> Enterprise</label>\n</RadioGroup>`,
  },

  toggle: {
    Demo: lazy(() => import("./playgrounds/options").then((m) => ({ default: m.ToggleDemo }))),
    snippet: (v) =>
      `<ToggleGroup aria-label="Text style"${attrs(v, { variant: "outline", size: "md", multiple: false }, ["variant", "size", "multiple"])}>\n  <Toggle value="bold" aria-label="Bold">B</Toggle>\n  <Toggle value="italic" aria-label="Italic">I</Toggle>\n  <Toggle value="underline" aria-label="Underline">U</Toggle>\n</ToggleGroup>`,
  },

  slider: {
    Demo: lazy(() => import("./playgrounds/options").then((m) => ({ default: m.SliderDemo }))),
    snippet: (v) =>
      v.range
        ? `<Slider label=${jsxAttribute(v.label)} thumbLabels={["Minimum", "Maximum"]} defaultValue={[25, 75]}${v.showValue ? " showValue" : ""}${v.disabled ? " disabled" : ""} />`
        : `<Slider label=${jsxAttribute(v.label)} defaultValue={60}${v.showValue ? " showValue" : ""}${v.disabled ? " disabled" : ""} />`,
  },

  accordion: {
    Demo: lazy(() => import("./playgrounds/collections").then((m) => ({ default: m.AccordionDemo }))),
    snippet: (v) =>
      `<Accordion aria-label="Project settings"${v.multiple ? " multiple" : ""}>\n  <AccordionItem value="billing">\n    <AccordionTrigger>Billing</AccordionTrigger>\n    <AccordionPanel>…</AccordionPanel>\n  </AccordionItem>\n  …\n</Accordion>`,
  },

  collapsible: {
    Demo: lazy(() => import("./playgrounds/collections").then((m) => ({ default: m.CollapsibleDemo }))),
    snippet: (v) =>
      `<Collapsible>\n  <CollapsibleTrigger>${jsxText(v.label)}</CollapsibleTrigger>\n  <CollapsiblePanel>…</CollapsiblePanel>\n</Collapsible>`,
  },

  separator: {
    Demo: lazy(() => import("./playgrounds/collections").then((m) => ({ default: m.SeparatorDemo }))),
    snippet: (v) => (v.orientation === "vertical" ? `<Separator orientation="vertical" />` : `<Separator />`),
  },

  tooltip: {
    Demo: lazy(() => import("./playgrounds/overlays").then((m) => ({ default: m.TooltipDemo }))),
    snippet: (v) =>
      `<Tooltip>\n  <TooltipTrigger size="icon" aria-label="Copy link"><CopyIcon /></TooltipTrigger>\n  <TooltipContent${v.side === "top" ? "" : ` side="${v.side}"`}${v.arrow ? " arrow" : ""}>${jsxText(v.text)}</TooltipContent>\n</Tooltip>`,
  },

  menu: {
    Demo: lazy(() => import("./playgrounds/menu").then((m) => ({ default: m.MenuDemo }))),
    snippet: (v) =>
      `<Menu onAction={run}>\n  <MenuTrigger>Project actions</MenuTrigger>\n  <MenuContent${attrs(v, { side: "bottom", align: "start" }, ["side", "align"])}>\n    <MenuItem value="rename">Rename<MenuShortcut>R</MenuShortcut></MenuItem>\n    <MenuItem value="duplicate">Duplicate</MenuItem>\n    <MenuSeparator />\n    <MenuItem value="delete" data-destructive>Delete</MenuItem>\n  </MenuContent>\n</Menu>`,
  },

  "alert-dialog": {
    Demo: lazy(() => import("./playgrounds/overlays").then((m) => ({ default: m.AlertDialogDemo }))),
    snippet: (v) =>
      `<AlertDialog>\n  <AlertDialogTrigger variant="danger">Delete project</AlertDialogTrigger>\n  <AlertDialogContent>\n    <AlertDialogHeader>\n      <AlertDialogTitle>${jsxText(v.title)}</AlertDialogTitle>\n      <AlertDialogDescription>…</AlertDialogDescription>\n    </AlertDialogHeader>\n    <AlertDialogFooter>\n      <AlertDialogClose>Cancel</AlertDialogClose>\n      <AlertDialogClose variant="danger" value="confirm">${jsxText(v.confirmLabel)}</AlertDialogClose>\n    </AlertDialogFooter>\n  </AlertDialogContent>\n</AlertDialog>`,
  },

  drawer: {
    Demo: lazy(() => import("./playgrounds/overlays").then((m) => ({ default: m.DrawerDemo }))),
    snippet: (v) =>
      `<Drawer${v.side === "bottom" ? "" : ` side="${v.side}"`}>\n  <DrawerTrigger>Filters</DrawerTrigger>\n  <DrawerContent>\n    <DrawerHeader>\n      <DrawerTitle>Filter deployments</DrawerTitle>\n    </DrawerHeader>\n    …\n    <DrawerFooter>\n      <DrawerClose variant="primary">Apply</DrawerClose>\n    </DrawerFooter>\n  </DrawerContent>\n</Drawer>`,
  },

  toast: {
    Demo: ToastDemo,
    snippet: (v) =>
      `toast(${JSON.stringify(v.title)}, {\n  description: "Live at apollo.sodium.dev",${v.type === "default" ? "" : `\n  type: "${v.type}",`}${v.withAction ? `\n  action: { label: "Undo", onAction: undo },` : ""}\n})`,
  },

  "collaborator-avatar-group": {
    Demo: (props) => <CollaboratorsDemo maxVisible={Number(props.v.maxVisible)} readOnly={props.v.readOnly} />,
    snippet: (v) =>
      `<CollaboratorAvatarGroup collaborators={people} maxVisible={${Number(v.maxVisible)}}${v.readOnly ? "" : " value={following} onValueChange={setFollowing}"} />`,
  },
  avatar: {
    Demo: lazy(() => import("./playgrounds/collections").then((m) => ({ default: m.AvatarDemo }))),
    snippet: (v) =>
      `<Avatar${attrs(v, { size: "md", shape: "circle" }, ["size", "shape"])}>\n  <AvatarImage src={user.photo} alt={user.name} />\n  <AvatarFallback>SO</AvatarFallback>\n</Avatar>`,
  },

  progress: {
    Demo: lazy(() => import("./playgrounds/collections").then((m) => ({ default: m.ProgressDemo }))),
    snippet: (v) =>
      `<Progress label="Uploading assets" value={${v.value === "indeterminate" ? "null" : v.value}}${v.showValue ? " showValue" : ""} />`,
  },

  combobox: {
    Demo: lazy(() => import("./playgrounds/combobox").then((m) => ({ default: m.ComboboxDemo }))),
    snippet: (v, framework) => {
      const items =
        framework === "react"
          ? `    {frameworks.map((f) => (\n      <ComboboxItem key={f.value} value={f.value} label={f.label}>{f.label}</ComboboxItem>\n    ))}`
          : `    <For each={frameworks}>\n      {(f) => <ComboboxItem value={f.value} label={f.label}>{f.label}</ComboboxItem>}\n    </For>`
      return `<Combobox items={frameworks}${v.disabled ? " disabled" : ""}>\n  <ComboboxLabel>Framework</ComboboxLabel>\n  <ComboboxInput placeholder=${jsxAttribute(v.placeholder)} />\n  <ComboboxContent>\n${items}\n  </ComboboxContent>\n</Combobox>`
    },
  },
  command: {
    Demo: (props) => <CommandDemo placeholder={props.v.placeholder} filter={props.v.filter} />,
    snippet: (v) =>
      `<Command filter="${v.filter}">\n  <CommandInput aria-label="Project commands" placeholder=${jsxAttribute(v.placeholder)} />\n  <CommandEmpty>No matching commands.</CommandEmpty>\n  <CommandList>\n    <CommandItem value="new-project">New project</CommandItem>\n    <CommandItem value="settings">Settings</CommandItem>\n  </CommandList>\n</Command>`,
  },
  "token-input": {
    Demo: (props) => <TokenInputDemo placeholder={props.v.placeholder} readOnly={props.v.readOnly} />,
    snippet: (v) =>
      `<TokenInput${v.readOnly ? " readOnly" : ""} defaultValue={["Summarize ", { type: "file", value: "brief.md", label: "brief.md" }]}>\n  <TokenInputEditor aria-label="Prompt" placeholder=${jsxAttribute(v.placeholder)} />\n  <TriggerMenu triggers={[{ char: "@", type: "mention", items: people }]} />\n</TokenInput>`,
  },
  "attachment-list": {
    Demo: (props) => <AttachmentListDemo removable={props.v.removable} />,
    snippet: (v) => `<AttachmentList items={files}${v.removable ? " onRemove={removeFile}" : ""} />`,
  },
  "diff-lines": {
    Demo: (props) => <DiffLinesDemo lineNumbers={props.v.lineNumbers} wrap={props.v.wrap} />,
    snippet: (v) =>
      `<DiffLines label="Format count" lines={changes}${v.lineNumbers ? " lineNumbers={[18, 21]}" : ""}${v.wrap ? " wrap" : ""} />`,
  },
  "media-link": {
    Demo: (props) => <MediaLinkDemo title={props.v.title} meta={props.v.meta} />,
    snippet: (v) =>
      `<MediaLink title=${jsxAttribute(v.title)} href="/work" media={cover}${v.meta ? ' meta="Portfolio"' : ""} />`,
  },
  "file-input": {
    Demo: (props) => <FileInputDemo multiple={props.v.multiple} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<FileInput aria-label="Attachments"${v.multiple ? " multiple" : ""}${v.disabled ? " disabled" : ""} maxFiles={3} maxSize={5000000}>\n  <FileInputDropzone>\n    <FileInputTrigger>Browse files</FileInputTrigger>\n  </FileInputDropzone>\n  <FileInputList aria-label="Attached files">\n    <FileInputItem>{({ file }) => (<>\n      <span>{file.name}</span><span>{formatFileSize(file.size)}</span>\n      <FileInputItemRemove>Remove</FileInputItemRemove>\n    </>)}</FileInputItem>\n  </FileInputList>\n</FileInput>`,
  },
  "data-table": {
    Demo: (props) => <DataTableDemo selectable={props.v.selectable} density={props.v.density} />,
    snippet: (v) =>
      `<DataTable label="Page traffic" rows={pages} columns={columns} rowId={(row) => row.route} pageSize={4}${v.selectable ? " selectable" : ""} density="${v.density}" />`,
  },
  "line-chart": {
    Demo: (props) => <LineChartDemo area={props.v.area} compare={props.v.compare} zeroBased={props.v.zeroBased} />,
    snippet: (v) =>
      `<LineChart label="Visitors" points={${v.compare ? "points" : "single"}}${v.area ? " area" : ""}${v.zeroBased ? " zeroBased" : ""} defaultValue={20} />`,
  },
  "glyph-loop": {
    Demo: (props) => <GlyphLoopDemo shape={props.v.shape} fps={Number(props.v.fps)} paused={props.v.paused} />,
    snippet: (v) =>
      `<GlyphLoop frames={wave} label="Wave" shape="${v.shape}" fps={${v.fps}}${v.paused ? " paused" : ""} />`,
  },
  globe: {
    Demo: (props) => <GlobeDemo grid={props.v.grid} marker={props.v.marker} />,
    snippet: (v) =>
      `<Globe latitude={38.72} longitude={-9.14} label="Lisbon"${v.grid ? "" : " grid={false}"}${v.marker ? "" : " marker={false}"} />`,
  },
  sparkline: {
    Demo: (props) => <SparklineDemo variant={props.v.variant} area={props.v.area} showEnd={props.v.showEnd} />,
    snippet: (v) =>
      `<Sparkline values={requests} label="Hourly requests, up from 2,160 to 4,284"${v.variant === "bar" ? ' variant="bar"' : v.area ? " area" : ""}${v.showEnd ? " showEnd" : ""} />`,
  },
  "chart-brush": {
    Demo: (props) => <ChartBrushDemo showLabels={props.v.showLabels} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<ChartBrush label="Date range" points={points} defaultValue={[14, 37]} minPoints={4}${v.showLabels ? "" : " showLabels={false}"}${v.disabled ? " disabled" : ""} />`,
  },
  "glyph-editor": {
    Demo: (props) => <GlyphEditorDemo shape={props.v.shape} mirrored={props.v.mirrored} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<GlyphEditor label="Draw a glyph" defaultValue={["...#...", "...#...", "..###..", "#######", "..###..", "...#...", "...#..."]} shape="${v.shape}"${v.mirrored ? ' symmetry="both"' : ""}${v.disabled ? " disabled" : ""} />`,
  },
  "easing-editor": {
    Demo: (props) => <EasingEditorDemo disabled={props.v.disabled} showValue={props.v.showValue} />,
    snippet: (v) =>
      `<EasingEditor label="Easing" defaultValue={[0.24, 0.08, 0.16, 1.28]}${v.showValue ? "" : " showValue={false}"}${v.disabled ? " disabled" : ""} />`,
  },
  histogram: {
    Demo: (props) => <HistogramDemo bins={Number(props.v.bins)} />,
    snippet: (v) => `<Histogram label="Response time" samples={samples} unit="ms" bins={${v.bins}} />`,
  },
  waterfall: {
    Demo: (props) => <WaterfallDemo zoom={props.v.zoom} />,
    snippet: (v) =>
      `<Waterfall aria-label="Agent run" items={spans} defaultExpanded={["retrieve"]} range={[0, ${v.zoom === "detail" ? 800 : 1600}]} />`,
  },
  timeline: {
    Demo: (props) => <TimelineDemo orientation={props.v.orientation} />,
    snippet: (v) =>
      `<Timeline aria-label="Release progress" orientation="${v.orientation}">\n  <TimelineItem status="complete">\n    <TimelineMarker /><TimelineConnector />\n    <TimelineTitle>Checks passed</TimelineTitle>\n  </TimelineItem>\n  <TimelineItem status="current">\n    <TimelineMarker />\n    <TimelineTitle>Review pending</TimelineTitle>\n  </TimelineItem>\n</Timeline>`,
  },
  resizable: {
    Demo: (props) => <ResizableDemo orientation={props.v.orientation} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<Resizable aria-label="Workspace layout" orientation="${v.orientation}"${v.disabled ? " disabled" : ""} style={{ height: "13rem" }}>\n  <ResizablePanel defaultSize={35} minSize={20} collapsible>Files</ResizablePanel>\n  <ResizableHandle aria-label="Resize files panel" />\n  <ResizablePanel>Workspace</ResizablePanel>\n</Resizable>`,
  },
  tree: {
    Demo: (props) => <TreeDemo checkable={props.v.checkable} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<Tree aria-label="Project files" items={files} defaultExpanded={["src"]} expandOnPress${v.checkable ? " checkable" : ""}${v.disabled ? " disabled" : ""} />`,
  },
  "json-viewer": {
    Demo: (props) => <JsonViewerDemo toolbar={props.v.toolbar} />,
    snippet: (v) => `<JsonViewer label="Tool result" data={result}${v.toolbar ? "" : " toolbar={false}"} />`,
  },
  "color-picker": {
    Demo: (props) => <ColorPickerDemo alpha={props.v.alpha} presets={props.v.presets} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<ColorPicker label="Label color" defaultValue="#2563eb"${v.alpha ? " alpha" : ""}${v.presets ? " presets={presets}" : ""}${v.disabled ? " disabled" : ""} />`,
  },
  "code-block": {
    Demo: (props) => (
      <CodeBlockDemo lineNumbers={props.v.lineNumbers} wrap={props.v.wrap} filename={props.v.filename} />
    ),
    snippet: (v) =>
      `<CodeBlock${v.filename ? ' filename="vite.config.ts"' : ""} language="ts" code={source}${v.lineNumbers ? " lineNumbers" : ""}${v.wrap ? " wrap" : ""} highlight="7-8" />`,
  },
  meter: {
    Demo: (props) => <MeterDemo value={Number(props.v.value)} label={props.v.label} />,
    snippet: (v) =>
      `<Meter value={${Number(v.value)}} max={100}>\n  <MeterLabel>${jsxText(v.label)}</MeterLabel>\n  <MeterValue />\n  <MeterTrack><MeterIndicator /></MeterTrack>\n</Meter>`,
  },
  "number-input": {
    Demo: (props) => (
      <NumberInputDemo step={Number(props.v.step)} currency={props.v.currency} disabled={props.v.disabled} />
    ),
    snippet: (v) =>
      `<NumberInput defaultValue={24} min={0} max={100} step={${v.step}}${v.currency ? ' format={{ style: "currency", currency: "USD" }}' : ""}${v.disabled ? " disabled" : ""}>\n  <NumberInputScrubArea>Budget</NumberInputScrubArea>\n  <NumberInputGroup>\n    <NumberInputDecrement aria-label="Decrease">−</NumberInputDecrement>\n    <NumberInputControl aria-label="Budget" />\n    <NumberInputIncrement aria-label="Increase">+</NumberInputIncrement>\n  </NumberInputGroup>\n</NumberInput>`,
  },
  calendar: {
    Demo: (props) => (
      <CalendarDemo
        fixedWeeks={props.v.fixedWeeks}
        showOutsideDays={props.v.showOutsideDays}
        disabled={props.v.disabled}
      />
    ),
    snippet: (v) =>
      `<Calendar aria-label="Visit dates" mode="range" defaultValue={["2027-03-09", "2027-03-14"]}${v.fixedWeeks ? " fixedWeeks" : ""} showOutsideDays={${v.showOutsideDays}}${v.disabled ? " disabled" : ""} />`,
  },
  "date-picker": {
    Demo: (props) => <DatePickerDemo fixedWeeks={props.v.fixedWeeks} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<DatePicker defaultValue="2026-12-08"${v.fixedWeeks ? " fixedWeeks" : ""}${v.disabled ? " disabled" : ""}>\n  <div data-sd-date-field="">\n    <DatePickerInput aria-label="Release date" />\n    <DatePickerTrigger aria-label="Choose release date" />\n  </div>\n  <DatePickerHint />\n  <DatePickerContent sideOffset={6} />\n</DatePicker>`,
  },
  "password-input": {
    Demo: (props) => <PasswordInputDemo placeholder={props.v.placeholder} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<PasswordInput name="password" data-agent-secret=""${v.disabled ? " disabled" : ""}>\n  <PasswordInputControl aria-label="Password" placeholder=${jsxAttribute(v.placeholder)} />\n  <PasswordInputToggle aria-label="Show password">\n    <span data-sd-password-show="">Show</span><span data-sd-password-hide="">Hide</span>\n  </PasswordInputToggle>\n</PasswordInput>`,
  },
  "tag-input": {
    Demo: () => <TagInputDemo />,
    snippet: () => `<TagInput label="Release labels" defaultValue={["motion", "tokens"]} maxTags={6} />`,
  },
  "time-zone-picker": {
    Demo: (props) => <TimeZonePickerDemo disabled={props.v.disabled} hour12={props.v.hour12} />,
    snippet: (v) =>
      `<TimeZonePicker zones={zones} defaultValue="America/New_York" at={start} hour12={${v.hour12}}${v.disabled ? " disabled" : ""} />`,
  },
  "time-input": {
    Demo: (props) => <TimeInputDemo size={props.v.size} hourCycle={Number(props.v.hourCycle) as 12 | 24} />,
    snippet: (v) =>
      `<TimeInput aria-label="Daily digest time" defaultValue="09:30" hourCycle={${v.hourCycle}} size="${v.size}" />`,
  },
  "date-input": {
    Demo: (props) => <DateInputDemo size={props.v.size} />,
    snippet: (v) =>
      `<DateInput aria-label="Target launch date" defaultValue="2026-06-15" locale="en-GB" size="${v.size}" />`,
  },
  "password-strength": {
    Demo: () => <PasswordStrengthDemo />,
    snippet: () => `<PasswordStrength label="New passphrase" />`,
  },
  "inline-search": {
    Demo: () => <InlineSearchDemo />,
    snippet: () => `<InlineSearch label="release items" matchCount={6} totalCount={6} onValueChange={setQuery} />`,
  },
  "otp-input": {
    Demo: (props) => <OtpInputDemo pattern={props.v.pattern} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<OTPInput aria-label="Verification code" maxLength={6} pattern="${v.pattern}" data-agent-secret=""${v.disabled ? " disabled" : ""}>\n  <OTPInputGroup><OTPInputSlot index={0} /><OTPInputSlot index={1} /><OTPInputSlot index={2} /></OTPInputGroup>\n  <OTPInputSeparator>−</OTPInputSeparator>\n  <OTPInputGroup><OTPInputSlot index={3} /><OTPInputSlot index={4} /><OTPInputSlot index={5} /></OTPInputGroup>\n</OTPInput>`,
  },

  "animated-number": {
    Demo: (props) => (
      <AnimatedNumberDemo value={Number(props.v.value)} fractionDigits={Number(props.v.fractionDigits)} />
    ),
    snippet: (v) =>
      `<AnimatedNumber label="Processed tokens" value={${v.value}} fractionDigits={${v.fractionDigits}} />`,
  },
  "local-time": {
    Demo: (props) => <LocalTimeDemo offset={props.v.offset} hour12={props.v.hour12} />,
    snippet: (v) =>
      `<LocalTime timeZone="Europe/London" city="London"${v.offset === "hover" ? "" : ` offset="${v.offset}"`}${v.hour12 ? " hour12" : ""} />`,
  },
  "theme-switch": {
    Demo: (props) => <ThemeSwitchDemo system={props.v.system} size={props.v.size} />,
    snippet: (v) => `<ThemeSwitch${v.system ? "" : " system={false}"}${v.size === "sm" ? "" : ` size="${v.size}"`} />`,
  },
  "status-indicator": {
    Demo: (props) => <StatusIndicatorDemo status={props.v.status} dotOnly={props.v.dotOnly} />,
    snippet: (v) => `<StatusIndicator status="${v.status}"${v.dotOnly ? " dotOnly" : ""} />`,
  },
  "color-swatch": {
    Demo: (props) => <ColorSwatchDemo token={props.v.token} contrast={props.v.contrast} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<ColorSwatch label="Graphite" hex="#525252" description="Secondary text"${v.contrast ? ' compareTo="#FFFFFF"' : ""}${v.token ? ' value="var(--graphite)"' : ""}${v.disabled ? " disabled" : ""} />`,
  },
  "copy-button": {
    Demo: () => <CopyButtonDemo />,
    snippet: () => `<CopyButton text="pnpm install" label="Copy command" />`,
  },
  "fuse-undo-button": {
    Demo: () => <FuseUndoButtonDemo />,
    snippet: () => `<FuseUndoButton label="Archive workspace" onCommit={() => archive()} />`,
  },
  "stateful-button": {
    Demo: () => <StatefulButtonDemo />,
    snippet: () => `<StatefulButton label="Deploy release" onAction={() => deploy()} />`,
  },
  "magnetic-action": {
    Demo: () => <MagneticActionDemo />,
    snippet: () => `<MagneticAction label="Save" variant="primary" onAction={() => save()} />`,
  },
  "rotation-dial": {
    Demo: (props) => <RotationDialDemo disabled={props.v.disabled} />,
    snippet: (v) => `<RotationDial label="Artwork rotation" defaultValue={180}${v.disabled ? " disabled" : ""} />`,
  },
  "slide-to-confirm": {
    Demo: () => <SlideToConfirmDemo />,
    snippet: () => `<SlideToConfirm label="Slide to publish release" onConfirm={() => publish()} />`,
  },
  "hold-to-confirm": {
    Demo: (props) => <HoldToConfirmDemo variant={props.v.variant} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<HoldToConfirm label="Hold to archive" confirmedLabel="Archived" variant="${v.variant}"${v.disabled ? " disabled" : ""} />`,
  },
  "inline-editable-text": {
    Demo: (props) => <InlineEditableTextDemo placeholder={props.v.placeholder} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<InlineEditableText label="Project title" defaultValue="Untitled project" placeholder=${jsxAttribute(v.placeholder)}${v.disabled ? " disabled" : ""} />`,
  },
  "model-selector": {
    Demo: (props) => <ModelSelectorDemo disabled={props.v.disabled} />,
    snippet: (v) =>
      `<ModelSelector models={[{ value: "swift", label: "Swift", description: "Fast responses" }, { value: "atlas", label: "Atlas", description: "Balanced reasoning" }]} defaultValue="atlas"${v.disabled ? " disabled" : ""} />`,
  },
  "effort-selector": {
    Demo: (props) => <EffortSelectorDemo disabled={props.v.disabled} />,
    snippet: (v) => `<EffortSelector defaultValue="balanced"${v.disabled ? " disabled" : ""} />`,
  },
  "multi-select-tags": {
    Demo: (props) => <MultiSelectTagsDemo placeholder={props.v.placeholder} disabled={props.v.disabled} />,
    snippet: (v) =>
      `<MultiSelectTags items={[{ value: "design", label: "Design" }, { value: "review", label: "Review" }]} defaultValue={["design"]} placeholder=${jsxAttribute(v.placeholder)}${v.disabled ? " disabled" : ""} />`,
  },
  "context-usage-meter": {
    Demo: (props) => <ContextUsageMeterDemo capacity={Number(props.v.capacity)} />,
    snippet: (v) =>
      `<ContextUsageMeter capacity={${v.capacity}} segments={[{ label: "System", tokens: 12000 }, { label: "Messages", tokens: 38000 }, { label: "Tool results", tokens: 18000 }]} />`,
  },
  "upload-progress-card": {
    Demo: (props) => <UploadProgressCardDemo progress={Number(props.v.progress)} status={props.v.status} />,
    snippet: (v) =>
      `<UploadProgressCard name="project-brief.pdf" size="2.4 MB" progress={${v.progress}} status="${v.status}" />`,
  },
  "interactive-metric-card": {
    Demo: (props) => <InteractiveMetricCardDemo value={Number(props.v.value)} trend={props.v.trend} />,
    snippet: (v) =>
      `<InteractiveMetricCard label="Completed runs" value={${v.value}} change="${v.trend === "down" ? "−8.2%" : v.trend === "neutral" ? "0%" : "+12.4%"}" trend="${v.trend}" series={[22, 34, 28, 43, 65, 92]} detail="Compared with the previous seven days." />`,
  },
  "expandable-notification": {
    Demo: (props) => <ExpandableNotificationDemo tone={props.v.tone} />,
    snippet: (v) =>
      `<ExpandableNotification title="Report ready" summary="Your weekly summary is available." detail="Includes completed tasks and usage." time="Just now" tone="${v.tone}" />`,
  },
  "bento-grid": {
    Demo: (props) => <BentoGridDemo columns={Number(props.v.columns) as 1 | 2 | 3} gap={props.v.gap} />,
    snippet: (v, _framework, usage) =>
      usage.replace("<BentoGrid ", `<BentoGrid columns={${v.columns}} gap="${v.gap}" `),
  },
  "reorder-list": {
    Demo: () => <ReorderListDemo />,
  },
  "progress-ring": {
    Demo: () => <ProgressRingDemo />,
  },
  "collapsible-stack": {
    Demo: () => <CollapsibleStackDemo />,
  },
  "reaction-bar": {
    Demo: () => <ReactionBarDemo />,
  },
  "inline-confirm": {
    Demo: () => <InlineConfirmDemo />,
  },
  "status-glyph": {
    Demo: (props) => <StatusGlyphDemo status={props.v.status} />,
    snippet: (v) => `<StatusGlyph status="${v.status}" />`,
  },
  "thinking-indicator": {
    Demo: (props) => <ThinkingIndicatorDemo label={props.v.label} done={props.v.done} variant={props.v.variant} />,
    snippet: (v) =>
      `<ThinkingIndicator${v.variant === "text" ? ' variant="text"' : ""} label=${jsxAttribute(v.label)} elapsed={12}${v.done ? " done" : ""} />`,
  },
  "dot-matrix": {
    Demo: (props) => <DotMatrixDemo pattern={props.v.pattern} status={props.v.status} size={props.v.size} />,
    snippet: (v) => `<DotMatrix pattern="${v.pattern}" status="${v.status}" size="${v.size}" />`,
  },
  "voice-visualizer": {
    Demo: (props) => <VoiceVisualizerDemo state={props.v.state} />,
    snippet: (v) => `<VoiceVisualizer state="${v.state}" levels={levels} size="lg" />`,
  },
  reasoning: {
    Demo: (props) => <ReasoningDemo streaming={props.v.streaming} />,
    snippet: (v) =>
      `<Reasoning${v.streaming ? " streaming" : " elapsed={14}"}>\n  <p>The failing test expects the session to expire after 30 minutes…</p>\n</Reasoning>`,
  },
  "tool-call": {
    Demo: (props) => <ToolCallDemo status={props.v.status} />,
    snippet: (v) =>
      `<ToolCallGroup label="Explored 3 files">\n  <ToolCall name="read_file" detail="src/auth/session.ts" duration="18ms" />\n  <ToolCall name="grep" detail="useFakeTimers" duration="41ms" />\n</ToolCallGroup>\n<ToolCall name="run_tests" detail="pnpm test session" status="${v.status}" duration="2.4s" input={args} output={log} />`,
  },
  plan: {
    Demo: () => <PlanDemo />,
    snippet: () => `<Plan editable steps={steps} onRun={(ids) => run(ids)} />`,
  },
  "approval-request": {
    Demo: (props) => <ApprovalRequestDemo tier={props.v.tier} />,
    snippet: (v) =>
      `<ApprovalRequest tier="${v.tier}"${v.tier === "destructive" ? "" : " allowAlways"} title="${v.tier === "read" ? "Read the billing database" : v.tier === "destructive" ? "Delete 14 stale branches" : "Push 3 commits to main"}" description="…" detail="…" onDecision={(decision) => respond(decision)} />\n<ApprovalBatch title="Apply 3 file edits" items={edits} onApprove={(ids) => apply(ids)} />`,
  },
  "prompt-composer": {
    Demo: (props) => <PromptComposerDemo placeholder={props.v.placeholder} />,
    snippet: (v) =>
      `<PromptComposer placeholder=${jsxAttribute(v.placeholder)} running={running} onSubmit={send} onStop={stop}\n  attachments={files} onRemoveAttachment={remove} queue={queue}>\n  <Button variant="ghost" size="icon" aria-label="Attach file">…</Button>\n</PromptComposer>`,
  },
  "diff-review": {
    Demo: () => <DiffReviewDemo />,
    snippet: () =>
      `<DiffReview files={files} defaultValue={{ "session-2": "kept" }} onValueChange={(decisions) => save(decisions)} />`,
  },
  message: {
    Demo: () => <MessageDemo />,
    snippet: () =>
      `<Message from="user">Why do sessions expire early?</Message>\n<Message from="assistant" actions={<>\n  <MessageCopy text={reply} />\n  <MessageAction label="Retry"><RetryIcon /></MessageAction>\n  <BranchPicker index={version} count={2} onIndexChange={setVersion} />\n</>}>\n  {reply}\n</Message>`,
  },
  conversation: {
    Demo: () => <ConversationDemo />,
    snippet: (_v, framework) =>
      framework === "react"
        ? `<Conversation>\n  {messages.map((m) => <Message key={m.id} from={m.from}>{m.text}</Message>)}\n</Conversation>`
        : `<Conversation>\n  <For each={messages()}>{(m) => <Message from={m.from}>{m.text}</Message>}</For>\n</Conversation>`,
  },
  citation: {
    Demo: () => <CitationDemo />,
    snippet: () =>
      `Refresh tokens should rotate on every use<Citation sources={[{ title: "OAuth 2.0 Security Best Current Practice", url: "https://datatracker.ietf.org/doc/html/rfc9700" }]} />.`,
  },
  "question-card": {
    Demo: (props) => <QuestionCardDemo allowOther={props.v.allowOther} />,
    snippet: (v) =>
      `<QuestionCard question="Which environments should get the fix first?"${v.allowOther ? " allowOther" : ""} options={[\n  { value: "staging", label: "Staging only" },\n  { value: "canary", label: "Canary, then everyone" },\n]} onAnswer={(answer) => reply(answer)} />`,
  },
  terminal: {
    Demo: (props) => <TerminalDemo status={props.v.status} />,
    snippet: (v) =>
      `<Terminal command="pnpm vitest run src/auth" status="${v.status}" duration="2.4s"${v.status === "error" ? " exitCode={1}" : ""} output={log} />`,
  },
  "run-status": {
    Demo: () => <RunStatusDemo />,
    snippet: () => `<RunStatus runs={runs} onOpenRun={(id) => open(id)} />`,
  },
  "outcome-summary": {
    Demo: () => <OutcomeSummaryDemo />,
    snippet: () =>
      `<OutcomeSummary\n  verified={["All 10 auth tests pass"]}\n  assumed={["Clients retry once after a 401"]}\n  incomplete={["Mobile app not tested"]} />`,
  },
  "action-log": {
    Demo: () => <ActionLogDemo />,
    snippet: () => `<ActionLog label="Agent actions" items={actions} onUndo={(id) => undo(id)} />`,
  },
  suggestions: {
    Demo: () => <SuggestionsDemo />,
    snippet: () =>
      `<Suggestions label="Follow-ups" items={["Add a test for the idle timeout", "Explain the renewal margin", "Open a pull request"]} onSelect={(text) => send(text)} />`,
  },
}

for (const item of showcaseItems) {
  const Example = previewDemos[item.name]
  playgrounds[item.name] = {
    Demo: () => <Example headingLevel={2} />,
  }
}
