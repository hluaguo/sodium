import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join, relative, resolve } from "node:path"
import { parseArgs } from "node:util"
import { frames } from "./cli-frames.ts"
import { FRAMEWORKS, RegistryClient, type Framework, type LibraryItem, type RegistryItem } from "./registry/client.ts"

const TAILWIND_THEME = "src/styles/sodium-tailwind.css"
const LOCKFILES = { "pnpm-lock.yaml": "pnpm add", "yarn.lock": "yarn add", "bun.lock": "bun add" }

type Manifest = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
type PlannedFile = {
  path: string
  status: "add" | "same" | "keep" | "replace"
  content: string
  existing?: string
}
type Conflict = { path: string; missing: string[]; importedBy: string[] }
type Version = { parts: number[]; pre: string[] }
type Bounds = { min: Version; max: Version; closed?: boolean }
type VersionIssue = { name: string; required: string; found: string; status: "older" | "newer" | "unverified" }

const digest = (content: string) => createHash("sha256").update(content).digest("hex")

function nearest(name: string, from: string): string | undefined {
  const path = join(from, name)
  if (existsSync(path)) return path
  return dirname(from) === from ? undefined : nearest(name, dirname(from))
}

async function installedPackages(folder: string) {
  const path = nearest("package.json", folder)
  if (!path) return { project: folder, installed: new Map<string, string>() }
  const { dependencies, devDependencies } = JSON.parse(await readFile(path, "utf8")) as Manifest
  return { project: dirname(path), installed: new Map(Object.entries({ ...dependencies, ...devDependencies })) }
}

function foldersUpTo(top: string, from: string): string[] {
  return from === top || dirname(from) === from ? [from] : [from, ...foldersUpTo(top, dirname(from))]
}

const LIMIT: Version = { parts: [Infinity, 0, 0], pre: [] }

function compareVersions(a: Version, b: Version) {
  const part = a.parts.findIndex((value, index) => value !== b.parts[index])
  if (part >= 0) return a.parts[part] - b.parts[part]
  if (!a.pre.length || !b.pre.length) return b.pre.length - a.pre.length
  for (let index = 0; index < Math.max(a.pre.length, b.pre.length); index++) {
    const [left, right] = [a.pre[index], b.pre[index]]
    if (left === right) continue
    if (left === undefined || right === undefined) return left === undefined ? -1 : 1
    const [x, y] = [Number(left), Number(right)]
    if (Number.isNaN(x) && Number.isNaN(y)) return left < right ? -1 : 1
    return Number.isNaN(x) ? 1 : Number.isNaN(y) ? -1 : x - y
  }
  return 0
}

function comparatorBounds(text: string): Bounds | undefined {
  const match =
    /^(\^|~|>=|<=|>|<|=)?v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([\w.-]+))?(?:\+[\w.-]+)?$/.exec(text)
  if (!match) return
  const [, operator, ...numbers] = match
  const found = numbers.slice(0, 3).map((value) => (value === undefined || /[xX*]/.test(value) ? undefined : +value))
  const known = found.includes(undefined) ? found.indexOf(undefined) : 3
  const min: Version = {
    parts: found.map((value, index) => (index < known ? value! : 0)),
    pre: numbers[3]?.split(".") ?? [],
  }
  const after = (index: number): Version =>
    index < 0
      ? LIMIT
      : { parts: min.parts.map((value, at) => (at < index ? value : at === index ? value + 1 : 0)), pre: [] }
  const zero: Version = { parts: [0, 0, 0], pre: ["0"] }
  if (operator === ">=" || operator === ">") return { min, max: LIMIT }
  if (operator === "<") return { min: zero, max: min }
  if (operator === "<=")
    return known === 3 ? { min: zero, max: min, closed: true } : { min: zero, max: after(known - 1) }
  if (operator === "^") {
    const leading = min.parts.findIndex((value, index) => value > 0 || index === known - 1)
    return { min, max: after(known ? leading : -1) }
  }
  if (operator === "~") return { min, max: after(Math.min(known - 1, 1)) }
  return known === 3 ? { min, max: min, closed: true } : { min, max: after(known - 1) }
}

