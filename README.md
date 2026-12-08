# Sodium site

The private source of [sodium-ui.dev](https://sodium-ui.dev): the catalog, docs, guides and live playgrounds for Sodium. The components themselves are the public [`sodium`](./sodium) registry, checked out here as a git submodule.

## Run it

Use Node.js 26 and pnpm 12.9.0 (`mise install` provisions both).

```sh
git clone --recurse-submodules <this repository>
# or, in an existing clone:
git submodule update --init

pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` builds the registry from `sodium/` into `public/` and starts Vite on [localhost:5173](http://localhost:5173). Edits to `sodium/registry/` hot-reload in the site.

## Work across the two repositories

Component, block and variant changes are commits in the `sodium/` submodule (see `sodium/AGENTS.md`). Commit and push there first, then commit the updated submodule pointer here. To pick up the latest registry: `git submodule update --remote sodium`.

Keep `solid-js`, `@solidjs/web` and `@ui-sdk/*` in `package.json` on the same versions as `sodium/package.json`.

## Checks

```sh
pnpm lint              # oxlint + TypeScript for site, scripts and tests
pnpm build             # registry with sodium-ui.dev URLs, then the site into dist/
pnpm test:playgrounds  # builds, then drives every playground in Chromium
pnpm test:motion       # builds, then records motion regressions
pnpm test:mcp          # builds, then records every demo through Sodium MCP
pnpm inspect <name>    # filmstrips and telemetry for one item
```

Set `CHROME_PATH` if Chromium is not at `/usr/bin/chromium`. `pnpm test:mcp` uses `../sodium-mcp/server.py`; set `SODIUM_MCP_SERVER` to use another checkout. Set `SITE_URL` to build for an origin other than `https://sodium-ui.dev`.

See [AGENTS.md](AGENTS.md) for the site conventions and [the design spec](sodium/DESIGN.md).
