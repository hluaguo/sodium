import { createHash } from "node:crypto"
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { parse } from "yaml"
import { publicSkills, skillDirectory } from "../skills/registry.ts"

export async function publishSkills(source: URL, output: URL) {
  const descriptions = new Set<string>()
  const bodies = new Set<string>()
  const entries = []
  for (const { name, path } of publicSkills) {
    const file = new URL(`${name}/SKILL.md`, source)
    const content = await readFile(file, "utf8")
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(content)
    if (!match || !match[2].trim()) throw new Error(`${file}: add YAML frontmatter and skill instructions`)
    const metadata = parse(match[1])
    if (metadata?.name !== name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64)
      throw new Error(`${file}: use a valid skill name matching the folder`)
    const description = metadata.description
    if (typeof description !== "string" || !description.trim() || description.length > 1024)
      throw new Error(`${file}: provide a description of 1–1024 characters`)
    if (descriptions.has(description.trim()) || bodies.has(match[2].trim()))
      throw new Error(`${file}: duplicate public skill description or instructions`)
    descriptions.add(description.trim())
    bodies.add(match[2].trim())
    const digest = "sha256:" + createHash("sha256").update(content).digest("hex")
    entries.push({ content, item: { name, description, type: "skill-md", url: path, digest } })
  }

  const directory = new URL(`.${skillDirectory}/`, output)
  await rm(directory, { recursive: true, force: true })
  for (const { item, content } of entries) {
    const target = new URL(`.${item.url}`, output)
    await mkdir(new URL(".", target), { recursive: true })
    await writeFile(target, content)
  }
  const index = {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: entries.map(({ item }) => item),
  }
  await writeFile(new URL("index.json", directory), JSON.stringify(index, null, 2) + "\n")
}
