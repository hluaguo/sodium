# Sodium

Sodium's private development monorepo: the source of [sodium-ui.dev](https://sodium-ui.dev) plus the two public projects, which are published from here as read-only mirrors.

| Folder                       | What it is                                         | Published to         |
| ---------------------------- | -------------------------------------------------- | -------------------- |
| `site/` and the root         | Docs, catalog, guides and live playgrounds         | Private, stays here  |
| [`sodium/`](sodium/)         | Components, blocks, motion effects, registry build | `hluaguo/sodium`     |
| [`sodium-mcp/`](sodium-mcp/) | MCP server for inspecting interactions and motion  | `hluaguo/sodium-mcp` |

## Run it

Use Node.js 26 and pnpm 12.9.0 (`mise install` provisions both).

```sh
pnpm install --frozen-lockfile   # installs the site, sodium/ and sodium-mcp/ (pnpm workspace)
pnpm dev                         # registry + site on localhost:5173, hot-reloading sodium/
```

For Sodium MCP, point your MCP client at `node <this checkout>/sodium-mcp/src/cli.ts` (see [its README](sodium-mcp/README.md)).

## Checks

```sh
pnpm lint              # site, scripts and tests
pnpm build             # registry with sodium-ui.dev URLs, then the site into dist/
pnpm test:playgrounds  # builds, then drives every playground in Chromium
pnpm test:motion       # builds, then records motion regressions
pnpm test:mcp          # builds, then records every demo through sodium-mcp/
pnpm inspect <name>    # filmstrips and telemetry for one item

cd sodium && pnpm lint && pnpm test:registry && pnpm parity   # the public registry's own checks
```

Set `CHROME_PATH` if Chromium is not at `/usr/bin/chromium`, and `SITE_URL` to build for another origin.

## Publishing

Pushing to `main` publishes `sodium/` and `sodium-mcp/` to their public repositories (`.github/workflows/publish-mirrors.yml`, using `git subtree split`). Nothing outside those folders is ever published, so private and paid content belongs in the root. `pnpm publish:mirrors` publishes by hand from `origin/main`. After changing `sodium/package.json` or `sodium-mcp/package.json`, run `pnpm install && pnpm lockfiles` so the public lockfiles stay valid.

See [AGENTS.md](AGENTS.md) for conventions and [the design spec](sodium/DESIGN.md).
