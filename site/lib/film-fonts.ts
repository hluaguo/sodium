import book from "@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2"
import bookItalic from "@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-italic.woff2"
import condensed from "@fontsource/league-gothic/files/league-gothic-latin-400-normal.woff2"
import fell from "@fontsource/im-fell-double-pica/files/im-fell-double-pica-latin-400-normal.woff2"
import fellItalic from "@fontsource/im-fell-double-pica/files/im-fell-double-pica-latin-400-italic.woff2"
import geometric from "@fontsource-variable/jost/files/jost-latin-wght-normal.woff2"
import hand from "@fontsource/homemade-apple/files/homemade-apple-latin-400-normal.woff2"
import pixel from "@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff2"
import quiet from "@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2"
import serif from "@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2"
import serifItalic from "@fontsource-variable/newsreader/files/newsreader-latin-opsz-italic.woff2"
import slab from "@fontsource/ultra/files/ultra-latin-400-normal.woff2"
import swiss from "@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2"
import teletext from "@fontsource/vt323/files/vt323-latin-400-normal.woff2"
import times from "@fontsource/tinos/files/tinos-latin-400-normal.woff2"
import timesItalic from "@fontsource/tinos/files/tinos-latin-400-italic.woff2"
import typewriter from "@fontsource/special-elite/files/special-elite-latin-400-normal.woff2"
import { faces, loadFonts, type Font } from "../../frames/kit/shared/fonts"

type SiteFont = "sans" | "display" | "mono"
type FilmFont = Exclude<Font, SiteFont>

const files: Record<FilmFont, { normal: string; italic?: string }> = {
  book: { normal: book, italic: bookItalic },
  condensed: { normal: condensed },
  fell: { normal: fell, italic: fellItalic },
  geometric: { normal: geometric },
  hand: { normal: hand },
  pixel: { normal: pixel },
  quiet: { normal: quiet },
  serif: { normal: serif, italic: serifItalic },
  slab: { normal: slab },
  swiss: { normal: swiss },
  teletext: { normal: teletext },
  times: { normal: times, italic: timesItalic },
  typewriter: { normal: typewriter },
}
const registered = new Map<FilmFont, Promise<unknown>>()

const isFilmFont = (name: Font): name is FilmFont => name in files

function register(name: FilmFont) {
  const { family, weights } = faces[name]
  const loading = Promise.all(
    Object.entries(files[name]).map(async ([style, file]) => {
      const face = new FontFace(family, `url("${file}")`, { style, weight: weights.join(" ") })
      document.fonts.add(await face.load())
    }),
  )
  registered.set(name, loading)
  loading.catch(() => registered.delete(name))
  return loading
}

export async function filmFonts(...names: Font[]) {
  try {
    await Promise.all(names.filter(isFilmFont).map((name) => registered.get(name) ?? register(name)))
    await loadFonts(names)
  } catch (error) {
    console.warn("A film is playing in fallback type.", error)
  }
}
