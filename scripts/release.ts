import { archiveRelease } from "./snapshots.ts"
import { execFileSync } from "node:child_process"
import { performance } from "node:perf_hooks"
import { checks, runChecks, fullPlan, planSince } from "./checks.ts"

const pendingDeployRef = "refs/sodium/pending-site-deploy"
const started = performance.now()
const elapsed = (start: number) => `${((performance.now() - start) / 1000).toFixed(1)}s`
const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const skipBrowserTests = args.includes("--skip-browser-tests")
const siteOnly = args.includes("--only=site")
const full = args.includes("--full")
const allowed = ["--full", "--dry-run", "--skip-browser-tests", "--only=site"]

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

async function release() {
  if ((siteOnly && full) || args.some((arg) => !allowed.includes(arg)) || new Set(args).size !== args.length) {
    throw new Error("Usage: pnpm release [--dry-run] [--skip-browser-tests] [--full | --only=site]")
  }
  if (dryRun) console.log("DRY RUN — using last-fetched origin refs; no pushes or deployment.")
  if (skipBrowserTests) console.warn("WARNING: BROWSER TESTS SKIPPED (--skip-browser-tests).")
  if (siteOnly) console.log("Retrying site only; full release checks will not run.")

  process.chdir(git("rev-parse", "--show-toplevel"))
  const { commit, remoteDev, main } = step("Preconditions", () => {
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
    return { commit, remoteDev, main }
  })

  const plan = siteOnly ? { checks: ["build" as const], deploySite: true } : full ? fullPlan : planSince(main, commit)
  const pendingDeploy = git("for-each-ref", "--format=%(objectname)", pendingDeployRef)
  const deploySite = plan.deploySite || Boolean(pendingDeploy)
  const selected = plan.checks.filter(
    (id) => !skipBrowserTests || !["motion", "playgrounds", "parity", "smoke"].includes(id),
  )
  if (pendingDeploy) {
    console.log(`Retrying pending site deployment from ${pendingDeploy} with the current build.`)
    if (!selected.includes("build")) selected.push("build")
  }
  await runChecks({ ...plan, checks: selected }, full)

  clean()
  if (git("branch", "--show-current") !== "dev" || resolve("refs/heads/dev") !== commit) {
    throw new Error("dev changed during release. Restart to check the new commit.")
  }

  if (!dryRun) {
    process.env.SODIUM_RELEASE = "1"
    if (deploySite) step("Archive registry snapshots", () => archiveRelease(commit))
    if (deploySite) git("update-ref", pendingDeployRef, commit)
    if (!siteOnly) {
      if (remoteDev !== commit) step("Push dev", () => git("push", "origin", `${commit}:refs/heads/dev`))
      step("Fast-forward local main", () =>
        git("fetch", "--no-tags", "--no-write-fetch-head", ".", `${commit}:refs/heads/main`),
      )
      step("Push main", () => git("push", "origin", `${commit}:refs/heads/main`))
    }
    if (deploySite) {
      await checks({ name: "Deploy site", command: "pnpm wrangler deploy" })
      git("update-ref", "-d", pendingDeployRef, commit)
    }
  }

  console.log(`\n${dryRun ? "Dry run passed" : "Release complete"} (${elapsed(started)})\n  dev: ${commit}`)
  console.log(
    deploySite ? `  Site: https://sodium-ui.dev (${commit})` : "  Site deployment skipped: no site inputs changed.",
  )
}

try {
  await release()
} catch (error) {
  console.error(`Release failed (${elapsed(started)}): ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
