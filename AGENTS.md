# Working on Sodium

This repo is a Solid 2 component library on ui-sdk. Read these before changing code.

## Solid 2, not React, not Solid 1
- `solid-js` 2.x: `omit`/`merge` (not splitProps/mergeProps), `onSettled` (not onMount), two-argument `createEffect(compute, apply)`, `<Loading>`/`<Errored>`, context value is the provider. See `node_modules/solid-js/CHEATSHEET.md`.
- JSX types come from `@solidjs/web` (`import type { JSX } from "@solidjs/web"`). Lowercase HTML attributes (`readonly`), `class` with array/object forms, no `classList`.
- Never destructure props. Don't read props or signals in a component body; the dev warning `STRICT_READ_UNTRACKED` means a real bug.

## ui-sdk
- Docs for the installed version: `node_modules/@ui-sdk/solid/docs/llms.txt`, then `docs/components/<name>.md`.
- Components are unstyled parts with `data-slot` and state attributes. Sodium's CSS targets those, inside `@layer sodium`.
- Some parts (Select) render no root element: wrap them in a `<div>` when laying out in grid/flex.

## Look and motion
- Monochrome. Color only where it means something (danger, success, warning). No brand hue in tokens.
- Components animate with CSS alone: `--sd-spring` / `--sd-spring-soft` (`linear()` springs), `data-starting-style` / `data-ending-style` for popups, `sibling-index()` for staggers. Prefer transform, opacity and filter.
- Every duration goes through a `--sd-duration*` token so reduced motion zeroes it.
- The docs site follows bencho.dev: soft gray tiles (`--stage`), a framed stage with an inspector on component pages, live demos instead of screenshots.

## Adding a component
1. `registry/ui/<name>.tsx` + `<name>.css` (wrap ui-sdk parts; add `variant`/`size` as `data-*` attributes; import the CSS file).
2. Add the item to `registry/registry.ts`. Get `agent.actions` from a real `sodiumAgent.snapshot()` in the browser, not from guesses.
3. `registry/examples/<name>.tsx` exporting `Example`, importing from `@/components/ui/<name>`.
4. A playground in `site/playgrounds.tsx` whose `steps` succeed when run in the Agent panel.
5. `pnpm typecheck && pnpm build`.

## Docs site
- Wrap docs chrome in `data-agent-hidden` so the agent bridge only sees demos.
- Site CSS is unlayered and beats component styles: scope element selectors (`h2:not([data-slot])`).
