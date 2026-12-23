import { createEffect, createSignal } from "solid-js"
import { Button } from "@/components/ui/button"
import { attachCopy } from "@registry/shared/examples/copy-control"
import { attachHold } from "@registry/shared/examples/hold-control"
import { attachSave } from "@registry/shared/examples/action-control"
import { attachArchive } from "@registry/shared/examples/undo-control"
import { attachAngle } from "@registry/shared/examples/angle-control"
import { attachSlide } from "@registry/shared/examples/slide-control"
import { attachDrawing } from "@registry/shared/examples/drawing-grid"
import { ResetIcon } from "../lib/icons"
import styles from "./primitive-demo.css?inline"

function button(container: HTMLElement, text = "") {
  const el = document.createElement("button")
  el.type = "button"
  el.textContent = text
  container.append(el)
  return el
}

function mount(name: string, example: HTMLElement) {
  switch (name) {
    case "copy-control":
      return attachCopy(button(example), new URL("/primitives/copy-control", location.href).href)
    case "hold-control":
      return attachHold(button(example), () => {})
    case "undo-control":
      return attachArchive(example, button(example), button(example), () => {})
    case "action-control": {
      const save = button(example)
      save.setAttribute("aria-live", "polite")
      const accept = button(example, "Resolve")
      const fail = button(example, "Reject")
      accept.hidden = fail.hidden = true
      return attachSave(
        save,
        () =>
          new Promise<void>((resolve, reject) => {
            const finish = (complete: () => void) => {
              save.focus()
              accept.hidden = fail.hidden = true
              complete()
            }
            accept.hidden = fail.hidden = false
            accept.onclick = () => finish(resolve)
            fail.onclick = () => finish(() => reject(new Error("Save failed")))
          }),
      )
    }
    case "angle-control": {
      const dial = document.createElement("div")
      dial.setAttribute("aria-label", "Angle")
      const output = document.createElement("output")
      example.append(dial, output)
      return attachAngle(dial, output)
    }
    case "slide-control": {
      const rail = document.createElement("div")
      rail.setAttribute("aria-label", "Slide to confirm")
      const travel = document.createElement("div")
      travel.dataset.sdSlideTravel = ""
      const thumb = document.createElement("span")
      thumb.dataset.sdSlideThumb = ""
      travel.append(thumb)
      rail.append(travel)
      const output = document.createElement("output")
      example.append(rail, output)
      return attachSlide(
        rail,
        (value) => {
          travel.style.translate = `${value}%`
          output.value = Math.round(value) + "%"
        },
        () => {
          output.value = "Done"
        },
      )
    }
    case "drawing-grid": {
      const grid = document.createElement("div")
      grid.setAttribute("aria-label", "Mirrored drawing")
      for (let y = 0; y < 3; y++) {
        const row = document.createElement("div")
        row.setAttribute("role", "row")
        for (let x = 0; x < 3; x++) {
          const cell = document.createElement("span")
          cell.setAttribute("role", "gridcell")
          cell.setAttribute("aria-label", `Row ${y + 1}, column ${x + 1}`)
          cell.dataset.sdPixel = String(y * 3 + x)
          row.append(cell)
        }
        grid.append(row)
      }
      example.append(grid)
      return attachDrawing(grid)
    }
  }
}

export default function PrimitiveDemo(props: { name: string; title: string }) {
  const [revision, setRevision] = createSignal(0)
  let host!: HTMLDivElement
  createEffect(
    () => [props.name, revision()] as const,
    ([name]) => {
      const root = host.shadowRoot ?? host.attachShadow({ mode: "open" })
      const style = document.createElement("style")
      style.textContent = styles
      const example = document.createElement("div")
      example.className = "example"
      root.replaceChildren(style, example)
      return mount(name, example)
    },
  )
  return (
    <div class="primitive-demo" role="group" aria-label={props.title + " example"}>
      <div ref={host} />
      <Button variant="ghost" size="icon" aria-label={"Reset " + props.title} onClick={() => setRevision((v) => v + 1)}>
        <ResetIcon />
      </Button>
    </div>
  )
}
