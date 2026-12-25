import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseSync } from "oxc-parser"
import { FRAMEWORKS, registry, type Framework } from "../registry/registry.ts"
import { demosFor } from "../scripts/demos.ts"
import type { compileDistribution } from "../scripts/distribution.ts"

type Item = ReturnType<typeof compileDistribution>["items"][number]
const root = fileURLToPath(new URL("../", import.meta.url))
const output = process.env.SODIUM_REGISTRY_DIR ?? join(root, "dist")
const selected = new Set<string>(
  process.env.SODIUM_COMPONENTS ? JSON.parse(process.env.SODIUM_COMPONENTS) : process.argv.slice(2),
)
const cases = registry.filter((item) => item.layer && (!selected.size || selected.has(item.name)))
if (selected.size && selected.size !== cases.length) throw new Error("Unknown installation test selection")

function check(framework: Framework, dir: string) {
  const published = new Map<string, Item>()
  function load(name: string): Item {
    const cached = published.get(name)
    if (cached) return cached
    const item = JSON.parse(readFileSync(join(output, "r", framework, name + ".json"), "utf8")) as Item
    published.set(name, item)
    return item
  }
  const packages = new Set<string>()
  let count = 0
  for (const { name } of cases) {
    const item = load(name)
    const demos = demosFor(framework, name)
    for (const demo of [demos.example, ...demos.variants]) {
      const id = name + "/" + demo.name
      const files = new Map<string, string>()
      const declared = new Set<string>()
      const seen = new Set<string>()
      function install(key: string) {
        if (seen.has(key)) return
        seen.add(key)
        const current = load(key)
        for (const dep of current.registryDependencies)
          install(
            new URL(dep).pathname
              .split("/")
              .at(-1)!
              .replace(/\.json$/, ""),
          )
        for (const pkg of current.dependencies) declared.add(pkg.replace(/(.+)@[^@]+$/, "$1"))
        for (const file of current.files) files.set(file.target, file.content)
      }
      install(name)
      const deps = demo === demos.example ? item.meta.demos!.example : item.meta.demos!.variants[demo.name]
      for (const dep of deps) install(dep)
      for (const pkg of declared) packages.add(pkg)
      files.set("src/demo.tsx", demo.code)
      for (const [target, source] of files) {
        const dest = join(dir, id, target)
        mkdirSync(dirname(dest), { recursive: true })
        let code = source
        if (target.endsWith(".css")) writeFileSync(dest.replace(/\.css$/, ".d.css.ts"), "export {}\n")
        if (target.endsWith(".ts") || target.endsWith(".tsx")) {
          const parsed = parseSync(target, source).module
          const refs = [
            ...parsed.staticImports.map((i) => i.moduleRequest),
            ...parsed.staticExports.flatMap((e) =>
              e.entries.flatMap((x) => (x.moduleRequest ? [x.moduleRequest] : [])),
            ),
          ]
          for (const { value } of refs) {
            if (value.startsWith(".") || value.startsWith("@/")) continue
            const pkg = value
              .split("/")
              .slice(0, value.startsWith("@") ? 2 : 1)
              .join("/")
            if (!declared.has(pkg)) throw new Error(`${framework}/${id}/${target}: undeclared package ${pkg}`)
          }
          const edits = new Map(refs.filter((ref) => ref.value.startsWith("@/")).map((ref) => [ref.start, ref]))
          for (const ref of [...edits.values()].sort((a, b) => b.start - a.start))
            code =
              code.slice(0, ref.start) + JSON.stringify("@/" + id + "/src/" + ref.value.slice(2)) + code.slice(ref.end)
        }
        writeFileSync(dest, code)
      }
      count++
    }
  }
  if (framework === "react") packages.add("@types/react")
  for (const pkg of packages) {
    const dest = join(dir, "node_modules", pkg)
    mkdirSync(dirname(dest), { recursive: true })
    symlinkSync(resolve(root, "node_modules", pkg), dest, "dir")
  }
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      extends: join(root, "tsconfig.base.json"),
      compilerOptions: {
        paths: { "@/*": ["./*"] },
        jsx: framework === "react" ? "react-jsx" : "preserve",
        ...(framework === "solid" ? { jsxImportSource: "@solidjs/web" } : {}),
        types: [],
        allowArbitraryExtensions: true,
        allowImportingTsExtensions: false,
        noUnusedLocals: true,
        noUnusedParameters: true,
        noUncheckedSideEffectImports: true,
      },
    }),
  )
  execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", dir, "--pretty", "false"], { cwd: dir, stdio: "inherit" })
  console.log(`${framework}: compiled ${count} isolated consumer examples and variants`)
}

for (const framework of FRAMEWORKS) {
  const dir = mkdtempSync(join(tmpdir(), "sodium-" + framework + "-"))
  try {
    check(framework, dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
