import { existsSync, readdirSync } from "node:fs"
import { availableParallelism } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "vite"
import { components, FRAMEWORKS, getItem, type Framework } from "../../registry/registry.ts"
import { variantIds } from "../../registry/variants.ts"
import { frameworkAppConfig } from "../../scripts/framework-vite.ts"

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const root = here("../..")
export const parityDist = here("./dist")
export const updateCases = new Set(["approval-request", "question-card", "theme-switch", "local-time"])
export const parityNames = [...components.map((item) => item.name), ...variantIds].sort()

function checkRegistered(framework: Framework) {
  const all = components.map((item) => item.name)
  const dir = `registry/${framework}/examples`
  const examples = readdirSync(join(root, dir))
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => file.slice(0, -4))
  const missing = all.filter((name) => !examples.includes(name))
  const extra = examples.filter((name) => !all.includes(name))
  if (missing.length || extra.length)
    throw new Error(`${dir}: missing [${missing.join(", ")}], unregistered [${extra.join(", ")}]`)
  const variantDir = join(root, `registry/${framework}/variants`)
  const files = existsSync(variantDir)
    ? readdirSync(variantDir).flatMap((component) =>
        readdirSync(join(variantDir, component))
          .filter((file) => file.endsWith(".tsx"))
          .map((file) => `${component}/${file.slice(0, -4)}`),
      )
    : []
  const missingVariants = variantIds.filter((name) => !files.includes(name))
  const extraVariants = files.filter((name) => !variantIds.includes(name))
  if (missingVariants.length || extraVariants.length)
    throw new Error(
      `registry/${framework}/variants: missing [${missingVariants.join(", ")}], unregistered [${extraVariants.join(", ")}]`,
    )
}

function parityEntries(framework: Framework) {
  return [
    ...parityNames.map((name) => ({
      name,
      block: !!getItem(name)?.block,
      path: join(root, `registry/${framework}/${name.includes("/") ? "variants" : "examples"}/${name}.tsx`),
    })),
    { name: "updates", block: false, path: here(`./${framework}/updates.tsx`) },
  ]
}

async function buildApp(framework: Framework) {
  checkRegistered(framework)
  const config = frameworkAppConfig(framework, here(`./${framework}`), join(parityDist, framework))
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
          const rows = parityEntries(framework).map(
            ({ name, block, path }) =>
              `{name:${JSON.stringify(name)},block:${block},load:()=>import(${JSON.stringify(path)}).then((m)=>m.Example)}`,
          )
          return `export const examples = [${rows.join(",")}]\n`
        },
      },
    ],
  })
}

export async function buildParity() {
  if (availableParallelism() >= 4) await Promise.all(FRAMEWORKS.map(buildApp))
  else for (const framework of FRAMEWORKS) await buildApp(framework)
}

if (import.meta.main) await buildParity()
