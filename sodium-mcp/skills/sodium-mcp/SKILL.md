---
name: sodium-mcp
description: Refine UI interactions and motion with the Sodium MCP tools (sodium_*). Use when building or reviewing animations, transitions, hover and press feedback, dialogs, layout at mobile widths, reduced motion or error states in a running web app, or when looking for a Sodium component to install.
---

# Building motion UI with Sodium MCP

Work in short loops against the running app: look, set up state, record one interaction, read the report, edit, record again and compare.

1. **Open** the development URL with `sodium_open`. Set `width`/`height` for mobile (390×844), `theme`, and `reduced_motion` as needed. The opening response lists browser tools for role/name lookup, physical input, motion, focus and CSS. Check `capabilities.uiSdk` for bridge methods and the returned refs for supported actions. For example, use an offered `setValue` to open a panel, then record a physical pointer path over its triggers. Plain pages return an accessibility tree.
2. **Look** with `sodium_inspect`: one screenshot plus a layout audit (overflow, clipping, overlapping controls, mid-word breaks, grid holes, scaled-down content). Crop with `region` to a component.
3. **Find** controls with `sodium_query` (`role` + `name`, or `text` on bridge pages). Pass a unique match's `target` straight to a capture. Any `target` may be a plain string: a live ref such as `"c4"` or a CSS selector.
4. **Set up state** without recording with `sodium_act` (bridge steps such as `{"ref":"Rename project","action":"setOpen","args":[true]}`), so the capture shows only the interaction you care about.
5. **Record** with `sodium_capture`: one `action` (hover, click with `hold_ms`, key, type, drag, scroll, path, act, or a `sequence`), a `region` to crop, `watch`/`watches` for parts that mount later, `accessibility: true` for focus and ARIA state. Read `findings` first, then `animations`, `elementTracks` and `visualMotion`. Use `sodium_frame` for any frame at full resolution.
6. **Compare** iterations: capture with the same inputs and `save_as` before and after an edit (or with `reduced_motion` on and off), then `sodium_compare`.
7. **Break things** on purpose: `sodium_network` blocks requests or goes offline; `sodium_open` with `fresh: false` reloads keeping storage; `sodium_evaluate` reads the URL, storage or clipboard.

Check every result's `console` field: it reports page errors and warnings since the previous call.

What to check before calling motion done: the hit target doesn't move on hover, feedback starts within about 100 ms of input, exits finish (no `unfinishedAnimations`, no ghosting), nothing overlaps mid-transition, focus lands and returns sensibly, layout holds at 390 px, and reduced motion removes spatial movement while keeping state changes visible.

## Sodium components

`sodium_components` searches Sodium's registry (`query`) or describes one item (`name`, `framework: "solid" | "react"`): its bridge actions, dependencies, files and docs. Install with the shadcn CLI from the item's `url`. After installing, open the page and call `sodium_components` with `check: true` to confirm each component's live bridge exposes the actions the registry promises.
