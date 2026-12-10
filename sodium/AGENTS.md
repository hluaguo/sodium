# Working on Sodium

This is the public Sodium registry: React 19 and Solid 2 components, application blocks and motion effects on ui-sdk. It is developed in the `sodium/` folder of the public monorepo (next to the docs site and `sodium-mcp/`). Never import from the site. Run this folder's checks from inside it. Read these before changing code.

## Solid code: Solid 2, not React, not Solid 1

- `solid-js` 2.x: `omit`/`merge` (not splitProps/mergeProps), `onSettled` (not onMount), two-argument `createEffect(compute, apply)`, `<Loading>`/`<Errored>`, context value is the provider. See `node_modules/solid-js/CHEATSHEET.md`.
- JSX types come from `@solidjs/web` (`import type { JSX } from "@solidjs/web"`). Lowercase HTML attributes (`readonly`), `class` with array/object forms, no `classList`.
- Never destructure props. Don't read props or signals in a component body; the dev warning `STRICT_READ_UNTRACKED` means a real bug.

## ui-sdk

- Docs for the installed version: `node_modules/@ui-sdk/solid/docs/llms.txt` or `node_modules/@ui-sdk/react/docs/llms.txt`, then the matching `docs/components/<name>.md`.
- Components are unstyled parts with `data-slot` and state attributes. Sodium's CSS targets those, inside `@layer sodium`.
- Some parts (Select) render no root element: wrap them in a `<div>` when laying out in grid/flex.

## Checks

- Oxc does linting and type checking: `pnpm lint` runs oxlint with type-aware rules plus TypeScript diagnostics (via tsgolint), `pnpm typecheck` reports types only, `pnpm lint:fix` applies safe fixes. Rules live in `.oxlintrc.json`.
- Type checking follows the nearest `tsconfig.json`: the root one for Solid, scripts and tests; `registry/react`, `bench/react` and `tests/parity/react` have their own that extend `tsconfig.react.json`. New top-level folders must be added to a tsconfig `include`.

## Framework wrappers

- `registry/react/ui/` uses native React 19 TSX, client components, and `@ui-sdk/react` parts. `registry/solid/ui/` uses native Solid 2 TSX and `@ui-sdk/solid` parts. Keep public exports, variants, sizes and state attributes aligned.
- Both wrappers import the same relative `<name>.css`; the repository resolves both frameworks’ stylesheet imports to `registry/shared/ui/`, and the registry copies the shared CSS alongside each installed wrapper. Do not fork styles by framework.
- Keep shared tokens in `registry/shared/styles/` and pure, framework-independent utilities in `registry/shared/lib/`.
- All primitives, application blocks, theme, and agent docs belong in the public MIT registry.

## Look and motion

- Follow [DESIGN.md](./DESIGN.md) for all component, token, motion, and docs-site work.
- Monochrome (`#181818` / `#6A6A6A` light baseline). Color only where it means something (danger, success, warning). No brand hue, no decorative gradients, no shine sweeps, no glows, no `filter: blur()` animations. The one exception is neutral (achromatic, calm but clearly visible) glow, sheen and aurora effects in `category: "Motion"` showcases; see DESIGN.md.
- Strict 4px spacing grid (`0.25rem` multiples), `Geist` / `Geist Mono` typography, concentric `8px`–`24px` radii, and uniform `1.5px` SVG stroke width.
- Components animate with CSS alone: `--sd-ease` (`cubic-bezier(0.32, 0.72, 0, 1)`) and calibrated `--sd-spring` / `--sd-spring-soft`, `data-starting-style` / `data-ending-style` for popups, `sibling-index()` with `25ms` staggers. Animate `transform` and `opacity` only; hovering must never shift layout or click targets.
- Every duration goes through a `--sd-duration*` token. Under `prefers-reduced-motion: reduce`, remove movement/scaling and keep a `150ms` opacity fade.
- No boxes inside boxes and no explanatory badge clutter. Show secondary controls by intent (hover/focus/active) while keeping full keyboard and agent-bridge accessibility.
- Verify rendered alignment, wrapping, overlap, and frame-by-frame motion in a real browser.
- When Sodium MCP is available, use it for UI and motion refinements: run the docs site (`pnpm dev` at the monorepo root serves this folder's components), open the page with `sodium_open`, find controls with `sodium_query`, set up ui-sdk state cheaply with `sodium_act`, record representative interactions with `sodium_capture`, inspect individual frames with `sodium_frame`, and compare named before/after captures with `sodium_compare`. Check hit-target stability, accessible state, mobile sizing and reduced motion. See the `sodium-mcp` README.

## Composition layers

Classify installable behavior in the registry by what the consumer reuses. A primitive owns one headless behavior, a component owns a reusable control or effect, a block composes a task, and a template composes blocks into a complete page. Theme files support every layer. A private helper becomes a public primitive when consumers can use it independently. Keep existing registry names, install targets and demo routes when classifying an item.

## Adding a component

1. `registry/solid/ui/<name>.tsx`, `registry/react/ui/<name>.tsx` and `registry/shared/ui/<name>.css` (wrap matching ui-sdk parts; add `variant`/`size` as `data-*` attributes; import the shared CSS file).
2. Add the item to `registry/registry.ts`. Get `agent.actions` from a real `sodiumAgent.snapshot()` in the browser, not from guesses.
3. `registry/solid/examples/<name>.tsx` and `registry/react/examples/<name>.tsx`, each exporting `Example` and importing from `@/components/ui/<name>`. Keep example content and behavior aligned; use `usageReact` for framework-specific snippets.
4. Run parity tests to check both implementations. The canonical Solid playground for the docs page is added in the docs site (`site/playgrounds.tsx` at the monorepo root), with its steps verified through the agent bridge.
5. `pnpm lint && pnpm test:registry && pnpm parity <name>` (run `pnpm parity` for all components).

## Adding a block or motion effect

1. Use the same framework, CSS and example directories as a component. Keep application data and callbacks in the public API and put demo fixtures in the examples. See the [Deal Pipeline example](registry/solid/examples/deal-pipeline.tsx).
2. Register the item with `freeBlock` in `registry/registry.ts`. List the Sodium components it uses in `registryDependencies` and its shared helper files in `helpers`. Set `category: "Motion"` for a presentation effect and `layer: "component"` for a reusable effect with a block showcase.
3. Set the catalog group, features and agent steps in `block`. Verify those steps against the Solid example through the agent bridge. The docs site's catalog and detail page both load that example automatically.
4. Run the component checks above with the block's registry name.

## Adding a variant

A variant is another complete way to use a component, shown live under "Variants" on its page and listed in its Markdown docs.

1. `registry/solid/variants/<component>/<variant>.tsx` and `registry/react/variants/<component>/<variant>.tsx`, each exporting `Example` and importing from `@/components/ui/<name>`, with the same markup and behavior.
2. Add `"<variant>": "Title"` under the component in `registry/variants.ts`, in display order.
3. Give every control in it a label that's unique on the page, so agent steps can name it.
4. `pnpm parity <component>` checks the component and all its variants.
