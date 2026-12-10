import { execFileSync, spawn, type ChildProcess } from "node:child_process"
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { performance } from "node:perf_hooks"

import { affectedComponents } from "./component-checks.ts"

const elapsed = (start: number) => `${((performance.now() - start) / 1000).toFixed(1)}s`

type Check = { name: string; command: string; cwd?: string; args?: string[] }

export async function checks(...tasks: Check[]) {
  const dir = mkdtempSync(join(tmpdir(), "sodium-check-"))
  const running = new Set<ChildProcess>()
  let cancelled = false
  const terminate = () => {
    cancelled = true
    for (const child of running) {
      if (!child.pid) continue
      try {
        process.kill(-child.pid, "SIGTERM")
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error
      }
    }
  }
  const abort = () => terminate()
  process.once("SIGINT", abort)
  process.once("SIGTERM", abort)
  const jobs = tasks.map(
    ({ name, command, cwd, args = [] }) =>
      new Promise<void>((resolve, reject) => {
        const start = performance.now()
        const log = join(dir, name.toLowerCase().replaceAll(" ", "-") + ".log")
        const fd = openSync(log, "w")
        console.log(`→ ${name}`)
        const child = spawn("sh", ["-c", command, "sodium-check", ...args], {
          cwd,
          detached: true,
          stdio: ["ignore", fd, fd],
        })
        closeSync(fd)
        running.add(child)
        child.on("error", reject)
        child.on("close", (code, signal) => {
          running.delete(child)
          if (code === 0) {
            console.log(`✓ ${name} (${elapsed(start)})`)
            resolve()
          } else {
            if (cancelled) {
              console.log(`– ${name} cancelled (${elapsed(start)})`)
            } else {
              console.error(`✗ ${name} (${elapsed(start)}; ${signal ?? code})`)
              console.error(readFileSync(log, "utf8").split("\n").slice(-40).join("\n"))
            }
            reject(new Error(`${name} failed`))
          }
        })
      }),
  )
  try {
    await Promise.all(jobs)
    if (cancelled) throw new Error("Checks interrupted")
    rmSync(dir, { recursive: true, force: true })
  } catch (error) {
    terminate()
    await Promise.allSettled(jobs)
    console.error(`Full check logs: ${dir}`)
    throw error
  } finally {
    process.removeListener("SIGINT", abort)
    process.removeListener("SIGTERM", abort)
  }
}

const tasks = {
  format: {
    name: "Format",
    command: "pnpm format:check && pnpm --dir sodium format:check && pnpm --dir sodium-mcp format:check",
  },
  runner: { name: "CI tests", command: "node --test tests/*.test.ts" },
  site: { name: "Site lint", command: "pnpm lint" },
  registry: { name: "Registry lint and tests", command: "pnpm lint && pnpm test:registry", cwd: "sodium" },
  mcp: { name: "MCP checks and build", command: "pnpm lint && pnpm test && pnpm build", cwd: "sodium-mcp" },
  build: { name: "Site build", command: "pnpm build" },
  motion: { name: "Motion browser tests", command: 'unset SODIUM_TEST_URL; node tests/motion/run.ts "$@"' },
  playgrounds: { name: "Playground browser tests", command: 'node tests/playgrounds/run.ts "$@"' },
} satisfies Record<string, Check>

type CheckId = keyof typeof tasks
const stages: CheckId[][] = [["format", "runner", "site", "registry", "mcp"], ["build"], ["motion", "playgrounds"]]
const fullSuite = stages.flat()

type CheckPlan = { checks: CheckId[]; deploySite: boolean; components?: string[] }
export const fullPlan: CheckPlan = { checks: fullSuite, deploySite: true }

export function affectedPlan(files: string[]): CheckPlan {
  const registryPaths: string[] = []
  let allPreviews = false
  const selected = new Set<CheckId>()
  let deploySite = false
  for (const file of files) {
    selected.add("format")
    if (
      [
        "README.md",
        "AGENTS.md",
        "sodium/AGENTS.md",
        "sodium-mcp/AGENTS.md",
        "sodium/README.md",
        "sodium/DESIGN.md",
      ].includes(file) ||
      /^docs\/.*\.(md|gif|png|webp)$/.test(file) ||
      /^sodium-mcp\/skills\/.*\.md$/.test(file)
    )
      continue
    if (file === "sodium-mcp/README.md") {
      selected.add("build") // The site publishes this file as /sodium-mcp.md.
      deploySite = true
    } else if (/^sodium-mcp\/(src|tests)\//.test(file)) {
      selected.add("mcp")
      selected.add("site") // The root catalog test imports the MCP test harness.
    } else if (file.startsWith("tests/motion/") || file.startsWith("tests/playgrounds/")) {
      selected.add("site")
      selected.add("build")
      allPreviews = true
      selected.add(file.startsWith("tests/motion/") ? "motion" : "playgrounds")
    } else if (/^sodium\/(tests|bench)\//.test(file)) {
      selected.add("registry")
    } else if (
      file.startsWith("site/") ||
      file.startsWith("public/") ||
      file === "index.html" ||
      file.startsWith("sodium/registry/")
    ) {
      if (file.startsWith("sodium/registry/")) {
        selected.add("registry")
        registryPaths.push(file.slice("sodium/registry/".length))
      } else allPreviews = true
      for (const id of ["site", "build", "motion", "playgrounds"] as const) selected.add(id)
      deploySite = true
    } else {
      // Tooling, dependency manifests and unknown paths get the entire suite.
      return fullPlan
    }
  }
  const components = registryPaths.length && !allPreviews ? affectedComponents(registryPaths) : undefined
  return { checks: fullSuite.filter((id) => selected.has(id)), deploySite, ...(components && { components }) }
}

export function changedFiles(base: string, cwd: string, commit?: string) {
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
  const ref = git("rev-parse", "--verify", "--end-of-options", `${base}^{commit}`).trim()
  const ancestor = git("merge-base", ref, commit ?? "HEAD").trim()
  const tracked = git("diff", "--name-only", "--no-renames", "-z", ancestor, ...(commit ? [commit] : []), "--")
  const untracked = commit ? "" : git("ls-files", "--others", "--exclude-standard", "-z")
  return (tracked + untracked).split("\0").filter(Boolean)
}

export function planSince(base: string, commit?: string) {
  const files = changedFiles(base, process.cwd(), commit)
  const plan = affectedPlan(files)
  console.log(`${files.length} changed path(s) since ${base}. Checks: ${plan.checks.join(", ") || "none"}`)
  if (plan.components) console.log(`Affected previews (${plan.components.length}): ${plan.components.join(", ")}`)
  return plan
}

export async function runChecks({ checks: selected, components }: CheckPlan) {
  for (const stage of stages) {
    const jobs = stage
      .filter((id) => selected.includes(id))
      .map((id) => ({ ...tasks[id], args: id === "motion" || id === "playgrounds" ? components : undefined }))
    if (jobs.length) await checks(...jobs)
  }
}
