# Working on Sodium

Public pnpm monorepo. Never commit secrets, credentials or personal data. Go-to-market plans, launch copy, research and unreleased media go in the ignored `private/` directory. Read [`sodium/AGENTS.md`](./sodium/AGENTS.md) before changing code (its rules cover the site too) and [`sodium-mcp/AGENTS.md`](./sodium-mcp/AGENTS.md) before working in `sodium-mcp/`. Choose a registry item's layer with [docs/layering.md](./docs/layering.md).

## How rules are kept

- Trust order: code and structure, then checks (types, oxlint, house rules, tests), then real-browser runs, and last these files, which hold only rules that need judgment.
- A mistake that comes back becomes a check with an error that names the cause and the fix: a rule in `sodium/scripts/house-rules.ts`, an oxlint rule or a test. Then fix or budget every existing case. Tests that only read source text belong in the house rules.
- `pnpm lint` runs the house rules; their messages explain each rule. After removing timers, run `pnpm rules --update-budget`.
- The next change copies whatever the code holds: delete dead code, superseded paths and workarounds.
- Verify with evidence (browser runners, Sodium MCP captures in `tests/results/`), naming behavior by registry agent actions and block steps.

## Layout

| Path                                                          | What it is                                                   |
| ------------------------------------------------------------- | ------------------------------------------------------------ |
| `site/`, `index.html`, `vite.config.ts`, `tests/`, `scripts/` | Docs site, sodium-ui.dev, in Solid 2                         |
| `sodium/`                                                     | Primitives, components, blocks, templates and registry build |
| `sodium-mcp/`                                                 | Sodium MCP server                                            |
| `skills/`                                                     | Public Sodium MCP and design skills                          |

- Keep internal skills in the ignored `.claude/skills/` directory. The site and MCP plugin use the public list in [skills/registry.ts](./skills/registry.ts).
- `pnpm registry` generates `public/r`, `public/llms*.txt`, `public/sodium-mcp.md`, `public/docs/*.md` and `public/.well-known/agent-skills/`. Don't edit them.
- The site deploys as a Cloudflare Worker serving `dist/` (`wrangler.jsonc`).

## Branches and CI

- Commit and push to `dev` only. Merge `dev` into `main` through a pull request; pushes to `main` deploy the site (`.github/workflows/deploy.yml`).
- A push to `dev` also covers the update to this repository's `dev` → `main` pull request. [GitHub Actions](.github/workflows/check.yml) uses the same change selection as `pnpm check`. Formatting-only runs call each workspace's `format:check` directly. Other runs use Turborepo and share one build across Playwright shards.
- Keep the initial check in [scripts/ci.ts](scripts/ci.ts) runnable with Node alone. [Runner setup](.github/actions/setup/action.yml) selects caches before installing dependencies. The Linux runner test exercises the formatter cache in an isolated checkout.

## Dependencies

- One `pnpm install` at the root; `pnpm-lock.yaml` is the only lockfile, so commit it after manifest changes.
- Keep the site's `solid-js`, `@solidjs/web` and `@ui-sdk/*` versions equal to `sodium/package.json`.

## Checks

- Root: `pnpm lint`. `sodium/` and `sodium-mcp/` run their own `pnpm lint` and tests from inside each folder.
- `pnpm check` selects changes against `origin/main` (`--changed` for uncommitted work, `--full` for everything). Add `--force` to bypass task cache reads.
- Browser: after `pnpm build`, `pnpm exec playwright test --project playgrounds -g <name>` (also `motion`; `mcp` needs `pnpm --dir sodium-mcp build`, `parity` runs with `pnpm --dir sodium parity`).

## Adding a registry item or variant

1. Choose the layer from the installed source using [docs/layering.md](./docs/layering.md). Follow `sodium/AGENTS.md` and run its checks from `sodium/`.
2. For a primitive, add the shared TypeScript example and usage note described in [docs/primitives.md](./docs/primitives.md).
3. For `ui()` components and `section()` blocks, add a Solid playground in `site/playgrounds.tsx`. List extra controls used only in the playground in `playgroundControls` in `scripts/component-checks.ts`. A `showcase()` loads its Solid example automatically and can present a component, block or template.
4. Take UI `agent.actions` from a real `sodiumAgent.snapshot()` on `pnpm dev`.
5. Run `pnpm lint && pnpm build` at the root. Check the playground with `pnpm exec playwright test --project playgrounds -g <name>` or exercise the primitive and its consumers.

## Docs site

- Follow [DESIGN.md](./sodium/DESIGN.md). Keep the live stage visible and framework-neutral; code, prompts and downloads go in the panel below it.
- Wrap docs chrome in `data-agent-hidden`.
- Site CSS is unlayered and beats component styles: scope element selectors (`h2:not([data-slot])`).
