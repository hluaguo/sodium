({ target, watch, watches = {}, accessibility = false, region, audit, bridgeSnapshots = true }) => {
  if (audit) return auditLayout(region || document.documentElement)
  const start = performance.now()
  const elapsed = () => Math.round((performance.now() - start) * 1000) / 1000
  const round = n => Math.round(n * 10) / 10
  const describe = el => el?.getAttribute?.("data-slot") || el?.localName || "document"
  const ids = new WeakMap()
  let nextId = 1
  function elementId(el) {
    if (!ids.has(el)) ids.set(el, "e" + nextId++)
    return ids.get(el)
  }
  function identify(el) {
    if (!(el instanceof Element)) return null
    const references = attribute => {
      const value = el.getAttribute(attribute)
      return value ? value.trim().split(/\s+/).map(id => ({ id, exists: !!el.ownerDocument.getElementById(id) })) : []
    }
    return { elementId: elementId(el), tag: el.localName, id: el.id || null,
      slot: el.getAttribute("data-slot"), role: el.getAttribute("role"), ariaLabel: el.getAttribute("aria-label"),
      labelledBy: references("aria-labelledby"), describedBy: references("aria-describedby") }
  }
  const watchTracks = Object.entries(watches).map(([label, selector]) => ({
    label, selector, samples: [], discardedSamples: 0, last: "",
  }))
  const domStateChanges = []
  let discardedDomStateChanges = 0
  const events = []
  let discardedEvents = 0
  const pointerTrace = []
  let discardedPointerEvents = 0
  const samples = []
  const animations = []
  const changes = []
  let virtualChanges = 0
  const inRegion = el => !region || (el instanceof Node && region.contains(el))
  const hiddenFromCapture = el => !region && el?.closest?.("[data-agent-hidden]")
  const regionRefs = new Set()
  function refInRegion(ref) {
    const el = window.sodiumElementOf?.(ref)
    return inRegion(el) || (el?.matches('input[aria-hidden="true"]') && inRegion(el.previousElementSibling))
  }
  function rememberRegionRefs() {
    if (!region || !bridgeSnapshots) return
    for (const entry of window.sodiumAgent?.snapshot() ?? []) {
      if (refInRegion(entry.ref)) regionRefs.add(entry.ref)
    }
  }
  rememberRegionRefs()
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches
  const unsubscribe = window.sodiumAgent?.subscribe?.(change => {
    if (region && !regionRefs.has(change.ref)) {
      if (bridgeSnapshots) {
        rememberRegionRefs()
        if (!regionRefs.has(change.ref)) return
      } else if (!refInRegion(change.ref)) return
    }
    if (change.source === "virtual") virtualChanges++
    if (changes.length < 80) changes.push({ ms: elapsed(), ref: change.ref, key: change.key, value: change.value, source: change.source })
  })
  const tracked = new Map()
  const preexisting = new WeakSet()
  const omitted = new WeakSet()
  let discardedAnimations = 0
  let actionStartedMs = null
  const controller = new AbortController()
  const interactionFindings = []
  let shiftScore = 0, burstScore = 0, burstStart = -Infinity, lastShift = -Infinity
  let largestShift
  function collectShifts(entries) {
    for (const entry of entries) {
      if (entry.hadRecentInput || entry.startTime < start) continue
      if (entry.startTime - lastShift >= 1000 || entry.startTime - burstStart >= 5000) {
        burstScore = 0
        burstStart = entry.startTime
      }
      if (!largestShift || entry.value > largestShift.value) largestShift = entry
      lastShift = entry.startTime
      burstScore += entry.value
      shiftScore = Math.max(shiftScore, burstScore)
    }
  }
  const shifts = new PerformanceObserver(list => collectShifts(list.getEntries()))
  shifts.observe({ type: "layout-shift", buffered: false })
  let pendingClick
  const actionableSelector = 'a[href],button,input,select,textarea,summary,label,[contenteditable=""],' +
    '[contenteditable="true"],[tabindex]:not([tabindex="-1"]),[role="button"],[role="link"],[role="tab"],' +
    '[role="option"],[role="radio"],[role="checkbox"],[role="switch"],[role="menuitem"],[role="menuitemcheckbox"],' +
    '[role="menuitemradio"],[role="combobox"],[role="slider"],[role="treeitem"],[role="gridcell"]'
  function actionable(node) {
    const el = node?.nodeType === 1 ? node : node?.parentElement
    if (!el) return false
    return !!el.closest(actionableSelector) || getComputedStyle(el).cursor === "pointer"
  }
  const endingSince = new Map()
  let endingsDirty = true
  const endings = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "childList") {
        endingsDirty = true
        for (const removed of record.removedNodes) {
          for (const el of endingSince.keys()) if (removed.contains(el)) endingSince.delete(el)
        }
      } else if (record.attributeName === "data-ending-style") {
        endingsDirty = true
        if (!record.target.hasAttribute("data-ending-style") || record.oldValue === null) endingSince.delete(record.target)
      }
    }
  })
  endings.observe(region || document, {subtree: true, childList: true, attributes: true, attributeOldValue: true,
    attributeFilter: ["data-ending-style"]})
  const commits = new MutationObserver(records => {
    if (!pendingClick || !records.some(record => inRegion(record.target))) return
    const latency = elapsed() - pendingClick.ms
    if (latency > 50 && !interactionFindings.some(f => f.issue === "slow-click-commit")) {
      interactionFindings.push({ issue: "slow-click-commit", target: pendingClick.target, latencyMs: round(latency) })
    }
    pendingClick = null
  })
  commits.observe(document, {subtree: true, childList: true, attributes: true, characterData: true})
  const transitionNames = new Set()
  function inspectTransition(animations) {
    if (!document.activeViewTransition) return
    const names = new Set(["root"])
    for (const animation of animations) {
      const pseudo = animation.effect?.pseudoElement || animation.effect?.target?.type || ""
      const match = pseudo.match(/::view-transition-(?:group|old|new)\((.+)\)/)
      if (match) names.add(match[1])
    }
    for (const name of names) {
      if (transitionNames.has(name)) continue
      const layer = side => getComputedStyle(document.documentElement, `::view-transition-${side}(${name})`)
      const old = layer("old"), incoming = layer("new")
      if (![old, incoming].every(s => s.width.endsWith("px") && s.height.endsWith("px") &&
          parseFloat(s.width) > 0 && parseFloat(s.height) > 0) ||
          old.display === "none" || incoming.display === "none" || Number(old.opacity) === 0) continue
      const exit = animations.some(a => {
        const pseudo = a.effect?.pseudoElement || a.effect?.target?.type
        return pseudo === `::view-transition-old(${name})` && a.effect.getComputedTiming().activeDuration > 0 &&
          a.playState === "running" && a.animationName !== "-ua-mix-blend-mode-plus-lighter"
      })
      if (!exit && transitionNames.size < 8) {
        transitionNames.add(name)
        interactionFindings.push({issue: "view-transition-ghosting", name, ms: elapsed()})
      }
    }
  }
  const stateAttributes = ["aria-expanded", "aria-selected", "aria-checked", "aria-pressed",
    "aria-hidden", "aria-disabled", "aria-modal", "aria-busy", "aria-activedescendant",
    "aria-valuenow", "aria-valuetext", "hidden", "inert", "disabled", "open", "checked", "selected"]
  const stateObserver = accessibility ? new MutationObserver(records => {
    const nextValues = new WeakMap()
    const afterValues = new Map()
    for (const mutation of [...records].reverse()) {
      let values = nextValues.get(mutation.target)
      if (!values) {
        values = new Map()
        nextValues.set(mutation.target, values)
      }
      afterValues.set(mutation, values.has(mutation.attributeName)
        ? values.get(mutation.attributeName) : mutation.target.getAttribute(mutation.attributeName))
      values.set(mutation.attributeName, mutation.oldValue)
    }
    for (const mutation of records) {
      const el = mutation.target
      if (!inRegion(el) || hiddenFromCapture(el)) continue
      if (domStateChanges.length >= 1200) {
        discardedDomStateChanges++
        continue
      }
      domStateChanges.push({ ms: elapsed(), element: identify(el), attribute: mutation.attributeName,
        before: mutation.oldValue, after: afterValues.get(mutation) })
    }
  }) : null
  stateObserver?.observe(document.documentElement, {
    subtree: true, attributes: true, attributeOldValue: true, attributeFilter: stateAttributes,
  })
  let raf
  let last = ""
  let firstRect
  let maxTargetTravel = 0
  const metadata = new Set(["offset", "computedOffset", "easing", "composite"])
  const lifecycleTypes = ["transitionrun", "transitionstart", "transitionend", "transitioncancel", "animationstart", "animationend", "animationcancel", "animationiteration"]
  const listened = new WeakSet()
  const delivered = new WeakSet()
  function onEvent(event) {
    if (delivered.has(event)) return
    delivered.add(event)
    const { type } = event
    if (!inRegion(event.target) && !(lifecycleTypes.includes(type) && listened.has(event.target)) &&
        !(type === "scroll" && (event.target === document || event.target.contains?.(region)))) return
    if (type === "click" && actionable(event.target)) {
      commits.takeRecords()
      pendingClick = {ms: event.timeStamp - start, target: describe(event.target)}
    }
    if (hiddenFromCapture(event.target)) return
    if (events.length >= 2400) {
      discardedEvents++
      return
    }
    const entry = { ms: elapsed(), type, target: describe(event.target), element: identify(event.target) }
    if (type === "focusin" || type === "focusout") {
      entry.ms = Math.round((event.timeStamp - start) * 1000) / 1000
      entry.relatedElement = identify(event.relatedTarget)
    }
    if (event instanceof MouseEvent) {
      entry.x = round(event.clientX)
      entry.y = round(event.clientY)
    }
    if (event instanceof WheelEvent) {
      entry.deltaX = event.deltaX
      entry.deltaY = event.deltaY
      entry.deltaMode = event.deltaMode
    }
    if (type.startsWith("transition") || type.startsWith("animation")) {
      entry.ms = Math.round((event.timeStamp - start) * 1000) / 1000
      entry.elapsedTimeMs = event.elapsedTime * 1000
      entry.pseudoElement = event.pseudoElement
      if (type.startsWith("transition")) entry.property = event.propertyName
      else entry.animationName = event.animationName
    }
    if (type === "scroll") {
      const el = event.target === document ? document.scrollingElement : event.target
      entry.x = round(el.scrollLeft)
      entry.y = round(el.scrollTop)
    }
    events.push(entry)
  }
  function onPointer(event) {
    if (event.type === "pointerout" && event.relatedTarget) return
    if (pointerTrace.length >= 1200) {
      discardedPointerEvents++
      return
    }
    pointerTrace.push({
      ms: Math.round((event.timeStamp - start) * 1000) / 1000,
      type: event.type, target: describe(event.target), x: round(event.clientX), y: round(event.clientY),
      buttons: event.buttons, inRegion: inRegion(event.target),
      insideViewport: event.clientX >= 0 && event.clientX < innerWidth && event.clientY >= 0 && event.clientY < innerHeight,
    })
  }
  for (const type of ["pointermove", "pointerdown", "pointerup", "pointerout"]) {
    document.addEventListener(type, onPointer, { capture: true, passive: true, signal: controller.signal })
  }
  for (const type of ["pointerover", "pointerout", "pointerdown", "pointerup", "click", "keydown", "input", "focusin", "focusout", "wheel", "scroll", ...lifecycleTypes]) {
    document.addEventListener(type, onEvent, { capture: true, passive: true, signal: controller.signal })
  }
  function relevant(animation) {
    const effect = animation.effect
    return effect instanceof KeyframeEffect && inRegion(effect.target) && !hiddenFromCapture(effect.target)
  }
  function unfinished() {
    return document.getAnimations().filter(animation =>
      relevant(animation) && !preexisting.has(animation) &&
      Number.isFinite(animation.effect.getComputedTiming().endTime) &&
      (animation.pending || animation.playState === "running"))
  }
  function readElement(el) {
    if (!el?.isConnected) return { element: null, rect: null }
    const rect = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    return {
      element: identify(el), rect: [rect.x, rect.y, rect.width, rect.height].map(round),
      layoutSize: el instanceof HTMLElement ? [el.offsetWidth, el.offsetHeight] : null,
      opacity: style.opacity, transform: style.transform, scale: style.scale,
      translate: style.translate, rotate: style.rotate,
      display: style.display, visibility: style.visibility, filter: style.filter,
      backdropFilter: style.backdropFilter, clipPath: style.clipPath, borderRadius: style.borderRadius,
      overflow: [style.overflowX, style.overflowY], transformOrigin: style.transformOrigin,
      backgroundColor: style.backgroundColor, color: style.color,
      boxShadow: style.boxShadow, zIndex: style.zIndex,
    }
  }
  function sampleWatches(ms) {
    for (const track of watchTracks) {
      const matches = document.querySelectorAll(track.selector)
      const state = { matchCount: matches.length, ...readElement(matches.length === 1 ? matches[0] : null) }
      const signature = JSON.stringify(state)
      if (signature === track.last) continue
      track.last = signature
      const point = { ms, ...state }
      if (track.samples.length < 300) track.samples.push(point)
      else {
        track.samples[299] = point
        track.discardedSamples++
      }
    }
  }
  function sampleEndings(ms) {
    if (!endingsDirty && (!region || region.isConnected)) return
    endingsDirty = false
    const root = region || document
    for (const el of endingSince.keys()) {
      if (!el.isConnected || !root.contains(el) || !el.hasAttribute("data-ending-style")) endingSince.delete(el)
    }
    const ending = root.querySelectorAll("[data-ending-style]")
    if (region?.isConnected && region.hasAttribute("data-ending-style") && !endingSince.has(region)) endingSince.set(region, ms)
    for (const el of ending) if (el.isConnected && !endingSince.has(el)) endingSince.set(el, ms)
  }
  function sample(final = false) {
    const ms = elapsed()
    sampleEndings(ms)
    const el = watch ? document.querySelector(watch) : (target && inRegion(target) ? target : region)
    const rect = el?.isConnected ? el.getBoundingClientRect() : null
    const state = {
      focus: describe(document.activeElement),
      focusedElement: identify(document.activeElement),
      scroll: [round(scrollX), round(scrollY)],
      ...readElement(el),
    }
    if (rect) {
      firstRect ??= rect
      maxTargetTravel = Math.max(maxTargetTravel, Math.hypot(rect.x - firstRect.x, rect.y - firstRect.y))
    }
    const signature = JSON.stringify(state)
    if (signature !== last || final) {
      if (samples.length < 300) samples.push({ ms, ...state })
      else if (final) samples[299] = { ms, ...state }
    }
    last = signature
    sampleWatches(ms)
    const liveAnimations = document.getAnimations()
    inspectTransition(liveAnimations)
    for (const animation of liveAnimations) {
      if (!relevant(animation)) continue
      if (actionStartedMs === null) preexisting.add(animation)
      if (tracked.has(animation) || omitted.has(animation)) continue
      if (animations.length >= 600) {
        omitted.add(animation)
        discardedAnimations++
        continue
      }
      const effect = animation.effect
      const frames = effect.getKeyframes()
      const timing = effect.getTiming()
      const record = {
        ms, target: describe(effect.target), element: identify(effect.target),
        parentElementId: effect.target?.parentElement ? elementId(effect.target.parentElement) : null,
        name: animation.animationName || animation.transitionProperty || "WAAPI",
        properties: [...new Set(frames.flatMap(frame => Object.keys(frame).filter(key => !metadata.has(key))))],
        durationMs: timing.duration, delayMs: timing.delay,
        easing: [...new Set([timing.easing, ...frames.map(frame => frame.easing)])],
        preexisting: actionStartedMs === null,
        finite: Number.isFinite(effect.getComputedTiming().endTime),
        progress: [],
        terminalEvents: [],
      }
      if (effect.target && !listened.has(effect.target)) {
        listened.add(effect.target)
        for (const type of lifecycleTypes) {
          effect.target.addEventListener(type, onEvent, { signal: controller.signal })
        }
      }
      for (const type of ["finish", "cancel", "remove"]) {
        animation.addEventListener(type, event => {
          record.terminalEvents.push({
            type, ms: Math.round((event.timeStamp - start) * 1000) / 1000,
            currentTimeMs: typeof event.currentTime === "number" ? event.currentTime : null,
          })
        }, { signal: controller.signal })
      }
      animations.push(record)
      tracked.set(animation, record)
    }
    for (const [animation, record] of tracked) {
      if (typeof animation.startTime === "number") record.timelineStartMs = round(animation.startTime - start)
      const timing = animation.effect?.getComputedTiming()
      const progress = timing?.progress ?? null
      const status = animation.pending ? "pending" : animation.playState
      const previous = record.progress.at(-1)
      if (!previous || previous.status !== status ||
          previous.iteration !== timing?.currentIteration ||
          (progress !== null && Math.abs(progress - (previous.progress ?? 0)) >= .05)) {
        const point = { ms: elapsed(), progress, status, iteration: timing?.currentIteration ?? null }
        if (record.progress.length < 60) record.progress.push(point)
        else record.progress[59] = point
      }
      record.status = status
      if (status === "finished" || status === "idle") record.endedMs ??= elapsed()
    }
  }
  function tick() { sample(); raf = requestAnimationFrame(tick) }
  tick()
  const stop = () => {
    cancelAnimationFrame(raf)
    controller.abort()
    endings.disconnect()
    stateObserver?.disconnect()
    unsubscribe?.()
    sample(true)
    for (const [el, since] of endingSince) {
      const observedMs = round(elapsed() - since)
      if (observedMs >= 1000) interactionFindings.push({issue: "persistent-ending-style", element: identify(el), observedMs})
    }
    collectShifts(shifts.takeRecords())
    shifts.disconnect()
    commits.disconnect()
    if (shiftScore > 0.01) {
      const sources = largestShift.sources.slice(0, 3).map(source => {
        const el = source.node
        return el?.id ? "#" + CSS.escape(el.id) : describe(el)
      })
      interactionFindings.push({issue: "layout-shift", score: Number(shiftScore.toFixed(4)),
        largestShiftMs: round(largestShift.startTime - start), sources})
    }
    return {
      interactionFindings,
      ...(virtualChanges ? {bridgeSourceNote: {
        source: "virtual", count: virtualChanges,
        message: "The ui-sdk bridge classified these state changes as virtual. Trusted browser events can also receive this label."
      }} : {}),
      events, discardedEvents, pointerTrace, discardedPointerEvents, samples, animations, discardedAnimations, changes,
      elementTracks: watchTracks.map(({ last, ...track }) => track),
      domStateChanges, discardedDomStateChanges,
      reducedMotion, actionStartedMs, captureEndedMs: elapsed(), maxObservedTravelPx: round(maxTargetTravel),
      unfinishedAnimations: unfinished().map(a => a.animationName || a.transitionProperty || "WAAPI"),
    }
  }
  stop.epochMs = performance.timeOrigin + start
  stop.markAction = () => { sample(); actionStartedMs = elapsed() }
  stop.pending = () => unfinished().length > 0 || [...endingSince.values()].some(since => elapsed() - since < 1000)
  return stop

  function auditLayout(root) {
    const controls = 'button,a[href],input,select,textarea,[role="button"],[role="tab"],[role="option"],[role="radio"]'
    const elements = [root, ...root.querySelectorAll("*")]
    const findings = [], counts = {}
    const styles = new WeakMap(), bounds = new WeakMap(), clips = new WeakMap(), selectors = new WeakMap()
    function style(el) {
      if (!styles.has(el)) styles.set(el, getComputedStyle(el))
      return styles.get(el)
    }
    function rect(el) {
      if (!bounds.has(el)) bounds.set(el, el.getBoundingClientRect())
      return bounds.get(el)
    }
    function selector(el) {
      if (selectors.has(el)) return selectors.get(el)
      if (el.id) return "#" + CSS.escape(el.id)
      const parts = []
      for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
        if (node.id) {
          parts.unshift("#" + CSS.escape(node.id))
          break
        }
        let i = 1
        for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
          if (sibling.localName === node.localName) i++
        }
        parts.unshift(node.localName + ":nth-of-type(" + i + ")")
      }
      const path = parts.join(" > ")
      selectors.set(el, path)
      return path
    }
    function flag(issue, el, details) {
      counts[issue] = (counts[issue] || 0) + 1
      if (counts[issue] <= 3) findings.push({issue, selector: selector(el), ...details})
    }
    const viewport = {left: 0, top: 0, right: innerWidth, bottom: innerHeight}
    function intersect(a, b, x = true, y = true) {
      return {left: x ? Math.max(a.left, b.left) : a.left, right: x ? Math.min(a.right, b.right) : a.right,
              top: y ? Math.max(a.top, b.top) : a.top, bottom: y ? Math.min(a.bottom, b.bottom) : a.bottom}
    }
    const hasArea = r => r.right > r.left && r.bottom > r.top
    const topLayer = ":popover-open, :modal, :fullscreen"
    function ancestorClip(el) {
      const parent = el.parentElement
      if (!parent || el.matches(topLayer)) return viewport
      if (!clips.has(parent)) {
        const css = style(parent)
        clips.set(parent, intersect(ancestorClip(parent), rect(parent),
          css.overflowX !== "visible", css.overflowY !== "visible"))
      }
      return clips.get(parent)
    }
    function painted(el) {
      return el.checkVisibility({opacityProperty: true, visibilityProperty: true}) && hasArea(rect(el))
    }
    function canReveal(control, boundary) {
      const box = rect(control)
      let left = box.left, right = box.left
      for (let child = control; child !== boundary; child = child.parentElement) {
        if (style(child).position === "fixed") return false
        const node = child.parentElement, css = style(node)
        if (node !== boundary && css.overflowX === "visible") continue
        const bounds = rect(node)
        const scale = node.offsetWidth ? bounds.width / node.offsetWidth : 1
        const start = bounds.left + node.clientLeft * scale
        if (css.overflowX === "auto" || css.overflowX === "scroll") {
          const range = node.scrollWidth - node.clientWidth
          const offset = node.scrollLeft + (css.direction === "rtl" ? range : 0)
          left -= (range - offset) * scale
          right += offset * scale
        }
        left = Math.max(left, start)
        right = Math.min(right, start + node.clientWidth * scale - box.width)
        if (left > right + 1) return false
      }
      return true
    }
    const interactive = []
    const modal = document.querySelector(":modal")
    const overflow = document.documentElement.scrollWidth - innerWidth
    const offenders = []
    for (const el of elements) {
      if (!painted(el)) continue
      const box = rect(el), css = style(el)
      if (overflow > 1 && root === document.documentElement && box.right > innerWidth + 1 &&
          el !== root && !(el.parentElement && el.parentElement !== document.documentElement &&
          rect(el.parentElement).right >= box.right && rect(el.parentElement).right > innerWidth + 1)) {
        let clipped = false
        for (let parent = el.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
          if (style(parent).overflowX !== "visible" && rect(parent).right <= innerWidth + 1) {
            clipped = true
            break
          }
        }
        if (!clipped) offenders.push(el)
      }
      const visible = intersect(ancestorClip(el), box)
      if (!hasArea(visible)) continue
      if (el.matches(controls)) {
        if (!el.closest("[inert]") && (!modal || modal.contains(el))) interactive.push({el, box: visible})
        if (el.matches('a,button,label,[role="button"],[role="tab"],[role="radio"]')) checkWords(el)
      } else if (el.matches("label")) checkWords(el)
      if (el !== document.body && el !== document.documentElement &&
          (css.overflowX !== "visible" || css.maskImage !== "none") && el.children.length) {
        for (const child of el.querySelectorAll(controls)) {
          if (!painted(child) || child.closest(topLayer) !== el.closest(topLayer)) continue
          const r = rect(child)
          if (r.bottom <= visible.top || r.top >= visible.bottom) continue
          if ((r.right > box.right + 1 || r.left < box.left - 1) && !canReveal(child, el)) {
            flag("clipped-overflow", el, {control: selector(child), label: label(child)})
            break
          }
        }
      }
      if (css.transform !== "none" || css.scale !== "none") {
        const m = new DOMMatrixReadOnly(css.transform === "none" ? undefined : css.transform)
        const scale = css.scale.split(" ").map(v => v.endsWith("%") ? parseFloat(v) / 100 : Number(v))
        const sx = css.scale === "none" ? 1 : scale[0], sy = scale[1] ?? sx
        const factor = Math.min(Math.abs(sx) * Math.hypot(m.a, m.b), Math.abs(sy) * Math.hypot(m.c, m.d))
        if (factor < .7 && (el.matches(controls) || el.querySelector(controls))) {
          flag("scaled-down-content", el, {scale: +factor.toFixed(3)})
        }
      }
      if (css.display === "grid" || css.display === "inline-grid") checkGrid(el, css, box)
    }
    if (overflow > 1 && root === document.documentElement) {
      offenders.sort((a, b) => rect(b).right - rect(a).right)
      flag("horizontal-overflow", root, {overflowPx: overflow, offenders: offenders.slice(0, 3).map(selector)})
    }
    interactive.sort((a, b) => a.box.left - b.box.left)
    for (let i = 0; i < interactive.length; i++) {
      const a = interactive[i]
      for (let j = i + 1; j < interactive.length && interactive[j].box.left < a.box.right - 1; j++) {
        const b = interactive[j]
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue
        if (adornment(a, b) || adornment(b, a)) continue
        const overlap = intersect(a.box, b.box)
        if (overlap.bottom - overlap.top > 1 && overlap.right - overlap.left > 1) {
          if (a.el.closest(topLayer) !== b.el.closest(topLayer)) continue
          flag("control-overlap", a.el, {other: selector(b.el), label: label(a.el), otherLabel: label(b.el)})
        }
      }
    }
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
    return {findings, auditSummary: {audited: true, total, byIssue: counts, omitted: total - findings.length}}

    function adornment(field, item) {
      if (!field.el.matches('textarea,input:not([type="button"],[type="submit"],[type="reset"],[type="checkbox"],' +
          '[type="radio"],[type="range"],[type="color"],[type="file"],[type="image"])')) return false
      const r = rect(field.el), css = style(field.el), px = v => parseFloat(v) || 0
      const b = item.box
      if (b.left < r.left - 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.bottom > r.bottom + 1) return false
      const content = {left: r.left + px(css.borderLeftWidth) + px(css.paddingLeft),
                       right: r.right - px(css.borderRightWidth) - px(css.paddingRight),
                       top: r.top + px(css.borderTopWidth) + px(css.paddingTop),
                       bottom: r.bottom - px(css.borderBottomWidth) - px(css.paddingBottom)}
      const shared = intersect(b, content)
      return !(shared.right - shared.left > 1 && shared.bottom - shared.top > 1)
    }
    function label(el) {
      return (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 80)
    }
    function checkWords(el) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const range = document.createRange()
      range.selectNodeContents(el)
      const lines = [...range.getClientRects()].filter(r => r.width && r.height)
      if (!lines.length) return
      if (!el.childElementCount && !lines.some(r => r.top >= lines[0].bottom - 2)) return
      const clippedLines = lines.length > 1 && style(el).overflowY !== "visible" &&
        lines.some(r => r.top < rect(el).top - 1 || r.bottom > rect(el).bottom + 1)
      while (walker.nextNode()) {
        const node = walker.currentNode
        if (node.parentElement !== el && !painted(node.parentElement)) continue
        for (const match of node.data.matchAll(/[\p{Letter}\p{Mark}\p{Number}]{2,}/gu)) {
          if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(match[0])) continue
          range.setStart(node, match.index)
          range.setEnd(node, match.index + match[0].length)
          const lines = [...range.getClientRects()].filter(r => r.width && r.height)
          if (lines.some(r => r.top >= lines[0].bottom - 2)) {
            flag("mid-word-break", el, {word: match[0].slice(0, 60)})
            return
          }
        }
      }
      if (clippedLines) flag("mid-word-break", el, {reason: "wrapped label exceeds control height"})
    }
    function checkGrid(el, css, box) {
      const children = [...el.children].filter(c => painted(c) && !["absolute", "fixed"].includes(style(c).position))
      if (children.length < 3 || css.writingMode !== "horizontal-tb") return
      function tracks(template, gap, start, available, align, reverse) {
        const tokens = template.replace(/\[[^\]]*\]/g, "").trim().split(/\s+/)
        if (!tokens.every(t => /^\d+(?:\.\d+)?px$/.test(t))) return []
        const sizes = tokens.map(t => parseFloat(t))
        if (reverse) sizes.reverse()
        const free = available - sizes.reduce((a, b) => a + b, 0) - gap * (sizes.length - 1)
        if (align === "center") start += free / 2
        else if (align === "right" || (!reverse && align === "end") ||
                 (reverse && ["normal", "start", "stretch"].includes(align))) start += free
        else if (free > 0) {
          if (align === "space-evenly") {
            gap += free / (sizes.length + 1)
            start += free / (sizes.length + 1)
          } else if (align === "space-around") {
            gap += free / sizes.length
            start += free / (2 * sizes.length)
          } else if (align === "space-between" && sizes.length > 1) {
            gap += free / (sizes.length - 1)
          }
        }
        return sizes.map(size => {
          const low = start
          start += size + gap
          return [low, low + size]
        }).filter(([low, high]) => high > low)
      }
      const px = value => parseFloat(value) || 0
      if (Math.abs(box.width - el.offsetWidth) > 1 || Math.abs(box.height - el.offsetHeight) > 1) return
      const columns = tracks(css.gridTemplateColumns, px(css.columnGap), box.left + el.clientLeft + px(css.paddingLeft),
        el.clientWidth - px(css.paddingLeft) - px(css.paddingRight), css.justifyContent, css.direction === "rtl")
      const rows = tracks(css.gridTemplateRows, px(css.rowGap), box.top + el.clientTop + px(css.paddingTop),
        el.clientHeight - px(css.paddingTop) - px(css.paddingBottom), css.alignContent, false)
      if (columns.length < 2 || !rows.length) return
      function intersecting(tracks, start, end) {
        let low = 0, high = tracks.length
        while (low < high) {
          const middle = (low + high) >>> 1
          if (tracks[middle][1] <= start + .01) low = middle + 1
          else high = middle
        }
        const indices = []
        while (low < tracks.length && tracks[low][0] < end - .01) indices.push(low++)
        return indices
      }
      const columnFlow = css.gridAutoFlow.includes("column")
      const rtl = css.direction === "rtl"
      const occupied = new Set()
      let last = -1
      for (const child of children) {
        const r = rect(child)
        const xs = intersecting(columns, r.left, r.right)
        for (const y of intersecting(rows, r.top, r.bottom)) {
          for (const x of xs) {
            const column = rtl ? columns.length - 1 - x : x
            const index = columnFlow ? column * rows.length + y : y * columns.length + column
            occupied.add(index)
            last = Math.max(last, index)
          }
        }
      }
      const emptyCells = columns.length * rows.length - occupied.size
      if (!emptyCells) return
      const trailingCells = columns.length * rows.length - last - 1
      const examples = []
      for (let i = 0; examples.length < Math.min(3, emptyCells); i++) {
        if (occupied.has(i)) continue
        const row = columnFlow ? i % rows.length : Math.floor(i / columns.length)
        const column = columnFlow ? Math.floor(i / rows.length) : i % columns.length
        examples.push({row: row + 1, column: column + 1})
      }
      flag("grid-empty-holes", el, {columns: columns.length, rows: rows.length, emptyCells,
        interiorCells: emptyCells - trailingCells, trailingCells, flow: css.gridAutoFlow, examples})
    }
  }
}
