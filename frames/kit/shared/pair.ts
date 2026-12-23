import { artwork } from "./artwork.ts"
import { cover, type FrameProps } from "./frame.ts"
import { props, sheet, type Pen } from "./studio.ts"

/** Two shots for a transition. The photographs stand in until the user supplies both. */
export function pair(from: URL, to: URL) {
  const photos = artwork({ from, to })
  const show = (c: Pen, image: CanvasImageSource | undefined, zoom: number) => {
    if (!image) return
    cover(c, image, 800 - 800 * zoom, 450 - 450 * zoom, 1600 * zoom, 900 * zoom)
  }
  const flat: [HTMLCanvasElement, Pen][] = []
  return {
    defaults: props("", "", "#000000", "#ffffff", "#ffffff"),
    prepare: photos.prepare,
    from: (c: Pen, p: FrameProps, zoom = 1) => show(c, p.images?.[0] ?? photos.images.from, zoom),
    to: (c: Pen, p: FrameProps, zoom = 1) => show(c, p.images?.[1] ?? photos.images.to, zoom),
    /** Both shots cropped to 1600 by 900, for transitions that cut them into parts. */
    frames(p: FrameProps) {
      return ([photos.images.from, photos.images.to] as const).map((image, i) => {
        const [canvas, c] = (flat[i] ??= sheet())
        show(c, p.images?.[i] ?? image, 1)
        return canvas
      }) as [HTMLCanvasElement, HTMLCanvasElement]
    },
  }
}
