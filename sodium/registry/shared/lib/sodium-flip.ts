/**
 * FLIP for keyed lists, framework-free. Call flip(rows, mutate) around a
 * reorder: measure the current *visual* positions, commit layout, then let
 * the compositor settle the inverse translation. Repeated input interrupts
 * an in-flight animation from its actual current frame.
 */
const running = new WeakMap<HTMLElement, Animation>()
const pending = new WeakMap<HTMLElement, () => void>()

function durationMs(value: string) {
  const token = value.trim()
  const valueNumber = Number.parseFloat(token)
  return Number.isFinite(valueNumber) ? valueNumber * (token.endsWith("ms") ? 1 : token.endsWith("s") ? 1000 : 1) : 300
}

export function flip(rows: { el: HTMLElement; key: string }[], mutate: () => boolean) {
  const parent = rows[0]?.el.parentElement
  const win = parent?.ownerDocument.defaultView
  if (!parent || !win) return mutate()
  const reduced = () => win.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (reduced()) {
    pending.get(parent)?.()
    for (const { el } of rows) running.get(el)?.cancel()
    return mutate()
  }

  // Cancel an uncommitted observation from a previous reorder. Do not cancel
  // active transitions until their current visual positions have been measured.
  pending.get(parent)?.()
  const active = parent.ownerDocument.activeElement as HTMLElement | null
  const first = new Map(rows.map(({ el }) => [el, el.getBoundingClientRect()]))
  let done = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const cleanup = () => {
    done = true
    observer.disconnect()
    if (timer !== undefined) clearTimeout(timer)
    if (pending.get(parent) === cleanup) pending.delete(parent)
  }
  const play = () => {
    if (done) return
    cleanup()
    for (const child of parent.children) {
      const el = child as HTMLElement
      const before = first.get(el)
      if (!before) continue
      running.get(el)?.cancel()
      if (reduced()) continue
      const after = el.getBoundingClientRect()
      const x = before.left - after.left
      const y = before.top - after.top
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue
      const style = win.getComputedStyle(el)
      const duration = durationMs(style.getPropertyValue("--sd-duration-slow"))
      const spring = style.getPropertyValue("--sd-spring-soft").trim()
      const easing =
        spring && CSS.supports("animation-timing-function", spring)
          ? spring
          : style.getPropertyValue("--sd-ease").trim() || "ease-out"
      const rowWrap = Math.abs(x) > 40 && Math.abs(y) > 20
      const keyframes: Keyframe[] = rowWrap
        ? y > 0
          ? [
              { translate: `${x}px ${y}px`, opacity: 1 },
              { offset: 0.32, translate: `${x - 24}px ${y}px`, opacity: 0 },
              { offset: 0.52, translate: "24px 0px", opacity: 0 },
              { translate: "0 0", opacity: 1 },
            ]
          : [
              { translate: `${x}px ${y}px`, opacity: 1 },
              { offset: 0.32, translate: `${x + 24}px ${y}px`, opacity: 0 },
              { offset: 0.52, translate: "-24px 0px", opacity: 0 },
              { translate: "0 0", opacity: 1 },
            ]
        : [{ translate: `${x}px ${y}px` }, { translate: "0 0" }]
      const animation = el.animate(keyframes, { duration, easing: rowWrap ? "cubic-bezier(0.32, 0.72, 0, 1)" : easing })
      running.set(el, animation)
      const clear = () => {
        if (running.get(el) === animation) running.delete(el)
      }
      void animation.finished.then(clear, clear)
    }
    if (active?.isConnected && parent.ownerDocument.activeElement !== active) active.focus({ preventScroll: true })
  }
  const observer = new MutationObserver(play)
  observer.observe(parent, { childList: true })
  pending.set(parent, cleanup)
  timer = setTimeout(play, 120)
  const changed = mutate()
  if (!changed) cleanup()
  return changed
}

