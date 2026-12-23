---
name: review-motion
description: Review and fix UI animation in an existing project. Use for janky or slow transitions, menus and dialogs that feel wrong, hover jitter, missing reduced motion, inconsistent durations or easing, or a request to make an interface feel smoother. Works with any framework and CSS or JavaScript animation.
---

# Review motion in an existing project

Find the transitions people meet most often, show what is wrong with them and fix the ones worth fixing. When asked for a review, report and stop. When asked to fix or polish, carry the changes through and verify them.

## 1. List what moves

Search the source first. Skip dependencies, build output and generated files.

```sh
rg -n --glob '!{dist,build,.next,node_modules}/**' 'transition(-property)?:|transition-all|animation:|@keyframes|\banimate-|\.animate\(|startViewTransition|<motion\.|useSpring|gsap\.' .
rg -n --glob '!{dist,build,.next,node_modules}/**' 'prefers-reduced-motion|motion-reduce|motion-safe|useReducedMotion' .
```

Read the project's motion tokens, theme and shared overlay components. Group the hits by interaction, such as “menu opens” or “row is removed”. Start with shared components and with actions people repeat many times a day.

## 2. Check each interaction

| Look for                                              | Why it feels wrong                                 | Correction                                                                                                          |
| ----------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `transition: all`                                     | Unrelated properties move and layout can animate   | Name the properties                                                                                                 |
| Animated `width`, `height`, `top`, `left` or `margin` | The page is laid out on every frame                | Move with `transform`. For a disclosure that pushes content, keep the height change short and limited to that panel |
| `ease-in` on something appearing                      | The slowest part lands right after the click       | Use a curve that starts fast and settles                                                                            |
| Exit as slow as the entrance                          | People wait for something they dismissed           | Make the exit about half as long                                                                                    |
| `scale(0)` or a large travel distance                 | The object seems to come from nowhere              | Start near its final size, about 0.96, or move it 4 to 12px                                                         |
| Menu growing from its own center                      | The link to the trigger is lost                    | Set `transform-origin` to the trigger's edge                                                                        |
| A hover style that moves the element itself           | The edge leaves the pointer and the state flickers | Keep the hit target still and move a child                                                                          |
| `@keyframes` for a state that toggles                 | A second click restarts it from the beginning      | Use a transition so it reverses from where it is                                                                    |
| `setTimeout` matched to a duration                    | The timer and the animation drift apart            | Wait for `transitionend` or `animation.finished` and handle cancellation                                            |
| Element removed before its exit                       | It vanishes with no exit                           | Keep it mounted until the exit ends, or use `@starting-style` with `transition-behavior: allow-discrete`            |
| Endless loops off screen                              | They use battery for no one                        | Pause them when hidden                                                                                              |
| No reduced motion rule                                | Movement can make people unwell                    | Remove travel, scale and loops. Keep a short fade                                                                   |

Treat a pattern as a finding only when you can name the interaction it affects.

## 3. Choose the right motion

Ask what the person needs to follow, then pick the lightest option.

- **A surface opens from a control** (menu, popover, select): fade and scale from the trigger.
- **A surface takes over** (dialog): fade with a small scale from the center. On a phone, slide it from the bottom edge.
- **Selection moves within a set** (tabs, segmented control): slide one indicator. Leave the labels alone.
- **Items change order**: move each item from its old position to its new one.
- **A value or label changes in place**: update it immediately at full opacity. Add motion only if the change is the news.
- **Work is pending**: show feedback on the control that was pressed. Delay a spinner by about 150ms so fast responses never flash.
- **Something failed**: put the message by its cause. A shake is optional and never the only signal.
- **Typing, keyboard navigation or anything repeated rapidly**: no animation.

Use the project's existing tokens. If it has none, add this small set and use it everywhere.

```css
:root {
  --motion-press: 100ms;
  --motion-enter: 220ms;
  --motion-exit: 110ms;
  --motion-move: 300ms;
  --motion-ease: cubic-bezier(0.32, 0.72, 0, 1);
}
```

Larger surfaces and phones can take about 1.5 times as long. Reach for a spring only on something the person drags or flips.

## 4. Fix the owner

Change the shared token or component before a single screen. Keep markup, focus handling, copy and visual style as they are. Prefer CSS over a new dependency. For example, a menu that stays in the DOM needs only this.

```css
.menu {
  opacity: 0;
  visibility: hidden;
  transform: scale(0.96);
  transform-origin: top right;
  transition:
    opacity var(--motion-exit) var(--motion-ease),
    transform var(--motion-exit) var(--motion-ease),
    visibility 0s var(--motion-exit);
}
.menu[data-open] {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition-duration: var(--motion-enter), var(--motion-enter), 0s;
  transition-delay: 0s;
}
@media (prefers-reduced-motion: reduce) {
  .menu {
    transform: none;
  }
}
```

If a needed behavior is missing, search the [Sodium index](https://sodium-ui.dev/llms.txt) for a React or Solid component. For other frameworks, read it as a reference.

## 5. Prove it in a browser

Source alone shows intent. Record the same input before and after the change, with the same page, viewport and starting state.

- With [Sodium MCP](https://sodium-ui.dev/docs/mcp#connect) connected, use `sodium_capture` with `save_as: "before"`, repeat as `after`, then call `sodium_compare`. Check `findings` for layout animation and moving hit targets.
- Without it, use the browser tools you have and take frames at the start, middle and end. If there is no browser, say the result is unverified.

Then interrupt it. Open and close quickly, press Escape halfway through and hover along the edge. Repeat with reduced motion on. Focus and the final state must match in every run.

## 6. Report

Put the most noticed problem first and keep each row to one interaction.

| Interaction      | Before                   | After                                                  | Evidence                   |
| ---------------- | ------------------------ | ------------------------------------------------------ | -------------------------- |
| Share menu opens | Height, 600ms, `ease-in` | Fade and scale from the button, 220ms in and 110ms out | Frames at 0, 100 and 220ms |

Close with what you left alone and why, and what you could not verify. If the motion is already sound, say so and change nothing.
