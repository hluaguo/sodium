import { demoSteps } from "./scenarios.ts"
import type { RegistryItem } from "./contracts.ts"
const bindings: Record<string, Record<string, string[]>> = {
  "elastic-slider": { slider: ["setValue"] },
  field: { input: [] },
  "json-viewer": { tree: ["setExpanded", "expand", "collapse", "expandAll", "collapseAll", "setValue", "setChecked"] },
  "tag-input": { input: ["setValue", "clear"], button: ["press"] },
  "password-strength": { "password-input": ["setValue", "clear", "setVisible", "toggleVisible"] },
  "inline-search": { button: ["press"] },
  "inline-editable-text": { input: ["setValue", "clear"] },
  "model-selector": { select: ["setOpen", "setValue", "clear", "setQuery"] },
  "effort-selector": { "segmented-control": ["setValue"] },
  "multi-select-tags": { select: ["setOpen", "setValue", "clear", "setQuery"] },
  "context-usage-meter": { meter: [] },
  "upload-progress-card": { button: ["press"] },
  "interactive-metric-card": { collapsible: ["setOpen", "press"] },
  "expandable-notification": { collapsible: ["setOpen", "press"] },
  "bento-grid": { button: ["press"] },
  "reorder-list": { button: ["press"], checkbox: ["setChecked"] },
  "progress-ring": { progress: [] },
  "collapsible-stack": { button: ["press"] },
  "reaction-bar": { toggle: ["setPressed"], popover: ["setOpen", "press"] },
  "inline-confirm": { button: ["press"] },
  reasoning: { collapsible: ["setOpen", "press"] },
  "tool-call": { collapsible: ["setOpen", "press"], "tool-call": [] },
  "approval-request": { button: ["press"], checkbox: ["setChecked"] },
  "prompt-composer": { textarea: ["setValue", "clear"], button: ["press"] },
  message: { button: ["press"] },
  conversation: { button: ["press"] },
  citation: { popover: ["setOpen", "press"] },
  "question-card": { radio: ["setValue"] },
  "run-status": { popover: ["setOpen", "press"] },
  "action-log": { button: ["press"] },
  suggestions: { button: ["press"] },
  "floating-dock": { toggle: ["setPressed"] },
  "local-time": { "local-time": [] },
  "theme-switch": { "segmented-control": ["setValue"] },
  "disclosure-pill": { collapsible: ["setOpen", "press"] },
  "dynamic-island": { toggle: ["setPressed"] },
  "morph-bar": { toggle: ["setPressed"], button: ["press"] },
  "cursor-spotlight": { toggle: ["setPressed"] },
  toolbar: { toolbar: ["press"], toggle: ["setValue", "toggle", "setPressed"] },
  stepper: { button: ["press"] },
  "radial-menu": { button: ["press"] },
  "navigation-rail": { "navigation-menu": ["setValue", "close"] },
  "breadcrumb-trail": { button: ["press"], menu: ["setOpen"] },
  "deal-pipeline": { button: ["press"], input: ["setValue", "clear"] },
  "customer-directory": { button: ["press"], input: ["setValue", "clear"] },
  "meeting-planner": { button: ["press"] },
  "feedback-roadmap": { "segmented-control": ["setValue"], toggle: ["setPressed"] },
  "project-board": { button: ["press"], checkbox: ["setChecked"], input: ["setValue", "clear"] },
  "inbox-triage": {
    button: ["press"],
    input: ["setValue", "clear"],
    toggle: ["toggle", "setPressed"],
    checkbox: ["setChecked", "setAll"],
  },
  "spatial-gallery": {
    carousel: ["setPage", "next", "previous", "setPlaying", "play", "pause"],
    "segmented-control": ["setValue"],
    toggle: ["setPressed"],
  },
  "brand-kit": { "segmented-control": ["setValue"], button: ["press"], toggle: ["setPressed"] },
  "activity-heatmap": {
    toggle: ["setValue", "toggle", "setPressed"],
    select: ["setOpen", "clear", "setQuery"],
    button: ["press"],
  },
  "metric-explorer": {
    switch: ["setChecked"],
    toggle: ["setValue", "toggle", "setPressed"],
    select: ["setOpen", "clear", "setQuery"],
    button: ["press"],
  },
  "availability-grid": {
    button: ["press"],
    select: ["setOpen", "setValue", "clear", "setQuery"],
    toggle: ["setPressed"],
  },
  "study-session": { button: ["press"] },
  "reconciliation-desk": {
    button: ["press"],
    toggle: ["setValue", "toggle", "setPressed"],
    checkbox: ["setChecked", "setAll"],
  },
  "subscription-plans": { toggle: ["setValue", "toggle", "setPressed"], checkbox: ["setChecked", "setAll"] },
  "setup-checklist": { button: ["press"], radio: ["setValue"], switch: ["setChecked"] },
  "tilt-card": { button: ["press"] },
  "morph-card": { button: ["press"] },
  "flip-card": { button: ["press"] },
  "tactile-carousel": {
    carousel: ["setPage", "next", "previous", "setPlaying", "play", "pause"],
    toggle: ["setPressed"],
  },
  "scroll-reveal": { button: ["press"], "segmented-control": ["setValue"] },
  "scroll-scene": { "segmented-control": ["setValue"], button: ["press"] },
  "card-stack": { button: ["press"] },
  "morph-tray": { button: ["press"] },
  "comparison-table": { toggle: ["setPressed"] },
  "focus-grid": { toggle: ["setPressed"] },
  "connection-beam": { button: ["press"] },
  "rolling-text": { button: ["press"], "rolling-text": [] },
  "text-scramble": { button: ["press"], "text-scramble": [] },
  "text-morph": { button: ["press"], "text-morph": [] },
  "trip-itinerary": {
    button: ["press"],
    tabs: ["setValue"],
    input: ["clear"],
    select: ["setOpen", "setQuery"],
    toggle: ["setPressed"],
  },
  "place-explorer": { button: ["press"], input: ["setValue", "clear"], toggle: ["setPressed"] },
  "permission-matrix": { input: ["setValue", "clear"], toggle: ["setPressed"] },
  "order-tracker": { toggle: ["setPressed"], button: ["press"] },
  "voice-session": { button: ["press"], toggle: ["setPressed"] },
  "agent-composer": {
    "token-input": ["setValue", "insert", "removeToken", "clear"],
    "file-input": ["addFiles", "removeFile", "open"],
    select: ["setOpen", "setQuery"],
    button: ["press"],
  },
  "prompt-library": { button: ["press"], input: ["setValue", "clear"], select: ["setOpen", "setQuery"] },
  "execution-inspector": {
    waterfall: ["setValue", "setExpanded", "expand", "collapse", "expandAll", "collapseAll"],
    button: ["press"],
  },
  "agent-workspace": {
    resizable: ["setLayout", "collapse", "expand"],
    tree: ["setExpanded", "expandAll", "collapseAll", "setValue", "setChecked"],
    textarea: ["clear"],
    button: ["press"],
  },
  "approval-inbox": { select: ["setOpen", "setValue", "clear", "setQuery"], button: ["press"] },
  "evaluation-dashboard": { select: ["setOpen", "setValue", "clear", "setQuery"], button: ["press"] },
  "document-processing-desk": {
    "file-input": ["setValue", "addFiles", "removeFile", "clear", "open"],
    button: ["press"],
  },
  "usage-dashboard": { select: ["setOpen", "setValue", "clear", "setQuery"], button: ["press"] },
  "workflow-editor": { button: ["press"], input: ["setValue", "clear"], select: ["setOpen", "setQuery"] },
  lens: { lens: ["moveTo", "setZoom", "show", "hide"], "segmented-control": ["setValue"] },
  "shine-text": { "shine-text": ["play", "pause", "resume"], "segmented-control": ["setValue"], button: ["press"] },
  "mosaic-reveal": { toggle: ["setPressed"] },
  "textured-progress": { slider: ["setValue"], toggle: ["setPressed"] },
  "relief-field": { switch: ["setChecked"] },
  "moire-print": { switch: ["setChecked"] },
  "border-glow": { "border-glow": ["trace", "clear"], button: ["press"] },
  aurora: { aurora: ["pause", "play"], button: ["press"], "segmented-control": ["setValue"] },
  marquee: { button: ["press"] },
  "image-compare": { slider: ["setValue"] },
  "scroll-progress": { button: ["press"] },
  "interactive-accordion-gallery": { button: ["press"] },
  "command-palette": { command: ["setValue", "setQuery", "setPages", "run"] },
  "sign-in": {
    input: ["setValue", "clear"],
    "password-input": ["setVisible", "toggleVisible"],
    checkbox: ["setChecked"],
    button: ["press"],
  },
  "account-settings": {
    input: ["setValue", "clear"],
    select: ["setOpen", "setQuery"],
    switch: ["setChecked"],
    button: ["press"],
  },
  "api-keys": { input: ["setValue", "clear"], select: ["setOpen", "setQuery"], button: ["press"] },
  "team-members": { input: ["setValue", "clear"], select: ["setOpen", "setQuery"], button: ["press"] },
  "status-page": { "segmented-control": ["setValue"], collapsible: ["setOpen", "press"] },
  "audit-log": { input: ["setValue", "clear"], select: ["setOpen", "setQuery"], button: ["press"] },
  "usage-slider-calculator": { slider: ["setValue"], button: ["press"] },
  "shortcut-cheatsheet": { input: ["setValue", "clear"], button: ["press"] },
  "changelog-feed": { button: ["press"], collapsible: ["setOpen"] },
  "work-grid": { "segmented-control": ["setValue"] },
  navbar: { "navigation-menu": ["setValue", "close"] },
  portfolio: { "segmented-control": ["setValue"], "copy-button": ["copy"] },
}

