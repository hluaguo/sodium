import type { RegistryItem } from "../contracts.ts"
import { deps, TOKEN_SYSTEM_INFO } from "../contracts.ts"
import { primitive } from "./builders.ts"
export const foundation: RegistryItem[] = [
  primitive(
    "copy-control",
    "Copy Control",
    "Copy text from a button, report success or failure and clear feedback when its value changes. Use it to build a custom copy button.",
    { source: "copy-button", dependencies: deps, registryDependencies: ["clipboard"] },
  ),
  primitive(
    "action-control",
    "Action Control",
    "Run an async action once per press and expose loading, success and error states to a custom button. Use it to prevent duplicate submissions.",
    { source: "stateful-button", dependencies: deps, registryDependencies: ["pending-action"] },
  ),
  primitive(
    "undo-control",
    "Undo Control",
    "Delay an action so it can be undone while coordinating the countdown, keyboard shortcuts and focus between two buttons.",
    { source: "fuse-undo-button", dependencies: deps },
  ),
  primitive(
    "hold-control",
    "Hold Control",
    "Recognize a sustained press, cancel on release or Escape, and accept two virtual activations. Use it for hold-to-confirm buttons.",
    { source: "hold-to-confirm", dependencies: deps },
  ),
  primitive(
    "slide-control",
    "Slide Control",
    "Track a confirmation gesture along a rail and commit at a threshold or with a keyboard command. Use it for slide-to-confirm controls.",
    { source: "slide-to-confirm", dependencies: deps },
  ),
  primitive(
    "angle-control",
    "Angle Control",
    "Map pointer position and keyboard steps to an angle that wraps at 360 degrees. Use it to build dials and rotation controls.",
    { source: "rotation-dial", dependencies: deps },
  ),
  primitive(
    "drawing-grid",
    "Drawing Grid",
    "Handle pointer strokes, mirrored drawing and keyboard focus on a square grid, committing once per stroke. Use it for glyph editors.",
    { source: "glyph-editor", dependencies: deps, registryDependencies: ["glyph-matrix"] },
  ),
  primitive(
    "glyph-matrix",
    "Glyph Matrix",
    "Draw on square grids with glyphLine(rows, from, to, filled), rotate or mirror a glyph, and export a currentColor SVG with glyphSvg(rows).",
  ),
  primitive(
    "cubic-bezier",
    "Cubic Bézier",
    "Read CSS easing functions with parseBezier(css), write them with bezierCss(curve), and sample progress with bezierProgress(curve, time).",
  ),
  primitive(
    "reorder",
    "Reorder",
    "Move an entry to a new index without mutating the original array. Use moveAt(items, from, to) for keyboard, pointer and programmatic reordering.",
  ),
  primitive(
    "bento",
    "Bento Packing",
    "Pack tiles into rows for a given track count with packBento(items, tracks). Use it to lay out bento grids without gaps.",
  ),
  primitive(
    "bento-layout",
    "Bento Layout",
    "Observe intrinsic tile sizes and animate a responsive bento layout. Use it with Bento Grid to reflow tiles smoothly.",
    {
      registryDependencies: ["bento", "flip"],
    },
  ),
  primitive(
    "pending-action",
    "Pending Action",
    "Run one asynchronous action at a time and report pending state and errors to the caller. Use it to guard async button actions.",
  ),
  primitive(
    "hover-collection",
    "Hover Collection",
    "Track the hovered item across collection gutters. Mark items with data-sd-hover-item and spread hoverCollection(onChange) on their common parent.",
  ),
  primitive(
    "clipboard",
    "Clipboard",
    "Copy plain text with copyText(text). It returns a promise that resolves to whether the browser copied the text.",
  ),
  primitive(
    "download-text",
    "Download Text",
    "Save text with downloadText(filename, content, mimeType) or a binary file with downloadBlob(filename, blob).",
  ),
  primitive(
    "time-buckets",
    "Time Buckets",
    "Group dated rows into consecutive UTC days, months or years with timeBuckets(rows, dayOf). Empty intervals stay in the series.",
  ),
  primitive(
    "git-graph",
    "Git Graph",
    "Lay out a Git commit DAG in stable lanes with layoutGitGraph. Filter by branch, worktree or text with filterCommits and reconnect visible ancestors.",
  ),
  primitive(
    "plot-series",
    "Plot Series",
    "Map samples to lines and areas with plotSeries or zero-based columns with plotBars. Keep gaps and share a scale with seriesExtent.",
  ),
  primitive(
    "distribution",
    "Distribution",
    "Summarize finite samples with distribution(values). Use percentile(95) for a linearly interpolated percentile or bins(24) for equal-width counts.",
  ),
  primitive(
    "schedule",
    "Schedule",
    "Group timed entries by local start date with scheduleDays(items, options). Use scheduleSummary(items, savedIds) for overlaps and booked time.",
    { registryDependencies: ["clock"] },
  ),
  primitive(
    "icalendar",
    "iCalendar",
    "Turn timed events into a calendar file with toICalendar(events). Supply unique UIDs and start and end instants as Date objects or Unix milliseconds.",
  ),
  primitive(
    "column-summary",
    "Column Summary",
    "Summarize missing values, frequent categories or numeric distributions with summarizeColumn(values), and filter rows with matchesColumn.",
    { registryDependencies: ["distribution"] },
  ),
  primitive(
    "table-view",
    "Table View",
    "Search rows with filterRows, order values with sortRows and slice one-based pages with pageRows. Empty values sort last in both directions.",
  ),
  primitive(
    "csv",
    "CSV",
    "Read comma, semicolon or tab-separated rows with parseCsv(text). Write quoted fields and multiline cells with toCsv(rows).",
  ),
  primitive(
    "flip",
    "FLIP",
    "Animate keyed layout changes around a DOM update with flip or flipKeyed. Reorders respect reduced motion and can be interrupted.",
    { registryDependencies: ["theme"] },
  ),
  primitive(
    "ambient-motion",
    "Ambient Motion",
    "Use observeMotion(element, onChange) to track when an element is on screen in a visible tab. The returned function stops observation.",
  ),
  primitive(
    "readout",
    "Readout",
    "Define a read-only UI SDK primitive with defineReadout(name). Its status is available to the agent bridge and through data-status.",
    { dependencies: deps },
  ),
  primitive(
    "stick-to-bottom",
    "Stick to Bottom",
    "Keep a growing log pinned until the reader scrolls away. stickToBottom exposes scrollToBottom to resume following and destroy to stop observing.",
  ),
  primitive(
    "clock",
    "Clock",
    "Read the time in any IANA zone with readClock(options) and tick on minute boundaries with watchClock(onTick). Ticks pause in hidden tabs.",
  ),
  primitive(
    "color-scheme",
    "Color Scheme",
    "Keep a light, dark or system preference with createColorScheme(options). It persists the choice, follows the OS and syncs across tabs.",
  ),
  primitive(
    "scroll-spy",
    "Scroll Spy",
    "Track the active section and reading progress with scrollSpy(ids, onChange) in a window or scroll container. Jump with scrollToSection(id).",
  ),
  {
    name: "theme",
    title: "Theme",
    type: "registry:style",
    layer: null,
    category: "Foundation",
    description:
      "Design tokens for color, type, radius and motion, plus cascade layers every component reads. Includes light and dark themes.",
    props: [
      {
        name: "--sd-border-control",
        type: "CSS color",
        description: "Contrast-aware interactive boundaries and unfilled tracks, distinct from decorative dividers.",
      },
      {
        name: "--sd-selected",
        type: "CSS color",
        description: "Selected indicator surface paired with --sd-fg for readable selection.",
      },
    ],
    sharedFiles: [{ path: "shared/styles/theme.css", target: TOKEN_SYSTEM_INFO.css.stylesheet }],
    dependencies: deps,
    registryDependencies: [],
  },
  {
    name: "theme-tailwind",
    title: "Theme (Tailwind v4)",
    type: "registry:style",
    layer: null,
    category: "Foundation",
    description:
      "Sodium design tokens, state variants and utilities for Tailwind v4. Use it instead of the base Theme when your project uses Tailwind.",
    props: [
      {
        name: "--sd-border-control",
        type: "CSS color",
        description: "Contrast-aware interactive boundaries and unfilled tracks, distinct from decorative dividers.",
      },
      {
        name: "--sd-selected",
        type: "CSS color",
        description: "Selected indicator surface paired with --sd-fg for readable selection.",
      },
    ],
    sharedFiles: [{ path: "shared/styles/theme-tailwind.css", target: TOKEN_SYSTEM_INFO.tailwind.stylesheet }],
    dependencies: deps,
    registryDependencies: [],
  },
  primitive(
    "sound",
    "Sound",
    "Describe interface sounds as layers of tone and noise with createSound. They render in the browser with no audio files and stay off until the app calls setSoundEnabled(true).",
  ),
  primitive(
    "flap-tile",
    "Flap Tile",
    "Turn one split-flap character with createFlapTile(row, character). Call to(character) and it falls through the letters in between before it lands.",
    { styled: true },
  ),
  primitive(
    "flap",
    "Flap",
    "Turn a line of text into a departure board. Each tile clicks as it lands, from its own side of the screen.",
    { registryDependencies: ["flap-tile", "sound"] },
  ),
  primitive(
    "flick",
    "Flick",
    "Throw a switch with a small spring. On clicks higher than off, so the two are easy to tell apart.",
    { styled: true, registryDependencies: ["sound"] },
  ),
  primitive(
    "glide",
    "Glide",
    "Slide one marker between choices while the labels stay still. The note rises with each step along the row.",
    { styled: true, registryDependencies: ["sound"] },
  ),
  primitive(
    "grow",
    "Grow",
    "Open a menu or popover from the control that owns it. Closing is quicker and quieter than opening.",
    { styled: true, registryDependencies: ["sound"] },
  ),
  primitive(
    "confirm",
    "Confirm",
    "Draw a check on the control that was pressed. Two quick ticks, the second one higher, say it worked.",
    { styled: true, registryDependencies: ["sound"] },
  ),
  primitive(
    "refuse",
    "Refuse",
    "Shake a field once when its value is wrong and play two low notes. A rising pair marks the right answer.",
    { styled: true, registryDependencies: ["sound"] },
  ),
  primitive(
    "leave",
    "Leave",
    "Fade a removed row, then close the gap it leaves. Undo brings it back with the same paper sound in reverse.",
    { styled: true, registryDependencies: ["flip", "sound"] },
  ),
  primitive(
    "move",
    "Move",
    "Carry rows to their new places when their order changes. A light tick lifts the row and a heavier one sets it down.",
    { registryDependencies: ["flip", "sound"] },
  ),
  primitive(
    "hold",
    "Hold",
    "Fill a button while it is held and let go if it is released. The tone climbs with the fill and ends in a latch.",
    { styled: true, registryDependencies: ["sound"] },
  ),
  primitive(
    "interface-sounds",
    "Interface Sounds",
    "Give the Sodium components in an app their sounds with one call to attachInterfaceSounds(). Switches, tabs, menus, copy buttons, holds and split flaps respond as they change.",
    { registryDependencies: ["confirm", "flap", "flick", "glide", "grow", "hold", "sound"] },
  ),
]
