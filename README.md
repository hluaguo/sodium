# Sodium

Agent-first UI components for **React 19 and Solid 2**, built on **[ui-sdk](https://ui-sdk.dev)**.

- **Copy-in source.** Components are files you own (`src/components/ui/*.tsx` + `.css`), installed by an agent or by hand. Not an npm package.
- **One design.** Thin, framework-native wrappers over ui-sdk share the same zero-runtime styling: plain CSS on `data-slot` and state attributes, themed with `--sd-*` tokens, inside `@layer sodium` so your CSS always wins.
- **Agent-first.** Agents *install* components from `/llms.txt`, `/r/<framework>/<name>.md` and `/r/<framework>/<name>.json` (shadcn registry schema) with a per-component Copy prompt, then *operate* them at runtime through ui-sdk's agent bridge (`snapshot`, `act`, `query`, WebMCP).

## Business model: free primitives and blocks, separate premium library

Sodium follows a freemium, annual-subscription and lifetime-license model. The free library earns adoption and trust; the paid library saves users time building complete interfaces. The differentiator is that both humans and AI agents can operate those interfaces, in React or Solid.

| Plan | Proposed price | Includes |
| --- | --- | --- |
| Free | €0, forever | Every MIT-licensed primitive and free block, theme, live playground, public registry, installation prompt and runtime agent bridge. |
| Pro | €99/year | Full source of all premium blocks in both frameworks, authenticated registry and MCP distribution, and new premium releases while subscribed. |
| Forever | €149 once | Pro's premium library and future library releases, with no annual renewal. |

The proposed pricing is shown at `/pricing`. Paid features are not available or for sale yet. A possible founding offer is €79 for the first Pro year or €129 for Forever. Review pricing and long-term support costs before launch; a lifetime pass is an upfront sale, not recurring revenue.

### Product and growth strategy

- **Free acquisition:** keep the entire public component and block library, including its agent runtime and AI installation workflow, free in both frameworks. Grow through GitHub, useful demo videos, public examples and developer communities.
- **Premium conversion:** sell complete, customizable workflows built from the free primitives: authentication, onboarding, settings, billing, dashboards, data tables and other application patterns. Let customers experience live demos before purchasing. Sell time saved, not access to accessibility or basic controls.
- **Agent-native delivery:** a premium, authenticated MCP endpoint should let AI coding tools discover and install the paid blocks. Public agent docs and installation paths stay open, and installed components work without contacting Sodium.
- **Retention:** release new useful blocks and maintain framework parity, accessible keyboard interactions, agent actions, and shared styles. Measure free registry adoption, paid conversion, renewals, refunds, and support costs.
- **Lean roadmap:** prioritize a substantial premium block catalog before extra products such as a visual composition workspace. Do not promise unlimited hosted services with a lifetime license.

### Licensing and delivery boundaries

The free primitives, free blocks, theme, public registry, and agent integration remain MIT-licensed. The proposed premium license permits unlimited personal and commercial projects (including client work), but prohibits repackaging premium source as a competing library or standalone kit. Customers keep the right to use files acquired during their subscription after it ends. Review the final commercial terms before selling.

Keep all premium source outside the public MIT repository and public Vite build. In the private block workspace, use the same structure: shared CSS and pure logic in `registry/shared/blocks/`, native rendering in `registry/{react,solid}/blocks/`. A separate, server-side authenticated registry must check the user's entitlement on each premium source request; the public registry and llms files must never contain premium source. Live public demos should expose only what is necessary to demonstrate behavior, not the original premium TSX or CSS source files.

Before enabling checkout, build a useful initial catalog (for example 15–30 finished blocks), validate React/Solid parity and agent flows, establish the commercial license, and implement identity, verified payment webhooks, entitlement checks, premium delivery and refunds/renewals. Keep checkout disabled until the product and delivery path are ready.

Choose `react` or `solid` in the docs to see the matching code, source, installation prompt, and Markdown. Live examples, playgrounds, and the gallery use the same Solid 2 preview regardless of that choice; the parity suite independently verifies that React and Solid render and behave alike. Changing the code framework never resets a running demo. The code panel sits below the always-visible preview and groups framework selection, copy actions, and documentation links. The snippet is collapsed by default and can be expanded independently of the live preview.

## Free application blocks and motion effects

The **Blocks & Motion** catalog at `/blocks` includes 26 complete MIT-licensed application compositions and reusable presentation effects in both frameworks:

| Area | Free blocks |
| --- | --- |
| CRM & Sales | Deal Pipeline, Customer Directory |
| Productivity | Meeting Planner, Project Board, Inbox Triage, Availability Grid |
| AI & Agents | Research Workbench, Artifact Review |
| Visual & Motion | Spatial Gallery, Brand Kit |
| Data & Analytics | Activity Heatmap, Metric Explorer |
| Commerce | Product Configurator, Order Tracker |
| Travel | Trip Itinerary, Place Explorer |
| Finance | Reconciliation Desk, Subscription Plans |
| Learning | Study Session |
| Media | Media Queue |
| Administration | Setup Checklist, Permission Matrix |
| Motion & Presentation | Depth Stack, Scroll Reveal, Scroll Scene, Kinetic Headline |

Each composition accepts data and callbacks, shares Sodium’s theme and compositor-only CSS motion, and has a complete interactive example and tested agent actions. The dedicated effects support bounded scroll timelines, 3D depth, and masked typography with accessible controls and reduced-motion fallbacks. Browse live or switch to the searchable compact index. Open any block's page to switch framework, copy the code or installation prompt, or download its public JSON and Markdown entries. The public registry and agent docs include every free block.

## Wave 3 — premium block workspace

Eight separate premium block previews are available under the Premium previews filter at `/blocks`: Agent composer, Execution inspector, Agent workspace, Approval inbox, Evaluation dashboard, Document processing desk, Usage dashboard, and Workflow editor.

The **local private workspace** lives at `premium/`. It is deliberately Git-ignored and rejected by the public Vite development server. Move or back up that directory to a private repository before sharing this checkout; it must never be committed to the MIT repository. For the separate premium library, the public catalog contains only metadata and rendered preview images, not the premium TSX, CSS, demo bundle, or copy prompts. Free blocks have fully interactive, installable public source.

With the private workspace present:

```bash
pnpm blocks:dev        # Solid 2 interactive preview, localhost:5180
pnpm blocks:dev:react  # React 19 interactive preview, localhost:5180
pnpm blocks:typecheck
pnpm blocks:test       # both builds, actual agent workflows, default/active parity and mobile checks
pnpm blocks:export     # internal copy-in packages in premium/dist/export/{react,solid}
pnpm blocks:build && node premium/test.mjs --previews # regenerate public preview images
```

Private exports include source, shared CSS and logic, transitive free component dependencies, verified agent capabilities and install instructions. The demos use fictional fixture data; callback props are the integration points for real services. No external agent operations or payments run by default. Checkout, commercial license, authentication and entitlement-checked server delivery are not launched.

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

This public repository is MIT-licensed. Behavior by ui-sdk (Apache-2.0). Future premium blocks will be distributed separately under their own commercial license.
