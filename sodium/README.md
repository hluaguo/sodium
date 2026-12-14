# Sodium

Sodium is an MIT-licensed collection of primitives, components, blocks and templates for **React 19 and Solid 2**. Install the TypeScript and CSS directly into your project. Both frameworks use the same styles and design tokens, with accessible interactions and agent actions provided by [ui-sdk](https://ui-sdk.dev).

| [Layer](../docs/layering.md)                         | React example                                              | Solid example                                              |
| ---------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| Primitives supply unstyled mechanics                 | [Cubic Bézier](registry/shared/examples/cubic-bezier.ts)   | [Cubic Bézier](registry/shared/examples/cubic-bezier.ts)   |
| Components style reusable elements                   | [Easing Editor](registry/react/examples/easing-editor.tsx) | [Easing Editor](registry/solid/examples/easing-editor.tsx) |
| Blocks coordinate components for a task              | [Motion Editor](registry/react/examples/motion-editor.tsx) | [Motion Editor](registry/solid/examples/motion-editor.tsx) |
| Templates connect sections across a page or workflow | [Motion Studio](registry/react/examples/motion-studio.tsx) | [Motion Studio](registry/solid/examples/motion-studio.tsx) |

## Use an item in your app

Browse the catalog at [sodium-ui.dev](https://sodium-ui.dev). Open **Parts** on a live demo to inspect the installed item’s direct dependencies and consumers. **Code** shows usage and the full example for each framework.

1. Select React or Solid on the item's page and open **Install**. Copy the prompt into your coding agent, or open the item's Markdown for the ordered list of registry dependencies.
2. For a manual install, follow the [shared setup](https://sodium-ui.dev/llms.txt). Install the listed npm packages, then copy each registry file's `content` to its `target`. Map `@/` to `src/` in your bundler and TypeScript configuration.
3. Import `src/styles/sodium.css` once before your app styles. Import the component from `@/components/ui/<name>`. The **Code** panel has a complete example with sample data and callbacks. Select **Complete** before copying the install prompt to include its extra dependencies. Each variant has its own install prompt.

For example, a Deal Pipeline install includes its button, input, shared helpers, and theme. Its Markdown lists the files to fetch in dependency order. [React install guide](https://sodium-ui.dev/r/react/deal-pipeline.md) · [Solid install guide](https://sodium-ui.dev/r/solid/deal-pipeline.md).

For headless [primitives](https://sodium-ui.dev/primitives), open **Code** to download the helper, [TypeScript example](registry/shared/examples/) and its dependencies. Each primitive has the same source in both framework registries. Its Markdown guide lists the setup it needs.

## Pin and upgrade a registry

Save the framework index at `/r/react/index.json` or `/r/solid/index.json` and the archive at its `snapshot.path` when installing. Keep the original archive filename. The site publishes the current snapshot. A later deployment can retire that URL.

Verify the compressed bytes against `snapshot.sha256`. Decompress the gzip file and verify the JSON bytes against `snapshot.revision`, also SHA-256. The archive contains the complete source, installation targets, ordered dependency names and example sources for one framework. Follow `registryDependencies` recursively, installing dependencies before their parent. For Tailwind substitute `theme-tailwind` for `theme`. Install the additional roots from `meta.demos.example` or `meta.demos.variants[variant]` when copying an example.

From the repository root, compare two saved archives with `node scripts/snapshots.ts <old-archive> <new-archive> dialog button`. Include every item you use or omit names to compare the entire registry. The report covers transitive files and npm dependencies. Compare your local files with the old item's `meta.hashes` before replacing anything. Merge local changes and check other consumers of shared files before removing an obsolete file.

To reproduce an archive, build the same commit with its locked dependencies and Node version. The revision excludes the deployment origin.

## Contribute

| What you’re changing                               | Where to work                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Component or block implementation                  | [React source](registry/react/ui/) · [Solid source](registry/solid/ui/)                                                           |
| Shared styles, tokens, or logic                    | [Component CSS](registry/shared/ui/) · [Theme](registry/shared/styles/theme.css) · [Shared helpers](registry/shared/lib/)         |
| Runnable example or variant                        | [React examples](registry/react/examples/) · [Solid examples](registry/solid/examples/) · [Variant catalog](registry/variants.ts) |
| Install files, dependencies, or component API docs | [Definitions](registry/definitions/) · [Contracts](registry/contracts.ts) · [Markdown generator](registry/agent-docs.ts)          |

From a clone, use Node.js 26 and pnpm 12.9.0. With mise, run `mise install` to provision both, then run `pnpm install --frozen-lockfile` at the repository root. Run the checks below from `sodium/`.

Keep the React and Solid APIs and examples aligned. A block’s example supplies its live playground. Each framework wrapper imports a relative stylesheet that the registry installs next to it. See the [contribution instructions](AGENTS.md) and [design and motion spec](DESIGN.md).

```sh
pnpm lint  # oxlint: type-aware lint + TypeScript type check
pnpm test:registry
pnpm test:install
pnpm build
pnpm parity -g deal-pipeline  # replace with the item you changed, or omit -g for the full suite
```

The parity suite builds the React and Solid examples, then compares rendered markup and agent snapshots with Playwright Test in Chrome and checks interactions in both frameworks. Set `CHROME_PATH` if Chrome or Chromium is not found automatically. To inspect live actions and motion frame by frame, use [Sodium MCP](https://sodium-ui.dev/sodium-mcp.md) against a running page.

`pnpm registry` writes the registry and agent docs to `dist/` with URLs pointing to `http://localhost:5173`; `pnpm build` points them to `https://sodium-ui.dev`. Set `SITE_URL` to build for another origin, or pass `--out <dir>` to `scripts/build-registry.ts` to write elsewhere.

The shadcn catalogs are served at `/r/react/registry.json` and `/r/solid/registry.json`. Check the public React catalog with `pnpm dlx shadcn@latest list https://sodium-ui.dev/r/react/registry.json`.

## License

Sodium’s blocks, components, examples, and styles use the [MIT License](LICENSE). The shared theme carries the notice into copy-in installations. The ui-sdk packages use Apache-2.0.
