import { execFileSync } from "node:child_process"

export const formatWorkspaces = [".", "sodium", "sodium-mcp"]

const docsOnly = new Set([
  ".gitignore",
  "README.md",
  "AGENTS.md",
  "sodium/AGENTS.md",
  "sodium-mcp/AGENTS.md",
  "sodium/README.md",
  "sodium/DESIGN.md",
])

export function isFormatPath(file: string) {
  return docsOnly.has(file) || file.startsWith("docs/")
}

export function changeSet(base: string, cwd = process.cwd()) {
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
  const ref = git("rev-parse", "--verify", "--end-of-options", `${base}^{commit}`).trim()
  const ancestor = git("merge-base", ref, "HEAD").trim()
  const tracked = git("diff", "--name-only", "--no-renames", "-z", ancestor, "--")
  const untracked = git("ls-files", "--others", "--exclude-standard", "-z")
  return { files: (tracked + untracked).split("\0").filter(Boolean), ancestor, git }
}
