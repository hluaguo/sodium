export type Font =
  | "sans" | "display" | "mono" | "serif"
  | "quiet" | "swiss" | "book" | "geometric"
  | "fell" | "slab" | "condensed" | "typewriter" | "teletext" | "pixel" | "times" | "hand"
export type Face = {
  family: string
  slug: string
  axis?: "wght" | "opsz"
  weights: [min: number, max: number]
  italic: boolean
  fallback: "sans-serif" | "monospace" | "serif" | "cursive"
}

const variable = (family: string, slug: string, weights: Face["weights"], fallback: Face["fallback"], italic = false): Face => ({
  family: family + " Variable",
  slug,
  axis: "wght",
  weights,
  italic,
  fallback,
})
const single = (family: string, slug: string, fallback: Face["fallback"], italic = false): Face => ({
  family,
  slug,
  weights: [400, 400],
  italic,
  fallback,
})

export const faces: Record<Font, Face> = {
  sans: variable("Geist", "geist", [100, 900], "sans-serif"),
  display: variable("Archivo", "archivo", [100, 900], "sans-serif"),
  mono: variable("Geist Mono", "geist-mono", [100, 900], "monospace"),
  serif: { family: "Newsreader Variable", slug: "newsreader", axis: "opsz", weights: [200, 800], italic: true, fallback: "serif" },
  quiet: variable("Hanken Grotesk", "hanken-grotesk", [100, 900], "sans-serif"),
  swiss: variable("Inter Tight", "inter-tight", [100, 900], "sans-serif"),
  book: variable("EB Garamond", "eb-garamond", [400, 800], "serif", true),
  geometric: variable("Jost", "jost", [100, 900], "sans-serif"),
  fell: single("IM Fell Double Pica", "im-fell-double-pica", "serif", true),
  slab: single("Ultra", "ultra", "serif"),
  condensed: single("League Gothic", "league-gothic", "sans-serif"),
  typewriter: single("Special Elite", "special-elite", "monospace"),
  teletext: single("VT323", "vt323", "monospace"),
  pixel: single("Silkscreen", "silkscreen", "monospace"),
  times: single("Tinos", "tinos", "serif", true),
  hand: single("Homemade Apple", "homemade-apple", "cursive"),
}

export const fontPackage = ({ slug, axis }: Face) => (axis ? "@fontsource-variable/" : "@fontsource/") + slug
export const fontFile = ({ slug, axis }: Face, style: "normal" | "italic") => slug + "-latin-" + (axis ?? "400") + "-" + style + ".woff2"

const stack = ({ family, fallback }: Face) => '"' + family + '",' + fallback
export const fonts = Object.fromEntries(Object.entries(faces).map(([key, face]) => [key, stack(face)])) as Record<Font, string>

export async function loadFonts(names: readonly Font[] = Object.keys(faces) as Font[]) {
  await Promise.all(
    names.map((name) => faces[name]).flatMap(({ family, italic, axis }) =>
      [axis ? "600" : "400", ...(italic ? [axis ? "italic 500" : "italic 400"] : [])].map((style) =>
        document.fonts.load(style + ' 24px "' + family + '"'),
      ),
    ),
  )
}
