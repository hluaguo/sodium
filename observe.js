// Runs inside the inspected page. The handle owns all listeners for one capture.
({ target, watch, watches = {}, accessibility = false, region }) => {
  const start = performance.now()
  const elapsed = () => Math.round((performance.now() - start) * 1000) / 1000
  const round = n => Math.round(n * 10) / 10
  const describe = el => el?.getAttribute?.("data-slot") || el?.localName || "document"
  const ids = new WeakMap()
  let nextId = 1
  function identify(el) {
    if (!(el instanceof Element)) return null
    if (!ids.has(el)) ids.set(el, "e" + nextId++)
    const references = attribute => {
      const value = el.getAttribute(attribute)
      return value ? value.trim().split(/\s+/).map(id => ({ id, exists: !!el.ownerDocument.getElementById(id) })) : []
    }
    return { elementId: ids.get(el), tag: el.localName, id: el.id || null,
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
  const inRegion = el => !region || (el instanceof Node && region.contains(el))
  const regionRefs = new Set()
  function rememberRegionRefs() {
    if (!region) return
    for (const entry of window.sodiumAgent?.snapshot() ?? []) {
      const el = window.sodiumElementOf?.(entry.ref)
      if (inRegion(el) || (el?.matches('input[aria-hidden="true"]') && inRegion(el.previousElementSibling))) {
        regionRefs.add(entry.ref)
      }
    }
  }
  rememberRegionRefs()
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches
  const unsubscribe = window.sodiumAgent?.subscribe?.(change => {
    if (region && !regionRefs.has(change.ref)) {
      rememberRegionRefs()
      if (!regionRefs.has(change.ref)) return
    }
    if (changes.length < 80) changes.push({ ms: elapsed(), ref: change.ref, key: change.key, value: change.value, source: change.source })
  })
  const tracked = new Map()
  const preexisting = new WeakSet()
  const omitted = new WeakSet()
  let discardedAnimations = 0
  let actionStartedMs = null
  const controller = new AbortController()
  const stateAttributes = ["aria-expanded", "aria-selected", "aria-checked", "aria-pressed",
    "aria-hidden", "aria-disabled", "aria-modal", "aria-busy", "aria-activedescendant",
    "aria-valuenow", "aria-valuetext", "hidden", "inert", "disabled", "open", "checked", "selected"]
  const stateObserver = accessibility ? new MutationObserver(records => {
    // A single delivery can contain several writes to the same attribute.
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
      if (!inRegion(el) || el.closest("[data-agent-hidden]")) continue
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
    if (event.target?.closest?.("[data-agent-hidden]")) return
    if (!inRegion(event.target) && !(lifecycleTypes.includes(type) && listened.has(event.target)) &&
        !(type === "scroll" && (event.target === document || event.target.contains?.(region)))) return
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
    return effect instanceof KeyframeEffect && inRegion(effect.target) && !effect.target?.closest("[data-agent-hidden]")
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
  function sample() {
    const ms = elapsed()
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
    if (signature !== last && samples.length < 300) samples.push({ ms, ...state })
    last = signature
    sampleWatches(ms)
    for (const animation of document.getAnimations()) {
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
        ms: elapsed(), target: describe(effect.target), element: identify(effect.target), name: animation.animationName || animation.transitionProperty || "WAAPI",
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
    stateObserver?.disconnect()
    unsubscribe?.()
    sample()
    return {
      events, discardedEvents, pointerTrace, discardedPointerEvents, samples, animations, discardedAnimations, changes,
      elementTracks: watchTracks.map(({ last, ...track }) => track),
      domStateChanges, discardedDomStateChanges,
      reducedMotion, actionStartedMs, captureEndedMs: elapsed(), maxObservedTravelPx: round(maxTargetTravel),
      unfinishedAnimations: unfinished().map(a => a.animationName || a.transitionProperty || "WAAPI"),
    }
  }
  stop.epochMs = performance.timeOrigin + start
  stop.markAction = () => { sample(); actionStartedMs = elapsed() }
  stop.pending = () => unfinished().length > 0
  return stop
}
