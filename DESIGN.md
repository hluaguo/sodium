# Sodium Design & Motion Spec

This file adopts the Frontend Interface Design Spec and Interface Continuity Animation Spec for Sodium's public primitives, shared stylesheets, and docs site.

## 1. Layout and Information Hierarchy
- **No boxes inside boxes.** No nested cards, no extra borders, and no superfluous dividers. Separate levels of content with alignment and whitespace.
- **No taglines, subtitles, secondary labels, or explanatory clutter.** Keep copy concise and functional; do not add badges, slogans, or helper chrome that explains the interface.
- **Show controls by intent.** Hide secondary action controls (inline edit icons, token remove buttons, copy buttons, close affordances where appropriate) until hover, focus, or active work in that region, while preserving full keyboard and agent-bridge accessibility.

## 2. Visuals, Color, and Whitespace
- **Minimal monochrome baseline.** Neutral black, white, and gray across 90%+ of the surface area. Semantic color appears only where it communicates meaning (`--sd-danger`, `--sd-success`, `--sd-warning`).
- **No decorative gradients, saturated fills, neon glows, specular shine sweeps, or complex multi-layer shadows.**
- **Contrast through weight and lightness.** Headings are bolder and darker (`#181818` / `oklch(0.209 0 0)` in light mode); secondary text is lighter and paler (`#6A6A6A` / `oklch(0.524 0 0)`).
- **Generous whitespace.** Prefer open space over dense borders and crowded layouts.

## 3. Typography, 4px Grid, Radii, and Icons
- **Typeface:** `Geist` (`--sd-font`) for UI copy and `Geist Mono` (`--sd-font-mono`) for code, shortcuts, and tabular values.
- **Scale & weight:** Section headings 18px+ (`600`–`700`); body text 14px–16px (`400`–`500`).
- **Strict 4px spacing grid:** Every spacing value (`padding`, `margin`, `gap`, offsets, control dimensions) is a whole multiple of `4px` (`0.25rem`). No off-grid fractions such as `6px`, `10px`, `14px`, or arbitrary decimals (`0.65rem`, `0.7rem`, `0.85rem`).
- **Concentric corner radius (8px–40px):**
  - `--sd-radius-sm`: `0.5rem` (8px) — compact buttons, tags, menu items
  - `--sd-radius`: `0.75rem` (12px) — standard inputs, buttons, popups
  - `--sd-radius-lg`: `1rem` (16px) — cards, dialogs, panels
  - `--sd-radius-xl`: `1.5rem` (24px) — large stages, sheets
  - Nested shapes maintain even padding and concentric corners (`outer = inner + padding`).
- **Icons:** Uniform `1.5px` stroke width (`stroke-width="1.5"`), sized proportionally (`16px`–`18px` glyphs inside `24px × 24px` interactive frames where applicable).

## 4. Desktop Multi-Level Menus
- Desktop submenus (`MenuSub`, `MenuSubTrigger`, `MenuSubContent`) use hover open/close delays together with ui-sdk's safe-triangle pointer traversal so diagonal movement toward a submenu does not prematurely switch sibling items.

## 5. Interface Continuity & Motion
- **GPU-composited properties only.** Animate `transform` (`translate`, `scale`, `rotate`) and `opacity`. Never animate `filter: blur()`, `width`, `height`, `top`, `left`, `margin`, `padding`, or `flex-basis` on elements that trigger layout reflow (the only exception is ui-sdk flow disclosure panels whose measured height CSS variable drives document flow).
- **Continuity and fade timing.** Keep expanding panels opaque so underlying text never bleeds through. Outgoing content fades out in the first 25%–35%; incoming content enters cleanly after movement is established. Never duplicate text nodes to crossfade.
- **Durations & curves (Desktop-calibrated, ~2/3 of phone):**
  - Primary continuity curve: `--sd-ease: cubic-bezier(0.32, 0.72, 0, 1)` (fast start, slow settle).
  - Exit curve: `--sd-ease-in: cubic-bezier(0.4, 0, 1, 1)`.
  - Calibrated springs (`--sd-spring`, `--sd-spring-soft`): subtle, physical settle without cartoonish bounce.
  - `--sd-duration-fast: 150ms` (exits, hover/focus, reduced-motion fades)
  - `--sd-duration: 220ms` (menus, popovers, tooltips, micro-controls)
  - `--sd-duration-slow: 300ms` (dialogs, drawers, sheets, selection pills)
  - `--sd-duration-spring: 300ms` (tactile settles, indicator glides)
  - `--sd-stagger: 25ms` (capped list staggers within 20–50ms)
- **Interruption & stability.** Transitions are always interruptible from the current frame; input is never locked while animating. **Hovering must never shift layout or move click targets** (no hover `translateY(-1px)` or `translateX(3px)`). Window resize and responsive breakpoint changes are never animated.
- **Web platform APIs.** Prefer the View Transitions API (`view-transition-name`) for same-document route transitions with direct fallback, and FLIP / `transform` for shared indicators and list reflow.

## 6. Accessibility & Render Acceptance
- **Reduce Motion (`prefers-reduced-motion: reduce`):** Remove movement (`translate`, `scale`, `rotate`) and looping motion, while keeping a clean `150ms` opacity fade for state changes.
- **Focus & agent parity:** Opening overlays moves focus inside; closing returns focus to the trigger. Every interactive control carries a clear accessible name for both screen readers and the ui-sdk agent bridge.
- **Browser render acceptance:** The real browser rendered output—checked across desktop and mobile, light and dark modes, Reduced Motion, and frame-by-frame interaction—is the acceptance standard, not computed CSS values alone.

## 7. Complete application blocks
- Use one neutral surface with `--sd-block-radius`, `--sd-block-padding` (compact: `--sd-block-padding-compact`), and `--sd-block-gap`. Panel dividers mark meaningful functional splits; do not surround every subsection with a card.
- Keep the title and main action in the same visual hierarchy. Filters belong next to the collection they affect; detail views stay in context, stack on narrow containers, and preserve readable empty states.
- Use the same accessible primitive buttons, inputs and selection controls as the rest of Sodium. Prefer explicit action labels, semantic status color, and data supplied by props; demos use fictional records and local callbacks.
- Dimensional visuals may use CSS perspective and transform on the artwork, not on the hit target. A static accessible control remains available while artwork transitions; reduced motion removes depth transitions.

## 8. Motion and presentation effects
- Motion communicates continuity: a small control may settle in 150–220ms; a panel or selection in 300ms; a large editorial scene in `--sd-duration-scene` (420ms). Keep input responsive throughout, including repeated presses or a reversal before the previous motion settles.
- Use `sd-item-in` for compact list content, `sd-scene-in` for a presentation reveal, and `sd-fade-in` for opacity-only states. Cap stagger delays to a few items; never make the user wait for sequential decorative motion.
- Transform only the visual layer (artwork, underline, content, or a measured indicator), not the feedback target. A shared indicator can use FLIP: immediately place the new layout, invert its visual transform to the current frame, then transition to identity. Never animate width or height to simulate movement.
- Scroll-driven effects use browser scroll/view timelines with readable progressive fallback. Do not hijack scrolling, pin the entire document, or require an animation to finish before content is usable.
- Depth effects use bounded CSS perspective, restrained rotation, and neutral surfaces; avoid autoplay by default. Text masking uses overflow and transform, with exactly one accessible string for the current content.
- When reduced motion is enabled, remove scroll-linked displacement, 3D rotation, scaling, and loops. Keep content visible and preserve a short 150ms opacity cue for discrete changes.
