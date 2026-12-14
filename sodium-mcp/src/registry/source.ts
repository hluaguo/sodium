import { createHash } from "node:crypto"
import { gunzipSync } from "node:zlib"
import { ToolError } from "../util/errors.ts"
import type { Framework, RegistryClient, RegistryItem } from "./client.ts"

type Example = { name: string; code: string; dependencies: string[] }
type Archive = {
  schema: number
  framework: Framework
  items: { name: string; demos?: { example: Example; variants: Example[] } }[]
}

const MAX_CHARS = 12000
const digest = (bytes: string | Uint8Array) => createHash("sha256").update(bytes).digest("hex")

export async function decodeArchive(response: Response, framework: Framework, hash: string, revision: string) {
  const compressed = new Uint8Array(await response.arrayBuffer())
  if (digest(compressed) !== hash) throw new ToolError("Registry archive checksum mismatch. Retry with a fresh index.")
  const payload = gunzipSync(compressed, { maxOutputLength: 32 * 1024 * 1024 })
  if (digest(payload) !== revision) throw new ToolError("Registry snapshot revision mismatch.")
  const archive = JSON.parse(payload.toString("utf8")) as Archive
  if (archive.schema !== 1 || archive.framework !== framework || !Array.isArray(archive.items))
    throw new ToolError("Unexpected registry snapshot format.")
  return archive
}

function excerpt(code: string, startLine: number, count: number) {
  const lines = code.match(/[^\n]*\n|[^\n]+/g) ?? [""]
  if (startLine > lines.length)
    throw new ToolError("start_line is past the end of the source.", { totalLines: lines.length })
  let endLine = startLine - 1
  let content = ""
  while (endLine < lines.length && endLine < startLine + count - 1) {
    if (content.length + lines[endLine].length > MAX_CHARS) break
    content += lines[endLine++]
  }
  if (endLine < startLine) throw new ToolError("This line exceeds the source excerpt limit. Use the registry item URL.")
  return {
    startLine,
    endLine,
    totalLines: lines.length,
    nextLine: endLine < lines.length ? endLine + 1 : null,
    code: content,
  }
}

function availableSources(item: RegistryItem) {
  const demos = item.meta?.demos
  return [
    ...(item.files ?? []).map((file) => file.target ?? file.path),
    ...(demos ? ["example", ...Object.keys(demos.variants).map((name) => "variant/" + name)] : []),
  ]
}

export async function readSource(
  registry: RegistryClient,
  framework: Framework,
  item: RegistryItem,
  source: string,
  startLine = 1,
  count = 80,
) {
  const snapshot = item.meta?.snapshot
  const shared = { name: item.name, framework, revision: snapshot?.revision }
  const files = (item.files ?? []).filter((file) => {
    const path = file.target ?? file.path
    return path === source || path.split("/").at(-1) === source
  })
  if (files.length === 1) {
    const { target, path, content } = files[0]
    const file = target ?? path
    if (typeof content !== "string") throw new ToolError("The registry did not include this file's contents.")
    const expected = item.meta?.hashes?.[file]
    const sha256 = digest(content)
    if (expected && sha256 !== expected) throw new ToolError("Registry file checksum mismatch.", { file })
    return { ...shared, source: file, sha256, ...excerpt(content, startLine, count) }
  }
  const available = availableSources(item)
  if (!available.includes(source)) throw new ToolError("Choose one of the listed sources for this item.", { available })
  if (!snapshot) throw new ToolError("This registry has no source snapshot. Use the item's docs instead.")
  const archive = await registry.archive(framework, snapshot)
  const demos = archive.items.find((entry) => entry.name === item.name)?.demos
  const example =
    source === "example" ? demos?.example : demos?.variants.find((entry) => "variant/" + entry.name === source)
  if (!example) throw new ToolError("This example is missing from the registry snapshot.", { available })
  const preview = registry.resources(framework, item).preview
  const url = preview ? new URL(preview) : null
  if (url && source !== "example") url.searchParams.set("example", item.name + "/" + example.name)
  return {
    ...shared,
    source,
    sha256: digest(example.code),
    preview: url?.href,
    exampleDependencies: example.dependencies,
    ...excerpt(example.code, startLine, count),
  }
}
