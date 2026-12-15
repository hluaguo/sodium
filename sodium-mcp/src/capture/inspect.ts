import type { ElementHandle, Page } from "playwright-core"
import type { Viewport } from "../browser/viewport.ts"
import { viewportSheet, type ViewportPanel } from "../images/sheets.ts"
import { inspectAccessibility } from "../page/accessibility.ts"
import { pageSnapshot, type SnapshotMode } from "../page/bridge.ts"
import { auditLayout, nextFrames, pageMedia, scrollPage, settle } from "../page/scripts.ts"
import { inspectProperty } from "../page/styles.ts"
import { resolveInspection, type Target } from "../page/targets.ts"
import { conciseError, ToolError } from "../util/errors.ts"
import { viewportCrop } from "./regions.ts"
import type { CaptureStore, Frame } from "./store.ts"

type Inspection = {
  viewports?: (number | Viewport)[]
  region?: Target
  full_region: boolean
  padding: number
  scroll_y?: number
  scroll_to?: Target
  expand: boolean
  style_property?: string
  audit: boolean
  accessibility: boolean
  image: boolean
  save_as?: string
  snapshot: SnapshotMode
}

async function inspectViewport(page: Page, args: Inspection) {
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
      if (args.viewports && !(await component.isVisible()))
        throw new ToolError("Capture region is hidden at this size.")
      if (args.scroll_y === undefined && args.scroll_to === undefined) await component.scrollIntoViewIfNeeded()
    }
    const viewport = page.viewportSize()!
    const [left, top, right, bottom] = component
      ? await viewportCrop(page, component, args.padding, args.full_region)
      : [0, 0, viewport.width, viewport.height]
    const scroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }))
    const report: Record<string, unknown> = {
      ...(await pageSnapshot(page, args.snapshot)),
      viewport,
      scroll,
    }
    if (args.audit) Object.assign(report, await auditLayout(page, component))
    else Object.assign(report, { auditSummary: { audited: false }, findings: [] })
    if (args.accessibility) report.accessibility = await inspectAccessibility(page, component)
    let image: Buffer | undefined
    if (args.image || args.style_property) {
      const cdp = await page.context().newCDPSession(page)
      try {
        if (args.style_property)
          report.style = {
            targetFrom: component ? "region" : "scroll_to",
            target: args.region ?? args.scroll_to,
            ...(await inspectProperty(cdp, (component ?? destination)!, args.style_property)),
          }
        if (args.image) {
          const shot = await cdp.send("Page.captureScreenshot", {
            format: "jpeg",
            quality: 95,
            captureBeyondViewport: args.full_region,
            clip: { x: left + scroll.x, y: top + scroll.y, width: right - left, height: bottom - top, scale: 1 },
          })
          image = Buffer.from(shot.data, "base64")
        }
      } finally {
        await cdp.detach().catch(() => {})
      }
    }
    if (args.region !== undefined) report.captureRegion = { x: left, y: top, width: right - left, height: bottom - top }
    return { report, image }
  } finally {
    await destination?.dispose().catch(() => {})
    await component?.dispose().catch(() => {})
  }
}

async function rememberPosition(page: Page, nested: boolean) {
  return page.evaluateHandle((nested) => {
    const scrollers: { el: Element; left: number; top: number }[] = []
    if (nested) {
      for (const el of document.querySelectorAll("*")) {
        if (el === document.scrollingElement || !(el.clientHeight || el.clientWidth)) continue
        if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth) continue
        scrollers.push({ el, left: el.scrollLeft, top: el.scrollTop })
      }
    }
    return { left: scrollX, top: scrollY, scrollers }
  }, nested)
}

export async function inspectLayout(page: Page, captures: CaptureStore, args: Inspection) {
  if (!args.viewports) {
    const { report, image } = await inspectViewport(page, args)
    if (!image) return { report, image }
    const config = {
      url: page.url(),
      viewport: report.viewport,
      scroll: report.scroll,
      region: args.region ?? null,
      ...(args.full_region ? { fullRegion: true } : {}),
      captureRegion: report.captureRegion ?? null,
      ...(await pageMedia(page)),
    }
    const still = [{ ms: 0, data: image }]
    captures.retain(args.save_as, { report, recording: still, frames: still, config })
    return { report, image }
  }

  const original = page.viewportSize()!
  const sizes = args.viewports.map((size) =>
    typeof size === "number" ? { width: size, height: original.height } : size,
  )
  const position = await rememberPosition(page, !!(args.region || args.scroll_to))
  const panels: ViewportPanel[] = []
  const frames: Frame[] = []
  const viewports: Record<string, unknown>[] = []
  let unavailable = 0
  const url = page.url()
  try {
    for (const viewport of sizes) {
      try {
        await page.setViewportSize(viewport)
        await nextFrames(page)
        const settled = await settle(page, 500)
        if (args.scroll_y === undefined && !args.scroll_to && !args.region)
          await position.evaluate(({ left, top }) => scrollTo({ left, top, behavior: "instant" }))
        const { report, image } = await inspectViewport(page, args)
        const frameIndex = image ? frames.length : undefined
        const findings = (report.auditSummary as { total?: number }).total
        if (image) frames.push({ ms: 0, data: image })
        panels.push({ viewport, image, frameIndex, findings })
        if (report.url === url) delete report.url
        if (image) report.frameIndex = frameIndex
        if (!settled) report.motionPending = true
        viewports.push(report)
      } catch (error) {
        unavailable++
        panels.push({ viewport })
        viewports.push({ viewport, error: conciseError(error).split("\n    at ")[0] })
      }
    }
  } finally {
    try {
      await page.setViewportSize(original)
      await nextFrames(page)
      await position.evaluate(({ left, top, scrollers }) => {
        for (const entry of scrollers) {
          if (entry.el.isConnected && (entry.el.scrollTop !== entry.top || entry.el.scrollLeft !== entry.left))
            entry.el.scrollTo({ left: entry.left, top: entry.top, behavior: "instant" })
        }
        scrollTo({ left, top, behavior: "instant" })
      })
    } finally {
      await position.dispose().catch(() => {})
    }
  }
  if (unavailable === sizes.length) throw new ToolError("No viewport could be inspected.", { url, viewports })
  const report = {
    url,
    viewports,
    ...(args.audit ? { totalFindings: panels.reduce((sum, panel) => sum + (panel.findings ?? 0), 0) } : {}),
    ...(unavailable ? { unavailable } : {}),
  }
  if (!args.image) return { report, image: undefined }
  const image = await viewportSheet(panels)
  const config = {
    url,
    viewports: sizes,
    region: args.region ?? null,
    ...(args.full_region ? { fullRegion: true } : {}),
    captureRegions: viewports.map((view) => view.captureRegion ?? null),
    ...(await pageMedia(page)),
  }
  captures.retain(args.save_as, { report, frames, recording: [{ ms: 0, data: image }], config })
  return { report, image }
}
