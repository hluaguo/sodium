import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { changedFiles, affectedPlan, fullPlan } from "../scripts/checks.ts"

test("changed checks include consumers and fall back to the full gate for shared or unknown inputs", () => {
  const affectedChecks = (files: string[]) => affectedPlan(files).checks
  assert.deepEqual(affectedPlan([]), { checks: [], deploySite: false })
  assert.deepEqual(affectedPlan(["README.md", "docs/layering.md"]), { checks: ["format"], deploySite: false })
  assert.deepEqual(affectedPlan(["sodium-mcp/README.md"]), { checks: ["format", "build"], deploySite: true })
  assert.deepEqual(affectedChecks(["sodium-mcp/tests/harness.ts"]), ["format", "site", "mcp", "build", "smoke"])
  assert.deepEqual(affectedPlan(["tests/motion/run.ts"]), {
    checks: ["format", "site", "build", "motion"],
    deploySite: false,
  })
  assert.deepEqual(affectedChecks(["tests/playgrounds/run.ts", "tests/motion/run.ts"]), [
    "format",
    "site",
    "build",
    "motion",
    "playgrounds",
  ])
  assert.deepEqual(affectedChecks(["site/app.tsx", "sodium-mcp/src/server.ts"]), [
    "format",
    "site",
    "mcp",
    "build",
    "smoke",
    "motion",
    "playgrounds",
  ])
  assert.deepEqual(affectedPlan(["sodium/registry/tokens.ts"]), {
    checks: ["format", "site", "registry", "mcp", "install", "build", "parity", "smoke", "motion", "playgrounds"],
    deploySite: true,
  })
  for (const file of ["pnpm-lock.yaml", "sodium-mcp/package.json", "new-tool.ts"])
    assert.deepEqual(affectedPlan(["README.md", file]), fullPlan)
})

test("component browser cases follow file ownership, transitive installs and demo-only dependencies", () => {
  const previews = (...paths: string[]) => affectedPlan(paths.map((path) => `sodium/registry/${path}`)).components
  assert.deepEqual(previews("shared/ui/folio-turn.css"), ["folio-turn"])
  assert.deepEqual(previews("solid/examples/input.tsx", "react/variants/input/disabled.tsx"), ["input"])
  const buttons = previews("react/ui/button.tsx")!
  assert.ok(buttons.includes("folio-turn"), "installed dependency")
  assert.ok(buttons.includes("animated-number"), "variant-only dependency")
  assert.ok(previews("shared/lib/sodium-clipboard.ts")!.includes("conversation"), "transitive demo consumer")
  assert.ok(previews("shared/ui/switch.css")!.includes("collapsible"), "hand-written playground consumer")
  assert.deepEqual(previews("solid/examples/folio-turn.tsx", "shared/ui/dot-matrix.css")?.sort(), [
    "dot-matrix",
    "folio-turn",
  ])
  for (const path of ["registry.ts", "shared/styles/theme.css", "shared/lib/sodium-bento.ts", "solid/ui/deleted.tsx"])
    assert.equal(previews("solid/ui/folio-turn.tsx", path), undefined)
  assert.equal(affectedPlan(["site/playgrounds.tsx", "sodium/registry/solid/examples/input.tsx"]).components, undefined)
})

test("Git selection covers branch commits, both sides of renames, working edits and non-ignored new paths", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "sodium-ci-test-"))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      ["-c", "user.name=CI", "-c", "user.email=ci@example.invalid", "-c", "commit.gpgsign=false", ...args],
      { cwd, stdio: "pipe" },
    )
  const write = (name: string, text: string) => writeFileSync(join(cwd, name), text)
  git("init", "--initial-branch=base")
  write("old.ts", "original")
  write("edited.ts", "original")
  write(".gitignore", "ignored\n")
  git("add", ".")
  git("commit", "-m", "base")
  git("switch", "-c", "work")
  write("committed.ts", "committed")
  git("add", "committed.ts")
  git("commit", "-m", "branch change")
  git("switch", "base")
  write("upstream.ts", "base only")
  git("add", "upstream.ts")
  git("commit", "-m", "upstream change")
  git("switch", "work")
  git("mv", "old.ts", "renamed.ts")
  write("edited.ts", "working edit")
  write("new\npath.ts", "new")
  write("ignored", "")
  const local = ["old.ts", "renamed.ts", "edited.ts", "new\npath.ts"]
  assert.deepEqual(changedFiles("base", cwd, "HEAD"), ["committed.ts"])
  assert.deepEqual(changedFiles("HEAD", cwd).sort(), local.sort())
  assert.deepEqual(changedFiles("base", cwd).sort(), [...local, "committed.ts"].sort())
})

test("adapter changes exercise both frameworks, isolated installs and the published bridge", () => {
  const plan = affectedPlan(["sodium/registry/react/ui/dialog.tsx"])
  assert.ok(plan.components?.includes("dialog"))
  for (const gate of ["parity", "install", "smoke"]) {
    assert.ok(
      plan.checks.some((id) => id === gate),
      gate,
    )
    assert.ok(
      fullPlan.checks.some((id) => id === gate),
      gate,
    )
  }
})
