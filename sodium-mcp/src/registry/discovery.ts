import { ToolError } from "../util/errors.ts"
import { recipeRef, type Framework, type IndexItem, type RegistryClient, type Recipe } from "./client.ts"

const normalize = (value: string) =>
  value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()

function distance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 0; i < a.length; i++) {
    const row = [i + 1]
    for (let j = 0; j < b.length; j++) {
      row.push(Math.min(row[j] + 1, previous[j + 1] + 1, previous[j] + Number(a[i] !== b[j])))
    }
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

function consumers(items: IndexItem[], target: string) {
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
  const found = new Set([target])
  for (const name of found) for (const consumer of reverse.get(name) ?? []) found.add(consumer)
  found.delete(target)
  return found
}

function match(item: IndexItem, query: string, words: string[]) {
  if (!words.length) return { score: 0, item }
  const meta = item.meta
  const name = normalize(item.name)
  const title = normalize(item.title ?? "")
  const identity = name + " " + title
  const tags = normalize([meta?.layer, meta?.category, meta?.group, ...(meta?.keywords ?? [])].join(" "))
  const description = normalize(item.description ?? "")
  const other = words.filter((word) => !identity.includes(word))
  const variants = other.length
    ? meta?.variants
        ?.filter((variant) => {
          const text = normalize(variant.name + " " + variant.title)
          return other.every((word) => text.includes(word))
        })
        .map((variant) => item.name + "/" + variant.name)
    : undefined
  let score = 0
  if (name === query || title === query) score = 100
  else if (name.startsWith(query) || title.startsWith(query)) score = 80
  else if (!other.length) score = 60
  else if (variants?.length) score = 50
  else if (meta?.keywords?.some((keyword) => normalize(keyword) === query)) score = 45
  else if (other.every((word) => tags.includes(word))) score = 30
  else if (other.every((word) => tags.includes(word) || description.includes(word))) score = 10
  else return
  return { score: score + (words.length - other.length), item, variants: variants?.length ? variants : undefined }
}

type Search = { query?: string; layer?: string; uses?: string; limit: number; offset: number }

export function searchRecipes(recipes: Recipe[], search: Search) {
  const query = normalize(search.query ?? "")
    .replace(/\brecipes?\b/g, "")
    .trim()
  const words = query.split(" ").filter(Boolean)
  const found = recipes
    .flatMap((recipe) => {
      if (search.uses && !recipe.parts.includes(search.uses)) return []
      const title = normalize(recipe.title)
      const slug = normalize(recipe.slug)
      const identity = title + " " + slug
      const tags = normalize([recipe.group, recipe.example, ...recipe.keywords, ...recipe.parts].join(" "))
      const content = identity + " " + tags + " " + normalize(recipe.summary)
      if (!words.every((word) => content.includes(word))) return []
      const score =
        query === slug || query === title
          ? 100
          : words.reduce((n, word) => n + (identity.includes(word) ? 3 : tags.includes(word) ? 2 : 1), 0)
      return [{ recipe, score }]
    })
    .sort((a, b) => b.score - a.score)
  const page = found.slice(search.offset, search.offset + search.limit)
  const next = search.offset + page.length
  return {
    total: found.length,
    recipes: page.map(({ recipe }) => ({ ...recipeRef(recipe), group: recipe.group, parts: recipe.parts })),
    nextOffset: next < found.length ? next : null,
  }
}

export async function planRecipe(
  registry: RegistryClient,
  framework: Framework,
  slug: string,
  tokens: "css" | "tailwind",
  format?: "vite" | "source",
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
  const starter = await planStarter(registry, framework, [recipe.example], tokens, undefined, format)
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
    ...starter,
    preview: preview?.href,
    readSource: { name, framework, source: variant ? "variant/" + variant : "example" },
  }
}

export function searchRegistry(items: IndexItem[], search: Search) {
  const users = search.uses ? consumers(items, search.uses) : undefined
  const query = normalize(search.query ?? "").replace(/\b(primitive|component|block|template)s\b/g, "$1")
  const words = [...new Set(query.split(" ").filter(Boolean))]
  const matches = items
    .flatMap((item) => {
      if (search.layer && item.meta?.layer !== search.layer) return []
      if (users && !users.has(item.name)) return []
      const result = match(item, query, words)
      return result ? [result] : []
    })
    .sort((a, b) => b.score - a.score)
  const page = matches.slice(search.offset, search.offset + search.limit)
  const next = search.offset + page.length
  return {
    total: matches.length,
    items: page.map(({ item, variants }) => ({
      name: item.name,
      title: item.title,
      description: item.description,
      layer: item.meta?.layer,
      ...(variants ? { variants } : {}),
    })),
    nextOffset: next < matches.length ? next : null,
  }
}

export async function planStarter(
  registry: RegistryClient,
  framework: Framework,
  ids: string[],
  tokens: "css" | "tailwind",
  page?: { heading?: string; spans?: number[]; gap?: number },
  format: "vite" | "source" = "vite",
  projectName?: string,
) {
  const items = await registry.index(framework)
  const index = new Map(items.map((item) => [item.name, item]))
  const examples = [...new Set(ids)]
  if (page?.spans && page.spans.length !== examples.length) {
    throw new ToolError("Provide one page.spans value per unique example, in order.", { examples })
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
  let link: URL | undefined
  for (const id of examples) {
    const [name, variant, extra] = id.split("/")
    const item = index.get(name)
    if (!item) throw unknownItem(name, items)
    if (item.type !== "registry:ui") throw new ToolError(`'${name}' has no example. Choose a UI item for the starter.`)
    const path = item.meta?.resources?.starter
    if (!path)
      throw new ToolError("This registry does not publish starters. Try a name lookup for installation details.")
    link ??= new URL(registry.baseUrl + path)
    const selected = item.meta?.variants?.find((entry) => entry.name === variant)
    if (variant !== undefined && (!selected || extra !== undefined)) {
      throw new ToolError(`No example named '${id}'.`, {
        available: [name, ...(item.meta?.variants?.map((entry) => name + "/" + entry.name) ?? [])],
      })
    }
    visit(name)
    const deps = selected ? selected.dependencies : item.meta?.exampleDependencies
    for (const dependency of deps ?? []) visit(dependency)
  }
  if (!link) throw new ToolError("Choose at least one example.")
  link.searchParams.set("items", examples.join(","))
  link.searchParams.set("framework", framework)
  link.searchParams.set("tokens", tokens)
  let preview: URL | undefined
  if (page) {
    const path = index.get(examples[0].split("/")[0])?.meta?.resources?.preview
    if (!path) throw new ToolError("This registry does not publish preview links. Omit page for a gallery.")
    preview = new URL(registry.baseUrl + path)
    preview.searchParams.delete("example")
    preview.searchParams.set("items", examples.join(","))
    const heading = page.heading?.replace(/[\r\n\t]/g, " ").trim()
    for (const url of [link, preview]) {
      url.searchParams.set("layout", "page")
      if (page.spans?.some((span) => span !== 12)) url.searchParams.set("spans", page.spans.join(","))
      if (heading) url.searchParams.set("heading", heading)
      if (page.gap && page.gap !== 24) url.searchParams.set("gap", String(page.gap))
    }
  }
  if (format === "source") link.searchParams.set("format", "source")
  return {
    framework,
    tokens,
    examples,
    starter: link.href,
    ...(projectName ? { projectFile: { version: 1, name: projectName, href: "/starter" + link.search } } : {}),
    ...(preview ? { preview: preview.href } : {}),
    installOrder: [...order],
    index: `${registry.baseUrl}/r/${framework}/index.json`,
  }
}