function rangeBounds(range: string): Bounds[] | undefined {
  const alternatives = range.split("||").map((alternative) => {
    const comparators = alternative
      .trim()
      .replace(/([\^~<>=])\s+/g, "$1")
      .split(/\s+/)
      .map((text) => comparatorBounds(text || "*"))
    return comparators.reduce((all, next) => {
      if (!all || !next) return
      const min = compareVersions(all.min, next.min) >= 0 ? all.min : next.min
      const order = compareVersions(all.max, next.max)
      const { max, closed } = order < 0 || (order === 0 && !all.closed) ? all : next
      return { min, max, closed }
    })
  })
  return alternatives.every((bounds) => bounds !== undefined) ? alternatives : undefined
}

export function compareRange(found: string, required: string): "ok" | VersionIssue["status"] {
  const [have, need] = [rangeBounds(found), rangeBounds(required)]
  if (!have || !need) return "unverified"
  const below = (a: Bounds, b: Bounds) => {
    const order = compareVersions(a.max, b.min)
    return order < 0 || (order === 0 && !a.closed)
  }
  if (have.every((a) => need.every((b) => below(a, b)))) return "older"
  if (have.every((a) => need.every((b) => below(b, a)))) return "newer"
  return have.every((a) => need.some((b) => compareVersions(a.min, b.min) >= 0)) ? "ok" : "unverified"
}

const splitSpec = (spec: string) => {
  const at = spec.indexOf("@", 1)
  return at < 0 ? { name: spec, range: "*" } : { name: spec.slice(0, at), range: spec.slice(at + 1) }
}

async function checkVersions(specs: string[], installed: Map<string, string>, project: string) {
  const issues: VersionIssue[] = []
  for (const { name, range: required } of specs.map(splitSpec)) {
    let found = installed.get(name)
    if (found === undefined) continue
    let status = compareRange(found, required)
    const path = status === "unverified" ? nearest(`node_modules/${name}/package.json`, project) : undefined
    if (path) {
      found = (JSON.parse(await readFile(path, "utf8")) as { version: string }).version
      status = compareRange(found, required)
    }
    if (status !== "ok") issues.push({ name, required, found, status })
  }
  return issues
}

function detectFramework(installed: Map<string, string>) {
  const found = FRAMEWORKS.filter((name) => installed.has(name === "solid" ? "solid-js" : "react"))
  return found.length === 1 ? found[0] : undefined
}

function chooseFramework(asked: string | undefined, installed: Map<string, string>): Framework {
  if (asked) {
    const match = FRAMEWORKS.find((name) => name === asked)
    if (!match) throw new Error(`Choose --framework ${FRAMEWORKS.join(" or ")}.`)
    return match
  }
  const found = detectFramework(installed)
  if (!found) throw new Error("Add --framework react or --framework solid.")
  return found
}

function chooseTokens(asked: string | undefined, installed: Map<string, string>, source: string) {
  if (asked) {
    if (asked !== "css" && asked !== "tailwind") throw new Error("Choose --tokens css or --tokens tailwind.")
    return asked
  }
  if (existsSync(join(source, "styles/sodium.css"))) return "css"
  return installed.has("tailwindcss") || existsSync(resolve(source, "..", TAILWIND_THEME)) ? "tailwind" : "css"
}

export function chooseItems(names: string[], library: LibraryItem[]) {
  return names.map((name) => {
    const matches = library.filter((item) => item.id === name || item.name === name)
    if (matches.length === 1) return matches[0]
    if (matches.length)
      throw new Error(`Two items are called ${name}. Use ${matches.map(({ id }) => id).join(" or ")}.`)
    const near = library.filter((item) => item.name.includes(name) || name.includes(item.name)).slice(0, 5)
    throw new Error(
      `Nothing in the library is called ${name}.` +
        (near.length
          ? ` Did you mean ${near.map(({ id }) => id).join(", ")}?`
          : " Search with sodium find or sodium frames find."),
    )
  })
}

const dependencyNames = (item: RegistryItem) =>
  (item.registryDependencies ?? []).map((url) => url.slice(url.lastIndexOf("/") + 1).replace(/\.json$/, ""))

async function collect(client: RegistryClient, framework: Framework, names: string[], tokens: string) {
  const items = new Map<string, RegistryItem>()
  const visit = async (name: string): Promise<void> => {
    const wanted = name === "theme" && tokens === "tailwind" ? "theme-tailwind" : name
    if (items.has(wanted)) return
    const item = await client.item(framework, wanted)
    if (!item) throw new Error(`The ${framework} registry has no ${wanted}.`)
    items.set(wanted, item)
    for (const dependency of dependencyNames(item)) await visit(dependency)
  }
  for (const name of names) await visit(name)
  return [...items.values()]
}

