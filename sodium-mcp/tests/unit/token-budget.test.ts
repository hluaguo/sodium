import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { connect } from "../harness.ts"

async function manifest(env: string, ...args: string[]) {
  const { client, close } = await connect({ SODIUM_MCP_TOOLS: env }, args)
  try {
    const list = await client.listTools()
    const instructions = client.getInstructions()
    assert.ok(instructions)
    const names = list.tools.map((tool) => tool.name)
    const sizes = Object.fromEntries(list.tools.map((tool) => [tool.name, JSON.stringify(tool).length]))
    const total = JSON.stringify(list).length + instructions.length
    return { names, sizes, total, instructions }
  } finally {
    await close()
  }
}

test("the stdio tool list and instructions fit the context budget for each toolset", async () => {
  const all = await manifest("all")
  assert.equal(all.names.length, 11)
  assert.ok(all.total <= 10000, `All tools and instructions use ${all.total} characters`)
  assert.ok(all.sizes.sodium_capture <= 2500, `sodium_capture uses ${all.sizes.sodium_capture} characters`)

  const registry = await manifest("registry")
  assert.deepEqual(registry.names, ["sodium_components"])
  assert.ok(registry.total <= 2200, `Registry and instructions use ${registry.total} characters`)
  assert.doesNotMatch(registry.instructions, /sodium_open/)

  const browser = await manifest("registry", "--tools=browser")
  assert.equal(browser.names.length, 10)
  assert.deepEqual(
    browser.names,
    all.names.filter((name) => name !== "sodium_components"),
  )
  assert.doesNotMatch(browser.instructions, /registry|sodium_components/i)
  assert.ok(browser.instructions.length < all.instructions.length)
  assert.deepEqual(await manifest("invalid", "--tools=all"), all)
})

test("invalid toolsets fail before accepting stdio requests", () => {
  const cli = fileURLToPath(new URL("../../src/cli.ts", import.meta.url))
  for (const args of [[], ["--tools=unknown"]]) {
    const result = spawnSync(process.execPath, [cli, ...args], {
      env: { ...process.env, SODIUM_MCP_TOOLS: args.length ? "all" : "unknown" },
      encoding: "utf8",
    })
    assert.equal(result.status, 1)
    assert.equal(result.stdout, "")
    assert.match(result.stderr, /unknown.*all, browser or registry/)
  }
})

test("compact schemas still reject invalid actions and targets before opening Chromium", async (t) => {
  const { raw, close } = await connect({ SODIUM_MCP_TOOLS: "browser" })
  t.after(close)
  const missingName = { by: "role", role: "button" }
  const invalid = [
    ["sodium_capture", { action: { kind: "click" } }, /action\.target/],
    ["sodium_capture", { action: { kind: "hover", target: missingName } }, /action\.target\.name/],
    ["sodium_capture", { action: { kind: "hover", target: "#a", hold_ms: 10 } }, /hold_ms/],
    ["sodium_capture", { action: { kind: "click", target: "#a", extra: 1 } }, /extra/],
    ["sodium_capture", { action: { kind: "unknown" } }, /action\.kind/],
    ["sodium_capture", { action: { kind: "idle" }, region: { by: "css" } }, /region\.value/],
    ["sodium_capture", { action: { kind: "act", steps: [{ ref: "c0" }] } }, /steps\.0\.action/],
    [
      "sodium_capture",
      { action: { kind: "sequence", steps: [{ action: { kind: "click" } }] } },
      /steps\.0\.action\.target/,
    ],
    ["sodium_inspect", { region: missingName }, /region\.name/],
    ["sodium_inspect", { scroll_to: { by: "ref", value: "c1", scope: "main" } }, /scope/],
    ["sodium_inspect", { image: false, save_as: "empty" }, /image=false cannot be combined with save_as/],
    ["sodium_compare", { baseline: "a", image: false, diff: true }, /image=false cannot be combined with diff=true/],
  ] as const
  for (const [name, args, problem] of invalid) {
    const { isError, report, images } = await raw(name, args)
    assert.ok(isError, JSON.stringify(args))
    assert.match(report.error, problem)
    assert.deepEqual(images, [])
  }
})
