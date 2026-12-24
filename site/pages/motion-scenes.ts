import { attachKnock, knock } from "@registry/shared/examples/sound"
import { attachBoard } from "@registry/shared/examples/flap"
import { attachSwitch } from "@registry/shared/examples/flick"
import { attachChoices } from "@registry/shared/examples/glide"
import { attachPanel } from "@registry/shared/examples/grow"
import { attachCopied } from "@registry/shared/examples/confirm"
import { attachCode } from "@registry/shared/examples/refuse"
import { attachRemovable } from "@registry/shared/examples/leave"
import { attachPriorities } from "@registry/shared/examples/move"
import { attachDelete } from "@registry/shared/examples/hold"
import { flapSounds } from "@/lib/sodium-flap"
import { flickSounds } from "@/lib/sodium-flick"
import { glideSounds } from "@/lib/sodium-glide"
import { growSounds } from "@/lib/sodium-grow"
import { confirmSounds } from "@/lib/sodium-confirm"
import { refuseSounds } from "@/lib/sodium-refuse"
import { leaveSounds } from "@/lib/sodium-leave"
import { moveSounds } from "@/lib/sodium-move"
import { holdSounds } from "@/lib/sodium-hold"
import type { Samples, Sound } from "@/lib/sodium-sound"
import { waveform } from "./waveform"

export type Playable = { label: string; play: () => unknown; samples: () => Samples }
type Mounted = { stop: () => void; play: () => void; rest?: () => void }
type Scene = {
  html: string
  sounds: Playable[]
  steady?: boolean
  mount: (root: HTMLElement) => Mounted
}

const sound = (label: string, play: Sound): Playable => ({ label, play, samples: play.samples })
const rows = (names: string[], action: string, label: (name: string) => string) =>
  names.map((name) => `<li>${name}<button type="button" aria-label="${label(name)}">${action}</button></li>`).join("")

export const scenes: Record<string, Scene> = {
  flap: {
    html: `<div class="board"></div><button type="button" class="solid">Next message</button>`,
    sounds: [sound("Land", flapSounds.land)],
    mount(root) {
      const next = root.querySelector("button")!
      return { stop: attachBoard(root.querySelector(".board")!, next), play: () => next.click() }
    },
  },
  flick: {
    html: `<button type="button" class="switch" role="switch" aria-checked="false" aria-label="Notifications"><i></i></button>`,
    sounds: [sound("On", flickSounds.on), sound("Off", flickSounds.off)],
    mount(root) {
      const button = root.querySelector("button")!
      return { stop: attachSwitch(button, () => {}), play: () => button.click() }
    },
  },
  glide: {
    html: `<div class="choices" role="radiogroup" aria-label="Range"><i></i>${["Day", "Week", "Month"]
      .map(
        (name, i) =>
          `<button type="button" role="radio" aria-checked="${i === 0}" tabindex="${i ? -1 : 0}">${name}</button>`,
      )
      .join("")}</div>`,
    sounds: ["First", "Second", "Third"].map((label, i) => ({
      label,
      play: () => glideSounds.select(i, 3),
      samples: glideSounds.note.samples,
    })),
    mount(root) {
      const group = root.querySelector<HTMLElement>(".choices")!
      const choices = [...group.querySelectorAll("button")]
      return {
        stop: attachChoices(group, () => {}),
        play: () =>
          choices[
            (choices.findIndex((choice) => choice.getAttribute("aria-checked") === "true") + 1) % choices.length
          ]!.click(),
      }
    },
  },
  grow: {
    html: `<div class="anchor"><button type="button" class="solid">Share</button><div class="panel">${[
      "Copy link",
      "Invite people",
      "Export",
    ]
      .map((name) => `<button type="button">${name}</button>`)
      .join("")}</div></div>`,
    sounds: [sound("Open", growSounds.open), sound("Close", growSounds.close)],
    mount(root) {
      const trigger = root.querySelector("button")!
      const toggle = () => trigger.click()
      return { stop: attachPanel(trigger, root.querySelector(".panel")!), play: toggle, rest: toggle }
    },
  },
  confirm: {
    html: `<div class="address"><span>sodium-ui.dev</span><button type="button" aria-label="Copy address"><svg viewBox="0 0 18 18" aria-hidden="true"><rect x="6" y="6" width="9" height="9" rx="2.5"/><path d="M12 3.5A2 2 0 0 0 10.3 3H5a2 2 0 0 0-2 2v5.3A2 2 0 0 0 3.5 12"/></svg><svg viewBox="0 0 18 18" aria-hidden="true"><path pathLength="1" d="m4 9.5 3.3 3.3L14 5.5"/></svg></button></div>`,
    sounds: [sound("Done", confirmSounds.done)],
    mount(root) {
      const button = root.querySelector("button")!
      return {
        stop: attachCopied(button, "https://sodium-ui.dev"),
        play: () => button.setAttribute("data-done", ""),
        rest: () => button.removeAttribute("data-done"),
      }
    },
  },
  refuse: {
    html: `<form class="code"><div><input value="1234" inputmode="numeric" maxlength="4" aria-label="Door code" autocomplete="off"><button type="submit" class="solid">Unlock</button></div><p role="status">Try 1234, then 2468</p></form>`,
    sounds: [sound("Wrong", refuseSounds.wrong), sound("Right", refuseSounds.right)],
    mount(root) {
      const form = root.querySelector("form")!
      return {
        stop: attachCode(form, root.querySelector("input")!, root.querySelector("p")!),
        play: () => form.requestSubmit(),
      }
    },
  },
  leave: {
    html: `<ul class="list">${rows(["Receipt.pdf", "Boarding pass", "Lease draft"], "Remove", (name) => "Remove " + name)}</ul><button type="button" class="undo" hidden>Undo</button>`,
    sounds: [sound("Remove", leaveSounds.remove), sound("Undo", leaveSounds.undo)],
    mount(root) {
      const undo = root.querySelector<HTMLButtonElement>(".undo")!
      return {
        stop: attachRemovable(root.querySelector(".list")!, undo),
        play: () => root.querySelector<HTMLButtonElement>(".list button")?.click(),
        rest: () => undo.click(),
      }
    },
  },
  move: {
    html: `<ul class="list">${rows(["Passport", "Charger", "Sunscreen"], "To top", (name) => `Move ${name} to the top`)}</ul>`,
    sounds: [sound("Move", moveSounds.move)],
    mount(root) {
      const list = root.querySelector<HTMLElement>(".list")!
      return {
        stop: attachPriorities(list),
        play: () => list.lastElementChild!.querySelector("button")!.click(),
      }
    },
  },
  hold: {
    html: `<button type="button" class="hold"><span></span><span aria-hidden="true"></span></button>`,
    sounds: [sound("Holding", holdSounds.holding), sound("Done", holdSounds.done)],
    steady: true,
    mount(root) {
      const button = root.querySelector("button")!
      const press = (type: string) =>
        button.dispatchEvent(new KeyboardEvent(type, { key: " ", bubbles: true, cancelable: true }))
      return {
        stop: attachDelete(button, () => {}),
        play: () => press("keydown"),
        rest: () => press("keyup"),
      }
    },
  },
  sound: {
    html: `<button type="button" class="knock" aria-label="Knock">${waveform(knock.samples(), 48)}</button>`,
    sounds: [],
    steady: true,
    mount(root) {
      return { stop: attachKnock(root.querySelector("button")!), play: () => knock() }
    },
  },
}
