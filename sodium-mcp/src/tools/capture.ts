import { z } from "zod"
import { Viewport, ViewportWidth } from "../browser/viewport.ts"
import { inspectLayout } from "../capture/inspect.ts"
import { Action } from "../capture/actions.ts"
import { compareCaptures } from "../capture/compare.ts"
import { recordCapture } from "../capture/record.ts"
import { Target } from "../page/targets.ts"
import { inspectDocument } from "../page/document.ts"
import { inspectPerformance } from "../page/performance.ts"
import { ToolError } from "../util/errors.ts"
import { defineTool } from "./define.ts"

const SaveAs = z.string().min(1).max(80)

export const capture = defineTool({
  name: "sodium_capture",
  title: "Record an interaction",
  description:
    "Record idle motion, an input, or a timed sequence. Returns a JPEG filmstrip, findings and changed refs.\n" +
    'Set region to "target" or a CSS/role/ref target to crop. watch and watches track CSS selectors.\n' +
    "accessibility adds Chromium AX deltas. wait_for_end follows finite motion and flags persistent ending styles.\n" +
    "frames (1–12) samples the recording; one selects the final frame. playback_rate slows CSS motion.\n" +
    "show_cursor marks the filmstrip. save_as keeps a named recording. For complete telemetry and\n" +
    'all watch and pointer samples plus both bridge snapshots, use compact=false and snapshot="full". snapshot="none" skips bridge snapshots.',
  input: z.object({
    action: Action,
    watch: z.string().optional(),
    duration_ms: z.number().int().min(100).max(4000).default(480),
    frames: z.number().int().min(1).max(12).default(7),
    playback_rate: z.number().min(0.1).max(1).default(1),
    region: z.union([z.literal("target"), Target]).optional(),
    padding: z.number().int().min(0).max(240).default(24),
    wait_for_end: z.boolean().default(true),
    show_cursor: z.boolean().default(false),
    watches: z
      .record(z.string(), z.string())
      .refine((value) => Object.keys(value).length <= 8, "At most eight watches.")
      .optional(),
    accessibility: z.boolean().default(false),
    compact: z.boolean().default(true),
    snapshot: z.enum(["diff", "full", "none"]).default("diff"),
    save_as: SaveAs.optional(),
  }),
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  async run(args, { session }) {
    if (args.save_as === "latest") {
      throw new ToolError("'latest' refers to the current recording. Choose another save_as name.")
    }
    const { report, image, failed } = await recordCapture(session.current(), session.captures, args)
    return { value: report, image, failed }
  },
})

export const inspect = defineTool({
  name: "sodium_inspect",
  title: "Inspect layout",
  description:
    "Inspect the open page in one full-resolution screenshot. Optionally scroll, crop and audit a region.\n" +
    "Pass viewports for a responsive comparison on the live page, then use sodium_frame by frameIndex. " +
    "Findings identify overflow, clipped controls, word breaks, overlaps, grid holes and scaled-down demos.\n" +
    "expand opens a disclosure before inspection. style_property explains a declaration on the region or scroll_to target. " +
    "document compares served and rendered metadata. performance measures navigation timing and page weight. " +
    "save_as keeps the image for sodium_compare or sodium_frame.",
  input: z
    .object({
      viewports: z
        .array(z.union([ViewportWidth, Viewport]))
        .min(1)
        .max(6)
        .optional()
        .describe(
          "Compare widths at the current height or explicit sizes, e.g. [320, 768, {width:1440,height:900}]. Restores viewport and scroll.",
        ),
      region: Target.optional(),
      full_region: z
        .boolean()
        .default(false)
        .describe(
          "Include the part of a region outside the viewport, up to 4 megapixels. Ancestor clipping still applies.",
        ),
      padding: z.number().int().min(0).max(240).default(24),
      scroll_y: z.number().int().min(0).optional(),
      scroll_to: Target.optional(),
      expand: z.boolean().default(false).describe("Open a disclosure targeted by region, scroll_to or a role scope."),
      style_property: z
        .string()
        .min(1)
        .optional()
        .describe("Explain a CSS property on region when supplied, otherwise on scroll_to."),

      audit: z.boolean().default(true),
      performance: z
        .boolean()
        .default(false)
        .describe(
          "Summarize browser timings and reported byte counts by resource type, including the five largest decoded assets.",
        ),
      document: z
        .boolean()
        .default(false)
        .describe(
          "Compare served and live titles, robots directives, canonical URLs, social tags, JSON-LD, headings and links without another request.",
        ),
      save_as: SaveAs.optional(),
      snapshot: z.enum(["none", "summary", "full"]).default("none"),
    })
    .strict(),
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  async run(args, { session }) {
    if (args.save_as === "latest") throw new ToolError("'latest' is reserved. Choose another save_as name.")
    if (args.scroll_to !== undefined && args.scroll_y !== undefined)
      throw new ToolError("Specify either scroll_to or scroll_y.")
    if (args.full_region && !args.region) throw new ToolError("full_region requires a region.")
    if (args.style_property && !args.region && !args.scroll_to)
      throw new ToolError("style_property requires a region or scroll_to target.")
    const page = session.current()
    const performance = args.performance ? await inspectPerformance(page) : undefined
    const document = args.document ? await inspectDocument(page) : undefined
    const { report, image } = await inspectLayout(page, session.captures, args)
    return { value: { ...report, ...(document ? { document } : {}), ...(performance ? { performance } : {}) }, image }
  },
})

export const compare = defineTool({
  name: "sodium_compare",
  title: "Compare captures",
  description:
    "Compare two retained captures by elapsed input time. Returns paired filmstrips, measurements,\n" +
    "per-watch geometry ranges and explicit configuration differences. Use names from capture save_as.\n" +
    "at_ms optionally selects specific elapsed times instead of evenly spaced pairs.",
  input: z.object({
    baseline: z.string(),
    candidate: z.string().default("latest"),
    frames: z.number().int().min(3).max(8).default(6),
    at_ms: z.array(z.number()).min(1).max(8).optional(),
  }),
  annotations: { readOnlyHint: true, openWorldHint: false },
  async run(args, { session }) {
    const { report, image } = await compareCaptures(
      session.captures,
      args.baseline,
      args.candidate,
      args.frames,
      args.at_ms,
    )
    return { value: report, image }
  },
})

export const frame = defineTool({
  name: "sodium_frame",
  title: "Read one frame",
  description: "Inspect a full-resolution JPEG by index (-1 is last) from latest or a named capture_id.",
  input: z.object({
    index: z.number().int().min(-120).default(-1),
    source: z.enum(["filmstrip", "recording"]).default("filmstrip"),
    capture: z.string().default("latest"),
    capture_id: z.string().optional(),
  }),
  annotations: { readOnlyHint: true, openWorldHint: false },
  async run(args, { session }) {
    let name = args.capture
    if (args.capture_id !== undefined) {
      if (name !== "latest" && name !== args.capture_id) throw new ToolError("Specify one capture name.")
      name = args.capture_id
    }
    const stored = session.captures.get(name)
    const frames = args.source === "recording" ? stored.recording : stored.frames
    if (!(-frames.length <= args.index && args.index < frames.length)) {
      throw new ToolError(
        `Frame ${args.index} unavailable. The current ${args.source} contains ${frames.length} frames.`,
      )
    }
    const index = ((args.index % frames.length) + frames.length) % frames.length
    const { ms, data } = frames[index]
    return { value: { index, ms, capture: name }, image: data }
  },
})