/**
 * Subtree FLIP keyed by an element attribute (e.g. `data-task-id`), so items
 * that move across groups or filter views glide from their previous coordinates
 * even when re-mounted inside a different group container. With scale enabled,
 * also interpolate visual surface dimensions and observe expansion attributes;
 * keep interactive controls outside those animated surfaces. Additional state
 * attributes that commit the new layout may be supplied in options.attributes
 * or options.observeAttributes.
 */
export function flipKeyed(
  container: HTMLElement | undefined | null,
  selector: string,
  keyAttr: string,
  mutate: () => boolean,
  options?: { scale?: boolean; attributes?: string[]; observeAttributes?: string[] },
) {
  const win = container?.ownerDocument.defaultView
  if (!container || !win) return mutate()
  const motionPreference = win.matchMedia("(prefers-reduced-motion: reduce)")
  const reduced = () => motionPreference.matches
  if (reduced()) {
    pending.get(container)?.()
    for (const el of container.querySelectorAll<HTMLElement>(selector)) running.get(el)?.cancel()
    return mutate()
  }

  pending.get(container)?.()
  const first = new Map<string, DOMRect>()
  for (const el of container.querySelectorAll<HTMLElement>(selector)) {
    const key = el.getAttribute(keyAttr)
    if (key) first.set(key, el.getBoundingClientRect())
  }
  let done = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const cleanup = () => {
    done = true
    observer.disconnect()
    if (timer !== undefined) clearTimeout(timer)
    if (pending.get(container) === cleanup) pending.delete(container)
  }
  const play = () => {
    if (done) return
    cleanup()
    for (const el of container.querySelectorAll<HTMLElement>(selector)) {
      const key = el.getAttribute(keyAttr)
      const before = key ? first.get(key) : undefined
      if (!before || before.width <= 0 || before.height <= 0) continue
      running.get(el)?.cancel()
      if (reduced()) continue
      const after = el.getBoundingClientRect()
      const x = before.left - after.left
      const y = before.top - after.top
      if (after.width <= 0 || after.height <= 0) continue
      const sx = options?.scale ? before.width / after.width : 1
      const sy = options?.scale ? before.height / after.height : 1
      if (Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) continue
      const style = win.getComputedStyle(el)
      const duration = durationMs(style.getPropertyValue("--sd-duration-slow"))
      const spring = style.getPropertyValue("--sd-spring-soft").trim()
      const easing =
        spring && CSS.supports("animation-timing-function", spring)
          ? spring
          : style.getPropertyValue("--sd-ease").trim() || "ease-out"
      const animation = el.animate(
        options?.scale
          ? [{ transform: `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})` }, { transform: "none" }]
          : [{ translate: `${x}px ${y}px` }, { translate: "0 0" }],
        { duration, easing },
      )
      running.set(el, animation)
      const cancelForMotionPreference = () => {
        if (reduced()) animation.cancel()
      }
      if (options?.scale) motionPreference.addEventListener("change", cancelForMotionPreference)
      const clear = () => {
        motionPreference.removeEventListener("change", cancelForMotionPreference)
        if (running.get(el) === animation) running.delete(el)
      }
      void animation.finished.then(clear, clear)
    }
  }
  const observer = new MutationObserver(play)
  const extraAttrs = [...(options?.attributes ?? []), ...(options?.observeAttributes ?? [])]
  const attributeFilter = options?.scale
    ? [...new Set(["hidden", "data-expanded", ...extraAttrs])]
    : extraAttrs.length
      ? [...new Set(extraAttrs)]
      : undefined
  observer.observe(container, {
    childList: true,
    subtree: true,
    ...(attributeFilter ? { attributes: true, attributeFilter } : {}),
  })
  pending.set(container, cleanup)
  timer = setTimeout(play, 120)
  const changed = mutate()
  if (!changed) cleanup()
  return changed
}

/**
 * Observes a positioned selection indicator (e.g. TabsIndicator or
 * SegmentedControlIndicator) whose resting box is set via CSS variables, and
 * animates switches on the compositor using `transform` only — with a subtle
 * leading-edge stretch and ~15% height squash on horizontal pill travel.
 * Resizes update the cached box without animating (static exemption).
 */
