import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test, type TestContext } from "node:test"
import { pathToFileURL } from "node:url"
import { publishSkills } from "../scripts/skills.ts"
import { publicSkills } from "../skills/registry.ts"

const names = ["extract-taste", "improve-ui", "review-motion", "sodium-cli", "sodium-mcp", "sodium-motion"]

async function fixture(t: TestContext) {
  const root = pathToFileURL((await mkdtemp(join(tmpdir(), "sodium-skills-"))) + "/")
  t.after(() => rm(root, { recursive: true, force: true }))
  const source = new URL("skills/", root)
  for (const name of names) {
    await mkdir(new URL(name, source), { recursive: true })
    await cp(new URL(`../skills/${name}/SKILL.md`, import.meta.url), new URL(`${name}/SKILL.md`, source))
  }
  return { source, output: new URL("public/", root) }
}

test("discovery serves only approved entry points, with digests of the exact bytes", async (t) => {
  const { source, output } = await fixture(t)
  const directory = new URL(".well-known/agent-skills/", output)
  for (const base of [source, directory]) {
    await mkdir(new URL("internal", base), { recursive: true })
    await writeFile(new URL("internal/SKILL.md", base), "---\nname: internal\ndescription: Private\n---\nPrivate")
  }
  await writeFile(new URL("improve-ui/notes.txt", source), "Private")
  await publishSkills(source, output)
  const index = JSON.parse(await readFile(new URL("index.json", directory), "utf8"))
  assert.deepEqual((await readdir(directory)).sort(), [...names, "index.json"].sort())
  assert.equal(index.skills.length, names.length)
  for (const name of names) {
    const item = index.skills.find((entry: { name: string }) => entry.name === name)
    assert.equal(item.type, "skill-md")
    assert.equal(item.url, `/.well-known/agent-skills/${name}/SKILL.md`)
    assert.deepEqual(await readdir(new URL(name, directory)), ["SKILL.md"])
    const bytes = await readFile(new URL("." + item.url, output))
    assert.deepEqual(bytes, await readFile(new URL(`${name}/SKILL.md`, source)))
    assert.equal(item.digest, "sha256:" + createHash("sha256").update(bytes).digest("hex"))
  }
})

test("publication rejects mismatched names and duplicate workflows", async (t) => {
  const { source, output } = await fixture(t)
  const first = new URL("extract-taste/SKILL.md", source)
  const second = new URL("improve-ui/SKILL.md", source)
  await cp(first, second)
  await assert.rejects(publishSkills(source, output), /matching the folder/)
  const duplicate = (await readFile(first, "utf8")).replace("name: extract-taste", "name: improve-ui")
  await writeFile(second, duplicate)
  await assert.rejects(publishSkills(source, output), /duplicate public skill/)
})

test("every public skill reaches GitHub, where the install command reads it", () => {
  const files = publicSkills.map(({ name }) => `skills/${name}/SKILL.md`)
  const { status, stdout } = spawnSync("git", ["check-ignore", "--no-index", ...files], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
  })
  assert.equal(status, 1, `Git ignores a public skill. Allow its folder in .gitignore:\n${stdout}`)
})
