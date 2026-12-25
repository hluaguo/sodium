import assert from "node:assert/strict"
import { test } from "node:test"
import { flickSounds } from "../registry/shared/lib/sodium-flick.ts"
import { attachInterfaceSounds, createConfirmedSound } from "../registry/shared/lib/sodium-interface-sounds.ts"
import { setSoundEnabled, soundEnabled } from "../registry/shared/lib/sodium-sound.ts"
import { createSnap, snapSounds } from "../registry/shared/lib/sodium-snap.ts"

test("cancelling a drag resets Snap silently and the next drag lands once", (t) => {
  const land = t.mock.method(snapSounds, "land")
  const attributes = new Set<string>()
  const properties = new Map<string, string>()
  const track = {
    offsetWidth: 100,
    lastElementChild: { offsetWidth: 100 },
    getBoundingClientRect: () => ({ left: 0, width: 100 }),
    style: { setProperty: (name: string, value: string) => properties.set(name, value) },
    setAttribute: (name: string) => attributes.add(name),
    hasAttribute: (name: string) => attributes.has(name),
    removeAttribute: (name: string) => attributes.delete(name),
  } as unknown as HTMLElement
  const input = Object.assign(new EventTarget(), { min: "0", max: "4", valueAsNumber: 2 }) as HTMLInputElement
  const pointer = (type: string, pointerId = 1) =>
    input.dispatchEvent(Object.assign(new Event(type), { pointerId, clientX: 75 }))
  const previous = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: false }) as MediaQueryList
  const detach = createSnap(track, input)
  t.after(() => {
    detach()
    globalThis.matchMedia = previous
  })

  pointer("pointerdown")
  pointer("pointermove")
  assert.equal(properties.get("--snap"), "0.75")
  assert.ok(attributes.has("data-snapping"))
  pointer("pointercancel")
  pointer("pointerup")
  assert.equal(properties.get("--snap"), "0.5")
  assert.ok(!attributes.has("data-snapping"))
  assert.equal(land.mock.callCount(), 0)

  pointer("pointerdown")
  pointer("pointermove")
  pointer("pointerup", 2)
  assert.equal(land.mock.callCount(), 0)
  pointer("pointerup")
  pointer("pointerup")
  assert.equal(land.mock.callCount(), 1)
})

test("only a live local confirmation sounds, once, even when the host replies twice", (t) => {
  const enabled = soundEnabled()
  t.after(() => setSoundEnabled(enabled))
  setSoundEnabled(true)
  const play = t.mock.fn()
  const trace: [string, symbol][] = []
  const cue = createConfirmedSound({} as HTMLElement, play, (outcome, token) => trace.push([outcome, token]))
  const rollback = cue.begin()
  cue.cancel(rollback)
  cue.confirm(rollback)
  const stale = cue.begin()
  const current = cue.begin()
  cue.confirm(stale)
  cue.cancel(stale)
  const foreign = createConfirmedSound({} as HTMLElement, play).begin()
  cue.confirm(foreign)
  assert.equal(play.mock.callCount(), 0)
  cue.confirm(current)
  cue.confirm(current)
  assert.equal(play.mock.callCount(), 1)
  assert.deepEqual(trace, [
    ["cancelled", rollback],
    ["suppressed", rollback],
    ["cancelled", stale],
    ["suppressed", stale],
    ["suppressed", stale],
    ["suppressed", foreign],
    ["accepted", current],
    ["suppressed", current],
  ])
})

test("muting, replacing or disposing the cue cannot leave a playable confirmation", (t) => {
  const enabled = soundEnabled()
  t.after(() => setSoundEnabled(enabled))
  const target = {} as HTMLElement
  const play = t.mock.fn()
  const first = createConfirmedSound(target, play)
  setSoundEnabled(false)
  const muted = first.begin()
  first.confirm(muted)
  setSoundEnabled(true)
  first.confirm(muted)
  const old = first.begin()
  const next = createConfirmedSound(target, play)
  first.confirm(old)
  first.dispose()
  assert.equal(play.mock.callCount(), 0)
  next.confirm(next.begin())
  const pending = next.begin()
  next.dispose()
  next.confirm(pending)
  assert.equal(play.mock.callCount(), 1)
})

test("host-managed controls bypass automatic sounds for optimistic and programmatic mutations", async (t) => {
  const enabled = soundEnabled()
  const previous = globalThis.MutationObserver
  let notify: MutationCallback
  globalThis.MutationObserver = class {
    constructor(callback: MutationCallback) {
      notify = callback
    }
    observe() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  const target = Object.assign(new EventTarget(), {
    getAttribute: (name: string) => (name === "role" ? "switch" : "true"),
  }) as HTMLElement
  const changed = () =>
    notify(
      [{ target, attributeName: "aria-checked", oldValue: "false" } as unknown as MutationRecord],
      {} as MutationObserver,
    )
  const detach = attachInterfaceSounds(target)
  t.after(() => {
    detach()
    setSoundEnabled(enabled)
    globalThis.MutationObserver = previous
  })
  setSoundEnabled(true)
  const on = t.mock.method(flickSounds, "on")
  const cue = createConfirmedSound(target, flickSounds.on)
  changed()
  const token = cue.begin()
  changed()
  cue.cancel(token)
  changed()
  assert.equal(on.mock.callCount(), 0)
  cue.confirm(cue.begin())
  changed()
  assert.equal(on.mock.callCount(), 1)
  queueMicrotask(changed)
  cue.dispose()
  await Promise.resolve()
  assert.equal(on.mock.callCount(), 1)
  changed()
  assert.equal(on.mock.callCount(), 2)
})
