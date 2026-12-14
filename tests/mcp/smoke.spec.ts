import assert from "node:assert/strict"
import { resolve } from "node:path"
import { test } from "@playwright/test"
import { smokeCases } from "../../sodium-mcp/tests/smoke.ts"
import { digest, readSnapshot } from "../../scripts/snapshots.ts"
import { FRAMEWORKS } from "../../sodium/registry/contracts.ts"
import { siteUrl } from "../site.ts"

process.env.SODIUM_MCP_SERVER = resolve("sodium-mcp/dist/cli.js")

const itemNames = (items: { name: string }[]) => items.map((item) => item.name).sort()

test.describe("site", () => {
  for (const framework of FRAMEWORKS)
    test(`registry download (${framework})`, async () => {
      const index = await fetch(`${siteUrl}/r/${framework}/index.json`)
      assert.equal(index.status, 200, `${framework} registry index`)
      const { snapshot, items } = await index.json()
      const response = await fetch(siteUrl + snapshot.path)
      assert.equal(response.status, 200)
      const data = Buffer.from(await response.arrayBuffer())
      assert.equal(digest(data), snapshot.sha256, `${framework} download checksum`)
      const archive = readSnapshot(data, snapshot.revision)
      assert.equal(archive.framework, framework)
      assert.deepEqual(itemNames(archive.items), itemNames(items), `${framework} snapshot must match the served index`)
    })
})

for (const smoke of smokeCases(siteUrl))
  test.describe(smoke.group, () => {
    test(smoke.id, () => smoke.run())
  })
