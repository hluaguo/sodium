import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join, relative, resolve } from "node:path"
import { parseArgs } from "node:util"
import { frames } from "./cli-frames.ts"
import { FRAMEWORKS, RegistryClient, type Framework, type LibraryItem, type RegistryItem } from "./registry/client.ts"

const TAILWIND_THEME = "src/styles/sodium-tailwind.css"
const LOCKFILES = { "pnpm-lock.yaml": "pnpm add", "yarn.lock": "yarn add", "bun.lock": "bun add" }

type Manifest = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }

function nearest(name: string, from: string): string | undefined {
  const path = join(from, name)
  if (existsSync(path)) return path
  return dirname(from) === from ? undefined : nearest(name, dirname(from))
}

async function installedPackages(folder: string) {
  const path = nearest("package.json", folder)
  if (!path) return new Set<string>()
  const { dependencies, devDependencies } = JSON.parse(await readFile(path, "utf8")) as Manifest
  return new Set(Object.keys({ ...dependencies, ...devDependencies }))
}

function chooseFramework(asked: string | undefined, installed: Set<string>): Framework {
  if (asked) {
    const match = FRAMEWORKS.find((name) => name === asked)
    if (!match) throw new Error(`Choose --framework ${FRAMEWORKS.join(" or ")}.`)
    return match
  }
  const found = FRAMEWORKS.filter((name) => installed.has(name === "solid" ? "solid-js" : "react"))
  if (found.length !== 1) throw new Error("Add --framework react or --framework solid.")
  return found[0]
}

function chooseTokens(asked: string | undefined, installed: Set<string>, source: string) {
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

async function collect(client: RegistryClient, framework: Framework, names: string[], tokens: string) {
  const items = new Map<string, RegistryItem>()
  const visit = async (name: string): Promise<void> => {
    const wanted = name === "theme" && tokens === "tailwind" ? "theme-tailwind" : name
    if (items.has(wanted)) return
    const item = await client.item(framework, wanted)
    if (!item) throw new Error(`The ${framework} registry has no ${wanted}.`)
    items.set(wanted, item)
    for (const dependency of item.registryDependencies ?? [])
      await visit(dependency.slice(dependency.lastIndexOf("/") + 1).replace(/\.json$/, ""))
  }
  for (const name of names) await visit(name)
  return [...items.values()]
}

async function writeSource(items: RegistryItem[], source: string, overwrite: boolean) {
  const added: string[] = []
  const kept: string[] = []
  for (const { target, content } of items.flatMap((item) => item.files ?? [])) {
    if (!target?.startsWith("src/") || content === undefined) throw new Error(`Unexpected registry file ${target}.`)
    const path = join(source, target.slice(4))
    if (relative(source, path).startsWith("..")) throw new Error(`Unexpected registry file ${target}.`)
    if (existsSync(path)) {
      if ((await readFile(path, "utf8")) === content) continue
      if (!overwrite) {
        kept.push(path)
        continue
      }
    }
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, content)
    added.push(path)
  }
  return { added, kept }
}

export async function add(args: string[]) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      to: { type: "string" },
      framework: { type: "string" },
      tokens: { type: "string" },
      overwrite: { type: "boolean" },
      json: { type: "boolean" },
    },
  })
  if (!positionals.length) throw new Error("Name what to add, e.g. sodium add copy-button curve-editor.")
  const client = new RegistryClient()
  const chosen = chooseItems(positionals, await client.library())
  const films = chosen.filter((item) => item.group === "Frames").map((item) => item.name)
  const names = chosen.filter((item) => item.group !== "Frames").map((item) => item.name)
  const source = resolve(values.to ?? "src")
  const report: Record<string, unknown> = { folder: source }

  if (names.length) {
    const installed = await installedPackages(dirname(source))
    const framework = chooseFramework(values.framework, installed)
    const tokens = chooseTokens(values.tokens, installed, source)
    const items = await collect(client, framework, names, tokens)
    const { added, kept } = await writeSource(items, source, values.overwrite ?? false)
    const packages = [...new Set(items.flatMap((item) => item.dependencies ?? []))].filter(
      (spec) => !installed.has(spec.slice(0, spec.indexOf("@", 1))),
    )
    const manager = Object.entries(LOCKFILES).find(([file]) => nearest(file, dirname(source)))?.[1] ?? "npm install"
    const install = packages.length ? `${manager} ${packages.join(" ")}` : null
    Object.assign(report, { framework, tokens, items: names, added, kept, install })
    if (!values.json) {
      const theme = added.find((path) => /[\\/]styles[\\/]sodium(-tailwind)?\.css$/.test(path))
      const shown = (path: string) => relative(process.cwd(), path)
      console.log(added.length ? `Added ${added.length} files for ${framework}` : "No new files to add")
      for (const path of added) console.log("  " + shown(path))
      if (kept.length) console.log("Kept your edited copies. Use --overwrite to replace them")
      for (const path of kept) console.log("  " + shown(path))
      if (install) console.log("Install the packages\n  " + install)
      if (theme) console.log(`Import ${shown(theme)} once in your app. Setup: ${client.baseUrl}/docs`)
    }
  }
  if (films.length) {
    const command = ["add", ...films, "--to", source, ...(values.json ? ["--json"] : [])]
    const { status, output } = await frames(command, values.json)
    if (status) return status
    if (values.json) report.frames = JSON.parse(output)
  }
  if (values.json) console.log(JSON.stringify(report, null, 2))
  return 0
}
