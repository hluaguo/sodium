# Working on Sodium

The public registry provides unstyled TypeScript primitives and React 19 and Solid 2 components, blocks and templates built on UI SDK. Run `pnpm lint && pnpm test:registry && pnpm parity -g <name>` from this folder.

## Solid 2, not React, not Solid 1

- `omit`/`merge`, `onSettled`, two-argument `createEffect(compute, apply)`, `<Loading>`/`<Errored>`, context value is the provider. See `node_modules/solid-js/CHEATSHEET.md`.
- `import type { JSX } from "@solidjs/web"`. Lowercase attributes (`readonly`), `class` arrays/objects, no `classList`.
- Never destructure props or read props/signals in a component body; `STRICT_READ_UNTRACKED` is a real bug.

## ui-sdk

- Docs: `node_modules/@ui-sdk/{solid,react}/docs/llms.txt`, then `docs/components/<name>.md`.
- Parts are unstyled with `data-slot` and state attributes; Sodium CSS targets them in `@layer sodium`.
- Parts without a root element (Select) need a wrapping `<div>` in grid/flex layouts.

## Framework wrappers

- `registry/react/ui/` is React 19 with `@ui-sdk/react`; `registry/solid/ui/` is Solid 2 with `@ui-sdk/solid`. Keep exports, variants, sizes and state attributes aligned.
- Both import the same `<name>.css` from `registry/shared/ui/`; never fork styles by framework. Tokens live in `registry/shared/styles/`, framework-free helpers in `registry/shared/lib/`.

## Look and motion

Read [DESIGN.md](./DESIGN.md) before UI work, including changes to the docs site. Review the result against “Less label, more” with pointer, keyboard and touch.

- Monochrome; color only for meaning (danger, success, warning). Neutral glow, sheen and aurora only in `category: "Motion"` showcases.
- 4px grid, Geist / Geist Mono, concentric 8–24px radii, 1.5px SVG strokes.
- CSS-only motion with `--sd-ease`, `--sd-spring*`, `data-starting-style`/`data-ending-style` and `sibling-index()` staggers. Hover never shifts layout or click targets. Reduced motion keeps only a 150ms opacity fade.
- No boxes inside boxes or badge clutter. Reveal secondary controls by intent, keeping keyboard and agent-bridge access.
- Verify alignment, wrapping and frame-by-frame motion in a real browser, with Sodium MCP on `pnpm dev` when available (`sodium_open`, `sodium_act`, `sodium_capture`, `sodium_frame`, `sodium_compare`).

## Adding items

- **Primitive:** keep the mechanism in `registry/shared/lib/`. Register it with `primitive()` in `registry/definitions/foundation.ts`, add `registry/shared/examples/<name>.ts` and describe the API in `registry/primitive-notes.ts`. Keep the visual treatment in the component.
- **Component:** `registry/{solid,react}/ui/<name>.tsx` plus `registry/shared/ui/<name>.css` wrapping ui-sdk parts (`variant`/`size` as `data-*`); an entry in `registry/definitions/` with `agent.actions` from a real `sodiumAgent.snapshot()`; matching `registry/{solid,react}/examples/<name>.tsx` (`usageReact` for framework-specific snippets).
- **Composed sections:** use `section()` for blocks with playground controls. Use `showcase()` for a wide demo with an explicit `layer`, direct dependencies, features and agent steps verified through the bridge. Application data and callbacks go in the public API, fixtures in examples. Reusable effects use `category: "Motion"` and `layer: "component"`.
- **Grouping:** list every public item once under its layer in [groups.ts](./registry/groups.ts). Use `itemHref` in links. Add old page paths in [redirects.ts](../site/lib/redirects.ts) when moving a page.
- **Variant:** `registry/{solid,react}/variants/<component>/<variant>.tsx` with identical behavior, listed in display order in `registry/variants.ts`. Every control needs a label unique on the page.
- Read [docs/layering.md](../docs/layering.md) before adding or moving items. Primitives own a small unstyled mechanism. Components style reusable elements and expose props and variants. Build each block from multiple components for one complete section. Templates coordinate sections across a full page or multi-page workflow. Keep names, install targets and existing demo links working.

## Registry compiler

- Keep item dependencies minimal. The compiler discovers example and variant imports separately. Test a consumer with `pnpm test:install <name>`.
- Register control playground steps in `registry/scenarios.ts` and showcase steps in the showcase definition. Map delegated actions in `registry/agents.ts` from a real snapshot. Distinguish controls supplied by the example from those the item renders.
- Use `itemHref` and `resourcesFor` in consumers. Keep the site catalog projection small. Detailed API docs and framework sources load separately.