async function collectPortable(client: RegistryClient, chosen: LibraryItem[]) {
  if (!chosen.every(({ id }) => id.startsWith("primitive:"))) return
  const items = new Map<string, RegistryItem>()
  const visit = async (name: string): Promise<boolean> => {
    if (items.has(name)) return true
    const item = await client.portableItem(name)
    if (!item) return false
    items.set(name, item)
    for (const dependency of dependencyNames(item)) if (!(await visit(dependency))) return false
    return true
  }
  for (const { name } of chosen) if (!(await visit(name))) return
  return [...items.values()]
}

const ENTRIES = ["main.tsx", "index.tsx", "main.jsx", "index.jsx", "app/layout.tsx", "App.tsx", "App.jsx"]

function relativeImports(content: string, path: string, source: string) {
  return content.replace(
    /(\b(?:from|import)\s*\(?\s*)(["'])@\/([^"']+)\2/g,
    (_, start: string, quote: string, to: string) => {
      const file = relative(dirname(path), join(source, to)).replaceAll("\\", "/")
      return `${start}${quote}${file.startsWith(".") ? file : "./" + file}${quote}`
    },
  )
}

const CORE_SETTING = 'optimizeDeps: { exclude: ["@ui-sdk/core"] },'

async function shareCore(folders: string[]): Promise<{ configured?: string; config?: string; step?: string }> {
  const path = folders
    .flatMap((folder) => ["ts", "mts", "js", "mjs"].map((type) => join(folder, `vite.config.${type}`)))
    .find(existsSync)
  if (!path) return {}
  const config = await readFile(path, "utf8")
  if (config.includes("@ui-sdk/core")) return {}
  if (config.includes("optimizeDeps") || config.split("defineConfig({").length !== 2)
    return {
      step: `Add this to ${relative(process.cwd(), path)}, or pieces can crash in development\n  ${CORE_SETTING}`,
    }
  return { configured: path, config: config.replace("defineConfig({", `defineConfig({\n  ${CORE_SETTING}`) }
}

function themeStep(theme: string, source: string, folders: string[]) {
  const entry = [source, ...folders].flatMap((folder) => ENTRIES.map((name) => join(folder, name))).find(existsSync)
  const app = join(folders.at(-1)!, "src")
  const from = entry ? dirname(entry) : relative(app, source).startsWith("..") ? source : app
  const file = relative(from, theme).replaceAll("\\", "/")
  const path = file.startsWith(".") ? file : "./" + file
  if (theme.endsWith("sodium-tailwind.css"))
    return `In your main CSS file, replace @import "tailwindcss" with\n  @import "${path}";`
  return `Import the theme once, at the top of ${entry ? relative(process.cwd(), entry) : "your entry file"}\n  import "${path}"`
}

const withoutComments = (code: string) =>
  code.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (_, text?: string) => text ?? " ",
  )

const listedNames = (list: string, side: "local" | "public") =>
  list
    .split(",")
    .map((part) => part.trim().replace(/^type\s+(?!as\b)/, ""))
    .filter(Boolean)
    .map((part) => part.split(/\s+as\s+|\s*:\s*/).at(side === "local" ? 0 : -1)!)

export function exportedNames(source: string) {
  const code = withoutComments(source)
  if (/\bexport\s*\*\s*from\b|\bmodule\.exports\b|\bexports\.\w/.test(code)) return
  const names = new Set<string>()
  for (const [, list] of code.matchAll(/\bexport\s+(?:type\s+)?\{([^}]*)\}/g))
    for (const name of listedNames(list, "public")) names.add(name)
  for (const [, list] of code.matchAll(/\bexport\s+(?:const|let|var)\s*\{([^}]*)\}/g))
    for (const name of listedNames(list, "public")) names.add(name.replace(/\s*=[\s\S]*/, ""))
  for (const [, name] of code.matchAll(
    /\bexport\s+(?:(?:declare|async|abstract)\s+)*(?:const\s+enum|function(?:\s*\*)?|class|const|let|var|enum|interface|type|namespace)\s+([\w$]+)/g,
  ))
    names.add(name)
  for (const [, name] of code.matchAll(/\bexport\s*\*\s*as\s+([\w$]+)/g)) names.add(name)
  if (/\bexport\s+default\b/.test(code)) names.add("default")
  return names
}

