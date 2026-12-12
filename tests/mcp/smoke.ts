import assert from "node:assert/strict"
import { resolve } from "node:path"
import { caseTimings, digest, jobLimit } from "../../sodium/scripts/test-runner.ts"
import { smokeCases } from "../../sodium-mcp/tests/smoke.ts"
import { readSnapshot } from "../../scripts/snapshots.ts"
import { FRAMEWORKS } from "../../sodium/registry/contracts.ts"
import { serveSite } from "../site.ts"

const site = await serveSite()
try {
  const { base } = site
  for (const framework of FRAMEWORKS) {
    const { snapshot } = await (await fetch(`${base}/r/${framework}/index.json`)).json()
    const response = await fetch(base + snapshot.path)
    assert.equal(response.status, 200)
    const data = Buffer.from(await response.arrayBuffer())
    assert.equal(digest(data), snapshot.sha256, `${framework} download checksum`)
    assert.equal(readSnapshot(data, snapshot.revision).framework, framework)
  }
  process.env.SODIUM_MCP_SERVER = resolve("sodium-mcp/dist/cli.js")
  const tests = smokeCases(base, process.argv.includes("--site-only"))
  await caseTimings("smoke").run(
    tests,
    (test) => test.id,
    Math.min(3, jobLimit()),
    async (test) => {
      try {
        await test.run()
        console.log("Verified", test.id)
      } catch (error) {
        throw new Error(`MCP smoke failed in ${test.id}`, { cause: error })
      }
    },
  )
} finally {
  await site.close()
}
