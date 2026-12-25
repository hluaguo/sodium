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
rg -n --glob '!{dist,build,.next,node_modules}/**' 'getAnimations\(|isAnimating|from: *\{|\.start\(\{' .
```

Read the project's motion tokens, theme and shared overlay components. Group the hits by interaction, such as “menu opens” or “row is removed”. Start with shared components and with actions people repeat many times a day.

## 2. Check each interaction

| Look for                                               | Why it feels wrong                                           | Correction                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `transition: all`                                      | Unrelated properties move and layout can animate             | Name the properties                                                                                                 |
| Animated `width`, `height`, `top`, `left` or `margin`  | The page is laid out on every frame                          | Move with `transform`. For a disclosure that pushes content, keep the height change short and limited to that panel |
| `ease-in` on something appearing                       | The slowest part lands right after the click                 | Use a curve that starts fast and settles                                                                            |
| Exit as slow as the entrance                           | People wait for something they dismissed                     | Make the exit about half as long                                                                                    |
| `scale(0)` or a large travel distance                  | The object seems to come from nowhere                        | Start near its final size, about 0.96, or move it 4 to 12px                                                         |
| Menu growing from its own center                       | The link to the trigger is lost                              | Set `transform-origin` to the trigger's edge                                                                        |
| A hover style that moves the element itself            | The edge leaves the pointer and the state flickers           | Keep the hit target still and move a child                                                                          |
| `@keyframes` for a state that toggles                  | A second click restarts it from the beginning                | Use a transition so it reverses from where it is                                                                    |
| `setTimeout` matched to a duration                     | The timer and the animation drift apart                      | Wait for `transitionend` or `animation.finished` and handle cancellation                                            |
| A spring or tween restarted with a fixed `from`        | A second click jumps back to the starting edge               | Start from the current position and velocity, and keep the leaving item rendered                                    |
| A handler that returns early while something animates  | A close or leave event is lost and the surface stays open    | Always record the new state and let the animation turn around                                                       |
| A removed row that keeps its space until its exit ends | The rows below jump late and the next tap hits the wrong one | Take the row out of the layout at once and glide its neighbours into place                                          |
| Hidden slides that can still take focus                | Tab scrolls the wrong slide into view                        | Mark them `inert`                                                                                                   |
| Element removed before its exit                        | It vanishes with no exit                                     | Keep it mounted until the exit ends, or use `@starting-style` with `transition-behavior: allow-discrete`            |
| Endless loops off screen                               | They use battery for no one                                  | Pause them when hidden                                                                                              |
| No reduced motion rule                                 | Movement can make people unwell                              | Remove travel, scale and loops. Keep a short fade                                                                   |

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

These small recipes are plain TypeScript and CSS, so they fit any framework. Read one at `https://sodium-ui.dev/r/react/<name>.md` and copy the part you need into the project's own component. Their sounds stay off until the app turns sound on.

| Interaction                                   | Recipe                    |
| --------------------------------------------- | ------------------------- |
| Menu or popover opens from its button         | `grow`                    |
| Marker moves between tabs or choices          | `glide`                   |
| Section opens and pushes the rows below       | `unfold`                  |
| Bottom sheet opens, and closes when pulled    | `pull`                    |
| Slider with fixed stops                       | `snap`                    |
| Card or file is dragged into a place          | `drop`                    |
| Row is added, removed or moved                | `arrive`, `leave`, `move` |
| Message is sent, then answered after a wait   | `send`, `reply`           |
| Total or count changes and the change is news | `tally`                   |
| Wrong value in a field                        | `refuse`                  |

## 5. Prove it in a browser

Source alone shows intent. Record the same input before and after the change, with the same page, viewport and starting state.

