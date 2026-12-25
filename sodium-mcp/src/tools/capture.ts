import { z } from "zod"
import { Viewport, ViewportWidth } from "../browser/viewport.ts"
import { inspectLayout } from "../capture/inspect.ts"
import { Action, WireAction } from "../capture/actions.ts"
import { compareCaptures } from "../capture/compare.ts"
import { recordCapture } from "../capture/record.ts"
import { Target, WireTarget } from "../page/targets.ts"
import { inspectDocument } from "../page/document.ts"
import { inspectPerformance } from "../page/performance.ts"
import { ToolError } from "../util/errors.ts"
import { defineTool } from "./define.ts"

const SaveAs = z.string().min(1).max(80)

const CaptureInput = z.strictObject({
  action: Action,
  watch: z.string().optional(),
  duration_ms: z.number().int().min(100).max(4000).default(480),
  frames: z.number().int().min(1).max(12).default(7),
  playback_rate: z.number().min(0.1).max(1).default(1),
  region: Target.optional(),
  padding: z.number().int().min(0).max(240).default(24),
  wait_for_end: z.boolean().default(true),
  show_cursor: z.boolean().default(false),
  watches: z
    .record(z.string(), z.string())
    .refine((value) => Object.keys(value).length <= 8, "At most eight watches.")
    .optional(),
  accessibility: z.boolean().default(false),
  image: z.boolean().default(true),
  compact: z.boolean().default(true),
  snapshot: z.enum(["diff", "full", "none"]).default("diff"),
  save_as: SaveAs.optional(),
})

export const capture = defineTool({
  name: "sodium_capture",
  title: "Record UI",
  description: 'image=false skips JPEG. Crop with region="target".',
  input: CaptureInput.extend({ action: WireAction, region: WireTarget.optional() }),
  parse: (args) => CaptureInput.parse(args),
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  async run(args, { session }) {
    if (args.save_as === "latest") {
      throw new ToolError("'latest' refers to the current recording. Choose another save_as name.")
    }
    const { report, image, failed } = await recordCapture(session.current(), session.captures, args)
    return { value: report, image, failed }
  },
})

const InspectInput = z.strictObject({
  viewports: z
    .array(z.union([ViewportWidth, Viewport]))
    .min(1)
    .max(6)
    .optional(),
  region: Target.optional(),
  full_region: z.boolean().default(false),
  padding: z.number().int().min(0).max(240).default(24),
  scroll_y: z.number().int().min(0).optional(),
  scroll_to: Target.optional(),
  expand: z.boolean().default(false),
  style_property: z.string().min(1).optional(),
  audit: z.boolean().default(true),
  accessibility: z.boolean().default(false),
  performance: z.boolean().default(false),
  document: z.boolean().default(false),
  image: z.boolean().default(true).describe("Set false to skip screenshots and save image tokens."),
  save_as: SaveAs.optional(),
  snapshot: z.enum(["none", "summary", "full"]).default("none"),
})

export const inspect = defineTool({
  name: "sodium_inspect",
  title: "Inspect layout",
  description: "Check layout, accessibility, CSS, metadata and page weight. save_as needs an image.",
  input: InspectInput.extend({ region: WireTarget.optional(), scroll_to: WireTarget.optional() }),
  parse: (args) => InspectInput.parse(args),
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  async run(args, { session }) {
    if (!args.image && args.save_as !== undefined) throw new ToolError("image=false cannot be combined with save_as.")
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
  description: "Align by elapsed input time. diff highlights changes and needs an image.",
  input: z.object({
    baseline: z.string(),
    candidate: z.string().default("latest"),
    frames: z.number().int().min(3).max(8).default(6),
    at_ms: z.array(z.number()).min(1).max(8).optional(),
    diff: z.boolean().default(false),
    image: z.boolean().default(true).describe("Set false to return metrics and pixelDiff without the JPEG sheet."),
  }),
  annotations: { readOnlyHint: true, openWorldHint: false },
  async run(args, { session }) {
    const { report, image } = await compareCaptures(
      session.captures,
      args.baseline,
      args.candidate,
      args.frames,
      args.at_ms,
      args.diff,
      args.image,
    )
    return { value: report, image }
  },
})

export const frame = defineTool({
  name: "sodium_frame",
  title: "Read one frame",
  description: "Full-size JPEG. -1 is last.",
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
