import { ToolError } from "../util/errors.ts"
import { recipeRef, type Framework, type IndexItem, type RegistryClient, type Recipe } from "./client.ts"

const normalize = (value: string) =>
  value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()

function distance(a: string, b: string) {
  let prior: number[] = []
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 0; i < a.length; i++) {
    const row = [i + 1]
    for (let j = 0; j < b.length; j++) {
      let edits = Math.min(row[j] + 1, previous[j + 1] + 1, previous[j] + Number(a[i] !== b[j]))
      if (i && j && a[i] === b[j - 1] && a[i - 1] === b[j]) edits = Math.min(edits, prior[j - 1] + 1)
      row.push(edits)
    }
    prior = previous
    previous = row
  }
  return previous[b.length]
}

function suggestions(name: string, names: string[]) {
  const term = normalize(name).slice(0, 80)
  if (!term) return []
  return names
    .map((candidate) => {
      const key = normalize(candidate)
      const diff = distance(term, key)
      const partial = key.includes(term) || term.includes(key)
      return { candidate, diff, partial }
    })
    .filter(({ diff, partial }) => partial || diff <= Math.max(2, Math.floor(term.length / 4)))
    .sort((a, b) => a.diff - b.diff)
    .slice(0, 6)
    .map(({ candidate }) => candidate)
}

export function unknownItem(name: string, items: IndexItem[]) {
  const didYouMean = suggestions(
    name,
    items.map((item) => item.name),
  )
  return new ToolError(`No registry item named '${name}'.`, didYouMean.length ? { didYouMean } : {})
}

function partsOf(items: IndexItem[], target: string) {
  const item = items.find((entry) => entry.name === target)
  if (!item) throw unknownItem(target, items)
  if (!item.meta?.requires) throw new ToolError("This registry index does not list dependencies. Try a name lookup.")
  return new Set(item.meta.requires)
}

function consumers(items: IndexItem[], target: string, direct = false) {
  if (!items.some((item) => item.name === target)) throw unknownItem(target, items)
  const reverse = new Map<string, string[]>()
  for (const item of items) {
    if (!item.meta?.requires) throw new ToolError("This registry index does not list dependencies. Try a name lookup.")
    for (const dependency of item.meta.requires) {
      const list = reverse.get(dependency) ?? []
      list.push(item.name)
      reverse.set(dependency, list)
    }
  }
  if (direct) return new Set(reverse.get(target))
  const found = new Set([target])
  for (const name of found) for (const consumer of reverse.get(name) ?? []) found.add(consumer)
  found.delete(target)
  return found
}

const filler = new Set("a an the for with and or to of in ui element".split(" "))

function stem(word: string) {
  if (word.length > 4 && /ie[sd]$/.test(word)) return word.slice(0, -3) + "y"
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3).replace(/([bdgmnprt])\1$/, "$1")
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2).replace(/([bdgmnprt])\1$/, "$1")
  if (word.length > 4 && /(?:s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2)
  if (word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word)) return word.slice(0, -1)
  return word
}

const roots = (text: string) => text.split(" ").map(stem).join(" ")
const synonyms = new Map<string, Set<string>>()
for (const group of [
  ["modal", "dialog"],
  ["popup", "popover", "dialog"],
  ["snackbar", "alert", "banner", "toast", "notification"],
  ["spinner", "loader", "loading", "thinking indicator", "progress", "stateful button"],
  ["dropdown", "select", "menu", "combobox"],
  ["chat", "llm", "ai", "copilot", "agent", "conversation", "message", "prompt"],
  ["kbd", "hotkey", "shortcut", "command"],
  ["darkmode", "lightmode", "dark mode", "light mode", "theme", "color scheme"],
  ["kanban", "board", "pipeline"],
  ["datetime", "datepicker", "date picker", "date", "calendar", "time"],
  ["csv", "excel", "tsv", "spreadsheet"],
]) {
  const forms = group.map(roots)
  for (const term of forms) {
    const aliases = synonyms.get(term) ?? new Set<string>()
    for (const other of forms) if (other !== term) aliases.add(other)
    synonyms.set(term, aliases)
  }
}