- With [Sodium MCP](https://sodium-ui.dev/docs/mcp#connect) connected, use `sodium_capture` with `save_as: "before"`, repeat as `after`, then call `sodium_compare`. Check `findings` for layout animation and moving hit targets.
- Without it, use the browser tools you have and take frames at the start, middle and end. If there is no browser, say the result is unverified.

Hover along the edge, and check that each animation runs at all: a transition name on a plain element does nothing. Repeat with reduced motion on, because a new `transition` rule can switch back on what a library had turned off.

### Hurried against patient

Most motion bugs appear when a second input lands while the first is still moving. Pick two inputs people make in quick succession, such as open then Escape, or close then reopen. Run them once with a full rest in between, then hurried at three delays that fall inside the motion. The patient run is the expected answer.

Use the browser tool already connected. Do not install another one for this.

- **Playwright MCP:** pass the function and its call to the run-code tool, inside `async (page) => { … }`.
- **Local Playwright:** run it from a scratch script outside the repository.
- **Sodium MCP:** send both inputs to `sodium_capture` as one `sequence`, with `delay_ms` on the second and `watch` on the moving surface. They overlapped if the second event's `ms` falls inside an entry in `animations`. Then read the state, commit count and focus with `sodium_evaluate`, and reopen the page before each run.
- **Chrome DevTools MCP:** separate tool calls often arrive after the motion has ended. Run the function with the project's own Playwright if it has one. Otherwise send the inputs, and count the run only if a recording shows the overlap.

```js
async function hurriedVsPatient(page, options) {
  const { reset, surface, event, first, second, read, gaps = ["rest", 40, 90, 150], rest = 300 } = options
  const settle = () =>
    page.evaluate(async (rest) => {
      const probe = window.motionProbe
      probe.movedAt = performance.now()
      while (performance.now() - probe.movedAt < rest) await new Promise(requestAnimationFrame)
    }, rest)
  const runs = []
  for (const gap of gaps) {
    await reset(page)
    await page.evaluate(
      ([surface, event]) => {
        const name = (el) =>
          el === document.body
            ? "body"
            : el.closest("[inert]")
              ? "inert"
              : el.ariaLabel || el.id || el.textContent.trim() || el.tagName
        const probe = (window.motionProbe = { name, overlap: false, jump: 0, hit: "", movedAt: 0 })
        const look = () => {
          const el = document.querySelector(surface)
          if (!el?.checkVisibility()) return
          const { left, top, right, bottom } = el.getBoundingClientRect()
          return [left, top, right, bottom, Number(getComputedStyle(el).opacity)]
        }
        const animating = () =>
          (document.querySelector(surface)?.getAnimations({ subtree: true }) ?? []).some(
            (item) => item.playState === "running" && Number.isFinite(item.effect.getComputedTiming().endTime),
          )
        let last = look()
        let moving = false
        const frame = () => {
          const next = look()
          const steps = last && next ? next.map((value, index) => Math.abs(value - last[index])) : []
          moving = steps.some((step) => step > 0)
          probe.jump = Math.max(probe.jump, ...steps.slice(0, 4))
          if (moving || animating()) probe.movedAt = performance.now()
          last = next
          requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
        const record = ({ target }) => {
          probe.overlap = moving || animating()
          probe.hit = name(target.closest?.("button, a, input, [role]") ?? document.body)
        }
        window.addEventListener(event, record, true)
      },
      [surface, event],
    )
    await settle()
    await first(page)
    await (gap === "rest" ? settle() : page.waitForTimeout(gap))
    await second(page)
    await settle()
    const seen = await page.evaluate(() => {
      const { name, overlap, jump, hit } = window.motionProbe
      return { overlap, jump, hit, focus: name(document.activeElement) }
    })
    const { state, commits } = await read(page)
    runs.push({ gap, ...seen, state: JSON.stringify(state), commits })
  }
  const [expected] = runs
  const landed = (run) => run.overlap === (run.gap !== "rest")
  for (const run of runs) {
    const differs = ["state", "commits", "focus"].some((key) => run[key] !== expected[key])
    const early = expected.gap !== "rest" && run.commits > 0
    run.result = !landed(expected) || !landed(run) ? "not tested" : differs || early ? "fail" : "pass"
  }
  const verdict = ["fail", "not tested", "pass"].find((result) => runs.some((run) => run.result === result))
  return { verdict, runs }
}
```

For a menu that opens on click and closes on Escape:

```js
await hurriedVsPatient(page, {
  surface: "[role=menu]",
  event: "keydown",
  reset: (page) => page.goto(url),
  first: (page) => page.mouse.click(x, y),
  second: (page) => page.keyboard.press("Escape"),
  read: async (page) => ({ state: await page.locator("[role=menu]").isVisible(), commits: requests.length }),
})
```

- `event` is the DOM event the second input sends: `keydown`, `pointerdown`, or `pointermove` for a hover.
- Read `x` and `y` before the run and use `page.mouse` and `page.keyboard`. `locator.click()` waits for its target to stop moving, so the second input would land too late.
- `reset` restores the page and its data, including any request count. The action runs four times, so use local or test data.
- `commits` counts what the action did: requests sent, rows added or callbacks fired.
- Set `gaps` inside the real duration and `rest` longer than any delay before the motion starts or finishes.

Read the result this way.

- **Fail:** the settled state or commit count differs from the patient run, or focus ends somewhere else, often on `body` or inside `inert`. If the patient run also loses focus, report that as its own bug.
- **Lead:** `jump`, the largest move in one frame in pixels, is well above the patient run, or `hit` names a different target. Look at the frames before calling it a bug. A snap can be deliberate, above all under reduced motion, and a dropped frame looks the same.
- **Not tested:** the second input did not land during movement, or the patient run had not come to rest. Adjust `gaps` or `rest` and run again. Never report this as a pass.

**When time carries meaning.** Letting go of a 900ms hold early should not match a completed hold. For holds and long presses, leave out the `"rest"` run and pass three delays before the threshold, such as `gaps: [150, 400, 700]`. The cancelled runs must agree with each other and commit nothing. Make `rest` longer than the threshold so a late commit is counted, and release the pointer in `reset`. For undo windows and buttons locked during a request, write down the promised result first and compare with that.

### Leave a test behind

When asked to fix, add one regression test per confirmed failure to the project's own suite, in its own style. Use plain Playwright with nothing from Sodium. The title gives the person's reason and the assertions hold only what can be measured. If the project has no browser tests, offer the test instead of adding a dependency.

```ts
test("Escape closes the menu even while it is still opening", async ({ page }) => {
  await page.goto("/files")
  const trigger = page.getByRole("button", { name: "Share" })
  await page.evaluate(() => {
    const recordOverlap = () => {
      const animations = document.querySelector("[role=menu]")?.getAnimations() ?? []
      document.body.dataset.overlap = String(animations.some(({ playState }) => playState === "running"))
    }
    window.addEventListener("keydown", recordOverlap, { capture: true, once: true })
  })
  await trigger.click()
  await page.keyboard.press("Escape")
  await expect(page.locator("body")).toHaveAttribute("data-overlap", "true")
  await expect(page.locator("[role=menu]")).toBeHidden()
  await expect(trigger).toBeFocused()
})
```

Run it against the old code and the fix. It must fail before and pass after, with the overlap seen both times. For motion driven by JavaScript, compare the surface's position across two frames instead of calling `getAnimations()`.

You can then offer a short clip and summary for the user's own pull request. Add them only if the user agrees.

## 6. Report

Put the most noticed problem first and keep each row to one interaction.

| Interaction                 | Before                       | After                                                  | Evidence                                     |
| --------------------------- | ---------------------------- | ------------------------------------------------------ | -------------------------------------------- |
| Share menu opens            | Height, 600ms, `ease-in`     | Fade and scale from the button, 220ms in and 110ms out | Frames at 0, 100 and 220ms                   |
| Escape while the menu opens | Ignored, the menu stays open | Closes, focus returns to the button                    | Hurried at 40, 90 and 150ms, regression test |

List leads apart from failures. Close with what you left alone and why, and what you could not verify, including every run marked not tested. If the motion is already sound, say so and change nothing.
