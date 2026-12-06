import { For } from "solid-js"
import type { JSX } from "@solidjs/web"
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
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"

// The playground's control values, keyed by control name.
type Values = Record<string, any>

type Playground = {
  /** Renders the component from the current control values. */
  Demo: (props: { v: Values }) => JSX.Element
  /** The JSX for the current values, shown under the preview. */
  snippet: (v: Values) => string
  /** A starting `act` call for the Agent console. */
  steps: string
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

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

const frameworks = [
  { value: "solidstart", label: "SolidStart" },
  { value: "astro", label: "Astro" },
  { value: "vite", label: "Vite" },
  { value: "tanstack", label: "TanStack Start" },
]

const playgroundToaster = createToaster()

const regions = [
  { value: "us-east", label: "US East" },
  { value: "eu-central", label: "EU Central" },
  { value: "ap-south", label: "Asia Pacific" },
]

export const playgrounds: Record<string, Playground> = {
  button: {
    Demo: (props) => (
      <Button
        variant={props.v.variant}
        size={props.v.size}
        disabled={props.v.disabled}
        onClick={() => wait(1200)}
      >
        <svg data-show="pending" data-sd-spinner viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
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
        <Checkbox
          checked={props.v.indeterminate ? "indeterminate" : undefined}
          disabled={props.v.disabled}
        />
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
    snippet: (v) => `<label>\n  <Switch${attrs(v, { size: "md", disabled: false }, ["size", "disabled"])} />\n  ${v.label}\n</label>`,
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
    snippet: (v) =>
      `<Select items={regions} placeholder="${v.placeholder}"${v.disabled ? " disabled" : ""}>\n  <SelectLabel>Region</SelectLabel>\n  <SelectTrigger />\n  <SelectContent>\n    <For each={regions}>\n      {(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}\n    </For>\n  </SelectContent>\n</Select>`,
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
        <Textarea aria-label="Release notes" placeholder={props.v.placeholder} autosize={props.v.autosize} disabled={props.v.disabled} />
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
          <Slider label={props.v.label} thumbLabels={["Minimum", "Maximum"]} defaultValue={[25, 75]} showValue={props.v.showValue} disabled={props.v.disabled} />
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
    snippet: (v) => `<Collapsible>\n  <CollapsibleTrigger>${v.label}</CollapsibleTrigger>\n  <CollapsiblePanel>…</CollapsiblePanel>\n</Collapsible>`,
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
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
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
    Demo: (props) => (
      <>
        <Button
          variant="outline"
          onClick={() =>
            playgroundToaster(props.v.title, {
              description: "Live at apollo.sodium.dev",
              type: props.v.type,
              action: props.v.withAction ? { label: "Undo" } : undefined,
            })
          }
        >
          Show toast
        </Button>
        <Toaster toaster={playgroundToaster} />
      </>
    ),
    snippet: (v) =>
      `toast("${v.title}", {\n  description: "Live at apollo.sodium.dev",${v.type === "default" ? "" : `\n  type: "${v.type}",`}${v.withAction ? `\n  action: { label: "Undo", onAction: undo },` : ""}\n})`,
    steps: `[\n  { "ref": "Show toast", "action": "press" }\n]`,
  },

  avatar: {
    Demo: (props) => (
      <Avatar size={props.v.size} shape={props.v.shape}>
        <AvatarImage src={props.v.broken ? "/missing.png" : "https://avatars.githubusercontent.com/u/79226042?v=4"} alt="Solid" />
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
        <Progress label="Uploading assets" value={props.v.value === "indeterminate" ? null : Number(props.v.value)} showValue={props.v.showValue} />
      </div>
    ),
    snippet: (v) => `<Progress label="Uploading assets" value={${v.value === "indeterminate" ? "null" : v.value}}${v.showValue ? " showValue" : ""} />`,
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
    snippet: (v) =>
      `<Combobox items={frameworks}${v.disabled ? " disabled" : ""}>\n  <ComboboxLabel>Framework</ComboboxLabel>\n  <ComboboxInput placeholder="${v.placeholder}" />\n  <ComboboxContent>\n    <For each={frameworks}>\n      {(f) => <ComboboxItem value={f.value} label={f.label}>{f.label}</ComboboxItem>}\n    </For>\n  </ComboboxContent>\n</Combobox>`,
    steps: `[\n  { "ref": "Framework", "action": "setValue", "args": ["Astro"] }\n]`,
  },
}
