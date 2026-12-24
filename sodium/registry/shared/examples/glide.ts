import { glideSounds } from "@/lib/sodium-glide"

export function attachChoices(group: HTMLElement, onSelect: (index: number) => void) {
  const choices = [...group.querySelectorAll<HTMLElement>("[role=radio]")]
  group.dataset.motion = "glide"
  const select = (index: number) => {
    if (choices[index]!.getAttribute("aria-checked") === "true") return
    group.style.setProperty("--glide-index", String(index))
    choices.forEach((choice, i) => {
      choice.setAttribute("aria-checked", String(i === index))
      choice.tabIndex = i === index ? 0 : -1
    })
    glideSounds.select(index, choices.length)
    onSelect(index)
  }
  const onClick = (event: Event) => {
    const index = choices.indexOf((event.target as Element).closest<HTMLElement>("[role=radio]")!)
    if (index >= 0) select(index)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const index = (choices.indexOf(event.target as HTMLElement) + step + choices.length) % choices.length
    choices[index]!.focus()
    select(index)
  }
  group.addEventListener("click", onClick)
  group.addEventListener("keydown", onKeyDown)
  return () => {
    group.removeEventListener("click", onClick)
    group.removeEventListener("keydown", onKeyDown)
  }
}
