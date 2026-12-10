import assert from "node:assert/strict"
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { cachedHighlighter } from "../scripts/highlight-cache.ts"

test("builds reuse matching highlights and refresh a source when its content, language or renderer changes", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "sodium-highlight-test-"))
  t.after(() => rm(directory, { recursive: true, force: true }))
  let renders = 0
  const renderer = (version: string) =>
    cachedHighlighter(directory, version, (code, lang: string) => {
      renders++
      return Promise.resolve(`${version}:${lang}:${code}`)
    })
  const first = renderer("v1")
  const slot = "solid/ui/input.tsx"
  assert.deepEqual(await Promise.all([first("a", "tsx", slot), first("a", "tsx", slot)]), ["v1:tsx:a", "v1:tsx:a"])
  assert.equal(await renderer("v1")("a", "tsx", slot), "v1:tsx:a")
  assert.equal(renders, 1)
  assert.equal(await first("b", "tsx", slot), "v1:tsx:b")
  assert.equal(await first("b", "css", slot), "v1:css:b")
  assert.equal(await renderer("v2")("b", "css", slot), "v2:css:b")
  const entries = await readdir(directory)
  assert.equal(entries.length, 1)
  await writeFile(join(directory, entries[0]!), "incomplete")
  assert.equal(await renderer("v2")("b", "css", slot), "v2:css:b")
  assert.equal(renders, 5)
})