function importedNames(source: string) {
  const statements = withoutComments(source).matchAll(
    /\b(?:import|export)\s+(?:type\s+)?([\w$]+)?\s*,?\s*(?:\{([^}]*)\}|\*\s*as\s+[\w$]+)?\s*from\s*["']([^"']+)["']/g,
  )
  return [...statements].map(([, main, list = "", from]) => ({
    from,
    names: [...(main ? ["default"] : []), ...listedNames(list, "local")],
  }))
}

function findConflicts(files: PlannedFile[]) {
  const kept = new Map(files.filter(({ status }) => status === "keep").map((file) => [file.path, file]))
  const conflicts = new Map<string, Conflict>()
  const unchecked = new Set<string>()
  for (const { path, status, content } of files) {
    if (status === "keep" || !/\.tsx?$/.test(path)) continue
    for (const { from, names } of importedNames(content)) {
      if (!from.startsWith(".") || !names.length) continue
      const base = join(dirname(path), from)
      const file = [base, base + ".ts", base + ".tsx"].map((name) => kept.get(name)).find(Boolean)
      if (!file) continue
      const available = exportedNames(file.existing!)
      if (!available) {
        unchecked.add(file.path)
        continue
      }
      const missing = names.filter((name) => !available.has(name))
      if (!missing.length) continue
      const known = conflicts.get(file.path)
      conflicts.set(file.path, {
        path: file.path,
        missing: [...new Set([...(known?.missing ?? []), ...missing])],
        importedBy: [...new Set([...(known?.importedBy ?? []), path])],
      })
    }
  }
  return { conflicts: [...conflicts.values()], unchecked: [...unchecked] }
}

async function planSource(items: RegistryItem[], source: string, overwrite: boolean) {
  const files = new Map<string, PlannedFile>()
  for (const item of items)
    for (const { target, content: published } of item.files ?? []) {
      if (!target?.startsWith("src/") || published === undefined) throw new Error(`Unexpected registry file ${target}.`)
      const path = join(source, target.slice(4))
      if (relative(source, path).startsWith("..")) throw new Error(`Unexpected registry file ${target}.`)
      const expected = item.meta?.hashes?.[target]
      if (expected && expected !== digest(published))
        throw new Error(`The registry sent a damaged ${target}. Try again.`)
      const content = relativeImports(published, path, source)
      const planned = files.get(path)
      if (planned) {
        if (planned.content !== content) throw new Error(`The registry has two versions of ${target}.`)
        continue
      }
      const existing = existsSync(path) ? await readFile(path, "utf8") : undefined
      const status =
        existing === undefined
          ? "add"
          : [content, published].includes(existing)
            ? "same"
            : overwrite
              ? "replace"
              : "keep"
      files.set(path, { path, status, content, existing })
    }
  return [...files.values()]
}

const shown = (path: string) => relative(process.cwd(), path)

const describeConflict = ({ path, missing, importedBy }: Conflict) =>
  `Your ${shown(path)} does not export ${missing.join(", ")}, imported by ${importedBy.map(shown).join(", ")}.`

const describeVersion = ({ name, required, found, status }: VersionIssue, manager: string) =>
  status === "older"
    ? `${name} is ${found} here, older than the ${required} these files need. Upgrade it with\n  ${manager} ${name}@${required}`
    : status === "newer"
      ? `${name} is ${found} here, newer than the ${required} these files were tested with`
      : `Check that ${name} (${found}) resolves to ${required}`

