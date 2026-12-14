# Sodium Design & Motion Spec

## Less label, more

Let the interface show what it does. Keep the words people need to act, understand the result and recover from mistakes.

- **Start with the affordance.** Use familiar icons, placement and grouping. A play button on a motion preview starts it. Give every icon button an accessible name and a clear focus ring.
- **Show feedback in place.** A copied value gets a checkmark after the copy succeeds. A selection indicator glides to its new position. Keep the hit target still, announce the result to assistive technology and preserve the state change with reduced motion.
- **Reveal detail on demand.** Surface secondary actions on hover and keyboard focus. On touch, keep them visible or put them in a menu. Let people open descriptions, setup steps and technical details when needed.
- **Keep useful words.** Prefer a short noun or verb. Keep labels that distinguish similar actions, destructive consequences and actionable errors. Cut repeated counts, redundant badges, taglines and captions that describe the obvious.

Review the resting screen first. Then use it with a keyboard and on a touch screen. Can someone find the next action, see what changed and undo a mistake without reading a caption?

## 1. Structural & Visual Restraint (The Static Canvas)

- **Anti-containment & flat hierarchy.** Strictly avoid nested card containers, superfluous hairline dividers, resting elevation shadows, and decorative gradients or hatches. Establish hierarchy through typographic weight and luminance contrast (`#181818` / `oklch(0.209 0 0)` primary vs. `#6A6A6A` / `oklch(0.524 0 0)` secondary), optical alignment, and generous (`1.5×`) negative space.
- **90:10 monochrome baseline.** Neutral black, white, and gray across 90%+ of the viewport surface area. Semantic color appears strictly where it communicates meaning (`--sd-danger`, `--sd-success`, `--sd-warning`). No brand hue, neon glows, or specular sweeps.
- **Neutral ambient effects (Motion showcases only).** Effects registered with `category: "Motion"` may use _neutral_ glows, sheens, luminance gradients and aurora fields to show off motion. They stay achromatic (foreground/background luminance only, never hue) and calm, but clearly visible: someone should notice the effect within a second or two, while text over it keeps AA contrast. Neutral does not mean faint. They must also be cheap to run (transform/opacity of pre-rendered layers; a static `filter: blur()` is fine, animating it is not), paused off-screen and in hidden tabs, and removed under reduced motion. Application components and blocks never use them.
- **Strict 4px spatial grid & concentric radii (8px–40px).** Every spacing value (`padding`, `margin`, `gap`, offsets, control dimensions) is an integer multiple of `4px` (`0.25rem`). No off-grid fractions.
  - `--sd-radius-sm`: `0.5rem` (8px) — compact buttons, tags, menu items
  - `--sd-radius`: `0.75rem` (12px) — standard inputs, buttons, popups
  - `--sd-radius-lg`: `1rem` (16px) — cards, dialogs, panels
  - `--sd-radius-xl`: `1.5rem` (24px) — large stages, sheets
  - `--sd-radius-2xl`: `2.5rem` (40px) — outer stages and viewports
  - Nested shapes maintain even padding and concentric corners (`outer = inner + padding`).
- **Typography & icons.** `Geist` (`--sd-font`) for UI copy and `Geist Mono` (`--sd-font-mono`) for code, shortcuts, and tabular values. Section headings 18px+ (`600`–`700`); body text 14px–16px (`400`–`500`). Uniform `1.5px` SVG stroke width (`16px`–`18px` glyphs inside `24px × 24px` interactive frames where applicable).
- **Shadows reserved for floating overlays only.** Resting inline elements and controls stay flat; whisper-thin single-layer elevation (`--sd-shadow-md`, `--sd-shadow-lg`) applies only to floating popovers, menus, dialogs, drawers, and toasts.

- **Demonstrate boldly, ship tunable.** Sodium is copy-in: people adopt the UX and then adjust colour and motion to their own design. Examples and docs demos therefore show each effect at a clearly readable strength: strong luminance contrast on whatever animates, visible reactions to hover, press, drag and focus, and transitions long and wide enough to follow. Every such intensity is exposed as a documented CSS custom property or prop (amount, contrast, travel, speed), so turning an effect down is a one-line change. Defaults may be calmer than the demo, but never invisible. Semantic-only colour still applies: boldness comes from luminance, scale of movement and timing, not hue. Bold never means loud: the result must still look composed and premium. Keep one clear focal effect per demo, give it room, keep the rest of the composition quiet and aligned, use curves and timing that feel crafted (no jitter, no competing loops), and judge the final frame as a presentation piece. If emphasis makes the demo look cheap or busy, pull it back.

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
