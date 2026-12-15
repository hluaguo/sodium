import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { groupOf } from "../registry/groups.ts"
import { demoSteps } from "../registry/scenarios.ts"
import { agentContract } from "../registry/agents.ts"
import { dependenciesFor, filesFor, registry, resourcesFor, type Framework } from "../registry/registry.ts"
import { checkInstallImports, demosFor, sdkControls } from "./demos.ts"

export const digest = (content: string | Uint8Array) => createHash("sha256").update(content).digest("hex")

export function compileDistribution(framework: Framework) {
  const targets = new Map<string, string>()
  const items = registry.map((item) => {
    const files = filesFor(item, framework).map((file) => {
      const content = readFileSync(new URL("../registry/" + file.path, import.meta.url), "utf8")
      const sha256 = digest(content)
      if (targets.has(file.target) && targets.get(file.target) !== sha256)
        throw new Error(`Conflicting installed sources for ${file.target}`)
      targets.set(file.target, sha256)
      return { path: "registry/" + file.path, type: item.type, target: file.target, content }
    })
    checkInstallImports(item, files)
    const demos = item.layer ? demosFor(framework, item.name) : undefined
    const resources = resourcesFor(item, framework)
    const contract = agentContract(item)
    const uiSdk = sdkControls(item, framework)
    return {
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      dependencies: dependenciesFor(item, framework),
      registryDependencies: item.registryDependencies,
      files,
      meta: {
        layer: item.layer,
        viewport: item.viewport,
        category: item.category,
        uiSdk: uiSdk.length ? uiSdk : undefined,
        framework: framework === "react" ? "react@19" : "solid@2",
        agent: item.agent,
        group: item.layer ? groupOf(item) : undefined,
        features: item.features,
        block:
          item.layer === "block" || item.layer === "template"
            ? { group: groupOf(item), features: item.features, steps: demoSteps(item) }
            : undefined,
        resources,
        usage: item.layer === "primitive" ? demos?.example.code.trimEnd() : undefined,
        contract,
        hashes: Object.fromEntries(files.map((f) => [f.target, targets.get(f.target)!])),
        demos: demos && {
          example: demos.example.dependencies,
          variants: Object.fromEntries(demos.variants.map((v) => [v.name, v.dependencies])),
        },
      },
      demos,
    }
  })
  const payload = JSON.stringify({ schema: 1, framework, items })
  const revision = digest(payload)
  const archive = gzipSync(payload, { level: 9 })
  const snapshot = { revision, path: `/r/snapshots/${framework}-${revision}.json.gzip`, sha256: digest(archive) }
  return { items, snapshot, archive }
}
