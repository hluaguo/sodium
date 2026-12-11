/** Seeing the UI: a still inspection, a recorded capture, single frames and comparisons. */
import type { ElementHandle } from "playwright-core"
import { z } from "zod"
import { Action } from "../capture/actions.ts"
import { compareCaptures } from "../capture/compare.ts"
import { recordCapture } from "../capture/record.ts"
import { viewportCrop } from "../capture/regions.ts"
import { pageSnapshot } from "../page/bridge.ts"
import { auditLayout, pageMedia, scrollPage } from "../page/scripts.ts"
import { inspectProperty } from "../page/styles.ts"
import { resolveInspection, Target } from "../page/targets.ts"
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
    "Findings identify overflow, clipped controls, word breaks, overlaps, grid holes and scaled-down demos.\n" +
    "expand opens a disclosure before inspection. style_property explains a declaration on the region or scroll_to target. " +
    "save_as keeps the image for sodium_compare or sodium_frame.",
  input: z
    .object({
      region: Target.optional(),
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
      save_as: SaveAs.optional(),
      snapshot: z.enum(["none", "summary", "full"]).default("none"),
    })
    .strict(),
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  async run(args, { session }) {
    if (args.save_as === "latest") throw new ToolError("'latest' is reserved. Choose another save_as name.")
    if (args.scroll_to !== undefined && args.scroll_y !== undefined)
      throw new ToolError("Specify either scroll_to or scroll_y.")
    if (args.style_property && !args.region && !args.scroll_to)
      throw new ToolError("style_property requires a region or scroll_to target.")
    const page = session.current()
    let component: ElementHandle | null = null
    let destination: ElementHandle | null = null
    try {
      if (args.scroll_to !== undefined) {
        destination = await resolveInspection(page, args.scroll_to, args.expand)
        await destination.evaluate((el: Element) => el.scrollIntoView({ block: "center", behavior: "instant" }))
      } else if (args.scroll_y !== undefined) {
        await scrollPage(page, args.scroll_y)
      }
      if (args.region !== undefined) {
        component = await resolveInspection(page, args.region, args.expand)
        if (args.scroll_y === undefined && args.scroll_to === undefined) await component.scrollIntoViewIfNeeded()
      }
      const viewport = page.viewportSize()!
      const [left, top, right, bottom] = component
        ? await viewportCrop(page, component, args.padding)
        : [0, 0, viewport.width, viewport.height]
      const scroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }))
      const report: Record<string, unknown> = {
        ...(await pageSnapshot(page, args.snapshot)),
        viewport,
        scroll,
      }
      if (args.audit) Object.assign(report, await auditLayout(page, component))
      else Object.assign(report, { auditSummary: { audited: false }, findings: [] })
      const cdp = await page.context().newCDPSession(page)
      let shot: { data: string }
      try {
        if (args.style_property)
          report.style = {
            targetFrom: component ? "region" : "scroll_to",
            target: args.region ?? args.scroll_to,
            ...(await inspectProperty(cdp, (component ?? destination)!, args.style_property)),
          }
        shot = (await cdp.send("Page.captureScreenshot", {
          format: "jpeg",
          quality: 95,
          captureBeyondViewport: false,
          clip: { x: left + scroll.x, y: top + scroll.y, width: right - left, height: bottom - top, scale: 1 },
        })) as { data: string }
      } finally {
        await cdp.detach().catch(() => {})
      }
      const image = Buffer.from(shot.data, "base64")
      if (args.region !== undefined)
        report.captureRegion = { x: left, y: top, width: right - left, height: bottom - top }
      const config = {
        url: page.url(),
        viewport,
        scroll,
        region: args.region ?? null,
        captureRegion: report.captureRegion ?? null,
        ...(await pageMedia(page)),
      }
      const still = [{ ms: 0, data: image }]
      session.captures.retain(args.save_as, { report, recording: still, frames: still, config })
      return { value: report, image }
    } finally {
      await destination?.dispose().catch(() => {})
      await component?.dispose().catch(() => {})
    }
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
