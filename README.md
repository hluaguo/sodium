# Sodium

Agent-first UI components for **Solid 2**, built on **[ui-sdk](https://ui-sdk.dev)**.

- **Copy-in source.** Components are files you own (`src/components/ui/*.tsx` + `.css`), installed by an agent or by hand. Not an npm package.
- **Fast.** Solid 2's fine-grained updates and zero-runtime styling: plain CSS on `data-slot` and state attributes, themed with `--sd-*` tokens, inside `@layer sodium` so your CSS always wins.
- **Agent-first.** Agents *install* components from `/llms.txt`, `/r/<name>.md` and `/r/<name>.json` (shadcn registry schema) with a per-component Copy prompt, then *operate* them at runtime through ui-sdk's agent bridge (`snapshot`, `act`, `query`, WebMCP).

## Develop

```bash
pnpm install
pnpm dev        # builds the registry, then starts the docs site on :5173
pnpm build      # SITE_URL=https://your.domain pnpm build for absolute URLs in prompts
pnpm typecheck
```

## Layout

| Path | What |
| --- | --- |
| `registry/registry.ts` | Source of truth: every item's files, props, styling hooks, agent actions, playground controls. |
| `registry/ui/` | The components. Each wraps ui-sdk parts and imports its own CSS. |
| `registry/styles/theme.css` | Design tokens, light and dark. Installed as `src/styles/sodium.css`. |
| `registry/examples/` | One example per component, shown with its code on the docs page. |
| `registry/agent-docs.ts` | Generates Copy prompts, Markdown docs and llms.txt from the registry. |
| `scripts/build-registry.ts` | Writes `public/r/*.json`, `public/r/*.md`, `public/llms.txt`, `public/llms-full.txt`. |
| `site/` | The docs site (Solid 2 + Vite): tunable playgrounds, live agent panel, guides. |

## License

MIT. Behavior by ui-sdk (Apache-2.0).
