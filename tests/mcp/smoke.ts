import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { createHash } from "node:crypto"
import type { AddressInfo } from "node:net"
import { resolve } from "node:path"
import { preview } from "vite"
import { readSnapshot } from "../../scripts/snapshots.ts"
import { FRAMEWORKS } from "../../sodium/registry/contracts.ts"

const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
try {
  const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
  for (const framework of FRAMEWORKS) {
    const { snapshot } = await (await fetch(`${base}/r/${framework}/index.json`)).json()
    const response = await fetch(base + snapshot.path)
    assert.equal(response.status, 200)
    const data = Buffer.from(await response.arrayBuffer())
    assert.equal(createHash("sha256").update(data).digest("hex"), snapshot.sha256, `${framework} download checksum`)
    assert.equal(readSnapshot(data, snapshot.revision).framework, framework)
  }
  const child = spawn(process.execPath, ["tests/smoke.ts", base], {
    cwd: "sodium-mcp",
    env: { ...process.env, SODIUM_MCP_SERVER: resolve("sodium-mcp/dist/cli.js") },
    stdio: "inherit",
  })
  await new Promise<void>((done, fail) => {
    child.on("error", fail)
    child.on("close", (code) => (code === 0 ? done() : fail(new Error(`MCP smoke failed (${code})`))))
  })
} finally {
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