export async function add(args: string[]) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      to: { type: "string" },
      framework: { type: "string" },
      tokens: { type: "string" },
      overwrite: { type: "boolean" },
      plan: { type: "boolean" },
      "dry-run": { type: "boolean" },
      json: { type: "boolean" },
    },
  })
  if (!positionals.length) throw new Error("Name what to add, e.g. sodium add copy-button curve-editor.")
  const client = new RegistryClient()
  const chosen = chooseItems(positionals, await client.library())
  const films = chosen.filter((item) => item.group === "Frames").map((item) => item.name)
  const pieces = chosen.filter((item) => item.group !== "Frames")
  const source = resolve(values.to ?? "src")
  const planOnly = values.plan || values["dry-run"] || false
  const report: Record<string, unknown> = { folder: source, ...(planOnly ? { plan: true } : {}) }

  if (pieces.length) {
    const names = pieces.map((item) => item.name)
    const { project, installed } = await installedPackages(dirname(source))
    const folders = foldersUpTo(project, dirname(source))
    const tokens = chooseTokens(values.tokens, installed, source)
    const portable = values.framework ? undefined : await collectPortable(client, pieces)
    const framework = portable ? detectFramework(installed) : chooseFramework(values.framework, installed)
    const items = portable ?? (await collect(client, framework!, names, tokens))
    const files = await planSource(items, source, values.overwrite ?? false)
    const { conflicts, unchecked } = findConflicts(files)
    const blocked = conflicts.length > 0 && !planOnly
    const writing = files.filter(({ status }) => status === "add" || status === "replace").map(({ path }) => path)
    const kept = files.filter(({ status }) => status === "keep").map(({ path }) => path)

    const specs = [...new Set(items.flatMap((item) => item.dependencies ?? []))]
    const packages = specs.filter((spec) => !installed.has(splitSpec(spec).name))
    const manager = Object.entries(LOCKFILES).find(([file]) => nearest(file, dirname(source)))?.[1] ?? "npm install"
    const install = packages.length ? `${manager} ${packages.join(" ")}` : null
    const versions = await checkVersions(specs, installed, project)
    const { configured, config, step } = !portable && framework === "solid" ? await shareCore(folders) : {}
    const theme = writing.find((path) => /[\\/]styles[\\/]sodium(-tailwind)?\.css$/.test(path))
    const steps = [
      step,
      theme && themeStep(theme, source, folders),
      ...unchecked.map((path) => `Check that your ${shown(path)} exports what the new files import from it`),
    ].filter((text) => text !== undefined)

    if (!planOnly && !blocked) {
      for (const { path, status, content } of files) {
        if (status !== "add" && status !== "replace") continue
        await mkdir(dirname(path), { recursive: true })
        await writeFile(path, content)
      }
      if (configured && config) await writeFile(configured, config)
    }
    const added = planOnly || blocked ? [] : writing
    const problem = conflicts.length
      ? [
          ...conflicts.map(describeConflict),
          `Copy everything to its own folder with --to ${shown(join(source, "sodium"))}, add the missing exports, or replace your files with --overwrite.`,
        ].join("\n")
      : undefined
    const revisions = new Set(items.map((item) => item.meta?.snapshot?.revision))
    Object.assign(report, {
      framework: framework ?? null,
      tokens,
      items: names,
      added,
      kept,
      configured: planOnly || blocked ? undefined : configured,
      install,
      steps,
      versions,
      conflicts,
      revision: revisions.size === 1 ? [...revisions][0] : undefined,
      files: [
        ...files.map(({ path, status, content, existing }) => ({
          path: relative(source, path).replaceAll("\\", "/"),
          status,
          sha256: digest(status === "keep" || status === "same" ? existing! : content),
          ...(status === "keep" ? { incoming: digest(content) } : {}),
        })),
        ...(configured && config
          ? [{ path: relative(source, configured).replaceAll("\\", "/"), status: "edit", sha256: digest(config) }]
          : []),
      ],
    })
    if (blocked) {
      const error = `Nothing was added. ${problem}`
      if (!values.json) throw new Error(error)
      console.log(JSON.stringify({ error, ...report }, null, 2))
      return 1
    }
    if (!values.json) {
      const verb = planOnly ? "Would add" : "Added"
      const target = portable ? "" : ` for ${framework}`
      console.log(writing.length ? `${verb} ${writing.length} files${target}` : "No new files to add")
      for (const { path, status } of files)
        if (writing.includes(path))
          console.log("  " + shown(path) + (planOnly && status === "replace" ? " (replace)" : ""))
      if (kept.length)
        console.log(
          planOnly
            ? "Would keep your edited copies. Use --overwrite to replace them"
            : "Kept your edited copies. Use --overwrite to replace them",
        )
      for (const path of kept) console.log("  " + shown(path))
      if (problem) console.log(problem)
      if (configured)
        console.log(`${planOnly ? "Would update" : "Updated"} ${shown(configured)} so UI SDK loads once in development`)
      if (install) console.log("Install the packages\n  " + install)
      for (const issue of versions) console.log(describeVersion(issue, manager))
      for (const text of steps) console.log(text)
    }
  }
  if (films.length && planOnly) {
    report.frames = { items: films, planned: false }
    if (!values.json) console.log(`Frames are not planned. Without --plan this also copies ${films.join(", ")}`)
  } else if (films.length) {
    const command = ["add", ...films, "--to", source, ...(values.json ? ["--json"] : [])]
    const { status, output } = await frames(command, values.json)
    if (status) return status
    if (values.json) report.frames = JSON.parse(output)
  }
  if (values.json) console.log(JSON.stringify(report, null, 2))
  return 0
}
