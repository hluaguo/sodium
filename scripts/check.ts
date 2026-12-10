import { fileURLToPath } from "node:url"
import { fullPlan, planSince, runChecks } from "./checks.ts"

try {
  const [mode, base, ...extra] = process.argv.slice(2)
  if ((mode && mode !== "--full" && mode !== "--changed") || (mode === "--full" && base !== undefined) || extra.length)
    throw new Error("Usage: pnpm check [--full | --changed [base]]")
  process.chdir(fileURLToPath(new URL("..", import.meta.url)))
  let plan = fullPlan
  if (mode === "--changed") plan = planSince(base ?? "HEAD")
  if (mode === undefined) {
    try {
      plan = planSince("refs/remotes/origin/main")
    } catch (error) {
      console.warn(
        `Could not compare with origin/main. Running all checks. ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }
  if (plan.checks.length) {
    const start = performance.now()
    await runChecks(plan, mode === "--full")
    console.log(`Checks passed (${((performance.now() - start) / 1000).toFixed(1)}s)`)
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