function terms(query: string) {
  const all = query.split(" ").filter(Boolean)
  const meaningful = all.filter((word) => !filler.has(word))
  const words = meaningful.length ? meaningful : all
  const phrases = new Set<string>()
  for (let i = 0; i < words.length; i++) {
    const pair = words[i] + " " + words[i + 1]
    if (i + 1 < words.length && synonyms.has(roots(pair))) {
      phrases.add(pair)
      i++
    } else phrases.add(words[i])
  }
  return [...phrases].map((text) => {
    const root = roots(text)
    return { text, root, aliases: [...(synonyms.get(root) ?? [])] }
  })
}

type Term = ReturnType<typeof terms>[number]

function field(text: string) {
  return { text, roots: " " + roots(text) + " " }
}

function strength(term: Term, part: ReturnType<typeof field>) {
  if (part.roots.includes(" " + term.root + " ")) return 1
  if (term.text.length >= 3 ? part.text.includes(term.text) : part.text.startsWith(term.text)) return 0.9
  if (term.aliases.some((alias) => part.roots.includes(" " + alias + " "))) return 0.8
  return 0
}

function fuzzy(word: string, tokens: string[]) {
  if (word.length < 3 || word.length > 80) return 0
  const limit = word.length >= 7 ? 2 : 1
  let best = 0
  for (const token of tokens) {
    if (Math.abs(token.length - word.length) > limit) continue
    const edits = distance(word, token)
    if (edits <= limit) best = Math.max(best, 1 - edits * 0.2)
  }
  return best
}

type SearchFields = {
  name: string
  title?: string
  keywords?: string[]
  tags: (string | undefined | null)[]
  description?: string
  variants?: { name: string; title: string }[]
}

function match(entry: SearchFields, query: string, words: Term[], typos: boolean) {
  if (!words.length) return { score: 0, count: 0 }
  const name = normalize(entry.name)
  const title = normalize(entry.title ?? "")
  const identity = field(name + " " + title)
  const keywords = (entry.keywords ?? []).map(normalize)
  const tags = field(normalize(entry.tags.join(" ")) + " " + keywords.join(" "))
  const description = field(normalize(entry.description ?? ""))
  const inName = words.map((word) => strength(word, identity))
  const other = words.filter((_, i) => !inName[i])
  const variants = other.length
    ? entry.variants
        ?.filter((variant) => {
          const text = field(normalize(variant.name + " " + variant.title))
          return other.every((word) => strength(word, text) >= 0.9)
        })
        .map((variant) => entry.name + "/" + variant.name)
    : undefined

  let count = 0
  let score = 0
  for (const [i, word] of words.entries()) {
    const tag = strength(word, tags)
    let weight = Math.max(inName[i] * 60, tag * 30, strength(word, description) * 10)
    if (!inName[i] && variants?.length) weight = 50
    if (inName[i] && tag === 1) weight += 3
    if (!weight && typos)
      weight = Math.max(
        fuzzy(word.text, identity.text.split(" ")) * 50,
        fuzzy(word.text, keywords.join(" ").split(" ")) * 25,
      )
    if (weight) count++
    score += weight
  }
  score = (score / words.length) * (count / words.length)
  if (name === query || title === query) score = 100
  else if (name.replaceAll(" ", "") === query) score = 90
  else if (name.startsWith(query) || title.startsWith(query)) score = 80
  else if (keywords.includes(query)) score = Math.max(45, score)
  if (words.length === 1 && words[0].aliases.includes(roots(name))) score += 4
  if (typos && words.length === 1) score += fuzzy(words[0].text, [name])
  return { score, count, variants: variants?.length ? variants : undefined }
}

type Search = {
  query?: string
  layer?: string
  uses?: string
  direct?: boolean
  parts_of?: string
  limit: number
  offset: number
}

function rank<T>(entries: T[], search: Search, fields: (item: T) => SearchFields) {
  const query = normalize(search.query ?? "")
  const words = terms(query)
  const score = (typos: boolean) => entries.map((item) => ({ item, ...match(fields(item), query, words, typos) }))
  let scored = score(false)
  if (!scored.some((entry) => entry.count === words.length)) scored = score(true)
  const strict = scored.filter((entry) => entry.count === words.length)
  const matches = strict.length ? strict : scored.filter((entry) => entry.count > 0)
  matches.sort((a, b) => b.score - a.score)
  const page = matches.slice(search.offset, search.offset + search.limit)
  const next = search.offset + page.length
  const didYouMean = matches.length
    ? []
    : suggestions(
        query,
        entries.map((item) => fields(item).name),
      )
  const info = {
    total: matches.length,
    nextOffset: next < matches.length ? next : null,
    ...(!strict.length && matches.length ? { matchMode: "partial" } : {}),
    ...(didYouMean.length ? { didYouMean } : {}),
  }
  return { info, page }
}

