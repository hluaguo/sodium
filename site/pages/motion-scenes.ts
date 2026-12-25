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
import { attachTextSize } from "@registry/shared/examples/snap"
import { attachSheet } from "@registry/shared/examples/pull"
import { attachFiling } from "@registry/shared/examples/drop"
import { attachQuestions } from "@registry/shared/examples/unfold"
import { attachInbox } from "@registry/shared/examples/arrive"
import { attachComposer } from "@registry/shared/examples/send"
import { attachQuestion } from "@registry/shared/examples/reply"
import { attachDonations } from "@registry/shared/examples/tally"
import { attachPages } from "@registry/shared/examples/turn"
import { attachTimer } from "@registry/shared/examples/ring"
import { flapSounds } from "@/lib/sodium-flap"
import { flickSounds } from "@/lib/sodium-flick"
import { glideSounds } from "@/lib/sodium-glide"
import { growSounds } from "@/lib/sodium-grow"
import { confirmSounds } from "@/lib/sodium-confirm"
import { refuseSounds } from "@/lib/sodium-refuse"
import { leaveSounds } from "@/lib/sodium-leave"
import { moveSounds } from "@/lib/sodium-move"
import { holdSounds } from "@/lib/sodium-hold"
import { snapSounds } from "@/lib/sodium-snap"
import { pullSounds } from "@/lib/sodium-pull"
import { dropSounds } from "@/lib/sodium-drop"
import { unfoldSounds } from "@/lib/sodium-unfold"
import { arriveSounds } from "@/lib/sodium-arrive"
import { sendSounds } from "@/lib/sodium-send"
import { replySounds } from "@/lib/sodium-reply"
import { tallySounds } from "@/lib/sodium-tally"
import { turnSounds } from "@/lib/sodium-turn"
import { ringSounds } from "@/lib/sodium-ring"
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

