# Sodium

Agent-first UI components for **React 19 and Solid 2**, built on **[ui-sdk](https://ui-sdk.dev)**.

- **Copy-in source.** Components are files you own (`src/components/ui/*.tsx` + `.css`), installed by an agent or by hand. Not an npm package.
- **One design.** Thin, framework-native wrappers over ui-sdk share the same zero-runtime styling: plain CSS on `data-slot` and state attributes, themed with `--sd-*` tokens, inside `@layer sodium` so your CSS always wins.
- **Agent-first.** Agents *install* components from `/llms.txt`, `/r/<framework>/<name>.md` and `/r/<framework>/<name>.json` (shadcn registry schema) with a per-component Copy prompt, then *operate* them at runtime through ui-sdk's agent bridge (`snapshot`, `act`, `query`, WebMCP).

Choose `react` or `solid` in the docs to see the matching code, source, installation prompt, and Markdown. Live examples, playgrounds, and the gallery use the same Solid 2 preview regardless of that choice; the parity suite independently verifies that React and Solid render and behave alike. Changing the code framework never resets a running demo. The code panel sits below the always-visible preview and groups framework selection, copy actions, and documentation links. The snippet is collapsed by default and can be expanded independently of the live preview.

## Application blocks and motion effects

The **Blocks & Motion** catalog at `/blocks` includes 58 complete MIT-licensed application compositions and reusable presentation effects in both frameworks:

| Area | Blocks |
| --- | --- |
| CRM & Sales | Deal Pipeline, Customer Directory |
| Productivity | Meeting Planner, Project Board, Inbox Triage, Availability Grid, Document Processing Desk, Command Palette, Changelog Feed |
| AI & Agents | Research Workbench, Artifact Review, Agent Composer, Execution Inspector, Approval Inbox |
| Developer Tools | Agent Workspace, Workflow Editor, API Keys, Status Page, Shortcut Cheatsheet |
| Account | Sign In, Account Settings |
| Administration | Setup Checklist, Permission Matrix, Team Members, Audit Log |
| Data & Analytics | Activity Heatmap, Metric Explorer, Evaluation Dashboard, Usage Dashboard |
| Commerce | Product Configurator, Order Tracker, Usage Slider Calculator |
| Travel | Trip Itinerary, Place Explorer |
| Finance | Reconciliation Desk, Subscription Plans |
| Learning | Study Session |
| Media | Media Queue |
| Motion & Presentation | Dynamic Island, Morph Bar, Cursor Spotlight, Spatial Gallery, Brand Kit, Tilt Card, Morph Card, Flip Card, Tactile Carousel, Scroll Reveal, Scroll Scene, Kinetic Headline, Rolling Text, Text Scramble, Text Morph, Marquee, Image Compare, Scroll Progress, Bento Showcase, Interactive Accordion Gallery |

Each composition accepts data and callbacks, shares Sodium’s theme and compositor-only CSS motion, and has a complete interactive example and tested agent actions. The dedicated effects support bounded scroll timelines, 3D depth, and masked typography with accessible controls and reduced-motion fallbacks. Browse live or switch to the searchable compact index. Open any block's page to switch framework, copy the code or installation prompt, or download its public JSON and Markdown entries. The public registry and agent docs include every component and block.

## Sodium MCP

Connect a coding agent to a development page with Browser Use. Inspect live ui-sdk refs and actions, capture pointer, keyboard and scroll interactions, then review timestamped frames alongside focus, component state and animation timing. [Setup and example capture](public/sodium-mcp.md).

## Develop

```bash
pnpm install
pnpm dev        # builds the registry, then starts the docs site on :5173
pnpm build      # SITE_URL=https://your.domain pnpm build for absolute URLs in prompts
pnpm typecheck
pnpm test:registry # validates both generated registries
pnpm test:playgrounds # verifies live previews stay unchanged when switching code frameworks
pnpm test:motion # samples normal/reduced-motion frames in Chromium
pnpm parity     # compares React and Solid examples in Chromium (CHROME_PATH optional)
```

## Layout

| Path | What |
| --- | --- |
| `registry/registry.ts` | Source of truth: every item's files, props, styling hooks, agent actions, playground controls. |
| `registry/shared/ui/` | One stylesheet per component, shared by both frameworks. |
| `registry/solid/ui/` | Solid 2 component implementations. |
| `registry/react/ui/` | React components with the same parts and styling hooks. |
| `registry/shared/styles/theme.css` | Design tokens, light and dark. Installed as `src/styles/sodium.css`. |
| `registry/solid/examples/`, `registry/react/examples/` | Matching examples; Solid renders the canonical live preview, and the code switch selects the displayed source. |
| `registry/agent-docs.ts` | Generates Copy prompts, Markdown docs and llms.txt from the registry. |
| `scripts/build-registry.ts` | Writes `public/r/{react,solid}/*.json`, `*.md`, the per-framework indexes and `public/llms*.txt`. |
| `tests/playgrounds/` | Ensures code-framework changes preserve the live preview, inspector and agent state. |
| `tests/parity/` | Compares the rendered DOM, agent snapshots and screenshots of the two framework implementations. |
| `bench/` | Independent React and Solid render and agent benchmarks. |
| `site/` | The docs site (Solid 2 + Vite): tunable playgrounds, live agent panel, guides. |

Both framework implementations import their own relative `./<name>.css` just as installed consumers do. The shared Vite resolver maps those imports to `registry/shared/ui/`; the registry generator delivers that same CSS alongside each installed component. Public `/r/{react,solid}` endpoints and `src/components/ui/` installation targets stay unchanged.

## License

This repository is MIT-licensed. Behavior by ui-sdk (Apache-2.0).
