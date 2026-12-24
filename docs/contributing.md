# Contributing to Sodium

Use Node.js 26 and pnpm 12.9.0. From the repository root:

```sh
mise install
pnpm install
pnpm dev
```

Open `http://localhost:5173` for the docs and live playgrounds. Work on the site in [site/](../site/), the registry in [sodium/](../sodium/), or the MCP server in [sodium-mcp/](../sodium-mcp/).

For repeat installations, `pnpm setup:deps` uses the frozen workspace lockfile and prefers packages in the local pnpm store. Add `--offline` to require a warm store.

## Checks

| Command                       | Scope                                                   |
| ----------------------------- | ------------------------------------------------------- |
| `pnpm check`                  | Changes since `origin/main`, including uncommitted work |
| `pnpm check --changed`        | Staged, unstaged and new files since `HEAD`             |
| `pnpm check --changed <base>` | Changes since the merge base with a branch or commit    |
| `pnpm check --full`           | Every check                                             |
| `pnpm check --full --force`   | Every check with Turborepo cache reads disabled         |

Both stages run by default. Use `--static` for format, lint, unit tests, registry tests and isolated consumer installations. Use `--browser` for the selected builds and Playwright tests. Turborepo reuses successful tasks and restores their outputs from `.turbo/cache`. Browser results also depend on the selected tests, browser version and shard. Add `--force` to any command to rerun its tasks. Screenshot runs always bypass task cache reads.

GitHub Actions checks each push to `dev` once. This repository's `dev` → `main` pull request uses those checks when opened, reopened or updated. All other pull requests run their own checks, including pull requests from a fork's `dev` branch.

CI compares against a successful `dev` commit that is an ancestor of the checkout. For a pull request run, that commit must also contain the base commit. Without a usable baseline, pull requests compare against their base and pushes run the full suite. A manual Check run forces the full suite.

The runner checks the diff before downloading dependencies. An unchanged tree needs no setup beyond Node. Formatting-only changes such as a root README edit use a small Oxfmt cache and run `format:check` in all three workspaces. Other changes and site deployments use the frozen workspace and Turborepo. CI groups caches by OS, architecture and Node major version. It caches pnpm separately so prepared browser jobs can skip it. If the workspace cache is missing, CI runs `pnpm install --frozen-lockfile`.

Small changes finish in one job. For larger runs, CI builds once, lists Playwright tests and balances up to four shards by estimated runtime. The shards start after static checks pass. To reproduce a shard, use the same base and shard numbers shown in Actions, for example `pnpm check --changed <base> --browser --shard 2/4 --force`. CI retries failed tests once with tracing and fails on flaky results. A failed browser job uploads its own HTML report and cancels the remaining shards.

Playwright discovers specs from [its project configuration](../playwright.config.ts). Group component tests under `test.describe(item.name, ...)` and shared checks under `test.describe("shared", ...)`. New projects and unrecognized groups run by default on browser plans. If a suite needs another build, declare it in [turbo.json](../turbo.json) and register its task and output directory in [checks.ts](../scripts/checks.ts). See the [contributor guide](../AGENTS.md) and [registry guide](../sodium/README.md#contribute) for package checks and new components.

Parity compares rendered markup and agent state of the React and Solid examples. On a mismatch, it attaches both snapshots to the test result. Playground tests exercise every live preview and framework switching on representative pages. Set `SODIUM_SCREENSHOTS=1` to save block layout screenshots to `tests/results/free-blocks/`. MCP integration runs one MCP server per worker against the built site, both registry downloads and, for MCP changes, standalone HTML fixtures.

To run a suite directly, build first (`pnpm build`, `pnpm --dir sodium-mcp build` or `pnpm --dir sodium parity:build`), then run `pnpm exec playwright test --project playgrounds -g project-board`. Add `--last-failed` to rerun only the tests that failed.
