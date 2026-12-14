---
name: sodium-mcp
description: Use Sodium MCP to record browser input, inspect layout and focus, compare motion frame by frame, or look up and verify Sodium registry components. Use for live Chromium evidence or a specific Sodium lookup.
---

# Inspect a running app with Sodium MCP

For a component lookup, skip the browser and start with the registry below. For live inspection, use the connected `sodium_*` tools. If they are unavailable, point to the [connection guide](https://sodium-ui.dev/docs/mcp#connect) and identify which checks still need a browser.

## Reproduce one interaction

1. Open the supplied URL with `sodium_open`. Match the reported viewport, theme and motion preference. Check `capabilities.uiSdk` before using bridge actions. Plain pages support physical input and role lookup.
2. Use `sodium_inspect` for layout and a screenshot. Check a finding against the visible task before treating it as a defect. For an ambiguous `sodium_query` result, narrow the role and accessible name with `exact: true` or a CSS `scope`. Pass the unique match’s `target` to the capture.
3. Prepare the starting state with a supported `sodium_act` step if available. Record the actual input with `sodium_capture`. Use a sequence for interactions such as opening a dialog and pressing Escape. Set `accessibility: true` for focus and ARIA state. Keep portaled overlays inside the recording by omitting a tight crop.

For example, on [Slat Reveal](https://sodium-ui.dev/blocks/slat-reveal), capture the artwork along with the button.

```json
{
  "action": { "kind": "click", "target": { "by": "role", "role": "button", "name": "Swap image" } },
  "frames": 9,
  "save_as": "default"
}
```

## Inspect across screen sizes

If `sodium_inspect` supports `viewports`, prepare the page once and pass `{"viewports":[360,768,1280],"save_as":"layout"}`. Use `region` for one subtree and `full_region: true` for a tall example. Check each size for findings and errors. Read the full-resolution image for a successful size with `sodium_frame`, passing its `frameIndex` as `index`. Resizing can trigger app state changes. Reopen from the same initial state when that matters.

## Compare the evidence

- Check `findings`, console reports and the timing of visible changes. Use `watches` for specific elements. Inspect a moment between thumbnails with `sodium_frame` using `source: "recording"` and a recording index.
- Reopen the same starting state, change one variable and repeat the input under a different `save_as` name. For the example, set `reduced_motion: true`, save as `reduced` and call `sodium_compare` with `{"baseline":"default","candidate":"reduced"}`. Compare elapsed times and final states. Reusing the baseline name overwrites it.
- Report the input, viewport, relevant timestamps and observed effect. For hover, check whether the hit target moves. For overlays, check focus return and completed exits. For reduced motion, check that the intended result survives without spatial movement.
- When testing a failed request, scope `sodium_network` to the relevant route and restore the network rules afterward. Reload with `fresh: false` to retain the current context.

## Find a Sodium component

Search `sodium_components` by `query`, then request `name` and the project’s `framework` (`react` or `solid`). Inspect the returned docs, dependencies and demo. For requested installs, follow the [framework and theme instructions](https://sodium-ui.dev/llms.txt). The shadcn CLI path applies to configured React projects with plain CSS.

When the tool lists `source`, read the relevant file or example directly. Try `{"name":"button","framework":"react","source":"variant/with-icon"}`, `source: "example"` or a filename from `files`. Use `start_line` and `lines` to narrow the excerpt. Continue from `nextLine` when needed. An example's `preview` opens the same demo in the browser.

When the tool lists `layer` and `uses`, combine them to find compositions. For example, `{"layer":"template","uses":"histogram"}` finds pages using a histogram, including through nested blocks. For a new project, pass a selection such as `{"starter":["dialog","button/with-icon"],"framework":"react","tokens":"css"}` if supported. Share the returned link. Its `installOrder` includes the examples’ extra dependencies. A downloaded project can expose the local bridge with `npm run dev:agent`.

On a page exposing the bridge, use `check: true` to compare live actions with the registry. For a composition, add its name as `composition` and a unique CSS `scope`. This checks the exposed contract. Exercise the actual interaction separately.
