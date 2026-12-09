import { execFileSync, spawn, type ChildProcess } from "node:child_process"
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { performance } from "node:perf_hooks"

const started = performance.now()
const elapsed = (start: number) => `${((performance.now() - start) / 1000).toFixed(1)}s`
const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const skipBrowserTests = args.includes("--skip-browser-tests")
const siteOnly = args.includes("--only=site")
const allowed = ["--dry-run", "--skip-browser-tests", "--only=site"]

function git(...args: string[]) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim()
}

function resolve(ref: string) {
  return execFileSync("git", ["rev-parse", "--verify", "--quiet", ref], { encoding: "utf8" }).trim()
}

function requireAncestor(older: string, newer: string, message: string) {
  try {
    git("merge-base", "--is-ancestor", older, newer)
  } catch {
    throw new Error(message)
  }
}

function clean() {
  if (git("status", "--porcelain", "--untracked-files=all")) {
    throw new Error(
      "Working tree must be clean (including untracked, non-ignored files). Commit or stash your changes.",
    )
  }
}

function step<T>(name: string, run: () => T): T {
  const start = performance.now()
  console.log(`→ ${name}`)
  try {
    const result = run()
    console.log(`✓ ${name} (${elapsed(start)})`)
    return result
  } catch (error) {
    console.error(`✗ ${name} (${elapsed(start)})`)
    throw error
  }
}

type Check = { name: string; command: string; cwd?: string }

async function checks(...tasks: Check[]) {
  const dir = mkdtempSync(join(tmpdir(), "sodium-release-"))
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
    ({ name, command, cwd }, index) =>
      new Promise<void>((resolve, reject) => {
        const start = performance.now()
        const log = join(dir, String(index))
        const fd = openSync(log, "w")
        console.log(`→ ${name}`)
        const child = spawn("sh", ["-c", command], {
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
    if (cancelled) throw new Error("Release interrupted")
  } catch (error) {
    terminate()
    await Promise.allSettled(jobs)
    throw error
  } finally {
    process.removeListener("SIGINT", abort)
    process.removeListener("SIGTERM", abort)
    rmSync(dir, { recursive: true, force: true })
  }
}

async function release() {
  if (args.some((arg) => !allowed.includes(arg)) || new Set(args).size !== args.length) {
    throw new Error("Usage: pnpm release [--dry-run] [--skip-browser-tests] [--only=site]")
  }
  if (dryRun) console.log("DRY RUN — using last-fetched origin refs; no pushes or deployment.")
  if (skipBrowserTests) console.warn("WARNING: BROWSER TESTS SKIPPED (--skip-browser-tests).")
  if (siteOnly) console.log("Retrying site only; full release checks will not run.")

  process.chdir(git("rev-parse", "--show-toplevel"))
  const { commit, remoteDev } = step("Preconditions", () => {
    if (git("branch", "--show-current") !== "dev") throw new Error("Release must run on dev. Never develop on main.")
    clean()
    if (!dryRun) git("fetch", "--prune", "origin")
    const commit = resolve("refs/heads/dev")
    const remoteDev = resolve("refs/remotes/origin/dev")
    const main = resolve("refs/remotes/origin/main")
    requireAncestor(remoteDev, commit, "Local dev is behind or has diverged from origin/dev.")
    requireAncestor(main, commit, "origin/main cannot fast-forward to dev.")
    if (siteOnly && (remoteDev !== commit || main !== commit)) {
      throw new Error("--only requires local dev, origin/dev and origin/main to match. Run a full release instead.")
    }
    if (!siteOnly && git("branch", "--list", "main")) {
      requireAncestor("refs/heads/main", commit, "Local main cannot fast-forward to dev.")
    }
    console.log(`  dev: ${commit}\n  origin/dev: ${remoteDev}\n  origin/main: ${main}`)
    return { commit, remoteDev }
  })

  if (!siteOnly) {
    await checks(
      { name: "Site lint", command: "pnpm lint" },
      {
        name: "Format",
        command: "pnpm format:check && pnpm --dir sodium format:check && pnpm --dir sodium-mcp format:check",
      },
      { name: "Registry lint and tests", command: "pnpm lint && pnpm test:registry", cwd: "sodium" },
      { name: "MCP lint and unit tests", command: "pnpm lint && pnpm test", cwd: "sodium-mcp" },
    )
  }
  await checks({ name: "Site build", command: "pnpm build" })
  if (!siteOnly && !skipBrowserTests) {
    await checks(
      { name: "Motion browser tests", command: "unset SODIUM_TEST_URL; node tests/motion/run.ts" },
      { name: "Playground browser tests", command: "node tests/playgrounds/run.ts" },
    )
  }

  clean()
  if (git("branch", "--show-current") !== "dev" || resolve("refs/heads/dev") !== commit) {
    throw new Error("dev changed during release. Restart to check the new commit.")
  }

  if (!dryRun) {
    process.env.SODIUM_RELEASE = "1"
    if (!siteOnly) {
      if (remoteDev !== commit) step("Push dev", () => git("push", "origin", `${commit}:refs/heads/dev`))
      step("Fast-forward local main", () =>
        git("fetch", "--no-tags", "--no-write-fetch-head", ".", `${commit}:refs/heads/main`),
      )
      step("Push main", () => git("push", "origin", `${commit}:refs/heads/main`))
    }
    await checks({ name: "Deploy site", command: "pnpm wrangler deploy" })
  }

  console.log(`\n${dryRun ? "Dry run passed" : "Release complete"} (${elapsed(started)})\n  dev: ${commit}`)
  console.log(`  Site: https://sodium-ui.dev (${commit})`)
}

try {
  await release()
} catch (error) {
  console.error(`Release failed (${elapsed(started)}): ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
