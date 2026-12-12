import { instanceActions, missingTargets } from "../../src/registry/check.ts"
import assert from "node:assert/strict"
import { test } from "node:test"
import { RegistryClient, type RegistryItem } from "../../src/registry/client.ts"
import { components } from "../../src/tools/components.ts"
import { Session } from "../../src/browser/session.ts"

async function lookup(item: RegistryItem) {
  const registry = new RegistryClient("https://example.test")
  registry.item = async () => item
  const result = await components.run(components.input.parse({ name: item.name }), { registry, session: new Session() })
  return result.value as { page: string | null; docs: string | null; kind: string }
}

test("template resources work with both old and current registries", async () => {
  const item = { name: "portfolio", type: "registry:ui", meta: { layer: "template", block: {} } }
  assert.equal((await lookup(item)).page, "https://example.test/templates/portfolio")
  const custom = { ...item, meta: { ...item.meta, resources: { page: "/pages/portfolio", docs: null } } }
  const result = await lookup(custom)
  assert.equal(result.page, "https://example.test/pages/portfolio")
  assert.equal(result.docs, null)
})
test("style items have no generated Markdown", async () => {
  assert.equal((await lookup({ name: "theme", type: "registry:style" })).docs, null)
})

test("group entries and child actions have distinct obligations", () => {
  const contract = {
    instance: ["setPressed"],
    group: { field: "pressed", actions: ["toggle", "setValue"] },
    composition: {},
    conditional: [],
    demo: { controls: {}, steps: [] },
  }
  assert.deepEqual(instanceActions({ ref: "group", value: [] }, contract), ["toggle", "setValue"])
  assert.deepEqual(instanceActions({ ref: "one", pressed: false }, contract), ["setPressed"])
  const entries = [{ ref: "one", component: "toggle", actions: ["setPressed"] }]
  assert.deepEqual(missingTargets(entries, { toggle: ["setPressed"] }), [])
  assert.equal(missingTargets(entries, { button: ["press"] })[0].issue, "bridge-target-missing")
  assert.deepEqual(missingTargets(entries, { toggle: ["toggle"] })[0].missing, ["toggle"])
})
