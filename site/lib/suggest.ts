import { components } from "@registry/registry"

/** Pages a mistyped or renamed address most likely meant, best first. */
type Suggestion = { href: string; title: string; detail: string }

const PAGES: (Suggestion & { name: string })[] = components.map((item) => ({
  name: item.name,
  href: `/${item.block ? "blocks" : "components"}/${item.name}`,
  title: item.title,
  detail: item.description,
}))

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = current
    }
  }
  return row[b.length]
}

function suggestPages(input: string, limit = 3): Suggestion[] {
  const term = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  if (!term) return []
  return PAGES.map((page) => {
    const parts = page.name.split("-")
    const contains = page.name.includes(term) || term.includes(page.name)
    const sharesWord = term.split("-").some((word) => word.length > 2 && parts.includes(word))
    const edit = distance(term, page.name) / Math.max(term.length, page.name.length)
    return { page, score: edit - (contains ? 0.5 : 0) - (sharesWord ? 0.25 : 0) }
  })
    .filter((match) => match.score < 0.45)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ page }) => ({ href: page.href, title: page.title, detail: page.detail }))
}

export { suggestPages, type Suggestion }
