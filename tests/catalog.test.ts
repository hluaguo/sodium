import assert from "node:assert/strict"
import { test } from "node:test"
import { pageMeta, sitePaths } from "../site/lib/seo.ts"
import { registry, FRAMEWORKS, resourcesFor } from "../site/lib/catalog.ts"
import { gzipSync } from "node:zlib"
import { createHash } from "node:crypto"
import { readSnapshot, compareSnapshots } from "../scripts/snapshots.ts"

test("every advertised resource has a canonical page or explicitly absent link", () => {
  const paths = new Set(sitePaths())
  for (const item of registry) {
    assert.ok(!("sharedFiles" in item || "props" in item || "agent" in item || "keyboard" in item))
    for (const fw of FRAMEWORKS) {
      const { page, docs, preview, starter } = resourcesFor(item, fw)
      if (item.layer === "primitive") {
        assert.ok(paths.has("/primitives"))
        assert.equal(page, `/primitives#${item.name}`)
        assert.equal(docs, `/r/${fw}/${item.name}.md`)
        assert.equal(preview, null)
        assert.equal(starter, null)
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
