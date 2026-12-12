import assert from "node:assert/strict"
import { test } from "node:test"
import { reusablePasses } from "../scripts/browser-cache.ts"
import { componentSelection } from "./component-selection.ts"

test("cached browser selections follow transitive consumers and invalidate shared pages", () => {
  const snapshot = { common: "runtime and shared inputs", registry: { "shared/ui/button.css": "before" } }
  const names = ["button", "folio-turn", "animated-number", "checkbox"]
  const pass = { snapshot, build: "build", names, shared: true }
  const cold = { names: [], shared: false }

  assert.deepEqual(reusablePasses(snapshot, "build"), cold)
  assert.deepEqual(reusablePasses(snapshot, "build", pass), { names, shared: true })
  assert.deepEqual(reusablePasses(snapshot, "different build", pass), cold)
  assert.deepEqual(reusablePasses({ ...snapshot, common: "different runtime or harness" }, "build", pass), cold)
  const edits: Record<string, string>[] = [{ "shared/ui/button.css": "after" }, {}]
  for (const registry of edits) {
    const retained = reusablePasses({ ...snapshot, registry }, "new build", pass)
    assert.deepEqual(retained, { names: ["checkbox"], shared: false })
  }
  for (const path of ["shared/styles/theme.css", "registry.ts", "unknown-file"]) {
    assert.deepEqual(
      reusablePasses({ ...snapshot, registry: { ...snapshot.registry, [path]: "new" } }, "build", pass),
      cold,
    )
  }
})

test("shared-only and component-only browser selections remain disjoint", () => {
  const shared = componentSelection(["--shared-only"])
  assert.ok(shared.shared)
  assert.ok(!shared.includes("input"))
  const components = componentSelection(["--components-only", "input"])
  assert.ok(!components.shared)
  assert.ok(components.includes("input"))
  assert.ok(!components.includes("select"))
  assert.ok(componentSelection([]).includes("select"))
  assert.ok(componentSelection(["input"]).shared)
  assert.throws(() => componentSelection(["--components-only"]))
})

test("parity retains unrelated components across metadata edits and discards changed harnesses", () => {
  const key = "definitions/controls.ts#question-card"
  const snapshot = { common: "parity", registry: { [key]: "before" } }
  const saved = { snapshot, build: "parity", names: ["question-card", "button"], shared: true }
  const after = { ...snapshot, registry: { [key]: "after" } }
  assert.deepEqual(reusablePasses(after, "parity", saved).names, ["button"])
  assert.deepEqual(reusablePasses({ ...after, common: "changed" }, "parity", saved).names, [])
})
