<h1>
  <a href="https://sodium-ui.dev/blocks/flicker-grid">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/sodium-flicker-grid.png">
      <img src="docs/images/sodium-flicker-grid.gif" alt="Sodium" width="1024">
    </picture>
  </a>
</h1>

Sodium is an MIT-licensed collection of UI components, application blocks, and motion effects for **React 19 and Solid 2**. Install the TypeScript and CSS directly into your project. Both frameworks use the same styles and design tokens, with accessible interactions and agent actions provided by [ui-sdk](https://ui-sdk.dev).

[Try the shelf configurator](https://sodium-ui.dev/blocks/product-configurator). Click a cabinet door or focus it and press Space. A coding agent can open the same door by name. The page includes the React and Solid source.

Explore the [component catalog](https://sodium-ui.dev/components) and [application blocks](https://sodium-ui.dev/blocks).

## Install components

With shadcn configured in your React project:

```sh
npx shadcn@latest add https://sodium-ui.dev/r/react/button.json
```

Select React or Solid on any item's page to see its source, install instructions and coding agent prompt. For manual installation, follow the [shared setup](https://sodium-ui.dev/llms.txt) and the item's Markdown instructions.

[Sodium MCP](sodium-mcp/README.md) lets coding agents inspect a running UI, record and compare interactions and motion, and look up Sodium components.

## Repository layout

| Path                         | What it is                                         |
| ---------------------------- | -------------------------------------------------- |
| Root and `site/`             | Docs, catalog, guides and live playgrounds         |
| [`sodium/`](sodium/)         | Components, blocks, motion effects, registry build |
| [`sodium-mcp/`](sodium-mcp/) | MCP server                                         |

## Develop

Use Node.js 26 and pnpm 12.9.0 (`mise install` provisions both).

```sh
pnpm install
pnpm setup:hooks # install the tracked pre-push guard for this clone
pnpm dev         # registry and site on localhost:5173
```

For Sodium MCP, see [its setup instructions](sodium-mcp/README.md).

## Checks

```sh
pnpm lint              # site, scripts and tests
pnpm build             # registry with sodium-ui.dev URLs, then the site into dist/
pnpm test:playgrounds  # builds, then drives every playground in Chromium
pnpm test:motion       # builds, then records motion regressions
pnpm test:mcp          # builds, then records every demo through sodium-mcp/
pnpm inspect <name>    # filmstrips and telemetry for one item
```

See the [registry checks](sodium/README.md#contribute) and [MCP tests](sodium-mcp/README.md#regression-tests) for package-specific commands. Set `CHROME_PATH` if Chromium is not at `/usr/bin/chromium`, and `SITE_URL` to build for another origin.

## Release

Develop and commit only on `dev`. Only the release command updates `main`. Releases are local, with no GitHub Actions. After `pnpm wrangler login`, use:

```sh
pnpm release                      # checks, build, fast-forward and push main, deploy site
pnpm release --dry-run            # all checks against last-fetched refs, no pushes or deployment
pnpm release --skip-browser-tests # skip both browser suites (escape hatch)
pnpm release --only=site          # rebuild and retry the site deployment
```

Release from a clean checkout. The site retry requires local `dev`, `origin/dev` and `origin/main` to match. The pre-push hook rejects direct pushes to `main` outside a release.

See [AGENTS.md](AGENTS.md) for conventions and [the design spec](sodium/DESIGN.md).

## License

[MIT](LICENSE). The ui-sdk packages use Apache-2.0.
