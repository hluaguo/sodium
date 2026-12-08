import {
  inferBentoShape,
  packBento,
  promoteBentoShape,
  tracksForWidth,
  type BentoItemSpec,
  type BentoShape,
} from "./sodium-bento"
import { flipKeyed } from "./sodium-flip"

/** A fluid wrapper can be wider or narrower than its content. Read its intrinsic
 * size without cloning the live controls or leaving the wrapper unconstrained. */
export function naturalBentoShape(content: HTMLElement): BentoShape {
  const width = content.style.width
  content.style.width = "max-content"
  const shape = inferBentoShape(content.offsetWidth, content.offsetHeight)
  content.style.width = width
  return shape
}

/** A child can grow horizontally without resizing its fluid wrapper. Keep the
 * same ResizeObserver attached to the current children, including lazy mounts. */
export function observeBentoContent(body: HTMLElement, observer: ResizeObserver) {
  let children = Array.from(body.children)
  observer.observe(body)
  for (const child of children) observer.observe(child)
  const mutations = new MutationObserver((records) => {
    if (records.some((record) => record.target === body && record.type === "childList")) {
      for (const child of children) observer.unobserve(child)
      children = Array.from(body.children)
      for (const child of children) observer.observe(child)
    }
    // A text replacement can change intrinsic width inside a fixed-width child.
    observer.unobserve(body)
    observer.observe(body)
  })
  mutations.observe(body, { childList: true, characterData: true, subtree: true })
  return () => mutations.disconnect()
}

// Embedded tiles remain readable at roughly 15rem each, including the gaps.
const embeddedBreakpoints = { twoColumns: 480, threeColumns: 768 }
const measured = new WeakMap<HTMLElement, BentoShape>()

/** Both renderers retain keyed tiles at their old explicit grid coordinates.
 * Move them to the new coordinates together, after the children commit. */
export function observeBentoLayout(
  root: HTMLElement,
  items: readonly (BentoItemSpec & { id: string })[],
  columns: 1 | 2 | 3,
  autoMeasure: boolean,
) {
  const tiles = Array.from(root.children) as HTMLElement[]
  const bodies = tiles.map((tile) => tile.firstElementChild as HTMLElement)
  const automatic = new Set(bodies.filter((_, index) => autoMeasure && !items[index].shape))
  const containerTracks = () => tracksForWidth(root.clientWidth, columns, embeddedBreakpoints)
  const layout = () => {
    const tracks = containerTracks()
    const specs = items.map((item, index) => ({
      shape: item.shape ?? (autoMeasure ? measured.get(bodies[index]) : undefined) ?? "standard",
      compactTall: item.compactTall,
    }))
    const placements = packBento(specs, tracks)
    const changes = placements
      .map((p, i) => ({
        tile: tiles[i],
        shape: specs[i].shape,
        width: String(p.width),
        height: String(p.height),
        column: `${p.column} / span ${p.width}`,
        row: `${p.row} / span ${p.height}`,
      }))
      .filter(
        ({ tile, shape, column, row }) =>
          tile.dataset.shape !== shape || tile.style.gridColumn !== column || tile.style.gridRow !== row,
      )
    if (!changes.length && root.dataset.tracks === String(tracks)) return

    const commit = () => {
      root.dataset.tracks = String(tracks)
      for (const { tile, shape, width, height, column, row } of changes) {
        tile.dataset.shape = shape
        tile.dataset.colSpan = width
        tile.dataset.rowSpan = height
        tile.style.gridColumn = column
        tile.style.gridRow = row
      }
      return true
    }
    if (tiles.some((tile) => tile.style.gridColumn)) {
      flipKeyed(root, ":scope > [data-bento-id]", "data-bento-id", commit, { attributes: ["style"], scale: true })
    } else commit()
  }

  const observer = new ResizeObserver((entries) => {
    const dirty = new Set<HTMLElement>()
    for (const entry of entries) {
      const element = entry.target as HTMLElement
      if (element === root) {
        // The unconstrained grid supplies its optional disclosure viewport's
        // target height, including fractional rows and mid-transition changes.
        const viewport = root.parentElement
        if (viewport?.hasAttribute("data-sd-bento-viewport")) {
          viewport.style.setProperty("--sd-bento-height", `${entry.borderBoxSize[0].blockSize}px`)
        }
        continue
      }
      const body = automatic.has(element) ? element : element.parentElement
      if (body && automatic.has(body)) dirty.add(body)
    }
    let changed = false
    for (const body of dirty) {
      if (!body.offsetWidth || !body.offsetHeight) continue
      const previous = measured.get(body) ?? "standard"
      const next = promoteBentoShape(previous, naturalBentoShape(body))
      if (next !== previous) {
        measured.set(body, next)
        changed = true
      }
    }
    if (changed || Number(root.dataset.tracks) !== containerTracks()) layout()
  })
  observer.observe(root)
  const cleanups = Array.from(automatic, (body) => observeBentoContent(body, observer))
  layout()
  return () => {
    observer.disconnect()
    for (const cleanup of cleanups) cleanup()
  }
}
