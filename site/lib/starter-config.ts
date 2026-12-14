import { readStarter, starterExample, starterLink, starterPresets, type Starter } from "./starter.ts"

export const projectFilename = "sodium.project.json"
export const projectNameLimit = 80
export type Project = { version: 1; name: string; href: string }

export function projectName(starter: Starter) {
  const heading = starter.page?.heading.trim()
  if (heading) return heading
  const key = starter.items.join(",")
  const preset = starterPresets.find((preset) => preset.items.join(",") === key)
  return preset?.name ?? starterExample(starter.items[0] ?? "")?.title ?? "Untitled project"
}

export function projectConfig(starter: Starter, name = projectName(starter)): Project {
  return { version: 1, name: name.trim().slice(0, projectNameLimit), href: starterLink(starter) }
}

export function projectStarter({ href }: Project) {
  return readStarter(href.slice("/starter".length), { framework: "react", tokens: "css" })
}

export function parseProject(value: unknown) {
  if (!value || typeof value !== "object") return
  const { version, name, href } = value as Partial<Project>
  if (version !== 1 || typeof name !== "string" || !name.trim() || name.length > projectNameLimit) return
  if (typeof href !== "string" || !href.startsWith("/starter?") || href.length > 65536) return
  const starter = projectStarter({ version, name, href })
  if (!starter.items.length || starter.unavailable || starterLink(starter) !== href) return
  return projectConfig(starter, name)
}
