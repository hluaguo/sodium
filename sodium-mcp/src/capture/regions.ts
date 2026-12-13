import type { ElementHandle, Page } from "playwright-core"
import { visibleRegion } from "../page/scripts.ts"
import { ToolError } from "../util/errors.ts"
import type { Crop } from "../images/sheets.ts"

export async function viewportCrop(page: Page, component: ElementHandle, padding: number, full = false): Promise<Crop> {
  const box = await component.evaluate(visibleRegion)
  const viewport = page.viewportSize()
  if (!box.width || !box.height || !viewport) throw new ToolError("Capture region must have visible bounds.")
  const bounds = full
    ? await page.evaluate(() => ({
        left: -scrollX,
        top: -scrollY,
        right: document.documentElement.scrollWidth - scrollX,
        bottom: document.documentElement.scrollHeight - scrollY,
      }))
    : { left: 0, top: 0, right: viewport.width, bottom: viewport.height }
  const left = Math.max(bounds.left, Math.floor(box.x - padding))
  const top = Math.max(bounds.top, Math.floor(box.y - padding))
  const right = Math.min(bounds.right, Math.ceil(box.x + box.width + padding))
  const bottom = Math.min(bounds.bottom, Math.ceil(box.y + box.height + padding))
  if (right <= left || bottom <= top)
    throw new ToolError(full ? "Capture region is outside the document." : "Capture region is outside the viewport.")
  if (full && (right - left > 8192 || bottom - top > 8192 || (right - left) * (bottom - top) > 4_000_000))
    throw new ToolError(
      "Full region exceeds 4 megapixels or 8192px on one side. Use a smaller region or omit full_region.",
    )
  return [left, top, right, bottom]
}
