import { copyFile, mkdir, rm } from "node:fs/promises"
import { publicSkills } from "../../skills/registry.ts"

const dist = new URL("../dist/", import.meta.url)
await copyFile(new URL("../src/page/observe.js", import.meta.url), new URL("page/observe.js", dist))
await rm(new URL("skills/", dist), { recursive: true, force: true })
for (const { name } of publicSkills) {
  const file = `skills/${name}/SKILL.md`
  const target = new URL(file, dist)
  await mkdir(new URL(".", target), { recursive: true })
  await copyFile(new URL(`../../${file}`, import.meta.url), target)
}
