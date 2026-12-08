# Sodium Design & Motion Spec

Sodium adopts **Spatially Continuous Kinetic Minimalism ("Less is More")**: cutting clutter, nested containers, redundant controls, and visual noise without hiding essential details, feedback, or accessibility.

## 1. Structural & Visual Restraint (The Static Canvas)

- **Anti-containment & flat hierarchy.** Strictly avoid nested card containers, superfluous hairline dividers, resting elevation shadows, and decorative gradients or hatches. Establish hierarchy through typographic weight and luminance contrast (`#181818` / `oklch(0.209 0 0)` primary vs. `#6A6A6A` / `oklch(0.524 0 0)` secondary), optical alignment, and generous (`1.5×`) negative space.
- **No taglines, subtitles, secondary labels, or explanatory clutter.** Keep copy concise and functional; do not add badges, slogans, or helper chrome that explains the interface.
- **90:10 monochrome baseline.** Neutral black, white, and gray across 90%+ of the viewport surface area. Semantic color appears strictly where it communicates meaning (`--sd-danger`, `--sd-success`, `--sd-warning`). No brand hue, neon glows, or specular sweeps.
- **Progressive disclosure by intent.** Keep resting interfaces sparse by hiding secondary action controls (inline edit icons, remove/reset actions, reorder arrows) until hover, focus, or active work in that region, while preserving full keyboard and agent-bridge accessibility (and visible on touch devices).
- **Strict 4px spatial grid & concentric radii (8px–40px).** Every spacing value (`padding`, `margin`, `gap`, offsets, control dimensions) is an integer multiple of `4px` (`0.25rem`). No off-grid fractions.
  - `--sd-radius-sm`: `0.5rem` (8px) — compact buttons, tags, menu items
  - `--sd-radius`: `0.75rem` (12px) — standard inputs, buttons, popups
  - `--sd-radius-lg`: `1rem` (16px) — cards, dialogs, panels
  - `--sd-radius-xl`: `1.5rem` (24px) — large stages, sheets
  - `--sd-radius-2xl`: `2.5rem` (40px) — outer stages and viewports
  - Nested shapes maintain even padding and concentric corners (`outer = inner + padding`).
- **Typography & icons.** `Geist` (`--sd-font`) for UI copy and `Geist Mono` (`--sd-font-mono`) for code, shortcuts, and tabular values. Section headings 18px+ (`600`–`700`); body text 14px–16px (`400`–`500`). Uniform `1.5px` SVG stroke width (`16px`–`18px` glyphs inside `24px × 24px` interactive frames where applicable).
- **Shadows reserved for floating overlays only.** Resting inline elements and controls stay flat; whisper-thin single-layer elevation (`--sd-shadow-md`, `--sd-shadow-lg`) applies only to floating popovers, menus, dialogs, drawers, and toasts.

## 2. Desktop Multi-Level Menus

- Desktop submenus (`MenuSub`, `MenuSubTrigger`, `MenuSubContent`) use hover open/close delays together with ui-sdk's safe-triangle pointer traversal so diagonal movement toward a submenu does not prematurely switch sibling items.

## 3. Continuous State Choreography (The Kinetic Layer)

- **GPU-composited properties only.** Animate `transform` (`translate`, `scale`, `rotate`) and `opacity`. Never animate `filter: blur()`, `box-shadow`, `width`, `height`, `top`, `left`, `margin`, `padding`, or `flex-basis` on elements that trigger layout reflow (the only exception is ui-sdk flow disclosure panels whose measured height CSS variable drives document flow).
- **Spatially anchored, zero-flicker information updates.** When selecting an item, switching a tab, filtering a collection, or updating chart/readout data, update in-place content synchronously at full opacity (`1`) instead of flashing new nodes through `opacity: 0`. Let indicators, progress/data bars, `AnimatedNumber` digits, and FLIP reorders convey continuity. Never bounce, hop (`translate`), or `scale`-pulse updated information; reserve `--sd-spring` strictly for small tactile controls (switches, checkboxes).
- **Unified overlay entrance.** Floating overlays (`Dialog`, `AlertDialog`, `Drawer`, `Popover`, `Select`, `Combobox`, `Menu`) animate as solid surfaces with their contents entering immediately alongside the surface — no delayed inner fade that produces empty boxes or per-item filter flicker.
- **Anti-ghosting view transitions.** When full-pane transitions occur, keep outgoing/incoming states overlapping cleanly or shared-element morphed (`view-transition-name` / FLIP) without duplicating text nodes or leaving blank frame gaps.
- **Kinematic tab & reflow mechanics.** Selection pills glide smoothly via compositor-only transitions (`--sd-ease` / `--sd-spring-soft` without overshoot). Lists/grids that physically change order relocate along logical tracks via FLIP (`flip` / `flipKeyed`).

## 4. Physics, Viewport Calibration & Accessibility

- **Asymmetric deceleration & springs.** Primary continuity curve `--sd-ease: cubic-bezier(0.32, 0.72, 0, 1)`; exit curve `--sd-ease-in: cubic-bezier(0.4, 0, 1, 1)`; calibrated springs (`--sd-spring`, `--sd-spring-soft`). All animations are mid-flight interruptible without input locking. **Hovering must never shift layout or move click targets.**
- **Viewport-proportional temporal scaling.**
  - Desktop/pointer defaults (~66% of mobile): `--sd-duration-fast: 150ms`, `--sd-duration: 220ms`, `--sd-duration-slow: 300ms`, `--sd-duration-spring: 300ms`, `--sd-duration-scene: 420ms`, `--sd-duration-exit: 70ms`, `--sd-delay-enter: 100ms`.
  - Mobile/touch (`@media (max-width: 640px), (pointer: coarse)`): scales durations ~1.5× (`200ms`/`320ms`/`450ms`/`420ms`/`560ms`) and allows sibling app shells (`[data-sd-shell]`) to recede gently (`scale(0.94)` + 30% `--sd-overlay` scrim) behind bottom sheets/drawers without transforming `html` or `body`.
- **Reduced motion (`prefers-reduced-motion: reduce`).** Collapses spatial movement, 3D rotation, scaling, enter/stagger delays (`0ms`), and loops into a crisp `150ms` opacity fade while preserving focus management and accessible state.
- **Focus, agent parity & browser render acceptance.** Opening overlays moves focus inside; closing returns focus to the trigger. Every interactive control carries a clear accessible name for screen readers and the ui-sdk agent bridge. Acceptance is verified in real browsers across desktop and mobile, light and dark modes, reduced motion, and React/Solid parity.

## 5. Complete Application Blocks & Effects

- Use one neutral outer surface with `--sd-block-radius`, `--sd-block-padding` (compact: `--sd-block-padding-compact`), and `--sd-block-gap`. Separate internal regions with tone shifts and whitespace rather than dense grid lines or boxed cards.
- Keep the title and main action in the same visual hierarchy. Filters belong next to the collection they affect; detail views stay in context, stack on narrow containers, and preserve readable empty states.
- Depth and scroll effects transform only the visual artwork layer (`transform`/`opacity`) over bounded CSS perspective while keeping hit targets static and accessible.