const cycle = (lines: string[]) => {
  let index = 0
  return () => lines[index++ % lines.length]!
}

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
  snap: {
    html: `<div class="sizes"><output>Regular</output><div class="track"><input type="range" min="0" max="4" value="2" aria-label="Text size"><s></s><div><i></i></div></div></div>`,
    sounds: [
      { label: "Pass", play: () => snapSounds.pass(2, 4), samples: snapSounds.detent.samples },
      sound("Land", snapSounds.land),
    ],
    mount(root) {
      const input = root.querySelector("input")!
      const output = root.querySelector("output")!
      return {
        stop: attachTextSize(root.querySelector(".track")!, (size) => {
          output.textContent = size
          output.style.fontSize = 0.75 + input.valueAsNumber * 0.375 + "rem"
        }),
        play() {
          input.value = String((input.valueAsNumber + 1) % 5)
          input.dispatchEvent(new Event("input"))
        },
      }
    },
  },
  pull: {
    html: `<button type="button" class="solid">Your seat</button><div class="sheet" role="group" aria-label="Your seat"><button type="button" aria-label="Close"><i></i></button><p>Coach 4, seat 22</p><p>Window, facing forward</p></div>`,
    sounds: [sound("Open", pullSounds.open), sound("Close", pullSounds.close)],
    mount(root) {
      const trigger = root.querySelector<HTMLButtonElement>(".solid")!
      const sheet = root.querySelector<HTMLElement>(".sheet")!
      const handle = sheet.querySelector("button")!
      return {
        stop: attachSheet(trigger, sheet, handle),
        play: () => trigger.click(),
        rest: () => handle.click(),
      }
    },
  },
  drop: {
    html: `<div class="filing"><div class="place"><button type="button" class="slip">Receipt</button></div><div class="place"></div><span>Inbox</span><span>March</span></div><p class="note" role="status">Drag the receipt to March</p>`,
    sounds: [sound("Lift", dropSounds.lift), sound("Land", dropSounds.land)],
    mount(root) {
      const item = root.querySelector<HTMLElement>(".slip")!
      const places = [...root.querySelectorAll<HTMLElement>(".place")]
      const note = root.querySelector(".note")!
      const toggle = () => item.click()
      return {
        stop: attachFiling(item, places, (place) => {
          note.textContent = place === places[1] ? "Filed in March" : "Back in the inbox"
        }),
        play: toggle,
        rest: toggle,
      }
    },
  },
  unfold: {
    html: `<ul class="questions">${[
      ["Delivery", "Arrives Thursday, before noon."],
      ["Returns", "Send it back within 30 days."],
      ["Warranty", "Two years, parts included."],
    ]
      .map(
        ([name, answer], i) =>
          `<li><button type="button" aria-expanded="false" aria-controls="answer-${i}">${name}<svg viewBox="0 0 18 18" aria-hidden="true"><path d="m5 7.5 4 4 4-4"/></svg></button><p id="answer-${i}">${answer}</p></li>`,
      )
      .join("")}</ul>`,
    sounds: [sound("Open", unfoldSounds.open), sound("Close", unfoldSounds.close)],
    mount(root) {
      const first = root.querySelector("button")!
      const toggle = () => first.click()
      return { stop: attachQuestions(root.querySelector(".questions")!), play: toggle, rest: toggle }
    },
  },
  arrive: {
    html: `<ul class="list inbox"><li>Dentist, Friday at ten</li><li>Your parcel is here</li><li>Rent receipt, December</li></ul><button type="button" class="solid">Check mail</button>`,
    sounds: [sound("Here", arriveSounds.here)],
    mount(root) {
      const check = root.querySelector("button")!
      const next = cycle(["Lunch moved to one", "Keys are with Sam", "Train leaves at 9:30", "Photos from Sunday"])
      return { stop: attachInbox(root.querySelector(".list")!, check, next), play: () => check.click() }
    },
  },
  send: {
    html: `<ul class="thread"><li>The film starts at eight</li><li>Where are you?</li></ul><form class="composer"><input value="On my way" aria-label="Message" autocomplete="off"><button type="submit" aria-label="Send"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14.5v-11M4.5 8 9 3.5 13.5 8"/></svg></button></form>`,
    sounds: [sound("Away", sendSounds.away)],
    mount(root) {
      const form = root.querySelector("form")!
      const input = root.querySelector("input")!
      const next = cycle(["Ten minutes", "Save me a seat", "On my way"])
      const stop = attachComposer(form, input, root.querySelector(".thread")!)
      const refill = async () => {
        await Promise.allSettled(
          root
            .querySelector(".thread")!
            .lastElementChild!.getAnimations()
            .map((a) => a.finished),
        )
        input.value ||= next()
      }
      form.addEventListener("submit", refill)
      return {
        stop() {
          stop()
          form.removeEventListener("submit", refill)
        },
        play: () => form.requestSubmit(),
      }
    },
  },
  reply: {
    html: `<ul class="thread"><li>Table for two, at nine</li><li data-mine>Is the kitchen still open?</li></ul><button type="button" class="solid">Ask</button>`,
    sounds: [sound("Typing", replySounds.typing), sound("Here", replySounds.here)],
    mount(root) {
      const ask = root.querySelector("button")!
      const next = cycle(["Until ten. The soup is gone, but the bread is warm.", "It is. Shall I keep you a table?"])
      const answer = async (bubble: HTMLElement) => {
        await bubble.animate([], 1600).finished
        return next()
      }
      return { stop: attachQuestion(ask, root.querySelector(".thread")!, answer), play: () => ask.click() }
    },
  },
  tally: {
    html: `<div class="total"></div><p class="note">raised for the library roof</p><div class="pair"><button type="button" class="solid">Give $25</button><button type="button" class="undo">Undo</button></div>`,
    sounds: [sound("Up", tallySounds.up), sound("Down", tallySounds.down)],
    mount(root) {
      const [give, undo] = root.querySelectorAll("button")
      return {
        stop: attachDonations(root.querySelector(".total")!, give!, undo!),
        play: () => give!.click(),
        rest: () => undo!.click(),
      }
    },
  },
  turn: {
    html: `<div class="diary"><button type="button" aria-label="Back"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="m11 4.5-4.5 4.5 4.5 4.5"/></svg></button><div class="book">${[
      ["12", "Monday", "Swim at eight"],
      ["13", "Tuesday", "Call the plumber"],
      ["14", "Wednesday", "Dinner with Mina"],
    ]
      .map(([date, day, plan]) => `<article><b>${date}</b>${day}<small>${plan}</small></article>`)
      .join(
        "",
      )}</div><button type="button" aria-label="Next"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="m7 4.5 4.5 4.5-4.5 4.5"/></svg></button></div>`,
    sounds: [sound("Next", turnSounds.next), sound("Back", turnSounds.back)],
    mount(root) {
      const [back, next] = root.querySelectorAll("button")
      return {
        stop: attachPages(root.querySelector(".book")!, back!, next!),
        play: () => next!.click(),
        rest: () => back!.click(),
      }
    },
  },
  ring: {
    html: `<button type="button" class="timer"><svg viewBox="0 0 96 96" aria-hidden="true"><path d="M48 4a44 44 0 1 1 0 88 44 44 0 1 1 0-88"/><circle cx="48" cy="48" r="44" pathLength="1"/></svg><span></span></button><p class="note" role="status"></p>`,
    sounds: [sound("Ring", ringSounds.ring)],
    mount(root) {
      const button = root.querySelector("button")!
      const label = root.querySelector("span")!
      const stop = attachTimer(button, label, root.querySelector(".note")!, 3000)
      return {
        stop,
        play: () => label.textContent !== "Pause" && button.click(),
        rest: () => label.textContent === "Pause" && button.click(),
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
