export const columnChoices = [
  [4, "⅓", "One third"],
  [6, "½", "Half"],
  [8, "⅔", "Two thirds"],
  [12, "Full", "Full width"],
] as const
export const pageGaps = [12, 24, 40] as const
export type PageSpan = (typeof columnChoices)[number][0]
export type PageLayout = {
  heading: string
  gap: (typeof pageGaps)[number]
  widths: Partial<Record<string, PageSpan>>
}

export const defaultPage: PageLayout = { heading: "", gap: 24, widths: {} }
export const headingLimit = 80

export function readPageLayout(params: URLSearchParams, items: string[]): PageLayout | undefined {
  if (params.get("layout") !== "page") return
  const spans = params.get("spans")?.split(",") ?? []
  const widths: PageLayout["widths"] = {}
  for (const [index, id] of items.entries()) {
    const width = columnChoices.find(([n]) => String(n) === spans[index])?.[0]
    if (width && !Object.hasOwn(widths, id)) widths[id] = width
  }
  return {
    widths,
    heading: (params.get("heading") ?? "").replace(/[\r\n\t]/g, " ").slice(0, headingLimit),
    gap: pageGaps.find((n) => String(n) === params.get("gap")) ?? defaultPage.gap,
  }
}

export function pageParams(items: string[], page: PageLayout) {
  const params = new URLSearchParams({ layout: "page" })
  const spans = items.map((id) => page.widths[id] ?? 12)
  if (spans.some((span) => span !== 12)) params.set("spans", spans.join(","))
  if (page.heading) params.set("heading", page.heading)
  if (page.gap !== defaultPage.gap) params.set("gap", String(page.gap))
  return params
}

export const pageStyles = `.sodium-page {
  --page-gap: 1.5rem;
  box-sizing: border-box;
  container: sodium-page / inline-size;
  margin-inline: auto;
  width: min(100%, 68rem);
  padding: var(--page-gap);
  color: var(--sd-fg);
  font-family: var(--sd-font);
}

.sodium-page[data-gap="12"] {
  --page-gap: 0.75rem;
}

.sodium-page[data-gap="40"] {
  --page-gap: 2.5rem;
}

.sodium-page > :is(h1, h2) {
  margin: 0 0 var(--page-gap);
  font: 600 clamp(1.5rem, 4cqi, 2.5rem)/1.15 var(--sd-font);
  letter-spacing: -0.04em;
  overflow-wrap: anywhere;
}

.sodium-page > .sodium-grid {
  display: grid;
  gap: var(--page-gap);
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: start;
}

.sodium-page > .sodium-grid > section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: safe center;
  gap: 1rem;
  min-width: 0;
  padding: 0.375rem;
  margin: -0.375rem;
  grid-column: 1 / -1;
  overflow-x: auto;
}

@container sodium-page (width >= 40rem) {
  .sodium-grid > section[data-span="4"] { grid-column: span 4; }
  .sodium-grid > section[data-span="6"] { grid-column: span 6; }
  .sodium-grid > section[data-span="8"] { grid-column: span 8; }
}
`