const demoControls = new Set([
  "bento-grid",
  "lens",
  "shine-text",
  "border-glow",
  "aurora",
  "textured-progress",
  "field",
  "mosaic-reveal",
  "relief-field",
  "moire-print",
])
export function agentContract(item: RegistryItem) {
  const { agent, name } = item
  if (!agent)
    return demoSteps(item).length
      ? { composition: {}, conditional: [], demo: { controls: {}, steps: demoSteps(item) } }
      : undefined
  const targets = bindings[name] ?? (agent.actions.length || agent.reads.length ? { [name]: agent.actions } : {})
  const instance = targets[name]
  const children = Object.fromEntries(Object.entries(targets).filter(([kind]) => kind !== name))
  const covered = new Set(Object.values(targets).flat())
  for (const action of covered)
    if (!agent.actions.includes(action)) throw new Error(`${name}: undeclared bridge action ${action}`)
  const conditional = agent.actions.filter((action) => !covered.has(action))
  const group =
    name === "toggle"
      ? { field: "pressed", actions: ["setValue", "toggle"] }
      : name === "checkbox"
        ? { field: "checked", actions: ["setValue", "setAll"] }
        : undefined
  return {
    instance,
    group,
    composition: demoControls.has(name) ? {} : children,
    conditional,
    demo: { controls: demoControls.has(name) ? children : {}, steps: demoSteps(item) },
  }
}
