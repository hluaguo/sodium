import assert from "node:assert/strict"
import { test } from "node:test"
import { pageMeta, sitePaths, structuredData } from "../site/lib/seo.ts"
import { registry, FRAMEWORKS, resourcesFor } from "../site/lib/catalog.ts"
import { gzipSync } from "node:zlib"
import { createHash } from "node:crypto"
import { readSnapshot, compareSnapshots } from "../scripts/snapshots.ts"

test("the homepage and catalogs identify Sodium UI and its agent tools", () => {
  for (const path of ["/", "/components", "/blocks", "/templates", "/motion", "/primitives", "/recipes"]) {
    const meta = pageMeta(path)!
    assert.match(meta.title, /Sodium UI/)
    assert.match(meta.description, /Sodium UI/)
    assert.match(meta.description, /Sodium MCP/)
    const [page] = JSON.parse(structuredData(meta))["@graph"]
    const site = path === "/" ? page : page.isPartOf
    assert.equal(site.name, "Sodium")
    assert.ok(site.alternateName.includes("Sodium UI"))
    assert.ok(site.alternateName.includes("Sodium MCP"))
  }
})

test("every advertised resource has a canonical page or explicitly absent link", () => {
  const paths = new Set(sitePaths())
  for (const item of registry) {
    assert.ok(!("sharedFiles" in item || "props" in item || "agent" in item || "keyboard" in item))
    for (const fw of FRAMEWORKS) {
      const { page, docs, preview } = resourcesFor(item, fw)
      if (item.layer === "primitive") {
        assert.equal(page, `/primitives/${item.name}`)
        assert.ok(paths.has(page))
        assert.equal(pageMeta(page)?.path, page)
        assert.equal(docs, `/r/${fw}/${item.name}.md`)
        assert.equal(preview, null)
        continue
      }
      if (item.type !== "registry:ui") {
        assert.equal(page, null)
        assert.equal(docs, null)
        continue
      }
      assert.ok(page && paths.has(page))
      const meta = pageMeta(page)
      assert.equal(meta?.path, page)
      assert.ok(meta?.markdown.some((link) => link.href === docs))
    }
  }
  assert.equal(pageMeta("/templates/portfolio")?.kind, "template")
  assert.equal(pageMeta("/blocks/portfolio"), undefined)
  assert.equal(pageMeta("/blocks/text-highlight")?.item?.layer, "component")
})

test("snapshot comparison includes shared dependencies and detects corrupt archives", () => {
  const hash = (s: string) => createHash("sha256").update(s).digest("hex")
  function snapshot(content: string) {
    const payload = JSON.stringify({
      schema: 1,
      framework: "solid",
      items: [
        {
          name: "theme",
          files: [{ target: "style.css", content }],
          meta: { hashes: { "style.css": hash(content) } },
          registryDependencies: [],
          dependencies: [],
        },
        { name: "button", files: [], meta: { hashes: {} }, registryDependencies: ["theme"], dependencies: [] },
      ],
    })
    const archive = gzipSync(payload)
    assert.throws(() => readSnapshot(archive, "0".repeat(64)), /revision mismatch/)
    return readSnapshot(archive, hash(payload))
  }
  assert.deepEqual(compareSnapshots(snapshot("a"), snapshot("b"), ["button"]).changed, ["style.css"])
})
