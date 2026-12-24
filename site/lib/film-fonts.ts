import { loadFonts, type Font } from "../../frames/kit/shared/fonts"

const sheets: Partial<Record<Font, () => Promise<unknown>>> = {
  swiss: () => import("@fontsource-variable/inter-tight/index.css"),
  geometric: () => import("@fontsource-variable/jost/index.css"),
  condensed: () => import("@fontsource/league-gothic/latin-400.css"),
  times: () => import("@fontsource/tinos/latin-400.css"),
  book: () =>
    Promise.all([
      import("@fontsource-variable/eb-garamond/index.css"),
      import("@fontsource-variable/eb-garamond/wght-italic.css"),
    ]),
  fell: () =>
    Promise.all([
      import("@fontsource/im-fell-double-pica/latin-400.css"),
      import("@fontsource/im-fell-double-pica/latin-400-italic.css"),
    ]),
}

export async function filmFonts(...names: Font[]) {
  try {
    await Promise.all(names.map(async (name) => sheets[name]?.()))
    await loadFonts(names)
  } catch (error) {
    console.warn("A film is playing in fallback type.", error)
  }
}