export function observeIndicator(el: HTMLElement, options?: { squash?: boolean }): () => void {
  const win = el.ownerDocument.defaultView
  if (!win) return () => {}
  const reduced = () => win.matchMedia("(prefers-reduced-motion: reduce)").matches

  // Cache the resting box in the list's layout coordinates. Scrolling, moving
  // the list, or scaling a catalog preview must not count as selection travel.
  const measure = () => {
    const parent = el.parentElement
    if (!parent || !el.hasAttribute("data-visible")) return null
    const box = el.getBoundingClientRect()
    const list = parent.getBoundingClientRect()
    if (!box.width || !box.height || !list.width || !list.height) return null
    const x = parent.offsetWidth / list.width
    const y = parent.offsetHeight / list.height
    return new DOMRect(
      (box.left - list.left) * x + parent.scrollLeft,
      (box.top - list.top) * y + parent.scrollTop,
      box.width * x,
      box.height * y,
    )
  }

  let lastRect = measure()
  let activeAnim: Animation | undefined
  let resizing = false
  let resizeFrame = 0

  const syncStatic = () => {
    activeAnim?.cancel()
    activeAnim = undefined
    lastRect = measure()
  }

  const ro = new ResizeObserver(() => {
    resizing = true
    cancelAnimationFrame(resizeFrame)
    syncStatic()
    resizeFrame = win.requestAnimationFrame(() => {
      syncStatic()
      resizing = false
    })
  })
  if (el.parentElement) ro.observe(el.parentElement)

  const mo = new MutationObserver((records) => {
    if (
      !lastRect ||
      resizing ||
      el.getAttribute("data-activation-direction") === "none" ||
      records.some((record) => record.attributeName === "data-visible" && record.oldValue === null)
    ) {
      syncStatic()
      return
    }

    let from = lastRect
    if (activeAnim) {
      // The SDK has already moved the resting box. Apply the current animation
      // transform to its previous destination to recover the interrupted frame.
      const transform = new DOMMatrixReadOnly(win.getComputedStyle(el).transform)
      from = new DOMRect(
        from.x + transform.e,
        from.y + transform.f,
        from.width * transform.a,
        from.height * transform.d,
      )
      activeAnim.cancel()
      activeAnim = undefined
    }

    const to = measure()
    lastRect = to

    if (!to || reduced()) return

    const dx = from.left - to.left
    const dy = from.top - to.top
    const sx = from.width / to.width
    const sy = from.height / to.height
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return

    const style = win.getComputedStyle(el)
    const duration = durationMs(style.getPropertyValue("--sd-duration-slow"))
    const spring = style.getPropertyValue("--sd-spring-soft").trim()
    const easing =
      spring && CSS.supports("animation-timing-function", spring)
        ? spring
        : style.getPropertyValue("--sd-ease").trim() || "cubic-bezier(0.32, 0.72, 0, 1)"

    const horizontal = Math.abs(dx) > 4 && Math.abs(dy) < 4
    const keyframes: Keyframe[] = [{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` }]

    if (horizontal && options?.squash !== false && to.height >= 12) {
      const midSy = 0.85
      const midY = (to.height * (1 - midSy)) / 2
      const rawMidLeft = (dx > 0 ? 0.25 : 0.75) * dx
      const rawMidRight = (dx > 0 ? 0.75 : 0.25) * (from.right - to.right)
      const rawMidW = to.width + rawMidRight - rawMidLeft
      const maxW = Math.max(from.width, to.width) * 1.65
      const clampedW = Math.min(rawMidW, maxW)
      const centerX = rawMidLeft + rawMidW / 2
      const midLeft = centerX - clampedW / 2
      const midSx = Math.max(0.5, clampedW / to.width)
      keyframes.push({
        offset: 0.36,
        transform: `translate3d(${midLeft}px, ${midY}px, 0) scale(${midSx}, ${midSy})`,
      })
    }
    keyframes.push({ transform: "translate3d(0, 0, 0) scale(1, 1)" })

    const anim = el.animate(keyframes, { duration, easing })
    activeAnim = anim
    const clear = () => {
      if (activeAnim === anim) activeAnim = undefined
    }
    void anim.finished.then(clear, clear)
  })

  mo.observe(el, {
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ["style", "data-visible", "data-activation-direction"],
  })

  return () => {
    cancelAnimationFrame(resizeFrame)
    mo.disconnect()
    ro.disconnect()
    activeAnim?.cancel()
  }
}

/**
 * Slides a shared highlight backdrop across `[data-highlighted]` items inside a
 * menu, select, combobox, or command container using compositor-only `transform`.
 */
export function observeHighlight(container: HTMLElement, itemSelector: string): () => void {
  const win = container.ownerDocument.defaultView
  if (!win) return () => {}
  const reduced = () => win.matchMedia("(prefers-reduced-motion: reduce)").matches

  const pill = container.ownerDocument.createElement("span")
  pill.setAttribute("data-sd-highlight", "")
  pill.setAttribute("aria-hidden", "true")
  container.setAttribute("data-sd-highlight-host", "")
  container.prepend(pill)

  let activeAnim: Animation | undefined
  let visible = false
  let lastItem: HTMLElement | null = null

  const relativeOffset = (item: HTMLElement) => {
    let x = 0
    let y = 0
    let cur: HTMLElement | null = item
    while (cur && cur !== container) {
      x += cur.offsetLeft
      y += cur.offsetTop
      cur = cur.offsetParent as HTMLElement | null
    }
    if (cur !== container) {
      const cr = container.getBoundingClientRect()
      const ir = item.getBoundingClientRect()
      return {
        x: ir.left - cr.left + container.scrollLeft - container.clientLeft,
        y: ir.top - cr.top + container.scrollTop - container.clientTop,
      }
    }
    return { x, y }
  }

  const position = (item: HTMLElement | null, immediate = false) => {
    if (!item || !item.isConnected) {
      activeAnim?.cancel()
      activeAnim = undefined
      visible = false
      lastItem = null
      pill.removeAttribute("data-visible")
      return
    }
    const skip = immediate || !visible || reduced()
    const from = skip ? undefined : pill.getBoundingClientRect()
    activeAnim?.cancel()
    activeAnim = undefined

    const { x, y } = relativeOffset(item)
    const w = item.offsetWidth
    const h = item.offsetHeight

    pill.style.width = `${w}px`
    pill.style.height = `${h}px`
    pill.style.transform = `translate3d(${x}px, ${y}px, 0)`
    pill.setAttribute("data-visible", "")
    visible = true
    lastItem = item

    if (from && from.width > 0 && from.height > 0 && w > 0 && h > 0) {
      const to = pill.getBoundingClientRect()
      const dx = from.left - to.left
      const dy = from.top - to.top
      const sx = from.width / to.width
      const sy = from.height / to.height
      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1 || Math.abs(sx - 1) >= 0.01 || Math.abs(sy - 1) >= 0.01) {
        const style = win.getComputedStyle(pill)
        const duration = durationMs(style.getPropertyValue("--sd-duration-fast"))
        const easing = style.getPropertyValue("--sd-ease-in-out").trim() || "cubic-bezier(0.4, 0, 0.2, 1)"
        const anim = pill.animate(
          [
            { transform: `translate3d(${x + dx}px, ${y + dy}px, 0) scale(${sx}, ${sy})` },
            { transform: `translate3d(${x}px, ${y}px, 0) scale(1, 1)` },
          ],
          { duration, easing },
        )
        activeAnim = anim
        const clear = () => {
          if (activeAnim === anim) activeAnim = undefined
        }
        void anim.finished.then(clear, clear)
      }
    }
  }

  const isOwn = (el: HTMLElement) => {
    let p = el.parentElement
    while (p && p !== container) {
      if (p.hasAttribute("data-sd-highlight-host")) return false
      p = p.parentElement
    }
    return p === container
  }

  const sync = (immediate = false) => {
    const highlighted =
      Array.from(container.querySelectorAll<HTMLElement>(`${itemSelector}[data-highlighted]`)).find(isOwn) ?? null
    if (highlighted !== lastItem || immediate) {
      position(highlighted, immediate)
    }
  }

  const mo = new MutationObserver((records) => {
    // Filter changes commit text and highlight together, not a glide from an
    // item that may no longer be visible.
    const filtered = records.some((record) => record.attributeName === "hidden" || record.type === "childList")
    sync(filtered)
  })
  mo.observe(container, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-highlighted", "hidden"],
  })
  const ro = new ResizeObserver(() => sync(true))
  ro.observe(container)
  sync(true)

  return () => {
    mo.disconnect()
    ro.disconnect()
    activeAnim?.cancel()
    container.removeAttribute("data-sd-highlight-host")
    pill.remove()
  }
}

/**
 * Tracks visible items in a filterable list (such as Command) and FLIP-animates
 * surviving items into their new coordinates whenever items are hidden/shown or
 * inserted/removed.
 */
export function observeFilterFlip(container: HTMLElement, itemSelector: string): () => void {
  const win = container.ownerDocument.defaultView
  if (!win) return () => {}
  const reduced = () => win.matchMedia("(prefers-reduced-motion: reduce)").matches

  let rects = new Map<HTMLElement, DOMRect>()
  let resizing = false
  let resizeFrame = 0

  const measure = () => {
    const next = new Map<HTMLElement, DOMRect>()
    for (const el of container.querySelectorAll<HTMLElement>(itemSelector)) {
      if (el.hidden) continue
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) next.set(el, r)
    }
    return next
  }

  rects = measure()

  const ro = new ResizeObserver(() => {
    resizing = true
    cancelAnimationFrame(resizeFrame)
    rects = measure()
    resizeFrame = win.requestAnimationFrame(() => {
      rects = measure()
      resizing = false
    })
  })
  ro.observe(container)

  const mo = new MutationObserver(() => {
    if (resizing || reduced()) {
      rects = measure()
      return
    }
    const prev = rects
    const next = new Map<HTMLElement, DOMRect>()
    const bounds = container.getBoundingClientRect()
    const hasHighlight = container.hasAttribute("data-sd-highlight-host")
    for (const el of container.querySelectorAll<HTMLElement>(itemSelector)) {
      if (el.hidden) continue
      running.get(el)?.cancel()
      const after = el.getBoundingClientRect()
      if (after.width <= 0 || after.height <= 0) continue
      next.set(el, after)
      const before = prev.get(el)
      if (!before || hasHighlight) continue
      // Don't send a surviving row through an empty or clipped part of a
      // shortened list. Keep non-highlighted list reflows inside its bounds.
      if (before.top < bounds.top || before.bottom > bounds.bottom) continue
      const dx = before.left - after.left
      const dy = before.top - after.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      const style = win.getComputedStyle(el)
      const duration = durationMs(style.getPropertyValue("--sd-duration"))
      const easing = style.getPropertyValue("--sd-ease-in-out").trim() || "cubic-bezier(0.4, 0, 0.2, 1)"
      const anim = el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration, easing })
      running.set(el, anim)
      const clear = () => {
        if (running.get(el) === anim) running.delete(el)
      }
      void anim.finished.then(clear, clear)
    }
    rects = next
  })

  mo.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] })

  return () => {
    cancelAnimationFrame(resizeFrame)
    mo.disconnect()
    ro.disconnect()
  }
}

/**
 * Filter and scene changes with keyed continuity, including the items that
 * leave the layout. Exits are inert, short-lived visual copies; the live DOM
 * (and its accessible controls) commits immediately. Put the list in a
 * positioned container and clip it when using directional scene changes.
 */
const pendingPresence = new WeakMap<HTMLElement, () => void>()

export function flipPresence(
  container: HTMLElement | undefined | null,
  selector: string,
  keyAttr: string,
  mutate: () => boolean,
  direction?: 1 | -1,
) {
  const win = container?.ownerDocument.defaultView
  if (!container || !win) return mutate()
  const motion = win.matchMedia("(prefers-reduced-motion: reduce)")
  const items = () =>
    [...container.querySelectorAll<HTMLElement>(selector)].filter((el) => !el.closest("[data-sd-flip-exit]"))
  pendingPresence.get(container)?.()
  // Interrupt outgoing visual copies on repeated input.
  for (const exit of container.querySelectorAll("[data-sd-flip-exit]")) exit.remove()
  const liveSelector = `${selector}:not([data-sd-flip-exit] *)`
  const before = new Map(
    items().map((el) => [
      el.getAttribute(keyAttr),
      {
        rect: el.getBoundingClientRect(),
        copy: el.cloneNode(true) as HTMLElement,
      },
    ]),
  )
  const cleanup = () => {
    observer.disconnect()
    clearTimeout(timer)
    if (pendingPresence.get(container) === cleanup) pendingPresence.delete(container)
  }
  const play = () => {
    cleanup()
    if (!container.isConnected) return
    const reduced = motion.matches
    const root = container.getBoundingClientRect()
    const current = items()
    const remaining = new Set(current.map((el) => el.getAttribute(keyAttr)))
    const style = win.getComputedStyle(container)
    const duration = durationMs(style.getPropertyValue("--sd-duration"))
    const exitDuration = durationMs(style.getPropertyValue("--sd-duration-fast"))
    const easing = style.getPropertyValue("--sd-ease").trim()
    const enterOffset = direction ? `${direction * 16}px 0` : "0 4px"
    const exitOffset = direction ? `${direction * -16}px 0` : "0 -4px"
    for (const el of current) {
      if (before.has(el.getAttribute(keyAttr))) continue
      running.get(el)?.cancel()
      const animation = el.animate(
        reduced
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { opacity: 0, translate: enterOffset },
              { opacity: 1, translate: "0 0" },
            ],
        { duration, easing },
      )
      running.set(el, animation)
      const onMotion = () => {
        if (motion.matches && !reduced) animation.cancel()
      }
      motion.addEventListener("change", onMotion)
      const clear = () => {
        motion.removeEventListener("change", onMotion)
        if (running.get(el) === animation) running.delete(el)
      }
      void animation.finished.then(clear, clear)
    }
    for (const [key, { rect, copy }] of before) {
      if (remaining.has(key) || !rect.width || !rect.height) continue
      // Keep the copy out of layout, hit testing, focus and agent discovery.
      const exit = container.ownerDocument.createElement("div")
      exit.setAttribute("data-sd-flip-exit", "")
      exit.setAttribute("data-agent-hidden", "")
      exit.setAttribute("aria-hidden", "true")
      exit.inert = true
      Object.assign(exit.style, {
        position: "absolute",
        pointerEvents: "none",
        margin: "0",
        left: `${rect.left - root.left + container.scrollLeft}px`,
        top: `${rect.top - root.top + container.scrollTop}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      })
      // Avoid duplicate document IDs even during the short exit.
      for (const nested of copy.querySelectorAll("[data-sd-flip-exit]")) nested.remove()
      copy.removeAttribute("id")
      for (const child of copy.querySelectorAll("[id]")) child.removeAttribute("id")
      Object.assign(copy.style, { width: "100%", height: "100%", margin: "0", translate: "none", transform: "none" })
      exit.append(copy)
      container.append(exit)
      const animation = exit.animate(
        reduced
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              { opacity: 1, translate: "0 0" },
              { opacity: 0, translate: exitOffset },
            ],
        { duration: exitDuration, easing },
      )
      const remove = () => exit.remove()
      const onMotion = () => {
        if (motion.matches) animation.cancel()
      }
      motion.addEventListener("change", onMotion)
      const clear = () => {
        motion.removeEventListener("change", onMotion)
        remove()
      }
      void animation.finished.then(clear, clear)
    }
  }
  const observer = new MutationObserver(play)
  observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: [keyAttr] })
  const timer = setTimeout(play, 120)
  pendingPresence.set(container, cleanup)
  const changed = direction ? mutate() : flipKeyed(container, liveSelector, keyAttr, mutate)
  if (!changed) cleanup()
  return changed
}
