import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

test("MCP Registry manifest identifies the shipped npm package and stdio transport", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"))
  const server = JSON.parse(readFileSync(new URL("../../server.json", import.meta.url), "utf8"))
  assert.ok(pkg.files.includes("server.json"))
  assert.equal(server.name, "io.github.hluaguo/sodium-mcp")
  assert.equal(server.name, pkg.mcpName)
  assert.equal(server.version, pkg.version)
  assert.equal(server.websiteUrl, pkg.homepage)
  assert.equal(server.description, pkg.description)
  assert.ok(server.description.length <= 100)
  assert.deepEqual(server.packages, [
    { registryType: "npm", identifier: pkg.name, version: pkg.version, transport: { type: "stdio" } },
  ])
})
