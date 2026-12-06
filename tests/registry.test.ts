import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { test } from "node:test"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { components, dependenciesFor, filesFor, FRAMEWORKS, registry, resolveDependencies } from "../registry/registry.ts"

const root = fileURLToPath(new URL("..", import.meta.url))
const source = (path: string) => readFileSync(join(root, "registry", path), "utf8")
const publicFile = (path: string) => readFileSync(join(root, "public", path), "utf8")
const json = (path: string) => JSON.parse(publicFile(path))

const unique = (values: string[], what: string) => assert.equal(new Set(values).size, values.length, `Duplicate ${what}`)

test("one registry defines both implementations and a single shared stylesheet per component", () => {
  unique(registry.map((item) => item.name), "registry item names")
  for (const item of registry) {
    for (const dependency of item.registryDependencies) {
      assert.ok(registry.some((entry) => entry.name === dependency), `${item.name}: missing dependency ${dependency}`)
    }
    for (const file of item.sharedFiles) {
      assert.ok(file.path.startsWith("shared/"), `${item.name}: non-shared asset ${file.path}`)
      source(file.path)
    }
    const targets = FRAMEWORKS.map((framework) => {
      const files = filesFor(item, framework)
      unique(files.map((file) => file.target), `${framework}/${item.name} targets`)
      for (const file of item.implementations?.[framework] ?? []) {
        assert.ok(file.path.startsWith(`${framework}/`), `${item.name}: incorrect adapter source ${file.path}`)
        const code = source(file.path)
        for (const match of code.matchAll(/import\s+"\.\/([\w-]+\.css)"/g)) {
          assert.ok(item.sharedFiles.some((asset) => asset.target === `src/components/ui/${match[1]}`), `${file.path}: missing shared CSS ${match[1]}`)
        }
      }
      if (item.type === "registry:ui") {
        assert.ok(item.implementations?.[framework]?.length, `${framework}/${item.name}: missing implementation`)
        assert.ok(source(`${framework}/examples/${item.name}.tsx`), `${framework}/${item.name}: missing example`)
      }
      return files.map((file) => file.target).sort()
    })
    assert.deepEqual(targets[0], targets[1], `${item.name}: framework install targets differ`)
  }
})

for (const framework of FRAMEWORKS) {
  test(`${framework}: generated registry contains exactly the public items and installs the selected adapter`, () => {
    const prefix = `r/${framework}`
    const index = json(`${prefix}/index.json`)
    assert.deepEqual(index.items.map((item: { name: string }) => item.name), registry.map((item) => item.name))
    const expectedFiles = ["index.json", "llms-full.txt", ...registry.map((item) => `${item.name}.json`), ...components.map((item) => `${item.name}.md`)]
    assert.deepEqual(readdirSync(join(root, "public", prefix)).sort(), expectedFiles.sort())
    for (const item of registry) {
      const generated = json(`${prefix}/${item.name}.json`)
      assert.deepEqual(generated.dependencies, dependenciesFor(item, framework))
      assert.deepEqual(generated.registryDependencies.map((url: string) => new URL(url).pathname), item.registryDependencies.map((dep) => `/r/${framework}/${dep}.json`))
      assert.deepEqual(generated.files, filesFor(item, framework).map((file) => ({
        path: `registry/${file.path}`,
        type: item.type,
        target: file.target,
        content: source(file.path),
      })))
      const chain = resolveDependencies(item.name)
      assert.equal(chain.at(-1)?.name, item.name)
      const installed = new Set(chain.flatMap((dep) => filesFor(dep, framework).map((file) => file.target)))
      for (const file of filesFor(item, framework)) {
        if (!file.target.endsWith(".tsx")) continue
        for (const [, helper] of source(file.path).matchAll(/from\s+"@\/lib\/(sodium-[\w-]+)"/g)) {
          assert.ok(installed.has(`src/lib/${helper}.ts`), `${framework}/${item.name}: missing shared helper ${helper}`)
        }
        for (const [, dep] of source(file.path).matchAll(/from\s+"\.\/([\w-]+)"/g)) {
          assert.ok(installed.has(`src/components/ui/${dep}.tsx`), `${framework}/${item.name}: missing local dependency ${dep}`)
        }
      }
    }
  })
}
