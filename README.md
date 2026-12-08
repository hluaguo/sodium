# Sodium

Sodium is an MIT-licensed collection of UI components, application blocks, and motion effects for **React 19 and Solid 2**. Install the TypeScript and CSS directly into your project. Both frameworks use the same styles and design tokens, with accessible interactions and agent actions provided by [ui-sdk](https://ui-sdk.dev).

| Collection                                                                         | React example                                              | Solid example                                              |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| Components for forms, navigation, overlays, and agent interfaces                   | [Dialog](registry/react/examples/dialog.tsx)               | [Dialog](registry/solid/examples/dialog.tsx)               |
| Application blocks for workflows such as sales, scheduling, and account management | [Deal Pipeline](registry/react/examples/deal-pipeline.tsx) | [Deal Pipeline](registry/solid/examples/deal-pipeline.tsx) |
| Motion effects with keyboard controls and reduced-motion support                   | [Image Compare](registry/react/examples/image-compare.tsx) | [Image Compare](registry/solid/examples/image-compare.tsx) |

## Run the catalog

From a clone, use Node.js 26 and pnpm 12.9.0. With mise, run `mise install` to provision both.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [Components](http://localhost:5173/components) or [Blocks & Motion](http://localhost:5173/blocks). Select an item to try it live. The framework switch selects the code, install prompt, and downloads. The live preview runs in Solid.

## Use an item in your app

1. Select React or Solid on the item's page and open **Install**. Copy the prompt into your coding agent, or open the item's Markdown for the ordered list of registry dependencies.
2. For a manual install, follow the [shared setup](http://localhost:5173/llms.txt). Install the listed npm packages, then copy each registry file's `content` to its `target`. Map `@/` to `src/` in your bundler and TypeScript configuration.
3. Import `src/styles/sodium.css` once before your app styles. Import the component from `@/components/ui/<name>`. The **Code** panel has a complete example with sample data and callbacks. When copying an example, also install any other Sodium components it imports.

For example, a Deal Pipeline install includes its button, input, shared helpers, and theme. Its Markdown lists the files to fetch in dependency order. [React install guide](http://localhost:5173/r/react/deal-pipeline.md) · [Solid install guide](http://localhost:5173/r/solid/deal-pipeline.md).

## Contribute

| What you’re changing                               | Where to work                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Component or block implementation                  | [React source](registry/react/ui/) · [Solid source](registry/solid/ui/)                                                           |
| Shared styles, tokens, or logic                    | [Component CSS](registry/shared/ui/) · [Theme](registry/shared/styles/theme.css) · [Shared helpers](registry/shared/lib/)         |
| Runnable example or variant                        | [React examples](registry/react/examples/) · [Solid examples](registry/solid/examples/) · [Variant catalog](registry/variants.ts) |
| Install files, dependencies, or component API docs | [Registry manifest](registry/registry.ts) · [Markdown generator](registry/agent-docs.ts)                                          |
| Interactive docs                                   | [Site](site/) · [Playgrounds](site/playgrounds.tsx)                                                                               |

Keep the React and Solid APIs and examples aligned. A block’s example supplies its live playground. Each framework wrapper imports a relative stylesheet that the registry installs next to it. See the [contribution instructions](AGENTS.md) and [design and motion spec](DESIGN.md).

```sh
pnpm lint  # oxlint: type-aware lint + TypeScript type check (`pnpm typecheck` for types only)
pnpm test:registry
pnpm build
pnpm parity deal-pipeline  # replace with the item you changed, or omit for the full suite
```

The parity suite compares rendered markup, agent snapshots, and screenshots in Chromium. Set `CHROME_PATH` to the browser executable if it is outside `/usr/bin/chromium`. For docs interactions or animation changes, run `pnpm test:playgrounds` or `pnpm test:motion`. To inspect live actions and motion frame by frame, see [Sodium MCP](public/sodium-mcp.md).

`pnpm registry` regenerates the local registry and agent docs. For production, `pnpm build` writes the site to `dist/` with registry dependencies and docs pointing to `https://sodium-ui.dev`. Set `SITE_URL` to build for another origin.

The shadcn catalogs are served at `/r/react/registry.json` and `/r/solid/registry.json`. After deployment, check the public React catalog with `pnpm dlx shadcn@latest list https://sodium-ui.dev/r/react/registry.json`.

## License

Sodium’s blocks, components, examples, and styles use the [MIT License](LICENSE). The shared theme carries the notice into copy-in installations. The ui-sdk packages use Apache-2.0.
