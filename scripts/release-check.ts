import { readdirSync, readFileSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import manifest from "../sodium-mcp/package.json" with { type: "json" }
import server from "../sodium-mcp/server.json" with { type: "json" }

const root = resolve(import.meta.dirname, "..")
const { version } = manifest
const errors: string[] = []

function checkVersion(source: string, actual: string) {
  if (actual !== version)
    errors.push(`${source} has ${actual}. Update it to ${version} to match sodium-mcp/package.json.`)
}

checkVersion("sodium-mcp/server.json version", server.version)
const packages = (server.packages ?? []).filter((pkg) => pkg.registryType === "npm" && pkg.identifier === "sodium-mcp")
if (!packages.length) errors.push(`Add the sodium-mcp npm package at version ${version} to sodium-mcp/server.json.`)
for (const pkg of packages) checkVersion("sodium-mcp/server.json npm package version", pkg.version)

const files = ["README.md", "sodium-mcp/README.md"]
for (const folder of ["site", "skills"]) {
  for (const entry of readdirSync(join(root, folder), { recursive: true, withFileTypes: true }))
    if (entry.isFile()) files.push(relative(root, join(entry.parentPath, entry.name)))
}

const pin = /(?<![\w-])sodium-mcp@v?(\d+\.\d+\.\d+(?:-[\w-]+(?:\.[\w-]+)*)?(?:\+[\w-]+(?:\.[\w-]+)*)?)/g
for (const file of files) {
  const lines = readFileSync(join(root, file), "utf8").split("\n")
  for (const [index, line] of lines.entries())
    for (const match of line.matchAll(pin)) checkVersion(`${file}:${index + 1} sodium-mcp`, match[1])
}

const checkNpm = process.argv.includes("--check-npm")
if (checkNpm) {
  try {
    const response = await fetch("https://registry.npmjs.org/sodium-mcp", { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const { versions } = (await response.json()) as { versions: Record<string, unknown> }
    if (!Object.hasOwn(versions, version))
      errors.push(`sodium-mcp@${version} is missing from npm. Publish it before releasing the docs.`)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    errors.push(`Could not verify sodium-mcp@${version} on npm (${reason}). Check connectivity and retry --check-npm.`)
  }
}

if (errors.length) {
  console.error(errors.join("\n"))
  process.exitCode = 1
} else {
  console.log(`sodium-mcp@${version} matches the server and public docs${checkNpm ? " and is published on npm" : ""}.`)
}