export function searchRecipes(recipes: Recipe[], search: Search) {
  const filtered = recipes.filter((recipe) => !search.uses || recipe.parts.includes(search.uses))
  const query = normalize(search.query ?? "").replace(/\brecipes?\b/g, "")
  const { info, page } = rank(filtered, { ...search, query }, (recipe) => ({
    name: recipe.slug,
    title: recipe.title,
    keywords: recipe.keywords,
    tags: [recipe.group, recipe.example, ...recipe.parts],
    description: recipe.summary,
  }))
  return {
    ...info,
    recipes: page.map(({ item: recipe }) => ({ ...recipeRef(recipe), group: recipe.group, parts: recipe.parts })),
  }
}

export async function planRecipe(
  registry: RegistryClient,
  framework: Framework,
  slug: string,
  tokens: "css" | "tailwind",
) {
  const { items, recipes } = await registry.catalog(framework)
  const recipe = recipes.find((entry) => entry.slug === slug)
  if (!recipe) {
    if (!recipes.length) throw new ToolError("This registry does not publish recipes. Search examples with query.")
    const didYouMean = suggestions(
      slug,
      recipes.map((entry) => entry.slug),
    )
    throw new ToolError(
      `No recipe named '${slug}'. Use recipe=true to find a slug.`,
      didYouMean.length ? { didYouMean } : {},
    )
  }
  const [name, variant] = recipe.example.split("/")
  const path = items.find((item) => item.name === name)?.meta?.resources?.preview
  const preview = path ? new URL(registry.baseUrl + path) : undefined
  preview?.searchParams.set("example", recipe.example)
  return {
    ...recipeRef(recipe),
    group: recipe.group,
    summary: recipe.summary,
    parts: recipe.parts,
    page: registry.baseUrl + recipe.page,
    docs: registry.baseUrl + recipe.docs,
    tryIt: recipe.tryIt,
    steps: recipe.steps,
    framework,
    tokens,
    installOrder: recipeDependencies(items, recipe.example, tokens),
    preview: preview?.href,
    readSource: { name, framework, source: variant ? "variant/" + variant : "example" },
  }
}

export function searchRegistry(items: IndexItem[], search: Search) {
  const users = search.uses ? consumers(items, search.uses, search.direct) : undefined
  const parts = search.parts_of ? partsOf(items, search.parts_of) : undefined
  const filtered = items.filter((item) => {
    if (search.layer && item.meta?.layer !== search.layer) return false
    if (users && !users.has(item.name)) return false
    return !parts || (parts.has(item.name) && item.type !== "registry:style")
  })
  const { info, page } = rank(filtered, search, (item) => ({
    name: item.name,
    title: item.title,
    keywords: item.meta?.keywords,
    tags: [item.meta?.layer, item.meta?.category, item.meta?.group],
    description: item.description,
    variants: item.meta?.variants,
  }))
  return {
    ...info,
    items: page.map(({ item, variants }) => ({
      name: item.name,
      title: item.title,
      description: item.description,
      layer: item.meta?.layer,
      ...(variants ? { variants } : {}),
    })),
  }
}

function recipeDependencies(items: IndexItem[], example: string, tokens: "css" | "tailwind") {
  const [name, variant, extra] = example.split("/")
  const index = new Map(items.map((item) => [item.name, item]))
  const entry = index.get(name)
  const selected = entry?.meta?.variants?.find((v) => v.name === variant)
  if (entry?.type !== "registry:ui" || extra !== undefined || (variant !== undefined && !selected)) {
    throw new ToolError(`Unknown recipe example '${example}'.`)
  }
  const order = new Set<string>()
  const pending = new Set<string>()
  const visit = (name: string) => {
    if (name === "theme" && tokens === "tailwind") name = "theme-tailwind"
    if (order.has(name)) return
    if (pending.has(name)) throw new ToolError(`Circular registry dependency at '${name}'.`)
    const item = index.get(name)
    if (!item?.meta?.requires) throw new ToolError(`The index lacks dependency information for '${name}'.`)
    pending.add(name)
    for (const dependency of item.meta.requires) visit(dependency)
    pending.delete(name)
    order.add(name)
  }
  visit(name)
  for (const dep of (selected ? selected.dependencies : entry.meta?.exampleDependencies) ?? []) visit(dep)
  return [...order]
}
