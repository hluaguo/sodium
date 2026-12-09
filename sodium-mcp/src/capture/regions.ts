/** Crop rectangles in viewport CSS pixels. */
import type { ElementHandle, Page } from "playwright-core"
import { visibleRegion } from "../page/scripts.ts"
import { ToolError } from "../util/errors.ts"
import type { Crop } from "../images/sheets.ts"

/** The element's painted bounds plus padding, clamped to the viewport. */
export async function viewportCrop(page: Page, component: ElementHandle, padding: number): Promise<Crop> {
  const box = await component.evaluate(visibleRegion)
  const viewport = page.viewportSize()
  if (!box.width || !box.height || !viewport) throw new ToolError("Capture region must have visible bounds.")
  const left = Math.max(0, Math.floor(box.x - padding))
  const top = Math.max(0, Math.floor(box.y - padding))
  const right = Math.min(viewport.width, Math.ceil(box.x + box.width + padding))
  const bottom = Math.min(viewport.height, Math.ceil(box.y + box.height + padding))
  if (right <= left || bottom <= top) throw new ToolError("Capture region is outside the viewport.")
  return [left, top, right, bottom]
}
