import { fileURLToPath } from "node:url"
import { availableParallelism } from "node:os"
import { build } from "vite"
import { FRAMEWORKS, getItem, type Framework } from "../../registry/registry.ts"
import { frameworkAppConfig } from "../../scripts/framework-vite.ts"

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))
export const updateCases = new Set(["approval-request", "question-card", "theme-switch", "local-time"])

export function parityEntries(framework: Framework, names: string[]) {
  const entries = names.map((name) => ({
    name,
    block: !!getItem(name)?.block,
    path: here(`../../registry/${framework}/${name.includes("/") ? "variants" : "examples"}/${name}.tsx`),
  }))
  if (names.some((name) => updateCases.has(name)))
    entries.push({ name: "updates", block: false, path: here(`./${framework}/updates.tsx`) })
  return entries
}

async function buildApp(framework: Framework, names: string[]) {
  const config = frameworkAppConfig(framework, here(`./${framework}`), here(`./dist/${framework}`))
  const entries = parityEntries(framework, names)
  const id = "virtual:parity-examples"
  await build({
    ...config,
    configFile: false,
    plugins: [
      ...(config.plugins ?? []),
      {
        name: "sodium:parity-examples",
        resolveId: (source) => (source === id ? "\0" + id : undefined),
        load(source) {
          if (source !== "\0" + id) return
          const rows = entries.map(
            ({ name, block, path }) =>
              `{name:${JSON.stringify(name)},block:${block},load:()=>import(${JSON.stringify(path)}).then((m)=>m.Example)}`,
          )
          return `export const examples = [${rows.join(",")}]\n`
        },
      },
    ],
  })
}

export async function buildParity(names: string[]) {
  if (availableParallelism() >= 4) await Promise.all(FRAMEWORKS.map((fw) => buildApp(fw, names)))
  else for (const fw of FRAMEWORKS) await buildApp(fw, names)
}
